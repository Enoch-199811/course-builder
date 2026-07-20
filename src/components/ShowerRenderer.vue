<template>
    <div class="shower-renderer">
        <!-- 知识型 shower -->
        <div v-if="shower.type === 'knowledge'" class="shower knowledge-shower">
            <div class="shower-header">
                <span class="badge badge-knowledge">📖 知识</span>
                <h2 class="shower-name">{{ shower.name }}</h2>
            </div>
            <div class="knowledge-content">
                <div
                    v-for="(para, idx) in shower.content"
                    :key="idx"
                    class="knowledge-para"
                    v-html="renderMarkdown(para)"
                ></div>
            </div>
        </div>

        <!-- 问题型 shower -->
        <div
            v-else-if="shower.type === 'question'"
            class="shower question-shower"
        >
            <div class="shower-header">
                <span class="badge badge-question">❓ 问题</span>
            </div>
            <div class="question-content">
                <p
                    class="question-text"
                    v-html="renderMarkdown(shower.question)"
                ></p>

                <div class="answer-area">
                    <input
                        v-model="userAnswer"
                        type="text"
                        class="answer-input"
                        placeholder="请输入你的答案..."
                        @keyup.enter="checkAnswer"
                        :disabled="answered"
                    />
                    <button
                        class="btn btn-check"
                        @click="checkAnswer"
                        :disabled="answered || !userAnswer.trim()"
                    >
                        确认
                    </button>
                </div>

                <!-- 回答结果反馈 -->
                <div
                    v-if="answered"
                    class="answer-feedback"
                    :class="isCorrect ? 'correct' : 'wrong'"
                >
                    <div class="feedback-icon">
                        {{ isCorrect ? "✅" : "❌" }}
                    </div>
                    <div class="feedback-text">
                        <p v-if="isCorrect">
                            <strong>回答正确！</strong>
                            {{ shower.explaination || "恭喜你！" }}
                        </p>
                        <p v-else>
                            <strong>回答错误。</strong>
                            正确答案是：<span class="correct-answer">{{
                                shower.answer
                            }}</span>
                        </p>
                    </div>
                    <div
                        v-if="!isCorrect && shower.explaination"
                        class="explaination"
                    >
                        {{ shower.explaination }}
                    </div>
                </div>

                <!-- 跳过按钮（如果未回答） -->
                <div v-if="!answered" class="skip-area">
                    <button class="btn btn-skip" @click="skipQuestion">
                        跳过此题 →
                    </button>
                </div>
            </div>
        </div>

        <!-- 未知类型 -->
        <div v-else class="shower unknown-shower">
            <p>⚠️ 未知的 shower 类型：{{ shower.type }}</p>
        </div>
    </div>
</template>

<script>
import { renderMarkdown } from "../utils/courseParser.js";

export default {
    name: "ShowerRenderer",
    props: {
        shower: { type: Object, required: true },
        showerIndex: { type: Number, required: true },
        totalShowders: { type: Number, required: true },
    },
    data() {
        return {
            userAnswer: "",
            answered: false,
            isCorrect: false,
        };
    },
    methods: {
        renderMarkdown,
        checkAnswer() {
            if (!this.userAnswer.trim()) return;
            // 标准化比较：去掉前后空格，忽略大小写
            const userAns = this.userAnswer.trim().toLowerCase();
            const correctAns = String(this.shower.answer).trim().toLowerCase();
            this.isCorrect = userAns === correctAns;
            this.answered = true;
        },
        skipQuestion() {
            this.answered = true;
            this.isCorrect = false;
        },
    },
    watch: {
        shower() {
            // 切换 shower 时重置状态
            this.userAnswer = "";
            this.answered = false;
            this.isCorrect = false;
        },
    },
};
</script>

<style scoped>
.shower-renderer {
    flex: 1;
    display: flex;
    flex-direction: column;
}

.shower {
    flex: 1;
    background: rgba(255, 255, 255, 0.95);
    border-radius: 20px;
    padding: 30px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    animation: fadeIn 0.3s ease-out;
}

.shower-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 2px solid #f0f0f0;
}

.badge {
    padding: 4px 12px;
    border-radius: 20px;
    font-size: 13px;
    font-weight: 600;
    flex-shrink: 0;
}

.badge-knowledge {
    background: #e3f2fd;
    color: #1976d2;
}

.badge-question {
    background: #fff3e0;
    color: #e65100;
}

.shower-name {
    font-size: 20px;
    color: #333;
}

/* 知识内容样式 */
.knowledge-content {
    line-height: 1.8;
    font-size: 16px;
    color: #444;
}

.knowledge-para {
    margin-bottom: 16px;
    padding: 12px 16px;
    background: #f8f9ff;
    border-radius: 12px;
    border-left: 4px solid #667eea;
}

.knowledge-para:deep(code) {
    background: #e8eaf6;
    padding: 2px 8px;
    border-radius: 4px;
    font-family: "Courier New", monospace;
    font-size: 14px;
    color: #5c6bc0;
}

.knowledge-para:deep(strong) {
    color: #5a3d8a;
}

/* 问题内容样式 */
.question-content {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.question-text {
    font-size: 20px;
    font-weight: 600;
    color: #333;
    line-height: 1.7;
    padding: 16px 20px;
    background: #fff8e1;
    border-radius: 12px;
    border: 2px dashed #ffd54f;
}

.answer-area {
    display: flex;
    gap: 12px;
    align-items: center;
}

.answer-input {
    flex: 1;
    padding: 12px 16px;
    border: 2px solid #ddd;
    border-radius: 12px;
    font-size: 16px;
    outline: none;
    transition: border-color 0.3s;
    font-family: inherit;
}

.answer-input:focus {
    border-color: #667eea;
}

.answer-input:disabled {
    background: #f5f5f5;
}

.btn-check {
    padding: 12px 24px;
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    border: none;
    border-radius: 12px;
    font-size: 15px;
    cursor: pointer;
    transition: all 0.3s;
    font-family: inherit;
    white-space: nowrap;
}

.btn-check:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.btn-check:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.answer-feedback {
    padding: 16px 20px;
    border-radius: 12px;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    flex-wrap: wrap;
}

.answer-feedback.correct {
    background: #e8f5e9;
    border: 2px solid #66bb6a;
}

.answer-feedback.wrong {
    background: #ffebee;
    border: 2px solid #ef5350;
}

.feedback-icon {
    font-size: 28px;
    flex-shrink: 0;
}

.feedback-text {
    flex: 1;
    font-size: 15px;
    line-height: 1.6;
}

.correct-answer {
    font-weight: bold;
    color: #e65100;
    background: #fff3e0;
    padding: 2px 10px;
    border-radius: 4px;
}

.explaination {
    width: 100%;
    padding: 12px 16px;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 8px;
    font-size: 14px;
    color: #666;
    line-height: 1.6;
}

.skip-area {
    text-align: center;
}

.btn-skip {
    background: transparent;
    border: 2px solid #ddd;
    color: #999;
    padding: 8px 20px;
    border-radius: 20px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.3s;
    font-family: inherit;
}

.btn-skip:hover {
    border-color: #667eea;
    color: #667eea;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
