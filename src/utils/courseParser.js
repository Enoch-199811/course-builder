/**
 * Universal Course Parser
 * Dynamically parses JSON course files following conf.json.md and index.json.md specs.
 *
 * conf.json format:
 * {
 *   "name": string,           // Course name
 *   "icon": string,           // Icon path prefix (supports ${projectRoot} placeholder)
 *   "index": string,          // Course data filename (file name only)
 *   "encourge": number        // (Optional) Points per correct answer, default 5
 * }
 *
 * index.json format:
 * [{
 *   name: string,                  // Module name
 *   introduction: string[],        // Module introduction (each element = one line)
 *   content: [{                    // Levels array
 *     name: string,                // Level name
 *     introduction: string[],      // Level introduction (each element = one line)
 *     content: [{                  // Shower units array
 *       type: "knowledge",
 *       content: string[]
 *     }, {
 *       type: "question",
 *       question: string,
 *       answer: string
 *     }]
 *   }]
 * }]
 *
 * ════════════════════════════════════════════════════════
 * Security Policy:
 * 1. curCourse path must be under examples/ directory
 * 2. Reject any path traversal (..)
 * 3. Reject absolute paths (starting with /)
 * 4. conf.json index field: file name only, no path separators allowed
 * 5. conf.json icon path is safely normalized
 * 6. All user input rendered to page is HTML-escaped (Vue's {{ }} auto-escapes)
 * ════════════════════════════════════════════════════════
 */

/** Allowed course config directory prefixes */
const ALLOWED_COURSE_PREFIXES = ["examples/"];

/** Global icon base path, used to resolve ${icon} placeholder */
let globalIconBasePath = "/resources/icons";

/**
 * Set global icon base path
 * @param {string} path
 */
export function setIconBasePath(path) {
    globalIconBasePath = path;
}

/**
 * Resolve ${icon} placeholder to global icon path
 * @param {string} str
 * @returns {string}
 */
export function resolveIconPath(str) {
    if (typeof str !== "string") return str;
    return str.replace(/\$\{icon\}/g, globalIconBasePath);
}

/**
 * Resolve ${projectRoot} placeholder.
 * Project root = website root /, so replace with empty string.
 * Example: "${projectRoot}/resources/icons" => "/resources/icons"
 * @param {string} str
 * @returns {string}
 */
function resolveProjectRoot(str) {
    if (typeof str !== "string") return str;
    return str.replace(/\$\{projectRoot\}/g, "");
}

/**
 * Security check: reject path traversal and absolute paths
 * @param {string} path - The path to check
 * @param {string} fieldName - Field name (for error messages)
 * @throws {Error} if path is unsafe
 */
function assertPathSafe(path, fieldName) {
    if (!path || typeof path !== "string") {
        throw new Error(`Permission Denied: ${fieldName} path is invalid`);
    }

    if (path.includes("..")) {
        throw new Error(`Permission Denied: ${fieldName} contains illegal path traversal`);
    }

    if (path.startsWith("/") || /^[A-Za-z]:[\\/]/i.test(path)) {
        throw new Error(`Permission Denied: ${fieldName} absolute paths not allowed`);
    }

    if (path.includes("\0")) {
        throw new Error(`Permission Denied: ${fieldName} contains illegal characters`);
    }
}

/**
 * Security check: curCourse path must be under the allowed directory
 * @param {string} confPath
 * @throws {Error} if path is invalid
 */
function assertConfPathAllowed(confPath) {
    assertPathSafe(confPath, "curCourse");

    const allowed = ALLOWED_COURSE_PREFIXES.some((prefix) =>
        confPath.startsWith(prefix),
    );
    if (!allowed) {
        throw new Error(
            `Permission Denied: course config must be under ${ALLOWED_COURSE_PREFIXES} directory`,
        );
    }

    if (!confPath.endsWith(".json")) {
        throw new Error("Permission Denied: course config must be a .json file");
    }

    const parts = confPath.split("/");
    if (parts.length < 3) {
        throw new Error("Permission Denied: course config path has insufficient depth");
    }

    const fileName = parts[parts.length - 1];
    if (fileName !== "conf.json") {
        throw new Error("Permission Denied: course config file must be named conf.json");
    }
}

