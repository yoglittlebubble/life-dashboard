<script setup>
import { motion } from 'motion-v'
import { fadeUp } from '@/app/motion'

defineProps({
  icon: { type: String, default: '✨' },
  title: { type: String, required: true },
  hint: { type: String, default: '' },
})
</script>

<template>
  <motion.div class="empty card" v-bind="fadeUp">
    <div class="glyph">{{ icon }}</div>
    <h3 class="title">{{ title }}</h3>
    <p v-if="hint" class="hint dim">{{ hint }}</p>
    <slot />
  </motion.div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s-2);
  padding: var(--s-7) var(--s-4);
  text-align: center;
}

.glyph {
  font-size: 34px;
  line-height: 1;
  margin-bottom: var(--s-1);
}

.title {
  font-size: 16px;
  font-weight: 700;
}

.hint {
  font-size: 13px;
  max-width: 30ch;
}
</style>
