/**
 * 把仓库里的 Markdown 内容转成 VitePress 可用的站点源，输出到 .site/
 *
 * 规则：
 * 1. 每个目录的 README.md 转成 index.md（保留在仓库里，但站点上不产生 README 页面）
 * 2. 指向 README.md 的链接改写为目录地址（/code/pattern/）
 * 3. 图片等静态资源按原结构镜像复制
 * 4. 顺带生成侧边栏、导航、首页、归档页与文章索引 posts.json
 * 5. 日期全部取自 git 提交记录：date = 首次提交，updated = 最后一次提交
 * 6. 输出体检报告：页数、链接改写数、死链、缺失图片
 */
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, '.site')
const CONFIG_DIR = path.join(ROOT, '.vitepress')
const THEME_DIR = path.join(CONFIG_DIR, 'theme')

const IGNORE_DIRS = new Set(['.git', '.idea', '.site', '.vitepress', 'node_modules', 'scripts', '.github'])
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'])

const stats = { pages: 0, rewritten: 0, deadLinks: [], missingAssets: [] }

function collect(dir, rel, acc) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const relPath = rel ? `${rel}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue
      collect(path.join(dir, entry.name), relPath, acc)
    } else if (entry.isFile()) {
      acc.push(relPath)
    }
  }
}

const allFiles = []
collect(ROOT, '', allFiles)

const mdFiles = allFiles.filter((f) => f.toLowerCase().endsWith('.md'))
const assetFiles = allFiles.filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
const mdSet = new Set(mdFiles)

const isReadme = (f) => path.posix.basename(f).toLowerCase() === 'readme.md'
const dirOf = (f) => (path.posix.dirname(f) === '.' ? '' : path.posix.dirname(f))

/** 文件 -> 站点 URL */
function pageUrl(file) {
  const dir = dirOf(file)
  if (isReadme(file)) return dir ? `/${dir}/` : '/'
  return `/${file.replace(/\.md$/i, '')}`
}

const TITLE_RE = /^#\s+(.+?)\s*$/
function titleOf(file) {
  const text = fs.readFileSync(path.join(ROOT, file), 'utf8')
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(TITLE_RE)
    if (m) return m[1].trim()
  }
  return ''
}

function dirTitle(dir) {
  const readme = dir ? `${dir}/README.md` : 'README.md'
  return (mdSet.has(readme) && titleOf(readme)) || dir.split('/').pop() || '首页'
}

/** 去掉代码块，避免解析到示例里的链接 */
function stripFences(text) {
  let inFence = false
  return text
    .split(/\r?\n/)
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence
        return ''
      }
      return inFence ? '' : line
    })
    .join('\n')
}

/** 允许保留的 HTML 标签，其余尖括号内容一律转义（避免被 Vue 当成标签解析） */
const SAFE_TAGS = new Set([
  'br', 'b', 'i', 'em', 'strong', 'sub', 'sup', 'kbd', 'mark', 'small', 'hr',
  'details', 'summary', 'div', 'span', 'img', 'a', 'p', 'ul', 'ol', 'li',
  'table', 'thead', 'tbody', 'tr', 'td', 'th', 'code', 'pre', 'blockquote',
])

function escapeInvalidTags(text) {
  return text.replace(/<\/?([A-Za-z][A-Za-z0-9-]*)([^>]*)>/g, (raw, name) =>
    SAFE_TAGS.has(name.toLowerCase()) ? raw : raw.replace(/</g, '&lt;').replace(/>/g, '&gt;')
  )
}

/** 改写单行中的 Markdown 链接 */
function rewriteLine(line, file) {
  return line.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)((?:\s+"[^"]*")?)\)/g, (raw, bang, label, target, title) => {
    if (bang) return raw
    if (/^(https?:|mailto:|tel:|#|\/)/i.test(target)) return raw
    const hashIndex = target.indexOf('#')
    const linkPath = hashIndex >= 0 ? target.slice(0, hashIndex) : target
    const hash = hashIndex >= 0 ? target.slice(hashIndex) : ''
    if (!/\.md$/i.test(linkPath)) return raw

    const abs = path.posix.normalize(path.posix.join(dirOf(file), linkPath))
    if (!mdSet.has(abs)) {
      stats.deadLinks.push(`${file} -> ${linkPath}`)
      return raw
    }
    stats.rewritten += 1
    return `[${label}](${pageUrl(abs)}${hash}${title})`
  })
}

function transform(text, file) {
  let inFence = false
  return text
    .split(/\r?\n/)
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence
        return line
      }
      if (inFence) return line
      return line
        .split(/(`[^`]*`)/)
        .map((seg, index) => (index % 2 ? seg : escapeInvalidTags(rewriteLine(seg, file))))
        .join('')
    })
    .join('\n')
}

