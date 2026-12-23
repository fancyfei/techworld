<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import home from '../home.json'

/** 副标题：根 README 开篇的句子，一句一行，构建时由 prepare 写入 home.json */
const raw = home?.tagline
const lines = Array.isArray(raw) ? raw : raw ? [raw] : []

const VISIBLE_LINES = 2 // 同时显示的句数
const INTERVAL_MS = 60 * 1000 // 每分钟换一行

/** 窗口起点可取的个数：9 句时依次是 [1,2] [2,3] … [8,9]，到底后回到 [1,2] */
const positions = Math.max(1, lines.length - VISIBLE_LINES + 1)

const start = ref(0)

const visible = computed(() => {
  if (!lines.length) return []
  const count = Math.min(VISIBLE_LINES, lines.length)
  return Array.from({ length: count }, (_, i) => lines[(start.value + i) % lines.length])
})

let timer = null
let nextAt = 0

function tick() {
  const now = Date.now()
  if (now < nextAt) return
  // 后台标签页的定时器会被节流，醒来时一次补齐跨过的步数
  const steps = Math.floor((now - nextAt) / INTERVAL_MS) + 1
  nextAt += steps * INTERVAL_MS
  start.value = (start.value + steps) % positions
}

onMounted(() => {
  if (positions <= 1) return
  nextAt = Date.now() + INTERVAL_MS
  timer = setInterval(tick, 1000)
})

onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div v-if="lines.length" class="hero-sub">
    <p v-for="(line, i) in visible" :key="i" class="hero-sub-text">{{ line }}</p>
  </div>
</template>

<style scoped>
.hero-sub {
  margin-top: 20px;
  width: 100%;
  max-width: none;
  line-height: 1.75;
}

.hero-sub-text {
  margin: 0;
  font-size: 16px;
  line-height: 1.75;
  font-weight: 400;
  letter-spacing: 0;
  color: var(--vp-c-text-2);
  white-space: normal;
  overflow-wrap: anywhere;
}

/* 句与句之间一条很短的分隔线，居中，只做断句提示 */
.hero-sub-text + .hero-sub-text {
  position: relative;
}

.hero-sub-text + .hero-sub-text::before {
  content: '';
  position: absolute;
  top: 0;
  width: 100px;
  height: 1px;
  background: var(--vp-home-hero-name-color);
  opacity: 0.5;
  pointer-events: none;
}
</style>
