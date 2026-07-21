/**
 * Universal Course Parser
 * Dynamically parses JSON course files
 *
 * conf.json format:
 * {
 *   "name": string,           // Course name
 *   "icon": string,           // Icon path prefix (supports ${projectRoot} placeholder)
 *   "index": string           // Course data filename (file name only, no path allowed!)
 * }
 *
 * Usage: ?curCourse=examples/chinese/conf.json
 * curCourse value is the path of conf.json, relative to project root.
 * Project root = website root /, ${projectRoot} resolves to empty string.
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
 *
 * index.json format (course data):
 * [{
 *   name: string,           // module name
 *   icon: string,           // module icon path (supports ${icon} placeholder)
 *   description: string,    // module description
 *   content: [              // lessons array
 *     {
 *       introduction: string, // lesson introduction
 *       icon: string,         // lesson icon
 *       showers: [ ... ]
 *     }
 *   ]
 * }]
 */

/**
 * Allowed course config directory prefixes
 */
const ALLOWED_COURSE_PREFIXES = ["examples/"];

/**
 * Global icon base path, used to resolve ${icon} placeholder
 */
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

    // Check for path traversal (..)
    if (path.includes("..")) {
        throw new Error(`Permission Denied: ${fieldName} contains illegal path traversal`);
    }

    // Check for absolute paths (also check Windows C:\ etc.)
    if (path.startsWith("/") || /^[A-Za-z]:[\\/]/i.test(path)) {
        throw new Error(`Permission Denied: ${fieldName} absolute paths not allowed`);
    }

    // Check for null byte injection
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

    // Must start with one of ALLOWED_COURSE_PREFIXES
    const allowed = ALLOWED_COURSE_PREFIXES.some((prefix) =>
        confPath.startsWith(prefix),
    );
    if (!allowed) {
        throw new Error(
            `Permission Denied: course config must be under ${ALLOWED_COURSE_PREFIXES} directory`,
        );
    }

    // Must end with .json
    if (!confPath.endsWith(".json")) {
        throw new Error("Permission Denied: course config must be a .json file");
    }

    // Must contain at least one subdirectory (not examples/conf.json, must be examples/xxx/conf.json)
    const parts = confPath.split("/");
    if (parts.length < 3) {
        throw new Error("Permission Denied: course config path has insufficient depth");
    }

    // File name must be conf.json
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

    // Must not contain path separators
    if (indexFile.includes("/") || indexFile.includes("\\")) {
        throw new Error("Permission Denied: index field must not contain path");
    }

    // Must be a .json file
    if (!indexFile.endsWith(".json")) {
        throw new Error("Permission Denied: index field must be a .json file");
    }

    // Must not start with a dot (hidden file)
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
    if (!iconPath || typeof iconPath !== "string") return; // Optional field
    assertPathSafe(iconPath, "icon");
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
 * @param {string} confPath - Path to conf.json, relative to project root, e.g. "examples/chinese/conf.json"
 * @returns {Promise<{conf: object, modules: Array, courseDir: string}>}
 */
export async function loadCourseByConf(confPath) {
    // ═══════════════════════════════════
    // Security Check 1: curCourse path validity
    // ═══════════════════════════════════
    assertConfPathAllowed(confPath);

    // 1. Load conf.json
    const conf = await loadJSON(confPath);

    // ═══════════════════════════════════
    // Security Check 2: conf.json field validity
    // ═══════════════════════════════════
    // index field: file name only, no path
    const indexFile = conf.index || "index.json";
    assertIndexFileSafe(indexFile);

    // icon field: security check
    if (conf.icon) {
        assertIconPathSafe(conf.icon);
        const resolved = resolveProjectRoot(conf.icon);
        setIconBasePath(resolved);
    }

    // 3. Get conf.json directory
    const lastSlash = confPath.lastIndexOf("/");
    const courseDir = lastSlash >= 0 ? confPath.substring(0, lastSlash) : "";

    // 4. Load index.json (course data)
    //    Note: index field only allows file names, so path is safe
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

    // Sanitize: trim whitespace
    return rawValue.trim();
}

/**
 * Render Markdown-formatted string as HTML (simplified version)
 * Note: When outputting via v-html, be mindful of XSS protection.
 * This function HTML-escapes first, then renders Markdown tokens.
 */
export function renderMarkdown(md) {
    if (typeof md !== "string") return "";
    let html = md
        // HTML escape first (prevent XSS)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#x27;")
        // Then render Markdown tokens
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        // Newlines
        .replace(/\n/g, "<br>");
    return html;
}
