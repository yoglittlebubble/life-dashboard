<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { motion, Reorder } from 'motion-v'
import { useLifeStore } from '@/stores/life'
import { useUiStore } from '@/stores/ui'
import { useHaptics } from '@/composables/useHaptics'
import PageHeader from '@/components/layout/PageHeader.vue'
import IconTile from '@/components/ui/IconTile.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import Plus from 'lucide-vue-next/dist/esm/icons/plus.js'
import GripVertical from 'lucide-vue-next/dist/esm/icons/grip-vertical.js'
import Check from 'lucide-vue-next/dist/esm/icons/check.js'
import ChevronRight from 'lucide-vue-next/dist/esm/icons/chevron-right.js'
import Target from 'lucide-vue-next/dist/esm/icons/target.js'

const router = useRouter()
const store = useLifeStore()
const ui = useUiStore()
const haptics = useHaptics()

const sorting = ref(false)
const order = ref([])

function startSort() {
  order.value = store.hobbies.map((h) => h.id)
  sorting.value = true
}

async function doneSort() {
  await store.reorderHobbies(order.value)
  sorting.value = false
  haptics.tap()
  ui.toast({ text: '顺序已保存', tone: 'success' })
}

/** 分组视图：未分组置底 */
const sections = computed(() => {
  const map = new Map()
  for (const h of store.hobbies) {
    const key = h.group || ''
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(h)
  }
  const named = [...map.entries()].filter(([k]) => k)
  named.sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'))
  const ungrouped = map.get('')
  if (ungrouped?.length) named.push(['未分组', ungrouped])
  return named.map(([label, items]) => ({ label, items }))
})

const reorderItems = computed(() => order.value.map((id) => store.hobbies.find((h) => h.id === id)).filter(Boolean))

function goEdit(id) {
  router.push(`/settings/hobbies/${id}`)
}

function goNew() {
  router.push('/settings/hobbies/new')
}
</script>

<template>
  <section class="page">
    <PageHeader title="爱好管理" :subtitle="`${store.hobbies.length} 个爱好`" back>
      <template #actions>
        <AppButton v-if="!sorting" variant="ghost" @click="startSort">排序</AppButton>
        <AppButton v-else variant="primary" @click="doneSort">
          <Check :size="18" />
          完成
        </AppButton>
      </template>
    </PageHeader>

    <!-- 排序模式：扁平列表拖拽 -->
    <template v-if="sorting">
      <p class="dim tip">拖动右侧手柄调整顺序，排序模式显示扁平列表（分组在编辑页里改）。</p>
      <Reorder.Group v-model:values="order" axis="y" class="reorder" as="ul">
        <Reorder.Item
          v-for="h in reorderItems"
          :key="h.id"
          :value="h.id"
          class="card row-item"
          as="li"
        >
          <IconTile :icon="h.icon" :color="h.color" :size="36" />
          <span class="row-text">
            <span class="row-name truncate">{{ h.name }}</span>
            <span v-if="h.group" class="dim row-sub">{{ h.group }}</span>
          </span>
          <GripVertical :size="20" class="grip" />
        </Reorder.Item>
      </Reorder.Group>
    </template>

    <!-- 分组视图 -->
    <template v-else-if="store.hobbies.length">
      <div v-for="sec in sections" :key="sec.label" class="section">
        <h2 class="sec-title">{{ sec.label }}</h2>
        <div class="rows">
          <motion.button
            v-for="h in sec.items"
            :key="h.id"
            type="button"
            class="card row-item"
            :while-press="{ scale: 0.98 }"
            @click="goEdit(h.id)"
          >
            <IconTile :icon="h.icon" :color="h.color" :size="36" />
            <span class="row-text">
              <span class="row-name truncate">{{ h.name }}</span>
              <span class="row-tags">
                <span v-if="h.status === 'archived'" class="tag">已归档</span>
                <span v-if="h.goalDays" class="tag">
                  <Target :size="11" />
                  {{ h.goalDays }} 天/周
                </span>
              </span>
            </span>
            <span class="dot" :style="{ background: h.color }" />
            <ChevronRight :size="18" class="chev" />
          </motion.button>
        </div>
      </div>

      <AppButton variant="primary" block class="add-btn" @click="goNew">
        <Plus :size="18" />
        新增爱好
      </AppButton>
    </template>

    <EmptyState
      v-else
      icon="🎨"
      title="还没有爱好"
      hint="添加几个你常做的事，从这里开始。"
    >
      <AppButton variant="primary" @click="goNew">新增第一个爱好</AppButton>
    </EmptyState>
  </section>
</template>

<style scoped>
.tip {
  font-size: 12px;
  margin: 0 var(--s-1) var(--s-3);
}

.reorder {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  touch-action: pan-y;
}

.section {
  margin-bottom: var(--s-4);
}

.rows {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.row-item {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  width: 100%;
  padding: var(--s-3);
  text-align: left;
}

.row-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.row-name {
  font-size: 15px;
  font-weight: 600;
}

.row-sub {
  font-size: 12px;
}

.row-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--bg-3);
  color: var(--text-2);
  font-size: 11px;
  box-shadow: 0 0 0 1px var(--border);
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex-shrink: 0;
}

.chev {
  color: var(--text-3);
  flex-shrink: 0;
}

.grip {
  color: var(--text-3);
  flex-shrink: 0;
  touch-action: none;
  cursor: grab;
}

.add-btn {
  margin-top: var(--s-4);
}
</style>
