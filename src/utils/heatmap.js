/**
 * 热力图与今日页共用的纯聚合函数（不依赖 Vue / Dexie，便于单测）。
 */
import { addDays, weekDays } from './date'
import { MAX_INTENSITY } from '@/constants'
import { buildRamp } from './color'

/** 按日期分组：Map<date, entry[]>，可按 hobbyId 过滤 */
export function groupByDate(entries, hobbyId = 'all') {
  const map = new Map()
  for (const e of entries) {
    if (hobbyId !== 'all' && e.hobbyId !== hobbyId) continue
    let list = map.get(e.date)
    if (!list) {
      list = []
      map.set(e.date, list)
    }
    list.push(e)
  }
  return map
}

/** 当日最高强度（无记录为 0） */
export function maxIntensity(items) {
  if (!items?.length) return 0
  let max = 0
  for (const e of items) if (e.intensity > max) max = e.intensity
  return max
}

/** 当日强度和（跨爱好） */
export function sumIntensity(items) {
  if (!items?.length) return 0
  let sum = 0
  for (const e of items) sum += e.intensity
  return sum
}

/**
 * 总图「爱好色」分段：按强度占比返回 [{ hobbyId, color, share }]，
 * share 之和为 1，顺序按强度降序（保证视觉稳定）。
 */
export function daySegments(items, hobbyById) {
  if (!items?.length) return []
  const total = sumIntensity(items)
  const sorted = [...items].sort((a, b) => b.intensity - a.intensity || String(a.hobbyId).localeCompare(String(b.hobbyId)))
  return sorted.map((e) => ({
    hobbyId: e.hobbyId,
    intensity: e.intensity,
    color: hobbyById.get(e.hobbyId)?.color ?? '#8b949e',
    share: total > 0 ? e.intensity / total : 0,
  }))
}

/**
 * 单格配色：
 *  - 单爱好 → 该爱好色的四级 ramp
 *  - 总图 + 经典绿 → 当日最高强度的四级绿
 *  - 总图 + 爱好色 → 由调用方用 daySegments 渲染分段，这里返回主导爱好色
 * @returns {{ kind: 'empty'|'ramp'|'segments', level: number, color: string, segments?: Array }}
 */
export function cellVisual(items, { hobbyId = 'all', palette = 'green', hobbyById, theme = 'dark' } = {}) {
  if (!items?.length) return { kind: 'empty', level: 0, color: '' }
  const max = maxIntensity(items)
  if (hobbyId !== 'all') {
    const base = hobbyById.get(hobbyId)?.color ?? '#39d353'
    const ramp = buildRamp(base, theme)
    return { kind: 'ramp', level: max, color: ramp[Math.min(max, MAX_INTENSITY) - 1] }
  }
  if (palette === 'hobby') {
    return { kind: 'segments', level: max, color: '', segments: daySegments(items, hobbyById) }
  }
  const ramp = buildRamp('#39d353', theme)
  return { kind: 'ramp', level: max, color: ramp[Math.min(max, MAX_INTENSITY) - 1] }
}

/** 连续天数统计（按日期升序的去重 key 列表） */
export function streakStats(activeKeys, today = null) {
  const keys = [...new Set(activeKeys)].sort()
  if (!keys.length) return { activeDays: 0, current: 0, longest: 0 }
  const set = new Set(keys)

  let longest = 1
  let run = 1
  for (let i = 1; i < keys.length; i++) {
    if (diffKey(keys[i - 1], keys[i]) === 1) {
      run += 1
      if (run > longest) longest = run
    } else {
      run = 1
    }
  }

  // 当前连续：从今天（今天没记录则从昨天）往前数
  let current = 0
  const anchor = today ?? keys[keys.length - 1]
  let cursor = set.has(anchor) ? anchor : addDays(anchor, -1)
  while (set.has(cursor)) {
    current += 1
    cursor = addDays(cursor, -1)
  }

  return { activeDays: keys.length, current, longest }
}

function diffKey(a, b) {
  const ms = new Date(b.slice(0, 4), Number(b.slice(5, 7)) - 1, Number(b.slice(8, 10))) -
    new Date(a.slice(0, 4), Number(a.slice(5, 7)) - 1, Number(a.slice(8, 10)))
  return Math.round(ms / 86400000)
}

/**
 * 本周目标进度：某爱好在指定周内已打卡天数 / 目标天数。
 * @returns {{ days: number, goal: number, ratio: number, done: boolean }}
 */
export function goalProgress(entries, hobbyId, weekKey, goalDays) {
  const goal = Number(goalDays) || 0
  if (!goal) return { days: 0, goal: 0, ratio: 0, done: false }
  const active = new Set(
    entries.filter((e) => e.hobbyId === hobbyId && e.intensity > 0).map((e) => e.date),
  )
  const days = weekDays(weekKey).filter((d) => active.has(d)).length
  return { days, goal, ratio: Math.min(1, days / goal), done: days >= goal }
}

/** 每日热度点：强度和归一化到 0~1（分母为 4 × 活跃爱好数，上限 8 档） */
export function heatRatio(items, hobbyCount = 1) {
  const sum = sumIntensity(items)
  if (!sum) return 0
  const cap = Math.max(1, Math.min(hobbyCount, 4)) * MAX_INTENSITY
  return Math.min(1, sum / cap)
}
