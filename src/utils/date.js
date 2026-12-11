/**
 * 日期工具。全部使用本地时区的 'YYYY-MM-DD' 字符串作为日期主键，
 * 避免 Date 序列化带来的时区漂移。周起始为周一（中式习惯）。
 */

const DAY_MS = 86400000

/** Date -> 'YYYY-MM-DD'（本地时区） */
export function toKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 'YYYY-MM-DD' -> Date（本地零点） */
export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayKey() {
  return toKey(new Date())
}

/** key 加减天数，返回新 key */
export function addDays(key, days) {
  const d = fromKey(key)
  d.setDate(d.getDate() + days)
  return toKey(d)
}

/** 两个 key 相差的天数（b - a） */
export function diffDays(a, b) {
  return Math.round((fromKey(b) - fromKey(a)) / DAY_MS)
}

/** 周一=0 … 周日=6 */
export function weekdayIndex(key) {
  return (fromKey(key).getDay() + 6) % 7
}

/** 所在周的周一 key */
export function weekStart(key) {
  return addDays(key, -weekdayIndex(key))
}

/** '2026-12-11' -> '12月11日 周五' */
export function formatCN(key) {
  const d = fromKey(key)
  const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${d.getMonth() + 1}月${d.getDate()}日 ${names[d.getDay()]}`
}

/** 相对今天的友好标签 */
export function relativeLabel(key) {
  const delta = diffDays(key, todayKey())
  if (delta === 0) return '今天'
  if (delta === 1) return '昨天'
  if (delta === 2) return '前天'
  return formatCN(key)
}

/**
 * 构建 GitHub 风格热力图网格。
 * 返回 { weeks, monthLabels }：
 *  - weeks: 列数组，每列 7 个 { key, inRange }，从周一到周日
 *  - monthLabels: [{ col, label }] 月份标签及其所在列
 * @param {string} endKey 截止日期（含）
 * @param {number} weekCount 覆盖的周数（默认 53，即过去一年）
 */
export function buildHeatmapGrid(endKey, weekCount = 53) {
  const lastWeekMonday = weekStart(endKey)
  const firstMonday = addDays(lastWeekMonday, -(weekCount - 1) * 7)
  const weeks = []
  const monthLabels = []
  let prevMonth = -1

  for (let w = 0; w < weekCount; w++) {
    const monday = addDays(firstMonday, w * 7)
    const cells = []
    for (let i = 0; i < 7; i++) {
      const key = addDays(monday, i)
      cells.push({ key, inRange: key <= endKey })
    }
    weeks.push(cells)

    // 月份标签：取该列周一所在月，月份变化处打标
    const month = fromKey(monday).getMonth()
    if (month !== prevMonth) {
      monthLabels.push({ col: w, label: `${month + 1}月` })
      prevMonth = month
    }
  }
  return { weeks, monthLabels }
}

/** 最近 n 天的 key 数组（升序，含今天） */
export function lastNDays(n, endKey = todayKey()) {
  const keys = []
  for (let i = n - 1; i >= 0; i--) keys.push(addDays(endKey, -i))
  return keys
}
