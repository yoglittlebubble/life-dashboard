<script setup>
import { ref } from 'vue'
import { useLifeStore } from '@/stores/life'
import { downloadBackup, importBackup } from '@/utils/backup'
import { HOBBY_PALETTE, APP_NAME } from '@/constants'

const store = useLifeStore()

// —— 新增爱好 ——
const newName = ref('')
const newEmoji = ref('')
const newColor = ref(HOBBY_PALETTE[0])
const adding = ref(false)

async function addHobby() {
  if (!newName.value.trim()) return
  adding.value = true
  try {
    await store.addHobby({ name: newName.value, emoji: newEmoji.value, color: newColor.value })
    newName.value = ''
    newEmoji.value = ''
  } finally {
    adding.value = false
  }
}

// —— 备份 ——
const importInput = ref(null)
const message = ref('')

async function onImportFile(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (!confirm('导入将【覆盖】当前所有数据，确定继续？建议先导出当前备份。')) return
  try {
    const text = await file.text()
    const stats = await importBackup(text)
    await store.reloadAll()
    message.value = `导入成功：${stats.hobbies} 个爱好、${stats.entries} 条记录、${stats.photos} 张图`
  } catch (err) {
    message.value = `导入失败：${err.message}`
  }
}

async function removeHobby(h) {
  if (confirm(`删除「${h.name}」将连同它的所有记录和图片一起清除，且不可恢复。确定？`)) {
    await store.deleteHobby(h.id)
  }
}
</script>

<template>
  <section class="page">
    <h1 class="page-title">设置</h1>

    <h2 class="sec">爱好管理</h2>
    <div class="card">
      <ul class="hobby-list">
        <li v-for="h in store.hobbies" :key="h.id">
          <span class="dot" :style="{ background: h.color }" />
          <span class="hname">{{ h.emoji }} {{ h.name }}</span>
          <span v-if="h.status === 'archived'" class="dim tag">已归档</span>
          <button
            class="dim act"
            @click="
              store.updateHobby(h.id, { status: h.status === 'active' ? 'archived' : 'active' })
            "
          >
            {{ h.status === 'active' ? '归档' : '恢复' }}
          </button>
          <button class="act del" @click="removeHobby(h)">删除</button>
        </li>
      </ul>

      <div class="add-row">
        <input v-model="newEmoji" class="emoji-in" placeholder="🎨" maxlength="4" />
        <input v-model="newName" class="name-in" placeholder="新爱好名称" maxlength="12" />
        <button class="btn btn-primary" :disabled="adding || !newName.trim()" @click="addHobby">
          添加
        </button>
      </div>
      <div class="palette">
        <button
          v-for="c in HOBBY_PALETTE"
          :key="c"
          class="swatch"
          :class="{ on: newColor === c }"
          :style="{ background: c }"
          :aria-label="c"
          @click="newColor = c"
        />
      </div>
      <p class="dim tip">归档 = 不再出现在打卡页，但历史数据保留在热力图中。</p>
    </div>

    <h2 class="sec">数据备份</h2>
    <div class="card backup">
      <p class="dim tip">所有数据仅存于本机。换手机 / 清浏览器数据前，请先导出备份文件。</p>
      <div class="row">
        <button class="btn btn-primary" @click="downloadBackup()">⬇ 导出备份 JSON</button>
        <button class="btn" @click="importInput.click()">⬆ 导入备份</button>
      </div>
      <input
        ref="importInput"
        type="file"
        accept="application/json,.json"
        hidden
        @change="onImportFile"
      />
      <p v-if="message" class="msg">{{ message }}</p>
    </div>

    <p class="dim about">{{ APP_NAME }} v0.1.0 · M1 · 离线 PWA</p>
  </section>
</template>

<style scoped>
.sec {
  font-size: 14px;
  color: var(--text-dim);
  margin: 20px 2px 8px;
}

.hobby-list {
  list-style: none;
  margin: 0 0 14px;
  padding: 0;
}

.hobby-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid var(--border);
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex-shrink: 0;
}

.hname {
  font-weight: 600;
}

.tag {
  font-size: 11px;
}

.act {
  margin-left: auto;
  font-size: 13px;
  padding: 4px 8px;
}

.act + .act {
  margin-left: 0;
}

.del {
  color: var(--danger);
}

.add-row {
  display: flex;
  gap: 8px;
}

.emoji-in {
  width: 56px;
  text-align: center;
}

.name-in {
  flex: 1;
  min-width: 0;
}

.palette {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.swatch {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  border: 2px solid transparent;
}

.swatch.on {
  border-color: #fff;
}

.tip {
  font-size: 12px;
  margin: 10px 0 0;
}

.backup .tip {
  margin: 0 0 12px;
}

.row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.msg {
  font-size: 13px;
  margin: 12px 0 0;
}

.about {
  text-align: center;
  font-size: 12px;
  margin-top: 28px;
}
</style>
