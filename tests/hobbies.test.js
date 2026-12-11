import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '@/db/db'
import * as repo from '@/db/repo'

beforeEach(async () => {
  await Promise.all([
    db.hobbies.clear(),
    db.entries.clear(),
    db.days.clear(),
    db.photos.clear(),
    db.meta.clear(),
  ])
})

describe('爱好的增删改', () => {
  it('addHobby 追加到末尾并带默认值', async () => {
    const a = await repo.addHobby({ name: 'A', emoji: '🅰️', color: '#58a6ff' })
    const b = await repo.addHobby({ name: 'B', emoji: '🅱️', color: '#f778ba' })
    expect(a.order).toBe(10)
    expect(b.order).toBe(20)
    expect(a.icon).toBe('emoji:🅰️')
    expect(a.group).toBe('')
    expect(a.goalDays).toBe(0)
    expect(a.labels).toBeNull()
    expect((await repo.listHobbies()).map((h) => h.id)).toEqual([a.id, b.id])
  })

  it('updateHobby 可改名称/图标/颜色/分组/目标/文案', async () => {
    const h = await repo.addHobby({ name: 'A', emoji: '🅰️', color: '#58a6ff' })
    const next = await repo.updateHobby(h.id, {
      name: '改名',
      icon: 'lucide:Plane',
      color: '#ff7b72',
      group: '创作',
      goalDays: 4,
      labels: { 1: '浅尝', 4: '肝' },
    })
    expect(next).toMatchObject({
      name: '改名',
      icon: 'lucide:Plane',
      color: '#ff7b72',
      group: '创作',
      goalDays: 4,
      labels: { 1: '浅尝', 4: '肝' },
    })
    expect(next.id).toBe(h.id)
    expect(next.createdAt).toBe(h.createdAt)
    expect((await repo.listHobbies())[0].name).toBe('改名')
  })

  it('updateHobby 对不存在的 id 返回 null', async () => {
    expect(await repo.updateHobby('nope', { name: 'x' })).toBeNull()
  })

  it('goalDays 越界被钳制到 0~7', async () => {
    const h = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353', goalDays: 99 })
    expect(h.goalDays).toBe(7)
    const h2 = await repo.addHobby({ name: 'B', emoji: '✨', color: '#39d353', goalDays: -3 })
    expect(h2.goalDays).toBe(0)
  })

  it('duplicateHobby 复制配置但不复制记录', async () => {
    const h = await repo.addHobby({
      name: '原版',
      emoji: '🎮',
      color: '#58a6ff',
      group: '娱乐',
      goalDays: 3,
      labels: { 1: '浅' },
    })
    await repo.setIntensity('2026-12-11', h.id, 4)
    const copy = await repo.duplicateHobby(h.id)
    expect(copy.id).not.toBe(h.id)
    expect(copy.name).toBe('原版 副本')
    expect(copy.group).toBe('娱乐')
    expect(copy.goalDays).toBe(3)
    expect(copy.labels).toEqual({ 1: '浅' })
    expect(copy.status).toBe('active')
    expect(await repo.entriesOfDate('2026-12-11')).toHaveLength(1) // 记录没跟过来
    expect(copy.order).toBeGreaterThan(h.order)
  })

  it('duplicateHobby 对不存在的 id 返回 null', async () => {
    expect(await repo.duplicateHobby('nope')).toBeNull()
  })
})

