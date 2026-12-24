#!/usr/bin/env node
/**
 * 在固定 Linux 镜像（Playwright 官方 Docker 镜像，版本与 lockfile 一致）中运行或更新视觉基线。
 *
 * 背景：现有基线含 darwin 平台后缀；Linux CI 只认 `*-linux.png`，必须用固定
 * Ubuntu + Chromium + 字体重录，不能复用 macOS 图片。宿主机 node_modules 是
 * 平台原生依赖，不能直接挂进容器，因此脚本按 `git ls-files` 导出干净工作副本到临时目录，
 * 在容器内 `pnpm install --frozen-lockfile`、构建三包与三站文档后运行 Playwright。
 *
 * 用法（仅本地 / 非 CI；更新基线必须显式 `update`）：
 *   node scripts/visual-linux.mjs test                  # 校验 linux 基线（不改文件）
 *   node scripts/visual-linux.mjs update                # 生成/更新 *-linux.png 并列出变更清单
 *   node scripts/visual-linux.mjs stability [次数]      # 先 update 再连续跑 N 次（默认 2）验证稳定
 * 等价命令：pnpm visual:linux / pnpm visual:update:linux
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const IMAGE = 'mcr.microsoft.com/playwright:v1.63.0-noble'
const PNPM_VERSION = '11.1.2'
const MODE = process.argv[2] || 'test'
const REPEAT = Number(process.argv[3] || 2)

if (!['test', 'update', 'stability'].includes(MODE)) {
  console.error('用法：node scripts/visual-linux.mjs <test|update|stability> [repeat]')
  process.exit(2)
}
if (process.env.CI && MODE !== 'test') {
  console.error('✗ CI 禁止更新视觉基线：只能在非 CI 环境显式执行 update / stability')
  process.exit(1)
}
if (MODE === 'stability' && (!Number.isInteger(REPEAT) || REPEAT < 1)) {
  console.error('stability 的次数必须是正整数')
  process.exit(2)
}

function listWorktreeFiles() {
  const out = spawnSync('git', ['-C', REPO_ROOT, 'ls-files', '-co', '--exclude-standard', '-z'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  if (out.status !== 0) throw new Error(`git ls-files 失败：${out.stderr}`)
  return out.stdout.split('\0').filter(Boolean)
}

function copyWorktree(target) {
  for (const rel of listWorktreeFiles()) {
    const from = join(REPO_ROOT, rel)
    if (!existsSync(from)) continue
    const to = join(target, rel)
    mkdirSync(dirname(to), { recursive: true })
    cpSync(from, to)
  }
}

function collectLinuxBaselines(dir) {
  const found = new Map()
  const walk = (current) => {
    for (const name of readdirSync(current)) {
      const full = join(current, name)
      const st = statSync(full)
      if (st.isDirectory()) walk(full)
      else if (name.endsWith('-linux.png')) found.set(relative(dir, full).split('\\').join('/'), full)
    }
  }
  const visualDir = join(dir, 'visual')
  if (existsSync(visualDir)) walk(visualDir)
  return found
}

function runDocker(workdir, mode) {
  const script = [
    'set -euo pipefail',
    `if ! command -v pnpm >/dev/null 2>&1; then npm install -g pnpm@${PNPM_VERSION}; fi`,
    'pnpm install --frozen-lockfile',
    'pnpm build:eui',
    'pnpm build:ebui',
    'pnpm build:charts',
    'pnpm docs-web:build',
    'pnpm docs:build',
    'pnpm docs-charts:build',
    mode === 'update'
      ? 'pnpm exec playwright test --update-snapshots'
      : mode === 'stability'
        ? `pnpm exec playwright test --update-snapshots && ${Array.from({ length: REPEAT }, () => 'pnpm exec playwright test').join(' && ')}`
        : 'pnpm visual:only',
  ].join(' && ')
  const result = spawnSync('docker', [
    'run', '--rm', '--ipc=host',
    '-v', `${workdir}:/work`, '-w', '/work',
    IMAGE, 'bash', '-lc', script,
  ], { stdio: 'inherit', cwd: REPO_ROOT })
  if (result.error) throw result.error
  return result.status ?? 1
}

// 临时副本放在仓库所在文件系统（macOS Docker Desktop 默认只共享 /Users 等目录），完成后清理
const tempRoot = mkdtempSync(join(REPO_ROOT, '.visual-linux-work-'))
try {
  console.log(`[visual:linux] 导出工作副本 → ${tempRoot}`)
  copyWorktree(tempRoot)
  const status = runDocker(tempRoot, MODE)
  if (status !== 0) {
    console.error(`\n✗ Linux 视觉验收失败（exit ${status}）`)
    process.exit(status)
  }

  if (MODE === 'test') {
    console.log('\n✓ Linux 视觉基线校验通过（未修改基线文件）')
    process.exit(0)
  }

  // 回写 *-linux.png，并只报告变化清单；不自动删除陈旧基线，提示人工确认
  const before = collectLinuxBaselines(REPO_ROOT)
  const after = collectLinuxBaselines(tempRoot)
  const added = []
  const changed = []
  for (const [rel, file] of after) {
    const dest = join(REPO_ROOT, rel)
    const next = readFileSync(file)
    if (!existsSync(dest)) {
      mkdirSync(dirname(dest), { recursive: true })
      cpSync(file, dest)
      added.push(rel)
    } else if (!readFileSync(dest).equals(next)) {
      cpSync(file, dest)
      changed.push(rel)
    }
  }
  const stale = [...before.keys()].filter((rel) => !after.has(rel)).sort()
  console.log(`\n[visual:linux] Linux 基线更新：新增 ${added.length}，修改 ${changed.length}，未变化 ${after.size - added.length - changed.length}`)
  for (const rel of added.sort()) console.log(`  A ${rel}`)
  for (const rel of changed.sort()) console.log(`  M ${rel}`)
  if (stale.length) {
    console.log(`\n[visual:linux] 以下 ${stale.length} 个旧 *-linux.png 未被本次测试生成（未自动删除，请确认后手动移除）：`)
    for (const rel of stale) console.log(`  ? ${rel}`)
  }
  console.log('\n基线更新须单独提交，并在提交信息中附上方变化图片清单与原因。')
} finally {
  // 临时目录含 node_modules/dist，体积较大；正常/异常都清理
  rmSync(tempRoot, { recursive: true, force: true })
}
