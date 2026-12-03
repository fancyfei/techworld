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

/** 首次提交时间 = 发布，最后提交时间 = 更新；两者相同就只显示一个 */
const created = computed(() => fmt(post.value?.date))
const changed = computed(() => fmt(post.value?.updated))
const edited = computed(() => !!changed.value && changed.value !== created.value)

/** 千字以上取整到百，读起来更干净 */
const words = computed(() => {
  const n = post.value?.words ?? 0
  return n >= 1000 ? Math.round(n / 100) * 100 : n
})
</script>

<template>
  <p v-if="post" class="post-meta">
    <span>{{ created }}<template v-if="edited"> 发布</template></span>
    <template v-if="edited">
      <span class="sep">·</span>
      <span>{{ changed }} 更新</span>
    </template>
    <span class="sep">·</span>
    <span>{{ post.category }}</span>
    <span class="sep">·</span>
    <span>约 {{ words }} 字</span>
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
