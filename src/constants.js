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

/** 强度 1~4 的绿色（GitHub 暗色风格） */
export const INTENSITY_COLORS = ['#0e4429', '#006d32', '#26a641', '#39d353']
export const EMPTY_CELL_COLOR = '#161b22'

/** 新建爱好的候选色板 */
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
export const BACKUP_VERSION = 1
