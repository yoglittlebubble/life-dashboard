import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { exportBackup, importBackup } from '@/utils/backup'

beforeEach(async () => {
  await Promise.all([
    db.hobbies.clear(),
    db.entries.clear(),
    db.days.clear(),
    db.photos.clear(),
    db.meta.clear(),
  ])
})

describe('备份导出/导入', () => {
  it('全量往返：爱好、记录、能量、图片、meta', async () => {
    const h = await repo.addHobby({ name: '穿越机', emoji: '🚁', color: '#58a6ff' })
    await repo.setIntensity('2026-12-10', h.id, 3)
    await repo.setIntensity('2026-12-11', h.id, 4)
    await repo.attachPhoto('2026-12-11', h.id, new Blob(['fake-image'], { type: 'image/webp' }))
    await repo.setEnergy('2026-12-11', 5)
    await repo.setMeta('theme.mode', 'light')

    const backup = await exportBackup()
    expect(backup.version).toBe(2)
    expect(backup.hobbies).toHaveLength(1)
    expect(backup.entries).toHaveLength(2)
    expect(backup.photos).toHaveLength(1)
    expect(backup.photos[0].dataURL).toMatch(/^data:/)
    expect(backup.meta['theme.mode']).toBe('light')

    // 清空后导入
    await Promise.all([
      db.hobbies.clear(),
      db.entries.clear(),
      db.days.clear(),
      db.photos.clear(),
      db.meta.clear(),
    ])
    const stats = await importBackup(JSON.stringify(backup))
    expect(stats).toMatchObject({ hobbies: 1, entries: 2, photos: 1, version: 2 })

    const entries = await repo.entriesInRange('2026-12-01', '2026-12-31')
    expect(entries).toHaveLength(2)
    const withPhoto = entries.find((e) => e.date === '2026-12-11')
    const photo = await repo.getPhoto(withPhoto.photoId)
    expect(await photo.blob.text()).toBe('fake-image')
    expect((await repo.getDay('2026-12-11')).energy).toBe(5)
    expect(await repo.getMeta('theme.mode')).toBe('light')
  })

  it('v1 备份导入后补齐自定义字段与 meta 默认值', async () => {
    const v1 = {
      version: 1,
      app: '热力生活',
      exportedAt: '2026-01-01T00:00:00.000Z',
      hobbies: [
        { id: 'a', name: '旧爱好', emoji: '🎮', color: '#f778ba', status: 'active', createdAt: '2026-01-02T00:00:00.000Z' },
        { id: 'b', name: '第二个', emoji: '📚', color: '#58a6ff', status: 'archived', createdAt: '2026-01-01T00:00:00.000Z' },
      ],
      entries: [{ id: '2026-01-03|a', date: '2026-01-03', hobbyId: 'a', intensity: 2 }],
      days: [{ date: '2026-01-03', energy: 4 }],
      photos: [],
    }
    const stats = await importBackup(v1)
    expect(stats.version).toBe(1)

    const hobbies = await repo.listHobbies()
    expect(hobbies.map((h) => h.id)).toEqual(['b', 'a']) // createdAt 更早的排前面
    expect(hobbies[1]).toMatchObject({
      icon: 'emoji:🎮',
      group: '',
      goalDays: 0,
      labels: null,
      order: 20,
    })
    expect(hobbies[0].order).toBe(10)
    expect(hobbies[0].status).toBe('archived')
    expect(await repo.getMeta('seeded')).toBe(false)
    expect(await repo.getMeta('theme.mode')).toBe('dark')
  })

  it('非法备份被拒绝且不动现有数据', async () => {
    await repo.addHobby({ name: '现存', emoji: '📌', color: '#39d353' })
    await expect(importBackup({ version: 99 })).rejects.toThrow('版本')
    await expect(importBackup({ version: 0 })).rejects.toThrow('版本')
    await expect(
      importBackup({ version: 1, hobbies: [], entries: [], days: [] }),
    ).rejects.toThrow('photos')
    await expect(
      importBackup({ version: 2, hobbies: [], entries: [], days: [], photos: [], meta: [] }),
    ).rejects.toThrow('meta')
    const bad = {
      version: 1,
      hobbies: [],
      entries: [{ id: 'x', date: '2026-12-11', hobbyId: 'ghost', intensity: 2 }],
      days: [],
      photos: [],
    }
    await expect(importBackup(bad)).rejects.toThrow('不存在的爱好')
    const badColor = {
      version: 2,
      hobbies: [{ id: 'a', name: 'x', emoji: '✨', color: 'red', status: 'active', createdAt: '2026-01-01T00:00:00.000Z' }],
      entries: [],
      days: [],
      photos: [],
    }
    await expect(importBackup(badColor)).rejects.toThrow('颜色')
    const badPhoto = {
      version: 2,
      hobbies: [{ id: 'a', name: 'x', emoji: '✨', color: '#39d353', status: 'active', createdAt: '2026-01-01T00:00:00.000Z' }],
      entries: [{ id: '2026-12-11|a', date: '2026-12-11', hobbyId: 'a', intensity: 2, photoId: 'nope' }],
      days: [],
      photos: [],
    }
    await expect(importBackup(badPhoto)).rejects.toThrow('不存在的图片')
    expect(await db.hobbies.count()).toBe(1)
  })
})
