import { db } from '@/db/db'
import { blobToDataURL, dataURLToBlob } from '@/utils/image'
import { BACKUP_VERSION, APP_NAME } from '@/constants'
import { todayKey } from '@/utils/date'

/**
 * 备份格式 v1：单个 JSON 文件，图片以 dataURL 内嵌。
 * { version, app, exportedAt, hobbies, entries, days, photos }
 */
export async function exportBackup() {
  const [hobbies, entries, days, photos] = await Promise.all([
    db.hobbies.toArray(),
    db.entries.toArray(),
    db.days.toArray(),
    db.photos.toArray(),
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

  await db.transaction('rw', db.hobbies, db.entries, db.days, db.photos, async () => {
    await Promise.all([db.hobbies.clear(), db.entries.clear(), db.days.clear(), db.photos.clear()])
    await db.hobbies.bulkAdd(data.hobbies)
    await db.entries.bulkAdd(data.entries)
    await db.days.bulkAdd(data.days)
    await db.photos.bulkAdd(photos)
  })
  return {
    hobbies: data.hobbies.length,
    entries: data.entries.length,
    photos: photos.length,
  }
}

function validate(data) {
  if (!data || data.version !== BACKUP_VERSION) throw new Error('不支持的备份版本')
  for (const key of ['hobbies', 'entries', 'days', 'photos']) {
    if (!Array.isArray(data[key])) throw new Error(`备份缺少 ${key} 字段`)
  }
  const hobbyIds = new Set(data.hobbies.map((h) => h.id))
  for (const e of data.entries) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) throw new Error('记录日期格式非法')
    if (!hobbyIds.has(e.hobbyId)) throw new Error('记录引用了不存在的爱好')
    if (!(e.intensity >= 1 && e.intensity <= 4)) throw new Error('强度超出范围')
  }
}
