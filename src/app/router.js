import { createRouter, createWebHistory, createWebHashHistory } from 'vue-router'
import { todayKey, isValidRouteDate } from '@/utils/date'

/**
 * 路由模式开关：
 *  - Web / PWA 用 history 模式
 *  - Capacitor 若走自定义 scheme（无 history 回退）时，把这里改成 'hash'
 */
const ROUTER_MODE = 'history'

const routes = [
  { path: '/', redirect: '/today' },
  {
    path: '/today/:date?',
    name: 'today',
    component: () => import('@/views/TodayView.vue'),
    meta: { tab: 'today', order: 0, title: '今日打卡' },
  },
  {
    path: '/heatmap',
    name: 'heatmap',
    component: () => import('@/views/HeatmapView.vue'),
    meta: { tab: 'heatmap', order: 1, title: '热力图' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { tab: 'settings', order: 2, title: '设置' },
  },
  {
    path: '/settings/hobbies',
    name: 'hobbies',
    component: () => import('@/views/HobbyListView.vue'),
    meta: { tab: 'settings', order: 3, title: '爱好管理', sub: true },
  },
  {
    path: '/settings/hobbies/new',
    name: 'hobby-new',
    component: () => import('@/views/HobbyEditorView.vue'),
    meta: { tab: 'settings', order: 4, title: '新爱好', sub: true },
  },
  {
    path: '/settings/hobbies/:id',
    name: 'hobby-edit',
    component: () => import('@/views/HobbyEditorView.vue'),
    meta: { tab: 'settings', order: 4, title: '编辑爱好', sub: true },
  },
  {
    path: '/settings/appearance',
    name: 'appearance',
    component: () => import('@/views/AppearanceView.vue'),
    meta: { tab: 'settings', order: 3, title: '外观', sub: true },
  },
  {
    path: '/settings/data',
    name: 'data',
    component: () => import('@/views/DataView.vue'),
    meta: { tab: 'settings', order: 3, title: '数据备份', sub: true },
  },
  {
    path: '/onboarding',
    name: 'onboarding',
    component: () => import('@/views/OnboardingView.vue'),
    meta: { order: 9, title: '选择爱好', plain: true },
  },
  { path: '/:pathMatch(.*)*', redirect: '/today' },
]

export const router = createRouter({
  // 传 BASE_URL：部署到子路径（如 GitHub Pages 的 /<repo>/）时路由才能正确剥离前缀
  history:
    ROUTER_MODE === 'hash' ? createWebHashHistory() : createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, saved) {
    return saved ?? { top: 0 }
  },
})

/** /today/:date 非法（非真实日期或未来）时回落到今天 */
router.beforeEach((to) => {
  if (to.name !== 'today') return true
  const date = to.params.date
  if (typeof date !== 'string' || !date) return true
  if (isValidRouteDate(date)) return true
  return { name: 'today', params: { date: todayKey() }, replace: true }
})

/** 路由层级序号，用于页面转场方向 */
export function routeOrder(route) {
  return route?.meta?.order ?? 0
}

/** 记录上一次与当前路由的层级，供页面转场判断方向（history.state 里没有可靠信息） */
let lastOrder = 0
let currentOrder = 0

router.afterEach((to) => {
  lastOrder = currentOrder
  currentOrder = routeOrder(to)
})

/** 相对上一次导航的方向：1 = 前进（层级变深），-1 = 后退 */
export function transitionDirection() {
  return currentOrder >= lastOrder ? 1 : -1
}

export { ROUTER_MODE }
