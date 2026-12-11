<script setup>
import { motion, AnimatePresence } from 'motion-v'
import { useUiStore } from '@/stores/ui'
import CircleCheck from 'lucide-vue-next/dist/esm/icons/circle-check.js'
import CircleAlert from 'lucide-vue-next/dist/esm/icons/circle-alert.js'
import Info from 'lucide-vue-next/dist/esm/icons/info.js'

const ui = useUiStore()

const TONE_ICON = { success: CircleCheck, error: CircleAlert, info: Info }
</script>

<template>
  <Teleport to="body">
    <div class="toast-host" aria-live="polite">
      <AnimatePresence>
        <motion.div
          v-for="t in ui.toasts"
          :key="t.id"
          layout
          class="toast"
          :class="`toast--${t.tone}`"
          :initial="{ opacity: 0, y: 16, scale: 0.96 }"
          :animate="{ opacity: 1, y: 0, scale: 1 }"
          :exit="{ opacity: 0, y: 8, scale: 0.96 }"
          :transition="{ type: 'spring', stiffness: 520, damping: 32 }"
        >
          <component :is="TONE_ICON[t.tone] ?? Info" :size="18" class="toast-icon" />
          <span class="toast-text">{{ t.text }}</span>
          <button
            v-if="t.action"
            class="toast-action"
            @click="t.action.run(); ui.dismiss(t.id)"
          >
            {{ t.action.label }}
          </button>
        </motion.div>
      </AnimatePresence>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-host {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(var(--tabbar-h) + var(--safe-bottom) + var(--s-4));
  z-index: 160;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s-2);
  padding: 0 var(--s-4);
  pointer-events: none;
}

.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  max-width: min(420px, 100%);
  padding: 10px 14px;
  border-radius: var(--r-md);
  background: var(--bg-4);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-2);
  font-size: 14px;
}

.toast-icon {
  flex-shrink: 0;
  color: rgba(var(--accent-rgb), 1);
}

.toast--error .toast-icon {
  color: var(--danger);
}

.toast-text {
  flex: 1;
  min-width: 0;
}

.toast-action {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: var(--r-sm);
  background: rgba(var(--accent-rgb), 0.16);
  color: rgba(var(--accent-rgb), 1);
  font-size: 13px;
  font-weight: 700;
}
</style>
