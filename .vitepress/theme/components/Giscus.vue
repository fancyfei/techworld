<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'

// giscus 配置：仓库需公开，并已在 giscus.app 安装 App、开启 Discussions
const REPO = 'fancyfei/fancyfei.github.io'
const REPO_ID = 'R_kgDOUiLvzw'
const CATEGORY = 'Announcements'
const CATEGORY_ID = 'DIC_kwDOUiLvz84DMh-W'

const enabled = Boolean(REPO_ID && CATEGORY_ID)
const container = ref(null)
const route = useRoute()
const { isDark, frontmatter } = useData()

function render() {
  const el = container.value
  if (!el || !enabled) return
  el.innerHTML = ''
  const script = document.createElement('script')
  script.src = 'https://giscus.app/client.js'
  script.async = true
  script.crossOrigin = 'anonymous'
  const attrs = {
    'data-repo': REPO,
    'data-repo-id': REPO_ID,
    'data-category': CATEGORY,
    'data-category-id': CATEGORY_ID,
    'data-mapping': 'pathname',
    'data-strict': '0',
    'data-reactions-enabled': '1',
    'data-emit-metadata': '0',
    'data-input-position': 'top',
    'data-theme': isDark.value ? 'dark' : 'light',
    'data-lang': 'zh-CN',
    'data-loading': 'lazy',
  }
  for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value)
  el.appendChild(script)
}

onMounted(() => {
  if (frontmatter.value?.comment !== false) render()
})

watch(
  () => route.path,
  () => nextTick(() => {
    if (frontmatter.value?.comment !== false) render()
  })
)

watch(isDark, (dark) => {
  const frame = document.querySelector('iframe.giscus-frame')
  frame?.contentWindow?.postMessage(
    { giscus: { setConfig: { theme: dark ? 'dark' : 'light' } } },
    'https://giscus.app'
  )
})
</script>

<template>
  <div v-if="enabled && frontmatter?.comment !== false" ref="container" class="giscus-box" />
</template>

<style scoped>
.giscus-box {
  margin-top: 48px;
  padding-top: 24px;
  border-top: 1px solid var(--vp-c-divider);
}
</style>
