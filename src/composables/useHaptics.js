import { haptic, HAPTIC } from '@/utils/haptics'

/** 触觉反馈的统一入口（组件里用） */
export function useHaptics() {
  return {
    tap: () => haptic(HAPTIC.tap),
    step: () => haptic(HAPTIC.step),
    max: () => haptic(HAPTIC.max),
    warn: () => haptic(HAPTIC.warn),
  }
}
