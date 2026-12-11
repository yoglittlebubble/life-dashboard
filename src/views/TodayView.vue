<script setup>
import { ref } from 'vue'
import DateBar from '@/components/DateBar.vue'
import EnergyPicker from '@/components/EnergyPicker.vue'
import HobbyChip from '@/components/HobbyChip.vue'
import HobbyDetailSheet from '@/components/HobbyDetailSheet.vue'
import { useLifeStore } from '@/stores/life'

const store = useLifeStore()
const detailHobby = ref(null)
</script>

<template>
  <section class="page">
    <h1 class="page-title">今日打卡</h1>
    <DateBar />
    <div class="gap" />
    <EnergyPicker />

    <p class="hint dim">点一下打卡，再点升档，长按附图 · 4 档后再点取消</p>

    <div class="grid">
      <HobbyChip
        v-for="h in store.activeHobbies"
        :key="h.id"
        :hobby="h"
        @detail="detailHobby = $event"
      />
    </div>

    <p v-if="store.activeHobbies.length === 0" class="dim empty">
      还没有爱好，去「设置」页添加几个吧。
    </p>

    <HobbyDetailSheet v-if="detailHobby" :hobby="detailHobby" @close="detailHobby = null" />
  </section>
</template>

<style scoped>
.gap {
  height: 10px;
}

.hint {
  font-size: 12px;
  margin: 14px 2px 10px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.empty {
  text-align: center;
  padding: 40px 0;
}
</style>
