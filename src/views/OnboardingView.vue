<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { motion } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { useHaptics } from '@/composables/useHaptics'
import { HOBBY_PRESETS, DEFAULT_PRESET_NAMES } from '@/constants/hobbies'
import AppButton from '@/components/ui/AppButton.vue'
import IconTile from '@/components/ui/IconTile.vue'
import Check from 'lucide-vue-next/dist/esm/icons/check.js'
import { staggerDelay } from '@/app/motion'

const router = useRouter()
const store = useLifeStore()
const ui = useUiStore()
const haptics = useHaptics()

const picked = ref(new Set(DEFAULT_PRESET_NAMES))
const busy = ref(false)

const count = computed(() => picked.value.size)

function toggle(name) {
  const next = new Set(picked.value)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  picked.value = next
  haptics.tap()
}

async function confirm() {
  if (busy.value) return
  busy.value = true
  try {
    await store.createFromPresets([...picked.value])
    ui.toast({ text: `已创建 ${count.value} 个爱好`, tone: 'success' })
    router.replace('/today')
  } finally {
    busy.value = false
  }
}

async function skip() {
  await store.finishOnboarding()
  router.replace('/today')
}
</script>

<template>
  <section class="page page--plain onboard">
    <header class="head">
      <div class="logo" aria-hidden="true">
        <i v-for="(n, i) in 9" :key="n" class="logo-brick" :style="{ '--i': i }" />
      </div>
      <h1 class="page-title">你在忙些什么？</h1>
      <p class="dim sub">选几个爱好，每天点一下就能记下来。之后可以随时改、随时加。</p>
    </header>

    <div v-for="g in HOBBY_PRESETS" :key="g.group" class="group">
      <h2 class="sec-title">{{ g.group }}</h2>
      <div class="grid">
        <motion.button
          v-for="(item, i) in g.items"
          :key="item.name"
          type="button"
          class="preset"
          :class="{ on: picked.has(item.name) }"
          :initial="{ opacity: 0, y: 10 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ type: 'spring', stiffness: 260, damping: 26, delay: staggerDelay(i, 0.02, 0.2) }"
          :while-press="{ scale: 0.95 }"
          :aria-pressed="picked.has(item.name)"
          @click="toggle(item.name)"
        >
          <IconTile :icon="`emoji:${item.emoji}`" :color="item.color" :size="34" />
          <span class="preset-name truncate">{{ item.name }}</span>
          <span class="preset-check" aria-hidden="true">
            <Check :size="13" />
          </span>
        </motion.button>
      </div>
    </div>

    <footer class="foot">
      <AppButton variant="primary" block :disabled="busy || !count" @click="confirm">
        {{ count ? `创建 ${count} 个爱好` : '先选几个' }}
      </AppButton>
      <AppButton variant="ghost" block :disabled="busy" @click="skip">先跳过，我自己加</AppButton>
    </footer>
  </section>
</template>

<style scoped>
.onboard {
  padding-bottom: calc(var(--safe-bottom) + 96px);
}

.head {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  margin: var(--s-5) 0 var(--s-4);
}

.logo {
  display: grid;
  grid-template-columns: repeat(3, 14px);
  gap: 3px;
  margin-bottom: var(--s-3);
}

.logo-brick {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  background: rgba(var(--accent-rgb), 1);
  opacity: 0.25;
  animation: brick-rise 0.5s var(--ease-out) both;
  animation-delay: calc(var(--i) * 40ms);
}

.logo-brick:nth-child(1),
.logo-brick:nth-child(5),
.logo-brick:nth-child(9) {
  opacity: 1;
}

.logo-brick:nth-child(2),
.logo-brick:nth-child(4),
.logo-brick:nth-child(6),
.logo-brick:nth-child(8) {
  opacity: 0.6;
}

@keyframes brick-rise {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.6);
  }
}

.sub {
  font-size: 14px;
  line-height: 1.6;
}

.group {
  margin-bottom: var(--s-3);
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--s-2);
}

.preset {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  min-height: 56px;
  padding: var(--s-2) var(--s-3);
  border-radius: var(--r-md);
  border: 1px solid var(--border);
  background: var(--bg-2);
  text-align: left;
  transition: border-color var(--dur-1) var(--ease-out), background-color var(--dur-1) var(--ease-out);
}

.preset.on {
  border-color: rgba(var(--accent-rgb), 0.8);
  background: rgba(var(--accent-rgb), 0.1);
}

.preset-name {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
  min-width: 0;
}

.preset-check {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1.5px solid var(--border-strong);
  color: transparent;
  flex-shrink: 0;
  transition: all var(--dur-1) var(--ease-out);
}

.preset.on .preset-check {
  background: rgba(var(--accent-rgb), 1);
  border-color: transparent;
  color: var(--accent-ink);
}

.foot {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  padding: var(--s-3) var(--s-4) calc(var(--safe-bottom) + var(--s-3));
  max-width: var(--page-max);
  margin: 0 auto;
  background: var(--bg);
  border-top: 1px solid var(--border);
}
</style>
