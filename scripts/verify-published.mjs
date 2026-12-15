#!/usr/bin/env node
/**
 * npm 注册表核验（发布后唯一可信的成功判定）
 *
 * 背景（两次真实事故）：
 *   1. 2026-12-15 发 business-ui 1.4.0：CI 日志打 `✅ Published`、工作流 success，
 *      但注册表没有这个版本——没有 2FA 旁路（Automation）令牌的发布会进「暂存」，
 *      日志照样说成功。判定成功只能看注册表。
 *   2. 2026-12-15 发 v1.8.0：CI 18:01:39 打 Published，18:02 直查三包全 404，
 *      误判成又一次暂存并本地补发（拿到 403 over previously published）；实际注册表
 *      的 time 字段是 18:03:16–18:04:02（传播延迟 1.5–2.5 分钟）。
 *
 * 所以：看到「版本不在册」要**轮询等待**（默认最长 5 分钟、每 5 秒一次），
 * 只有到了超时仍查不到，才判定发布失败，并提示检查 NPM_TOKEN 是否 Automation 类型。
 *
 * 用法：
 *   node scripts/verify-published.mjs                 # 核验五个包当前 package.json 版本
 *   node scripts/verify-published.mjs charts          # 只核验指定包（charts / business-ui / ui / chat）
 *   node scripts/verify-published.mjs @wil-works/evoke-charts 2.1.1
 * 环境变量：
 *   VERIFY_TIMEOUT_MS  最长等待毫秒数（默认 300000 = 5 分钟）
 *   VERIFY_INTERVAL_MS 轮询间隔毫秒数（默认 5000）
 * 退出码：全部 latest 指向本地版本 → 0；超时 → 1
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..')

const SHORT = {
  'evoke-charts': 'charts',
  'evoke-business-ui': 'business-ui',
  'evoke-ui': 'ui',
  'evoke-chat': 'chat',
  'evoke-agent': 'agent',
}
const DIRS = {
  charts: 'evoke-charts',
  'business-ui': 'evoke-business-ui',
  ui: 'evoke-ui',
  chat: 'evoke-chat',
  agent: 'evoke-agent',
}

function localVersion(dir) {
  return JSON.parse(readFileSync(join(repoRoot, 'packages', dir, 'package.json'), 'utf8')).version
}

function normalizeScoped(pkg) {
  // 只替换 scope 后面那一个斜杠：@wil-works/evoke-charts → @wil-works%2fevoke-charts
  return pkg.replace('/', '%2f')
}

async function fetchJson(url) {
  // 用常规 packument（application/json）：install-v1 精简版不含 time 字段，
  // 而 time 是判断「真发布 vs 传播延迟」的关键证据（见文件头事故 2）
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) return null
  return res.json()
}

async function fetchOne(pkg, version, timeoutMs, intervalMs) {
  const started = Date.now()
  const url = `https://registry.npmjs.org/${normalizeScoped(pkg)}`
  let last = null
  let polls = 0
  for (;;) {
    polls += 1
    let doc = null
    try {
      doc = await fetchJson(url)
    } catch (err) {
      last = `请求失败：${err.message}`
    }
    if (doc) {
      const latest = doc['dist-tags']?.latest ?? '(无 dist-tags)'
      const hasVersion = Boolean(doc.versions?.[version])
      const time = doc.time?.[version] ?? '(无 time)'
      if (hasVersion && latest === version) {
        return { ok: true, latest, time, polls, elapsed: Date.now() - started }
      }
      last = hasVersion
        ? `版本已在册但 dist-tags.latest=${latest}（等待其指向 ${version}）`
        : `版本 ${version} 尚不在册（latest=${latest}）`
    }
    if (Date.now() - started >= timeoutMs) {
      return { ok: false, latest: null, time: null, polls, elapsed: Date.now() - started, last }
    }
    await sleep(intervalMs)
  }
}

const timeoutMs = Number(process.env.VERIFY_TIMEOUT_MS || 300000)
const intervalMs = Number(process.env.VERIFY_INTERVAL_MS || 5000)

/** 包名或短名都能解析成本地目录（publish.yml 传完整包名，命令行习惯传短名） */
function dirForArg(arg) {
  if (DIRS[arg]) return DIRS[arg]
  const tail = arg.startsWith('@') ? arg.split('/').pop() : arg
  return DIRS[tail] ?? (Object.values(DIRS).includes(tail) ? tail : null)
}

let targets
const args = process.argv.slice(2)
if (args.length === 0) {
  targets = Object.values(DIRS).map((dir) => ({
    pkg: `@wil-works/${dir}`,
    version: localVersion(dir),
  }))
} else if (args.length === 1) {
  const dir = dirForArg(args[0])
  if (!dir) {
    console.error(`未知包：${args[0]}`)
    process.exit(2)
  }
  targets = [{ pkg: `@wil-works/${dir}`, version: localVersion(dir) }]
} else if (args.length === 2 && args[0].startsWith('@')) {
  targets = [{ pkg: args[0], version: args[1] }]
} else {
  console.error('用法：node scripts/verify-published.mjs [charts|business-ui|ui|chat|agent | @wil-works/<pkg> | @scope/pkg version]')
  process.exit(2)
}

console.log(`── npm 注册表核验（最长等待 ${Math.round(timeoutMs / 1000)}s，每 ${Math.round(intervalMs / 1000)}s 轮询）──`)
const results = []
for (const t of targets) {
  const r = await fetchOne(t.pkg, t.version, timeoutMs, intervalMs)
  results.push({ ...t, ...r })
  const tag = SHORT[t.pkg.split('/').pop()] ?? t.pkg
  if (r.ok) {
    console.log(`  ✓ ${tag}@${t.version}：latest 一致（${r.polls} 次轮询，耗时 ${(r.elapsed / 1000).toFixed(1)}s，注册表 time=${r.time}）`)
  } else {
    console.log(`  ✗ ${tag}@${t.version}：${r.last}（${r.polls} 次轮询，耗时 ${(r.elapsed / 1000).toFixed(1)}s）`)
  }
}
console.log('─────────────────────────────────────────────────────')

const failed = results.filter((r) => !r.ok)
if (failed.length > 0) {
  console.error('\n发布核验未通过：')
  for (const f of failed) {
    console.error(`  ✗ ${f.pkg}@${f.version}：${f.last}`)
  }
  console.error(
    '\n请先确认令牌是否为 Automation（bypass 2FA）类型——无旁路的令牌发布会进「暂存」，' +
    'CI 日志仍会打 Published。不要在这种状态下改版本号重发；' +
    '用 `npm stage list` / `npm stage reject <stage-id>` 清理暂存后再发。',
  )
  process.exit(1)
}
console.log('\n✓ 全部包的注册表 latest 与本地版本一致')
