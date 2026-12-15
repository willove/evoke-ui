import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  auditRecipes,
  buildManifest,
  checkManifest,
  RECIPE_AUDIT_PATH,
  validateRecipeContract,
  writeRecipeAudit,
  createPlan,
  getRecipeEntry,
  loadCatalog,
  scaffoldFromPlan,
  searchRecipes,
  validateAllRecipeContracts,
  validateChartPackage,
  validatePlan,
  verifyRecipeFiles,
  REPO_ROOT,
} from '../lib/core.mjs'

const CLI = resolve(REPO_ROOT, 'tools/agent/cli.mjs')
const catalog = loadCatalog(REPO_ROOT)

function runCli(args, cwd = REPO_ROOT) {
  return spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' })
}

function tempDir() {
  return mkdtempSync(join(tmpdir(), 'evoke-agent-'))
}

const listTask = {
  intent: '一屏管理会员，支持状态筛选、批量启用与查看详情',
  dataShape: {
    rows: 'Array<{ id, name, status, statusLabel, owner, dept, balance }>',
    columns: 'Array<{ prop, label }>',
    selection: 'Array<id>',
    currentId: 'string',
    total: 'number',
  },
  states: ['default', 'loading', 'empty', 'error'],
  content: { title: '会员台账' },
}

const trendTask = {
  intent: '展示近 12 个月营收与成本走势，识别增长拐点',
  dataShape: {
    labels: 'Array<string>（2026-01 至 2026-12）',
    series: 'Array<{ name, data }>：营收、成本',
  },
  content: { chartType: 'line', chartRationale: '连续月度时间序列，选 line' },
}