/**
 * Security check: index field only allows file names, no path
 * @param {string} indexFile
 * @throws {Error} if invalid
 */
function assertIndexFileSafe(indexFile) {
    if (!indexFile || typeof indexFile !== "string") {
        throw new Error("Permission Denied: index field is invalid");
    }

    assertPathSafe(indexFile, "index");

    if (indexFile.includes("/") || indexFile.includes("\\")) {
        throw new Error("Permission Denied: index field must not contain path");
    }

    if (!indexFile.endsWith(".json")) {
        throw new Error("Permission Denied: index field must be a .json file");
    }

    if (indexFile.startsWith(".")) {
        throw new Error("Permission Denied: index field must not reference hidden files");
    }
}

/**
 * Security check: icon path safety verification
 * @param {string} iconPath
 * @throws {Error} if invalid
 */
function assertIconPathSafe(iconPath) {
    if (!iconPath || typeof iconPath !== "string") return;
    assertPathSafe(iconPath, "icon");
}

/**
 * Try to load course data through the secure API first. Falls back to direct fetch
 * in development or if API is unavailable.
 * @param {string} confPath - The course path (e.g. "examples/chinese/conf.json")
 * @param {string} [token] - Optional credential token for auth
 * @returns {Promise<{conf: object, modules: Array, courseDir: string}>}
 */
let isSecureAPIAvailable = null;

export async function loadCourseDataSecure(confPath, token) {
    // Build API URL for secure course data
    const apiBase = window.location.origin;
    let url = `${apiBase}/api/course/data?path=${encodeURIComponent(confPath)}`;
    if (token) {
        url += `&token=${encodeURIComponent(token)}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`API responded with ${response.status}`);
        }
        const data = await response.json();
        isSecureAPIAvailable = true;
        return data;
    } catch (err) {
        console.warn('Secure API unavailable, falling back to direct fetch:', err.message);
        isSecureAPIAvailable = false;
        throw err; // Re-throw so caller can fall back
    }
}

/**
 * Load and parse JSON data from a URL
 * @param {string} url
 * @returns {Promise<any>}
 */
export async function loadJSON(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to load: ${response.status} ${response.statusText}`);
        }
        return await response.json();
    } catch (err) {
        console.error("Error loading JSON:", err);
        throw err;
    }
}

/**
 * Load a course by its conf.json path
 * @param {string} confPath - Path to conf.json, relative to project root
 * @returns {Promise<{conf: object, modules: Array, courseDir: string}>}
 */
export async function loadCourseByConf(confPath) {
    assertConfPathAllowed(confPath);

    const conf = await loadJSON(confPath);

    const indexFile = conf.index || "index.json";
    assertIndexFileSafe(indexFile);

    if (conf.icon) {
        assertIconPathSafe(conf.icon);
        const resolved = resolveProjectRoot(conf.icon);
        setIconBasePath(resolved);
    }

    const lastSlash = confPath.lastIndexOf("/");
    const courseDir = lastSlash >= 0 ? confPath.substring(0, lastSlash) : "";

    const indexUrl = courseDir ? `${courseDir}/${indexFile}` : indexFile;
    const modules = await loadJSON(indexUrl);

    return { conf, modules, courseDir };
}

/**
 * Extract curCourse parameter from URL with sanitization
 * @returns {string|null}
 */
export function getCurCourseFromURL() {
    const params = new URLSearchParams(window.location.search);
    const rawValue = params.get("curCourse");
    if (!rawValue) return null;
    return rawValue.trim();
}

/**
 * Extract token from URL
 * @returns {string|null}
 */
export function getTokenFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get("token") || null;
}

/**
 * Render Markdown-formatted string as HTML (simplified version)
 * HTML-escapes first, then renders Markdown tokens.
 */
export function renderMarkdown(md) {
    if (typeof md !== "string") return "";
    let html = md
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#x27;")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\n/g, "<br>");
    return html;
}