/* ------------------------------------------------------------------ */
/* 元数据：日期来自 git，阅读时长与摘要来自正文                          */
/* ------------------------------------------------------------------ */

function gitDates() {
  const map = new Map()
  let out = ''
  try {
    out = execSync('git log --pretty=format:%ad --date=short --name-only', {
      cwd: ROOT,
      maxBuffer: 1 << 28,
    }).toString()
  } catch {
    return map
  }
  let date = null
  for (const raw of out.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (/^\d{4}-\d{2}-\d{2}$/.test(line)) {
      date = line
      continue
    }
    if (!date) continue
    const file = line.replace(/\\/g, '/')
    if (!file.endsWith('.md')) continue
    const hit = map.get(file)
    if (!hit) map.set(file, { date, updated: date })
    else hit.date = date // 越往后遍历越早，最后留下的就是首次提交
  }
  return map
}

function plainText(md) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`_|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function readingMinutes(text) {
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length
  const words = (text.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length
  return Math.max(1, Math.round(cjk / 400 + words / 220))
}

/** 字数：中文按字计，英文数字按词计 */
function wordCount(text) {
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length
  const words = (text.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length
  return cjk + words
}

/** 取标题后的第一段文字作为摘要 */
function excerptOf(raw) {
  let afterTitle = false
  for (const line of stripFences(raw).split(/\r?\n/)) {
    const t = line.trim()
    if (!t) continue
    if (!afterTitle) {
      if (/^#\s/.test(t)) afterTitle = true
      continue
    }
    if (/^(#{1,6}\s|>|\||[-*+]\s|\d+\.\s|!\[|```|<)/.test(t)) continue
    const plain = t
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[`*_]/g, '')
      .trim()
    if (!plain) continue
    return plain.length > 64 ? `${plain.slice(0, 64)}…` : plain
  }
  return ''
}

function categoryOf(dir) {
  if (!dir) return '未分类'
  const segs = dir.split('/')
  const parts = []
  for (let i = 0; i < Math.min(segs.length, 2); i++) {
    parts.push(dirTitle(segs.slice(0, i + 1).join('/')))
  }
  return parts.join(' / ')
}

/** 在正文一级标题后插入元信息组件 */
function injectMeta(md) {
  return md.replace(/^(#\s+.+)$/m, '$1\n\n<PostMeta />')
}

/* ------------------------------------------------------------------ */
/* 导航与侧边栏                                                        */
/* ------------------------------------------------------------------ */

function orderedEntries(dir, { localOnly = true } = {}) {
  const readme = dir ? `${dir}/README.md` : 'README.md'
  if (!mdSet.has(readme)) return []
  const text = stripFences(fs.readFileSync(path.join(ROOT, readme), 'utf8'))
  const entries = []
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    const target = m[2].split('#')[0]
    if (!/\.md$/i.test(target)) continue
    const abs = path.posix.normalize(path.posix.join(dir, target))
    if (localOnly && dirOf(abs) !== dir) continue
    if (!mdSet.has(abs)) continue
    entries.push({ file: abs, text: m[1].trim() })
  }
  return entries
}

const mdByDir = new Map()
for (const file of mdFiles) {
  const dir = dirOf(file)
  if (!mdByDir.has(dir)) mdByDir.set(dir, [])
  mdByDir.get(dir).push(file)
}

function localItems(dir) {
  const files = (mdByDir.get(dir) || []).filter((f) => !isReadme(f))
  const used = new Set()
  const items = []
  for (const entry of orderedEntries(dir)) {
    if (isReadme(entry.file) || used.has(entry.file)) continue
    used.add(entry.file)
    items.push({ text: entry.text, link: pageUrl(entry.file) })
  }
  for (const file of files.sort()) {
    if (used.has(file)) continue
    items.push({ text: titleOf(file) || path.posix.basename(file, '.md'), link: pageUrl(file) })
  }
  return items
}

function subdirsOf(dir) {
  const prefix = dir ? `${dir}/` : ''
  const set = new Set()
  for (const dirName of mdByDir.keys()) {
    if (!dirName || !dirName.startsWith(prefix)) continue
    const rest = dirName.slice(prefix.length)
    if (!rest) continue
    set.add(prefix + rest.split('/')[0])
  }
  return [...set].sort()
}

function subGroups(dir) {
  return subdirsOf(dir).map((sub) => ({
    text: dirTitle(sub),
    collapsed: true,
    items: [
      { text: '概览', link: pageUrl(`${sub}/README.md`) },
      ...localItems(sub),
      ...subGroups(sub),
    ],
  }))
}

function buildSidebar() {
  const sidebar = {}
  for (const section of subdirsOf('')) {
    sidebar[`/${section}/`] = [
      { text: '概览', link: `/${section}/` },
      ...localItems(section),
      ...subGroups(section),
    ]
  }
  return sidebar
}

function buildNav() {
  const nav = orderedEntries('', { localOnly: false })
    .filter((e) => isReadme(e.file) && dirOf(e.file))
    .map((e) => ({ text: e.text, link: pageUrl(e.file) }))
  nav.push({ text: '归档', link: '/archive' })
  return nav
}

/* ------------------------------------------------------------------ */
/* 首页与归档页                                                        */
/* ------------------------------------------------------------------ */

function siteName() {
  return titleOf('README.md') || '笔记本'
}

function sectionIntro(dir) {
  const readme = `${dir}/README.md`
  if (!mdSet.has(readme)) return ''
  let afterTitle = false
  for (const line of stripFences(fs.readFileSync(path.join(ROOT, readme), 'utf8')).split(/\r?\n/)) {
    const t = line.trim()
    if (!t) continue
    if (!afterTitle) {
      if (/^#\s/.test(t)) afterTitle = true
      continue
    }
    if (/^(#{1,6}\s|>|\||[-*+]\s|\d+\.\s|!\[|```|<)/.test(t)) continue
    const plain = t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '').trim()
    return plain.length > 48 ? `${plain.slice(0, 48)}…` : plain
  }
  return ''
}