describe('agent 契约目录', () => {
  it('发现 business-ui 与 charts 两个包的配方', () => {
    expect(catalog.packages.map((pkg) => pkg.id)).toEqual(['business-ui', 'charts', 'ui'])
    expect(catalog.recipes.length).toBe(32)
    const businessRecipes = catalog.recipes.filter((entry) => entry.pkg.id === 'business-ui')
    expect(businessRecipes.length).toBe(12)
    expect(getRecipeEntry(catalog, 'workspace-list')).toBeTruthy()
    const trend = getRecipeEntry(catalog, 'trend-panel')
    expect(trend.pkg.id).toBe('charts')
    expect(trend.recipe.chartSelection.allowedTypes).toContain('line')
  })

  it('图表注册表覆盖 CHART_TYPES 全部 32 个图型且无多余项', () => {
    const source = readFileSync(resolve(REPO_ROOT, 'packages/evoke-charts/src/schema.js'), 'utf8')
    const block = /const CHART_TYPES = \[([\s\S]*?)\]/.exec(source)
    expect(block, 'schema.js 中应有 CHART_TYPES 枚举').toBeTruthy()
    const schemaTypes = [...block[1].matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]).sort()
    const registry = getRecipeEntry(catalog, 'trend-panel').pkg.registry
    const registered = registry.types.map((item) => item.id).sort()
    expect(registered).toEqual(schemaTypes)
    expect(registered.length).toBe(32)
    for (const type of registry.types) {
      for (const alt of type.alternatives) {
        expect(registered, `${type.id} 的替代图型 ${alt} 不存在`).toContain(alt)
      }
    }
  })

  it('图表选型矩阵的候选图型全部合法且覆盖 32 种图型', () => {
    const pkg = getRecipeEntry(catalog, 'trend-panel').pkg
    const valid = new Set(pkg.registry.types.map((item) => item.id))
    const chosen = new Set()
    for (const group of pkg.selection.groups) {
      expect(group.options.length).toBeGreaterThan(0)
      for (const option of group.options) {
        expect(valid.has(option.type), `选型矩阵出现未知图型 ${option.type}`).toBe(true)
        chosen.add(option.type)
      }
    }
    expect([...chosen].sort()).toEqual([...valid].sort())
    const recipeCoverage = new Set(
      pkg.recipes.flatMap((recipe) => recipe.chartSelection?.allowedTypes || []),
    )
    expect([...recipeCoverage].sort()).toEqual([...valid].sort())
  })

  it('所有配方契约与骨架通过校验', () => {
    const report = validateAllRecipeContracts(catalog)
    expect(report.diagnostics).toEqual([])
    expect(report.ok).toBe(true)
  })

  it('图表注册表/选型矩阵/配方图型引用通过专项契约校验', () => {
    const chartsPkg = getRecipeEntry(catalog, 'trend-panel').pkg
    expect(validateChartPackage(chartsPkg)).toEqual([])
    const broken = {
      ...chartsPkg,
      selection: {
        groups: [{ id: 'bad', question: '选错图型', options: [{ type: 'donut-typo', when: '拼错名字' }] }],
      },
    }
    const diagnostics = validateChartPackage(broken)
    expect(diagnostics.some((item) => item.rule === 'chart-selection')).toBe(true)
    expect(diagnostics.some((item) => item.message.includes('donut-typo'))).toBe(true)
  })

  it('manifest 与当前契约同步', () => {
    expect(checkManifest(catalog).ok).toBe(true)
    const manifest = buildManifest(catalog)
    const charts = manifest.packages.find((pkg) => pkg.id === 'charts')
    expect(charts.counts.registryItems).toBe(32)
    expect(charts.recipes.map((recipe) => recipe.id)).toContain('trend-panel')
  })

  it('配方治理审计在当前时点无告警，并能识别陈旧配方与覆盖缺口', () => {
    const fresh = auditRecipes(catalog, { now: new Date('2026-12-15T00:00:00Z'), maxAgeDays: 180 })
    expect(fresh.ok).toBe(true)
    expect(fresh.summary.stale).toBe(0)
    expect(fresh.summary.missingSkeleton).toBe(0)
    expect(fresh.summary.warnings).toBe(0)
    expect(fresh.diagnostics).toEqual([])
    const chartsCoverage = fresh.coverage.find((item) => item.package === 'charts')
    expect(chartsCoverage.coverageRatio).toBe(1)
    const businessCoverage = fresh.coverage.find((item) => item.package === 'business-ui')
    expect(businessCoverage.coverageRatio).toBeGreaterThanOrEqual(0.67)
    expect(businessCoverage.coveredByRecipes).toBeGreaterThanOrEqual(32)
    expect(businessCoverage.recipeCoverageRatio).toBeGreaterThan(businessCoverage.coverageRatio - 0.55)

    const later = auditRecipes(catalog, { now: new Date('2027-12-15T00:00:00Z'), maxAgeDays: 180 })
    expect(later.ok).toBe(true)
    expect(later.summary.stale).toBe(32)
    expect(later.diagnostics.filter((item) => item.rule === 'recipe-stale').length).toBe(32)
    for (const item of later.diagnostics) {
      expect(item.severity).toBe('warning')
      expect(item.fix).toBeTruthy()
    }
  })

  it('配方元数据校验能拦住缺骨架、过期日期、非法状态与废弃缺替代', () => {
    const entry = getRecipeEntry(catalog, 'workspace-list')
    const missingSkeleton = validateRecipeContract({ ...entry, recipe: { ...entry.recipe, skeleton: undefined } }, REPO_ROOT, catalog)
    expect(missingSkeleton.some((item) => item.rule === 'recipe-skeleton')).toBe(true)

    const badDate = validateRecipeContract({ ...entry, recipe: { ...entry.recipe, updatedAt: '2026/12/15' } }, REPO_ROOT, catalog)
    expect(badDate.some((item) => item.message.includes('updatedAt'))).toBe(true)

    const badStatus = validateRecipeContract({ ...entry, recipe: { ...entry.recipe, status: 'legacy' } }, REPO_ROOT, catalog)
    expect(badStatus.some((item) => item.message.includes('status'))).toBe(true)

    const deprecatedNoReplacement = validateRecipeContract({
      ...entry,
      recipe: { ...entry.recipe, status: 'deprecated' },
    }, REPO_ROOT, catalog)
    expect(deprecatedNoReplacement.some((item) => item.message.includes('replacedBy'))).toBe(true)

    const deprecatedUnknown = validateRecipeContract({
      ...entry,
      recipe: { ...entry.recipe, status: 'deprecated', replacedBy: 'not-a-recipe' },
    }, REPO_ROOT, catalog)
    expect(deprecatedUnknown.some((item) => item.message.includes('replacedBy'))).toBe(true)

    const wrongSkeleton = validateRecipeContract({
      ...entry,
      recipe: {
        ...entry.recipe,
        skeleton: 'packages/evoke-business-ui/contracts/skeletons/workspace-detail.vue',
      },
    }, REPO_ROOT, catalog)
    expect(wrongSkeleton.some((item) => item.rule === 'recipe-skeleton' && item.message.includes('不一致'))).toBe(true)
  })

  it('审计报告可写出且包含逐配方元数据', () => {
    const dir = tempDir()
    const report = auditRecipes(catalog, { now: new Date('2026-12-15T00:00:00Z') })
    const file = writeRecipeAudit(report, { root: dir })
    expect(file.endsWith(RECIPE_AUDIT_PATH)).toBe(true)
    const saved = JSON.parse(readFileSync(file, 'utf8'))
    expect(saved.summary.recipes).toBe(32)
    expect(saved.recipes.find((item) => item.id === 'step-form')).toMatchObject({
      package: 'business-ui',
      status: 'reference',
      updatedAt: '2026-12-15',
      stale: false,
    })
    expect(saved.recipes.find((item) => item.id === 'order-approval').skeleton).toContain('order-approval.vue')
  })

  it('CLI 审计命令在当前时点通过，未来时点报告陈旧但退出码仍为 0', () => {
    const current = runCli(['recipes', 'audit', '--json', '--now', '2026-12-15'])
    expect(current.status, current.stderr).toBe(0)
    const currentReport = JSON.parse(current.stdout)
    expect(currentReport.ok).toBe(true)
    expect(currentReport.summary.stale).toBe(0)
    expect(currentReport.summary.recipes).toBe(32)

    const future = runCli(['recipes', 'audit', '--json', '--now', '2027-12-15'])
    expect(future.status, future.stderr).toBe(0)
    const futureReport = JSON.parse(future.stdout)
    expect(futureReport.ok).toBe(true)
    expect(futureReport.summary.stale).toBe(32)
  })

  it('按意图检索能命中列表工作台与趋势图卡', () => {
    const listIds = searchRecipes(catalog, '列表 批量 筛选').map((entry) => entry.recipe.id)
    expect(listIds[0]).toBe('workspace-list')
    const trendIds = searchRecipes(catalog, '趋势 时间序列').map((entry) => entry.recipe.id)
    expect(trendIds).toEqual(expect.arrayContaining(['trend-panel', 'trend-widget']))
  })
})

