<template>
    <div class="lesson-renderer">
        <!-- Header navigation -->
        <div class="lesson-header">
            <button class="btn btn-back" @click="$emit('back')">
                ← {{ t("lesson.back_to_module") }}
            </button>
            <div class="lesson-progress">
                <span class="progress-text" v-if="currentLevel !== null">
                    {{ t("lesson.lesson_x_of_y", { index: levelIndex + 1, total: levels.length }) }}
                </span>
                <div class="progress-bar" v-if="currentLevel !== null">
                    <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
                </div>
            </div>
            <div class="module-name-display">📖 {{ moduleName }}</div>
        </div>

        <div class="content-area">
            <!-- Level selection -->
            <div v-if="currentLevel === null" class="page level-select-page">
                <div class="level-intro" v-if="moduleIntroduction.length > 0">
                    <p v-for="(line, i) in moduleIntroduction" :key="i" class="intro-line">{{ line }}</p>
                </div>
                <h3 class="level-select-title">{{ t("lesson.select_level") }}</h3>
                <div class="level-list">
                    <div
                        v-for="(level, idx) in levels"
                        :key="idx"
                        class="level-card"
                        @click="enterLevel(idx)"
                    >
                        <div class="level-number">{{ idx + 1 }}</div>
                        <div class="level-info">
                            <div class="level-name">{{ level.name }}</div>
                            <div v-if="level.introduction && level.introduction.length > 0" class="level-intro-text">
                                {{ level.introduction[0] }}{{ level.introduction.length > 1 ? '...' : '' }}
                            </div>
                        </div>
                        <div class="level-arrow">→</div>
                    </div>
                </div>
            </div>

            <!-- Shower viewing -->
            <div v-else class="page shower-page">
                <!-- Level intro banner (shown before first shower) -->
                <div v-if="showerIndex === -1" class="level-intro-banner">
                    <h2>{{ currentLevelData.name }}</h2>
                    <div v-if="currentLevelData.introduction" class="level-intro-lines">
                        <p v-for="(line, i) in currentLevelData.introduction" :key="i">{{ line }}</p>
                    </div>
                    <button class="btn btn-start" @click="showerIndex = 0">
                        {{ t("lesson.start_learning") }}
                    </button>
                </div>

                <!-- Showers -->
                <template v-else>
                    <ShowerRenderer
                        v-if="currentShower"
                        :shower="currentShower"
                        :shower-index="showerIndex"
                        :total-showers="totalShowers"
                        :score-per-correct="scorePerCorrect"
                        :key="showerKey"
                        @score-changed="(s) => $emit('score-changed', s)"
                    />
                    <div class="nav-buttons">
                        <button
                            class="btn btn-nav"
                            :disabled="showerIndex <= 0"
                            @click="prevShower"
                        >
                            ← {{ t("lesson.previous_page") }}
                        </button>
                        <span class="page-indicator">{{ showerIndex + 1 }} / {{ totalShowers }}</span>
                        <button
                            v-if="!isLastShower"
                            class="btn btn-nav btn-next"
                            @click="nextShower"
                        >
                            {{ t("lesson.next_page") }}
                        </button>
                        <button
                            v-else
                            class="btn btn-nav btn-finish"
                            @click="finishLevel"
                        >
                            {{ isLastLevel ? t("lesson.complete_module") : t("lesson.next_level") }}
                        </button>
                    </div>
                </template>
            </div>
        </div>
    </div>
</template>

<script>
import ShowerRenderer from "./ShowerRenderer.vue";
import { t } from "../utils/i18n.js";

export default {
    name: "LessonRenderer",
    components: {
        ShowerRenderer,
    },
    props: {
        moduleName: { type: String, required: true },
        moduleIntroduction: { type: Array, default: () => [] },
        levels: { type: Array, required: true },
        scorePerCorrect: { type: Number, default: 5 },
    },
    emits: ["back", "finish", "score-changed"],
    data() {
        return {
            levelIndex: 0,
            currentLevel: null, // null = level selection, -1 = intro banner, >=0 = shower viewing
            showerIndex: -1,
            showerKey: 0,
        };
    },
    computed: {
        totalShowers() {
            return this.currentLevelData && this.currentLevelData.content
                ? this.currentLevelData.content.length
                : 0;
        },
        currentLevelData() {
            if (this.currentLevel === null) return null;
            return this.levelIndex >= 0 && this.levelIndex < this.levels.length
                ? this.levels[this.levelIndex]
                : null;
        },
        currentShower() {
            if (!this.currentLevelData || !this.currentLevelData.content) return null;
            if (this.showerIndex < 0 || this.showerIndex >= this.currentLevelData.content.length) return null;
            return this.currentLevelData.content[this.showerIndex];
        },
        isLastShower() {
            return this.showerIndex >= this.totalShowers - 1;
        },
        isLastLevel() {
            return this.levelIndex >= this.levels.length - 1;
        },
        progressPercent() {
            if (!this.levels.length) return 0;
            return (this.levelIndex / this.levels.length) * 100;
        },
    },
    methods: {
        t,
        enterLevel(idx) {
            this.levelIndex = idx;
            this.currentLevel = idx;
            this.showerIndex = -1; // Show intro banner first
            this.showerKey++;
        },
        prevShower() {
            if (this.showerIndex > 0) {
                this.showerIndex--;
                this.showerKey++;
            }
        },
        nextShower() {
            if (this.showerIndex < this.totalShowers - 1) {
                this.showerIndex++;
                this.showerKey++;
            }
        },
        finishLevel() {
            if (this.isLastLevel) {
                this.$emit("finish");
            } else {
                // Go to next level
                this.levelIndex++;
                this.showerIndex = -1;
                this.showerKey++;
            }
        },
    },
};
</script>

