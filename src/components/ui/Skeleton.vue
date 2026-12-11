<script setup>
defineProps({
  rows: { type: Number, default: 3 },
  height: { type: Number, default: 56 },
})
</script>

<template>
  <div class="skeleton-stack" aria-hidden="true">
    <div v-for="i in rows" :key="i" class="skeleton" :style="{ height: height + 'px' }" />
  </div>
</template>

<style scoped>
.skeleton-stack {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
}

.skeleton {
  border-radius: var(--r-md);
  background: linear-gradient(
    90deg,
    var(--bg-3) 0%,
    var(--bg-4) 40%,
    var(--bg-3) 80%
  );
  background-size: 200% 100%;
  animation: shimmer 1.4s linear infinite;
}

@keyframes shimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}
</style>
