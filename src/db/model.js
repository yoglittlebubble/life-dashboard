/**
 * 爱好与 meta 的纯数据模型（不依赖 Dexie，迁移与备份导入共用）。
 *
 * v1 爱好：{ id, name, emoji, color, status, createdAt }
 * v2 追加：icon / group / order / goalDays / labels / updatedAt
 */
import { NAME_MAX, GROUP_MAX, LABEL_MAX, MAX_INTENSITY } from '@/constants'
import { isHex, normalizeHex } from '@/utils/color'

export const DEFAULT_EMOJI = '✨'
export const DEFAULT_COLOR = '#39d353'

/** 图标标识：'emoji:🚁' 或 'lucide:plane' */
export function isValidIcon(icon) {
  return typeof icon === 'string' && /^(emoji:.+|lucide:[A-Za-z][A-Za-z0-9]*)$/.test(icon)
}

export function emojiIcon(emoji) {
  return `emoji:${emoji || DEFAULT_EMOJI}`
}

export function lucideIcon(name) {
  return `lucide:${name}`
}

export function parseIcon(icon) {
  if (typeof icon !== 'string') return { kind: 'emoji', value: DEFAULT_EMOJI }
  const idx = icon.indexOf(':')
  if (idx < 0) return { kind: 'emoji', value: DEFAULT_EMOJI }
  const kind = icon.slice(0, idx)
  const value = icon.slice(idx + 1)
  if (kind === 'lucide' && value) return { kind: 'lucide', value }
  if (kind === 'emoji' && value) return { kind: 'emoji', value }
  return { kind: 'emoji', value: DEFAULT_EMOJI }
}

function clampInt(value, lo, hi, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(hi, Math.max(lo, Math.round(n)))
}

function cleanText(value, max) {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, max)
}

/** 四档文案：只接受 {1,2,3,4} 的非空短文本，全部为空则视为未自定义 */
export function sanitizeLabels(labels) {
  if (!labels || typeof labels !== 'object') return null
  const out = {}
  let any = false
  for (let lv = 1; lv <= MAX_INTENSITY; lv++) {
    const text = cleanText(labels[lv], LABEL_MAX)
    if (text) {
      out[lv] = text
      any = true
    }
  }
  return any ? out : null
}

/**
 * 归一化一条爱好记录（v1 或 v2 输入均可）。
 * @param {object} raw 原始记录
 * @param {number} index 缺省 order 时使用的序号（从 0 起）
 */
export function normalizeHobby(raw, index = 0) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const emoji = typeof src.emoji === 'string' && src.emoji.trim() ? src.emoji.trim() : DEFAULT_EMOJI
  const icon = isValidIcon(src.icon) ? src.icon : emojiIcon(emoji)
  const parsed = parseIcon(icon)
  const now = new Date().toISOString()

  return {
    id: src.id,
    name: cleanText(src.name, NAME_MAX) || '未命名爱好',
    // emoji 字段镜像图标，保证旧代码与旧备份继续可用
    emoji: parsed.kind === 'emoji' ? parsed.value : emoji,
    color: normalizeHex(src.color) ?? DEFAULT_COLOR,
    status: src.status === 'archived' ? 'archived' : 'active',
    createdAt: typeof src.createdAt === 'string' && src.createdAt ? src.createdAt : now,
    icon,
    group: cleanText(src.group, GROUP_MAX),
    order: Number.isFinite(Number(src.order)) ? Number(src.order) : (index + 1) * 10,
    goalDays: clampInt(src.goalDays, 0, 7, 0),
    labels: sanitizeLabels(src.labels),
    updatedAt: typeof src.updatedAt === 'string' && src.updatedAt ? src.updatedAt : now,
  }
}

/** 排序：order 升序，其次 createdAt，再次 id（保证稳定） */
export function compareHobbies(a, b) {
  const ao = Number.isFinite(Number(a.order)) ? Number(a.order) : Number.MAX_SAFE_INTEGER
  const bo = Number.isFinite(Number(b.order)) ? Number(b.order) : Number.MAX_SAFE_INTEGER
  if (ao !== bo) return ao - bo
  const ac = a.createdAt ?? ''
  const bc = b.createdAt ?? ''
  if (ac !== bc) return ac < bc ? -1 : 1
  return String(a.id).localeCompare(String(b.id))
}

/** 校验颜色字段（宽松：非法值不报错，交给 normalizeHobby 修正） */
export function isLooseColor(value) {
  return value == null || isHex(value)
}

/** meta 表默认值 */
export const DEFAULT_META = {
  'seeded': false,
  'onboarding.done': false,
  'theme.mode': 'dark',
  'theme.accent': '#39d353',
  'heatmap.palette': 'green',
  'motion.reduce': false,
  'backup.lastAt': null,
}

/** 把任意输入归一化为 [{ key, value }]，只保留已知键 */
export function normalizeMeta(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  return Object.entries(DEFAULT_META).map(([key, fallback]) => ({
    key,
    value: key in src && src[key] !== undefined ? src[key] : fallback,
  }))
}
