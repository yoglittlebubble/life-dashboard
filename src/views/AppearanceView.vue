<script setup>
import { computed } from 'vue'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { useHaptics } from '@/composables/useHaptics'
import { MODE_OPTIONS, PALETTE_OPTIONS } from '@/constants/theme'
import { buildRamp } from '@/utils/color'
import PageHeader from '@/components/layout/PageHeader.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import ColorPicker from '@/components/ui/ColorPicker.vue'
import Switch from '@/components/ui/Switch.vue'
import IconTile from '@/components/ui/IconTile.vue'

const store = useLifeStore()
const ui = useUiStore()
const haptics = useHaptics()

const hobbySwatches = computed(() => {
  const seen = new Set()
  const out = []
  for (const h of store.hobbies) {
    if (seen.has(h.color)) continue
    seen.add(h.color)
    out.push(h.color)
  }
  return out.slice(0, 8)
})

const previewRamp = computed(() => buildRamp(ui.accent, ui.resolvedTheme))

function pickMode(mode, event) {
  haptics.tap()
  const rect = event?.currentTarget?.getBoundingClientRect?.()
  ui.setThemeMode(mode, rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null)
}
</script>

<template>
  <section class="page">
    <PageHeader title="外观" back />

    <h2 class="sec-title">主题</h2>
    <div class="card">
      <SegmentedControl
        :model-value="ui.themeMode"
        :options="MODE_OPTIONS"
        layout-id="theme-mode"
        @update:model-value="pickMode($event, $event)"
      />
      <p class="field-hint tip">「跟随系统」会随设备的深浅色设置自动切换。</p>
    </div>

    <h2 class="sec-title">强调色</h2>
    <div class="card">
      <ColorPicker
        :model-value="ui.accent"
        :swatches="hobbySwatches"
        :show-ramp="false"
        @update:model-value="ui.setAccent($event)"
      />
      <p v-if="hobbySwatches.length" class="field-hint tip">第一行取自你的爱好色。</p>
    </div>

    <h2 class="sec-title">热力图默认配色</h2>
    <div class="card">
      <SegmentedControl
        :model-value="ui.heatPalette"
        :options="PALETTE_OPTIONS"
        layout-id="heat-palette-default"
        @update:model-value="ui.setHeatPalette($event)"
      />
      <p class="field-hint tip">
        {{ ui.heatPalette === 'hobby' ? '每格按当日各爱好强度占比分段着色。' : '像 GitHub 贡献图，按当日最高强度取四级绿。' }}
      </p>
    </div>

    <h2 class="sec-title">动效</h2>
    <div class="card">
      <div class="switch-row">
        <div class="switch-text">
          <span class="switch-title">减弱动效</span>
          <span class="dim switch-sub">关闭页面转场、弹跳与粒子，只保留淡入</span>
        </div>
        <Switch :model-value="ui.reduceMotion" label="减弱动效" @update:model-value="ui.setReduceMotion($event)" />
      </div>
    </div>

    <h2 class="sec-title">预览</h2>
    <div class="card preview">
      <div class="bricks">
        <i class="brick" :style="{ background: 'var(--heat-0)' }" />
        <i v-for="(c, i) in previewRamp" :key="i" class="brick" :style="{ background: c }" />
      </div>
      <div class="preview-row">
        <IconTile icon="emoji:✨" :color="ui.accent" :size="40" />
        <span class="preview-text">
          <span class="preview-title">强调色效果</span>
          <span class="dim preview-sub">按钮、指示器与选中态都跟随强调色</span>
        </span>
      </div>
      <button class="btn btn-primary">主要按钮</button>
    </div>
  </section>
</template>

<style scoped>
.tip {
  margin-top: var(--s-3);
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-3);
}

.switch-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.switch-title {
  font-size: 15px;
  font-weight: 600;
}

.switch-sub {
  font-size: 12px;
  line-height: 1.5;
}

.preview {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}

.bricks {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--s-2);
}

.brick {
  aspect-ratio: 1;
  border-radius: var(--r-sm);
  box-shadow: 0 0 0 1px var(--border) inset;
}

.preview-row {
  display: flex;
  align-items: center;
  gap: var(--s-3);
}

.preview-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.preview-title {
  font-size: 14px;
  font-weight: 600;
}

.preview-sub {
  font-size: 12px;
}
</style>
