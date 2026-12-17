import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * 当前公开文档里已经删除的主题回退开关，不应再被描述成有效能力。
 * 历史 changelog / 迁移说明允许提及，但同一行必须明确写出“已下线 / 不再生效 / 已删除”等否定语义。
 */
export const RETIRED_THEME_CLASSES = ['ev-old-theme', 'eb-old-theme']

const RETIREMENT_MARKERS = [
  '已下线',
  '已经下线',
  '下线',
  '不再',
  '不生效',
  '失效',
  '没有回退',
  '无回退',
  '已删除',
  '删除',
  '删掉',
  '已移除',
  '移除',
  'removed',
  'no longer',
  'does not',
]

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.mimosa', 'coverage'])

function walkMarkdown(dir, out) {
  if (!existsSync(dir)) return
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
      walkMarkdown(join(dir, entry.name), out)
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      out.push(join(dir, entry.name))
    }
  }
}

function publicDocFiles(repoRoot) {
  const files = []
  for (const rel of ['README.md', 'docs', 'docs-web', 'docs-charts']) {
    const abs = join(repoRoot, rel)
    if (!existsSync(abs)) continue
    if (statSync(abs).isFile()) files.push(abs)
    else walkMarkdown(abs, files)
  }
  const packagesDir = join(repoRoot, 'packages')
  if (existsSync(packagesDir)) {
    for (const entry of readdirSync(packagesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const readme = join(packagesDir, entry.name, 'README.md')
      if (existsSync(readme)) files.push(readme)
    }
  }
  return [...new Set(files)]
}

function isRetiredClaim(line) {
  const lower = line.toLowerCase()
  if (!RETIRED_THEME_CLASSES.some((name) => lower.includes(name))) return false
  return !RETIREMENT_MARKERS.some((marker) => lower.includes(marker.toLowerCase()))
}

/**
 * 扫描当前 README 与三站 Markdown，返回仍在把已删除类名描述为可用开关的行。
 */
export function scanRetiredThemeClaims(repoRoot) {
  const files = publicDocFiles(repoRoot)
  const claims = []
  for (const abs of files) {
    const lines = readFileSync(abs, 'utf8').split(/\r?\n/)
    lines.forEach((line, index) => {
      if (isRetiredClaim(line)) {
        claims.push(`${relative(repoRoot, abs)}:${index + 1}: ${line.trim()}`)
      }
    })
  }
  return { scannedFiles: files.length, claims }
}
