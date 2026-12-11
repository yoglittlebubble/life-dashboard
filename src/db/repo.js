import { db } from './db'
import { normalizeHobby, compareHobbies, DEFAULT_EMOJI } from './model'
import { MAX_INTENSITY, NAME_MAX } from '@/constants'
import { uid } from '@/utils/id'

const entryId = (date, hobbyId) => `${date}|${hobbyId}`

// ───────────────────────── 爱好 ─────────────────────────

/** 全部爱好（含归档），按 order → createdAt → id 排序 */
export async function listHobbies() {
  const list = await db.hobbies.toArray()
  return list.sort(compareHobbies)
}

/** 新增爱好；未指定的字段走归一化默认值 */
export async function addHobby(input = {}) {
  const existing = await db.hobbies.toArray()
  const maxOrder = existing.reduce((m, h) => Math.max(m, Number(h.order) || 0), 0)
  const hobby = normalizeHobby(
    {
      id: uid(),
      status: 'active',
      createdAt: new Date().toISOString(),
      order: maxOrder + 10,
      ...input,
    },
    existing.length,
  )
  await db.hobbies.add(hobby)
  return hobby
}

/** 更新爱好（只接受模型里的字段）；返回更新后的完整记录 */
export async function updateHobby(id, patch = {}) {
  const current = await db.hobbies.get(id)
  if (!current) return null
  const next = normalizeHobby({ ...current, ...patch, id, updatedAt: new Date().toISOString() }, 0)
  next.order = Number.isFinite(Number(patch.order)) ? Number(patch.order) : current.order
  next.createdAt = current.createdAt
  await db.hobbies.put(next)
  return next
}

/**
 * 删除爱好及其所有记录与关联图片。
 * 归档（status='archived'）保留数据，删除才是物理清除，UI 需二次确认。
 */
export async function deleteHobby(id) {
  await db.transaction('rw', db.hobbies, db.entries, db.photos, async () => {
    const entries = await db.entries.where('hobbyId').equals(id).toArray()
    const photoIds = entries.map((e) => e.photoId).filter(Boolean)
    if (photoIds.length) await db.photos.bulkDelete(photoIds)
    await db.entries.where('hobbyId').equals(id).delete()
    await db.hobbies.delete(id)
  })
}

/** 复制一个爱好（不含记录），紧随原爱好之后 */
export async function duplicateHobby(id) {
  const source = await db.hobbies.get(id)
  if (!source) return null
  const all = await db.hobbies.toArray()
  const maxOrder = all.reduce((m, h) => Math.max(m, Number(h.order) || 0), 0)
  const copy = normalizeHobby(
    {
      ...source,
      id: uid(),
      name: `${source.name} 副本`.slice(0, NAME_MAX),
      status: 'active',
      createdAt: new Date().toISOString(),
      order: maxOrder + 10,
      updatedAt: new Date().toISOString(),
    },
    all.length,
  )
  await db.hobbies.add(copy)
  return copy
}

/** 按给定 id 顺序写回 order（步长 10），其余爱好保持相对顺序排在后面 */
export async function reorderHobbies(orderedIds) {
  const all = await db.hobbies.toArray()
  const byId = new Map(all.map((h) => [h.id, h]))
  const head = orderedIds.map((id) => byId.get(id)).filter(Boolean)
  const rest = all
    .filter((h) => !orderedIds.includes(h.id))
    .sort(compareHobbies)
  const seq = [...head, ...rest]
  await db.transaction('rw', db.hobbies, async () => {
    for (const [i, h] of seq.entries()) {
      await db.hobbies.update(h.id, { order: (i + 1) * 10 })
    }
  })
  return seq.map((h) => ({ ...h, order: (seq.indexOf(h) + 1) * 10 }))
}

/** 分组重命名（空字符串 = 移出分组） */
export async function renameGroup(from, to) {
  const all = await db.hobbies.toArray()
  const hits = all.filter((h) => (h.group ?? '') === from)
  await db.transaction('rw', db.hobbies, async () => {
    for (const h of hits) {
      await db.hobbies.update(h.id, { group: to ?? '', updatedAt: new Date().toISOString() })
    }
  })
  return hits.length
}

/** 清空某个分组下的所有爱好（把它们移到未分组） */
export async function clearGroup(name) {
  return renameGroup(name, '')
}

/** 某爱好的数据量，用于删除确认文案 */
export async function countHobbyData(id) {
  const entries = await db.entries.where('hobbyId').equals(id).toArray()
  const photos = entries.filter((e) => e.photoId).length
  return { entries: entries.length, photos }
}

/** 现有分组名（去重、非空、按首次出现顺序） */
export async function listGroups() {
  const all = await db.hobbies.toArray()
  const seen = new Set()
  const out = []
  for (const h of all.sort(compareHobbies)) {
    const g = h.group ?? ''
    if (g && !seen.has(g)) {
      seen.add(g)
      out.push(g)
    }
  }
  return out
}

// ───────────────────────── meta ─────────────────────────

export async function getMeta(key, fallback = null) {
  const row = await db.meta.get(key)
  return row === undefined ? fallback : row.value
}

export async function setMeta(key, value) {
  await db.meta.put({ key, value })
  return value
}

export async function getAllMeta() {
  const rows = await db.meta.toArray()
  return Object.fromEntries(rows.map((r) => [r.key, r.value]))
}

// ───────────────────────── 记录 ─────────────────────────

/** 某一天的全部记录 */
export function entriesOfDate(date) {
  return db.entries.where('date').equals(date).toArray()
}

/** 日期区间内的全部记录（含两端），供热力图使用 */
export function entriesInRange(startKey, endKey) {
  return db.entries.where('date').between(startKey, endKey, true, true).toArray()
}

/**
 * 打卡循环（底层原语，保留 v1 语义）：无 -> 1 -> 2 -> 3 -> 4 -> 无。
 * 返回操作后的强度（0 表示已取消）。
 *
 * 注意：UI 不再使用这个函数做轻点打卡——满档后再点会静默清零，
 * 滑动误触会丢数据。打卡页改用 stepUpIntensity（满档不清零）。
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

/**
 * 升一档；已满档则返回 { maxed: true }，不清零。
 * 详情面板的「清除」走 setIntensity(date, hobbyId, 0)。
 */
export async function stepUpIntensity(date, hobbyId) {
  const id = entryId(date, hobbyId)
  return db.transaction('rw', db.entries, async () => {
    const existing = await db.entries.get(id)
    if (!existing) {
      await db.entries.add({ id, date, hobbyId, intensity: 1 })
      return { intensity: 1, maxed: false }
    }
    if (existing.intensity >= MAX_INTENSITY) {
      return { intensity: MAX_INTENSITY, maxed: true }
    }
    const next = existing.intensity + 1
    await db.entries.update(id, { intensity: next })
    return { intensity: next, maxed: next >= MAX_INTENSITY }
  })
}

/** 直接设定强度（0 = 删除记录），供详情面板使用。保留已附图片。 */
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
  const photoId = uid()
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

/** 批量取图（热力图 DaySheet 用） */
export function getPhotos(ids) {
  return db.photos.bulkGet(ids)
}

// ───────────────────────── 能量 ─────────────────────────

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

export { DEFAULT_EMOJI }
