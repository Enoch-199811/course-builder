/**
 * i18n Internationalization Utility
 *
 * Dynamically loads language packs from /resources/lang/ and provides
 * a reactive translation function.
 */

import { reactive } from "vue";

/** Supported languages */
const SUPPORTED_LOCALES = ["zh-CN", "en", "zh-TW"];

/** Default language */
const DEFAULT_LOCALE = "en";

/**
 * Reactive state
 */
const state = reactive({
    locale: DEFAULT_LOCALE,
    messages: {},
    loaded: false,
});

/**
 * Get the user's preferred language:
 * 1. Check localStorage saved preference
 * 2. Fall back to browser language
 * 3. Default to English
 */
function getBrowserLocale() {
    const saved = localStorage.getItem("app-locale");
    if (saved && SUPPORTED_LOCALES.includes(saved)) {
        return saved;
    }

    const browserLang = navigator.language || navigator.userLanguage || "";
    if (SUPPORTED_LOCALES.includes(browserLang)) {
        return browserLang;
    }
    const langPrefix = browserLang.split("-")[0];
    const match = SUPPORTED_LOCALES.find((l) => l.startsWith(langPrefix));
    if (match) return match;

    return DEFAULT_LOCALE;
}

/**
 * Load a language pack JSON file
 * Falls back through: requested -> English -> empty object
 */
async function loadLocale(locale) {
    let messages;
    try {
        const response = await fetch(`/resources/lang/${locale}.json`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        messages = await response.json();
    } catch (err) {
        console.error(`Failed to load language pack [${locale}]:`, err);
        if (locale !== "en") {
            console.warn("Falling back to [en]");
            return await loadLocale("en");
        }
        console.error("All language packs failed to load. Using key names as fallback.");
        messages = {};
    }
    return messages;
}

/**
 * Initialize i18n: detect locale, load messages
 */
async function initI18n() {
    const locale = getBrowserLocale();
    state.messages = await loadLocale(locale);
    state.locale = locale;
    state.loaded = true;
    document.documentElement.lang = locale;
}

/**
 * Switch to a different locale and reload messages
 */
async function switchLocale(locale) {
    if (!SUPPORTED_LOCALES.includes(locale)) {
        console.warn(`Unsupported locale: ${locale}`);
        return;
    }
    if (locale === state.locale && state.loaded) return;

    state.messages = await loadLocale(locale);
    state.locale = locale;
    document.documentElement.lang = locale;
    localStorage.setItem("app-locale", locale);
}

/**
 * Translate a key with optional interpolation
 *
 * Usage:
 *   t("app.title")                         -> "Universal Course Renderer"
 *   t("lesson.lesson_x_of_y", { index: 1, total: 10 }) -> "Lesson 1 / 10"
 */
function t(key, params) {
    const keys = key.split(".");
    let value = state.messages;
    for (const k of keys) {
        if (value && typeof value === "object" && k in value) {
            value = value[k];
        } else {
            console.warn(`Missing translation key: ${key}`);
            return key;
        }
    }
    if (typeof value !== "string") {
        console.warn(`Translation key [${key}] is not a string`);
        return key;
    }
    if (params) {
        return value.replace(/\{(\w+)\}/g, (match, p) => {
            return p in params ? String(params[p]) : match;
        });
    }
    return value;
}

/**
 * Get supported locales with display names
 */
function getSupportedLocales() {
    return SUPPORTED_LOCALES.map((code) => ({
        code,
        name: t(`lang.${code}`),
    }));
}

export { state, initI18n, switchLocale, t, getSupportedLocales, SUPPORTED_LOCALES, DEFAULT_LOCALE };
