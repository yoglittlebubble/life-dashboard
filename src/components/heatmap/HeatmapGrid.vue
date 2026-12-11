<script setup>
import { computed } from 'vue'
import { cellVisual } from '@/utils/heatmap'
import { buildHeatmapGrid } from '@/utils/date'

const props = defineProps({
  byDate: { type: Object, required: true }, // Map<date, entry[]>
  hobbyById: { type: Object, required: true },
  filterId: { type: String, default: 'all' },
  palette: { type: String, default: 'green' },
  theme: { type: String, default: 'dark' },
  endKey: { type: String, required: true },
  selectedKey: { type: String, default: '' },
})
const emit = defineEmits(['pick'])

const WEEKS = 53
const grid = computed(() => buildHeatmapGrid(props.endKey, WEEKS))

function visual(key) {
  return cellVisual(props.byDate.get(key), {
    hobbyId: props.filterId,
    palette: props.palette,
    hobbyById: props.hobbyById,
    theme: props.theme,
  })
}

/** 每格一个纯对象，供模板直接用（避免在模板里重复计算） */
const columns = computed(() =>
  grid.value.weeks.map((week, w) => ({
    index: w,
    cells: week.map((cell) => {
      const v = cell.inRange ? visual(cell.key) : null
      return { key: cell.key, inRange: cell.inRange, visual: v }
    }),
  })),
)

const cellSize = 11
const gap = 3
</script>

<template>
  <div class="heat">
    <div class="months" aria-hidden="true">
      <span
        v-for="m in grid.monthLabels"
        :key="m.col"
        class="month"
        :style="{ left: m.col * (cellSize + gap) + 'px' }"
      >
        {{ m.label }}
      </span>
    </div>

    <div class="body">
      <div class="weekdays dim" aria-hidden="true">
        <span>一</span><span /><span>三</span><span /><span>五</span><span /><span />
      </div>

      <div class="weeks">
        <div v-for="col in columns" :key="col.index" class="week">
          <button
            v-for="cell in col.cells"
            :key="cell.key"
            type="button"
            class="cell"
            :class="{
              empty: !cell.visual || cell.visual.kind === 'empty',
              on: cell.key === selectedKey,
            }"
            :style="cell.visual && cell.visual.kind !== 'empty' ? { '--d': col.index * 9 + 'ms' } : { '--d': col.index * 9 + 'ms' }"
            :disabled="!cell.inRange"
            :aria-label="cell.key"
            :data-key="cell.key"
            @click="emit('pick', cell.key)"
          >
            <template v-if="cell.visual?.kind === 'ramp'">
              <i class="fill" :style="{ background: cell.visual.color }" />
            </template>
            <template v-else-if="cell.visual?.kind === 'segments'">
              <i
                v-for="(seg, i) in cell.visual.segments"
                :key="i"
                class="seg"
                :style="{ height: seg.share * 100 + '%', background: seg.color }"
              />
            </template>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.heat {
  --cell: 11px;
  --gap: 3px;
  width: max-content;
}

.months {
  position: relative;
  height: 16px;
  margin-left: 18px;
  font-size: 10px;
  color: var(--text-3);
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
  width: 12px;
  gap: var(--gap);
}

.weekdays span {
  height: var(--cell);
  line-height: var(--cell);
}

.weeks {
  display: flex;
  gap: var(--gap);
}

.week {
  display: flex;
  flex-direction: column;
  gap: var(--gap);
}

.cell {
  position: relative;
  width: var(--cell);
  height: var(--cell);
  border-radius: 3px;
  background: var(--heat-0);
  overflow: hidden;
  padding: 0;
  display: flex;
  flex-direction: column;
  animation: cell-in 0.42s var(--ease-out) both;
  animation-delay: var(--d, 0ms);
}

.cell:disabled {
  background: transparent;
  animation: none;
}

.cell.on {
  box-shadow: 0 0 0 2px var(--text);
  z-index: 2;
}

.cell:not(:disabled):active {
  transform: scale(1.35);
  z-index: 3;
}

.fill,
.seg {
  display: block;
  width: 100%;
}

.fill {
  height: 100%;
}

.seg {
  flex-shrink: 0;
}

/* 首屏按列波浪点亮：只动 opacity / transform，不创建 371 个 motion 组件 */
@keyframes cell-in {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cell {
    animation: none;
  }
}
</style>
