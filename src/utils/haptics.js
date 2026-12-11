/**
 * 触觉反馈。全程守卫：iOS Safari 不支持 navigator.vibrate，
 * Capacitor 打包后可在此接入 Haptics 插件。
 */
const supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

export function haptic(pattern = 8) {
  if (!supported) return
  try {
    navigator.vibrate(pattern)
  } catch {
    // 忽略：部分 WebView 抛异常
  }
}

export const HAPTIC = {
  tap: 8,
  step: 10,
  max: [12, 40, 24],
  warn: [18, 60, 18],
  // Capacitor: import { Haptics } from '@capacitor/haptics' 后在此切换实现
}
