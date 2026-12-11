import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as repo from '@/db/repo'
import { META } from '@/constants'
import { DEFAULT_MODE, DEFAULT_ACCENT } from '@/constants/theme'
import { applyThemeMode, applyAccent, watchSystemTheme, transitionTheme } from '@/app/theme'
import { normalizeHex } from '@/utils/color'

/**
 * 界面状态：主题、强调色、热力图配色、减弱动效、Toast 队列。
 * 写入 meta 表，并镜像到 localStorage 供首帧脚本读取。
 */
export const useUiStore = defineStore('ui', () => {
  const themeMode = ref(DEFAULT_MODE)
  const accent = ref(DEFAULT_ACCENT)
  const heatPalette = ref('green')
  const reduceMotion = ref(false)
  const toasts = ref([])
  const ready = ref(false)
  let unwatchSystem = null
  let toastSeq = 0

  const resolvedTheme = computed(() => {
    if (themeMode.value === 'light') return 'light'
    if (themeMode.value === 'dark') return 'dark'
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  })

  async function init() {
    const meta = await repo.getAllMeta()
    themeMode.value = meta[META.themeMode] ?? DEFAULT_MODE
    accent.value = normalizeHex(meta[META.themeAccent]) ?? DEFAULT_ACCENT
    heatPalette.value = meta[META.heatPalette] === 'hobby' ? 'hobby' : 'green'
    reduceMotion.value = meta[META.motionReduce] === true

    applyThemeMode(themeMode.value)
    applyAccent(accent.value)

    unwatchSystem?.()
    unwatchSystem = watchSystemTheme(() => {
      if (themeMode.value === 'system') applyThemeMode('system')
    })
    ready.value = true
  }

  async function setThemeMode(mode, origin) {
    if (!['dark', 'light', 'system'].includes(mode)) return
    themeMode.value = mode
    await repo.setMeta(META.themeMode, mode)
    transitionTheme(() => applyThemeMode(mode), origin)
  }

  async function setAccent(hex) {
    const color = normalizeHex(hex)
    if (!color) return
    accent.value = color
    applyAccent(color)
    await repo.setMeta(META.themeAccent, color)
  }

  async function setHeatPalette(value) {
    heatPalette.value = value === 'hobby' ? 'hobby' : 'green'
    await repo.setMeta(META.heatPalette, heatPalette.value)
  }

  async function setReduceMotion(value) {
    reduceMotion.value = !!value
    await repo.setMeta(META.motionReduce, reduceMotion.value)
  }

  /** 弹出提示。action 可带 { label, run }，用于「有新版本」这类可点击提示 */
  function toast({ text, tone = 'info', action = null, duration = 2600 } = {}) {
    const id = ++toastSeq
    toasts.value.push({ id, text, tone, action })
    if (duration > 0) {
      window.setTimeout(() => dismiss(id), duration)
    }
    return id
  }

  function dismiss(id) {
    const i = toasts.value.findIndex((t) => t.id === id)
    if (i >= 0) toasts.value.splice(i, 1)
  }

  return {
    themeMode,
    accent,
    heatPalette,
    reduceMotion,
    resolvedTheme,
    toasts,
    ready,
    init,
    setThemeMode,
    setAccent,
    setHeatPalette,
    setReduceMotion,
    toast,
    dismiss,
  }
})
