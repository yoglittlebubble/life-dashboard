import { describe, it, expect } from 'vitest'
import {
  toKey,
  fromKey,
  addDays,
  diffDays,
  weekdayIndex,
  weekStart,
  buildHeatmapGrid,
  lastNDays,
} from '@/utils/date'

describe('date utils', () => {
  it('toKey/fromKey 互逆且无时区漂移', () => {
    const key = '2026-12-11'
    expect(toKey(fromKey(key))).toBe(key)
    expect(fromKey(key).getHours()).toBe(0)
  })

  it('addDays 跨月跨年', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29') // 闰年
  })

  it('diffDays', () => {
    expect(diffDays('2026-12-01', '2026-12-11')).toBe(10)
    expect(diffDays('2026-12-11', '2026-12-01')).toBe(-10)
  })

  it('weekdayIndex 周一=0 周日=6', () => {
    expect(weekdayIndex('2026-12-07')).toBe(0) // 周一
    expect(weekdayIndex('2026-12-11')).toBe(4) // 周五
    expect(weekdayIndex('2026-12-13')).toBe(6) // 周日
  })

  it('weekStart 返回所在周周一', () => {
    expect(weekStart('2026-12-11')).toBe('2026-12-07')
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
  })

  it('lastNDays 升序且含端点', () => {
    const days = lastNDays(3, '2026-12-11')
    expect(days).toEqual(['2026-12-09', '2026-12-10', '2026-12-11'])
  })
})

describe('buildHeatmapGrid', () => {
  const { weeks, monthLabels } = buildHeatmapGrid('2026-12-11', 53)

  it('53 列 × 7 行，首列为周一', () => {
    expect(weeks.length).toBe(53)
    for (const week of weeks) {
      expect(week.length).toBe(7)
      expect(weekdayIndex(week[0].key)).toBe(0)
    }
  })

  it('未来格子标记 inRange=false，今天为 true', () => {
    const lastWeek = weeks[52]
    expect(lastWeek.find((c) => c.key === '2026-12-11').inRange).toBe(true)
    expect(lastWeek.find((c) => c.key === '2026-12-13').inRange).toBe(false)
  })

  it('月份标签约 12~13 个且列号递增', () => {
    expect(monthLabels.length).toBeGreaterThanOrEqual(12)
    expect(monthLabels.length).toBeLessThanOrEqual(14)
    for (let i = 1; i < monthLabels.length; i++) {
      expect(monthLabels[i].col).toBeGreaterThan(monthLabels[i - 1].col)
    }
  })

  it('截止日恰为周日时无未来格子', () => {
    const { weeks: w } = buildHeatmapGrid('2026-12-13', 53)
    expect(w[52].every((c) => c.inRange)).toBe(true)
  })
})