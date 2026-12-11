import { db } from '@/db/db'
import { normalizeHobby, normalizeMeta, compareHobbies } from '@/db/model'
import { blobToDataURL, dataURLToBlob } from '@/utils/image'
import { BACKUP_VERSION, MIN_IMPORT_VERSION, APP_NAME, MAX_INTENSITY } from '@/constants'
import { todayKey } from '@/utils/date'
import { isHex } from '@/utils/color'

/**
 * 备份格式 v2：单个 JSON 文件，图片以 dataURL 内嵌。
 * { version: 2, app, exportedAt, hobbies, entries, days, photos, meta }
 * 导入仍接受 version 1（无 meta、爱好缺自定义字段），走归一化补齐。
 */
export async function exportBackup() {
  const [hobbies, entries, days, photos, meta] = await Promise.all([
    db.hobbies.toArray(),
    db.entries.toArray(),
    db.days.toArray(),
    db.photos.toArray(),
    db.meta.toArray(),
  ])
  const photosOut = []
  for (const p of photos) {
    photosOut.push({ id: p.id, createdAt: p.createdAt, dataURL: await blobToDataURL(p.blob) })
  }
  return {
    version: BACKUP_VERSION,
    app: APP_NAME,
    exportedAt: new Date().toISOString(),
    hobbies,
    entries,
    days,
    photos: photosOut,
    meta: Object.fromEntries(meta.map((r) => [r.key, r.value])),
  }
}

export function backupFilename() {
  return `life-dashboard-backup-${todayKey()}.json`
}

/** 触发浏览器下载 */
export async function downloadBackup() {
  const data = await exportBackup()
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = backupFilename()
  a.click()
  URL.revokeObjectURL(url)
  return data
}

/**
 * 导入备份：整库替换（导入前调用方必须让用户确认）。
 * 校验失败时不动现有数据。
 */
export async function importBackup(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json
  validate(data)

  const photos = []
  for (const p of data.photos) {
    photos.push({ id: p.id, createdAt: p.createdAt, blob: await dataURLToBlob(p.dataURL) })
  }

  // v1 备份没有自定义字段：按 createdAt 顺序补齐 order
  const sorted = [...data.hobbies].sort((a, b) =>
    String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')),
  )
  const hobbies = sorted.map((h, i) => normalizeHobby(h, i))
  const meta = normalizeMeta(data.meta)

  await db.transaction('rw', db.hobbies, db.entries, db.days, db.photos, db.meta, async () => {
    await Promise.all([
      db.hobbies.clear(),
      db.entries.clear(),
      db.days.clear(),
      db.photos.clear(),
      db.meta.clear(),
    ])
    await db.hobbies.bulkAdd(hobbies)
    await db.entries.bulkAdd(data.entries)
    await db.days.bulkAdd(data.days)
    await db.photos.bulkAdd(photos)
    await db.meta.bulkPut(meta)
  })
  return {
    hobbies: hobbies.length,
    entries: data.entries.length,
    photos: photos.length,
    version: data.version,
  }
}

function validate(data) {
  if (!data || typeof data !== 'object') throw new Error('备份文件格式非法')
  const version = data.version
  if (!Number.isInteger(version) || version < MIN_IMPORT_VERSION || version > BACKUP_VERSION) {
    throw new Error('不支持的备份版本')
  }
  for (const key of ['hobbies', 'entries', 'days', 'photos']) {
    if (!Array.isArray(data[key])) throw new Error(`备份缺少 ${key} 字段`)
  }
  if (data.meta != null && (typeof data.meta !== 'object' || Array.isArray(data.meta))) {
    throw new Error('备份 meta 字段非法')
  }
  const hobbyIds = new Set()
  for (const h of data.hobbies) {
    if (!h || typeof h.id !== 'string' || !h.id) throw new Error('爱好缺少 id')
    if (hobbyIds.has(h.id)) throw new Error('爱好 id 重复')
    hobbyIds.add(h.id)
    // 宽松校验：非法颜色/图标不报错，交给 normalizeHobby 修正
    if (h.color != null && !isHex(h.color)) throw new Error('爱好颜色格式非法')
  }
  const entryIds = new Set()
  for (const e of data.entries) {
    if (!e || typeof e.id !== 'string') throw new Error('记录缺少 id')
    if (entryIds.has(e.id)) throw new Error('记录 id 重复')
    entryIds.add(e.id)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) throw new Error('记录日期格式非法')
    if (!hobbyIds.has(e.hobbyId)) throw new Error('记录引用了不存在的爱好')
    if (!(e.intensity >= 1 && e.intensity <= MAX_INTENSITY)) throw new Error('强度超出范围')
  }
  const photoIds = new Set(data.photos.map((p) => p?.id))
  for (const e of data.entries) {
    if (e.photoId != null && !photoIds.has(e.photoId)) throw new Error('记录引用了不存在的图片')
  }
}

export { compareHobbies }
