import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as repo from '@/db/repo'
import { todayKey, addDays } from '@/utils/date'
import { HOBBY_PALETTE } from '@/constants'

/**
 * 全局状态：爱好列表 + 当前选中日期的记录。
 * 热力图数据由视图自行按区间查询，不进全局 store（量大且低频）。
 */
export const useLifeStore = defineStore('life', () => {
  const hobbies = ref([])
  const selectedDate = ref(todayKey())
  /** Map<hobbyId, entry> 当前选中日的记录 */
  const dayEntries = ref(new Map())
  /** 当前选中日的能量值，null = 未记录 */
  const dayEnergy = ref(null)
  const ready = ref(false)

  const activeHobbies = computed(() => hobbies.value.filter((h) => h.status === 'active'))
  const archivedHobbies = computed(() => hobbies.value.filter((h) => h.status === 'archived'))
  const isToday = computed(() => selectedDate.value === todayKey())

  async function init() {
    hobbies.value = await repo.listHobbies()
    await loadDay()
    ready.value = true
  }

  async function loadDay() {
    const [entries, day] = await Promise.all([
      repo.entriesOfDate(selectedDate.value),
      repo.getDay(selectedDate.value),
    ])
    dayEntries.value = new Map(entries.map((e) => [e.hobbyId, e]))
    dayEnergy.value = day?.energy ?? null
  }

  async function selectDate(key) {
    // 不允许选未来
    if (key > todayKey()) return
    selectedDate.value = key
    await loadDay()
  }

  function shiftDate(delta) {
    return selectDate(addDays(selectedDate.value, delta))
  }

  async function cycle(hobbyId) {
    await repo.cycleIntensity(selectedDate.value, hobbyId)
    await loadDay()
  }

  async function setIntensity(hobbyId, intensity) {
    await repo.setIntensity(selectedDate.value, hobbyId, intensity)
    await loadDay()
  }

  async function attachPhoto(hobbyId, blob) {
    await repo.attachPhoto(selectedDate.value, hobbyId, blob)
    await loadDay()
  }

  async function removePhoto(hobbyId) {
    await repo.removePhoto(selectedDate.value, hobbyId)
    await loadDay()
  }

  async function setEnergy(energy) {
    await repo.setEnergy(selectedDate.value, energy)
    dayEnergy.value = energy
  }

  async function addHobby({ name, emoji, color }) {
    const used = new Set(hobbies.value.map((h) => h.color))
    const fallback = HOBBY_PALETTE.find((c) => !used.has(c)) ?? HOBBY_PALETTE[0]
    await repo.addHobby({ name, emoji, color: color || fallback })
    hobbies.value = await repo.listHobbies()
  }

  async function updateHobby(id, patch) {
    await repo.updateHobby(id, patch)
    hobbies.value = await repo.listHobbies()
  }

  async function deleteHobby(id) {
    await repo.deleteHobby(id)
    hobbies.value = await repo.listHobbies()
    await loadDay()
  }

  /** 导入备份后整体刷新 */
  async function reloadAll() {
    hobbies.value = await repo.listHobbies()
    selectedDate.value = todayKey()
    await loadDay()
  }

  return {
    hobbies,
    selectedDate,
    dayEntries,
    dayEnergy,
    ready,
    activeHobbies,
    archivedHobbies,
    isToday,
    init,
    loadDay,
    selectDate,
    shiftDate,
    cycle,
    setIntensity,
    attachPhoto,
    removePhoto,
    setEnergy,
    addHobby,
    updateHobby,
    deleteHobby,
    reloadAll,
  }
})
