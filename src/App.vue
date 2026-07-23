<template>
    <div class="app">
        <header class="app-header">
            <h1>📚 {{ courseTitle || t("app.title") }}</h1>
            <div class="header-actions">
                <!-- Language switcher -->
                <div class="lang-switcher">
                    <button class="lang-btn" @click="showLangMenu = !showLangMenu">
                        🌐 {{ currentLangDisplay }}
                    </button>
                    <div v-if="showLangMenu" class="lang-dropdown" @mouseleave="showLangMenu = false">
                        <button
                            v-for="lang in supportedLocales"
                            :key="lang.code"
                            class="lang-option"
                            :class="{ active: i18nState.locale === lang.code }"
                            @click="changeLanguage(lang.code)"
                        >
                            {{ lang.name }}
                        </button>
                    </div>
                </div>
            </div>
        </header>

        <!-- Reward bar (score + title) -->
        <div class="reward-bar">
            <div class="reward-score">
                {{ t("reward.display", { score: rewardScore }) }}
            </div>
            <div class="reward-title" :title="nextTitleInfo">
                {{ t("reward.title_display", { title: currentTitleName }) }}
            </div>
            <div v-if="nextTitle" class="reward-next">
                {{ t("reward.next_title", { title: nextTitleDisplay, score: nextTitle.min }) }}
            </div>
            <div v-else class="reward-next reward-max">
                {{ t("reward.max_rank") }}
            </div>
        </div>

        <main class="app-main">
            <!-- Loading -->
            <div v-if="loading" class="loading">
                <p>{{ t("app.loading") }}</p>
            </div>

            <!-- Error -->
            <div v-else-if="error" class="error">
                <p>❌ {{ error }}</p>
            </div>

            <!-- Module selection (wave-style) -->
            <ModuleSelector
                v-else-if="modules.length > 0 && !currentModule"
                :modules="modules"
                @select-module="enterModule"
            />

            <!-- Course rendering -->
            <LessonRenderer
                v-else-if="currentModule && currentLesson !== null"
                :module-name="currentModule.name"
                :lesson="currentModule.content[currentLesson]"
                :lesson-index="currentLesson"
                :total-lessons="currentModule.content.length"
                :score-per-correct="scorePerCorrect"
                @back="exitLesson"
                @prev-lesson="prevLesson"
                @next-lesson="nextLesson"
                @finish="finishModule"
                @score-changed="onScoreChanged"
            />
        </main>
    </div>
</template>

<script>
import { loadCourseByConf, getCurCourseFromURL } from "./utils/courseParser.js";
import {
    t,
    switchLocale,
    state as i18nState,
    getSupportedLocales,
} from "./utils/i18n.js";
import { initReward, getScore, getCurrentTitle, getNextTitle } from "./utils/reward.js";
import ModuleSelector from "./components/ModuleSelector.vue";
import LessonRenderer from "./components/LessonRenderer.vue";

