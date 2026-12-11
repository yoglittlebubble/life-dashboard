import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '@/db/db'
import * as repo from '@/db/repo'

const DATE = '2026-12-11'

async function makeHobby(name = '测试爱好') {
  return repo.addHobby({ name, emoji: '🧪', color: '#39d353' })
}

beforeEach(async () => {
  await Promise.all([db.hobbies.clear(), db.entries.clear(), db.days.clear(), db.photos.clear()])
})

describe('打卡循环', () => {
  it('无 -> 1 -> 2 -> 3 -> 4 -> 无', async () => {
    const h = await makeHobby()
    for (const expected of [1, 2, 3, 4, 0]) {
      expect(await repo.cycleIntensity(DATE, h.id)).toBe(expected)
    }
    expect(await repo.entriesOfDate(DATE)).toHaveLength(0)
  })

  it('同一天多个爱好互不影响', async () => {
    const a = await makeHobby('A')
    const b = await makeHobby('B')
    await repo.cycleIntensity(DATE, a.id)
    await repo.cycleIntensity(DATE, a.id)
    await repo.cycleIntensity(DATE, b.id)
    const entries = await repo.entriesOfDate(DATE)
    expect(entries).toHaveLength(2)
    expect(entries.find((e) => e.hobbyId === a.id).intensity).toBe(2)
    expect(entries.find((e) => e.hobbyId === b.id).intensity).toBe(1)
  })

  it('setIntensity 直接设定与清除', async () => {
    const h = await makeHobby()
    await repo.setIntensity(DATE, h.id, 3)
    expect((await repo.entriesOfDate(DATE))[0].intensity).toBe(3)
    await repo.setIntensity(DATE, h.id, 0)
    expect(await repo.entriesOfDate(DATE)).toHaveLength(0)
  })
})

describe('区间查询', () => {
  it('entriesInRange 含两端且不含区间外', async () => {
    const h = await makeHobby()
    await repo.setIntensity('2026-12-01', h.id, 1)
    await repo.setIntensity('2026-12-11', h.id, 2)
    await repo.setIntensity('2026-12-20', h.id, 3)
    const list = await repo.entriesInRange('2026-12-01', '2026-12-11')
    expect(list.map((e) => e.date).sort()).toEqual(['2026-12-01', '2026-12-11'])
  })
})

describe('图片', () => {
  it('附图替换旧图，取消打卡连带删图', async () => {
    const h = await makeHobby()
    await repo.cycleIntensity(DATE, h.id)
    const blob1 = new Blob(['a'], { type: 'image/webp' })
    const blob2 = new Blob(['bb'], { type: 'image/webp' })
    const p1 = await repo.attachPhoto(DATE, h.id, blob1)
    const p2 = await repo.attachPhoto(DATE, h.id, blob2)
    expect(await db.photos.get(p1)).toBeUndefined()
    expect(await db.photos.count()).toBe(1)

    // 升到 4 再取消
    await repo.setIntensity(DATE, h.id, 4)
    await repo.cycleIntensity(DATE, h.id) // -> 0，删除
    expect(await db.photos.get(p2)).toBeUndefined()
    expect(await db.photos.count()).toBe(0)
  })

  it('删除爱好级联清除记录与图片', async () => {
    const h = await makeHobby()
    await repo.cycleIntensity(DATE, h.id)
    await repo.attachPhoto(DATE, h.id, new Blob(['x']))
    await repo.deleteHobby(h.id)
    expect(await db.entries.count()).toBe(0)
    expect(await db.photos.count()).toBe(0)
    expect(await db.hobbies.count()).toBe(0)
  })
})

describe('当日能量', () => {
  it('设置 / 清除', async () => {
    await repo.setEnergy(DATE, 5)
    expect((await repo.getDay(DATE)).energy).toBe(5)
    await repo.setEnergy(DATE, null)
    expect(await repo.getDay(DATE)).toBeUndefined()
  })
})