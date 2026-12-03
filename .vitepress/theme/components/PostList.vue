<script setup>
import { computed } from 'vue'
import posts from '../posts.json'

const sorted = computed(() =>
  [...posts].sort((a, b) => (b.updated || '').localeCompare(a.updated || ''))
)
const latest = computed(() => sorted.value.slice(0, 12))
const fmt = (d) => (d ? d.slice(0, 10).replace(/-/g, '.') : '')
</script>

<template>
  <section class="post-list">
    <div class="pl-head">
      <h2 class="pl-title">最近更新</h2>
      <a class="pl-all" href="/archive">全部 {{ posts.length }} 篇 →</a>
    </div>

    <div class="pl-grid">
      <a v-for="post in latest" :key="post.path" class="pl-card" :href="post.path">
        <div class="pl-meta">
          <span class="pl-cat">{{ post.category }}</span>
          <span class="pl-dot">·</span>
          <span>{{ fmt(post.updated) }}</span>
        </div>
        <h3 class="pl-name">{{ post.title }}</h3>
        <p class="pl-desc">{{ post.excerpt }}</p>
        <span class="pl-time">{{ post.minutes }} 分钟</span>
      </a>
    </div>
  </section>
</template>

<style scoped>
.post-list {
  max-width: 1152px;
  margin: 0 auto;
  padding: 24px 24px 64px;
}

.pl-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 20px;
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 32px;
}

.pl-title {
  font-size: 1.4rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  margin: 0;
}

.pl-all {
  font-size: 13px;
  color: var(--vp-c-brand-1);
  font-weight: 500;
}

.pl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 14px;
}

.pl-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  transition: border-color 0.25s, transform 0.25s;
}

.pl-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-2px);
}

.pl-meta {
  font-size: 12px;
  color: var(--vp-c-text-3);
  display: flex;
  gap: 6px;
  align-items: center;
}

.pl-cat {
  color: var(--vp-c-brand-1);
}

.pl-name {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vp-c-text-1);
  border: none;
  padding: 0;
}

.pl-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pl-time {
  font-size: 12px;
  color: var(--vp-c-text-3);
  margin-top: auto;
}
</style>
