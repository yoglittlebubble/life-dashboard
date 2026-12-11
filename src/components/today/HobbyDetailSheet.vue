<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { motion } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { getPhoto } from '@/db/repo'
import { compressImage } from '@/utils/image'
import { MAX_INTENSITY, INTENSITY_LABELS } from '@/constants'
import { relativeLabel } from '@/utils/date'
import { buildRamp, inkOn } from '@/utils/color'
import { useUiStore } from '@/stores/ui'
import { useHaptics } from '@/composables/useHaptics'
import AppSheet from '@/components/ui/AppSheet.vue'
import AppButton from '@/components/ui/AppButton.vue'
import IconTile from '@/components/ui/IconTile.vue'
import Camera from 'lucide-vue-next/dist/esm/icons/camera.js'
import Trash2 from 'lucide-vue-next/dist/esm/icons/trash-2.js'
import Pencil from 'lucide-vue-next/dist/esm/icons/pencil.js'
import Target from 'lucide-vue-next/dist/esm/icons/target.js'

const props = defineProps({
  hobby: { type: Object, default: null },
  open: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])

const router = useRouter()
const store = useLifeStore()
const ui = useUiStore()
const haptics = useHaptics()

const levels = Array.from({ length: MAX_INTENSITY }, (_, i) => i + 1)
const entry = computed(() => (props.hobby ? store.dayEntries.get(props.hobby.id) : undefined))
const intensity = computed(() => entry.value?.intensity ?? 0)
const ramp = computed(() => (props.hobby ? buildRamp(props.hobby.color, ui.resolvedTheme) : []))
const goal = computed(() => (props.hobby ? store.goalOf(props.hobby) : null))

function levelText(lv) {
  return props.hobby?.labels?.[lv] ?? INTENSITY_LABELS[lv]
}

// ── 附图 ──
const photoURL = ref(null)
const fileInput = ref(null)
const busy = ref(false)

function revoke() {
  if (photoURL.value) {
    URL.revokeObjectURL(photoURL.value)
    photoURL.value = null
  }
}

watch(
  () => [props.open, entry.value?.photoId],
  async ([open, id]) => {
    revoke()
    if (!open || !id) return
    const photo = await getPhoto(id)
    if (photo?.blob) photoURL.value = URL.createObjectURL(photo.blob)
  },
  { immediate: true },
)

onBeforeUnmount(revoke)

async function onFilePicked(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || !props.hobby) return
  busy.value = true
  try {
    // 未打卡时先补一个强度 1，再附图
    if (!entry.value) await store.setIntensity(props.hobby.id, 1)
    const blob = await compressImage(file)
    await store.attachPhoto(props.hobby.id, blob)
    haptics.tap()
  } catch (err) {
    ui.toast({ text: `附图失败：${err.message}`, tone: 'error' })
  } finally {
    busy.value = false
  }
}

function setLevel(lv) {
  if (!props.hobby) return
  haptics.step()
  store.setIntensity(props.hobby.id, lv)
}

function clearDay() {
  if (!props.hobby) return
  haptics.warn()
  store.setIntensity(props.hobby.id, 0)
}

function goEdit() {
  if (!props.hobby) return
  emit('close')
  router.push(`/settings/hobbies/${props.hobby.id}`)
}
</script>

<template>
  <AppSheet
    :open="open && !!hobby"
    :title="hobby ? `${hobby.name}` : ''"
    :subtitle="relativeLabel(store.selectedDate)"
    @close="emit('close')"
  >
    <template v-if="hobby" #header>
      <div class="head">
        <IconTile :icon="hobby.icon" :color="hobby.color" :size="44" />
        <div class="titles">
          <h2 class="title">{{ hobby.name }}</h2>
          <p class="sub dim">{{ relativeLabel(store.selectedDate) }}</p>
        </div>
        <button class="icon-btn" aria-label="编辑爱好" @click="goEdit">
          <Pencil :size="18" />
        </button>
      </div>
    </template>

    <div v-if="hobby" class="body">
      <div class="levels">
        <motion.button
          v-for="lv in levels"
          :key="lv"
          type="button"
          class="lv"
          :class="{ on: intensity === lv }"
          :style="intensity === lv ? { background: ramp[lv - 1], color: inkOn(ramp[lv - 1]) } : {}"
          :while-press="{ scale: 0.95 }"
          @click="setLevel(lv)"
        >
          <b class="num">{{ lv }}</b>
          <small>{{ levelText(lv) }}</small>
        </motion.button>
      </div>

      <button v-if="intensity" class="clear" @click="clearDay">清除这天的记录</button>

      <div v-if="goal?.goal" class="goal-row">
        <Target :size="16" class="goal-icon" />
        <div class="goal-text">
          <span>本周目标 {{ goal.days }}/{{ goal.goal }} 天</span>
          <span v-if="goal.done" class="done">已达标</span>
        </div>
        <div class="goal-bar">
          <motion.i
            class="goal-fill"
            :animate="{ scaleX: goal.ratio }"
            :transition="{ type: 'spring', stiffness: 260, damping: 26 }"
          />
        </div>
      </div>

      <div class="photo-area">
        <img v-if="photoURL" :src="photoURL" class="preview" alt="当日附图">
        <div class="photo-actions">
          <AppButton :disabled="busy" @click="fileInput.click()">
            <Camera :size="18" />
            {{ photoURL ? '换一张图' : '附一张图' }}
          </AppButton>
          <AppButton v-if="photoURL" variant="danger" @click="store.removePhoto(hobby.id)">
            <Trash2 :size="18" />
            删除图
          </AppButton>
        </div>
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onFilePicked">
      </div>
    </div>
  </AppSheet>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  flex: 1;
  min-width: 0;
}

.titles {
  flex: 1;
  min-width: 0;
}

.title {
  font-size: 18px;
  font-weight: 700;
}

.sub {
  font-size: 13px;
  margin-top: 2px;
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}

.levels {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--s-2);
}

.lv {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--s-3) 4px;
  border-radius: var(--r-md);
  border: 1px solid var(--border);
  background: var(--bg-3);
  min-height: 64px;
  justify-content: center;
}

.lv b {
  font-size: 18px;
}

.lv small {
  font-size: 10px;
  line-height: 1.2;
  opacity: 0.85;
}

.clear {
  align-self: flex-start;
  font-size: 13px;
  color: var(--text-2);
  text-decoration: underline;
  min-height: 32px;
}

.goal-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
  padding: var(--s-3);
  border-radius: var(--r-md);
  background: var(--bg-3);
  border: 1px solid var(--border);
  font-size: 13px;
}

.goal-icon {
  color: rgba(var(--accent-rgb), 1);
}

.goal-text {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  flex: 1;
}

.done {
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(var(--accent-rgb), 0.16);
  color: rgba(var(--accent-rgb), 1);
  font-size: 11px;
  font-weight: 700;
}

.goal-bar {
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: var(--bg-4);
  overflow: hidden;
}

.goal-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: rgba(var(--accent-rgb), 1);
  transform-origin: left;
}

.photo-area {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.preview {
  width: 100%;
  max-height: 260px;
  object-fit: cover;
  border-radius: var(--r-md);
  border: 1px solid var(--border);
}

.photo-actions {
  display: flex;
  gap: var(--s-2);
  flex-wrap: wrap;
}
</style>
