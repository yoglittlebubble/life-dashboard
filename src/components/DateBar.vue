<script setup>
import { computed } from 'vue'
import { useLifeStore } from '@/stores/life'
import { relativeLabel, todayKey } from '@/utils/date'

const store = useLifeStore()
const canForward = computed(() => store.selectedDate < todayKey())
</script>

<template>
  <div class="datebar card">
    <button class="arrow" aria-label="前一天" @click="store.shiftDate(-1)">‹</button>
    <button class="date" @click="store.selectDate(todayKey())">
      <span class="label">{{ relativeLabel(store.selectedDate) }}</span>
      <span class="sub dim">{{ store.selectedDate }}</span>
    </button>
    <button class="arrow" :disabled="!canForward" aria-label="后一天" @click="store.shiftDate(1)">
      ›
    </button>
  </div>
</template>

<style scoped>
.datebar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
}

.arrow {
  font-size: 26px;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  color: var(--text-dim);
}

.arrow:disabled {
  opacity: 0.25;
}

.arrow:not(:disabled):active {
  background: var(--bg-soft);
}

.date {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.label {
  font-size: 17px;
  font-weight: 700;
}

.sub {
  font-size: 12px;
}
</style>
