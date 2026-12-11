import Dexie from 'dexie'
import { normalizeHobby, compareHobbies } from './model'
import { META } from '@/constants'

/**
 * 本地数据库。所有数据 100% 存于设备 IndexedDB，无任何网络请求。
 *
 * 表结构（v2）：
 *  hobbies: { id, name, emoji, color, status, createdAt, icon, group, order, goalDays, labels, updatedAt }
 *  entries: { id: `${date}|${hobbyId}`, date, hobbyId, intensity(1~4), photoId? }
 *  days:    { date, energy(1~5)? }
 *  photos:  { id, blob, createdAt }
 *  meta:    { key, value }
 */
export const db = new Dexie('life-dashboard')

db.version(1).stores({
  hobbies: 'id, status',
  entries: 'id, date, hobbyId',
  days: 'date',
  photos: 'id',
})

db.version(2)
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
    // 老用户已经有过数据：标记为已播种，不再触发引导页
    await tx.table('meta').bulkPut([
      { key: META.seeded, value: true },
      { key: META.onboardingDone, value: true },
    ])
  })

/** 首次启动时的默认爱好（保留导出，兼容旧代码；新流程走引导页预设库） */
export const DEFAULT_HOBBIES = [
  { name: '穿越机', emoji: '🚁', color: '#58a6ff' },
  { name: '剪辑', emoji: '🎬', color: '#f778ba' },
  { name: 'AI', emoji: '🤖', color: '#39d353' },
  { name: '建模', emoji: '🧊', color: '#d2a8ff' },
  { name: '编程', emoji: '💻', color: '#ffa657' },
  { name: 'VPS', emoji: '🖥️', color: '#76e3ea' },
  { name: '网页', emoji: '🌐', color: '#e3b341' },
]

/**
 * 打开数据库并判断是否需要引导页。
 * 仅当 meta.seeded 未置位且没有任何爱好时才需要引导（老用户清空爱好不会重新触发）。
 */
export async function initDb() {
  await db.open()
  const [seeded, count] = await Promise.all([
    db.meta.get(META.seeded).then((row) => row?.value === true),
    db.hobbies.count(),
  ])
  return { needsOnboarding: !seeded && count === 0 }
}

/** 兼容旧入口：不再硬编码种入爱好，返回是否需要引导 */
export async function seedIfEmpty() {
  return initDb()
}

export { compareHobbies }
