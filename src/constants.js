/**
 * 全局常量。强度档位对应 GitHub 贡献图的四级绿。
 */

/** 强度上限：1 瞥了一眼 → 4 肝了一天 */
export const MAX_INTENSITY = 4

/** 当日能量档位（可选记录）：1 电量耗尽 → 5 热力高涨 */
export const MAX_ENERGY = 5

export const INTENSITY_LABELS = {
  1: '瞥了一眼',
  2: '玩了一会儿',
  3: '认真投入',
  4: '肝了一天',
}

export const ENERGY_LABELS = {
  1: '电量耗尽',
  2: '低电量',
  3: '正常',
  4: '状态不错',
  5: '热力高涨',
}

// 避开 Unicode 13+ 的新 emoji（低电量等），旧系统字体缺字会显示成豆腐块
export const ENERGY_EMOJI = ['😩', '😪', '😐', '🙂', '🔥']

/** 强度 1~4 的绿色（GitHub 暗色风格） */
export const INTENSITY_COLORS = ['#0e4429', '#006d32', '#26a641', '#39d353']
export const EMPTY_CELL_COLOR = '#161b22'

/** 新建爱好的候选色板（保留导出以兼容旧代码；完整 24 色见 utils/color.js） */
export const HOBBY_PALETTE = [
  '#39d353',
  '#58a6ff',
  '#f778ba',
  '#ffa657',
  '#d2a8ff',
  '#76e3ea',
  '#e3b341',
  '#ff7b72',
]

export const APP_NAME = '热力生活'
export const APP_VERSION = '0.2.0'

/** 备份格式版本：v2 增加 meta 与爱好自定义字段；导入仍接受 v1 */
export const BACKUP_VERSION = 2
export const MIN_IMPORT_VERSION = 1

export const NAME_MAX = 20
export const GROUP_MAX = 12
export const LABEL_MAX = 8

/** meta 键值表键名 */
export const META = {
  seeded: 'seeded',
  onboardingDone: 'onboarding.done',
  themeMode: 'theme.mode',
  themeAccent: 'theme.accent',
  heatPalette: 'heatmap.palette',
  motionReduce: 'motion.reduce',
  backupLastAt: 'backup.lastAt',
}

/** 主题模式 */
export const THEME_MODES = ['dark', 'light', 'system']
/** 热力图配色：经典绿 / 爱好色 */
export const HEAT_PALETTES = ['green', 'hobby']

/** 首帧脚本读取的 localStorage 镜像键 */
export const LS_THEME = 'ld.theme'
export const LS_ACCENT = 'ld.accent'
