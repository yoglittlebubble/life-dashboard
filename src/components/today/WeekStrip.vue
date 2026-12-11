<script setup>
import { computed } from 'vue'
import { motion } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { todayKey, addDays, fromKey, weekStart, formatCN } from '@/utils/date'
import { heatRatio } from '@/utils/heatmap'
import ChevronLeft from 'lucide-vue-next/dist/esm/icons/chevron-left.js'
import ChevronRight from 'lucide-vue-next/dist/esm/icons/chevron-right.js'
import { useHaptics } from '@/composables/useHaptics'

const store = useLifeStore()
const haptics = useHaptics()

const WEEKDAY = ['一', '二', '三', '四', '五', '六', '日']

const days = computed(() =>
  store.weekDaysView.map((d) => {
    const date = fromKey(d.key)
    return {
      key: d.key,
      label: WEEKDAY[(date.getDay() + 6) % 7],
      day: date.getDate(),
      entries: d.entries,
      ratio: heatRatio(d.entries, store.activeHobbies.length),
      isToday: d.key === todayKey(),
      isFuture: d.key > todayKey(),
    }
  }),
)

const canForward = computed(() => weekStart(store.selectedDate) < weekStart(todayKey()))
const rangeLabel = computed(() => {
  const start = weekStart(store.selectedDate)
  const a = fromKey(start)
  const b = fromKey(addDays(start, 6))
  if (a.getMonth() === b.getMonth()) return `${a.getMonth() + 1}月`
  return `${a.getMonth() + 1}月 – ${b.getMonth() + 1}月`
})

function shiftWeek(delta) {
  const next = addDays(store.selectedDate, delta * 7)
  if (next > todayKey()) return
  haptics.tap()
  store.selectDate(next)
}

function pick(day) {
  if (day.isFuture) return
  haptics.tap()
  store.selectDate(day.key)
}

function backToToday() {
  haptics.tap()
  store.selectDate(todayKey())
}
</script>

<template>
  <section class="week card">
    <header class="week-head">
      <button class="icon-btn" aria-label="上一周" @click="shiftWeek(-1)">
        <ChevronLeft :size="20" />
      </button>
      <div class="week-title">
        <span class="range">{{ rangeLabel }}</span>
        <button v-if="!store.isToday" class="back-today" @click="backToToday">回到今天</button>
      </div>
      <button
        class="icon-btn"
        aria-label="下一周"
        :disabled="!canForward"
        @click="shiftWeek(1)"
      >
        <ChevronRight :size="20" />
      </button>
    </header>

    <div class="pills">
      <button
        v-for="d in days"
        :key="d.key"
        type="button"
        class="pill"
        :class="{ on: d.key === store.selectedDate, today: d.isToday, future: d.isFuture }"
        :disabled="d.isFuture"
        :aria-label="formatCN(d.key)"
        :aria-current="d.key === store.selectedDate ? 'date' : undefined"
        @click="pick(d)"
      >
        <span class="pill-label">{{ d.label }}</span>
        <span class="pill-day num">{{ d.day }}</span>
        <span class="pill-heat" aria-hidden="true">
          <i :style="{ opacity: d.ratio ? 0.35 + d.ratio * 0.65 : 0.12 }" />
        </span>
        <motion.span
          v-if="d.key === store.selectedDate"
          class="pill-ring"
          layout-id="day-pill"
          :transition="{ type: 'spring', stiffness: 520, damping: 34 }"
        />
      </button>
    </div>
  </section>
</template>

<style scoped>
.week {
  padding: var(--s-3);
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.week-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.week-title {
  display: flex;
  align-items: center;
  gap: var(--s-2);
}

.range {
  font-size: 14px;
  font-weight: 700;
}

.back-today {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(var(--accent-rgb), 0.16);
  color: rgba(var(--accent-rgb), 1);
}

.pills {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.pill {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--s-2) 0;
  min-height: 64px;
  border-radius: var(--r-md);
  color: var(--text-2);
  transition: color var(--dur-1) var(--ease-out);
}

.pill.on {
  color: var(--text);
}

.pill.future {
  opacity: 0.3;
}

.pill-label {
  font-size: 11px;
  color: var(--text-3);
}

.pill-day {
  font-size: 16px;
  font-weight: 700;
}

.pill.today .pill-day {
  color: rgba(var(--accent-rgb), 1);
}

.pill-heat {
  width: 18px;
  height: 4px;
  border-radius: 999px;
  background: var(--bg-4);
  overflow: hidden;
}

.pill-heat i {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: rgba(var(--accent-rgb), 1);
  transition: opacity var(--dur-2) var(--ease-out);
}

.pill-ring {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: rgba(var(--accent-rgb), 0.14);
  box-shadow: 0 0 0 1.5px rgba(var(--accent-rgb), 0.55) inset;
  z-index: -1;
}
</style>
