<script setup>
import { computed } from 'vue'
import { useRoute } from 'vitepress'
import posts from '../posts.json'

const route = useRoute()

const normalize = (p) => p.replace(/\.html$/, '').replace(/\/+$/, '') || '/'

const post = computed(() => {
  const current = normalize(route.path)
  return posts.find((item) => normalize(item.path) === current)
})

const fmt = (d) => (d ? d.slice(0, 10).replace(/-/g, '.') : '')
</script>

<template>
  <p v-if="post" class="post-meta">
    <span>{{ fmt(post.updated) }}</span>
    <span class="sep">·</span>
    <span>{{ post.category }}</span>
    <span class="sep">·</span>
    <span>约 {{ post.minutes }} 分钟</span>
  </p>
</template>

<style scoped>
.post-meta {
  margin: -8px 0 24px;
  font-size: 13px;
  color: var(--vp-c-text-3);
  display: flex;
  align-items: center;
  gap: 6px;
}

.sep {
  color: var(--vp-c-divider);
}
</style>
