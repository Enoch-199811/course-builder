<template>
    <div class="module-selector">
        <h2 class="selector-title">{{ t("app.select_module") }}</h2>
        <div class="module-wave">
            <div
                v-for="(mod, index) in modules"
                :key="index"
                class="module-card"
                :style="cardStyle(index)"
                @click="$emit('select-module', mod)"
            >
                <div class="module-icon">
                    <img
                        v-if="mod.icon"
                        :src="resolveIcon(mod.icon)"
                        :alt="mod.name"
                    />
                    <span v-else class="icon-placeholder">{{ index + 1 }}</span>
                </div>
                <div class="module-info">
                    <h3 class="module-name">{{ mod.name }}</h3>
                    <p v-if="mod.introduction && mod.introduction.length > 0" class="module-desc">
                        {{ mod.introduction[0] }}{{ mod.introduction.length > 1 ? '...' : '' }}
                    </p>
                    <p class="module-level-count">
                        {{ t("module.level_count", { count: mod.content ? mod.content.length : 0 }) }}
                    </p>
                </div>
                <div class="module-arrow">→</div>
            </div>
        </div>
    </div>
</template>

<script>
import { resolveIconPath } from "../utils/courseParser.js";
import { t } from "../utils/i18n.js";

export default {
    name: "ModuleSelector",
    props: {
        modules: {
            type: Array,
            required: true,
        },
    },
    emits: ["select-module"],
    methods: {
        t,
        cardStyle(index) {
            const offset = index % 2 === 0 ? "translateY(0)" : "translateY(-8px)";
            const delay = index * 0.1;
            return {
                animationDelay: `${delay}s`,
                "--wave-offset": offset,
            };
        },
        resolveIcon(iconStr) {
            return resolveIconPath(iconStr);
        },
    },
};
</script>

<style scoped>
.module-selector {
    padding: 10px 0;
}

.selector-title {
    text-align: center;
    font-size: 24px;
    margin-bottom: 30px;
    color: white;
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
}

.module-wave {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.module-card {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px 24px;
    background: rgba(255, 255, 255, 0.95);
    border-radius: 16px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    cursor: pointer;
    transition: all 0.3s ease;
    animation: waveIn 0.5s ease-out both;
    transform: var(--wave-offset);
    position: relative;
    overflow: hidden;
}

.module-card::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    background: linear-gradient(180deg, #667eea, #764ba2);
    opacity: 0;
    transition: opacity 0.3s ease;
}

.module-card:hover {
    transform: var(--wave-offset) translateX(8px) scale(1.01);
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
}

.module-card:hover::before {
    opacity: 1;
}

.module-card:active {
    transform: var(--wave-offset) scale(0.98);
}

.module-icon {
    flex-shrink: 0;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea, #764ba2);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
}

.module-icon img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.icon-placeholder {
    font-size: 24px;
    font-weight: bold;
    color: white;
}

.module-info {
    flex: 1;
    min-width: 0;
}

.module-name {
    font-size: 20px;
    color: #333;
    margin-bottom: 4px;
}

.module-desc {
    font-size: 14px;
    color: #888;
    line-height: 1.5;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.module-level-count {
    font-size: 12px;
    color: #aaa;
    margin-top: 4px;
}

.module-arrow {
    font-size: 24px;
    color: #ccc;
    transition: all 0.3s ease;
    flex-shrink: 0;
}

.module-card:hover .module-arrow {
    color: #667eea;
    transform: translateX(4px);
}

@keyframes waveIn {
    from {
        opacity: 0;
        transform: translateY(20px) var(--wave-offset);
    }
    to {
        opacity: 1;
        transform: translateY(0) var(--wave-offset);
    }
}
</style>
