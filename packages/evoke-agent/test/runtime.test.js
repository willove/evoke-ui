import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { spawn } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createPlan,
  loadCatalog,
  scaffoldFromPlan,
  validateRecipeContract,
  validateRuntimeConfig,
  verifyRecipeRuntime,
  verifyRuntime,
  REPO_ROOT,
} from '../src/core.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const BIN = resolve(HERE, '../bin/evoke-agent.mjs')
const catalog = loadCatalog(REPO_ROOT)

// 无浏览器依赖的契约/范围/缺失声明用例；真实 Chromium 用例在 runtime/engine.spec.mjs（test:agent-runtime）
function runNode(args, { cwd = REPO_ROOT, env = process.env } = {}) {
  return new Promise((resolveRun) => {
    const child = spawn(process.execPath, args, { cwd, env })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.on('close', (status) => resolveRun({ status, stdout, stderr }))
  })
}

/** 复制某包 contracts 到临时 catalog 根并移除指定配方的 runtime，验证“未声明 runtime”路径 */
function catalogWithoutRuntime(pkgDir, recipeId, mutateRecipe) {
  const root = mkdtempSync(join(tmpdir(), 'evoke-runtime-catalog-'))
  const contracts = join(root, 'packages', pkgDir, 'contracts')
  mkdirSync(dirname(contracts), { recursive: true })
  cpSync(join(REPO_ROOT, 'packages', pkgDir, 'contracts'), contracts, { recursive: true })
  const recipeFile = join(contracts, 'recipes', `${recipeId}.json`)
  const recipe = JSON.parse(readFileSync(recipeFile, 'utf8'))
  if (mutateRecipe) mutateRecipe(recipe)
  else delete recipe.verification.runtime
  writeFileSync(recipeFile, JSON.stringify(recipe, null, 2))
  return root
}

describe('runtime 契约校验（无浏览器依赖）', () => {
  it('合法契约无诊断，覆盖占位符、受控动作与断言', () => {
    const config = {
      url: '/fixture?state={state}&theme={theme}&viewport={viewport}',
      ready: 'body[data-ready]',
      states: ['default', 'empty'],
      defaultState: 'default',
      colorSchemes: ['light', 'dark'],
      viewports: [
        { name: 'desktop', width: 800, height: 600 },
        { name: 'mobile', width: 390, height: 800 },
      ],
      stateAssertions: {
        default: [
          { type: 'sameLeftEdge', target: '#title', with: '#status' },
          { type: 'above', target: '#title', with: '#status' },
        ],
      },
    }
    expect(validateRuntimeConfig(config)).toEqual([])
  })

  it('拒绝未知字段、未知动作/断言与非法 viewport，并给出 runtime-config', () => {
    const diagnostics = validateRuntimeConfig({
      url: '/x',
      extra: true,
      states: ['default', 'default'],
      colorSchemes: ['sepia'],
      viewports: [{ name: 'bad', width: 0, height: 10 }],
      interactions: [{
        name: 'bad',
        state: 'missing',
        steps: [{ type: 'evaluate', target: '#x' }],
        assertions: [{ type: 'script', code: 'alert(1)' }],
      }],
    })
    const messages = diagnostics.map((item) => item.message).join('\n')
    expect(diagnostics.length).toBeGreaterThanOrEqual(7)
    expect(messages).toMatch(/未知字段/)
    expect(messages).toMatch(/不得重复/)
    expect(messages).toMatch(/sepia/)
    expect(messages).toMatch(/未知 action.type/)
    expect(messages).toMatch(/未知 assertion.type/)
    expect(diagnostics.every((item) => item.rule === 'runtime-config')).toBe(true)
  })

  it('click / hover 的 position、text.notContains 与布局断言受校验约束', () => {
    const ok = validateRuntimeConfig({
      interactions: [{
        name: 'ok',
        steps: [
          { type: 'click', target: '.ev-chart__canvas', position: { x: '50%', y: 12 } },
          { type: 'hover', target: '.ev-chart__canvas', position: { x: 0, y: 0 } },
        ],
        assertions: [
          { type: 'text', target: '.ev-chart__tooltip', notContains: '乙' },
          { type: 'minHeight', target: '.ev-chart', min: 200 },
          { type: 'sameLeftEdge', target: '#title', with: '#status' },
          { type: 'above', target: '#title', with: '#status' },
        ],
      }],
    })
    expect(ok).toEqual([])
    const badHeight = validateRuntimeConfig({ stateAssertions: { default: [{ type: 'minHeight', target: '#x', min: -1 }] } })
    expect(badHeight.some((item) => item.message.includes('minHeight 断言需要非负数字 min'))).toBe(true)

    const diagnostics = validateRuntimeConfig({
      interactions: [{
        name: 'bad',
        steps: [
          { type: 'click', target: 'canvas', position: { x: -1, y: '50' } },
          { type: 'press', key: 'Enter', position: { x: 1, y: 1 } },
          { type: 'hover', target: 'canvas', position: { x: 1 } },
        ],
        assertions: [
          { type: 'text', target: '#a', contains: 'a', notContains: 'b' },
          { type: 'sameLeftEdge', target: '#a' },
          { type: 'above', target: '#a', with: { selector: '#b', extra: 1 } },
        ],
      }],
    })
    const messages = diagnostics.map((item) => item.message).join('\n')
    expect(messages).toMatch(/坐标必须是非负数字/)
    expect(messages).toMatch(/press 不支持 position/)
    expect(messages).toMatch(/position 缺少坐标/)
    expect(messages).toMatch(/equals \/ contains \/ notContains 只能三选一/)
    expect(messages).toMatch(/sameLeftEdge 断言需要 with 目标/)
    expect(messages).toMatch(/target 含未知字段 extra/)
  })

  it('配方契约校验会拦截非法的 verification.runtime', () => {
    const entry = catalog.recipes.find((item) => item.recipe.id === 'trend-panel')
    const recipe = structuredClone(entry.recipe)
    recipe.verification.runtime = { url: '/x', states: ['default'], interactions: [{ name: 'bad', steps: [{ type: 'eval' }] }] }
    const diagnostics = validateRecipeContract({ recipe, pkg: entry.pkg }, REPO_ROOT)
    expect(diagnostics.some((item) => item.rule === 'runtime-config' && item.message.includes('未知 action.type'))).toBe(true)
  })
})

