/**
 * 通用教程解析器
 * 动态解析 JSON 教程文件
 *
 * conf.json 格式：
 * {
 *   "name": string,           // 教程名称
 *   "icon": string,           // 图标路径前缀（支持 ${projectRoot} 占位符）
 *   "index": string           // 课程数据文件名（仅允许文件名，不能包含路径！）
 * }
 *
 * 使用方式：?curCourse=samples/sample1/conf.json
 * curCourse 的值是 conf.json 的路径，相对于项目根目录，且必须在 samples/ 目录下。
 * 项目根目录（projectRoot）就是网站根 /，${projectRoot} 在代码中解析为空字符串。
 *
 * ════════════════════════════════════════════════════════
 * 安全策略：
 * 1. curCourse 路径必须在 samples/ 目录下
 * 2. 拒绝任何路径遍历（..）
 * 3. 拒绝绝对路径（/开头）
 * 4. conf.json 中的 index 字段仅允许文件名，不允许包含路径分隔符
 * 5. conf.json 中的 icon 路径经过安全规范化
 * 6. 所有用户输入渲染到页面时做 HTML 转义（Vue 的 {{ }} 已自动转义）
 * ════════════════════════════════════════════════════════
 *
 * index.json 格式（课程数据）：
 * [{
 *   name: string,           // module 名称
 *   icon: string,           // module 图标路径（支持 ${icon} 占位符）
 *   description: string,    // module 描述
 *   content: [              // 课程数组
 *     {
 *       introduction: string, // 课（头头）的介绍
 *       icon: string,         // 课图标
 *       showers: [ ... ]
 *     }
 *   ]
 * }]
 */

/**
 * 允许的课程配置前缀目录
 */
const ALLOWED_COURSE_PREFIXES = ["courses/"];

/**
 * 全局图标基础路径，用于解析 ${icon} 占位符
 */
let globalIconBasePath = "/resources/icons";

/**
 * 设置全局图标基础路径
 * @param {string} path
 */
export function setIconBasePath(path) {
    globalIconBasePath = path;
}

/**
 * 解析 ${icon} 占位符为全局图标路径
 * @param {string} str
 * @returns {string}
 */
export function resolveIconPath(str) {
    if (typeof str !== "string") return str;
    return str.replace(/\$\{icon\}/g, globalIconBasePath);
}

/**
 * 解析 ${projectRoot} 占位符
 * 项目根目录 = 网站根 /，所以替换为空字符串
 * 例如 "${projectRoot}/resources/icons" → "/resources/icons"
 * @param {string} str
 * @returns {string}
 */
function resolveProjectRoot(str) {
    if (typeof str !== "string") return str;
    return str.replace(/\$\{projectRoot\}/g, "");
}

/**
 * 安全校验：拒绝路径遍历和绝对路径
 * @param {string} path - 要检查的路径
 * @param {string} fieldName - 字段名（用于错误信息）
 * @throws {Error} 如果路径不安全
 */
function assertPathSafe(path, fieldName) {
    if (!path || typeof path !== "string") {
        throw new Error(`Permission Denied: ${fieldName} 路径无效`);
    }

    // 检查路径遍历（..）
    if (path.includes("..")) {
        throw new Error(`Permission Denied: ${fieldName} 包含非法的路径遍历`);
    }

    // 检查绝对路径（Windows 上也检查 C:\ 等）
    if (path.startsWith("/") || /^[A-Za-z]:[\\/]/i.test(path)) {
        throw new Error(`Permission Denied: ${fieldName} 不允许使用绝对路径`);
    }

    // 检查空字节注入
    if (path.includes("\0")) {
        throw new Error(`Permission Denied: ${fieldName} 包含非法字符`);
    }
}

/**
 * 安全校验：curCourse 路径必须在 samples/ 目录下
 * @param {string} confPath
 * @throws {Error} 如果路径不合法
 */
function assertConfPathAllowed(confPath) {
    assertPathSafe(confPath, "curCourse");

    // 必须以 ALLOWED_COURSE_PREFIXES 开头
    const allowed = ALLOWED_COURSE_PREFIXES.some((prefix) =>
        confPath.startsWith(prefix),
    );
    if (!allowed) {
        throw new Error(
            `Permission Denied: 课程配置文件必须在 ${ALLOWED_COURSE_PREFIXES} 目录下`,
        );
    }

    // 必须以 .json 结尾
    if (!confPath.endsWith(".json")) {
        throw new Error("Permission Denied: 课程配置文件必须是 .json 文件");
    }

    // 必须包含至少一个子目录（不能是 samples/conf.json，必须是 samples/xxx/conf.json）
    const parts = confPath.split("/");
    if (parts.length < 3) {
        throw new Error("Permission Denied: 课程配置文件路径层级不足");
    }

    // 文件名必须是 conf.json
    const fileName = parts[parts.length - 1];
    if (fileName !== "conf.json") {
        throw new Error("Permission Denied: 课程配置文件必须名为 conf.json");
    }
}

