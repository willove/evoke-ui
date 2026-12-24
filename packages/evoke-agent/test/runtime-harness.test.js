import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { loadCatalog, validateRuntimeConfig, REPO_ROOT } from '../src/core.mjs'
import {
  HARNESS_THEMES,
  parseHarnessQuery,
  resolveChartTypeOverride,
  resolveSkeletonProps,
  skeletonIdFromPath,
} from '../../../examples/evoke-agent-runtime/src/harness.js'
import { chartFixtures } from '../../../examples/evoke-agent-runtime/src/chart-fixtures.js'
import {
  chartTypeBrowserSamples,
  chartTypeUnitOnly,
} from '../../../examples/evoke-agent-runtime/src/chart-type-matrix.js'

const catalog = loadCatalog(REPO_ROOT)
const HARNESS_DIR = join(REPO_ROOT, 'examples/evoke-agent-runtime')
const chartRecipeIds = catalog.recipes
  .filter(({ recipe }) => recipe.skeleton.includes('/evoke-charts/'))
  .map(({ recipe }) => recipe.id)
  .sort()
const BUSINESS_RECIPES = [
  'audit-log',
  'dashboard-overview',
  'kpi-card',
  'order-approval',
  'progress-ring',
  'ranking',
  'settings-form',
  'step-form',
  'trend-widget',
  'workspace-board',
  'workspace-detail',
  'workspace-list',
]
const UI_RECIPES = ['case-showcase', 'product-landing']

describe('harness 协议与骨架入口解析', () => {
  it('解析 recipe / state / theme，缺省与非法主题回落', () => {
    expect(parseHarnessQuery('?recipe=workspace-list&state=empty&theme=dark')).toEqual({
      recipeId: 'workspace-list',
      state: 'empty',
      theme: 'dark',
    })
    expect(parseHarnessQuery('')).toEqual({ recipeId: '', state: 'default', theme: 'light' })
    expect(parseHarnessQuery('?recipe=trend-panel&theme=sepia')).toEqual({
      recipeId: 'trend-panel',
      state: 'default',
      theme: 'light',
    })
    expect(parseHarnessQuery('?recipe=trend-panel&chartType=area')).toEqual({
      recipeId: 'trend-panel',
      state: 'default',
      theme: 'light',
      chartType: 'area',
    })
    expect(HARNESS_THEMES).toEqual(['light', 'dark'])
  })

  it('按骨架声明选择 state 或 initialState，不伪造没有入口的骨架', () => {
    expect(resolveSkeletonProps({ props: { state: { type: String } } }, 'loading')).toEqual({ state: 'loading' })
    expect(resolveSkeletonProps({ props: { initialState: { type: String } } }, 'empty')).toEqual({ initialState: 'empty' })
    expect(resolveSkeletonProps({ props: ['state', 'title'] }, 'error')).toEqual({ state: 'error' })
    expect(resolveSkeletonProps({ props: { title: String } }, 'default')).toEqual({})
    expect(resolveSkeletonProps({}, 'default')).toEqual({})
    expect(skeletonIdFromPath('../../../packages/evoke-business-ui/contracts/skeletons/workspace-list.vue')).toBe('workspace-list')
    // 只有声明了 chartType 的图表骨架才接受 URL 覆盖图型
    expect(resolveChartTypeOverride({ props: { chartType: String, labels: Array } }, 'area')).toEqual({ chartType: 'area' })
    expect(resolveChartTypeOverride({ props: { title: String } }, 'area')).toEqual({})
    expect(resolveChartTypeOverride({ props: { chartType: String } }, '')).toEqual({})
  })

  it('harness 存在且通过 Vite glob 发现全部骨架，不维护手写映射表', () => {
    expect(existsSync(join(HARNESS_DIR, 'package.json'))).toBe(true)
    expect(existsSync(join(HARNESS_DIR, 'vite.config.js'))).toBe(true)
    const source = readFileSync(join(HARNESS_DIR, 'src/skeletons.js'), 'utf8')
    expect(source).toContain("import.meta.glob('../../../packages/*/contracts/skeletons/*.vue'")
    expect(source).toContain('{ eager: true }')
  })
})

