#!/usr/bin/env node
/**
 * Evoke Charts 性能基准命令（维护入口，禁止改成一次性脚本）。
 *
 * 复用 examples/evoke-agent-runtime 的 Vite harness（`bench.html`），用真实 Chromium
 * 对固定场景做「至少 5 次预热 + 多样本采样」，输出同提交可重复生成的 JSON 与 Markdown 报告。
 * 初始阶段只报告、不设预算门禁；示例：
 *
 *   pnpm bench:charts
 *   pnpm bench:charts -- --samples 10 --baseline bench/charts/baseline.json
 *   pnpm bench:charts -- --save-baseline
 *   pnpm bench:charts -- --only scatter-10k,surface3d-grid --warmup 2 --samples 5
 */
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
import { buildReport, compareWithBaseline, formatMarkdownReport } from './stats.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '../..')
const HARNESS_ROOT = join(REPO_ROOT, 'examples/evoke-agent-runtime')
const DEFAULT_BASELINE = join(HERE, 'baseline.json')
const DEFAULT_OUT_DIR = join(REPO_ROOT, 'artifacts/charts-bench')

const USAGE = `用法: node bench/charts/run.mjs [选项]

选项:
  --warmup <n>            预热次数（默认 5，至少 1 才能报告可信中位数）
  --samples <n>           记录样本数（默认 10，至少 1）
  --only <a,b>            只运行指定场景 id（逗号分隔）
  --baseline <path>       基线 JSON 路径（默认 bench/charts/baseline.json；存在则自动对照）
  --save-baseline         将本次结果写入 --baseline 路径（默认 bench/charts/baseline.json）
  --out-dir <path>        报告输出目录（默认 artifacts/charts-bench）
  --help                  显示帮助

说明：本命令当前只报告、不因性能变化返回非零；仅基准自身执行错误 / 页面报错 / 清理泄漏返回 1。`

function parseArgs(argv) {
  const options = {
    warmup: 5,
    samples: 10,
    only: null,
    baseline: DEFAULT_BASELINE,
    saveBaseline: false,
    outDir: DEFAULT_OUT_DIR,
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--') {
      // pnpm run 会把分隔符 `--` 原样传入脚本参数
      continue
    } else if (arg === '--help' || arg === '-h') {
      options.help = true
    } else if (arg === '--save-baseline') {
      options.saveBaseline = true
    } else if (arg === '--warmup' || arg === '--samples' || arg === '--only' || arg === '--baseline' || arg === '--out-dir') {
      const value = argv[++i]
      if (value === undefined || value.startsWith('--')) throw new Error(`${arg} 缺少参数值`)
      if (arg === '--warmup' || arg === '--samples') {
        const n = Number(value)
        if (!Number.isInteger(n) || n < 0 || (arg === '--samples' && n < 1)) throw new Error(`${arg} 需要非负整数（samples 至少 1）`)
        options[arg.slice(2)] = n
      } else if (arg === '--only') {
        options.only = value.split(',').map((item) => item.trim()).filter(Boolean)
        if (!options.only.length) throw new Error('--only 不能为空')
      } else if (arg === '--baseline') {
        options.baseline = resolve(process.cwd(), value)
      } else if (arg === '--out-dir') {
        options.outDir = resolve(process.cwd(), value)
      }
    } else {
      throw new Error(`未知参数：${arg}`)
    }
  }
  return options
}

