<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { motion } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { APP_NAME, APP_VERSION } from '@/constants'
import { MODE_OPTIONS } from '@/constants/theme'
import ChevronRight from 'lucide-vue-next/dist/esm/icons/chevron-right.js'
import LayoutGrid from 'lucide-vue-next/dist/esm/icons/layout-grid.js'
import Palette from 'lucide-vue-next/dist/esm/icons/palette.js'
import Database from 'lucide-vue-next/dist/esm/icons/database.js'
import Info from 'lucide-vue-next/dist/esm/icons/info.js'
import { staggerDelay } from '@/app/motion'

const router = useRouter()
const store = useLifeStore()
const ui = useUiStore()

const themeLabel = computed(
  () => MODE_OPTIONS.find((m) => m.value === ui.themeMode)?.label ?? '暗色',
)

const entries = computed(() => [
  {
    to: '/settings/hobbies',
    icon: LayoutGrid,
    title: '爱好管理',
    sub: `${store.hobbies.length} 个爱好 · 排序、分组、图标与颜色`,
  },
  {
    to: '/settings/appearance',
    icon: Palette,
    title: '外观',
    sub: `主题 ${themeLabel.value} · 强调色与热力图配色`,
  },
  {
    to: '/settings/data',
    icon: Database,
    title: '数据备份',
    sub: '导出 / 导入，数据只存于本机',
  },
])

function go(to) {
  router.push(to)
}
</script>

<template>
  <section class="page">
    <h1 class="page-title">设置</h1>

    <div class="list">
      <motion.button
        v-for="(item, i) in entries"
        :key="item.to"
        type="button"
        class="card item"
        :initial="{ opacity: 0, y: 12 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ type: 'spring', stiffness: 260, damping: 26, delay: staggerDelay(i) }"
        :while-press="{ scale: 0.98 }"
        @click="go(item.to)"
      >
        <span class="glyph">
          <component :is="item.icon" :size="20" />
        </span>
        <span class="text">
          <span class="title">{{ item.title }}</span>
          <span class="sub dim">{{ item.sub }}</span>
        </span>
        <ChevronRight :size="18" class="chev" />
      </motion.button>
    </div>

    <h2 class="sec-title">关于</h2>
    <div class="card about">
      <div class="about-row">
        <Info :size="18" class="dim" />
        <span>{{ APP_NAME }} v{{ APP_VERSION }}</span>
      </div>
      <p class="dim about-text">
        离线 PWA。所有数据 100% 存于本机 IndexedDB，无任何网络请求；换机或清浏览器数据前请先导出备份。
      </p>
    </div>
  </section>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.item {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  width: 100%;
  text-align: left;
  padding: var(--s-3) var(--s-4);
}

.glyph {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--r-md);
  background: rgba(var(--accent-rgb), 0.14);
  color: rgba(var(--accent-rgb), 1);
  flex-shrink: 0;
}

.text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.title {
  font-size: 15px;
  font-weight: 700;
}

.sub {
  font-size: 12px;
}

.chev {
  color: var(--text-3);
  flex-shrink: 0;
}

.about {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.about-row {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  font-size: 14px;
  font-weight: 600;
}

.about-text {
  font-size: 12px;
  line-height: 1.6;
}
</style>