describe('plan 校验', () => {
  it('合法任务生成完整计划并通过复验', () => {
    const result = createPlan(catalog, 'workspace-list', listTask)
    expect(result.ok).toBe(true)
    expect(result.plan.recipe).toBe('workspace-list')
    expect(result.plan.task.states).toEqual(['default', 'loading', 'empty', 'error'])
    expect(result.plan.steps.length).toBeGreaterThanOrEqual(4)
    expect(validatePlan(result.plan, catalog).ok).toBe(true)
  })

  it('缺 dataShape 字段与状态时拒绝生成并给出可修复诊断', () => {
    const result = createPlan(catalog, 'workspace-list', {
      intent: '只做了半截的列表页',
      dataShape: { rows: 'Array<row>' },
      states: ['default'],
    })
    expect(result.ok).toBe(false)
    const messages = result.diagnostics.map((item) => item.message).join('\n')
    expect(messages).toContain('columns')
    expect(messages).toContain('loading')
    expect(messages).toContain('empty')
    expect(messages).toContain('error')
    for (const item of result.diagnostics) {
      expect(item.fix).toBeTruthy()
      expect(item.rule).toBeTruthy()
    }
  })

  it('图表配方校验 chartType 与 chartRationale', () => {
    const badType = createPlan(catalog, 'trend-panel', {
      ...trendTask,
      content: { chartType: 'pie', chartRationale: '想看趋势' },
    })
    expect(badType.ok).toBe(false)
    expect(badType.diagnostics.some((item) => item.rule === 'plan-chart-selection' && item.message.includes('chartType'))).toBe(true)
    const noRationale = createPlan(catalog, 'trend-panel', {
      ...trendTask,
      content: { chartType: 'line' },
    })
    expect(noRationale.ok).toBe(false)
    expect(noRationale.diagnostics.some((item) => item.message.includes('chartRationale'))).toBe(true)
  })

  it('未知配方返回明确错误', () => {
    const result = createPlan(catalog, 'not-a-recipe', listTask)
    expect(result.ok).toBe(false)
    expect(result.diagnostics[0].rule).toBe('plan-recipe')
  })
})

