import { ref, watch, onBeforeUnmount } from 'vue'

/**
 * 数字滚动：目标值变化时用 requestAnimationFrame 缓动到新值。
 * 减弱动效时直接跳到目标值。
 * @param {import('vue').Ref<number>} source 目标值
 * @param {{ duration?: number, reduced?: boolean }} options
 */
export function useCountUp(source, { duration = 520, reduced = false } = {}) {
  const display = ref(Number(source.value) || 0)
  let raf = null

  function stop() {
    if (raf) {
      cancelAnimationFrame(raf)
      raf = null
    }
  }

  function run(from, to) {
    stop()
    if (reduced || from === to) {
      display.value = to
      return
    }
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      display.value = Math.round(from + (to - from) * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
      else raf = null
    }
    raf = requestAnimationFrame(tick)
  }

  watch(source, (next) => {
    const to = Number(next) || 0
    run(display.value, to)
  })

  onBeforeUnmount(stop)

  return display
}
