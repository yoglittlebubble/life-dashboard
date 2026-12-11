<script setup>
import { ref, computed } from 'vue'
import { motion } from 'motion-v'
import { EMOJI_GROUPS } from '@/constants/emoji'
import { ICON_GROUPS, getIcon, searchIcons } from '@/constants/icons'
import { parseIcon, emojiIcon, lucideIcon } from '@/db/model'
import Search from 'lucide-vue-next/dist/esm/icons/search.js'

const props = defineProps({
  modelValue: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue'])

const tab = ref(parseIcon(props.modelValue).kind === 'lucide' ? 'lucide' : 'emoji')
const query = ref('')

const emojiGroups = computed(() => {
  const q = query.value.trim()
  if (!q) return EMOJI_GROUPS
  return EMOJI_GROUPS.map((g) => ({ ...g, items: g.items.filter((e) => e.includes(q)) })).filter(
    (g) => g.items.length,
  )
})

const lucideNames = computed(() => searchIcons(query.value))

function pickEmoji(emoji) {
  emit('update:modelValue', emojiIcon(emoji))
}

function pickLucide(name) {
  emit('update:modelValue', lucideIcon(name))
}

function isEmojiOn(emoji) {
  return props.modelValue === emojiIcon(emoji)
}

function isLucideOn(name) {
  return props.modelValue === lucideIcon(name)
}
</script>

<template>
  <div class="icon-picker">
    <div class="tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ on: tab === 'emoji' }"
        :aria-selected="tab === 'emoji'"
        @click="tab = 'emoji'"
      >
        Emoji
      </button>
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ on: tab === 'lucide' }"
        :aria-selected="tab === 'lucide'"
        @click="tab = 'lucide'"
      >
        图标
      </button>
    </div>

    <label class="search">
      <Search :size="16" class="search-icon" />
      <input
        v-model="query"
        type="search"
        :placeholder="tab === 'lucide' ? '搜索图标名（如 plane）' : '筛选 emoji'"
        class="search-input"
      >
    </label>

    <div v-if="tab === 'emoji'" class="groups">
      <div v-for="g in emojiGroups" :key="g.label" class="group">
        <h4 class="group-title">{{ g.label }}</h4>
        <div class="grid">
          <motion.button
            v-for="e in g.items"
            :key="e"
            type="button"
            class="cell"
            :class="{ on: isEmojiOn(e) }"
            :aria-label="e"
            :while-press="{ scale: 0.86 }"
            @click="pickEmoji(e)"
          >
            {{ e }}
          </motion.button>
        </div>
      </div>
      <p v-if="!emojiGroups.length" class="empty dim">没有匹配的 emoji</p>
    </div>

    <div v-else class="groups">
      <div v-for="g in ICON_GROUPS" :key="g.label" class="group">
        <h4 class="group-title">{{ g.label }}</h4>
        <div class="grid grid--lucide">
          <motion.button
            v-for="name in g.names.filter((n) => lucideNames.includes(n))"
            :key="name"
            type="button"
            class="cell cell--lucide"
            :class="{ on: isLucideOn(name) }"
            :aria-label="name"
            :title="name"
            :while-press="{ scale: 0.86 }"
            @click="pickLucide(name)"
          >
            <component :is="getIcon(name)" :size="20" :stroke-width="2" />
          </motion.button>
        </div>
      </div>
      <p v-if="!lucideNames.length" class="empty dim">没有匹配的图标</p>
    </div>
  </div>
</template>

<style scoped>
.icon-picker {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}

.tabs {
  display: flex;
  gap: var(--s-1);
  padding: 3px;
  border-radius: var(--r-md);
  background: var(--bg-3);
  border: 1px solid var(--border);
}

.tab {
  flex: 1;
  min-height: 38px;
  border-radius: calc(var(--r-md) - 3px);
  font-size: 14px;
  font-weight: 600;
  color: var(--text-2);
}

.tab.on {
  background: rgba(var(--accent-rgb), 1);
  color: var(--accent-ink);
}

.search {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 12px;
  color: var(--text-3);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding-left: 36px;
}

.groups {
  display: flex;
  flex-direction: column;
  gap: var(--s-4);
  max-height: 46dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}

.group-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-3);
  margin-bottom: var(--s-2);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
  gap: var(--s-1);
}

.cell {
  aspect-ratio: 1;
  min-height: 44px;
  display: grid;
  place-items: center;
  border-radius: var(--r-sm);
  font-size: 20px;
  line-height: 1;
  color: var(--text-2);
  transition: background-color var(--dur-1) var(--ease-out);
}

.cell.on {
  background: rgba(var(--accent-rgb), 0.18);
  box-shadow: 0 0 0 2px rgba(var(--accent-rgb), 0.8) inset;
  color: var(--text);
}

.empty {
  text-align: center;
  font-size: 13px;
  padding: var(--s-5) 0;
}
</style>