describe('CLI 端到端闭环', () => {
  it('business-ui 列表页：plan → verify → scaffold → verify 全通过', () => {
    const dir = tempDir()
    const taskFile = join(dir, 'task.json')
    const planFile = join(dir, 'plan.json')
    const pageFile = join(dir, 'MembersPage.vue')
    writeFileSync(taskFile, JSON.stringify(listTask, null, 2))

    const plan = runCli(['plan', '--recipe', 'workspace-list', '--task', taskFile, '--out', planFile])
    expect(plan.status, plan.stderr).toBe(0)
    expect(existsSync(planFile)).toBe(true)

    const checkPlan = runCli(['verify', '--plan', planFile, '--json'])
    expect(checkPlan.status, checkPlan.stderr).toBe(0)
    expect(JSON.parse(checkPlan.stdout).ok).toBe(true)

    const scaffold = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
    expect(scaffold.status, scaffold.stderr).toBe(0)
    const scaffoldInfo = JSON.parse(scaffold.stdout)
    expect(scaffoldInfo.ok).toBe(true)
    expect(scaffoldInfo.fills).toBeGreaterThan(0)
    expect(readFileSync(pageFile, 'utf8')).toContain('<!-- recipe: workspace-list -->')

    const checkPage = runCli(['verify', pageFile, '--plan', planFile, '--json'])
    expect(checkPage.status, checkPage.stderr).toBe(0)
    const report = JSON.parse(checkPage.stdout)
    expect(report.ok).toBe(true)
    expect(report.summary.files).toBe(1)
  })

  it('business-ui 经营总览看板：plan → scaffold → verify 全通过', () => {
    const dir = tempDir()
    const taskFile = join(dir, 'task.json')
    const planFile = join(dir, 'plan.json')
    const pageFile = join(dir, 'DashboardPage.vue')
    const task = {
      intent: '一屏看核心经营指标、趋势与渠道构成，并跟进重点客户',
      dataShape: {
        kpis: 'Array<{ label, value, unit, trend, tone? }>：成交总额 / 支付订单 / 新增会员 / 退款率',
        trend: '{ labels: string[], series: [{ name, data: number[] }] }：近 30 天成交额与目标',
        channels: '{ labels: string[], data: number[] }：线上 / 门店 / 分销',
        rows: 'Array<{ id, name, level, owner, amount, stage }>',
        columns: 'Array<{ prop, label }>',
      },
      content: { title: '经营总览' },
    }
    writeFileSync(taskFile, JSON.stringify(task, null, 2))
    const plan = runCli(['plan', '--recipe', 'dashboard-overview', '--task', taskFile, '--out', planFile])
    expect(plan.status, plan.stderr).toBe(0)
    const checkPlan = runCli(['verify', '--plan', planFile, '--json'])
    expect(checkPlan.status, checkPlan.stderr).toBe(0)
    const scaffold = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
    expect(scaffold.status, scaffold.stderr).toBe(0)
    expect(readFileSync(pageFile, 'utf8')).toContain('<!-- recipe: dashboard-overview -->')
    const checkPage = runCli(['verify', pageFile, '--plan', planFile, '--json'])
    expect(checkPage.status, checkPage.stderr).toBe(0)
    expect(JSON.parse(checkPage.stdout).ok).toBe(true)
  })

  it('business-ui 全部 12 个业务配方：plan → scaffold → verify 全通过', () => {
    const businessRecipes = catalog.recipes.filter((entry) => entry.pkg.id === 'business-ui')
    expect(businessRecipes.length).toBe(12)
    for (const entry of businessRecipes) {
      const recipe = entry.recipe
      const dataShape = Object.fromEntries(
        Object.entries(recipe.dataShape).map(([key, desc]) => [key, `示例 ${desc}`]),
      )
      const dir = tempDir()
      const taskFile = join(dir, 'task.json')
      const planFile = join(dir, 'plan.json')
      const pageFile = join(dir, `${recipe.id}.vue`)
      writeFileSync(taskFile, JSON.stringify({ intent: recipe.intent, dataShape, content: { title: recipe.title } }, null, 2))
      const plan = runCli(['plan', '--recipe', recipe.id, '--task', taskFile, '--out', planFile])
      expect(plan.status, `${recipe.id}: ${plan.stderr}`).toBe(0)
      const checkPlan = runCli(['verify', '--plan', planFile, '--json'])
      expect(checkPlan.status, `${recipe.id}: ${checkPlan.stdout}`).toBe(0)
      const scaffold = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
      expect(scaffold.status, `${recipe.id}: ${scaffold.stderr}`).toBe(0)
      const source = readFileSync(pageFile, 'utf8')
      expect(source).toContain(`<!-- recipe: ${recipe.id} -->`)
      const checkPage = runCli(['verify', pageFile, '--plan', planFile, '--json'])
      expect(checkPage.status, `${recipe.id}: ${checkPage.stdout}`).toBe(0)
      expect(JSON.parse(checkPage.stdout).ok).toBe(true)
    }
  })

  it('evoke-ui 产品落地页与客户案例页：plan → scaffold → verify 全通过', () => {
    const uiRecipes = catalog.recipes.filter((entry) => entry.pkg.id === 'ui')
    expect(uiRecipes.map((entry) => entry.recipe.id).sort()).toEqual(['case-showcase', 'product-landing'])
    for (const entry of uiRecipes) {
      const recipe = entry.recipe
      const dataShape = Object.fromEntries(
        Object.entries(recipe.dataShape).map(([key, desc]) => [key, `示例 ${desc}`]),
      )
      const dir = tempDir()
      const taskFile = join(dir, 'task.json')
      const planFile = join(dir, 'plan.json')
      const pageFile = join(dir, `${recipe.id}.vue`)
      writeFileSync(taskFile, JSON.stringify({ intent: recipe.intent, dataShape }, null, 2))
      const plan = runCli(['plan', '--recipe', recipe.id, '--task', taskFile, '--out', planFile])
      expect(plan.status, `${recipe.id}: ${plan.stderr}`).toBe(0)
      const scaffold = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
      expect(scaffold.status, scaffold.stderr).toBe(0)
      const check = runCli(['verify', pageFile, '--plan', planFile, '--json'])
      expect(check.status, `${recipe.id}: ${check.stdout}${check.stderr}`).toBe(0)
      expect(JSON.parse(check.stdout).ok).toBe(true)
    }
  })

  it('charts 趋势图卡：plan → scaffold → verify 全通过', () => {
    const dir = tempDir()
    const taskFile = join(dir, 'task.json')
    const planFile = join(dir, 'plan.json')
    const pageFile = join(dir, 'TrendPanel.vue')
    writeFileSync(taskFile, JSON.stringify(trendTask, null, 2))

    const plan = runCli(['plan', '--recipe', 'trend-panel', '--task', taskFile, '--out', planFile])
    expect(plan.status, plan.stderr).toBe(0)
    const scaffold = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
    expect(scaffold.status, scaffold.stderr).toBe(0)
    const checkPage = runCli(['verify', pageFile, '--plan', planFile, '--json'])
    expect(checkPage.status, checkPage.stderr).toBe(0)
    expect(JSON.parse(checkPage.stdout).ok).toBe(true)
  })

  it('charts 类别对比与构成占比配方：plan → scaffold → verify 全通过', () => {
    const cases = [
      {
        recipe: 'comparison-panel',
        task: {
          intent: '比较各区域销售额，找出领先区域',
          dataShape: {
            categories: 'Array<string>（华东 / 华北 / 华南）',
            series: 'Array<{ name, data }>：销售额、目标',
          },
          content: { chartType: 'horizontal-bar', chartRationale: '类目名称较长且需要按排名阅读' },
        },
      },
      {
        recipe: 'composition-panel',
        task: {
          intent: '看各渠道营收占比',
          dataShape: {
            labels: 'Array<string>（线上 / 门店 / 分销）',
            series: 'Array<{ name, data }>：营收',
          },
          content: { chartType: 'doughnut', chartRationale: '3 个互斥渠道的占比，合计为 100%' },
        },
      },
    ]
    for (const item of cases) {
      const dir = tempDir()
      const taskFile = join(dir, 'task.json')
      const planFile = join(dir, 'plan.json')
      const pageFile = join(dir, 'ChartPanel.vue')
      writeFileSync(taskFile, JSON.stringify(item.task, null, 2))
      const plan = runCli(['plan', '--recipe', item.recipe, '--task', taskFile, '--out', planFile])
      expect(plan.status, `${item.recipe}: ${plan.stderr}`).toBe(0)
      const scaffold = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
      expect(scaffold.status, scaffold.stderr).toBe(0)
      const source = readFileSync(pageFile, 'utf8')
      expect(source).toContain(`chartType: { type: String, default: '${item.task.content.chartType}' }`)
      const check = runCli(['verify', pageFile, '--plan', planFile, '--json'])
      expect(check.status, check.stderr).toBe(0)
      expect(JSON.parse(check.stdout).ok).toBe(true)
    }
  })

  it('charts 层级 / 漏斗 / KPI 状态配方：plan → scaffold → verify 全通过', () => {
    const cases = [
      {
        recipe: 'hierarchy-panel',
        task: {
          intent: '看研发成本按事业群/部门的层级拆解',
          dataShape: { treeData: 'Array<{ name, value?, children? }>：平台研发 → 基础架构 / 数据平台' },
          content: { chartType: 'treemap', chartRationale: '两级成本构成，按面积比较各分组大小' },
        },
      },
      {
        recipe: 'funnel-panel',
        task: {
          intent: '看注册转化各阶段流失情况',
          dataShape: { stages: 'Array<{ label, value }>：访问 → 注册 → 激活 → 付费' },
          content: { chartType: 'funnel', chartRationale: '阶段有明确先后顺序，看逐级转化' },
        },
      },
      {
        recipe: 'kpi-status-panel',
        task: {
          intent: '一屏看各区域季度目标达成情况',
          dataShape: { metrics: 'Array<{ name, value, target?, max?, unit? }>：营收 / 新增客户 / 续费率' },
          content: { chartType: 'bullet', chartRationale: '多个 KPI 同时带目标线，子弹图密度高于仪表盘' },
        },
      },
    ]
    for (const item of cases) {
      const dir = tempDir()
      const taskFile = join(dir, 'task.json')
      const planFile = join(dir, 'plan.json')
      const pageFile = join(dir, 'ChartPanel.vue')
      writeFileSync(taskFile, JSON.stringify(item.task, null, 2))
      const plan = runCli(['plan', '--recipe', item.recipe, '--task', taskFile, '--out', planFile])
      expect(plan.status, `${item.recipe}: ${plan.stderr}`).toBe(0)
      const scaffold = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
      expect(scaffold.status, scaffold.stderr).toBe(0)
      expect(readFileSync(pageFile, 'utf8')).toContain(`chartType: { type: String, default: '${item.task.content.chartType}' }`)
      const check = runCli(['verify', pageFile, '--plan', planFile, '--json'])
      expect(check.status, check.stderr).toBe(0)
      expect(JSON.parse(check.stdout).ok).toBe(true)
    }
  })

  it('图表页面 chartType 越权或偏离计划时被拦截', async () => {
    const dir = tempDir()
    const pageFile = join(dir, 'Trend.vue')
    const plan = createPlan(catalog, 'trend-panel', trendTask).plan
    const scaffolded = scaffoldFromPlan(catalog, plan, pageFile, { root: dir })
    expect(scaffolded.ok).toBe(true)
    const source = readFileSync(pageFile, 'utf8')
    expect(source).toContain("chartType: { type: String, default: 'line' }")

    writeFileSync(pageFile, source.replace("default: 'line'", "default: 'pie'"))
    const illegal = await verifyRecipeFiles(catalog, [pageFile], { plan })
    expect(illegal.ok).toBe(false)
    expect(illegal.diagnostics.some((item) => item.rule === 'recipe-chart-type')).toBe(true)

    writeFileSync(pageFile, source.replace("default: 'line'", "default: 'bar'"))
    const mismatch = await verifyRecipeFiles(catalog, [pageFile], { plan })
    expect(mismatch.ok).toBe(false)
    expect(mismatch.diagnostics.some((item) => item.rule === 'plan-chart-type-mismatch')).toBe(true)
  })

  it('重复 scaffold 默认拒绝覆盖，--force 才覆盖', () => {
    const dir = tempDir()
    const planFile = join(dir, 'plan.json')
    const pageFile = join(dir, 'MembersPage.vue')
    writeFileSync(planFile, JSON.stringify(createPlan(catalog, 'workspace-list', listTask).plan, null, 2))
    expect(runCli(['scaffold', '--plan', planFile, '--out', pageFile]).status).toBe(0)
    const again = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--json'])
    expect(again.status).toBe(1)
    expect(JSON.parse(again.stdout).diagnostics[0].rule).toBe('scaffold-exists')
    const forced = runCli(['scaffold', '--plan', planFile, '--out', pageFile, '--force'])
    expect(forced.status).toBe(0)
  })
})

