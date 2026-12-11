import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './app/router'
import { initDb } from '@/db/db'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import '@/styles/base.css'

async function bootstrap() {
  const { needsOnboarding } = await initDb()

  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  app.use(router)

  const life = useLifeStore(pinia)
  const ui = useUiStore(pinia)
  await Promise.all([life.init(), ui.init()])

  // 首次启动且没有任何爱好 → 引导页
  if (needsOnboarding && router.currentRoute.value.name !== 'onboarding') {
    await router.replace('/onboarding')
  }

  app.mount('#app')

  // PWA：仅生产构建注册 Service Worker，避免干扰开发热更新
  if (import.meta.env.PROD) {
    const { registerSW } = await import('virtual:pwa-register')
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        // 不打断正在进行的打卡：只弹一条可点击的提示
        ui.toast({
          text: '有新版本可用',
          tone: 'info',
          duration: 0,
          action: { label: '更新', run: () => updateSW(true) },
        })
      },
    })
  }
}

bootstrap().catch((err) => {
  console.error('[bootstrap]', err)
  const el = document.getElementById('app')
  if (el) {
    el.innerHTML = '<div class="boot">启动失败，请刷新重试</div>'
  }
})
