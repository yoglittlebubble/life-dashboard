<script setup>
import { computed, ref } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { useLongPress } from '@/composables/useLongPress'
import { useHaptics } from '@/composables/useHaptics'
import { MAX_INTENSITY, INTENSITY_LABELS } from '@/constants'
import { buildRamp, inkOn } from '@/utils/color'
import { staggerDelay } from '@/app/motion'
import IconTile from '@/components/ui/IconTile.vue'
import Camera from 'lucide-vue-next/dist/esm/icons/camera.js'

const props = defineProps({
  hobby: { type: Object, required: true },
  index: { type: Number, default: 0 },
})
const emit = defineEmits(['detail'])

const store = useLifeStore()
const ui = useUiStore()
const haptics = useHaptics()

const entry = computed(() => store.dayEntries.get(props.hobby.id))
const intensity = computed(() => entry.value?.intensity ?? 0)
const levelLabel = computed(() =>
  intensity.value ? props.hobby.labels?.[intensity.value] ?? INTENSITY_LABELS[intensity.value] : '',
)

const ramp = computed(() => buildRamp(props.hobby.color, ui.resolvedTheme))
const surfaceColor = computed(() => (intensity.value ? ramp.value[intensity.value - 1] : null))
const surface = computed(() =>
  surfaceColor.value
    ? { background: surfaceColor.value, borderColor: 'transparent', '--ink': inkOn(surfaceColor.value) }
    : { '--ink': 'var(--text-2)' },
)

const goal = computed(() => store.goalOf(props.hobby))

/** 打卡反馈：图标弹跳 / 涟漪 / 满档粒子 */
const pulse = ref(0)
const ripples = ref([])
const bursts = ref([])
let seq = 0

function rippleAt(event) {
  const el = event.currentTarget
  if (!el?.getBoundingClientRect || event.clientX == null) return
  const rect = el.getBoundingClientRect()
  const id = ++seq
  ripples.value.push({ id, x: event.clientX - rect.left, y: event.clientY - rect.top })
  window.setTimeout(() => {
    ripples.value = ripples.value.filter((r) => r.id !== id)
  }, 520)
}

function burst() {
  const id = ++seq
  const particles = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.5
    const dist = 26 + Math.random() * 26
    return {
      id: `${id}-${i}`,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      size: 4 + Math.random() * 4,
    }
  })
  bursts.value.push({ id, particles })
  window.setTimeout(() => {
    bursts.value = bursts.value.filter((b) => b.id !== id)
  }, 560)
}

const longPress = useLongPress(() => {
  haptics.warn()
  emit('detail', props.hobby)
})

async function onTap(event) {
  if (!longPress.shouldTap()) {
    longPress.reset()
    return
  }
  longPress.reset()

  // 轻点前的档位：用于区分「刚升到满档」和「已经是满档」
  const before = intensity.value
  if (event?.clientX != null) rippleAt(event)

  const result = await store.stepUp(props.hobby.id)
  pulse.value++

  if (before >= MAX_INTENSITY) {
    // 已经满档：不再静默清零，改为打开详情面板
    haptics.tap()
    emit('detail', props.hobby)
    return
  }

  if (result.maxed) {
    // 刚升到满档：爆开一次
    burst()
    haptics.max()
  } else {
    haptics.step()
  }
}
</script>

