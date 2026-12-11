import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { exportBackup, importBackup } from '@/utils/backup'

beforeEach(async () => {
  await Promise.all([db.hobbies.clear(), db.entries.clear(), db.days.clear(), db.photos.clear()])
})

describe('备份导出/导入', () => {
  it('全量往返：爱好、记录、能量、图片', async () => {
    const h = await repo.addHobby({ name: '穿越机', emoji: '🚁', color: '#58a6ff' })
    await repo.setIntensity('2026-12-10', h.id, 3)
    await repo.setIntensity('2026-12-11', h.id, 4)
    await repo.attachPhoto('2026-12-11', h.id, new Blob(['fake-image'], { type: 'image/webp' }))
    await repo.setEnergy('2026-12-11', 5)

    const backup = await exportBackup()
    expect(backup.version).toBe(1)
    expect(backup.hobbies).toHaveLength(1)
    expect(backup.entries).toHaveLength(2)
    expect(backup.photos).toHaveLength(1)
    expect(backup.photos[0].dataURL).toMatch(/^data:/)

    // 清空后导入
    await Promise.all([db.hobbies.clear(), db.entries.clear(), db.days.clear(), db.photos.clear()])
    const stats = await importBackup(JSON.stringify(backup))
    expect(stats).toEqual({ hobbies: 1, entries: 2, photos: 1 })

    const entries = await repo.entriesInRange('2026-12-01', '2026-12-31')
    expect(entries).toHaveLength(2)
    const withPhoto = entries.find((e) => e.date === '2026-12-11')
    const photo = await repo.getPhoto(withPhoto.photoId)
    expect(await photo.blob.text()).toBe('fake-image')
    expect((await repo.getDay('2026-12-11')).energy).toBe(5)
  })

  it('非法备份被拒绝且不动现有数据', async () => {
    await repo.addHobby({ name: '现存', emoji: '📌', color: '#39d353' })
    await expect(importBackup({ version: 99 })).rejects.toThrow('版本')
    await expect(
      importBackup({ version: 1, hobbies: [], entries: [], days: [] }),
    ).rejects.toThrow('photos')
    const bad = {
      version: 1,
      hobbies: [],
      entries: [{ id: 'x', date: '2026-12-11', hobbyId: 'ghost', intensity: 2 }],
      days: [],
      photos: [],
    }
    await expect(importBackup(bad)).rejects.toThrow('不存在的爱好')
    expect(await db.hobbies.count()).toBe(1)
  })
})