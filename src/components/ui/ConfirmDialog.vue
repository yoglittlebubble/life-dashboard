<script setup>
import { ref, watch, computed } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import { popIn, maskFade } from '@/app/motion'
import { useBackDismiss } from '@/composables/useBackDismiss'
import AppButton from './AppButton.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '确认操作' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: '确定' },
  cancelText: { type: String, default: '取消' },
  danger: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm', 'cancel'])

const openRef = ref(props.open)
watch(
  () => props.open,
  (v) => {
    openRef.value = v
  },
)

useBackDismiss(openRef, () => emit('cancel'))

const busy = ref(false)
const variant = computed(() => (props.danger ? 'danger' : 'primary'))

async function confirm() {
  if (busy.value) return
  busy.value = true
  try {
    await new Promise((resolve) => setTimeout(resolve, 0))
    emit('confirm')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <AnimatePresence>
      <div v-if="open" class="dialog-root">
        <motion.div class="dialog-mask" v-bind="maskFade" @click="emit('cancel')" />
        <motion.div
          class="dialog"
          role="alertdialog"
          aria-modal="true"
          v-bind="popIn"
        >
          <h2 class="dialog-title">{{ title }}</h2>
          <p v-if="message" class="dialog-message dim">{{ message }}</p>
          <slot />
          <div class="dialog-actions">
            <AppButton block @click="emit('cancel')">{{ cancelText }}</AppButton>
            <AppButton block :variant="variant" :disabled="busy" @click="confirm">
              {{ confirmText }}
            </AppButton>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  </Teleport>
</template>

<style scoped>
.dialog-root {
  position: fixed;
  inset: 0;
  z-index: 140;
  display: grid;
  place-items: center;
  padding: var(--s-5);
}

.dialog-mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
}

.dialog {
  position: relative;
  width: 100%;
  max-width: 360px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-3);
  padding: var(--s-5);
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}

.dialog-title {
  font-size: 18px;
  font-weight: 700;
}

.dialog-message {
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-line;
}

.dialog-actions {
  display: flex;
  gap: var(--s-2);
  margin-top: var(--s-2);
}
</style>
