<script setup>
import { onMounted, ref } from 'vue'
import { useLifeStore } from '@/stores/life'
import TabBar from '@/components/TabBar.vue'
import TodayView from '@/views/TodayView.vue'
import HeatmapView from '@/views/HeatmapView.vue'
import SettingsView from '@/views/SettingsView.vue'

const store = useLifeStore()
const tab = ref('today')

onMounted(() => store.init())
</script>

<template>
  <main v-if="store.ready">
    <!-- keep-alive 保留各页滚动位置与状态 -->
    <KeepAlive>
      <TodayView v-if="tab === 'today'" />
      <HeatmapView v-else-if="tab === 'heatmap'" @go-today="tab = 'today'" />
      <SettingsView v-else />
    </KeepAlive>
    <TabBar v-model="tab" />
  </main>
  <div v-else class="boot dim">加载中…</div>
</template>

<style scoped>
.boot {
  display: grid;
  place-items: center;
  height: 100dvh;
}
</style>