function gitMeta() {
  const run = (args) => {
    try {
      return execFileSync('git', args, { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
    } catch {
      return ''
    }
  }
  const commit = run(['rev-parse', 'HEAD']) || 'unknown'
  const branch = run(['rev-parse', '--abbrev-ref', 'HEAD']) || ''
  const dirty = Boolean(run(['status', '--porcelain']))
  return { commit, branch, dirty }
}

function resolvePlaywrightVersion() {
  try {
    const require = createRequire(join(REPO_ROOT, 'package.json'))
    return require('@playwright/test/package.json').version
  } catch {
    return 'unknown'
  }
}

function buildEnvironmentMeta({ browserVersion, viewportInfo, pageEnv, options }) {
  const cpus = os.cpus()
  return {
    generatedAt: new Date().toISOString(),
    git: gitMeta(),
    node: process.version,
    os: {
      platform: process.platform,
      arch: process.arch,
      release: os.release(),
    },
    cpu: {
      model: cpus[0]?.model?.trim() || 'unknown',
      cores: cpus.length,
    },
    memory: {
      totalGb: Math.round((os.totalmem() / 1024 ** 3) * 10) / 10,
    },
    playwrightVersion: resolvePlaywrightVersion(),
    browser: {
      name: 'Chromium',
      version: browserVersion,
      userAgent: pageEnv.userAgent,
    },
    environment: {
      viewport: `${viewportInfo.width}x${viewportInfo.height}`,
      dpr: pageEnv.dpr,
      locale: 'zh-CN',
      timezone: 'Asia/Shanghai',
      reducedMotion: 'reduce',
      chartBox: `${viewportInfo.chartWidth}x${viewportInfo.chartHeight}`,
    },
    sampling: {
      warmup: options.warmup,
      samples: options.samples,
    },
    gate: {
      enforced: false,
      note: 'PR-08 初始基线阶段仅报告不设门禁；连续运行确认离散度后再设预算。',
    },
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    console.log(USAGE)
    return
  }

  let server = null
  let browser = null
  try {
    server = await createServer({
      root: HARNESS_ROOT,
      configFile: join(HARNESS_ROOT, 'vite.config.js'),
      server: { port: 0, strictPort: false, host: '127.0.0.1' },
      logLevel: 'error',
    })
    await server.listen()
    const baseUrl = server.resolvedUrls.local[0].replace(/\/$/, '')
    browser = await chromium.launch({ headless: true })
    const browserVersion = browser.version()

    // 场景清单来自页面自身（浏览器侧 scenarios.js 单一事实源）
    const probeContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
      reducedMotion: 'reduce',
      colorScheme: 'light',
    })
    const probePage = await probeContext.newPage()
    await probePage.goto(`${baseUrl}/bench.html`, { waitUntil: 'load', timeout: 30_000 })
    await probePage.waitForFunction(() => window.__chartBench?.ready === true, null, { timeout: 30_000 })
    const allMetas = await probePage.evaluate(() => window.__chartBench.describe())
    const pageEnvProbe = await probePage.evaluate(() => ({
      dpr: window.devicePixelRatio,
      userAgent: navigator.userAgent,
      chartBox: window.__chartBench.viewport,
    }))
    await probeContext.close()

    const scenarioMetas = options.only
      ? allMetas.filter((meta) => options.only.includes(meta.id))
      : allMetas
    if (options.only) {
      const missing = options.only.filter((id) => !allMetas.some((meta) => meta.id === id))
      if (missing.length) throw new Error(`未知场景 id：${missing.join(', ')}（可用：${allMetas.map((m) => m.id).join(', ')}）`)
    }

    const samplesById = {}
    const startedAt = Date.now()
    console.log(`[bench] Chromium ${browserVersion} · ${scenarioMetas.length} 场景 · 预热 ${options.warmup} + 采样 ${options.samples}`)
    for (const meta of scenarioMetas) {
      const scenarioStart = Date.now()
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 1,
        locale: 'zh-CN',
        timezoneId: 'Asia/Shanghai',
        reducedMotion: 'reduce',
        colorScheme: 'light',
      })
      const page = await context.newPage()
      const pageErrors = []
      const consoleErrors = []
      page.on('pageerror', (error) => pageErrors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text())
      })
      try {
        await page.goto(`${baseUrl}/bench.html`, { waitUntil: 'load', timeout: 30_000 })
        await page.waitForFunction(() => window.__chartBench?.ready === true, null, { timeout: 30_000 })
        const collected = []
        for (let index = 0; index < options.warmup + options.samples; index++) {
          const sample = await page.evaluate((id) => window.__chartBench.runSample(id), meta.id)
          if (sample.errors?.length) {
            throw new Error(`${meta.id} 第 ${index + 1} 次运行报错：${sample.errors.join('；')}`)
          }
          if (!sample.cleanup?.clean) {
            throw new Error(`${meta.id} 第 ${index + 1} 次运行 destroy 清理不完整：${JSON.stringify(sample.cleanup.leaks || sample.cleanup)}`)
          }
          if (index >= options.warmup) collected.push(sample)
        }
        if (pageErrors.length || consoleErrors.length) {
          throw new Error(`${meta.id} 页面错误：${[...pageErrors, ...consoleErrors].slice(0, 3).join(' | ')}`)
        }
        samplesById[meta.id] = collected
        const p50 = collected.map((item) => item.firstFrameMs).sort((a, b) => a - b)[Math.floor(collected.length / 2)]
        console.log(`[bench] ${meta.id.padEnd(18)} 完成 ${collected.length}/${options.samples} 样本，首帧 p50 ${p50.toFixed(1)}ms（${((Date.now() - scenarioStart) / 1000).toFixed(1)}s）`)
      } finally {
        await context.close()
      }
    }

    const envMeta = buildEnvironmentMeta({
      browserVersion,
      viewportInfo: {
        width: 1280,
        height: 800,
        chartWidth: pageEnvProbe.chartBox.width,
        chartHeight: pageEnvProbe.chartBox.height,
      },
      pageEnv: pageEnvProbe,
      options,
    })
    const report = buildReport({ meta: envMeta, scenarioMetas, samplesById })

    let comparison = []
    if (options.saveBaseline) {
      mkdirSync(dirname(options.baseline), { recursive: true })
      const baselineData = { schemaVersion: report.schemaVersion, meta: report.meta, scenarios: report.scenarios }
      writeFileSync(options.baseline, `${JSON.stringify(baselineData, null, 2)}\n`)
    } else if (existsSync(options.baseline)) {
      try {
        comparison = compareWithBaseline(report, JSON.parse(readFileSync(options.baseline, 'utf8')))
      } catch (error) {
        console.warn(`[bench] 忽略无法解析的基线 ${relative(REPO_ROOT, options.baseline)}：${error.message}`)
      }
    }
    report.baselineComparison = comparison

    mkdirSync(options.outDir, { recursive: true })
    const jsonPath = join(options.outDir, 'charts-bench.json')
    const mdPath = join(options.outDir, 'charts-bench.md')
    writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`)
    writeFileSync(mdPath, formatMarkdownReport(report, comparison))

    console.log('')
    console.log('| 场景 | 首帧 p50/p95 (ms) | 更新 p50/p95 (ms) | hover p95 (ms) | resize p95 (ms) | 首帧绘制调用 |')
    console.log('| --- | ---: | ---: | ---: | ---: | ---: |')
    for (const scenario of report.scenarios) {
      const pair = (summary) => (summary ? `${summary.p50.toFixed(2)} / ${summary.p95.toFixed(2)}` : '—')
      console.log(`| ${scenario.id} | ${pair(scenario.metrics.firstFrameMs)} | ${pair(scenario.metrics.updateMs)} | ${scenario.metrics.hoverMs?.p95?.toFixed(2) ?? '—'} | ${scenario.metrics.resizeMs?.p95?.toFixed(2) ?? '—'} | ${scenario.metrics.firstDrawCalls?.p50?.toFixed(0) ?? '—'} |`)
    }
    console.log('')
    for (const scenario of report.scenarios) {
      if (!scenario.cleanup.allClean) {
        console.warn(`[bench] ${scenario.id} 清理异常：${JSON.stringify(scenario.cleanup.issues)}`)
      }
    }
    console.log(`[bench] JSON：${relative(REPO_ROOT, jsonPath)}`)
    console.log(`[bench] 报告：${relative(REPO_ROOT, mdPath)}`)
    if (options.saveBaseline) console.log(`[bench] 基线已写入：${relative(REPO_ROOT, options.baseline)}`)
    else if (comparison.length) console.log(`[bench] 已与基线对照：${relative(REPO_ROOT, options.baseline)}`)
    console.log(`[bench] 总耗时 ${((Date.now() - startedAt) / 1000).toFixed(1)}s（仅报告，不设门禁）`)
  } finally {
    if (browser) await browser.close()
    if (server) await server.close()
  }
}

main().catch((error) => {
  console.error(`[bench] 失败：${error?.stack || error}`)
  process.exitCode = 1
})
