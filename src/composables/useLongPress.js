import { ref, onBeforeUnmount } from 'vue'

/**
 * 长按识别（带位移容差）。
 * - 手指移动超过 tolerance 视为滚动，立即取消，不触发任何写操作
 * - 触发后 suppressClick 为 true，随后的 click 不再执行轻点逻辑
 */
export function useLongPress(onLongPress, { delay = 450, tolerance = 8 } = {}) {
  const pressing = ref(false)
  let timer = null
  let startX = 0
  let startY = 0
  let triggered = false
  let activePointer = null

  function clear() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    pressing.value = false
    activePointer = null
  }

  function onPointerDown(event) {
    if (event.button != null && event.button !== 0) return
    triggered = false
    startX = event.clientX
    startY = event.clientY
    activePointer = event.pointerId ?? null
    pressing.value = true
    timer = window.setTimeout(() => {
      triggered = true
      pressing.value = false
      timer = null
      onLongPress?.(event)
    }, delay)
  }

  function onPointerMove(event) {
    if (!timer) return
    if (activePointer != null && event.pointerId != null && event.pointerId !== activePointer) return
    const dx = event.clientX - startX
    const dy = event.clientY - startY
    if (dx * dx + dy * dy > tolerance * tolerance) {
      triggered = true // 滚动打断：本次手势不触发轻点
      clear()
    }
  }

  function onPointerUp() {
    clear()
  }

  function onPointerCancel() {
    triggered = true
    clear()
  }

  /** 是否应当执行轻点逻辑（长按或滚动打断后为 false） */
  function shouldTap() {
    return !triggered
  }

  function reset() {
    triggered = false
  }

  onBeforeUnmount(clear)

  return {
    pressing,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    shouldTap,
    reset,
  }
}
