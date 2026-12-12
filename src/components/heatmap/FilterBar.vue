<script setup>
import { motion } from 'motion-v'
import IconTile from '@/components/ui/IconTile.vue'
import { useDragScroll } from '@/composables/useDragScroll'
import Grid3x3 from 'lucide-vue-next/dist/esm/icons/grid-3x3.js'

defineProps({
  hobbies: { type: Array, required: true },
  modelValue: { type: String, default: 'all' },
})
const emit = defineEmits(['update:modelValue'])

// 滚动条是隐藏的：桌面端必须靠按住拖动才能横向移动这一栏
const { el, dragging, onPointerDown, onPointerMove, onPointerUp, onClickCapture } = useDragScroll()
</script>

<template>
  <div
    ref="el"
    class="filters scroll-x"
    :class="{ dragging }"
    role="tablist"
    aria-label="按爱好筛选"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @click.capture="onClickCapture"
  >
    <button
      type="button"
      class="chip"
      :class="{ on: modelValue === 'all' }"
      role="tab"
      :aria-selected="modelValue === 'all'"
      @click="emit('update:modelValue', 'all')"
    >
      <span class="chip-icon">
        <Grid3x3 :size="16" />
      </span>
      <span class="chip-text">全部</span>
      <motion.span
        v-if="modelValue === 'all'"
        class="chip-pill"
        layout-id="heat-filter"
        :transition="{ type: 'spring', stiffness: 520, damping: 34 }"
      />
    </button>

    <button
      v-for="h in hobbies"
      :key="h.id"
      type="button"
      class="chip"
      :class="{ on: modelValue === h.id, archived: h.status === 'archived' }"
      role="tab"
      :aria-selected="modelValue === h.id"
      @click="emit('update:modelValue', h.id)"
    >
      <IconTile :icon="h.icon" :color="h.color" :size="22" />
      <span class="chip-text">{{ h.name }}</span>
      <span v-if="h.status === 'archived'" class="chip-tag">归档</span>
      <motion.span
        v-if="modelValue === h.id"
        class="chip-pill"
        layout-id="heat-filter"
        :transition="{ type: 'spring', stiffness: 520, damping: 34 }"
      />
    </button>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  gap: var(--s-2);
  padding: 2px 0 var(--s-3);
  /* 整栏可拖拽：chip 铺满容器，grab 光标比 pointer 更能说明「按住能拖」 */
  cursor: grab;
}

.filters.dragging,
.filters.dragging .chip {
  cursor: grabbing;
}

.chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 12px 0 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-2);
  color: var(--text-2);
  font-size: 13px;
  font-weight: 600;
  flex-shrink: 0;
  white-space: nowrap;
  transition: color var(--dur-1) var(--ease-out);
}

.chip.on {
  color: var(--text);
  border-color: transparent;
}

.chip.archived {
  opacity: 0.7;
}

.chip-icon {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
}

.chip-tag {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 999px;
  background: var(--bg-4);
  color: var(--text-3);
}

.chip-pill {
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  background: rgba(var(--accent-rgb), 0.16);
  box-shadow: 0 0 0 1.5px rgba(var(--accent-rgb), 0.7) inset;
  z-index: -1;
}
</style>