<style scoped>
.lesson-renderer {
    display: flex;
    flex-direction: column;
    min-height: calc(100vh - 40px);
}

.lesson-header {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 20px;
    background: rgba(255, 255, 255, 0.95);
    border-radius: 16px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    margin-bottom: 20px;
    flex-wrap: wrap;
}

.module-name-display {
    font-size: 14px;
    color: #888;
    margin-left: auto;
}

.lesson-progress {
    flex: 1;
    min-width: 120px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.progress-text {
    font-size: 12px;
    color: #666;
}

.progress-bar {
    height: 6px;
    background: #eee;
    border-radius: 3px;
    overflow: hidden;
}

.progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #667eea, #764ba2);
    border-radius: 3px;
    transition: width 0.5s ease;
}

.content-area {
    flex: 1;
    display: flex;
    flex-direction: column;
}

.page {
    flex: 1;
    display: flex;
    flex-direction: column;
}

/* Level selection */
.level-select-page {
    animation: fadeInUp 0.4s ease-out;
}

.level-intro {
    background: rgba(255, 255, 255, 0.9);
    border-radius: 16px;
    padding: 20px 24px;
    margin-bottom: 20px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.intro-line {
    font-size: 15px;
    color: #555;
    line-height: 1.8;
}

.level-select-title {
    font-size: 20px;
    color: white;
    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    margin-bottom: 16px;
}

.level-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.level-card {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 20px;
    background: rgba(255, 255, 255, 0.95);
    border-radius: 14px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
    cursor: pointer;
    transition: all 0.3s ease;
}

.level-card:hover {
    transform: translateX(6px);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
}

.level-number {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 16px;
    flex-shrink: 0;
}

.level-info {
    flex: 1;
    min-width: 0;
}

.level-name {
    font-size: 17px;
    font-weight: 600;
    color: #333;
    margin-bottom: 2px;
}

.level-intro-text {
    font-size: 13px;
    color: #999;
}

.level-arrow {
    font-size: 20px;
    color: #ccc;
    flex-shrink: 0;
}

.level-card:hover .level-arrow {
    color: #667eea;
}

/* Level intro banner */
.level-intro-banner {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.95);
    border-radius: 20px;
    padding: 40px 30px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    animation: fadeInUp 0.5s ease-out;
}

.level-intro-banner h2 {
    font-size: 24px;
    color: #5a3d8a;
    margin-bottom: 16px;
}

.level-intro-lines {
    margin-bottom: 24px;
    text-align: center;
}

.level-intro-lines p {
    font-size: 15px;
    color: #666;
    line-height: 1.8;
}

/* Shower page */
.shower-page {
    animation: fadeInUp 0.4s ease-out;
}

.nav-buttons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 20px 0;
    margin-top: auto;
}

.page-indicator {
    font-size: 14px;
    color: #fff;
    background: rgba(255, 255, 255, 0.2);
    padding: 4px 14px;
    border-radius: 20px;
}

.btn {
    padding: 10px 24px;
    border: none;
    border-radius: 12px;
    font-size: 15px;
    cursor: pointer;
    transition: all 0.3s ease;
    font-family: inherit;
}

.btn-back {
    background: transparent;
    color: #666;
    border: 2px solid #ddd;
}

.btn-back:hover {
    border-color: #667eea;
    color: #667eea;
}

.btn-start {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    padding: 12px 40px;
    font-size: 18px;
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.btn-start:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
}

.btn-nav {
    background: rgba(255, 255, 255, 0.9);
    color: #333;
    min-width: 100px;
}

.btn-nav:hover:not(:disabled) {
    background: white;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.btn-nav:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.btn-next {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
}

.btn-next:hover:not(:disabled) {
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.btn-finish {
    background: linear-gradient(135deg, #43e97b, #38f9d7);
    color: white;
}

.btn-finish:hover {
    box-shadow: 0 4px 15px rgba(67, 233, 123, 0.4);
}

@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
