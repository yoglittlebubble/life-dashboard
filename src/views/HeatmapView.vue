<script setup>
import { computed, onActivated, ref, watch } from 'vue'
import { useLifeStore } from '@/stores/life'
import { entriesInRange, daysInRange } from '@/db/repo'
import { buildHeatmapGrid, todayKey, formatCN } from '@/utils/date'
import { INTENSITY_COLORS, EMPTY_CELL_COLOR, ENERGY_LABELS } from '@/constants'

const emit = defineEmits(['goToday'])
const store = useLifeStore()

const WEEKS = 53
const filterHobbyId = ref('all') // 'all' | hobbyId
const entries = ref([])
const days = ref([])
const selectedCell = ref(null) // { key, items: [{hobby, intensity}], energy }

const grid = computed(() => buildHeatmapGrid(todayKey(), WEEKS))

/** Map<date, entry[]> / Map<date, energy> */
const byDate = computed(() => {
  const map = new Map()
  for (const e of entries.value) {
    if (filterHobbyId.value !== 'all' && e.hobbyId !== filterHobbyId.value) continue
    if (!map.has(e.date)) map.set(e.date, [])
    map.get(e.date).push(e)
  }
  return map
})
const energyByDate = computed(() => new Map(days.value.map((d) => [d.date, d.energy])))
const hobbyById = computed(() => new Map(store.hobbies.map((h) => [h.id, h])))

/** 单元格颜色：单爱好=四级绿；总图=当日最高强度（M2 起 3D 分层呈现各爱好） */
function cellColor(key) {
  const items = byDate.value.get(key)
  if (!items?.length) return EMPTY_CELL_COLOR
  const max = Math.max(...items.map((e) => e.intensity))
  if (filterHobbyId.value !== 'all') return INTENSITY_COLORS[max - 1]
  // 总图用主导（最高强度）爱好的颜色，强度决定亮度
  const top = items.reduce((a, b) => (b.intensity > a.intensity ? b : a))
  const color = hobbyById.value.get(top.hobbyId)?.color ?? INTENSITY_COLORS[max - 1]
  return mixWithBlack(color, 0.25 + 0.25 * (max - 1))
}

function mixWithBlack(hex, ratio) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.round(((n >> 16) & 255) * ratio)
  const g = Math.round(((n >> 8) & 255) * ratio)
  const b = Math.round((n & 255) * ratio)
  return `rgb(${r},${g},${b})`
}

async function load() {
  const end = todayKey()
  const start = grid.value.weeks[0][0].key
  ;[entries.value, days.value] = await Promise.all([
    entriesInRange(start, end),
    daysInRange(start, end),
  ])
}

function pickCell(cell) {
  if (!cell.inRange) return
  const items = (byDate.value.get(cell.key) ?? []).map((e) => ({
    hobby: hobbyById.value.get(e.hobbyId),
    intensity: e.intensity,
  }))
  selectedCell.value = {
    key: cell.key,
    items,
    energy: energyByDate.value.get(cell.key) ?? null,
  }
}

const totalCount = computed(() => byDate.value.size)

onActivated(load)
watch(() => store.hobbies.length, load)
</script>

<template>
  <section class="page">
    <h1 class="page-title">热力图</h1>

    <div class="toolbar">
      <select v-model="filterHobbyId">
        <option value="all">全部爱好</option>
        <option v-for="h in store.hobbies" :key="h.id" :value="h.id">
          {{ h.emoji }} {{ h.name }}
        </option>
      </select>
      <span class="dim count">过去一年 {{ totalCount }} 天有记录</span>
    </div>

    <div class="card heatmap-card">
      <div class="scroll">
        <div class="grid-wrap">
          <!-- 月份标签 -->
          <div class="months">
            <span
              v-for="m in grid.monthLabels"
              :key="m.col"
              class="month"
              :style="{ left: m.col * 13 + 'px' }"
              >{{ m.label }}</span
            >
          </div>
          <div class="body">
            <div class="weekdays dim">
              <span>一</span><span /><span>三</span><span /><span>五</span><span /><span />
            </div>
            <div class="weeks">
              <div v-for="(week, w) in grid.weeks" :key="w" class="week">
                <button
                  v-for="cell in week"
                  :key="cell.key"
                  class="cell"
                  :style="{ background: cell.inRange ? cellColor(cell.key) : 'transparent' }"
                  :disabled="!cell.inRange"
                  :aria-label="cell.key"
                  @click="pickCell(cell)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="legend dim">
        <span>少</span>
        <i :style="{ background: EMPTY_CELL_COLOR }" />
        <i v-for="c in INTENSITY_COLORS" :key="c" :style="{ background: c }" />
        <span>多</span>
      </div>
    </div>

    <!-- 点格子弹出当日摘要 -->
    <div v-if="selectedCell" class="card day-card">
      <div class="day-head">
        <b>{{ formatCN(selectedCell.key) }}</b>
        <span v-if="selectedCell.energy" class="dim">
          状态：{{ ENERGY_LABELS[selectedCell.energy] }}
        </span>
        <button class="dim close" @click="selectedCell = null">✕</button>
      </div>
      <ul v-if="selectedCell.items.length" class="day-list">
        <li v-for="(it, i) in selectedCell.items" :key="i">
          <span>{{ it.hobby?.emoji }} {{ it.hobby?.name ?? '已删除爱好' }}</span>
          <span class="dim">{{ '●'.repeat(it.intensity) }}{{ '○'.repeat(4 - it.intensity) }}</span>
        </li>
      </ul>
      <p v-else class="dim">这天没有记录。</p>
      <button class="btn btn-primary go" @click="emit('goToday')">去打卡页补记 →</button>
    </div>

    <p class="dim note">3D 城市视图将在 M2 上线，这里先看平面版。</p>
  </section>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.count {
  font-size: 12px;
}

.heatmap-card {
  padding: 12px;
}

.scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}

.grid-wrap {
  width: max-content;
}

.months {
  position: relative;
  height: 16px;
  margin-left: 20px;
  font-size: 10px;
  color: var(--text-dim);
}

.month {
  position: absolute;
  top: 0;
}

.body {
  display: flex;
  gap: 6px;
}

.weekdays {
  display: flex;
  flex-direction: column;
  font-size: 9px;
  width: 14px;
}

.weekdays span {
  height: 13px;
  line-height: 11px;
}

.weeks {
  display: flex;
  gap: 2px;
}

.week {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cell {
  width: 11px;
  height: 11px;
  border-radius: 2.5px;
  padding: 0;
}

.legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  font-size: 10px;
  margin-top: 8px;
}

.legend i {
  width: 11px;
  height: 11px;
  border-radius: 2.5px;
}

.day-card {
  margin-top: 12px;
}

.day-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.close {
  margin-left: auto;
}

.day-list {
  list-style: none;
  margin: 0 0 10px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.day-list li {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}

.go {
  width: 100%;
}

.note {
  font-size: 12px;
  text-align: center;
  margin-top: 16px;
}
</style>
