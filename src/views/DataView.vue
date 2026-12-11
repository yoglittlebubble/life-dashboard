<script setup>
import { ref, onMounted } from 'vue'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { downloadBackup, importBackup, backupFilename } from '@/utils/backup'
import { getMeta, setMeta } from '@/db/repo'
import { META, BACKUP_VERSION } from '@/constants'
import { formatCN } from '@/utils/date'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import Download from 'lucide-vue-next/dist/esm/icons/download.js'
import Upload from 'lucide-vue-next/dist/esm/icons/upload.js'

const store = useLifeStore()
const ui = useUiStore()

const importInput = ref(null)
const pendingFile = ref(null)
const confirmImport = ref(false)
const exporting = ref(false)
const lastBackup = ref(null)
const usage = ref(null)

onMounted(async () => {
  const iso = await getMeta(META.backupLastAt)
  lastBackup.value = typeof iso === 'string' ? iso : null
  if (navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate()
      usage.value = { used: est.usage ?? 0, quota: est.quota ?? 0 }
    } catch {
      usage.value = null
    }
  }
})

function formatBytes(n) {
  if (!n) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let v = n
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(i ? 1 : 0)} ${units[i]}`
}

const lastBackupLabel = () => {
  if (!lastBackup.value) return '从未备份'
  const d = new Date(lastBackup.value)
  if (Number.isNaN(d.getTime())) return '从未备份'
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return formatCN(key)
}

async function onExport() {
  exporting.value = true
  try {
    await downloadBackup()
    const iso = new Date().toISOString()
    await setMeta(META.backupLastAt, iso)
    lastBackup.value = iso
    ui.toast({ text: '备份已导出', tone: 'success' })
  } catch (err) {
    ui.toast({ text: `导出失败：${err.message}`, tone: 'error' })
  } finally {
    exporting.value = false
  }
}

function onPickFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  pendingFile.value = file
  confirmImport.value = true
}

async function doImport() {
  confirmImport.value = false
  const file = pendingFile.value
  pendingFile.value = null
  if (!file) return
  try {
    const text = await file.text()
    const stats = await importBackup(text)
    await store.reloadAll()
    ui.toast({
      text: `导入成功：${stats.hobbies} 个爱好、${stats.entries} 条记录、${stats.photos} 张图`,
      tone: 'success',
    })
  } catch (err) {
    ui.toast({ text: `导入失败：${err.message}`, tone: 'error' })
  }
}
</script>

<template>
  <section class="page">
    <PageHeader title="数据备份" back />

    <div class="card stack">
      <p class="dim text">
        所有数据仅存于本机。换手机 / 清浏览器数据前，请先导出备份文件。
      </p>
      <AppButton variant="primary" block :disabled="exporting" @click="onExport">
        <Download :size="18" />
        {{ exporting ? '正在导出…' : '导出备份 JSON' }}
      </AppButton>
      <AppButton block @click="importInput.click()">
        <Upload :size="18" />
        导入备份
      </AppButton>
      <input
        ref="importInput"
        type="file"
        accept="application/json,.json"
        hidden
        @change="onPickFile"
      >
      <p class="field-hint">文件名为 {{ backupFilename() }}，格式版本 v{{ BACKUP_VERSION }}（兼容导入 v1）。</p>
    </div>

    <h2 class="sec-title">状态</h2>
    <div class="card stack">
      <div class="kv">
        <span class="dim">上次备份</span>
        <span>{{ lastBackupLabel() }}</span>
      </div>
      <div class="kv">
        <span class="dim">爱好</span>
        <span class="num">{{ store.hobbies.length }}</span>
      </div>
      <div v-if="usage" class="kv">
        <span class="dim">已用空间</span>
        <span class="num">{{ formatBytes(usage.used) }}</span>
      </div>
    </div>

    <ConfirmDialog
      :open="confirmImport"
      title="导入备份"
      message="导入将【覆盖】当前所有数据，且不可撤销。建议先导出当前备份。确定继续？"
      confirm-text="覆盖导入"
      cancel-text="取消"
      danger
      @confirm="doImport"
      @cancel="confirmImport = false; pendingFile = null"
    />
  </section>
</template>

<style scoped>
.text {
  font-size: 13px;
  line-height: 1.6;
}

.kv {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
}
</style>
