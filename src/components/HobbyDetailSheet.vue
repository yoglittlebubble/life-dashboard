<script setup>
import { computed, ref, watch } from 'vue'
import { useLifeStore } from '@/stores/life'
import { getPhoto } from '@/db/repo'
import { compressImage } from '@/utils/image'
import { MAX_INTENSITY, INTENSITY_LABELS } from '@/constants'
import { relativeLabel } from '@/utils/date'

const props = defineProps({
  hobby: { type: Object, required: true },
})
const emit = defineEmits(['close'])

const store = useLifeStore()
const entry = computed(() => store.dayEntries.get(props.hobby.id))
const photoURL = ref(null)
const fileInput = ref(null)
const busy = ref(false)

const levels = Array.from({ length: MAX_INTENSITY }, (_, i) => i + 1)

watch(
  () => entry.value?.photoId,
  async (id) => {
    if (photoURL.value) URL.revokeObjectURL(photoURL.value)
    photoURL.value = null
    if (!id) return
    const photo = await getPhoto(id)
    if (photo) photoURL.value = URL.createObjectURL(photo.blob)
  },
  { immediate: true },
)

async function onFilePicked(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  busy.value = true
  try {
    // 未打卡时先补一个强度 1，再附图
    if (!entry.value) await store.setIntensity(props.hobby.id, 1)
    const blob = await compressImage(file)
    await store.attachPhoto(props.hobby.id, blob)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mask" @click.self="emit('close')">
    <div class="sheet">
      <div class="head">
        <span class="title">{{ hobby.emoji }} {{ hobby.name }}</span>
        <span class="dim">{{ relativeLabel(store.selectedDate) }}</span>
        <button class="close" aria-label="关闭" @click="emit('close')">✕</button>
      </div>

      <div class="row">
        <button
          v-for="lv in levels"
          :key="lv"
          class="lv"
          :class="{ on: entry?.intensity === lv }"
          :style="
            entry?.intensity === lv ? { background: hobby.color, borderColor: hobby.color } : {}
          "
          @click="store.setIntensity(hobby.id, lv)"
        >
          <b>{{ lv }}</b>
          <small>{{ INTENSITY_LABELS[lv] }}</small>
        </button>
      </div>
      <button v-if="entry" class="clear dim" @click="store.setIntensity(hobby.id, 0)">
        清除这天的记录
      </button>

      <div class="photo-area">
        <img v-if="photoURL" :src="photoURL" class="preview" alt="当日附图" />
        <div class="photo-actions">
          <button class="btn" :disabled="busy" @click="fileInput.click()">
            {{ photoURL ? '换一张图' : '📷 附一张图' }}
          </button>
          <button v-if="photoURL" class="btn btn-danger" @click="store.removePhoto(hobby.id)">
            删除图
          </button>
        </div>
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onFilePicked" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: flex-end;
  z-index: 100;
}

.sheet {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  background: var(--bg-card);
  border-radius: 16px 16px 0 0;
  border: 1px solid var(--border);
  border-bottom: none;
  padding: 16px 16px calc(16px + var(--safe-bottom));
  animation: rise 0.18s ease-out;
}

@keyframes rise {
  from {
    transform: translateY(24px);
    opacity: 0.6;
  }
}

.head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.title {
  font-weight: 700;
  font-size: 17px;
}

.close {
  margin-left: auto;
  width: 32px;
  height: 32px;
  color: var(--text-dim);
}

.row {
  display: flex;
  gap: 8px;
}

.lv {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 4px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-soft);
}

.lv.on {
  color: #0d1117;
}

.lv small {
  font-size: 10px;
}

.clear {
  margin-top: 10px;
  font-size: 13px;
  text-decoration: underline;
}

.photo-area {
  margin-top: 14px;
}

.preview {
  width: 100%;
  max-height: 240px;
  object-fit: cover;
  border-radius: 10px;
  margin-bottom: 10px;
}

.photo-actions {
  display: flex;
  gap: 10px;
}
</style>
