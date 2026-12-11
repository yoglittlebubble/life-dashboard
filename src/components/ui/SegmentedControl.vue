<script setup>
import { motion } from 'motion-v'

defineProps({
  modelValue: { type: String, required: true },
  options: { type: Array, required: true }, // [{ value, label, icon? }]
  layoutId: { type: String, default: 'seg' },
})
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div class="seg" role="radiogroup">
    <button
      v-for="opt in options"
      :key="opt.value"
      type="button"
      class="seg-item"
      :class="{ on: modelValue === opt.value }"
      role="radio"
      :aria-checked="modelValue === opt.value"
      @click="emit('update:modelValue', opt.value)"
    >
      <motion.span
        v-if="modelValue === opt.value"
        class="seg-pill"
        :layout-id="layoutId"
        :transition="{ type: 'spring', stiffness: 520, damping: 34 }"
      />
      <span class="seg-label">{{ opt.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.seg {
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: var(--r-md);
  background: var(--bg-3);
  border: 1px solid var(--border);
}

.seg-item {
  position: relative;
  flex: 1;
  min-height: 40px;
  padding: 0 var(--s-3);
  border-radius: calc(var(--r-md) - 3px);
  color: var(--text-2);
  font-size: 14px;
  font-weight: 600;
  transition: color var(--dur-1) var(--ease-out);
  white-space: nowrap;
}

.seg-item.on {
  color: var(--accent-ink);
}

.seg-pill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: rgba(var(--accent-rgb), 1);
  box-shadow: 0 2px 10px rgba(var(--accent-rgb), 0.35);
}

.seg-label {
  position: relative;
  z-index: 1;
}
</style>
