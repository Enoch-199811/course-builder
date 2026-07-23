/**
 * Reward & Score System
 *
 * Manages user scores, titles based on score thresholds,
 * and supports custom configuration via course conf.json.
 *
 * Score is persisted in localStorage under key "reward-score".
 * Title thresholds can be customized in conf.json under "reward" field:
 *
 *   "reward": {
 *       "scorePerCorrect": 5,
 *       "titles": [
 *           { "min": 0,   "name": "Newbie" },
 *           { "min": 50,  "name": "Apprentice" },
 *           { "min": 100, "name": "Master" },
 *           { "min": 200, "name": "Extraordinary" },
 *           { "min": 400, "name": "Superb" }
 *       ]
 *   }
 */

import { reactive } from "vue";

const STORAGE_KEY = "reward-score";

/** Default title configuration, used if no custom config is provided */
const DEFAULT_TITLES = [
    { min: 0,   key: "reward.title_newbie" },
    { min: 50,  key: "reward.title_apprentice" },
    { min: 100, key: "reward.title_master" },
    { min: 200, key: "reward.title_extraordinary" },
    { min: 400, key: "reward.title_superb" },
];

const DEFAULT_SCORE_PER_CORRECT = 5;

/**
 * Reactive reward state
 */
const state = reactive({
    score: 0,
    titles: DEFAULT_TITLES,
    scorePerCorrect: DEFAULT_SCORE_PER_CORRECT,
});

/**
 * Load score from localStorage
 */
function loadScore() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved !== null) {
            state.score = parseInt(saved, 10) || 0;
        }
    } catch (e) {
        // ignore
    }
}

/**
 * Save score to localStorage
 */
function saveScore() {
    try {
        localStorage.setItem(STORAGE_KEY, String(state.score));
    } catch (e) {
        // ignore
    }
}

/**
 * Initialize the reward system.
 * Optionally accepts custom configuration from course conf.json.
 * @param {Object} [config] - Custom reward config from conf.json
 * @param {number} [config.scorePerCorrect]
 * @param {Array} [config.titles] - Array of { min, name } objects
 */
function initReward(config) {
    loadScore();

    if (config) {
        if (typeof config.scorePerCorrect === "number" && config.scorePerCorrect > 0) {
            state.scorePerCorrect = config.scorePerCorrect;
        }
        if (Array.isArray(config.titles) && config.titles.length > 0) {
            // Validate and use custom titles
            const valid = config.titles.filter(
                (t) => typeof t.min === "number" && typeof t.name === "string",
            );
            if (valid.length > 0) {
                state.titles = valid.map((t) => ({
                    min: t.min,
                    key: null,
                    name: t.name,
                }));
            }
        }
    }
}

/**
 * Add score points (e.g. when answering correctly)
 * @param {number} [points] - Points to add, defaults to scorePerCorrect
 */
function addScore(points) {
    const pts = points !== undefined ? points : state.scorePerCorrect;
    state.score += pts;
    saveScore();
}

/**
 * Get the current score
 * @returns {number}
 */
function getScore() {
    return state.score;
}

/**
 * Get the current title based on score, using the t() function for i18n
 * @param {Function} translateFn - The t() function from i18n
 * @returns {{ name: string, min: number }}
 */
function getCurrentTitle(translateFn) {
    const sorted = [...state.titles].sort((a, b) => b.min - a.min);
    for (const title of sorted) {
        if (state.score >= title.min) {
            if (title.key && typeof translateFn === "function") {
                return { name: translateFn(title.key), min: title.min };
            }
            return { name: title.name || title.key, min: title.min };
        }
    }
    // Fallback to the lowest title
    const lowest = state.titles.reduce((a, b) => (a.min < b.min ? a : b));
    if (lowest.key && typeof translateFn === "function") {
        return { name: translateFn(lowest.key), min: lowest.min };
    }
    return { name: lowest.name || lowest.key, min: lowest.min };
}

/**
 * Get the next title the user is aiming for
 * @returns {{ name: string, min: number } | null}
 */
function getNextTitle() {
    const sorted = [...state.titles].sort((a, b) => a.min - b.min);
    for (const title of sorted) {
        if (state.score < title.min) {
            return title;
        }
    }
    return null; // Already reached the highest
}

/**
 * Reset score to zero
 */
function resetScore() {
    state.score = 0;
    saveScore();
}

// Export everything
export {
    state,
    initReward,
    addScore,
    getScore,
    getCurrentTitle,
    getNextTitle,
    resetScore,
    DEFAULT_TITLES,
    DEFAULT_SCORE_PER_CORRECT,
};
