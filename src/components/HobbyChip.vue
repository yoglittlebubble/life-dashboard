<script setup>
import { computed } from 'vue'
import { useLifeStore } from '@/stores/life'
import { INTENSITY_COLORS, INTENSITY_LABELS } from '@/constants'

const props = defineProps({
  hobby: { type: Object, required: true },
})
const emit = defineEmits(['detail'])

const store = useLifeStore()
const entry = computed(() => store.dayEntries.get(props.hobby.id))
const intensity = computed(() => entry.value?.intensity ?? 0)

const bg = computed(() =>
  intensity.value === 0 ? 'var(--bg-card)' : INTENSITY_COLORS[intensity.value - 1],
)

// 轻点打卡循环；长按（450ms）打开详情面板
let pressTimer = null
let longPressed = false

function onPointerDown() {
  longPressed = false
  pressTimer = setTimeout(() => {
    longPressed = true
    emit('detail', props.hobby)
  }, 450)
}

function onPointerUp() {
  clearTimeout(pressTimer)
  if (!longPressed) store.cycle(props.hobby.id)
}

function onPointerCancel() {
  clearTimeout(pressTimer)
  longPressed = true // 滚动打断时不触发打卡
}
</script>

<template>
  <button
    class="chip"
    :style="{ background: bg, borderColor: intensity ? 'transparent' : 'var(--border)' }"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @pointerleave="onPointerCancel"
    @contextmenu.prevent
  >
    <span class="emoji">{{ hobby.emoji }}</span>
    <span class="name">{{ hobby.name }}</span>
    <span v-if="intensity" class="level">{{ INTENSITY_LABELS[intensity] }}</span>
    <span v-if="entry?.photoId" class="photo-badge">📷</span>
    <span v-if="intensity" class="dots">
      <i v-for="n in 4" :key="n" :class="{ lit: n <= intensity }" />
    </span>
  </button>
</template>

<style scoped>
.chip {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 12px;
  min-height: 92px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  text-align: left;
  user-select: none;
  touch-action: manipulation;
  transition:
    background 0.15s,
    transform 0.1s;
}

.chip:active {
  transform: scale(0.96);
}

.emoji {
  font-size: 22px;
}

.name {
  font-weight: 700;
  font-size: 15px;
}

.level {
  font-size: 11px;
  opacity: 0.85;
}

.photo-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  font-size: 12px;
}

.dots {
  position: absolute;
  bottom: 10px;
  right: 10px;
  display: flex;
  gap: 3px;
}

.dots i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
}

.dots i.lit {
  background: #fff;
}
</style>
