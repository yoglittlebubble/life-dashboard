/**
 * 颜色工具：解析、混合、ramp 生成、对比度。
 * 全部返回 '#rrggbb' 或 'r, g, b' 三元组字符串，CSS 里用 rgba(var(--x), a) 取透明度，
 * 不依赖 color-mix()（旧 WebView 不支持）。
 */

const clamp = (n, lo = 0, hi = 255) => Math.min(hi, Math.max(lo, n))

export function isHex(value) {
  return typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())
}

export function normalizeHex(value) {
  if (!isHex(value)) return null
  let hex = value.trim().slice(1)
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('')
  return '#' + hex.toLowerCase()
}

export function hexToRgb(hex) {
  const n = parseInt(normalizeHex(hex).slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

export function rgbToHex({ r, g, b }) {
  const h = (v) => clamp(Math.round(v)).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

/** 'r, g, b' 形式，供 CSS 变量 --accent-rgb 使用 */
export function toRgbTriplet(hex) {
  const { r, g, b } = hexToRgb(hex)
  return `${r}, ${g}, ${b}`
}

export function rgbToHsl({ r, g, b }) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h *= 60
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

export function hslToRgb({ h, s, l }) {
  const sn = clamp(s, 0, 100) / 100
  const ln = clamp(l, 0, 100) / 100
  const k = (n) => (n + h / 30) % 12
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 }
}

export function hexToHsl(hex) {
  return rgbToHsl(hexToRgb(hex))
}

export function hslToHex(hsl) {
  return rgbToHex(hslToRgb(hsl))
}

/** 线性混合：ratio=0 得到 a，ratio=1 得到 b */
export function mix(a, b, ratio) {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * ratio,
    g: ca.g + (cb.g - ca.g) * ratio,
    b: ca.b + (cb.b - ca.b) * ratio,
  })
}

function channelLuminance(v) {
  const c = v / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** WCAG 相对亮度 0~1 */
export function luminance(hex) {
  const { r, g, b } = hexToRgb(hex)
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)
}

/** WCAG 对比度，1~21 */
export function contrastRatio(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

export const INK_DARK = '#0b0e14'
export const INK_LIGHT = '#ffffff'

/** 压在给定背景色上的文字色，保证对比度 >= 4.5 */
export function inkOn(bg) {
  const onDark = contrastRatio(bg, INK_DARK)
  const onLight = contrastRatio(bg, INK_LIGHT)
  return onDark >= onLight ? INK_DARK : INK_LIGHT
}

/**
 * 暗色 / 亮色两套 ramp 的混合目标与空格子色。
 * dir：强度越高越亮（暗色，+1）还是越深（亮色，-1）。
 */
export const RAMP_TARGETS = {
  dark: { base: '#0b0e14', empty: '#161c28', ratios: [0.62, 0.42, 0.2, 0], dir: 1 },
  light: { base: '#ffffff', empty: '#e6e9ef', ratios: [0.72, 0.5, 0.25, 0], dir: -1 },
}

/** 相邻两级最小相对亮度差（留 1% 余量抵消 hex 取整误差） */
const MIN_STEP_GAP = 0.09
/** 第 1 级与空格子色的最小对比度 */
const MIN_EMPTY_CONTRAST = 1.35

/**
 * 生成某爱好色的四级强度 ramp（下标 0..3 对应强度 1..4）。
 * 暗色：低档向背景混合，越高越接近原色（越亮越强）；
 * 亮色：低档向白色混合，越高越接近原色（越深越强）。
 *
 * 之后用亮度阶梯强制：相邻两级亮度差 >= MIN_STEP_GAP、且第 1 级与空格子色可区分。
 * 低饱和 / 极浅的颜色在亮色主题下会被「亮度钳制」到可区分的范围内。
 */
export function buildRamp(hex, theme = 'dark') {
  const cfg = RAMP_TARGETS[theme === 'light' ? 'light' : 'dark']
  const src = normalizeHex(hex) ?? '#39d353'
  const steps = cfg.ratios.map((ratio) => mix(cfg.base, src, 1 - ratio))

  // 亮色下向白混合会掉饱和度，补一点饱和度
  if (cfg.dir < 0) {
    const srcHsl = hexToHsl(src)
    for (let i = 0; i < steps.length - 1; i++) {
      const hsl = hexToHsl(steps[i])
      steps[i] = hslToHex({ h: hsl.h, s: Math.min(100, Math.max(hsl.s, srcHsl.s * 0.85)), l: hsl.l })
    }
  }

  return enforceSeparation(steps, cfg.empty, cfg.dir)
}

/**
 * 用亮度阶梯保证可区分性。
 * 阶梯按主题方向构造（暗色递增 / 亮色递减），对每个色阶只改 HSL 的亮度、
 * 保留色相与饱和度，因此不会把爱好色拧成别的颜色。
 */
function enforceSeparation(steps, emptyColor, dir) {
  const n = steps.length
  const lums = steps.map(luminance)
  const emptyLum = luminance(emptyColor)
  const gap = MIN_STEP_GAP
  const target = new Array(n)

  if (dir > 0) {
    // 第 1 级必须比空格子色明显更亮
    const floor = Math.min(1 - (n - 1) * gap, MIN_EMPTY_CONTRAST * (emptyLum + 0.05) - 0.05)
    target[n - 1] = Math.min(1, Math.max(lums[n - 1], floor + (n - 1) * gap))
    for (let i = n - 2; i >= 0; i--) {
      target[i] = Math.max(floor + i * gap, Math.min(lums[i], target[i + 1] - gap))
    }
  } else {
    // 第 1 级必须比空格子色明显更深
    const ceil = Math.max((n - 1) * gap, (emptyLum + 0.05) / MIN_EMPTY_CONTRAST - 0.05)
    target[0] = Math.max(0, Math.min(lums[0], ceil))
    for (let i = 1; i < n; i++) {
      target[i] = Math.max((n - 1 - i) * gap, Math.min(lums[i], target[i - 1] - gap))
    }
  }

  return steps.map((step, i) =>
    Math.abs(luminance(step) - target[i]) < 0.004 ? step : withLuminance(step, target[i]),
  )
}

/** 固定色相与饱和度，二分查找 HSL 亮度以命中目标相对亮度（亮度对 L 单调递增） */
function withLuminance(hex, targetLum) {
  const hsl = hexToHsl(hex)
  let lo = 0
  let hi = 100
  let best = hex
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2
    const candidate = hslToHex({ h: hsl.h, s: hsl.s, l: mid })
    const lum = luminance(candidate)
    best = candidate
    if (Math.abs(lum - targetLum) < 0.002) break
    if (lum < targetLum) lo = mid
    else hi = mid
  }
  return best
}

/** 精选色板：新建爱好与强调色共用（24 色） */
export const PALETTE = [
  '#39d353', '#2ea043', '#7ee787', '#a2d2ff', '#58a6ff', '#388bfd',
  '#76e3ea', '#56d4dd', '#d2a8ff', '#bc8cff', '#f778ba', '#ff9bce',
  '#ff7b72', '#f85149', '#ffa657', '#f0883e', '#e3b341', '#d29922',
  '#b8e986', '#8ddb8c', '#ffd5c2', '#ffc48a', '#c9d1d9', '#8b949e',
]

/** 色相滑杆：固定饱和度/亮度生成颜色 */
export function fromHue(hue, saturation = 72, lightness = 60) {
  return hslToHex({ h: ((hue % 360) + 360) % 360, s: saturation, l: lightness })
}
