import { describe, it, expect } from 'vitest'
import {
  groupByDate,
  maxIntensity,
  sumIntensity,
  daySegments,
  cellVisual,
  streakStats,
  goalProgress,
  heatRatio,
} from '@/utils/heatmap'
import { buildRamp, luminance } from '@/utils/color'

const hobbyById = new Map([
  ['a', { id: 'a', color: '#58a6ff' }],
  ['b', { id: 'b', color: '#f778ba' }],
  ['c', { id: 'c', color: '#ffa657' }],
])

const entries = [
  { date: '2026-12-10', hobbyId: 'a', intensity: 4 },
  { date: '2026-12-10', hobbyId: 'b', intensity: 2 },
  { date: '2026-12-11', hobbyId: 'a', intensity: 1 },
  { date: '2026-12-12', hobbyId: 'c', intensity: 3 },
  { date: '2026-12-12', hobbyId: 'b', intensity: 1 },
  { date: '2026-12-12', hobbyId: 'a', intensity: 2 },
]

describe('分组与强度', () => {
  it('groupByDate 全部 / 单爱好', () => {
    const all = groupByDate(entries)
    expect(all.size).toBe(3)
    expect(all.get('2026-12-12')).toHaveLength(3)
    const onlyA = groupByDate(entries, 'a')
    expect(onlyA.size).toBe(3)
    expect(onlyA.get('2026-12-10')).toHaveLength(1)
    expect(groupByDate(entries, 'zzz').size).toBe(0)
  })

  it('maxIntensity / sumIntensity', () => {
    expect(maxIntensity(entries)).toBe(4)
    expect(maxIntensity([])).toBe(0)
    expect(maxIntensity(undefined)).toBe(0)
    expect(sumIntensity(entries.filter((e) => e.date === '2026-12-12'))).toBe(6)
    expect(sumIntensity([])).toBe(0)
  })
})

describe('分段占比', () => {
  it('按强度降序，share 之和为 1', () => {
    const segs = daySegments(entries.filter((e) => e.date === '2026-12-12'), hobbyById)
    expect(segs.map((s) => s.hobbyId)).toEqual(['c', 'a', 'b'])
    expect(segs[0].share).toBeCloseTo(3 / 6, 5)
    expect(segs.reduce((n, s) => n + s.share, 0)).toBeCloseTo(1, 5)
    expect(segs[0].color).toBe('#ffa657')
  })

  it('同强度时按 id 稳定排序', () => {
    const segs = daySegments(
      [
        { date: '2026-12-01', hobbyId: 'b', intensity: 2 },
        { date: '2026-12-01', hobbyId: 'a', intensity: 2 },
      ],
      hobbyById,
    )
    expect(segs.map((s) => s.hobbyId)).toEqual(['a', 'b'])
  })

  it('未知爱好用中性灰', () => {
    const segs = daySegments([{ date: '2026-12-01', hobbyId: 'zzz', intensity: 1 }], hobbyById)
    expect(segs[0].color).toBe('#8b949e')
  })

  it('空记录返回空数组', () => {
    expect(daySegments([], hobbyById)).toEqual([])
  })
})

describe('cellVisual', () => {
  it('无记录 → empty', () => {
    expect(cellVisual([], { hobbyById })).toEqual({ kind: 'empty', level: 0, color: '' })
  })

  it('单爱好 → 该爱好色的 ramp，级别 = 强度', () => {
    const items = entries.filter((e) => e.date === '2026-12-10')
    const v = cellVisual(items, { hobbyId: 'a', hobbyById })
    expect(v.kind).toBe('ramp')
    expect(v.level).toBe(4)
    expect(v.color).toBe(buildRamp('#58a6ff', 'dark')[3])
  })

  it('总图 + 经典绿 → 最高强度对应的绿色', () => {
    const items = entries.filter((e) => e.date === '2026-12-10')
    const v = cellVisual(items, { palette: 'green', hobbyById })
    expect(v.kind).toBe('ramp')
    expect(v.level).toBe(4)
    expect(v.color).toBe(buildRamp('#39d353', 'dark')[3])
  })

  it('总图 + 爱好色 → segments', () => {
    const items = entries.filter((e) => e.date === '2026-12-12')
    const v = cellVisual(items, { palette: 'hobby', hobbyById })
    expect(v.kind).toBe('segments')
    expect(v.segments).toHaveLength(3)
  })

  it('单爱好色 ramp 随强度变亮', () => {
    const lv1 = cellVisual([{ date: 'x', hobbyId: 'a', intensity: 1 }], { hobbyId: 'a', hobbyById })
    const lv4 = cellVisual([{ date: 'x', hobbyId: 'a', intensity: 4 }], { hobbyId: 'a', hobbyById })
    expect(luminance(lv4.color)).toBeGreaterThan(luminance(lv1.color))
  })
})

