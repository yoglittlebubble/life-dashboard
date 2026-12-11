<script setup>
import { computed, reactive, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { useHaptics } from '@/composables/useHaptics'
import { countHobbyData, listGroups } from '@/db/repo'
import { NAME_MAX, GROUP_MAX, LABEL_MAX, MAX_INTENSITY, INTENSITY_LABELS } from '@/constants'
import { PALETTE, normalizeHex, buildRamp } from '@/utils/color'
import { emojiIcon } from '@/db/model'
import PageHeader from '@/components/layout/PageHeader.vue'
import IconTile from '@/components/ui/IconTile.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ColorPicker from '@/components/ui/ColorPicker.vue'
import IconPicker from '@/components/ui/IconPicker.vue'
import Switch from '@/components/ui/Switch.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppSheet from '@/components/ui/AppSheet.vue'
import Copy from 'lucide-vue-next/dist/esm/icons/copy.js'
import Trash2 from 'lucide-vue-next/dist/esm/icons/trash-2.js'
import Minus from 'lucide-vue-next/dist/esm/icons/minus.js'
import Plus from 'lucide-vue-next/dist/esm/icons/plus.js'
import Check from 'lucide-vue-next/dist/esm/icons/check.js'

const route = useRoute()
const router = useRouter()
const store = useLifeStore()
const ui = useUiStore()
const haptics = useHaptics()

const isNew = computed(() => route.name === 'hobby-new')
const hobbyId = computed(() => (isNew.value ? null : String(route.params.id)))
const source = computed(() => store.hobbies.find((h) => h.id === hobbyId.value) ?? null)

const form = reactive({
  name: '',
  icon: emojiIcon('✨'),
  color: PALETTE[0],
  group: '',
  goalDays: 0,
  labels: { 1: '', 2: '', 3: '', 4: '' },
  archived: false,
})

const groups = ref([])
const iconSheet = ref(false)
const colorSheet = ref(false)
const confirmDelete = ref(false)
const deleteStats = ref({ entries: 0, photos: 0 })
const saving = ref(false)

function fill(h) {
  form.name = h?.name ?? ''
  form.icon = h?.icon ?? emojiIcon('✨')
  form.color = h?.color ?? PALETTE[0]
  form.group = h?.group ?? ''
  form.goalDays = h?.goalDays ?? 0
  for (const lv of [1, 2, 3, 4]) form.labels[lv] = h?.labels?.[lv] ?? ''
  form.archived = h?.status === 'archived'
}

onMounted(async () => {
  groups.value = await listGroups()
  fill(source.value)
})

watch(source, (h) => fill(h))

const canSave = computed(() => form.name.trim().length > 0 && !saving.value)
const ramp = computed(() => buildRamp(form.color, ui.resolvedTheme))

function labelPayload() {
  const out = {}
  let any = false
  for (let lv = 1; lv <= MAX_INTENSITY; lv++) {
    const text = form.labels[lv].trim().slice(0, LABEL_MAX)
    if (text) {
      out[lv] = text
      any = true
    }
  }
  return any ? out : null
}

async function save() {
  if (!canSave.value) return
  saving.value = true
  try {
    const payload = {
      name: form.name.trim().slice(0, NAME_MAX),
      icon: form.icon,
      color: normalizeHex(form.color) ?? PALETTE[0],
      group: form.group.trim().slice(0, GROUP_MAX),
      goalDays: form.goalDays,
      labels: labelPayload(),
      status: form.archived ? 'archived' : 'active',
    }
    if (isNew.value) {
      await store.addHobby(payload)
      ui.toast({ text: '已添加', tone: 'success' })
    } else if (hobbyId.value) {
      await store.updateHobby(hobbyId.value, payload)
      ui.toast({ text: '已保存', tone: 'success' })
    }
    haptics.tap()
    router.back()
  } catch (err) {
    ui.toast({ text: `保存失败：${err.message}`, tone: 'error' })
  } finally {
    saving.value = false
  }
}

async function duplicate() {
  if (!hobbyId.value) return
  const copy = await store.duplicateHobby(hobbyId.value)
  if (copy) {
    ui.toast({ text: '已复制', tone: 'success' })
    haptics.tap()
    router.replace(`/settings/hobbies/${copy.id}`)
  }
}

async function askDelete() {
  if (!hobbyId.value) return
  deleteStats.value = await countHobbyData(hobbyId.value)
  confirmDelete.value = true
}

async function doDelete() {
  confirmDelete.value = false
  if (!hobbyId.value) return
  await store.deleteHobby(hobbyId.value)
  haptics.warn()
  ui.toast({ text: '已删除', tone: 'success' })
  router.replace('/settings/hobbies')
}

function stepGoal(delta) {
  form.goalDays = Math.min(7, Math.max(0, form.goalDays + delta))
  haptics.tap()
}

function addGroup(name) {
  const clean = name.trim().slice(0, GROUP_MAX)
  if (!clean) return
  form.group = clean
  if (!groups.value.includes(clean)) groups.value.push(clean)
}
</script>

<template>
  <section class="page editor">
    <PageHeader :title="isNew ? '新爱好' : '编辑爱好'" back>
      <template #actions>
        <AppButton variant="primary" :disabled="!canSave" @click="save">
          <Check :size="18" />
          保存
        </AppButton>
      </template>
    </PageHeader>

    <!-- 实时预览卡片 -->
    <div class="card preview" :style="{ background: ramp[Math.max(0, form.goalDays ? 3 : 1)] }">
      <IconTile :icon="form.icon" :color="form.color" :size="48" />
      <div class="preview-text">
        <span class="preview-name truncate">{{ form.name || '爱好名称' }}</span>
        <span class="preview-sub">{{ form.group || '未分组' }}</span>
      </div>
    </div>

    <div class="card stack">
      <label class="field">
        <span class="field-label">名称</span>
        <input
          v-model="form.name"
          type="text"
          :maxlength="NAME_MAX"
          placeholder="例如：穿越机"
          class="input"
        >
        <span class="field-hint">{{ form.name.length }}/{{ NAME_MAX }}</span>
      </label>

      <div class="field">
        <span class="field-label">图标</span>
        <button type="button" class="row-btn" @click="iconSheet = true">
          <IconTile :icon="form.icon" :color="form.color" :size="36" />
          <span class="row-btn-text dim">点此选择 emoji 或图标</span>
        </button>
      </div>

      <div class="field">
        <span class="field-label">颜色</span>
        <button type="button" class="row-btn" @click="colorSheet = true">
          <span class="swatch-lg" :style="{ background: form.color }" />
          <span class="row-btn-text dim">{{ form.color }}</span>
          <span class="mini-ramp">
            <i v-for="(c, i) in ramp" :key="i" :style="{ background: c }" />
          </span>
        </button>
      </div>
    </div>

    <h2 class="sec-title">组织</h2>
    <div class="card stack">
      <label class="field">
        <span class="field-label">分组</span>
        <input
          v-model="form.group"
          type="text"
          :maxlength="GROUP_MAX"
          placeholder="例如：创作"
          class="input"
          @change="addGroup(form.group)"
        >
      </label>
      <div v-if="groups.length" class="chips">
        <button
          v-for="g in groups"
          :key="g"
          type="button"
          class="chip"
          :class="{ on: form.group === g }"
          @click="form.group = g"
        >
          {{ g }}
        </button>
        <button v-if="form.group" type="button" class="chip" @click="form.group = ''">
          无分组
        </button>
      </div>

      <div class="field">
        <span class="field-label">每周目标</span>
        <div class="stepper">
          <button type="button" class="icon-btn" aria-label="减少" :disabled="form.goalDays <= 0" @click="stepGoal(-1)">
            <Minus :size="18" />
          </button>
          <span class="stepper-value num">{{ form.goalDays ? `${form.goalDays} 天/周` : '未设置' }}</span>
          <button type="button" class="icon-btn" aria-label="增加" :disabled="form.goalDays >= 7" @click="stepGoal(1)">
            <Plus :size="18" />
          </button>
        </div>
        <span class="field-hint">在今日页卡片上显示本周进度环</span>
      </div>
    </div>

    <h2 class="sec-title">四档文案（可选）</h2>
    <div class="card stack">
      <label v-for="lv in MAX_INTENSITY" :key="lv" class="field field--inline">
        <span class="lv-badge num">{{ lv }}</span>
        <input
          v-model="form.labels[lv]"
          type="text"
          :maxlength="LABEL_MAX"
          :placeholder="INTENSITY_LABELS[lv]"
          class="input grow"
        >
      </label>
      <span class="field-hint">留空则使用全局默认文案</span>
    </div>

    <template v-if="!isNew">
      <h2 class="sec-title">更多</h2>
      <div class="card stack">
        <div class="switch-row">
          <div class="switch-text">
            <span class="switch-title">归档</span>
            <span class="dim switch-sub">不再出现在打卡页，历史数据保留在热力图中</span>
          </div>
          <Switch v-model="form.archived" label="归档" />
        </div>

        <AppButton block @click="duplicate">
          <Copy :size="18" />
          复制这个爱好
        </AppButton>
        <AppButton block variant="danger" @click="askDelete">
          <Trash2 :size="18" />
          删除
        </AppButton>
      </div>
    </template>

    <AppSheet :open="iconSheet" title="选择图标" @close="iconSheet = false">
      <IconPicker v-model="form.icon" />
    </AppSheet>

    <AppSheet :open="colorSheet" title="选择颜色" @close="colorSheet = false">
      <ColorPicker v-model="form.color" />
    </AppSheet>

    <ConfirmDialog
      :open="confirmDelete"
      title="删除爱好"
      :message="`将连同 ${deleteStats.entries} 条记录、${deleteStats.photos} 张图片一起删除，且不可恢复。确定删除「${form.name}」吗？`"
      confirm-text="删除"
      cancel-text="取消"
      danger
      @confirm="doDelete"
      @cancel="confirmDelete = false"
    />
  </section>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
}

