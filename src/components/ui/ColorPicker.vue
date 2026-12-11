<script setup>
import { computed } from 'vue'
import { motion } from 'motion-v'
import { PALETTE, fromHue, hexToHsl, buildRamp, inkOn } from '@/utils/color'
import { useUiStore } from '@/stores/ui'

const props = defineProps({
  modelValue: { type: String, required: true },
  /** 额外快捷色（如「取自爱好」） */
  swatches: { type: Array, default: () => [] },
  showRamp: { type: Boolean, default: true },
})
const emit = defineEmits(['update:modelValue'])

const ui = useUiStore()
const hue = computed(() => hexToHsl(props.modelValue).h)
const ramp = computed(() => buildRamp(props.modelValue, ui.resolvedTheme))
/** 快捷色里去掉精选色板已有的颜色（大小写不敏感比较） */
const extraSwatches = computed(() => {
  const inPalette = new Set(PALETTE.map((c) => c.toLowerCase()))
  return props.swatches.filter((c) => !inPalette.has(String(c).toLowerCase()))
})

function pick(color) {
  emit('update:modelValue', color)
}

function onHue(event) {
  pick(fromHue(Number(event.target.value)))
}
</script>

<template>
  <div class="picker">
    <!-- 额外快捷色（如「取自爱好」）：去掉与精选色板重复的，避免出现两行相同颜色 -->
    <div v-if="extraSwatches.length" class="swatches">
      <motion.button
        v-for="c in extraSwatches"
        :key="`extra-${c}`"
        type="button"
        class="swatch"
        :class="{ on: modelValue.toLowerCase() === c.toLowerCase() }"
        :style="{ background: c }"
        :aria-label="`颜色 ${c}`"
        :while-press="{ scale: 0.9 }"
        @click="pick(c)"
      />
    </div>

    <div class="swatches">
      <motion.button
        v-for="c in PALETTE"
        :key="c"
        type="button"
        class="swatch"
        :class="{ on: modelValue.toLowerCase() === c.toLowerCase() }"
        :style="{ background: c }"
        :aria-label="`颜色 ${c}`"
        :while-press="{ scale: 0.9 }"
        @click="pick(c)"
      />
    </div>

    <label class="hue">
      <span class="field-label">色相</span>
      <input
        type="range"
        min="0"
        max="359"
        :value="hue"
        class="hue-slider"
        @input="onHue"
      >
    </label>

    <label class="native">
      <span class="field-label">自定义</span>
      <span class="native-row">
        <input type="color" :value="modelValue" class="native-input" @input="pick($event.target.value)">
        <code class="native-hex">{{ modelValue }}</code>
      </span>
    </label>

    <div v-if="showRamp" class="ramp" aria-label="四级强度预览">
      <span
        v-for="(c, i) in ramp"
        :key="i"
        class="ramp-step"
        :style="{ background: c, color: inkOn(c) }"
      >
        {{ i + 1 }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.picker {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}

.swatches {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: var(--s-2);
}

.swatch {
  aspect-ratio: 1;
  width: 100%;
  border-radius: var(--r-sm);
  border: 2px solid transparent;
  box-shadow: 0 0 0 1px var(--border) inset;
  min-height: 32px;
}

.swatch.on {
  border-color: var(--text);
  box-shadow: 0 0 0 2px var(--bg-2) inset;
}

.hue,
.native {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.hue-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    hsl(0 72% 60%),
    hsl(60 72% 60%),
    hsl(120 72% 60%),
    hsl(180 72% 60%),
    hsl(240 72% 60%),
    hsl(300 72% 60%),
    hsl(360 72% 60%)
  );
  cursor: pointer;
}

.hue-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fff;
  border: 3px solid var(--bg-2);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.hue-slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  border: 3px solid var(--bg-2);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.native-row {
  display: flex;
  align-items: center;
  gap: var(--s-3);
}

.native-input {
  width: 52px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: none;
  cursor: pointer;
}

.native-hex {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  color: var(--text-2);
}

.ramp {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--s-1);
}

.ramp-step {
  height: 36px;
  border-radius: var(--r-sm);
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  box-shadow: 0 0 0 1px var(--border) inset;
}
</style>