describe('charts 配方全量覆盖', () => {
  it('18 个图表配方的默认图型计划、骨架生成与验收全部通过，且每个骨架可编译', async () => {
    const chartsPkg = catalog.packages.find((pkg) => pkg.id === 'charts')
    expect(chartsPkg.recipes.length).toBe(18)
    const covered = new Set()
    for (const recipe of chartsPkg.recipes) {
      const selection = recipe.chartSelection
      expect(selection, `${recipe.id} 缺少 chartSelection`).toBeTruthy()
      for (const type of selection.allowedTypes) covered.add(type)
      const dataShape = Object.fromEntries(
        Object.entries(recipe.dataShape).map(([key, desc]) => [key, `示例 ${desc}`]),
      )
      const planResult = createPlan(catalog, recipe.id, {
        intent: recipe.intent,
        dataShape,
        content: { chartType: selection.defaultType, chartRationale: `按 ${selection.dataShape} 数据形态选择 ${selection.defaultType}` },
      })
      expect(planResult.ok, `${recipe.id}: ${planResult.diagnostics?.map((d) => d.message).join('; ')}`).toBeTruthy()
      const dir = tempDir()
      const outFile = join(dir, `${recipe.id}.vue`)
      const scaffolded = scaffoldFromPlan(catalog, planResult.plan, outFile, { root: dir })
      expect(scaffolded.ok, `${recipe.id}: ${scaffolded.diagnostics?.map((d) => d.message).join('; ')}`).toBeTruthy()
      const source = readFileSync(outFile, 'utf8')
      expect(source).toContain(`chartType: { type: String, default: '${selection.defaultType}' }`)
      const report = await verifyRecipeFiles(catalog, [outFile], { plan: planResult.plan })
      expect(report.ok, `${recipe.id}: ${report.diagnostics.map((d) => d.message).join('; ')}`).toBeTruthy()
    }
    expect(covered.size).toBe(32)
  })
})

