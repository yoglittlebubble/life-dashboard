import Dexie from 'dexie'

/**
 * 本地数据库。所有数据 100% 存于设备 IndexedDB，无任何网络请求。
 *
 * 表结构：
 *  hobbies: { id, name, emoji, color, status: 'active'|'archived', createdAt }
 *  entries: { id: `${date}|${hobbyId}`, date, hobbyId, intensity(1~4), photoId? }
 *  days:    { date, energy(1~5)? }   — 当日能量，可选
 *  photos:  { id, blob, createdAt }  — 压缩后的图片 Blob
 */
export const db = new Dexie('life-dashboard')

db.version(1).stores({
  hobbies: 'id, status',
  entries: 'id, date, hobbyId',
  days: 'date',
  photos: 'id',
})

/** 首次启动时种入默认爱好（用户可改可删） */
export const DEFAULT_HOBBIES = [
  { name: '穿越机', emoji: '🚁', color: '#58a6ff' },
  { name: '剪辑', emoji: '🎬', color: '#f778ba' },
  { name: 'AI', emoji: '🤖', color: '#39d353' },
  { name: '建模', emoji: '🧊', color: '#d2a8ff' },
  { name: '编程', emoji: '💻', color: '#ffa657' },
  { name: 'VPS', emoji: '🖥️', color: '#76e3ea' },
  { name: '网页', emoji: '🌐', color: '#e3b341' },
]

export async function seedIfEmpty() {
  const count = await db.hobbies.count()
  if (count > 0) return
  const now = new Date().toISOString()
  await db.hobbies.bulkAdd(
    DEFAULT_HOBBIES.map((h) => ({
      id: crypto.randomUUID(),
      ...h,
      status: 'active',
      createdAt: now,
    })),
  )
}
