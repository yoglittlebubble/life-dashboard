<script setup>
import { computed } from 'vue'
import { motion } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { MAX_ENERGY, ENERGY_LABELS, ENERGY_EMOJI } from '@/constants'
import { useHaptics } from '@/composables/useHaptics'

const store = useLifeStore()
const haptics = useHaptics()

const levels = Array.from({ length: MAX_ENERGY }, (_, i) => i + 1)
const label = computed(() =>
  store.dayEnergy ? ENERGY_LABELS[store.dayEnergy] : '未记录（可选）',
)

function pick(level) {
  haptics.tap()
  // 再点当前档位 = 清除（可选记录，不强制）
  store.setEnergy(store.dayEnergy === level ? null : level)
}
</script>

<template>
  <section class="energy card">
    <div class="head">
      <span class="title">今日状态</span>
      <span class="dim">{{ label }}</span>
    </div>
    <div class="levels">
      <motion.button
        v-for="lv in levels"
        :key="lv"
        type="button"
        class="level"
        :class="{ on: store.dayEnergy != null && lv <= store.dayEnergy, top: lv === store.dayEnergy }"
        :aria-label="ENERGY_LABELS[lv]"
        :aria-pressed="lv === store.dayEnergy"
        :animate="{ scale: lv === store.dayEnergy ? [0.9, 1.08, 1] : 1 }"
        :transition="{ duration: 0.28 }"
        @click="pick(lv)"
      >
        <span class="fill" :style="{ opacity: store.dayEnergy != null && lv <= store.dayEnergy ? 1 : 0 }" />
        <span class="emoji">{{ ENERGY_EMOJI[lv - 1] }}</span>
      </motion.button>
    </div>
  </section>
</template>

<style scoped>
.energy {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 13px;
}

.title {
  font-weight: 600;
}

.levels {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--s-2);
}

.level {
  position: relative;
  height: 48px;
  border-radius: var(--r-md);
  border: 1px solid var(--border);
  background: var(--bg-3);
  overflow: hidden;
  display: grid;
  place-items: center;
}

.level.on {
  border-color: transparent;
}

.level.top {
  box-shadow: 0 0 0 2px rgba(var(--accent-rgb), 0.8);
}

.fill {
  position: absolute;
  inset: 0;
  background: rgba(var(--accent-rgb), 0.22);
  transition: opacity var(--dur-2) var(--ease-out);
}

.emoji {
  position: relative;
  font-size: 20px;
  line-height: 1;
  opacity: 0.5;
  transition: opacity var(--dur-2) var(--ease-out);
}

.level.on .emoji {
  opacity: 1;
}
</style>
