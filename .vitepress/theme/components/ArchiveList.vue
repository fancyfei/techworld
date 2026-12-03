<script setup>
import { computed } from 'vue'
import posts from '../posts.json'

const sorted = computed(() =>
  [...posts].sort((a, b) => (b.updated || '').localeCompare(a.updated || ''))
)

const groups = computed(() => {
  const map = new Map()
  for (const post of sorted.value) {
    const key = (post.updated || '').slice(0, 7) || '未标注'
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(post)
  }
  return [...map.entries()]
})

const label = (key) => {
  if (key === '未标注') return key
  const [year, month] = key.split('-')
  return `${year} 年 ${Number(month)} 月`
}

const day = (d) => (d ? d.slice(8, 10) : '')
</script>

<template>
  <div class="archive">
    <h1 class="ar-title">归档</h1>
    <p class="ar-sub">all {{ posts.length }} steps，按最后更新时间排列</p>

    <section v-for="[key, items] in groups" :key="key" class="ar-group">
      <h2 class="ar-month">{{ label(key) }}<span class="ar-count">{{ items.length }}</span></h2>
      <ul class="ar-list">
        <li v-for="post in items" :key="post.path" class="ar-item">
          <span class="ar-day">{{ day(post.updated) }}</span>
          <a class="ar-link" :href="post.path">{{ post.title }}</a>
          <span class="ar-cat">{{ post.category }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.archive {
  max-width: 900px;
  margin: 0 auto;
  padding: 64px 24px 96px;
}

.ar-title {
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 0 0 8px;
}

.ar-sub {
  color: var(--vp-c-text-3);
  font-size: 14px;
  margin: 0 0 48px;
}

.ar-group {
  margin-bottom: 36px;
}

.ar-month {
  font-size: 15px;
  font-weight: 600;
  color: var(--vp-c-text-2);
  border-bottom: 1px solid var(--vp-c-divider);
  padding-bottom: 8px;
  margin: 0 0 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.ar-count {
  font-size: 12px;
  font-weight: 400;
  color: var(--vp-c-text-3);
  background: var(--vp-c-bg-soft);
  border-radius: 10px;
  padding: 0 8px;
}

.ar-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.ar-item {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 7px 0;
  font-size: 14px;
}

.ar-day {
  width: 24px;
  flex: none;
  color: var(--vp-c-text-3);
  font-variant-numeric: tabular-nums;
  font-size: 13px;
}

.ar-link {
  color: var(--vp-c-text-1);
  font-weight: 450;
  line-height: 1.6;
}

.ar-link:hover {
  color: var(--vp-c-brand-1);
}

.ar-cat {
  margin-left: auto;
  flex: none;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

@media (max-width: 640px) {
  .ar-cat {
    display: none;
  }
}
</style>