<template>
  <motion.button
    class="card hobby"
    :style="surface"
    :initial="{ opacity: 0, y: 14 }"
    :animate="{ opacity: 1, y: 0 }"
    :exit="{ opacity: 0, scale: 0.92 }"
    :transition="{ type: 'spring', stiffness: 260, damping: 26, delay: staggerDelay(index) }"
    :while-press="{ scale: 0.97 }"
    :aria-label="`${hobby.name}，${intensity ? levelLabel : '未打卡'}`"
    @pointerdown="longPress.onPointerDown"
    @pointermove="longPress.onPointerMove"
    @pointerup="longPress.onPointerUp"
    @pointercancel="longPress.onPointerCancel"
    @pointerleave="longPress.onPointerCancel"
    @click="onTap"
    @contextmenu.prevent
  >
    <span class="top">
      <IconTile :icon="hobby.icon" :color="hobby.color" :size="40" :pulse="pulse" :solid="false" />
      <span v-if="goal.goal" class="goal" :aria-label="`本周 ${goal.days}/${goal.goal} 天`">
        <svg viewBox="0 0 36 36" class="goal-ring">
          <circle class="track" cx="18" cy="18" r="15" />
          <circle
            class="value"
            cx="18"
            cy="18"
            r="15"
            :stroke-dasharray="`${goal.ratio * 94.25} 94.25`"
          />
        </svg>
        <span class="goal-text num">{{ goal.days }}</span>
      </span>
      <span class="spacer" />
      <span v-if="entry?.photoId" class="photo" aria-label="有附图">
        <Camera :size="14" />
      </span>
    </span>

    <span class="name truncate">{{ hobby.name }}</span>
    <span class="meta">
      <span v-if="levelLabel" class="level">{{ levelLabel }}</span>
      <span v-else class="level muted">轻点打卡</span>
      <span v-if="hobby.group" class="group">{{ hobby.group }}</span>
    </span>

    <span class="bars" aria-hidden="true">
      <motion.i
        v-for="n in MAX_INTENSITY"
        :key="n"
        class="bar"
        :animate="{ scaleY: n <= intensity ? 1 : 0.35, opacity: n <= intensity ? 1 : 0.25 }"
        :transition="{ duration: 0.16, delay: n <= intensity ? (n - 1) * 0.04 : 0 }"
      />
    </span>

    <AnimatePresence>
      <motion.span
        v-for="r in ripples"
        :key="r.id"
        class="ripple"
        :style="{ left: r.x + 'px', top: r.y + 'px' }"
        :initial="{ scale: 0, opacity: 0.5 }"
        :animate="{ scale: 4.2, opacity: 0 }"
        :exit="{ opacity: 0 }"
        :transition="{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }"
      />
    </AnimatePresence>

    <AnimatePresence>
      <span v-for="b in bursts" :key="b.id" class="burst" aria-hidden="true">
        <motion.i
          v-for="p in b.particles"
          :key="p.id"
          class="particle"
          :style="{ width: p.size + 'px', height: p.size + 'px', background: hobby.color }"
          :initial="{ x: 0, y: 0, opacity: 1, scale: 1 }"
          :animate="{ x: p.dx, y: p.dy, opacity: 0, scale: 0.4 }"
          :exit="{ opacity: 0 }"
          :transition="{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }"
        />
      </span>
    </AnimatePresence>
  </motion.button>
</template>

<style scoped>
/* --ink 由内联样式写入：压在当前档位底色上的前景色，暗/亮主题都清晰 */
.hobby {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: var(--s-3);
  min-height: 132px;
  border-radius: var(--r-lg);
  border: 1px solid var(--border);
  text-align: left;
  overflow: hidden;
  color: var(--ink);
  transition: background-color var(--dur-2) var(--ease-out);
}

.top {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
}

.spacer {
  flex: 1;
}

.photo {
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--bg-2);
  color: var(--text-2);
  box-shadow: 0 0 0 1px var(--border);
}

.name {
  font-size: 15px;
  font-weight: 700;
  margin-top: 2px;
}

.meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  min-height: 18px;
}

.level {
  opacity: 0.92;
}

.muted {
  color: var(--text-3);
}

.group {
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--bg-2);
  color: var(--text-2);
  font-size: 11px;
  box-shadow: 0 0 0 1px var(--border);
}

.bars {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  margin-top: auto;
  height: 6px;
}

.bar {
  border-radius: 999px;
  background: var(--ink);
  transform-origin: bottom;
}

.goal {
  position: relative;
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.goal-ring {
  position: absolute;
  inset: 0;
  transform: rotate(-90deg);
}

.goal-ring circle {
  fill: none;
  stroke-width: 4;
}

.goal-ring .track {
  stroke: var(--ink);
  opacity: 0.25;
}

.goal-ring .value {
  stroke: var(--ink);
  stroke-linecap: round;
  transition: stroke-dasharray var(--dur-3) var(--ease-out);
}

.goal-text {
  position: relative;
  font-size: 11px;
  font-weight: 700;
  color: var(--ink);
}

.ripple {
  position: absolute;
  width: 40px;
  height: 40px;
  margin: -20px 0 0 -20px;
  border-radius: 50%;
  background: var(--ink);
  opacity: 0.35;
  pointer-events: none;
}

.burst {
  position: absolute;
  left: 50%;
  top: 42%;
  pointer-events: none;
}

.particle {
  position: absolute;
  border-radius: 50%;
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.5);
}
</style>