/** 首页副标题：根 README 开篇（第一个二级标题之前）的正文，一句一行交给前端滚动 */
function heroLead() {
  if (!mdSet.has('README.md')) return []
  const parts = []
  let started = false
  for (const line of stripFences(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')).split(/\r?\n/)) {
    const t = line.trim()
    if (/^#\s/.test(t)) {
      started = true
      continue
    }
    if (!started) continue
    if (/^#{2,6}\s/.test(t)) break
    if (!t) continue
    if (/^(?:[-*+]\s|\d+\.\s|>|\||!\[|```|<)/.test(t)) continue
    const plain = t
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[`*_]/g, '')
      .trim()
    if (plain) parts.push(plain)
  }
  return parts
}

function buildHome(posts) {
  const features = subdirsOf('').map((s) => ({
    title: dirTitle(s),
    details: sectionIntro(s),
    link: `/${s}/`,
  }))
  const frontmatter = {
    layout: 'home',
    hero: {
      name: siteName(),
      actions: [
        { theme: 'brand', text: '开始', link: '/code/' },
        { theme: 'alt', text: '按时间', link: '/archive' },
      ],
    },
    features,
  }
  return `---\n${JSON.stringify(frontmatter, null, 2)}\n---\n`
}

function buildArchive() {
  const frontmatter = { layout: 'page', sidebar: false, title: '归档' }
  return `---\n${JSON.stringify(frontmatter, null, 2)}\n---\n\n<ArchiveList />\n`
}

/* ------------------------------------------------------------------ */

function reset() {
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
}

function writeFile(rel, content) {
  const dest = path.join(OUT, rel)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, content)
}

function buildPosts() {
  const git = gitDates()
  const posts = []
  for (const file of mdFiles) {
    if (isReadme(file)) continue
    const raw = fs.readFileSync(path.join(ROOT, file), 'utf8')
    const info = git.get(file) || {}
    const text = plainText(raw)
    posts.push({
      path: pageUrl(file),
      title: titleOf(file) || path.posix.basename(file, '.md'),
      date: info.date || '',
      updated: info.updated || info.date || '',
      category: categoryOf(dirOf(file)),
      minutes: readingMinutes(text),
      words: wordCount(text),
      excerpt: excerptOf(raw),
    })
  }
  posts.sort((a, b) => (b.updated || '').localeCompare(a.updated || ''))
  return posts
}

function run() {
  reset()
  const posts = buildPosts()

  for (const file of mdFiles) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8')
    let out = transform(text, file)
    if (isReadme(file)) {
      out = dirOf(file) === '' ? buildHome(posts) : out
    } else {
      out = injectMeta(out)
    }
    const outRel = isReadme(file) ? `${dirOf(file) ? dirOf(file) + '/' : ''}index.md` : file
    writeFile(outRel, out)
    stats.pages += 1
  }

  writeFile('archive.md', buildArchive())

  for (const file of assetFiles) {
    const dest = path.join(OUT, file)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(path.join(ROOT, file), dest)
  }

  // 站点图标：VitePress 会把 .site/public 原样拷到产物根，路径固定为 /favicon.ico
  const favicon = path.join(CONFIG_DIR, 'favicon.ico')
  if (fs.existsSync(favicon)) {
    const dest = path.join(OUT, 'public', 'favicon.ico')
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(favicon, dest)
  }

  for (const file of mdFiles) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8')
    for (const m of text.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const src = m[1]
      if (/^(https?:|data:)/i.test(src)) continue
      if (/^[A-Za-z]:[\\/]/.test(src)) {
        stats.missingAssets.push(`${file} -> ${src} (本地绝对路径)`)
        continue
      }
      const abs = path.posix.normalize(path.posix.join(dirOf(file), src))
      if (!fs.existsSync(path.join(ROOT, abs))) stats.missingAssets.push(`${file} -> ${src}`)
    }
  }

  fs.mkdirSync(CONFIG_DIR, { recursive: true })
  fs.mkdirSync(THEME_DIR, { recursive: true })
  fs.writeFileSync(path.join(CONFIG_DIR, 'sidebar.json'), JSON.stringify(buildSidebar(), null, 2))
  fs.writeFileSync(path.join(CONFIG_DIR, 'nav.json'), JSON.stringify(buildNav(), null, 2))
  fs.writeFileSync(path.join(THEME_DIR, 'posts.json'), JSON.stringify(posts))
  fs.writeFileSync(path.join(THEME_DIR, 'home.json'), JSON.stringify({ tagline: heroLead() }))

  console.log(`\n[prepare] 页面 ${stats.pages} 篇，文章 ${posts.length} 条，链接改写 ${stats.rewritten} 处，资源 ${assetFiles.length} 个`)
  if (stats.deadLinks.length) {
    console.log(`[prepare] 死链 ${stats.deadLinks.length} 处：`)
    for (const d of stats.deadLinks.slice(0, 20)) console.log('  - ' + d)
    if (stats.deadLinks.length > 20) console.log(`  ... 其余 ${stats.deadLinks.length - 20} 处省略`)
  }
  if (stats.missingAssets.length) {
    console.log(`[prepare] 图片异常 ${stats.missingAssets.length} 处：`)
    for (const d of stats.missingAssets.slice(0, 20)) console.log('  - ' + d)
  }
}

run()

if (process.argv.includes('--watch')) {
  let timer = null
  fs.watch(ROOT, { recursive: true }, (_event, filename) => {
    if (!filename) return
    const p = filename.toString().replace(/\\/g, '/')
    if (p.startsWith('.site') || p.startsWith('.vitepress') || p.startsWith('.git') || p.startsWith('node_modules')) return
    if (!/\.(md|png|jpe?g|gif|svg|webp)$/i.test(p)) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        stats.pages = 0
        stats.rewritten = 0
        stats.deadLinks = []
        stats.missingAssets = []
        run()
        console.log('[prepare] 已同步')
      } catch (err) {
        console.error('[prepare] 同步失败：', err.message)
      }
    }, 300)
  })
  console.log('[prepare] 监听中…')
}
