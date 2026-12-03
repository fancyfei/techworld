/**
 * 本地开发：监听内容变化并同步到 .site/，同时启动 VitePress dev server
 */
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const prepare = spawn(process.execPath, [path.join(ROOT, 'scripts/prepare.mjs'), '--watch'], {
  cwd: ROOT,
  stdio: 'inherit',
})

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'
const dev = spawn(npx, ['vitepress', 'dev'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' })

const shutdown = () => {
  prepare.kill()
  dev.kill()
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
dev.on('exit', (code) => {
  prepare.kill()
  process.exit(code ?? 0)
})
