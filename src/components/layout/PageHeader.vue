<script setup>
import { useRouter } from 'vue-router'
import { motion } from 'motion-v'
import ChevronLeft from 'lucide-vue-next/dist/esm/icons/chevron-left.js'

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  back: { type: Boolean, default: false },
})

const router = useRouter()

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/settings')
}
</script>

<template>
  <header class="page-head">
    <motion.button
      v-if="back"
      type="button"
      class="icon-btn back"
      aria-label="返回"
      :while-press="{ scale: 0.9 }"
      @click="goBack"
    >
      <ChevronLeft :size="22" />
    </motion.button>
    <div class="titles">
      <h1 class="page-title">{{ title }}</h1>
      <p v-if="subtitle" class="sub dim">{{ subtitle }}</p>
    </div>
    <div class="extra">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.page-head {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  margin: var(--s-2) 0 var(--s-4);
}

.back {
  margin-left: calc(var(--s-2) * -1);
  flex-shrink: 0;
}

.titles {
  flex: 1;
  min-width: 0;
}

.sub {
  font-size: 13px;
  margin-top: 2px;
}

.extra {
  display: flex;
  align-items: center;
  gap: var(--s-1);
  flex-shrink: 0;
}
</style>