describe('streakStats', () => {
  it('无记录', () => {
    expect(streakStats([])).toEqual({ activeDays: 0, current: 0, longest: 0 })
  })

  it('连续三天到今天', () => {
    const keys = ['2026-12-09', '2026-12-10', '2026-12-11']
    expect(streakStats(keys, '2026-12-11')).toEqual({ activeDays: 3, current: 3, longest: 3 })
  })

  it('今天没记录时从昨天往前数', () => {
    const keys = ['2026-12-09', '2026-12-10']
    expect(streakStats(keys, '2026-12-11').current).toBe(2)
  })

  it('中间断开时 current 只算最近一段', () => {
    const keys = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10', '2026-12-11']
    const s = streakStats(keys, '2026-12-11')
    expect(s.current).toBe(2)
    expect(s.longest).toBe(3)
    expect(s.activeDays).toBe(5)
  })

  it('重复日期只算一次', () => {
    const keys = ['2026-12-11', '2026-12-11', '2026-12-11']
    expect(streakStats(keys, '2026-12-11')).toEqual({ activeDays: 1, current: 1, longest: 1 })
  })

  it('跨月跨年连续', () => {
    const keys = ['2026-12-30', '2026-12-31', '2027-01-01']
    expect(streakStats(keys, '2027-01-01').longest).toBe(3)
  })
})

describe('goalProgress', () => {
  const week = [
    { date: '2026-12-07', hobbyId: 'a', intensity: 2 },
    { date: '2026-12-08', hobbyId: 'a', intensity: 1 },
    { date: '2026-12-08', hobbyId: 'b', intensity: 4 },
    { date: '2026-12-11', hobbyId: 'a', intensity: 3 },
  ]

  it('统计本周该爱好已打卡天数', () => {
    expect(goalProgress(week, 'a', '2026-12-11', 5)).toEqual({ days: 3, goal: 5, ratio: 0.6, done: false })
  })

  it('达标', () => {
    const r = goalProgress(week, 'a', '2026-12-11', 3)
    expect(r.done).toBe(true)
    expect(r.ratio).toBe(1)
  })

  it('超额时 ratio 封顶 1', () => {
    expect(goalProgress(week, 'a', '2026-12-11', 2).ratio).toBe(1)
  })

  it('未设目标返回零值', () => {
    expect(goalProgress(week, 'a', '2026-12-11', 0)).toEqual({ days: 0, goal: 0, ratio: 0, done: false })
  })

  it('只统计本周', () => {
    const withOutside = [...week, { date: '2026-12-06', hobbyId: 'a', intensity: 4 }]
    expect(goalProgress(withOutside, 'a', '2026-12-11', 5).days).toBe(3)
  })
})

describe('heatRatio', () => {
  it('无记录为 0', () => {
    expect(heatRatio([], 3)).toBe(0)
  })

  it('按活跃爱好数归一化', () => {
    expect(heatRatio([{ intensity: 4 }], 1)).toBe(1)
    expect(heatRatio([{ intensity: 2 }], 1)).toBe(0.5)
    expect(heatRatio([{ intensity: 4 }, { intensity: 4 }], 2)).toBe(1)
  })

  it('封顶 1', () => {
    expect(heatRatio([{ intensity: 4 }, { intensity: 4 }, { intensity: 4 }], 1)).toBe(1)
  })
})
