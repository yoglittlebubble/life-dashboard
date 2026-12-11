import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as repo from '@/db/repo'
import { todayKey, addDays, weekDays, weekStart } from '@/utils/date'
import { groupByDate, streakStats, goalProgress } from '@/utils/heatmap'
import { findPreset } from '@/constants/hobbies'
import { META } from '@/constants'
import { HOBBY_PALETTE } from '@/constants'

/**
 * 全局状态：爱好列表 + 当前选中日期的记录 + 本周聚合。
 * 热力图全年数据由视图自行按区间查询，不进全局 store（量大且低频）。
 */
export const useLifeStore = defineStore('life', () => {
  const hobbies = ref([])
  const selectedDate = ref(todayKey())
  /** Map<hobbyId, entry> 当前选中日的记录 */
  const dayEntries = ref(new Map())
  /** 当前选中日的能量值，null = 未记录 */
  const dayEnergy = ref(null)
  /** 当前选中日所在周的记录（供热度点与目标进度） */
  const weekEntries = ref([])
  const ready = ref(false)

  const activeHobbies = computed(() => hobbies.value.filter((h) => h.status === 'active'))
  const archivedHobbies = computed(() => hobbies.value.filter((h) => h.status === 'archived'))
  const isToday = computed(() => selectedDate.value === todayKey())

  /** 本周 7 天：[{ key, entries, sum }] */
  const weekDaysView = computed(() => {
    const map = groupByDate(weekEntries.value)
    return weekDays(selectedDate.value).map((key) => {
      const items = map.get(key) ?? []
      return { key, entries: items, sum: items.reduce((n, e) => n + e.intensity, 0) }
    })
  })

  /** 当前连续天数（跨全库，按最近记录区间估算：只算本周 + 本日） */
  const currentStreak = ref(0)

  async function init() {
    hobbies.value = await repo.listHobbies()
    await loadDay()
    ready.value = true
  }

  async function loadDay() {
    const start = weekStart(selectedDate.value)
    const end = addDays(start, 6)
    const [entries, day, week] = await Promise.all([
      repo.entriesOfDate(selectedDate.value),
      repo.getDay(selectedDate.value),
      repo.entriesInRange(start, end),
    ])
    dayEntries.value = new Map(entries.map((e) => [e.hobbyId, e]))
    dayEnergy.value = day?.energy ?? null
    weekEntries.value = week
  }

  /** 刷新连续天数（首页胶囊用） */
  async function loadStreak() {
    const end = todayKey()
    const start = addDays(end, -365)
    const entries = await repo.entriesInRange(start, end)
    const keys = [...new Set(entries.map((e) => e.date))]
    currentStreak.value = streakStats(keys, end).current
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

  /** 旧接口：保留循环语义（满档清零）。UI 已改用 stepUp */
  async function cycle(hobbyId) {
    await repo.cycleIntensity(selectedDate.value, hobbyId)
    await loadDay()
    await loadStreak()
  }

  /** 轻点打卡：升一档；满档时返回 { maxed: true }，由 UI 打开详情面板 */
  async function stepUp(hobbyId) {
    const result = await repo.stepUpIntensity(selectedDate.value, hobbyId)
    await loadDay()
    await loadStreak()
    return result
  }

  async function setIntensity(hobbyId, intensity) {
    await repo.setIntensity(selectedDate.value, hobbyId, intensity)
    await loadDay()
    await loadStreak()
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

  /** 某爱好本周目标进度 */
  function goalOf(hobby) {
    return goalProgress(weekEntries.value, hobby.id, selectedDate.value, hobby.goalDays)
  }

  async function addHobby(input = {}) {
    const used = new Set(hobbies.value.map((h) => h.color))
    const fallback = HOBBY_PALETTE.find((c) => !used.has(c)) ?? HOBBY_PALETTE[0]
    const hobby = await repo.addHobby({ ...input, color: input.color || fallback })
    hobbies.value = await repo.listHobbies()
    return hobby
  }

  async function updateHobby(id, patch) {
    const next = await repo.updateHobby(id, patch)
    hobbies.value = await repo.listHobbies()
    return next
  }

  async function duplicateHobby(id) {
    const copy = await repo.duplicateHobby(id)
    hobbies.value = await repo.listHobbies()
    return copy
  }

  async function reorderHobbies(orderedIds) {
    await repo.reorderHobbies(orderedIds)
    hobbies.value = await repo.listHobbies()
  }

  async function renameGroup(from, to) {
    const n = await repo.renameGroup(from, to)
    hobbies.value = await repo.listHobbies()
    return n
  }

  async function deleteHobby(id) {
    await repo.deleteHobby(id)
    hobbies.value = await repo.listHobbies()
    await loadDay()
  }

  /** 引导页：按勾选的预设名批量创建 */
  async function createFromPresets(names) {
    const list = names.map((n) => findPreset(n)).filter(Boolean)
    for (const preset of list) {
      await repo.addHobby({
        name: preset.name,
        emoji: preset.emoji,
        color: preset.color,
        group: preset.group,
      })
    }
    await repo.setMeta(META.seeded, true)
    await repo.setMeta(META.onboardingDone, true)
    hobbies.value = await repo.listHobbies()
  }

  /** 引导页：跳过（创建一个都不选） */
  async function finishOnboarding() {
    await repo.setMeta(META.seeded, true)
    await repo.setMeta(META.onboardingDone, true)
  }

  /** 导入备份后整体刷新 */
  async function reloadAll() {
    hobbies.value = await repo.listHobbies()
    selectedDate.value = todayKey()
    await loadDay()
    await loadStreak()
  }

  return {
    hobbies,
    selectedDate,
    dayEntries,
    dayEnergy,
    weekEntries,
    weekDaysView,
    currentStreak,
    ready,
    activeHobbies,
    archivedHobbies,
    isToday,
    init,
    loadDay,
    loadStreak,
    selectDate,
    shiftDate,
    cycle,
    stepUp,
    setIntensity,
    attachPhoto,
    removePhoto,
    setEnergy,
    goalOf,
    addHobby,
    updateHobby,
    duplicateHobby,
    reorderHobbies,
    renameGroup,
    deleteHobby,
    createFromPresets,
    finishOnboarding,
    reloadAll,
  }
})