describe('排序与分组', () => {
  it('reorderHobbies 写回 order，未列出的排在后面', async () => {
    const a = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353' })
    const b = await repo.addHobby({ name: 'B', emoji: '✨', color: '#58a6ff' })
    const c = await repo.addHobby({ name: 'C', emoji: '✨', color: '#f778ba' })
    await repo.reorderHobbies([c.id, a.id])
    const list = await repo.listHobbies()
    expect(list.map((h) => h.id)).toEqual([c.id, a.id, b.id])
    expect(list.map((h) => h.order)).toEqual([10, 20, 30])
  })

  it('renameGroup 只改目标分组', async () => {
    const a = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353', group: '运动' })
    const b = await repo.addHobby({ name: 'B', emoji: '✨', color: '#58a6ff', group: '运动' })
    await repo.addHobby({ name: 'C', emoji: '✨', color: '#f778ba', group: '创作' })
    const n = await repo.renameGroup('运动', '户外')
    expect(n).toBe(2)
    const list = await repo.listHobbies()
    expect(list.find((h) => h.id === a.id).group).toBe('户外')
    expect(list.find((h) => h.id === b.id).group).toBe('户外')
    expect(list.find((h) => h.name === 'C').group).toBe('创作')
  })

  it('clearGroup 移出分组', async () => {
    const a = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353', group: '运动' })
    await repo.clearGroup('运动')
    expect((await repo.listHobbies()).find((h) => h.id === a.id).group).toBe('')
  })

  it('listGroups 去重且保持首次出现顺序', async () => {
    await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353', group: '运动' })
    await repo.addHobby({ name: 'B', emoji: '✨', color: '#58a6ff', group: '创作' })
    await repo.addHobby({ name: 'C', emoji: '✨', color: '#f778ba', group: '运动' })
    await repo.addHobby({ name: 'D', emoji: '✨', color: '#ffa657', group: '' })
    expect(await repo.listGroups()).toEqual(['运动', '创作'])
  })
})

describe('删除与计数', () => {
  it('countHobbyData 返回记录数与图片数', async () => {
    const h = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353' })
    await repo.setIntensity('2026-12-10', h.id, 2)
    await repo.setIntensity('2026-12-11', h.id, 3)
    await repo.attachPhoto('2026-12-11', h.id, new Blob(['x'], { type: 'image/webp' }))
    expect(await repo.countHobbyData(h.id)).toEqual({ entries: 2, photos: 1 })
  })

  it('deleteHobby 级联清除记录与图片', async () => {
    const h = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353' })
    await repo.setIntensity('2026-12-11', h.id, 1)
    await repo.attachPhoto('2026-12-11', h.id, new Blob(['x'], { type: 'image/webp' }))
    await repo.deleteHobby(h.id)
    expect(await db.entries.count()).toBe(0)
    expect(await db.photos.count()).toBe(0)
    expect(await db.hobbies.count()).toBe(0)
  })
})

describe('meta', () => {
  it('getMeta / setMeta / getAllMeta', async () => {
    expect(await repo.getMeta('theme.mode', 'dark')).toBe('dark') // 缺省
    await repo.setMeta('theme.mode', 'light')
    expect(await repo.getMeta('theme.mode')).toBe('light')
    await repo.setMeta('motion.reduce', true)
    expect(await repo.getAllMeta()).toMatchObject({ 'theme.mode': 'light', 'motion.reduce': true })
  })
})

describe('stepUpIntensity（UI 打卡用，满档不清零）', () => {
  it('无 -> 1 -> 2 -> 3 -> 4，第四次之后 maxed', async () => {
    const h = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353' })
    for (const expected of [1, 2, 3, 4]) {
      const r = await repo.stepUpIntensity('2026-12-11', h.id)
      expect(r.intensity).toBe(expected)
      expect(r.maxed).toBe(expected === 4)
    }
    const again = await repo.stepUpIntensity('2026-12-11', h.id)
    expect(again).toEqual({ intensity: 4, maxed: true })
    expect(await repo.entriesOfDate('2026-12-11')).toHaveLength(1) // 数据仍在
  })

  it('满档升档不会删除已附图片', async () => {
    const h = await repo.addHobby({ name: 'A', emoji: '✨', color: '#39d353' })
    await repo.setIntensity('2026-12-11', h.id, 4)
    const pid = await repo.attachPhoto('2026-12-11', h.id, new Blob(['x'], { type: 'image/webp' }))
    await repo.stepUpIntensity('2026-12-11', h.id)
    expect(await db.photos.get(pid)).toBeDefined()
  })
})
