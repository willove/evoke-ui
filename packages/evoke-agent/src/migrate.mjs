/**
 * 旧令牌与旧类名命名迁移。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'

const MIGRATION_EXTS = new Set(['.vue', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.css', '.scss', '.less', '.html', '.md'])

function walkMigrationFiles(input, out = []) {
  if (!existsSync(input)) return out
  const stat = statSync(input)
  if (stat.isDirectory()) {
    for (const name of readdirSync(input)) {
      if (name === 'node_modules' || name === 'dist' || name === '.git') continue
      walkMigrationFiles(join(input, name), out)
    }
  } else if (MIGRATION_EXTS.has(extname(input))) {
    out.push(input)
  }
  return out
}

export function migrateLegacyTokens(targets, { root = process.cwd(), write = false } = {}) {
  const files = []
  for (const target of targets) {
    for (const file of walkMigrationFiles(resolve(root, target))) {
      if (!files.includes(file)) files.push(file)
    }
  }
  const changed = []
  let replacements = 0
  for (const absFile of files) {
    const source = readFileSync(absFile, 'utf8')
    let count = 0
    const next = source
      .replace(/--eb-ng-/g, () => {
        count += 1
        return '--eb-'
      })
      .replace(/(?<![a-zA-Z0-9_-])eb-ng-/g, () => {
        count += 1
        return 'eb-'
      })
    if (!count) continue
    if (write) writeFileSync(absFile, next)
    changed.push({ file: relative(root, absFile), replacements: count })
    replacements += count
  }
  return { ok: true, write: Boolean(write), filesScanned: files.length, changedFiles: changed.length, replacements, files: changed }
}
