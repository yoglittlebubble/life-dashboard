<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { motion, AnimatePresence } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { useCountUp } from '@/composables/useCountUp'
import { useHaptics } from '@/composables/useHaptics'
import { todayKey, isValidRouteDate } from '@/utils/date'
import WeekStrip from '@/components/today/WeekStrip.vue'
import EnergyPicker from '@/components/today/EnergyPicker.vue'
import HobbyCard from '@/components/today/HobbyCard.vue'
import HobbyDetailSheet from '@/components/today/HobbyDetailSheet.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import AppButton from '@/components/ui/AppButton.vue'
import Plus from 'lucide-vue-next/dist/esm/icons/plus.js'
import Flame from 'lucide-vue-next/dist/esm/icons/flame.js'

const route = useRoute()
const router = useRouter()
const store = useLifeStore()
const ui = useUiStore()
const haptics = useHaptics()

const detailHobby = ref(null)
const streak = useCountUp(computed(() => store.currentStreak), { reduced: ui.reduceMotion })

onMounted(async () => {
  if (isValidRouteDate(route.params.date)) {
    await store.selectDate(route.params.date)
  } else {
    await store.selectDate(todayKey())
  }
  await store.loadStreak()
})

// 路由日期变化 → 同步到 store（周条点击 / 补记深链）
watch(
  () => route.params.date,
  async (date) => {
    if (typeof date === 'string' && isValidRouteDate(date) && date !== store.selectedDate) {
      await store.selectDate(date)
    }
  },
)

// store 日期变化 → 同步到路由（周条切换不产生多余历史）
watch(
  () => store.selectedDate,
  (date) => {
    if (route.params.date === date) return
    router.replace({ name: 'today', params: { date } })
  },
)

function openDetail(hobby) {
  detailHobby.value = hobby
}

function goNew() {
  haptics.tap()
  router.push('/settings/hobbies/new')
}
</script>

<template>
  <section class="page today">
    <header class="hero">
      <div class="hero-text">
        <h1 class="page-title">今日打卡</h1>
        <p class="dim hero-sub">点一下升档 · 长按看详情</p>
      </div>
      <div v-if="streak > 0" class="streak" aria-label="连续打卡天数">
        <Flame :size="16" class="streak-icon" />
        <span class="num">{{ streak }}</span>
        <span class="streak-unit">天</span>
      </div>
    </header>

    <WeekStrip />

    <div class="gap" />
    <EnergyPicker />

    <AnimatePresence>
      <div v-if="store.activeHobbies.length" class="grid">
        <HobbyCard
          v-for="(h, i) in store.activeHobbies"
          :key="h.id"
          :hobby="h"
          :index="i"
          @detail="openDetail"
        />
        <motion.button
          class="card add"
          :initial="{ opacity: 0, y: 14 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ type: 'spring', stiffness: 260, damping: 26, delay: 0.03 * store.activeHobbies.length }"
          :while-press="{ scale: 0.97 }"
          @click="goNew"
        >
          <span class="add-icon">
            <Plus :size="22" />
          </span>
          <span class="add-text">添加爱好</span>
        </motion.button>
      </div>

      <EmptyState
        v-else
        key="empty"
        icon="🌱"
        title="还没有爱好"
        hint="添加几个你常做的事，每天点一下就能记下来。"
      >
        <AppButton variant="primary" @click="goNew">添加第一个爱好</AppButton>
      </EmptyState>
    </AnimatePresence>

    <HobbyDetailSheet
      :open="!!detailHobby"
      :hobby="detailHobby"
      @close="detailHobby = null"
    />
  </section>
</template>

<style scoped>
.today {
  display: flex;
  flex-direction: column;
}

.hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--s-3);
  margin: var(--s-2) 0 var(--s-4);
}

.hero-text {
  min-width: 0;
}

.hero-sub {
  font-size: 13px;
  margin-top: 2px;
}

.streak {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(var(--accent-rgb), 0.14);
  color: rgba(var(--accent-rgb), 1);
  font-weight: 700;
  font-size: 16px;
  flex-shrink: 0;
}

.streak-icon {
  align-self: center;
}

.streak-unit {
  font-size: 12px;
  opacity: 0.8;
}

.gap {
  height: var(--s-3);
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--s-3);
  margin-top: var(--s-4);
}

.add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--s-2);
  min-height: 132px;
  border-style: dashed;
  color: var(--text-2);
}

.add-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 32%;
  background: var(--bg-3);
  color: rgba(var(--accent-rgb), 1);
}

.add-text {
  font-size: 14px;
  font-weight: 600;
}
</style>
