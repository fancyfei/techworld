import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

const readJson = (name, fallback) => {
  const file = path.join(here, name)
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback
}

const nav = readJson('nav.json', [])
const sidebar = readJson('sidebar.json', {})

export default defineConfig({
  srcDir: '.site',
  lang: 'zh-CN',
  title: '笔记本',
  description: '技术笔记与知识体系',
  cleanUrls: true,
  appearance: 'dark',
  lastUpdated: true,
  // 正文里有大量 localhost 访问示例，不是站内链接，跳过检查
  ignoreDeadLinks: [/^https?:\/\/localhost/],

  markdown: {
    image: { lazyLoading: true },
    lineNumbers: false,
  },

  themeConfig: {
    nav,
    sidebar,
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    darkModeSwitchLabel: '主题',
    lightModeSwitchTitle: '切换到浅色',
    darkModeSwitchTitle: '切换到深色',
    sidebarMenuLabel: '目录',
    returnToTopLabel: '回到顶部',
    lastUpdatedText: '最后更新',
    externalLinkIcon: true,
    socialLinks: [{ icon: 'github', link: 'https://github.com/fancyfei/techworld' }],
    search: {
      provider: 'local',
      options: {
        detailedView: true,
      },
    },
  },
})
