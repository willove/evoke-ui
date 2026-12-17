import { expect, test } from '@playwright/test'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createPlan,
  loadCatalog,
  scaffoldFromPlan,
  verifyRuntime,
  REPO_ROOT,
} from '../packages/evoke-agent/src/core.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const BIN = resolve(REPO_ROOT, 'packages/evoke-agent/bin/evoke-agent.mjs')
const catalog = loadCatalog(REPO_ROOT)

function fixtureHtml() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Evoke Runtime Fixture</title>
  <style>
    html, body { margin: 0; max-width: 100%; font-family: sans-serif; }
    [hidden] { display: none !important; }
    .item { padding: 4px; }
  </style>
</head>
<body>
  <main id="app">
    <h1 id="title">Runtime Fixture</h1>
    <p id="status">初始化</p>
    <button id="open" type="button" aria-expanded="false">打开详情</button>
    <section id="panel" hidden><p>详情内容</p></section>
    <label for="name">名称</label><input id="name" />
    <button id="save" type="button">保存</button>
    <span id="saved">未保存</span>
    <div class="item">A</div><div class="item">B</div>
    <canvas id="chart" width="120" height="60"></canvas>
    <div id="left-a" style="margin-left: 24px">左对齐 A</div>
    <div id="left-b" style="margin-left: 24px">左对齐 B</div>
    <div id="left-off" style="margin-left: 60px">偏移 C</div>
    <div id="top-a">上</div><div id="top-b">下</div>
  </main>
  <script>
    const params = new URLSearchParams(location.search)
    const state = params.get('state') || 'default'
    const theme = params.get('theme') || 'light'
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document.body.dataset.state = state
    document.body.dataset.viewport = String(window.innerWidth)
    const status = document.getElementById('status')
    if (state === 'empty') status.textContent = '暂无数据'
    else if (state === 'loading') status.textContent = '正在加载'
    else if (state === 'error') status.textContent = '加载失败，请重试'
    else status.textContent = '默认内容'

    const panel = document.getElementById('panel')
    const open = document.getElementById('open')
    open.addEventListener('click', () => {
      panel.hidden = false
      open.setAttribute('aria-expanded', 'true')
    })
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        panel.hidden = true
        open.setAttribute('aria-expanded', 'false')
      }
    })
    document.getElementById('save').addEventListener('click', () => {
      document.getElementById('saved').textContent = '已保存 ' + document.getElementById('name').value
    })
    const ctx = document.getElementById('chart').getContext('2d')
    if (state === 'canvas') {
      ctx.fillStyle = '#175DFF'
      ctx.fillRect(8, 8, 40, 40)
    }
    if (state === 'overflow') {
      const wide = document.createElement('div')
      wide.style.width = '2000px'
      wide.style.height = '8px'
      document.body.appendChild(wide)
    }
    if (state === 'crash') {
      setTimeout(() => { throw new Error('fixture page crash') }, 0)
    }
    if (state === 'console-error') console.error('fixture console failure')
    const ready = () => document.body.setAttribute('data-ready', 'true')
    if (state === 'late') setTimeout(ready, 160)
    else ready()
  </script>