.preview {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  margin-bottom: var(--s-3);
  transition: background-color var(--dur-2) var(--ease-out);
}

.preview-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.preview-name {
  font-size: 18px;
  font-weight: 700;
}

.preview-sub {
  font-size: 12px;
  opacity: 0.85;
}

.input {
  width: 100%;
}

.row-btn {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  width: 100%;
  min-height: 52px;
  padding: var(--s-2) var(--s-3);
  border-radius: var(--r-md);
  background: var(--bg-3);
  border: 1px solid var(--border);
  text-align: left;
}

.row-btn-text {
  flex: 1;
  font-size: 13px;
  min-width: 0;
}

.swatch-lg {
  width: 32px;
  height: 32px;
  border-radius: var(--r-sm);
  flex-shrink: 0;
  box-shadow: 0 0 0 1px var(--border);
}

.mini-ramp {
  display: flex;
  gap: 2px;
}

.mini-ramp i {
  width: 14px;
  height: 14px;
  border-radius: 3px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
}

.chip {
  min-height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-3);
  font-size: 13px;
  color: var(--text-2);
}

.chip.on {
  background: rgba(var(--accent-rgb), 0.16);
  border-color: rgba(var(--accent-rgb), 0.7);
  color: var(--text);
}

.stepper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-2);
  padding: 2px;
  border-radius: var(--r-md);
  background: var(--bg-3);
  border: 1px solid var(--border);
}

.stepper-value {
  font-size: 15px;
  font-weight: 700;
}

.field--inline {
  flex-direction: row;
  align-items: center;
  gap: var(--s-3);
}

.lv-badge {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: var(--r-sm);
  background: var(--bg-4);
  font-weight: 700;
  flex-shrink: 0;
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
</style>
