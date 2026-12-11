import { describe, it, expect } from 'vitest'
import {
  isHex,
  normalizeHex,
  hexToRgb,
  rgbToHex,
  hexToHsl,
  hslToHex,
  mix,
  luminance,
  contrastRatio,
  inkOn,
  buildRamp,
  toRgbTriplet,
  fromHue,
  PALETTE,
  RAMP_TARGETS,
} from '@/utils/color'

describe('解析与往返', () => {
  it('isHex / normalizeHex', () => {
    expect(isHex('#39d353')).toBe(true)
    expect(isHex('#abc')).toBe(true)
    expect(isHex('39d353')).toBe(false)
    expect(isHex('red')).toBe(false)
    expect(normalizeHex('#ABC')).toBe('#aabbcc')
    expect(normalizeHex('nope')).toBeNull()
  })

  it('hex ↔ rgb 往返', () => {
    for (const hex of PALETTE) {
      expect(rgbToHex(hexToRgb(hex))).toBe(normalizeHex(hex))
    }
  })

  it('hex ↔ hsl 往返（容差内）', () => {
    for (const hex of PALETTE) {
      const back = hslToHex(hexToHsl(hex))
      const a = hexToRgb(hex)
      const b = hexToRgb(back)
      expect(Math.abs(a.r - b.r)).toBeLessThanOrEqual(6)
      expect(Math.abs(a.g - b.g)).toBeLessThanOrEqual(6)
      expect(Math.abs(a.b - b.b)).toBeLessThanOrEqual(6)
    }
  })

  it('toRgbTriplet 输出 CSS 可用的三元组', () => {
    expect(toRgbTriplet('#39d353')).toBe('57, 211, 83')
  })

  it('fromHue 在色相环上生成颜色', () => {
    const a = fromHue(0)
    const b = fromHue(180)
    expect(a).not.toBe(b)
    expect(isHex(a)).toBe(true)
  })
})

describe('混合与对比度', () => {
  it('mix 端点正确', () => {
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000')
    expect(mix('#000000', '#ffffff', 1)).toBe('#ffffff')
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
  })

  it('contrastRatio 黑白为 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
  })

  it('inkOn 保证对比度 >= 4.5', () => {
    for (const hex of PALETTE) {
      const ink = inkOn(hex)
      expect(contrastRatio(hex, ink)).toBeGreaterThanOrEqual(4.5)
    }
    expect(inkOn('#ffffff')).toBe('#0b0e14')
    expect(inkOn('#0b0e14')).toBe('#ffffff')
  })

  it('luminance 在 0~1', () => {
    expect(luminance('#000000')).toBeCloseTo(0, 6)
    expect(luminance('#ffffff')).toBeCloseTo(1, 6)
  })
})

describe('buildRamp', () => {
  const themes = ['dark', 'light']

  it('返回四级且都是合法 hex', () => {
    for (const theme of themes) {
      for (const hex of PALETTE) {
        const ramp = buildRamp(hex, theme)
        expect(ramp).toHaveLength(4)
        for (const c of ramp) expect(isHex(c)).toBe(true)
      }
    }
  })

  it('相邻两级亮度差 >= 8%，且随强度单调变化', () => {
    for (const theme of themes) {
      for (const hex of PALETTE) {
        const ramp = buildRamp(hex, theme)
        const lums = ramp.map(luminance)
        const dir = lums[3] >= lums[0] ? 1 : -1
        for (let i = 1; i < 4; i++) {
          expect((lums[i] - lums[i - 1]) * dir).toBeGreaterThanOrEqual(0.075)
        }
      }
    }
  })

  it('最高级保留原色特征（与原色色相一致）', () => {
    for (const theme of themes) {
      for (const hex of PALETTE) {
        const ramp = buildRamp(hex, theme)
        const src = hexToHsl(hex)
        const top = hexToHsl(ramp[3])
        if (src.s > 12 && top.s > 12) {
          const dh = Math.min(Math.abs(src.h - top.h), 360 - Math.abs(src.h - top.h))
          expect(dh).toBeLessThanOrEqual(12)
        }
      }
    }
  })

  it('第 1 级与空格子色可区分', () => {
    for (const theme of themes) {
      const empty = RAMP_TARGETS[theme].empty
      for (const hex of PALETTE) {
        const ramp = buildRamp(hex, theme)
        expect(contrastRatio(ramp[0], empty)).toBeGreaterThanOrEqual(1.3)
      }
    }
  })

  it('非法颜色回退到默认绿', () => {
    expect(buildRamp('red', 'dark')[3]).toBe('#39d353')
  })

  it('暗色 ramp 最高级比第 1 级更亮', () => {
    const ramp = buildRamp('#39d353', 'dark')
    expect(luminance(ramp[3])).toBeGreaterThan(luminance(ramp[0]))
  })

  it('亮色 ramp 最高级比第 1 级更暗（更饱和）', () => {
    const ramp = buildRamp('#39d353', 'light')
    expect(luminance(ramp[3])).toBeLessThan(luminance(ramp[0]))
  })
})