</body>
</html>`
}

let server
let baseUrl

test.beforeAll(async () => {
  server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(fixtureHtml())
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

test.afterAll(async () => {
  await new Promise((done) => server.close(done))
})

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

const passConfig = () => ({
  url: '/fixture?state={state}&theme={theme}&viewport={viewport}',
  ready: 'body[data-ready]',
  states: ['default', 'empty', 'loading', 'error'],
  defaultState: 'default',
  colorSchemes: ['light', 'dark'],
  viewports: [
    { name: 'desktop', width: 800, height: 600 },
    { name: 'mobile', width: 390, height: 800 },
  ],
  stateAssertions: {
    default: [
      { type: 'visible', target: '#title' },
      { type: 'text', target: '#status', equals: '默认内容' },
      { type: 'count', target: '.item', equals: 2 },
    ],
    empty: [{ type: 'text', target: '#status', contains: '暂无数据' }],
    loading: [{ type: 'text', target: '#status', equals: '正在加载' }],
    error: [{ type: 'text', target: '#status', contains: '加载失败' }],
  },
  interactions: [
    {
      name: 'open-and-save',
      steps: [
        { type: 'click', target: { role: 'button', name: '打开详情' } },
        { type: 'fill', target: { label: '名称' }, value: '新名称' },
        { type: 'click', target: { selector: '#save' } },
      ],
      assertions: [
        { type: 'visible', target: '#panel' },
        { type: 'attribute', target: { role: 'button', name: '打开详情' }, name: 'aria-expanded', value: 'true' },
        { type: 'text', target: '#saved', equals: '已保存 新名称' },
      ],
    },
    {
      name: 'escape-close',
      steps: [
        { type: 'focus', target: '#open' },
        { type: 'click', target: '#open' },
        { type: 'press', key: 'Escape' },
      ],
      assertions: [
        { type: 'hidden', target: '#panel' },
        { type: 'attribute', target: '#open', name: 'aria-expanded', value: 'false' },
      ],
    },
    {
      name: 'mobile-dark-empty',
      state: 'empty',
      theme: 'dark',
      viewport: 'mobile',
      assertions: [
        { type: 'attribute', target: 'html', name: 'data-theme', value: 'dark' },
        { type: 'attribute', target: 'body', name: 'data-viewport', value: '390' },
        { type: 'noHorizontalOverflow' },
      ],
    },
  ],
})

test.describe('Runtime runner：真实 Chromium 页面', () => {
  test('按默认态全主题×视口、其余态首组合展开并执行受控交互', async () => {
    const report = await verifyRuntime({ config: passConfig(), baseUrl, cwd: REPO_ROOT, requireComplete: true })
    expect(report.ok, JSON.stringify(report.diagnostics, null, 2)).toBe(true)
    expect(report.summary.runtime).toBe('passed')
    expect(report.summary.complete).toBe(true)
    expect(report.summary.cases).toEqual({ planned: 10, passed: 10, failed: 0, skipped: 0 })
    expect(report.cases.map((item) => item.name)).toEqual([
      'state:default/light/desktop',
      'state:default/light/mobile',
      'state:default/dark/desktop',
      'state:default/dark/mobile',
      'state:empty/light/desktop',
      'state:loading/light/desktop',
      'state:error/light/desktop',
      'interaction:open-and-save',
      'interaction:escape-close',
      'interaction:mobile-dark-empty',
    ])
    expect(report.cases.every((item) => item.status === 'passed' && item.elapsedMs >= 0)).toBe(true)
    const emptyCases = report.cases.filter((item) => item.kind === 'state' && item.state === 'empty')
    expect(emptyCases).toHaveLength(1)
    expect(emptyCases[0]).toMatchObject({ theme: 'light', viewport: 'desktop' })
  })

  test('断言失败、横向溢出与 ready 超时返回结构化诊断，并可保存失败截图', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'evoke-runtime-artifacts-'))
    const report = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      artifactsDir: dir,
      config: {
        url: '/fixture?state=overflow',
        ready: '#never-ready',
        stateAssertions: { default: [{ type: 'text', target: '#status', equals: '不会出现' }] },
      },
    })
    expect(report.ok).toBe(false)
    expect(report.summary.runtime).toBe('failed')
    expect(report.diagnostics.some((item) => item.rule === 'runtime-ready')).toBe(true)
    expect(report.artifacts?.length).toBe(1)
    expect(report.cases[0].errors).toBeGreaterThan(0)

    const overflow = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture?state=overflow',
        states: ['overflow'],
        stateAssertions: { overflow: [{ type: 'noHorizontalOverflow' }] },
      },
    })
    expect(overflow.ok).toBe(false)
    expect(overflow.diagnostics.some((item) => item.rule === 'runtime-assertion' && item.message.includes('noHorizontalOverflow'))).toBe(true)
  })

  test('自动捕获 pageerror 与 console.error，canvas 断言验证真实像素', async () => {
    const crash = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: { url: '/fixture?state=crash', states: ['crash'] },
    })
    expect(crash.ok).toBe(false)
    expect(crash.diagnostics.some((item) => item.rule === 'runtime-page-error' && item.message.includes('fixture page crash'))).toBe(true)

    const consoleError = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: { url: '/fixture?state=console-error', states: ['console-error'] },
    })
    expect(consoleError.ok).toBe(false)
    expect(consoleError.diagnostics.some((item) => item.rule === 'runtime-console-error')).toBe(true)

    const ignored = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: { url: '/fixture?state=console-error', states: ['console-error'], allowedConsoleErrors: ['fixture console failure'] },
    })
    expect(ignored.ok, JSON.stringify(ignored.diagnostics)).toBe(true)

    const canvas = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture?state=canvas',
        states: ['canvas'],
        stateAssertions: { canvas: [{ type: 'canvasPainted', target: '#chart' }] },
      },
    })
    expect(canvas.ok, JSON.stringify(canvas.diagnostics)).toBe(true)
  })

  test('focused 断言验证键盘焦点与归还；widthUnchanged 拦截宽度变化与缺失目标', async () => {
    const pass = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture',
        states: ['default'],
        interactions: [{
          name: 'keyboard-open-close-keeps-focus',
          steps: [
            { type: 'focus', target: '#open' },
            { type: 'press', key: 'Enter' },
            { type: 'press', key: 'Escape' },
          ],
          assertions: [
            { type: 'hidden', target: '#panel' },
            { type: 'focused', target: '#open' },
            { type: 'widthUnchanged', target: '#app' },
          ],
        }],
      },
      requireComplete: true,
    })
    expect(pass.ok, JSON.stringify(pass.diagnostics, null, 2)).toBe(true)
    expect(pass.summary.complete).toBe(true)

    const fail = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture',
        states: ['default'],
        interactions: [{
          name: 'focus-wrong-and-missing-width',
          steps: [
            { type: 'focus', target: '#save' },
            { type: 'click', target: '#open' },
          ],
          assertions: [
            { type: 'focused', target: '#saved' },
            { type: 'widthUnchanged', target: '#never-existed' },
          ],
        }],
      },
    })
    expect(fail.ok).toBe(false)
    expect(fail.diagnostics.some((item) => item.rule === 'runtime-assertion' && item.message.includes('focused'))).toBe(true)
    expect(fail.diagnostics.some((item) => item.rule === 'runtime-assertion' && item.message.includes('widthUnchanged'))).toBe(true)
  })

  test('click / hover 支持像素与百分比坐标，text notContains 验证内容消失', async () => {
    const pass = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture',
        states: ['default'],
        interactions: [{
          name: 'positioned-click-and-not-contains',
          steps: [
            { type: 'hover', target: '#open', position: { x: '50%', y: '50%' } },
            { type: 'click', target: '#open', position: { x: 20, y: 10 } },
            { type: 'click', target: '#save', position: { x: '50%', y: '50%' } },
          ],
          assertions: [
            { type: 'visible', target: '#panel' },
            { type: 'text', target: '#status', notContains: '正在加载' },
            { type: 'minHeight', target: '#open', min: 10 },
          ],
        }],
      },
      requireComplete: true,
    })
    expect(pass.ok, JSON.stringify(pass.diagnostics, null, 2)).toBe(true)

    const fail = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture',
        states: ['default'],
        stateAssertions: {
          default: [
            { type: 'text', target: '#status', notContains: '默认内容' },
            { type: 'minHeight', target: '#open', min: 500 },
          ],
        },
      },
    })
    expect(fail.ok).toBe(false)
    expect(fail.diagnostics.some((item) => item.rule === 'runtime-assertion' && item.message.includes('文本不包含'))).toBe(true)
    expect(fail.diagnostics.some((item) => item.rule === 'runtime-assertion' && item.message.includes('minHeight'))).toBe(true)
  })

  test('sameLeftEdge 验证标题与主体左边界对齐；above 验证渲染后的区块顺序', async () => {
    const pass = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture',
        states: ['default'],
        stateAssertions: {
          default: [
            { type: 'sameLeftEdge', target: '#left-a', with: '#left-b' },
            { type: 'above', target: '#top-a', with: '#top-b' },
          ],
        },
      },
      requireComplete: true,
    })
    expect(pass.ok, JSON.stringify(pass.diagnostics, null, 2)).toBe(true)
    expect(pass.summary.complete).toBe(true)

    const fail = await verifyRuntime({
      baseUrl,
      cwd: REPO_ROOT,
      config: {
        url: '/fixture',
        states: ['default'],
        stateAssertions: {
          default: [
            { type: 'sameLeftEdge', target: '#left-a', with: '#left-off' },
            { type: 'above', target: '#top-b', with: '#top-a' },
          ],
        },
      },
    })
    expect(fail.ok).toBe(false)
    const messages = fail.diagnostics.map((item) => `${item.message} ${item.actual || ''}`).join('\n')
    expect(messages).toContain('sameLeftEdge')
    expect(messages).toMatch(/左边缘/)
    expect(messages).toContain('above')
    expect(messages).toContain('位于 with 之前')
  })

  test('缺失 Playwright 与不可达 URL 分别给出 runtime-unavailable / runtime-navigation', async () => {
    const unavailable = await verifyRuntime({ config: {}, baseUrl, playwright: null })
    expect(unavailable.ok).toBe(false)
    expect(unavailable.summary.runtime).toBe('failed')
    expect(unavailable.diagnostics[0].rule).toBe('runtime-unavailable')

    const navigation = await verifyRuntime({
      config: {},
      baseUrl: 'http://127.0.0.1:1',
      cwd: REPO_ROOT,
      playwright: undefined,
    })
    expect(navigation.ok).toBe(false)
    expect(navigation.diagnostics.some((item) => item.rule === 'runtime-navigation')).toBe(true)
  })

  test('verify --runtime --require-complete 通过；page-only 强制完整验收会失败', async () => {
    // 用临时 catalog 去掉官网配方 runtime，验证 --runtime + --url 为未声明页面补充夹具验收
    const catalogRoot = mkdtempSync(join(tmpdir(), 'evoke-runtime-cli-catalog-'))
    const contracts = join(catalogRoot, 'packages', 'evoke-ui', 'contracts')
    mkdirSync(dirname(contracts), { recursive: true })
    cpSync(join(REPO_ROOT, 'packages', 'evoke-ui', 'contracts'), contracts, { recursive: true })
    const recipeFile = join(contracts, 'recipes', 'product-landing.json')
    const recipe = JSON.parse(readFileSync(recipeFile, 'utf8'))
    delete recipe.verification.runtime
    writeFileSync(recipeFile, JSON.stringify(recipe, null, 2))
    const tempCatalog = loadCatalog(catalogRoot)

    const dir = mkdtempSync(join(tmpdir(), 'evoke-runtime-cli-'))
    const landing = tempCatalog.recipes.find(({ recipe: item }) => item.id === 'product-landing')
    const plan = createPlan(tempCatalog, 'product-landing', {
      intent: '展示产品价值主张并引导试用',
      dataShape: Object.fromEntries(Object.keys(landing.recipe.dataShape).map((key) => [key, `${key} fixture`])),
    }).plan
    const planFile = join(dir, 'plan.json')
    const pageFile = join(dir, 'Landing.vue')
    writeFileSync(planFile, JSON.stringify(plan, null, 2))
    expect(scaffoldFromPlan(tempCatalog, plan, pageFile, { root: dir }).ok).toBe(true)

    const result = await runNode([
      BIN, '--root', catalogRoot, 'verify', 'Landing.vue', '--plan', 'plan.json',
      '--runtime', '--base-url', baseUrl, '--url', '/fixture?state=default&theme=light',
      '--require-complete', '--json',
    ], { cwd: dir })
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0)
    const report = JSON.parse(result.stdout)
    expect(report.ok).toBe(true)
    expect(report.summary.scope).toBe('plan+page+runtime')
    expect(report.summary.static).toBe('passed')
    expect(report.summary.runtime).toBe('passed')
    expect(report.summary.visual).toBe('not-requested')
    expect(report.summary.complete).toBe(true)
    expect(report.summary.unchecked).toEqual([])
    expect(report.summary.cases).toEqual({ planned: 1, passed: 1, failed: 0, skipped: 0 })
    expect(report.cases[0].url).toContain('/fixture?state=default&theme=light')

    const incomplete = await runNode([BIN, '--root', catalogRoot, 'verify', 'Landing.vue', '--require-complete', '--json'], { cwd: dir })
    expect(incomplete.status).toBe(1)
    const incompleteReport = JSON.parse(incomplete.stdout)
    expect(incompleteReport.ok).toBe(false)
    expect(incompleteReport.summary.complete).toBe(false)
    expect(incompleteReport.diagnostics.some((item) => item.rule === 'runtime-incomplete')).toBe(true)
  })

  test('安装态副本动态解析消费方 Playwright 并跑通真实页面', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'evoke-runtime-installed-'))
    const installedAgent = join(dir, 'node_modules', '@wil-works', 'evoke-agent')
    mkdirSync(installedAgent, { recursive: true })
    for (const part of ['bin', 'src', 'package.json']) {
      cpSync(join(REPO_ROOT, 'packages', 'evoke-agent', part), join(installedAgent, part), { recursive: true })
    }
    for (const pkg of ['evoke-charts', 'evoke-business-ui', 'evoke-ui']) {
      const target = join(dir, 'node_modules', '@wil-works', pkg)
      mkdirSync(target, { recursive: true })
      cpSync(join(REPO_ROOT, 'packages', pkg, 'contracts'), join(target, 'contracts'), { recursive: true })
      cpSync(join(REPO_ROOT, 'packages', pkg, 'package.json'), join(target, 'package.json'))
    }
    const recipeFile = join(dir, 'node_modules', '@wil-works', 'evoke-charts', 'contracts', 'recipes', 'trend-panel.json')
    const recipe = JSON.parse(readFileSync(recipeFile, 'utf8'))
    recipe.verification.runtime = {
      url: '/fixture?state={state}&theme={theme}',
      states: ['default'],
      stateAssertions: { default: [{ type: 'text', target: '#status', equals: '默认内容' }] },
    }
    writeFileSync(recipeFile, JSON.stringify(recipe, null, 2))
    symlinkSync(resolve(REPO_ROOT, 'node_modules', '@playwright'), join(dir, 'node_modules', '@playwright'), 'dir')
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'runtime-consumer', private: true, type: 'module' }))

    const installedBin = join(installedAgent, 'bin', 'evoke-agent.mjs')
    const result = await runNode([
      installedBin, 'runtime', '--recipe', 'trend-panel',
      '--base-url', baseUrl, '--require-complete', '--json',
    ], { cwd: dir })
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0)
    const report = JSON.parse(result.stdout)
    expect(report.ok).toBe(true)
    expect(report.summary.scope).toBe('recipe-runtime')
    expect(report.summary.recipe).toBe('trend-panel')
    expect(report.summary.complete).toBe(true)
    expect(report.summary.cases).toEqual({ planned: 1, passed: 1, failed: 0, skipped: 0 })
  })

  test('--runtime-file 给未声明 runtime 的页面补充验收契约并执行', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'evoke-runtime-file-'))
    const plan = createPlan(catalog, 'trend-panel', {
      intent: '展示趋势',
      dataShape: { labels: 'Array<string>', series: 'Array<{ name, data }>' },
      content: { chartType: 'line', chartRationale: '时间序列选 line' },
    }).plan
    writeFileSync(join(dir, 'plan.json'), JSON.stringify(plan, null, 2))
    expect(scaffoldFromPlan(catalog, plan, join(dir, 'Trend.vue'), { root: dir }).ok).toBe(true)
    writeFileSync(join(dir, 'runtime.json'), JSON.stringify({
      url: '/fixture?state={state}',
      states: ['empty'],
      stateAssertions: { empty: [{ type: 'text', target: '#status', equals: '暂无数据' }] },
    }))
    const ok = await runNode([
      BIN, '--root', REPO_ROOT, 'verify', 'Trend.vue', '--plan', 'plan.json',
      '--runtime-file', 'runtime.json', '--base-url', baseUrl, '--require-complete', '--json',
    ], { cwd: dir })
    expect(ok.status, `${ok.stdout}\n${ok.stderr}`).toBe(0)
    expect(JSON.parse(ok.stdout).summary.complete).toBe(true)
  })
})
