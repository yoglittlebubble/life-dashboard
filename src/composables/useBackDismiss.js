import { onBeforeUnmount, watch } from 'vue'

/**
 * 面板的返回键处理：打开时压入一条 history 记录，
 * 系统返回键（popstate）先关面板而不是退出页面。
 *
 * Capacitor: 打包后可在 App 插件的 backButton 事件里复用同一套逻辑。
 *
 * @param {import('vue').Ref<boolean>} open 面板是否打开
 * @param {() => void} close 关闭回调
 */
export function useBackDismiss(open, close) {
  let pushed = false

  function onPopState() {
    if (!pushed) return
    pushed = false
    close?.()
  }

  function push() {
    if (pushed) return
    window.history.pushState({ sheet: true }, '')
    pushed = true
  }

  /**
   * 面板被代码关闭（非返回键）：清掉自己压入的标记记录。
   *
   * 这里不能用 history.back()——它是异步的，popstate 会在面板里刚发起的
   * router.push() 之后才到，把新路由弹回去，两个导航相互抵消。
   * 改为同步地原地改写栈顶记录，让它指向当前 URL 且不再带 sheet 标记。
   */
  function release() {
    if (!pushed) return
    pushed = false
    const state = window.history.state
    if (state && state.sheet === true) {
      const rest = { ...state }
      delete rest.sheet
      window.history.replaceState(rest, '', window.location.href)
    }
  }

  function onKeydown(event) {
    if (event.key === 'Escape' && open.value) {
      close?.()
    }
  }

  window.addEventListener('popstate', onPopState)
  window.addEventListener('keydown', onKeydown)

  watch(open, (value) => {
    if (value) push()
    else release()
  }, { immediate: true })

  onBeforeUnmount(() => {
    window.removeEventListener('popstate', onPopState)
    window.removeEventListener('keydown', onKeydown)
    release()
  })

  return { close: release }
}
