<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { buildHeatmapGrid } from '@/utils/date'
import { cellVisual, heatRatio } from '@/utils/heatmap'
import { mix, isHex, RAMP_TARGETS } from '@/utils/color'

/**
 * 3D 柱状图：把同一份热力图数据画成等距视角的柱子。
 *  - 颜色语义与平面热力图完全一致（cellVisual：经典绿 / 爱好色 / 单爱好色阶）
 *  - 柱高 = 当日强度总和（heatRatio），所以「全部」视图下比四级色阶更细
 *  - canvas 手绘投影，不引入 3D 库：371 根柱子用 DOM + preserve-3d 会产生上千个合成层
 */
const props = defineProps({
  byDate: { type: Object, required: true }, // Map<date, entry[]>
  hobbyById: { type: Object, required: true },
  hobbyCount: { type: Number, default: 1 },
  filterId: { type: String, default: 'all' },
  palette: { type: String, default: 'green' },
  theme: { type: String, default: 'dark' },
  endKey: { type: String, required: true },
  selectedKey: { type: String, default: '' },
  reduced: { type: Boolean, default: false },
})
const emit = defineEmits(['pick'])

const WEEKS = 53
const DAYS = 7
const CELL = 1 // 格子边长（世界单位）
const FOOT = 0.78 // 柱子底面占格子的比例
const MAX_H = 7 // 最高柱子的世界高度
const MIN_RATIO = 0.1 // 最低柱高占比：强度再小也看得见
const PITCH = 0.5 // 俯视压缩（sin 30°）
// 正角度：最近的几周落在靠近观察者的右前方，不会被更早的柱子挡住
const DEFAULT_YAW = 0.6
const DRAG_THRESHOLD = 4
const LABEL_COLOR = { dark: '#6b7689', light: '#7a8699' }

const canvas = ref(null)
const yaw = ref(DEFAULT_YAW)
const dragging = ref(false)
const grow = ref(1)

const grid = computed(() => buildHeatmapGrid(props.endKey, WEEKS))

/** 单爱好视图下柱高按 4 档封顶，总图按前 4 个爱好封顶（与 heatRatio 一致） */
const effectiveCount = computed(() => (props.filterId === 'all' ? props.hobbyCount : 1))

const cells = computed(() => {
  const list = []
  grid.value.weeks.forEach((week, w) => {
    week.forEach((cell, d) => {
      if (!cell.inRange) return
      const x = (w - (WEEKS - 1) / 2) * CELL
      const z = (d - (DAYS - 1) / 2) * CELL
      const items = props.byDate.get(cell.key)
      if (!items?.length) {
        list.push({ key: cell.key, x, z, ratio: 0, color: '' })
        return
      }
      const v = cellVisual(items, {
        hobbyId: props.filterId,
        palette: props.palette,
        hobbyById: props.hobbyById,
        theme: props.theme,
      })
      const raw = v.kind === 'segments' ? (v.segments?.[0]?.color ?? '#8b949e') : v.color
      list.push({
        key: cell.key,
        x,
        z,
        ratio: Math.max(MIN_RATIO, heatRatio(items, effectiveCount.value)),
        color: isHex(raw) ? raw : '#8b949e',
      })
    })
  })
  return list
})

const activeDays = computed(() => cells.value.filter((c) => c.ratio > 0).length)
/** 当前数据里最高的柱子占比：投影时据此决定纵向留白 */
const peak = computed(() => cells.value.reduce((m, c) => Math.max(m, c.ratio), 0))
const ariaLabel = computed(() => `近一年 3D 柱状图，共 ${activeDays.value} 天有记录`)

// ───────────────────────── 投影与绘制 ─────────────────────────

