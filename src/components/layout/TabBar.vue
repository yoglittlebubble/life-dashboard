<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { motion } from 'motion-v'
import { useHaptics } from '@/composables/useHaptics'
import PenLine from 'lucide-vue-next/dist/esm/icons/pen-line.js'
import Grid3x3 from 'lucide-vue-next/dist/esm/icons/grid-3x3.js'
import Settings from 'lucide-vue-next/dist/esm/icons/settings.js'

const route = useRoute()
const router = useRouter()
const haptics = useHaptics()

const TABS = [
  { key: 'today', label: '今日', icon: PenLine, to: '/today' },
  { key: 'heatmap', label: '热力图', icon: Grid3x3, to: '/heatmap' },
  { key: 'settings', label: '设置', icon: Settings, to: '/settings' },
]

const active = computed(() => route.meta?.tab ?? 'today')

function go(tab) {
  if (tab.key === active.value) return
  haptics.tap()
  router.push(tab.to)
}
</script>

<template>
  <nav class="tabbar" aria-label="主导航">
    <motion.button
      v-for="tab in TABS"
      :key="tab.key"
      type="button"
      class="tab"
      :class="{ on: active === tab.key }"
      :aria-current="active === tab.key ? 'page' : undefined"
      :while-press="{ scale: 0.9 }"
      :transition="{ type: 'spring', stiffness: 520, damping: 32 }"
      @click="go(tab)"
    >
      <motion.span
        v-if="active === tab.key"
        class="tab-pill"
        layout-id="tab-pill"
        :transition="{ type: 'spring', stiffness: 520, damping: 34 }"
      />
      <component :is="tab.icon" :size="22" :stroke-width="2" class="tab-icon" />
      <span class="tab-label">{{ tab.label }}</span>
    </motion.button>
  </nav>
</template>

<style scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  display: flex;
  justify-content: center;
  gap: var(--s-2);
  padding: var(--s-2) var(--s-4) calc(var(--safe-bottom) + var(--s-2));
  /* 不用 color-mix()：旧 WebView 不支持。
     亮色主题下 --bg 是近白色，半透明会透出页面内容（表现为彩色光晕），
     因此底色用不透明的 --bg-2，再叠一层高不透明度的 --bg 覆盖。 */
  background: var(--bg-2);
  background: rgba(var(--bg-rgb), 0.96);
  backdrop-filter: blur(16px) saturate(1.4);
  border-top: 1px solid var(--border);
}

.tab {
  position: relative;
  flex: 1;
  max-width: 120px;
  min-height: 52px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border-radius: var(--r-lg);
  color: var(--text-3);
  transition: color var(--dur-2) var(--ease-out);
}

.tab.on {
  color: rgba(var(--accent-rgb), 1);
}

.tab-pill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: rgba(var(--accent-rgb), 0.14);
}

.tab-icon {
  position: relative;
  z-index: 1;
}

.tab-label {
  position: relative;
  z-index: 1;
  font-size: 11px;
  font-weight: 600;
}
</style>
