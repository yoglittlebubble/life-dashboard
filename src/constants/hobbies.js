/**
 * 首次启动的爱好预设库。
 * 覆盖现有 7 个默认爱好，并扩展到约 40 项，用户多选创建，之后可任意编辑。
 * 颜色取自 utils/color.js 的精选色板。
 */
export const HOBBY_PRESETS = [
  {
    group: '技术',
    items: [
      { name: '编程', emoji: '💻', color: '#ffa657' },
      { name: 'AI', emoji: '🤖', color: '#39d353' },
      { name: '网页', emoji: '🌐', color: '#e3b341' },
      { name: 'VPS', emoji: '🖥️', color: '#76e3ea' },
      { name: '建模', emoji: '🧊', color: '#d2a8ff' },
      { name: '剪辑', emoji: '🎬', color: '#f778ba' },
      { name: '穿越机', emoji: '🚁', color: '#58a6ff' },
      { name: '开源项目', emoji: '🛠️', color: '#8b949e' },
    ],
  },
  {
    group: '创作',
    items: [
      { name: '绘画', emoji: '🎨', color: '#ff9bce' },
      { name: '摄影', emoji: '📷', color: '#56d4dd' },
      { name: '写作', emoji: '✍️', color: '#ffc48a' },
      { name: '音乐', emoji: '🎸', color: '#f0883e' },
      { name: '配音', emoji: '🎤', color: '#bc8cff' },
      { name: '手作', emoji: '🧵', color: '#ffd5c2' },
      { name: '烘焙', emoji: '🍰', color: '#ff7b72' },
    ],
  },
  {
    group: '运动',
    items: [
      { name: '跑步', emoji: '🏃', color: '#7ee787' },
      { name: '健身', emoji: '🏋️', color: '#f85149' },
      { name: '骑行', emoji: '🚴', color: '#388bfd' },
      { name: '游泳', emoji: '🏊', color: '#76e3ea' },
      { name: '瑜伽', emoji: '🧘', color: '#d2a8ff' },
      { name: '球类', emoji: '🏀', color: '#e3b341' },
      { name: '徒步', emoji: '🥾', color: '#8ddb8c' },
      { name: '露营', emoji: '⛺', color: '#b8e986' },
    ],
  },
  {
    group: '学习',
    items: [
      { name: '阅读', emoji: '📖', color: '#a2d2ff' },
      { name: '英语', emoji: '🔤', color: '#58a6ff' },
      { name: '数学', emoji: '🧮', color: '#c9d1d9' },
      { name: '日语', emoji: '🗣️', color: '#ff9bce' },
      { name: '网课', emoji: '🎓', color: '#bc8cff' },
      { name: '笔记', emoji: '📓', color: '#ffc48a' },
    ],
  },
  {
    group: '生活',
    items: [
      { name: '做饭', emoji: '🍳', color: '#ffa657' },
      { name: '养宠', emoji: '🐕', color: '#f0883e' },
      { name: '植物', emoji: '🌱', color: '#7ee787' },
      { name: '整理', emoji: '🧹', color: '#c9d1d9' },
      { name: '冥想', emoji: '🧠', color: '#56d4dd' },
      { name: '早睡', emoji: '🛏️', color: '#388bfd' },
    ],
  },
  {
    group: '娱乐',
    items: [
      { name: '游戏', emoji: '🎮', color: '#d2a8ff' },
      { name: '桌游', emoji: '🎲', color: '#e3b341' },
      { name: '追剧', emoji: '📺', color: '#ff7b72' },
      { name: '电影', emoji: '🎬', color: '#f778ba' },
      { name: '看展', emoji: '🖼️', color: '#ffd5c2' },
      { name: '旅行', emoji: '🗺️', color: '#76e3ea' },
    ],
  },
]

/** 预设项总数 */
export const PRESET_COUNT = HOBBY_PRESETS.reduce((n, g) => n + g.items.length, 0)

/** 首次引导的默认勾选项（现有 7 个爱好，保证老用户升级后体验一致） */
export const DEFAULT_PRESET_NAMES = ['穿越机', '剪辑', 'AI', '建模', '编程', 'VPS', '网页']

/** 按名字找到预设项 */
export function findPreset(name) {
  for (const g of HOBBY_PRESETS) {
    const hit = g.items.find((i) => i.name === name)
    if (hit) return { ...hit, group: g.group }
  }
  return null
}