describe('runtime 缺失依赖与缺失声明（无浏览器依赖）', () => {
  it('缺失 Playwright 时给出 runtime-unavailable，不尝试启动浏览器', async () => {
    const unavailable = await verifyRuntime({ config: {}, baseUrl: 'http://127.0.0.1:1', playwright: null })
    expect(unavailable.ok).toBe(false)
    expect(unavailable.summary.runtime).toBe('failed')
    expect(unavailable.diagnostics[0].rule).toBe('runtime-unavailable')
  })

  it('配方未声明 verification.runtime 时明确失败，不暗中跳过', async () => {
    const stripped = structuredClone(catalog)
    const entry = stripped.recipes.find(({ recipe }) => recipe.id === 'product-landing')
    delete entry.recipe.verification.runtime
    const report = await verifyRecipeRuntime(stripped, 'product-landing', { requireComplete: true })
    expect(report.ok).toBe(false)
    expect(report.summary.complete).toBe(false)
    expect(report.diagnostics.some((item) => item.rule === 'runtime-config' && item.message.includes('未声明 verification.runtime'))).toBe(true)
  })

  it('runtime --recipe 缺少声明时退出 1', async () => {
    const catalogRoot = catalogWithoutRuntime('evoke-ui', 'product-landing')
    const missing = await runNode([BIN, '--root', catalogRoot, 'runtime', '--recipe', 'product-landing', '--base-url', 'http://127.0.0.1:1', '--json'])
    expect(missing.status).toBe(1)
    const report = JSON.parse(missing.stdout)
    expect(report.diagnostics[0].rule).toBe('runtime-config')
    expect(report.diagnostics[0].message).toContain('未声明 verification.runtime')
  })
})

describe('Runtime CLI 范围与降级（无浏览器依赖）', () => {
  it('配方声明了 runtime 但未请求时标为 skipped/incomplete；--require-complete 阻断交付', async () => {
    const catalogRoot = catalogWithoutRuntime('evoke-charts', 'trend-panel', (recipe) => {
      recipe.verification.runtime = { url: '/fixture?state=default', states: ['default'] }
    })
    const tempCatalog = loadCatalog(catalogRoot)
    const dir = mkdtempSync(join(tmpdir(), 'evoke-runtime-skip-'))
    const plan = createPlan(tempCatalog, 'trend-panel', {
      intent: '展示趋势',
      dataShape: { labels: 'Array<string>', series: 'Array<{ name, data }>' },
      content: { chartType: 'line', chartRationale: '时间序列选 line' },
    }).plan
    writeFileSync(join(dir, 'plan.json'), JSON.stringify(plan, null, 2))
    expect(scaffoldFromPlan(tempCatalog, plan, join(dir, 'Trend.vue'), { root: dir }).ok).toBe(true)

    const relaxed = await runNode([BIN, '--root', catalogRoot, 'verify', 'Trend.vue', '--plan', 'plan.json', '--json'], { cwd: dir })
    expect(relaxed.status, `${relaxed.stdout}\n${relaxed.stderr}`).toBe(0)
    const relaxedReport = JSON.parse(relaxed.stdout)
    expect(relaxedReport.ok).toBe(true)
    expect(relaxedReport.summary.runtime).toBe('skipped')
    expect(relaxedReport.summary.complete).toBe(false)
    expect(relaxedReport.summary.unchecked).toContain('runtime')

    const strict = await runNode([BIN, '--root', catalogRoot, 'verify', 'Trend.vue', '--plan', 'plan.json', '--require-complete', '--json'], { cwd: dir })
    expect(strict.status).toBe(1)
    const strictReport = JSON.parse(strict.stdout)
    expect(strictReport.ok).toBe(false)
    expect(strictReport.summary.runtime).toBe('skipped')
    expect(strictReport.diagnostics.some((item) => item.rule === 'runtime-incomplete' && item.message.includes('runtime'))).toBe(true)
  })

  it('--runtime-file 非法配置直接报 runtime-config，不启动浏览器', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'evoke-runtime-file-bad-'))
    const plan = createPlan(catalog, 'trend-panel', {
      intent: '展示趋势',
      dataShape: { labels: 'Array<string>', series: 'Array<{ name, data }>' },
      content: { chartType: 'line', chartRationale: '时间序列选 line' },
    }).plan
    writeFileSync(join(dir, 'plan.json'), JSON.stringify(plan, null, 2))
    expect(scaffoldFromPlan(catalog, plan, join(dir, 'Trend.vue'), { root: dir }).ok).toBe(true)
    writeFileSync(join(dir, 'bad-runtime.json'), JSON.stringify({ interactions: [{ name: 'bad', steps: [{ type: 'eval', code: '1' }] }] }))
    const bad = await runNode([
      BIN, '--root', REPO_ROOT, 'verify', 'Trend.vue', '--plan', 'plan.json', '--runtime-file', 'bad-runtime.json', '--json',
    ], { cwd: dir })
    expect(bad.status).toBe(1)
    const badReport = JSON.parse(bad.stdout)
    expect(badReport.diagnostics[0].rule).toBe('runtime-config')
    expect(badReport.summary.cases.planned).toBe(0)
  })
})
