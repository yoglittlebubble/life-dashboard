<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { entriesInRange, daysInRange } from '@/db/repo'
import { buildHeatmapGrid, todayKey } from '@/utils/date'
import { groupByDate, streakStats } from '@/utils/heatmap'
import { useCountUp } from '@/composables/useCountUp'
import FilterBar from '@/components/heatmap/FilterBar.vue'
import HeatmapGrid from '@/components/heatmap/HeatmapGrid.vue'
import Heatmap3D from '@/components/heatmap/Heatmap3D.vue'
import DaySheet from '@/components/heatmap/DaySheet.vue'
import Legend from '@/components/heatmap/Legend.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'

const store = useLifeStore()
const ui = useUiStore()

const WEEKS = 53
const endKey = todayKey()
const filterId = ref('all')
const entries = ref([])
const days = ref([])
const selectedKey = ref('')
const sheetOpen = ref(false)
const scroller = ref(null)

const hobbyById = computed(() => new Map(store.hobbies.map((h) => [h.id, h])))
const byDate = computed(() => groupByDate(entries.value, filterId.value))
const energyByDate = computed(() => new Map(days.value.map((d) => [d.date, d.energy])))

const stats = computed(() => streakStats([...byDate.value.keys()], endKey))
const activeDays = useCountUp(computed(() => stats.value.activeDays), { reduced: ui.reduceMotion })
const currentStreak = useCountUp(computed(() => stats.value.current), { reduced: ui.reduceMotion })
const longestStreak = useCountUp(computed(() => stats.value.longest), { reduced: ui.reduceMotion })

const paletteOptions = [
  { value: 'green', label: '经典绿' },
  { value: 'hobby', label: '爱好色' },
]

// 2D / 3D 视图切换：3D 用同一份数据画等距柱子
const viewMode = ref('2d')
const viewOptions = [
  { value: '2d', label: '平面' },
  { value: '3d', label: '3D' },
]

const filterHobby = computed(() => (filterId.value === 'all' ? null : hobbyById.value.get(filterId.value)))

const sheetItems = computed(() =>
  (byDate.value.get(selectedKey.value) ?? []).map((e) => ({
    hobby: hobbyById.value.get(e.hobbyId),
    intensity: e.intensity,
    photoId: e.photoId,
  })),
)

async function load() {
  const { weeks } = buildHeatmapGrid(endKey, WEEKS)
  const start = weeks[0][0].key
  ;[entries.value, days.value] = await Promise.all([
    entriesInRange(start, endKey),
    daysInRange(start, endKey),
  ])
}

onMounted(async () => {
  await load()
  // 窄屏默认滚到最右（最近）
  requestAnimationFrame(() => {
    if (scroller.value) scroller.value.scrollLeft = scroller.value.scrollWidth
  })
})

watch(() => store.hobbies.length, load)
watch(() => store.hobbies.map((h) => h.color + h.icon).join(), load)

function pick(key) {
  selectedKey.value = key
  sheetOpen.value = true
}
</script>

<template>
  <section class="page heat-page">
    <h1 class="page-title">热力图</h1>

    <FilterBar v-model="filterId" :hobbies="store.hobbies" />

    <div class="toolbar">
      <SegmentedControl
        v-if="filterId === 'all'"
        v-model="ui.heatPalette"
        :options="paletteOptions"
        layout-id="heat-palette"
        @update:model-value="ui.setHeatPalette($event)"
      />
      <span v-else class="dim hint">单爱好视图使用该爱好的色阶</span>
      <SegmentedControl
        v-model="viewMode"
        class="view-switch"
        :options="viewOptions"
        layout-id="heat-view"
      />
    </div>

    <div class="card heat-card">
      <div v-if="viewMode === '2d'" ref="scroller" class="scroll-x scroller">
        <HeatmapGrid
          :by-date="byDate"
          :hobby-by-id="hobbyById"
          :filter-id="filterId"
          :palette="ui.heatPalette"
          :theme="ui.resolvedTheme"
          :end-key="endKey"
          :selected-key="selectedKey"
          @pick="pick"
        />
      </div>
      <Heatmap3D
        v-else
        :by-date="byDate"
        :hobby-by-id="hobbyById"
        :hobby-count="store.hobbies.length"
        :filter-id="filterId"
        :palette="ui.heatPalette"
        :theme="ui.resolvedTheme"
        :end-key="endKey"
        :selected-key="selectedKey"
        :reduced="ui.reduceMotion"
        @pick="pick"
      />
      <!-- 四级色阶图例只描述平面格子；3D 的含义见画布下方的说明 -->
      <Legend
        v-if="viewMode === '2d'"
        :mode="filterId === 'all' && ui.heatPalette === 'hobby' ? 'segments' : 'ramp'"
        :color="filterHobby?.color ?? '#39d353'"
        :theme="ui.resolvedTheme"
      />
    </div>

    <!-- 摘要行：不是统计面板，只是三个小数字 -->
    <div class="stats">
      <div class="stat card">
        <b class="num">{{ activeDays }}</b>
        <span class="dim">活跃天数</span>
      </div>
      <div class="stat card">
        <b class="num">{{ currentStreak }}</b>
        <span class="dim">当前连续</span>
      </div>
      <div class="stat card">
        <b class="num">{{ longestStreak }}</b>
        <span class="dim">最长连续</span>
      </div>
    </div>

    <DaySheet
      :open="sheetOpen"
      :date-key="selectedKey"
      :items="sheetItems"
      :energy="energyByDate.get(selectedKey) ?? null"
      @close="sheetOpen = false"
    />
  </section>
</template>

<style scoped>
.heat-page {
  display: flex;
  flex-direction: column;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  margin-bottom: var(--s-3);
}

.view-switch {
  margin-left: auto;
  flex: 0 0 auto;
}

.hint {
  font-size: 12px;
}

.heat-card {
  padding: var(--s-3);
}

.scroller {
  padding-bottom: 4px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--s-2);
  margin-top: var(--s-3);
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--s-3) var(--s-2);
  font-size: 12px;
}

.stat b {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
}
</style>
