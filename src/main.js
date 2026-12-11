import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { seedIfEmpty } from '@/db/db'
import '@/styles/base.css'

async function bootstrap() {
  await seedIfEmpty()
  createApp(App).use(createPinia()).mount('#app')

  // PWA：仅生产构建注册 Service Worker，避免干扰开发热更新
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }
}

bootstrap()
