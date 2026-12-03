/**
 * 把仓库里的 Markdown 内容转成 VitePress 可用的站点源，输出到 .site/
 *
 * 规则：
 * 1. 每个目录的 README.md 转成 index.md（保留在仓库里，但站点上不产生 README 页面）
 * 2. 指向 README.md 的链接改写为目录地址（/code/pattern/）
 * 3. 图片等静态资源按原结构镜像复制
 * 4. 顺带生成侧边栏（.vitepress/sidebar.json）与导航（.vitepress/nav.json）
 * 5. 输出体检报告：页数、链接改写数、死链、缺失图片
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, '.site')
const CONFIG_DIR = path.join(ROOT, '.vitepress')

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

const isReadme = (f) => path.posix.basename(f).toLowerCase() === 'README.md'.toLowerCase()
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

/** 改写单行中的 Markdown 链接 */
function rewriteLine(line, file) {
  return line.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)((?:\s+"[^"]*")?)\)/g, (raw, bang, label, target, title) => {
    if (bang) return raw // 图片保持相对路径（资源已镜像）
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
      // 行内代码片段不参与改写与转义
      return line
        .split(/(`[^`]*`)/)
        .map((seg, index) => (index % 2 ? seg : escapeInvalidTags(rewriteLine(seg, file))))
        .join('')
    })
    .join('\n')
}

/** 从某个目录的 README 里取出它在正文中列出的文章顺序与标题 */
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

/** 某目录下的本地文章侧边栏项 */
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
    const head = rest.split('/')[0]
    set.add(prefix + head)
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
  return nav.length ? nav : subdirsOf('').map((s) => ({ text: dirTitle(s), link: `/${s}/` }))
}

function reset() {
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
}

function writeFile(rel, content) {
  const dest = path.join(OUT, rel)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, content)
}

function run() {
  reset()

  for (const file of mdFiles) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8')
    const outRel = isReadme(file) ? `${dirOf(file) ? dirOf(file) + '/' : ''}index.md` : file
    writeFile(outRel, transform(text, file))
    stats.pages += 1
  }

  for (const file of assetFiles) {
    const dest = path.join(OUT, file)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(path.join(ROOT, file), dest)
  }

  // 校验图片引用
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
  fs.writeFileSync(path.join(CONFIG_DIR, 'sidebar.json'), JSON.stringify(buildSidebar(), null, 2))
  fs.writeFileSync(path.join(CONFIG_DIR, 'nav.json'), JSON.stringify(buildNav(), null, 2))

  console.log(`\n[prepare] 页面 ${stats.pages} 篇，链接改写 ${stats.rewritten} 处，资源 ${assetFiles.length} 个`)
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