describe('verify 偏离拦截', () => {
  it('未声明配方的页面被 recipe-declared 拦截并输出结构化诊断', async () => {
    const dir = tempDir()
    const file = join(dir, 'FreeForm.vue')
    writeFileSync(file, '<template><div class="free-form">自由发挥</div></template>')
    const report = await verifyRecipeFiles(catalog, [file])
    expect(report.ok).toBe(false)
    const diag = report.diagnostics.find((item) => item.rule === 'recipe-declared')
    expect(diag).toBeTruthy()
    expect(diag.severity).toBe('error')
    expect(diag.expected).toContain('recipe:')
    expect(diag.fix).toContain('evoke plan')
  })

  it('声明配方但缺失必需结构组件被拦截', async () => {
    const dir = tempDir()
    const file = join(dir, 'ShellOnly.vue')
    writeFileSync(file, '<template>\n  <!-- recipe: workspace-list -->\n  <div>只有壳</div>\n</template>')
    const report = await verifyRecipeFiles(catalog, [file])
    expect(report.ok).toBe(false)
    const missing = report.diagnostics.filter((item) => item.rule === 'recipe-structure')
    expect(missing.length).toBeGreaterThan(0)
    expect(missing.some((item) => item.message.includes('EbDataWorkspace'))).toBe(true)
    expect(missing[0].fix).toContain('recipe.structure')
  })

  it('业务组件校验内核生效：骨架中混入原生 input 会被拦截', async () => {
    const dir = tempDir()
    const file = join(dir, 'MembersPage.vue')
    writeFileSync(file, readFileSync(resolve(REPO_ROOT, 'packages/evoke-business-ui/contracts/skeletons/workspace-list.vue'), 'utf8'))
    let source = readFileSync(file, 'utf8')
    source = source.replace('<template>', '<template>\n  <input type="text" />')
    writeFileSync(file, source)
    const report = await verifyRecipeFiles(catalog, [file])
    expect(report.ok).toBe(false)
    expect(report.diagnostics.some((item) => item.rule === 'raw-control')).toBe(true)
  })

  it('官网配方缺少必需区块时被 recipe-structure 拦截', async () => {
    const dir = tempDir()
    const file = join(dir, 'PartialLanding.vue')
    writeFileSync(file, `<template>
  <!-- recipe: product-landing -->
  <div><EvNavbar /><EvHero /></div>
</template>`)
    const report = await verifyRecipeFiles(catalog, [file])
    expect(report.ok).toBe(false)
    const missing = report.diagnostics.filter((item) => item.rule === 'recipe-structure')
    expect(missing.some((item) => item.message.includes('EvBento'))).toBe(true)
    expect(missing.some((item) => item.message.includes('EvFooter'))).toBe(true)
  })

  it('模板/脚本语法错误被 sfc-compile 拦截', async () => {
    const dir = tempDir()
    const file = join(dir, 'BrokenScript.vue')
    writeFileSync(file, `<template>
  <!-- recipe: trend-panel -->
  <section><EvChart :options="options" /></section>
</template>
<script setup>
const options = ;
</script>`)
    const report = await verifyRecipeFiles(catalog, [file])
    expect(report.ok).toBe(false)
    expect(report.diagnostics.some((item) => item.rule === 'sfc-compile')).toBe(true)
  })

  it('页面配方与计划不一致时给出 plan-file-mismatch', async () => {
    const dir = tempDir()
    const pageFile = join(dir, 'Trend.vue')
    writeFileSync(pageFile, readFileSync(resolve(REPO_ROOT, 'packages/evoke-charts/contracts/skeletons/trend-panel.vue'), 'utf8'))
    const report = await verifyRecipeFiles(catalog, [pageFile], { plan: { recipe: 'workspace-list' } })
    expect(report.ok).toBe(false)
    expect(report.diagnostics.some((item) => item.rule === 'plan-file-mismatch')).toBe(true)
  })
})
