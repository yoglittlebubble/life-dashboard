<script setup>
import { computed } from 'vue'
import { buildRamp } from '@/utils/color'

const props = defineProps({
  mode: { type: String, default: 'ramp' }, // ramp | segments
  color: { type: String, default: '#39d353' },
  theme: { type: String, default: 'dark' },
})

const ramp = computed(() => buildRamp(props.color, props.theme))
</script>

<template>
  <div class="legend dim">
    <template v-if="mode === 'ramp'">
      <span>少</span>
      <i class="sw" :style="{ background: 'var(--heat-0)' }" />
      <i v-for="(c, i) in ramp" :key="i" class="sw" :style="{ background: c }" />
      <span>多</span>
    </template>
    <template v-else>
      <span>每格按当日各爱好强度占比分段着色</span>
    </template>
  </div>
</template>

<style scoped>
.legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  font-size: 11px;
  margin-top: var(--s-3);
}

.sw {
  width: 11px;
  height: 11px;
  border-radius: 3px;
}
</style>
