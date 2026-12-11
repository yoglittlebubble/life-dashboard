import { describe, it, expect, vi, afterEach } from 'vitest'
import { uid } from '@/utils/id'
import { isDateKey, clampDateKey, weekDays, isValidRouteDate } from '@/utils/date'
import { todayKey, addDays } from '@/utils/date'

describe('uid', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('优先使用 crypto.randomUUID', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'uuid-123' })
    expect(uid()).toBe('uuid-123')
  })

  it('randomUUID 抛错时回退', () => {
    vi.stubGlobal('crypto', {
      randomUUID: () => {
        throw new Error('insecure context')
      },
    })
    const id = uid()
    expect(id).toMatch(/^id-/)
  })

  it('无 crypto 时回退且不重复', () => {
    vi.stubGlobal('crypto', undefined)
    const ids = new Set(Array.from({ length: 500 }, () => uid()))
    expect(ids.size).toBe(500)
  })
})

describe('日期键校验（路由参数用）', () => {
  it('isDateKey 只接受真实存在的 YYYY-MM-DD', () => {
    expect(isDateKey('2026-12-11')).toBe(true)
    expect(isDateKey('2024-02-29')).toBe(true)
    expect(isDateKey('2026-02-30')).toBe(false)
    expect(isDateKey('2026-13-01')).toBe(false)
    expect(isDateKey('2026-1-1')).toBe(false)
    expect(isDateKey('abc')).toBe(false)
    expect(isDateKey(undefined)).toBe(false)
  })

  it('isValidRouteDate 拒绝未来日期', () => {
    const today = todayKey()
    expect(isValidRouteDate(today)).toBe(true)
    expect(isValidRouteDate(addDays(today, -1))).toBe(true)
    expect(isValidRouteDate(addDays(today, 1))).toBe(false)
    expect(isValidRouteDate('nope')).toBe(false)
  })

  it('clampDateKey 把未来日期夹到今天', () => {
    const today = todayKey()
    expect(clampDateKey(addDays(today, 5))).toBe(today)
    expect(clampDateKey(addDays(today, -5))).toBe(addDays(today, -5))
    expect(clampDateKey('bad')).toBe(today)
  })

  it('weekDays 返回周一起始的 7 天', () => {
    const days = weekDays('2026-12-11') // 周五
    expect(days).toHaveLength(7)
    expect(days[0]).toBe('2026-12-07')
    expect(days[6]).toBe('2026-12-13')
  })
})