describe('配方与骨架一一对应', () => {
  it('32 个配方都能按 id 找到同名骨架，且没有孤立骨架', () => {
    const discovered = new Set()
    for (const pkg of ['evoke-business-ui', 'evoke-charts', 'evoke-ui']) {
      const dir = join(REPO_ROOT, 'packages', pkg, 'contracts/skeletons')
      for (const file of readdirSync(dir).filter((name) => name.endsWith('.vue'))) {
        discovered.add(basename(file, '.vue'))
      }
    }
    const recipeIds = catalog.recipes.map(({ recipe }) => recipe.id).sort()
    expect(recipeIds).toHaveLength(32)
    expect([...discovered].sort()).toEqual(recipeIds)
    for (const { recipe } of catalog.recipes) {
      expect(recipe.skeleton, `${recipe.id} 缺少 skeleton`).toBeTruthy()
      expect(basename(recipe.skeleton, '.vue')).toBe(recipe.id)
      expect(existsSync(join(REPO_ROOT, recipe.skeleton))).toBe(true)
    }
  })

  it('12 个业务配方均声明合法 runtime，states 覆盖 stateMatrix 全状态', () => {
    expect(BUSINESS_RECIPES).toHaveLength(12)
    for (const id of BUSINESS_RECIPES) {
      const entry = catalog.recipes.find(({ recipe }) => recipe.id === id)
      expect(entry, `未找到配方 ${id}`).toBeTruthy()
      const runtime = entry.recipe.verification?.runtime
      expect(runtime, `${id} 缺少 verification.runtime`).toBeTruthy()
      expect(validateRuntimeConfig(runtime, { file: entry.recipe.skeleton }), `${id} runtime 契约非法`).toEqual([])
      const declared = (entry.recipe.stateMatrix || []).map((item) => item.state)
      expect(runtime.states, `${id} 的 runtime.states 未覆盖 stateMatrix`).toEqual(expect.arrayContaining(declared))
      expect(declared, `${id} 的 runtime.states 不应含 stateMatrix 之外的状态`).toEqual(expect.arrayContaining(runtime.states))
      expect(runtime.defaultState).toBe('default')
      expect(runtime.colorSchemes).toEqual(expect.arrayContaining(['light', 'dark']))
      expect(runtime.url).toContain(`recipe=${id}`)
      expect(runtime.url).toContain('{state}')
      expect(runtime.url).toContain('{theme}')
    }
  })

  it('12 个业务骨架都提供 state 或 initialState 入口', () => {
    for (const id of BUSINESS_RECIPES) {
      const source = readFileSync(join(REPO_ROOT, 'packages/evoke-business-ui/contracts/skeletons', `${id}.vue`), 'utf8')
      expect(source, `${id} 缺少状态入口`).toMatch(/\b(state|initialState):\s*\{\s*type:\s*String/)
    }
  })

  it('业务配方的默认态断言包含横向溢出检查，图表骨架验证画布真实绘制', () => {
    // workspace-list 挂件区改为可选纯数值 KPI（骨架默认不含图表），不再强制 canvasPainted
    const withCanvas = ['dashboard-overview', 'kpi-card', 'order-approval', 'ranking', 'trend-widget', 'workspace-board']
    for (const id of BUSINESS_RECIPES) {
      const entry = catalog.recipes.find(({ recipe }) => recipe.id === id)
      const defaults = entry.recipe.verification.runtime.stateAssertions.default
      expect(defaults.some((item) => item.type === 'noHorizontalOverflow'), `${id} 默认态缺少 noHorizontalOverflow`).toBe(true)
      if (withCanvas.includes(id)) {
        expect(defaults.some((item) => item.type === 'canvasPainted'), `${id} 默认态缺少 canvasPainted`).toBe(true)
      }
    }
  })
})

describe('官网配方 runtime 契约与状态入口', () => {
  it('2 个官网配方均声明合法 runtime，覆盖四态、明暗与桌面/移动视口', () => {
    expect(UI_RECIPES).toHaveLength(2)
    for (const id of UI_RECIPES) {
      const entry = catalog.recipes.find(({ recipe }) => recipe.id === id)
      expect(entry, `未找到配方 ${id}`).toBeTruthy()
      const runtime = entry.recipe.verification?.runtime
      expect(runtime, `${id} 缺少 verification.runtime`).toBeTruthy()
      expect(validateRuntimeConfig(runtime, { file: entry.recipe.skeleton }), `${id} runtime 契约非法`).toEqual([])
      const declared = entry.recipe.stateMatrix.map((item) => item.state).sort()
      expect([...runtime.states].sort(), `${id} runtime.states 未覆盖 stateMatrix`).toEqual(declared)
      expect(runtime.defaultState).toBe('default')
      expect(runtime.colorSchemes).toEqual(expect.arrayContaining(['light', 'dark']))
      expect(runtime.url).toContain(`recipe=${id}`)
      expect(runtime.url).toContain('{state}')
      expect(runtime.url).toContain('{theme}')
      const viewports = Object.fromEntries(runtime.viewports.map((vp) => [vp.name, vp]))
      expect(viewports.desktop).toMatchObject({ width: 1440, height: 900 })
      expect(viewports.mobile).toMatchObject({ width: 390, height: 844 })
    }
  })

  it('官网骨架提供 initialState 入口与真实状态分支，不以隐藏整页代替 loading/error', () => {
    for (const id of UI_RECIPES) {
      const source = readFileSync(join(REPO_ROOT, 'packages/evoke-ui/contracts/skeletons', `${id}.vue`), 'utf8')
      expect(source, `${id} 缺少 initialState 入口`).toMatch(/\binitialState:\s*\{\s*type:\s*String/)
      expect(source, `${id} 缺少根状态属性`).toContain(':data-state="state"')
      expect(source, `${id} 缺少 aria-busy`).toContain(':aria-busy="state === \'loading\' ? \'true\' : \'false\'"')
      expect(source, `${id} 缺少 loading 真实占位`).toContain('正在加载')
      expect(source, `${id} 缺少 empty 主操作`).toContain('刷新内容')
      expect(source, `${id} 缺少 error 重试`).toContain('重新加载')
      expect(source, `${id} 应保留页头与页脚`).toMatch(/<EvNavbar[\s\S]*<EvFooter/)
      const runtime = catalog.recipes.find(({ recipe }) => recipe.id === id).recipe.verification.runtime
      expect(runtime.stateAssertions.loading.some((item) => item.type === 'count' && item.target.includes('skeleton')), `${id} loading 未断言占位`).toBe(true)
      expect(runtime.stateAssertions.empty.some((item) => item.type === 'visible' && item.target?.name === '刷新内容'), `${id} empty 未断言主操作`).toBe(true)
      expect(runtime.stateAssertions.error.some((item) => item.type === 'visible' && item.target?.name === '重新加载'), `${id} error 未断言重试`).toBe(true)
    }
  })

  it('官网默认态断言覆盖标题/主体边界、区块上下顺序、主导航/FAQ/CTA 与横向溢出', () => {
    for (const id of UI_RECIPES) {
      const runtime = catalog.recipes.find(({ recipe }) => recipe.id === id).recipe.verification.runtime
      const defaults = runtime.stateAssertions.default
      expect(defaults.some((item) => item.type === 'sameLeftEdge'), `${id} 缺少标题/主体左边界断言`).toBe(true)
      expect(defaults.filter((item) => item.type === 'above').length, `${id} 缺少区块顺序断言`).toBeGreaterThanOrEqual(3)
      expect(defaults.some((item) => item.type === 'visible' && item.target === '.ev-navbar'), `${id} 缺少主导航可见断言`).toBe(true)
      expect(defaults.some((item) => item.type === 'noHorizontalOverflow'), `${id} 缺少横向溢出断言`).toBe(true)
      expect(defaults.some((item) => item.type === 'noPageError'), `${id} 缺少 pageerror 断言`).toBe(true)
      expect(defaults.some((item) => item.type === 'noConsoleError'), `${id} 缺少 console.error 断言`).toBe(true)
      const names = runtime.interactions.map((item) => item.name)
      expect(names).toEqual(expect.arrayContaining(['keyboard-focus-order', 'retry-recovers', 'empty-refresh']))
    }
    const landing = catalog.recipes.find(({ recipe }) => recipe.id === 'product-landing').recipe.verification.runtime
    expect(landing.interactions.some((item) => item.name === 'faq-toggle')).toBe(true)
    const showcase = catalog.recipes.find(({ recipe }) => recipe.id === 'case-showcase').recipe.verification.runtime
    expect(showcase.interactions.some((item) => item.name === 'case-card-focus')).toBe(true)
  })
})

describe('图表配方 runtime 契约、固定夹具与浏览器抽测矩阵', () => {
  it('18 个图表配方均声明合法 runtime，覆盖 stateMatrix 全状态与明暗主题', () => {
    expect(chartRecipeIds).toHaveLength(18)
    for (const id of chartRecipeIds) {
      const entry = catalog.recipes.find(({ recipe }) => recipe.id === id)
      const runtime = entry.recipe.verification?.runtime
      expect(runtime, `${id} 缺少 verification.runtime`).toBeTruthy()
      expect(validateRuntimeConfig(runtime, { file: entry.recipe.skeleton }), `${id} runtime 非法`).toEqual([])
      const declared = entry.recipe.stateMatrix.map((item) => item.state)
      expect(runtime.states, `${id} states 与 stateMatrix 不一致`).toEqual(expect.arrayContaining(declared))
      expect(declared).toEqual(expect.arrayContaining(runtime.states))
      expect(runtime.defaultState).toBe('default')
      expect(runtime.colorSchemes).toEqual(expect.arrayContaining(['light', 'dark']))
    }
  })

  it('每个图表配方默认态断言真实绘制，loading/empty/error 不画空坐标轴并保留高度与标题', () => {
    for (const id of chartRecipeIds) {
      const runtime = catalog.recipes.find(({ recipe }) => recipe.id === id).recipe.verification.runtime
      const panel = `.${id}`
      const defaults = runtime.stateAssertions.default
      expect(defaults.some((item) => item.type === 'canvasPainted'), `${id} 默认态缺少 canvasPainted`).toBe(true)
      expect(defaults.some((item) => item.type === 'minHeight' && item.target.includes('__chart')), `${id} 默认态缺少图表高度断言`).toBe(true)
      expect(defaults.some((item) => item.type === 'attribute' && item.name === 'aria-label'), `${id} 缺少 aria-label 断言`).toBe(true)
      for (const state of ['loading', 'empty', 'error']) {
        const assertions = runtime.stateAssertions[state]
        expect(assertions.some((item) => item.type === 'hidden' && String(item.target).includes('canvas')), `${id} ${state} 未断言不绘制画布`).toBe(true)
        expect(assertions.some((item) => item.type === 'minHeight' && item.target === `${panel}__state`), `${id} ${state} 缺少状态区高度断言`).toBe(true)
        expect(assertions.some((item) => item.type === 'text' && item.target === `${panel}__title` && item.equals), `${id} ${state} 未断言标题保留`).toBe(true)
      }
      expect(runtime.interactions.some((item) => item.name === 'keyboard-tooltip'), `${id} 缺少键盘巡历 tooltip 交互`).toBe(true)
      expect(runtime.interactions.some((item) => item.name === 'retry-emits' && item.state === 'error'), `${id} 缺少错误重试交互`).toBe(true)
    }
  })

  it('固定数据夹具与 18 个图表骨架 props 对齐，且不写进配方文件', () => {
    expect(Object.keys(chartFixtures).sort()).toEqual(chartRecipeIds)
    for (const id of chartRecipeIds) {
      const fixture = chartFixtures[id]
      expect(Object.keys(fixture).length, `${id} 夹具为空`).toBeGreaterThan(1)
      const skeletonSource = readFileSync(join(REPO_ROOT, 'packages/evoke-charts/contracts/skeletons', `${id}.vue`), 'utf8')
      const propsBlock = skeletonSource.match(/defineProps\(\{([\s\S]*?)\n\}\)/)?.[1] || ''
      const propNames = new Set([...propsBlock.matchAll(/^\s{2}([a-zA-Z_]\w*):\s*\{/gm)].map((match) => match[1]))
      expect(propNames.size, `${id} 未解析到 props`).toBeGreaterThan(2)
      for (const key of Object.keys(fixture)) {
        expect(propNames.has(key), `${id} 夹具字段 ${key} 未在骨架 props 声明`).toBe(true)
      }
      const recipeSource = readFileSync(join(REPO_ROOT, 'packages/evoke-charts/contracts/recipes', `${id}.json`), 'utf8')
      expect(recipeSource.includes('chartFixtures'), `${id} 配方不应携带夹具数据`).toBe(false)
    }
  })

  it('32 图型由默认配方、浏览器抽测矩阵与单测依据三类无重叠覆盖', () => {
    const registry = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/evoke-charts/contracts/chart-types.json'), 'utf8'))
    const allTypes = registry.types.map((item) => item.id).sort()
    expect(allTypes).toHaveLength(32)
    const defaultTypes = new Set(
      chartRecipeIds.map((id) => catalog.recipes.find(({ recipe }) => recipe.id === id).recipe.chartSelection.defaultType),
    )
    expect(defaultTypes.size).toBe(18)
    const sampleTypes = new Set()
    for (const sample of chartTypeBrowserSamples) {
      const entry = catalog.recipes.find(({ recipe }) => recipe.id === sample.recipe)
      expect(entry, `抽测矩阵引用了未知配方 ${sample.recipe}`).toBeTruthy()
      expect(entry.recipe.chartSelection.allowedTypes, `${sample.recipe} 未允许 ${sample.type}`).toContain(sample.type)
      expect(sample.type, `${sample.recipe} 的默认图型应走配方 runtime`).not.toBe(entry.recipe.chartSelection.defaultType)
      sampleTypes.add(sample.type)
    }
    const unitOnlyTypes = new Set()
    for (const item of chartTypeUnitOnly) {
      expect(item.type, `单测依据 ${item.type} 应属于某个配方的 allowedTypes`).toBeTruthy()
      expect(chartRecipeIds.some((id) => (
        catalog.recipes.find(({ recipe }) => recipe.id === id).recipe.chartSelection.allowedTypes.includes(item.type)
      )), `${item.type} 未被任何图表配方 allowedTypes 引用`).toBe(true)
      expect(item.reason.length, `${item.type} 缺少单测覆盖依据`).toBeGreaterThan(10)
      unitOnlyTypes.add(item.type)
    }
    const covered = [...new Set([...defaultTypes, ...sampleTypes, ...unitOnlyTypes])].sort()
    expect(covered).toEqual(allTypes)
    expect(defaultTypes.size + sampleTypes.size + unitOnlyTypes.size).toBe(32)
    expect(sampleTypes.size).toBe(13)
    expect(unitOnlyTypes.size).toBe(1)
  })
})
