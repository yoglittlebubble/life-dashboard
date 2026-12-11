<script setup>
import { computed, shallowRef, watch } from 'vue'
import { motion } from 'motion-v'
import { parseIcon } from '@/db/model'
import { inkOn, toRgbTriplet } from '@/utils/color'

/**
 * 精选图标表按需异步加载：
 *  - 纯 emoji 用户（默认预设全是 emoji）完全不会下载图标 chunk
 *  - 只有真的用到 lucide 图标时才加载，加载完成前显示占位而不是闪烁的 emoji
 */
let iconPromise = null
const iconMap = shallowRef(null)

function loadIcons() {
  if (!iconPromise) {
    iconPromise = import('@/constants/icons').then((m) => {
      iconMap.value = m.ICONS
      return m.ICONS
    })
  }
  return iconPromise
}

const props = defineProps({
  icon: { type: String, default: '' },
  color: { type: String, default: '#39d353' },
  size: { type: Number, default: 44 },
  /** 满档时的弹跳（由父组件传入一个递增计数触发） */
  pulse: { type: Number, default: 0 },
  /** 是否用爱好色作底色（false 时用半透明底） */
  solid: { type: Boolean, default: true },
})

const parsed = computed(() => parseIcon(props.icon))
const isLucide = computed(() => parsed.value.kind === 'lucide')

watch(
  isLucide,
  (value) => {
    if (value) loadIcons()
  },
  { immediate: true },
)

/** 已加载且名字存在才返回组件；未知图标名回退到 emoji */
const LucideComp = computed(() => {
  if (!isLucide.value) return null
  const map = iconMap.value
  if (!map) return null
  const name = parsed.value.value
  return Object.prototype.hasOwnProperty.call(map, name) ? map[name] : null
})

/** lucide 图标表加载中：显示占位，避免先 emoji 后图标的闪烁 */
const pending = computed(() => isLucide.value && !iconMap.value)
const emoji = computed(() => (parsed.value.kind === 'emoji' ? parsed.value.value : '✨'))
const ink = computed(() => inkOn(props.color))
const bgStyle = computed(() =>
  props.solid
    ? { background: props.color, color: ink.value }
    : { background: `rgba(${toRgbTriplet(props.color)}, 0.16)`, color: props.color },
)
const iconSize = computed(() => Math.round(props.size * 0.52))
</script>

<template>
  <motion.span
    :key="pulse"
    class="icon-tile"
    :style="{ width: size + 'px', height: size + 'px', ...bgStyle }"
    :initial="pulse ? { scale: 0.82 } : false"
    :animate="{ scale: 1 }"
    :transition="{ type: 'spring', stiffness: 380, damping: 18 }"
  >
    <component :is="LucideComp" v-if="LucideComp" :size="iconSize" :stroke-width="2" />
    <span v-else-if="!pending" class="emoji" :style="{ fontSize: iconSize + 'px' }">{{ emoji }}</span>
  </motion.span>
</template>

<style scoped>
.icon-tile {
  display: inline-grid;
  place-items: center;
  border-radius: 32%;
  flex-shrink: 0;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.18) inset, 0 2px 8px rgba(0, 0, 0, 0.18);
  line-height: 1;
}

.emoji {
  line-height: 1;
}
</style>