/** 按当前视角实际占用的宽高求缩放，让图形尽量铺满画布（随旋转平滑变化） */
function projector(cssW, cssH) {
  const cos = Math.cos(yaw.value)
  const sin = Math.sin(yaw.value)
  const spanX = WEEKS * CELL * Math.abs(cos) + DAYS * CELL * Math.abs(sin)
  // 高度按实际会出现的最高柱子算：没有数据时不留这一截空白
  const tallest = Math.max(MIN_RATIO, peak.value) * MAX_H
  const spanY = (WEEKS * CELL * Math.abs(sin) + DAYS * CELL * Math.abs(cos)) * PITCH + tallest
  const scale = Math.min(cssW / (spanX + 1), cssH / (spanY + 1))
  const cx = cssW / 2
  const cy = cssH / 2 + (tallest * scale) / 2
  return {
    cos,
    sin,
    depth: (x, z) => x * sin + z * cos,
    pt: (x, y, z) => [cx + (x * cos - z * sin) * scale, cy + (x * sin + z * cos) * scale * PITCH - y * scale],
  }
}

function fillPoly(ctx, poly, color) {
  ctx.beginPath()
  ctx.moveTo(poly[0][0], poly[0][1])
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  // 同色描边盖住相邻面的抗锯齿缝隙
  ctx.strokeStyle = color
  ctx.lineWidth = 0.6
  ctx.stroke()
}

const hitAreas = []

function render() {
  const c = canvas.value
  if (!c) return
  const cssW = c.clientWidth
  const cssH = c.clientHeight
  if (!cssW || !cssH) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.round(cssW * dpr)
  const h = Math.round(cssH * dpr)
  if (c.width !== w || c.height !== h) {
    c.width = w
    c.height = h
  }
  const ctx = c.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cssW, cssH)

  const p = projector(cssW, cssH)
  const empty = RAMP_TARGETS[props.theme === 'light' ? 'light' : 'dark'].empty
  const half = (CELL * FOOT) / 2
  const tile = CELL / 2

  // 画家算法：按到观察者的距离从远到近画，地面砖与柱子一起参与排序
  const ordered = cells.value
    .map((cell) => ({ cell, depth: p.depth(cell.x, cell.z) }))
    .sort((a, b) => a.depth - b.depth)

  hitAreas.length = 0
  for (const { cell } of ordered) {
    fillPoly(
      ctx,
      [
        p.pt(cell.x - tile, 0, cell.z - tile),
        p.pt(cell.x + tile, 0, cell.z - tile),
        p.pt(cell.x + tile, 0, cell.z + tile),
        p.pt(cell.x - tile, 0, cell.z + tile),
      ],
      empty,
    )
    if (!cell.ratio) continue

    const height = cell.ratio * MAX_H * grow.value
    const x0 = cell.x - half
    const x1 = cell.x + half
    const z0 = cell.z - half
    const z1 = cell.z + half
    const polys = []

    // 只画朝向观察者的侧面；朝右的更亮，朝左的更暗
    const sides = [
      { nx: 1, nz: 0, a: [x1, z0], b: [x1, z1] },
      { nx: -1, nz: 0, a: [x0, z0], b: [x0, z1] },
      { nx: 0, nz: 1, a: [x0, z1], b: [x1, z1] },
      { nx: 0, nz: -1, a: [x0, z0], b: [x1, z0] },
    ]
    for (const s of sides) {
      if (s.nx * p.sin + s.nz * p.cos <= 0) continue
      const right = s.nx * p.cos - s.nz * p.sin
      const poly = [
        p.pt(s.a[0], 0, s.a[1]),
        p.pt(s.b[0], 0, s.b[1]),
        p.pt(s.b[0], height, s.b[1]),
        p.pt(s.a[0], height, s.a[1]),
      ]
      fillPoly(ctx, poly, mix(cell.color, '#000000', 0.5 - 0.2 * right))
      polys.push(poly)
    }

    const top = [p.pt(x0, height, z0), p.pt(x1, height, z0), p.pt(x1, height, z1), p.pt(x0, height, z1)]
    fillPoly(ctx, top, cell.color)
    polys.push(top)

    if (cell.key === props.selectedKey) {
      ctx.beginPath()
      ctx.moveTo(top[0][0], top[0][1])
      for (let i = 1; i < top.length; i++) ctx.lineTo(top[i][0], top[i][1])
      ctx.closePath()
      ctx.strokeStyle = props.theme === 'light' ? '#10151f' : '#e8edf5'
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
    hitAreas.push({ key: cell.key, polys })
  }

  // 月份标签：沿离观察者最近的那条 z 边
  if (Math.abs(p.cos) > 0.15) {
    const edge = (Math.sign(p.cos) * (DAYS * CELL)) / 2 + Math.sign(p.cos) * 1.1
    ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif'
    ctx.fillStyle = LABEL_COLOR[props.theme === 'light' ? 'light' : 'dark']
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const pad = 16
    for (const m of grid.value.monthLabels) {
      const [sx, sy] = p.pt((m.col - (WEEKS - 1) / 2) * CELL, 0, edge)
      // 旋转后两端标签可能落到画布外：夹回可见范围
      ctx.fillText(m.label, Math.min(cssW - pad, Math.max(pad, sx)), sy)
    }
  }
}

function pointInPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** 从最前面往后找：后画的柱子可能盖住先画的 */
function hitAt(clientX, clientY) {
  const c = canvas.value
  if (!c) return null
  const rect = c.getBoundingClientRect()
  const x = clientX - rect.left
  const y = clientY - rect.top
  for (let i = hitAreas.length - 1; i >= 0; i--) {
    for (const poly of hitAreas[i].polys) {
      if (pointInPoly(x, y, poly)) return hitAreas[i].key
    }
  }
  return null
}

// ───────────────────────── 入场动画 ─────────────────────────

let raf = 0

function animate() {
  cancelAnimationFrame(raf)
  if (props.reduced) {
    grow.value = 1
    render()
    return
  }
  const start = performance.now()
  const duration = 620
  grow.value = 0
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration)
    grow.value = 1 - Math.pow(1 - t, 3)
    render()
    if (t < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}

// ───────────────────────── 指针交互：左右拖动旋转，轻点选中 ─────────────────────────

let pid = null
let startX = 0
let startYaw = 0
let moved = false

function onDown(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  pid = event.pointerId
  startX = event.clientX
  startYaw = yaw.value
  moved = false
}

function onMove(event) {
  if (pid === null) {
    if (event.pointerType === 'mouse' && canvas.value) {
      canvas.value.style.cursor = hitAt(event.clientX, event.clientY) ? 'pointer' : 'grab'
    }
    return
  }
  if (event.pointerId !== pid) return
  const dx = event.clientX - startX
  if (!moved) {
    if (Math.abs(dx) < DRAG_THRESHOLD) return
    moved = true
    dragging.value = true
    canvas.value?.setPointerCapture?.(pid)
  }
  yaw.value = startYaw + dx * 0.012
  render()
}

function onUp(event) {
  if (pid === null || event.pointerId !== pid) return
  const wasDrag = moved
  pid = null
  moved = false
  dragging.value = false
  const c = canvas.value
  if (c?.hasPointerCapture?.(event.pointerId)) c.releasePointerCapture(event.pointerId)
  if (!wasDrag && event.type === 'pointerup') {
    const key = hitAt(event.clientX, event.clientY)
    if (key) emit('pick', key)
  }
}

let observer = null

onMounted(() => {
  observer = new ResizeObserver(() => render())
  observer.observe(canvas.value)
  animate()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
})

watch(
  () => [props.byDate, props.filterId, props.palette, props.theme, props.selectedKey, props.endKey, props.hobbyCount],
  () => render(),
)
</script>

<template>
  <div class="heat3d">
    <canvas
      ref="canvas"
      class="stage"
      :class="{ dragging }"
      role="img"
      :aria-label="ariaLabel"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    />
    <p class="dim hint">柱高 = 当日强度总和 · 左右拖动旋转 · 点柱子查看当天</p>
  </div>
</template>

<style scoped>
.heat3d {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.stage {
  display: block;
  width: 100%;
  height: clamp(190px, 46vw, 320px);
  /* 竖向滑动仍交给页面滚动，横向拖动留给旋转 */
  touch-action: pan-y;
  cursor: grab;
  /* 在画布上按住拖动不能带出页面文本选区（表现为整页蓝色高亮） */
  user-select: none;
  -webkit-user-select: none;
}

.stage.dragging {
  cursor: grabbing;
}

.hint {
  font-size: 11px;
  text-align: center;
}
</style>
