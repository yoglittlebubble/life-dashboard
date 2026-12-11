<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { motion, AnimatePresence } from 'motion-v'
import { pageVariants, subPageVariants } from '@/app/motion'
import { transitionDirection } from '@/app/router'
import { useUiStore } from '@/stores/ui'
import TabBar from './TabBar.vue'

const route = useRoute()
const ui = useUiStore()

/** 转场方向：按路由层级序号决定左右；子页面自下而上 */
const variants = computed(() => {
  if (route.meta?.sub) return subPageVariants(ui.reduceMotion)
  return pageVariants(transitionDirection(), ui.reduceMotion)
})

const showTabBar = computed(() => !route.meta?.plain)
</script>

<template>
  <div class="shell">
    <AnimatePresence mode="wait">
      <motion.main
        :key="route.path"
        class="shell-main"
        v-bind="variants"
      >
        <slot />
      </motion.main>
    </AnimatePresence>
    <TabBar v-if="showTabBar" />
  </div>
</template>

<style scoped>
.shell {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.shell-main {
  flex: 1;
  min-width: 0;
}
</style>
