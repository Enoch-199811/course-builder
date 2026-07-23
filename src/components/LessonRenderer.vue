<template>
    <div class="lesson-renderer">
        <!-- Header navigation -->
        <div class="lesson-header">
            <button class="btn btn-back" @click="$emit('back')">
                ← {{ t("lesson.back_to_module") }}
            </button>
            <div class="lesson-progress">
                <span class="progress-text">
                    {{ t("lesson.lesson_x_of_y", { index: lessonIndex + 1, total: totalLessons }) }}
                </span>
                <div class="progress-bar">
                    <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
                </div>
            </div>
            <div class="module-name-display">📖 {{ moduleName }}</div>
        </div>

        <!-- Main content area (page switching) -->
        <div class="content-area">
            <!-- Intro page: lesson introduction -->
            <div v-if="currentPage === 'intro'" class="page intro-page">
                <div class="page-card intro-card">
                    <div class="intro-icon">
                        <img
                            v-if="lesson.icon"
                            :src="resolveIconPath(lesson.icon)"
                            :alt="t('lesson.intro_title', { index: lessonIndex + 1 })"
                        />
                        <span v-else class="icon-placeholder">{{ lessonIndex + 1 }}</span>
                    </div>
                    <h2 class="intro-title">{{ lesson.introduction }}</h2>
                    <p class="intro-hint">{{ t("lesson.ready_hint") }}</p>
                </div>
                <div class="nav-buttons">
                    <button class="btn btn-start" @click="goToFirstShower">{{ t("lesson.start_learning") }}</button>
                </div>
            </div>

            <!-- Shower page -->
            <div v-else class="page shower-page">
                <ShowerRenderer
                    :shower="currentShower"
                    :shower-index="showerIndex"
                    :total-showers="totalShowers"
                    :score-per-correct="scorePerCorrect"
                    :key="showerKey"
                    @score-changed="(s) => $emit('score-changed', s)"
                />
                <div class="nav-buttons">
                    <button class="btn btn-nav" :disabled="showerIndex <= 0" @click="prevShower">
                        ← {{ t("lesson.previous_page") }}
                    </button>
                    <span class="page-indicator">{{ showerIndex + 1 }} / {{ totalShowers }}</span>
                    <button v-if="!isLastShower" class="btn btn-nav btn-next" @click="nextShower">
                        {{ t("lesson.next_page") }}
                    </button>
                    <button v-else class="btn btn-nav btn-finish" @click="goToNextLesson">
                        {{ isLastLesson ? t("lesson.complete_module") : t("lesson.next_lesson") }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import ShowerRenderer from "./ShowerRenderer.vue";
import { resolveIconPath } from "../utils/courseParser.js";
import { t } from "../utils/i18n.js";

export default {
    name: "LessonRenderer",
    components: {
        ShowerRenderer,
    },
    props: {
        moduleName: { type: String, required: true },
        lesson: { type: Object, required: true },
        lessonIndex: { type: Number, required: true },
        totalLessons: { type: Number, required: true },
        scorePerCorrect: { type: Number, default: 5 },
    },
    emits: ["back", "prev-lesson", "next-lesson", "finish", "score-changed"],
    data() {
        return {
            currentPage: "intro", // 'intro' | 'shower'
            showerIndex: 0,
            showerKey: 0, // Force ShowerRenderer re-render
        };
    },
    computed: {
        totalShowers() {
            return (this.lesson.showers && this.lesson.showers.length) || 0;
        },
        currentShower() {
            if (this.totalShowers === 0) return null;
            return this.lesson.showers[this.showerIndex];
        },
        isLastShower() {
            return this.showerIndex >= this.totalShowers - 1;
        },
        isLastLesson() {
            return this.lessonIndex >= this.totalLessons - 1;
        },
        progressPercent() {
            const total = this.totalLessons;
            const completed = this.lessonIndex;
            return (completed / total) * 100;
        },
    },
    methods: {
        t,
        resolveIconPath,
        goToFirstShower() {
            this.showerIndex = 0;
            this.showerKey++;
            this.currentPage = "shower";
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
        goToNextLesson() {
            this.currentPage = "intro";
            this.showerIndex = 0;
            if (this.isLastLesson) {
                this.$emit("finish");
            } else {
                this.$emit("next-lesson");
            }
        },
    },
    watch: {
        lesson() {
            // Reset to intro page when switching lessons
            this.currentPage = "intro";
            this.showerIndex = 0;
            this.showerKey++;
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

/* Intro page styles */
.intro-page {
    align-items: center;
    justify-content: center;
    text-align: center;
}

.intro-card {
    background: rgba(255, 255, 255, 0.95);
    border-radius: 20px;
    padding: 40px 30px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    max-width: 600px;
    width: 100%;
    animation: fadeInUp 0.5s ease-out;
}

.intro-icon {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea, #764ba2);
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 20px;
    font-size: 36px;
    font-weight: bold;
    color: white;
    overflow: hidden;
}

.intro-icon img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.intro-title {
    font-size: 22px;
    color: #333;
    margin-bottom: 12px;
    line-height: 1.6;
}

.intro-hint {
    color: #999;
    font-size: 14px;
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

/* Common button styles */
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
