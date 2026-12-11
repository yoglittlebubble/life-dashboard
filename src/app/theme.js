/**
 * 主题系统：模式（dark / light / system）+ 强调色。
 * - 模式镜像到 localStorage（ld.theme / ld.accent），供 index.html 首帧脚本读取，避免闪白
 * - 强调色写入 CSS 变量 --accent / --accent-rgb / --accent-ink / --accent-soft
 */
import { normalizeHex, toRgbTriplet, inkOn } from '@/utils/color'
import { DEFAULT_ACCENT, DEFAULT_MODE } from '@/constants/theme'
import { LS_THEME, LS_ACCENT } from '@/constants'

const mql =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null

/** 系统当前是否为暗色 */
export function systemIsDark() {
  return mql ? mql.matches : true
}

/** 解析出实际生效的主题（system → 跟随系统） */
export function resolveTheme(mode) {
  if (mode === 'light' || mode === 'dark') return mode
  return systemIsDark() ? 'dark' : 'light'
}

/** 把主题写到 <html data-theme> 与 localStorage 镜像 */
export function applyThemeMode(mode) {
  const resolved = resolveTheme(mode)
  const root = document.documentElement
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
  try {
    localStorage.setItem(LS_THEME, mode)
  } catch {
    // 隐私模式下 localStorage 可能不可用，忽略
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', resolved === 'light' ? '#f6f7f9' : '#0b0e14')
  return resolved
}

/** 写入强调色及其派生变量 */
export function applyAccent(hex) {
  const color = normalizeHex(hex) ?? DEFAULT_ACCENT
  const root = document.documentElement
  root.style.setProperty('--accent', color)
  root.style.setProperty('--accent-rgb', toRgbTriplet(color))
  root.style.setProperty('--accent-ink', inkOn(color))
  root.style.setProperty('--accent-soft', `rgba(${toRgbTriplet(color)}, 0.16)`)
  try {
    localStorage.setItem(LS_ACCENT, color)
  } catch {
    // 忽略
  }
  return color
}

/** 监听系统主题变化（仅在 system 模式下需要重新应用） */
export function watchSystemTheme(onChange) {
  if (!mql) return () => {}
  const handler = () => onChange?.(systemIsDark())
  if (mql.addEventListener) {
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }
  mql.addListener?.(handler)
  return () => mql.removeListener?.(handler)
}

/**
 * 带圆形揭示的主题切换。
 * 支持 document.startViewTransition 时从 origin（屏幕坐标）扩散；否则根节点淡入。
 */
export function transitionTheme(mutate, origin) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    mutate()
    return
  }
  const startVT = document.startViewTransition
  if (typeof startVT !== 'function') {
    document.body.classList.add('theme-fade')
    mutate()
    window.setTimeout(() => document.body.classList.remove('theme-fade'), 260)
    return
  }
  const vt = startVT.call(document, () => mutate())
  vt.ready
    .then(() => {
      const x = origin?.x ?? window.innerWidth / 2
      const y = origin?.y ?? window.innerHeight / 2
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        },
        {
          duration: 420,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {
      // 动画失败不影响主题已切换
    })
}

export { DEFAULT_ACCENT, DEFAULT_MODE }
