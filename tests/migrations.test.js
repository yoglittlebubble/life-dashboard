import { describe, it, expect, beforeEach } from 'vitest'
import Dexie from 'dexie'
import { db } from '@/db/db'
import { normalizeHobby, compareHobbies, normalizeMeta, parseIcon, sanitizeLabels } from '@/db/model'

const V1_NAME = 'life-dashboard-migration-test'

/** 造一个只有 v1 schema 的库并写入老数据 */
async function createV1Db() {
  await Dexie.delete(V1_NAME)
  const v1 = new Dexie(V1_NAME)
  v1.version(1).stores({
    hobbies: 'id, status',
    entries: 'id, date, hobbyId',
    days: 'date',
    photos: 'id',
  })
  await v1.open()
  await v1.hobbies.bulkAdd([
    { id: 'h2', name: '第二个', emoji: '📚', color: '#58a6ff', status: 'active', createdAt: '2026-01-02T00:00:00.000Z' },
    { id: 'h1', name: '第一个', emoji: '🚁', color: '#f778ba', status: 'archived', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'h3', name: '缺字段', color: '#39d353', status: 'active' },
  ])
  await v1.entries.add({ id: '2026-01-03|h1', date: '2026-01-03', hobbyId: 'h1', intensity: 3 })
  await v1.days.add({ date: '2026-01-03', energy: 4 })
  v1.close()
}

/** 用与 src/db/db.js 相同的 v2 定义打开同一个库名，触发升级 */
async function openV2() {
  const v2 = new Dexie(V1_NAME)
  v2.version(1).stores({ hobbies: 'id, status', entries: 'id, date, hobbyId', days: 'date', photos: 'id' })
  v2.version(2).stores({
    hobbies: 'id, status, order, group',
    entries: 'id, date, hobbyId',
    days: 'date',
    photos: 'id',
    meta: 'key',
  })
  v2.version(3)
    .stores({
      hobbies: 'id, status, order, group',
      entries: 'id, date, hobbyId',
      days: 'date',
      photos: 'id',
      meta: 'key',
    })
    .upgrade(async (tx) => {
      const list = await tx.table('hobbies').toArray()
      list.sort((a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')))
      const normalized = list.map((h, i) => normalizeHobby(h, i))
      if (normalized.length) await tx.table('hobbies').bulkPut(normalized)
      await tx.table('meta').bulkPut([
        { key: 'seeded', value: true },
        { key: 'onboarding.done', value: true },
      ])
    })
  await v2.open()
  return v2
}

describe('v1 → v2 迁移', () => {
  it('补齐 order / group / icon / goalDays / labels 并写入 meta.seeded', async () => {
    await createV1Db()
    const v2 = await openV2()
    try {
      const list = (await v2.hobbies.toArray()).sort(compareHobbies)
      expect(list.map((h) => h.id)).toEqual(['h3', 'h1', 'h2']) // h3 缺 createdAt，归一化为当前时间，排最后
      expect(list.map((h) => h.order)).toEqual([10, 20, 30])
      for (const h of list) {
        expect(h.group).toBe('')
        expect(h.goalDays).toBe(0)
        expect(h.labels).toBeNull()
        expect(h.icon).toMatch(/^emoji:/)
      }
      expect(list.find((h) => h.id === 'h1').icon).toBe('emoji:🚁')
      expect(list.find((h) => h.id === 'h3').icon).toBe('emoji:✨') // 缺 emoji 走默认
      expect(list.find((h) => h.id === 'h1').status).toBe('archived')

      const meta = Object.fromEntries((await v2.meta.toArray()).map((r) => [r.key, r.value]))
      expect(meta.seeded).toBe(true)
      expect(meta['onboarding.done']).toBe(true)

      // 记录与能量不受影响
      expect(await v2.entries.count()).toBe(1)
      expect((await v2.days.get('2026-01-03')).energy).toBe(4)
    } finally {
      v2.close()
      await Dexie.delete(V1_NAME)
    }
  })
})

describe('模型归一化', () => {
  it('normalizeHobby 修正非法输入', () => {
    const h = normalizeHobby({ id: 'x', name: '  名字   很长很长很长很长很长很长  ', emoji: '🎮', color: 'red' }, 0)
    expect(h.name.length).toBeLessThanOrEqual(20)
    expect(h.color).toBe('#39d353')
    expect(h.icon).toBe('emoji:🎮')
    expect(h.order).toBe(10)
    expect(h.status).toBe('active')
  })

  it('lucide 图标时 emoji 字段保留原值', () => {
    const h = normalizeHobby({ id: 'x', name: 'a', emoji: '🎮', icon: 'lucide:Plane', color: '#39d353' }, 0)
    expect(h.icon).toBe('lucide:Plane')
    expect(h.emoji).toBe('🎮')
    expect(parseIcon(h.icon)).toEqual({ kind: 'lucide', value: 'Plane' })
  })

  it('非法图标回退到 emoji', () => {
    expect(parseIcon('lucide:')).toEqual({ kind: 'emoji', value: '✨' })
    expect(parseIcon('garbage')).toEqual({ kind: 'emoji', value: '✨' })
    expect(parseIcon(undefined)).toEqual({ kind: 'emoji', value: '✨' })
  })

  it('sanitizeLabels 只保留 1~4 的非空短文本', () => {
    expect(sanitizeLabels({ 1: '浅尝', 2: '', 3: '  深入  ', 4: '肝', 5: '多余' })).toEqual({
      1: '浅尝',
      3: '深入',
      4: '肝',
    })
    expect(sanitizeLabels({ 1: '', 2: '' })).toBeNull()
    expect(sanitizeLabels(null)).toBeNull()
  })

  it('normalizeMeta 只保留已知键并补默认值', () => {
    const rows = normalizeMeta({ 'theme.mode': 'light', unknown: 1 })
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
    expect(map['theme.mode']).toBe('light')
    expect(map['heatmap.palette']).toBe('green')
    expect(map.unknown).toBeUndefined()
  })

  it('compareHobbies 按 order → createdAt → id 稳定排序', () => {
    const list = [
      { id: 'c', order: 20, createdAt: '2026-01-01' },
      { id: 'b', order: 10, createdAt: '2026-01-02' },
      { id: 'a', order: 10, createdAt: '2026-01-01' },
      { id: 'd', order: 10, createdAt: '2026-01-01' },
    ].sort(compareHobbies)
    expect(list.map((h) => h.id)).toEqual(['a', 'd', 'b', 'c'])
  })
})

describe('主库默认状态', () => {
  beforeEach(async () => {
    await Promise.all([db.hobbies.clear(), db.entries.clear(), db.days.clear(), db.photos.clear(), db.meta.clear()])
  })

  it('空库时不种入默认爱好', async () => {
    expect(await db.hobbies.count()).toBe(0)
  })
})
