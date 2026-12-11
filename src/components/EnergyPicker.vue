<script setup>
import { useLifeStore } from '@/stores/life'
import { MAX_ENERGY, ENERGY_LABELS } from '@/constants'

const store = useLifeStore()
const levels = Array.from({ length: MAX_ENERGY }, (_, i) => i + 1)

function pick(level) {
  // 再点当前档位 = 清除（可选记录，不强制）
  store.setEnergy(store.dayEnergy === level ? null : level)
}
</script>

<template>
  <div class="energy card">
    <div class="head">
      <span>今日状态</span>
      <span class="dim">{{
        store.dayEnergy ? ENERGY_LABELS[store.dayEnergy] : '未记录（可选）'
      }}</span>
    </div>
    <div class="levels">
      <button
        v-for="lv in levels"
        :key="lv"
        class="level"
        :class="{
          on: store.dayEnergy != null && lv <= store.dayEnergy,
          top: lv === store.dayEnergy,
        }"
        :aria-label="ENERGY_LABELS[lv]"
        @click="pick(lv)"
      >
        {{ ['🪫', '😪', '😐', '🙂', '🔥'][lv - 1] }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 10px;
}

.levels {
  display: flex;
  gap: 8px;
}

.level {
  flex: 1;
  height: 44px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-soft);
  font-size: 18px;
  opacity: 0.45;
  transition:
    opacity 0.15s,
    border-color 0.15s;
}

.level.on {
  opacity: 1;
}

.level.top {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
</style>