/**
 * 安全校验：index 字段仅允许文件名，不能包含路径
 * @param {string} indexFile
 * @throws {Error} 如果不合法
 */
function assertIndexFileSafe(indexFile) {
    if (!indexFile || typeof indexFile !== "string") {
        throw new Error("Permission Denied: index 字段无效");
    }

    assertPathSafe(indexFile, "index");

    // 不能包含路径分隔符
    if (indexFile.includes("/") || indexFile.includes("\\")) {
        throw new Error("Permission Denied: index 字段不能包含路径");
    }

    // 必须是 .json 文件
    if (!indexFile.endsWith(".json")) {
        throw new Error("Permission Denied: index 字段必须是 .json 文件");
    }

    // 不能以点开头（隐藏文件）
    if (indexFile.startsWith(".")) {
        throw new Error("Permission Denied: index 字段不能引用隐藏文件");
    }
}

/**
 * 安全校验：icon 路径经过安全检查
 * @param {string} iconPath
 * @throws {Error} 如果不合法
 */
function assertIconPathSafe(iconPath) {
    if (!iconPath || typeof iconPath !== "string") return; // 可选字段
    assertPathSafe(iconPath, "icon");
}

/**
 * 从 URL 加载并解析 JSON 数据
 * @param {string} url
 * @returns {Promise<any>}
 */
export async function loadJSON(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(
                `加载失败: ${response.status} ${response.statusText}`,
            );
        }
        return await response.json();
    } catch (err) {
        console.error("加载 JSON 出错:", err);
        throw err;
    }
}

/**
 * 根据 conf.json 的路径加载教程
 * @param {string} confPath - conf.json 的路径，相对于项目根，例如 "samples/sample1/conf.json"
 * @returns {Promise<{conf: object, modules: Array, courseDir: string}>}
 */
export async function loadCourseByConf(confPath) {
    // ═══════════════════════════════════
    // 安全检查 1: curCourse 路径合法性
    // ═══════════════════════════════════
    assertConfPathAllowed(confPath);

    // 1. 加载 conf.json
    const conf = await loadJSON(confPath);

    // ═══════════════════════════════════
    // 安全检查 2: conf.json 各字段合法性
    // ═══════════════════════════════════
    // index 字段：仅允许文件名，不能有路径
    const indexFile = conf.index || "index.json";
    assertIndexFileSafe(indexFile);

    // icon 字段：安全检查
    if (conf.icon) {
        assertIconPathSafe(conf.icon);
        const resolved = resolveProjectRoot(conf.icon);
        setIconBasePath(resolved);
    }

    // 3. 获取 conf.json 所在目录
    const lastSlash = confPath.lastIndexOf("/");
    const courseDir = lastSlash >= 0 ? confPath.substring(0, lastSlash) : "";

    // 4. 加载 index.json（课程数据）
    //    注意：index 字段只允许文件名，所以路径是安全的
    const indexUrl = courseDir ? `${courseDir}/${indexFile}` : indexFile;
    const modules = await loadJSON(indexUrl);

    return { conf, modules, courseDir };
}

/**
 * 从 URL 中获取 curCourse 参数并进行安全过滤
 * @returns {string|null}
 */
export function getCurCourseFromURL() {
    const params = new URLSearchParams(window.location.search);
    const rawValue = params.get("curCourse");

    if (!rawValue) return null;

    // 安全过滤：去掉前后空格
    return rawValue.trim();
}

/**
 * 将 Markdown 格式的字符串渲染为 HTML（简单版）
 * 注意：输出使用 v-html 时要注意 XSS 防护
 * 这里先经过 HTML 转义再渲染 Markdown 标记
 */
export function renderMarkdown(md) {
    if (typeof md !== "string") return "";
    let html = md
        // 先 HTML 转义（防止 XSS）
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#x27;")
        // 再渲染 Markdown 标记
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        // 换行
        .replace(/\n/g, "<br>");
    return html;
}
