<template>
    <div class="app">
        <header class="app-header">
            <h1>📚 {{ courseTitle || "通用教程渲染器" }}</h1>
        </header>

        <main class="app-main">
            <!-- 加载中 -->
            <div v-if="loading" class="loading">
                <p>加载中...</p>
            </div>

            <!-- 错误提示 -->
            <div v-else-if="error" class="error">
                <p>❌ {{ error }}</p>
            </div>

            <!-- Module 选择界面（波浪式） -->
            <ModuleSelector
                v-else-if="modules.length > 0 && !currentModule"
                :modules="modules"
                @select-module="enterModule"
            />

            <!-- 课程渲染界面 -->
            <LessonRenderer
                v-else-if="currentModule && currentLesson !== null"
                :module-name="currentModule.name"
                :lesson="currentModule.content[currentLesson]"
                :lesson-index="currentLesson"
                :total-lessons="currentModule.content.length"
                @back="exitLesson"
                @prev-lesson="prevLesson"
                @next-lesson="nextLesson"
                @finish="finishModule"
            />
        </main>
    </div>
</template>

<script>
import { loadCourseByConf, getCurCourseFromURL } from "./utils/courseParser.js";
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
        };
    },
    methods: {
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
            } catch (err) {
                this.error = `加载教程失败: ${err.message}`;
            } finally {
                this.loading = false;
            }
        },
        enterModule(module) {
            this.currentModule = module;
            this.currentLesson = 0;
        },
        exitLesson() {
            this.currentLesson = null;
        },
        prevLesson() {
            if (this.currentLesson > 0) {
                this.currentLesson--;
            }
        },
        nextLesson() {
            if (this.currentLesson < this.currentModule.content.length - 1) {
                this.currentLesson++;
            }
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
            this.error =
                "请通过 URL 参数指定课程，例如: ?curCourse=samples/sample1/conf.json";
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
    text-align: center;
    margin-bottom: 30px;
    padding: 20px;
    background: rgba(255, 255, 255, 0.9);
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.app-header h1 {
    font-size: 28px;
    margin-bottom: 16px;
    color: #5a3d8a;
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
</style>
