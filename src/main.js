import { createApp } from 'vue';
import App from './App.vue';
import { initI18n } from './utils/i18n.js';

async function bootstrap() {
    await initI18n();
    const app = createApp(App);
    app.mount('#app');
}

bootstrap();
