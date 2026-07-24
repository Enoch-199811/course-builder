import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
    plugins: [vue()],
    build: {
        sourcemap: false,
    },
    define: {
        __PROD__: JSON.stringify(process.env.NODE_ENV === 'production' || !!process.env.VITE_PROD),
    },
});