export default {
    name: "App",
    components: {
        ModuleSelector,
        LessonRenderer,
    },
    data() {
        return {
            courseTitle: "",
            modules: [],
            loading: false,
            error: null,
            currentModule: null,
            currentLesson: null,
            showLangMenu: false,
            rewardScore: 0,
            currentTitleName: "",
            nextTitle: null,
            scorePerCorrect: 5,
        };
    },
    computed: {
        supportedLocales() {
            return getSupportedLocales();
        },
        currentLangDisplay() {
            const found = this.supportedLocales.find(
                (l) => l.code === i18nState.locale,
            );
            return found ? found.name : i18nState.locale;
        },
        i18nState() {
            return i18nState;
        },
        nextTitleDisplay() {
            return this.nextTitle && this.nextTitle.key
                ? t(this.nextTitle.key)
                : (this.nextTitle ? this.nextTitle.name : "");
        },
        nextTitleInfo() {
            if (this.nextTitle) {
                return this.t("reward.next_title", {
                    title: this.nextTitleDisplay,
                    score: this.nextTitle.min,
                });
            }
            return this.t("reward.max_rank");
        },
    },
    methods: {
        t,
        async changeLanguage(locale) {
            await switchLocale(locale);
            this.showLangMenu = false;
        },
        refreshRewardDisplay() {
            this.rewardScore = getScore();
            const title = getCurrentTitle(this.t);
            this.currentTitleName = title.name;
            this.nextTitle = getNextTitle();
        },
        async loadCourse(confPath) {
            this.loading = true;
            this.error = null;
            this.currentModule = null;
            this.currentLesson = null;
            this.modules = [];
            this.courseTitle = "";
            try {
                const { conf, modules } = await loadCourseByConf(confPath);
                this.courseTitle = conf.name || confPath;
                this.modules = modules;

                // Initialize reward system with optional custom config from conf.json
                if (conf.reward) {
                    this.scorePerCorrect = conf.reward.scorePerCorrect || 5;
                    initReward(conf.reward);
                } else {
                    this.scorePerCorrect = 5;
                    initReward(null);
                }
                this.refreshRewardDisplay();
            } catch (err) {
                this.error = `${t("app.load_failed")}: ${err.message}`;
            } finally {
                this.loading = false;
            }
        },
        onScoreChanged(newScore) {
            this.rewardScore = newScore;
            const title = getCurrentTitle(this.t);
            this.currentTitleName = title.name;
            this.nextTitle = getNextTitle();
        },
        enterModule(module) {
            this.currentModule = module;
            this.currentLesson = 0;
        },
        exitLesson() {
            this.currentLesson = null;
        },
        prevLesson() {
            if (this.currentLesson > 0) this.currentLesson--;
        },
        nextLesson() {
            if (this.currentLesson < this.currentModule.content.length - 1)
                this.currentLesson++;
        },
        finishModule() {
            this.currentModule = null;
            this.currentLesson = null;
        },
    },
    mounted() {
        const confPath = getCurCourseFromURL();
        if (confPath) {
            this.loadCourse(confPath);
        } else {
            this.error = t("app.error_url_param");
        }
    },
};
</script>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    min-height: 100vh;
    color: #333;
}

.app {
    max-width: 900px;
    margin: 0 auto;
    padding: 20px;
    min-height: 100vh;
}

.app-header {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    margin-bottom: 12px;
    padding: 20px;
    background: rgba(255, 255, 255, 0.9);
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    position: relative;
}

.app-header h1 {
    font-size: 28px;
    color: #5a3d8a;
    flex: 1;
}

.header-actions {
    position: absolute;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
}

.lang-switcher {
    position: relative;
    display: inline-block;
}

.lang-btn {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    border: none;
    padding: 6px 14px;
    border-radius: 20px;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.3s ease;
    font-family: inherit;
}

.lang-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.lang-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 6px;
    background: white;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
    overflow: hidden;
    z-index: 100;
    min-width: 140px;
    animation: fadeInDown 0.2s ease-out;
}

.lang-option {
    display: block;
    width: 100%;
    padding: 10px 18px;
    border: none;
    background: none;
    cursor: pointer;
    font-size: 14px;
    text-align: left;
    transition: background 0.2s;
    font-family: inherit;
    color: #333;
}

.lang-option:hover {
    background: #f0f0ff;
}

.lang-option.active {
    background: #e8e8ff;
    color: #5a3d8a;
    font-weight: 600;
}

/* Reward bar */
.reward-bar {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 20px;
    padding: 10px 20px;
    background: rgba(255, 255, 255, 0.85);
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
    flex-wrap: wrap;
    justify-content: center;
}

.reward-score {
    font-size: 16px;
    font-weight: 700;
    color: #f57c00;
    background: #fff3e0;
    padding: 4px 14px;
    border-radius: 20px;
    white-space: nowrap;
}

.reward-title {
    font-size: 15px;
    font-weight: 600;
    color: #5a3d8a;
    background: #e8e8ff;
    padding: 4px 14px;
    border-radius: 20px;
    cursor: help;
    white-space: nowrap;
}

.reward-next {
    font-size: 13px;
    color: #999;
    white-space: nowrap;
}

.reward-max {
    color: #f57c00;
    font-weight: 600;
}

.loading,
.error {
    text-align: center;
    padding: 60px 20px;
    background: rgba(255, 255, 255, 0.9);
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.error {
    color: #d32f2f;
}

@keyframes fadeInDown {
    from {
        opacity: 0;
        transform: translateY(-6px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
