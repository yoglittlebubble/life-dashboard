/**
 * 动效预设：弹簧参数与共用 variants。
 * 只动 transform / opacity / color，遵守 MotionConfig 的 reduced-motion。
 */

export const SPRING = {
  snappy: { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 },
  soft: { type: 'spring', stiffness: 260, damping: 26 },
  bouncy: { type: 'spring', stiffness: 380, damping: 18, mass: 0.7 },
}

export const EASE = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
}

/** 淡入上移：列表 / 卡片进场 */
export const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: SPRING.soft },
  exit: { opacity: 0, y: -8, transition: { duration: 0.16, ease: EASE.out } },
}

/** 淡入缩放：确认框 / 弹层 */
export const popIn = {
  initial: { opacity: 0, scale: 0.94, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: SPRING.snappy },
  exit: { opacity: 0, scale: 0.96, y: 6, transition: { duration: 0.14, ease: EASE.out } },
}

/** 底部抽屉：可下拉关闭 */
export const sheetIn = {
  initial: { y: '100%' },
  animate: { y: 0, transition: SPRING.soft },
  exit: { y: '100%', transition: { duration: 0.22, ease: EASE.inOut } },
}

export const maskFade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
}

/** 交错延迟：第 i 个元素延迟 i * step 秒 */
export const staggerDelay = (i, step = 0.03, max = 0.3) => Math.min(max, i * step)

/** 页面转场：按路由层级决定方向（1 = 前进右滑入，-1 = 后退左滑入） */
export function pageVariants(direction = 1, reduced = false) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.12 } },
      exit: { opacity: 0, transition: { duration: 0.12 } },
    }
  }
  return {
    initial: { opacity: 0, x: direction > 0 ? 24 : -24 },
    animate: { opacity: 1, x: 0, transition: SPRING.soft },
    exit: { opacity: 0, x: direction > 0 ? -16 : 16, transition: { duration: 0.16, ease: EASE.out } },
  }
}

/** 子页面（设置二级）自下而上 */
export function subPageVariants(reduced = false) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.12 } },
      exit: { opacity: 0, transition: { duration: 0.12 } },
    }
  }
  return {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0, transition: SPRING.soft },
    exit: { opacity: 0, y: 12, transition: { duration: 0.16, ease: EASE.out } },
  }
}
