<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import { sheetIn, maskFade } from '@/app/motion'
import { useBackDismiss } from '@/composables/useBackDismiss'
import X from 'lucide-vue-next/dist/esm/icons/x.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
})
const emit = defineEmits(['close'])

const openRef = ref(props.open)
watch(
  () => props.open,
  (v) => {
    openRef.value = v
  },
)

useBackDismiss(openRef, () => emit('close'))

// 下拉关闭：位移超过阈值或速度足够就关
const DISMISS = 96
function onDragEnd(_event, info) {
  if (info.offset.y > DISMISS || info.velocity.y > 520) emit('close')
}

// 面板打开时锁定背景滚动
watch(
  openRef,
  (v) => {
    document.body.style.overflow = v ? 'hidden' : ''
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <AnimatePresence>
      <div v-if="open" class="sheet-root">
        <motion.div
          class="sheet-mask"
          v-bind="maskFade"
          @click="emit('close')"
        />
        <motion.div
          class="sheet"
          v-bind="sheetIn"
          drag="y"
          :drag-constraints="{ top: 0, bottom: 0 }"
          drag-snap-to-origin
          :drag-elastic="{ top: 0, bottom: 0.6 }"
          @drag-end="onDragEnd"
        >
          <div class="grabber" aria-hidden="true" />
          <header v-if="title || $slots.header" class="sheet-head">
            <slot name="header">
              <div class="titles">
                <h2 class="sheet-title">{{ title }}</h2>
                <p v-if="subtitle" class="sheet-sub dim">{{ subtitle }}</p>
              </div>
            </slot>
            <button class="icon-btn" aria-label="关闭" @click="emit('close')">
              <X :size="20" />
            </button>
          </header>
          <div class="sheet-body">
            <slot />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  </Teleport>
</template>

<style scoped>
.sheet-root {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.sheet-mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.56);
  backdrop-filter: blur(4px);
}

.sheet {
  position: relative;
  width: 100%;
  max-width: var(--page-max);
  max-height: 88dvh;
  display: flex;
  flex-direction: column;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-bottom: none;
  border-radius: var(--r-xl) var(--r-xl) 0 0;
  box-shadow: var(--shadow-3);
  padding-bottom: var(--safe-bottom);
  touch-action: none;
}

.grabber {
  width: 40px;
  height: 4px;
  border-radius: 999px;
  background: var(--border-strong);
  margin: 10px auto 2px;
  flex-shrink: 0;
}

.sheet-head {
  display: flex;
  align-items: flex-start;
  gap: var(--s-2);
  padding: var(--s-2) var(--s-4) var(--s-3);
  flex-shrink: 0;
}

.titles {
  flex: 1;
  min-width: 0;
}

.sheet-title {
  font-size: 18px;
  font-weight: 700;
}

.sheet-sub {
  font-size: 13px;
  margin-top: 2px;
}

.sheet-body {
  padding: 0 var(--s-4) var(--s-5);
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
}
</style>
