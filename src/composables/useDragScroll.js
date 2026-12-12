import { ref, onBeforeUnmount } from 'vue'

/**
 * 鼠标拖拽横向滚动。
 *
 * 隐藏滚动条的横向容器（.scroll-x）在触摸设备上能原生滑动，但桌面端既没有
 * 滚动条可抓，也没有滑动手势——按住拖动完全没有反应。这里只接管鼠标指针
 * （触摸 / 触控笔仍走浏览器原生滚动），把按住后的水平位移映射成 scrollLeft。
 *
 * 两个关键点：
 *  - 越过位移阈值才进入拖拽并捕获指针。过早 setPointerCapture 会把随后的
 *    click 目标改写成容器，按钮的点击就失效了。
 *  - 拖拽结束后吃掉紧随其后的那一次 click，避免松手时误触发筛选。
 *
 * @param {{ threshold?: number }} options threshold：判定为拖拽的最小位移（px）
 */
export function useDragScroll({ threshold = 4 } = {}) {
  const el = ref(null)
  const dragging = ref(false)
  let pointerId = null
  let startX = 0
  let startScroll = 0
  let moved = false
  let swallowClick = false

  function onPointerDown(event) {
    // 只接管鼠标左键；触摸 / 触控笔交给浏览器原生滚动
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    pointerId = event.pointerId
    startX = event.clientX
    startScroll = el.value?.scrollLeft ?? 0
    moved = false
    swallowClick = false
  }

  function onPointerMove(event) {
    if (pointerId === null || event.pointerId !== pointerId) return
    const dx = event.clientX - startX
    if (!moved) {
      if (Math.abs(dx) < threshold) return
      moved = true
      dragging.value = true
      el.value?.setPointerCapture?.(event.pointerId)
    }
    if (el.value) el.value.scrollLeft = startScroll - dx
  }

  function onPointerUp(event) {
    if (pointerId === null || event.pointerId !== pointerId) return
    if (moved) {
      swallowClick = true
      if (el.value?.hasPointerCapture?.(event.pointerId)) {
        el.value.releasePointerCapture(event.pointerId)
      }
    }
    pointerId = null
    moved = false
    dragging.value = false
  }

  /** 捕获阶段先于按钮自身的 click：拖拽后的那一次点击直接吞掉 */
  function onClickCapture(event) {
    if (!swallowClick) return
    swallowClick = false
    event.preventDefault()
    event.stopPropagation()
  }

  onBeforeUnmount(() => {
    pointerId = null
    moved = false
    dragging.value = false
  })

  return { el, dragging, onPointerDown, onPointerMove, onPointerUp, onClickCapture }
}
