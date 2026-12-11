import { db } from './db'
import { MAX_INTENSITY } from '@/constants'

const entryId = (date, hobbyId) => `${date}|${hobbyId}`

/** 全部爱好（含归档，按创建顺序） */
export function listHobbies() {
  return db.hobbies.toArray()
}

export async function addHobby({ name, emoji, color }) {
  const hobby = {
    id: crypto.randomUUID(),
    name: name.trim(),
    emoji: emoji || '✨',
    color,
    status: 'active',
    createdAt: new Date().toISOString(),
  }
  await db.hobbies.add(hobby)
  return hobby
}

export function updateHobby(id, patch) {
  return db.hobbies.update(id, patch)
}

/**
 * 删除爱好及其所有记录与关联图片。
 * 归档（status='archived'）保留数据，删除才是物理清除，UI 需二次确认。
 */
export async function deleteHobby(id) {
  await db.transaction('rw', db.hobbies, db.entries, db.photos, async () => {
    const entries = await db.entries.where('hobbyId').equals(id).toArray()
    const photoIds = entries.map((e) => e.photoId).filter(Boolean)
    await db.photos.bulkDelete(photoIds)
    await db.entries.where('hobbyId').equals(id).delete()
    await db.hobbies.delete(id)
  })
}

/** 某一天的全部记录 */
export function entriesOfDate(date) {
  return db.entries.where('date').equals(date).toArray()
}

/** 日期区间内的全部记录（含两端），供热力图使用 */
export function entriesInRange(startKey, endKey) {
  return db.entries.where('date').between(startKey, endKey, true, true).toArray()
}

/**
 * 打卡循环：无 -> 1 -> 2 -> 3 -> 4 -> 无。
 * 返回操作后的强度（0 表示已取消）。
 */
export async function cycleIntensity(date, hobbyId) {
  const id = entryId(date, hobbyId)
  return db.transaction('rw', db.entries, db.photos, async () => {
    const existing = await db.entries.get(id)
    if (!existing) {
      await db.entries.add({ id, date, hobbyId, intensity: 1 })
      return 1
    }
    if (existing.intensity >= MAX_INTENSITY) {
      if (existing.photoId) await db.photos.delete(existing.photoId)
      await db.entries.delete(id)
      return 0
    }
    const next = existing.intensity + 1
    await db.entries.update(id, { intensity: next })
    return next
  })
}

/** 直接设定强度（0 = 删除记录），供长按面板使用。保留已附图片。 */
export async function setIntensity(date, hobbyId, intensity) {
  const id = entryId(date, hobbyId)
  const existing = await db.entries.get(id)
  if (intensity === 0) {
    if (existing?.photoId) await db.photos.delete(existing.photoId)
    await db.entries.delete(id)
    return
  }
  await db.entries.put({
    id,
    date,
    hobbyId,
    intensity,
    ...(existing?.photoId ? { photoId: existing.photoId } : {}),
  })
}

/** 为某条记录附图（先压缩再入库），替换旧图 */
export async function attachPhoto(date, hobbyId, blob) {
  const id = entryId(date, hobbyId)
  const entry = await db.entries.get(id)
  if (!entry) throw new Error('先打卡再附图')
  if (entry.photoId) await db.photos.delete(entry.photoId)
  const photoId = crypto.randomUUID()
  await db.photos.add({ id: photoId, blob, createdAt: new Date().toISOString() })
  await db.entries.update(id, { photoId })
  return photoId
}

export async function removePhoto(date, hobbyId) {
  const id = entryId(date, hobbyId)
  const entry = await db.entries.get(id)
  if (entry?.photoId) {
    await db.photos.delete(entry.photoId)
    await db.entries.update(id, { photoId: undefined })
  }
}

export function getPhoto(photoId) {
  return db.photos.get(photoId)
}

/** 当日能量（可选）：null = 清除 */
export async function setEnergy(date, energy) {
  if (energy == null) return db.days.delete(date)
  return db.days.put({ date, energy })
}

export function getDay(date) {
  return db.days.get(date)
}

export function daysInRange(startKey, endKey) {
  return db.days.where('date').between(startKey, endKey, true, true).toArray()
}
