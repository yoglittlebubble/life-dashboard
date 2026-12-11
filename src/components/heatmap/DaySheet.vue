<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { getPhotos } from '@/db/repo'
import { formatCN } from '@/utils/date'
import { buildRamp } from '@/utils/color'
import { ENERGY_LABELS } from '@/constants'
import { useUiStore } from '@/stores/ui'
import { useHaptics } from '@/composables/useHaptics'
import AppSheet from '@/components/ui/AppSheet.vue'
import AppButton from '@/components/ui/AppButton.vue'
import IconTile from '@/components/ui/IconTile.vue'
import PenLine from 'lucide-vue-next/dist/esm/icons/pen-line.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  dateKey: { type: String, default: '' },
  items: { type: Array, default: () => [] }, // [{ hobby, intensity, photoId }]
  energy: { type: Number, default: null },
})
const emit = defineEmits(['close'])

const router = useRouter()
const ui = useUiStore()
const haptics = useHaptics()

const thumbs = ref(new Map())
const urls = new Set()

function revokeAll() {
  for (const url of urls) URL.revokeObjectURL(url)
  urls.clear()
  thumbs.value = new Map()
}

// 懒加载缩略图：只在面板打开时取，且只取前 6 张
watch(
  () => [props.open, props.dateKey, props.items],
  async ([open]) => {
    revokeAll()
    if (!open) return
    const ids = props.items.map((i) => i.photoId).filter(Boolean).slice(0, 6)
    if (!ids.length) return
    const photos = await getPhotos(ids)
    const map = new Map()
    photos.forEach((p, i) => {
      if (!p?.blob) return
      const url = URL.createObjectURL(p.blob)
      urls.add(url)
      map.set(ids[i], url)
    })
    thumbs.value = map
  },
  { immediate: true },
)

onBeforeUnmount(revokeAll)

const rampOf = (hobby) => buildRamp(hobby?.color ?? '#39d353', ui.resolvedTheme)

function goBackfill() {
  if (!props.dateKey) return
  haptics.tap()
  emit('close')
  router.push({ name: 'today', params: { date: props.dateKey } })
}
</script>

<template>
  <AppSheet
    :open="open"
    :title="dateKey ? formatCN(dateKey) : ''"
    :subtitle="energy ? `状态：${ENERGY_LABELS[energy]}` : ''"
    @close="emit('close')"
  >
    <div class="body">
      <ul v-if="items.length" class="list">
        <li v-for="(it, i) in items" :key="i" class="item">
          <IconTile :icon="it.hobby?.icon ?? 'emoji:✨'" :color="it.hobby?.color ?? '#8b949e'" :size="36" />
          <div class="info">
            <span class="name truncate">{{ it.hobby?.name ?? '已删除爱好' }}</span>
            <span class="bars" aria-hidden="true">
              <i
                v-for="n in 4"
                :key="n"
                class="bar"
                :style="{
                  background: n <= it.intensity ? rampOf(it.hobby)[it.intensity - 1] : 'var(--bg-4)',
                }"
              />
            </span>
          </div>
          <img v-if="thumbs.get(it.photoId)" :src="thumbs.get(it.photoId)" class="thumb" alt="">
        </li>
      </ul>
      <p v-else class="dim empty">这天没有记录。</p>

      <AppButton variant="primary" block @click="goBackfill">
        <PenLine :size="18" />
        去补记
      </AppButton>
    </div>
  </AppSheet>
</template>

<style scoped>
.body {
  display: flex;
  flex-direction: column;
  gap: var(--s-4);
}

.list {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.item {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  padding: var(--s-2);
  border-radius: var(--r-md);
  background: var(--bg-3);
  border: 1px solid var(--border);
}

.info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.name {
  font-size: 14px;
  font-weight: 600;
}

.bars {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  height: 5px;
}

.bar {
  border-radius: 999px;
}

.thumb {
  width: 44px;
  height: 44px;
  border-radius: var(--r-sm);
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--border);
}

.empty {
  text-align: center;
  padding: var(--s-5) 0;
  font-size: 14px;
}
</style>
