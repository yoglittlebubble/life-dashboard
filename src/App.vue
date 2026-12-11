<script setup>
import { computed } from 'vue'
import { MotionConfig } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import AppShell from '@/components/layout/AppShell.vue'
import ToastHost from '@/components/ui/ToastHost.vue'

const store = useLifeStore()
const ui = useUiStore()

const ready = computed(() => store.ready && ui.ready)
</script>

<template>
  <MotionConfig :reduced-motion="ui.reduceMotion ? 'always' : 'user'">
    <AppShell v-if="ready">
      <RouterView />
    </AppShell>
    <div v-else class="boot">加载中…</div>
    <ToastHost />
  </MotionConfig>
</template>

<style scoped>
.boot {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  color: var(--text-3);
  font-size: 14px;
}
</style>
