<script setup>
import { computed } from 'vue'
import { motion } from 'motion-v'

const props = defineProps({
  variant: { type: String, default: 'default' }, // default | primary | danger | ghost
  block: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  type: { type: String, default: 'button' },
})

const emit = defineEmits(['click'])

const cls = computed(() => [
  'btn',
  props.variant === 'primary' && 'btn-primary',
  props.variant === 'danger' && 'btn-danger',
  props.variant === 'ghost' && 'btn-ghost',
  props.block && 'btn-block',
])

function onPress(event) {
  if (props.disabled) return
  emit('click', event)
}
</script>

<template>
  <motion.button
    :class="cls"
    :type="type"
    :disabled="disabled"
    :while-press="disabled ? undefined : { scale: 0.96 }"
    :transition="{ type: 'spring', stiffness: 520, damping: 32 }"
    @click="onPress"
  >
    <slot />
  </motion.button>
</template>
