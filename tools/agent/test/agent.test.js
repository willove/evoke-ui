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
      updatedAt: '2026-12-24',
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
  }, 30000)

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

describe('CumuLoop 反馈补全：AST 结构 / 条件必需 / 偏离 / 存量迁移 / 范围声明', () => {
  const skeletonSource = (id) =>
    readFileSync(resolve(REPO_ROOT, `packages/evoke-business-ui/contracts/skeletons/${id}.vue`), 'utf8')

  const settingsPage = ({ enumField = false, deviation = '' } = {}) => `<template>
  <!-- recipe: settings-form -->
  ${deviation}
  <div class="st-page">
    <eb-page-header title="个人设置" subtitle="账号资料与通知偏好" />
    <eb-section-card title="基本资料">
      <eb-form :model="profile">
        <eb-form-item label="姓名"><eb-input v-model="profile.name" /></eb-form-item>
      </eb-form>
    </eb-section-card>
  </div>
</template>
<script setup>
import { reactive } from 'vue'
const profile = reactive({${enumField ? " name: '', dept: '' " : " name: '', email: '' "}})
</script>`

  it('注释与字符串里的组件标签不算必需组件；缺必需槽位报 recipe-slot', async () => {
    const dir = tempDir()
    const commented = join(dir, 'Commented.vue')
    writeFileSync(commented, `<template>
  <!-- recipe: workspace-list -->
  <!-- <eb-data-workspace><eb-widget></eb-widget></eb-data-workspace> -->
  <div>{{ '<eb-widget>' }}</div>
</template>`)
    let report = await verifyRecipeFiles(catalog, [commented])
    expect(report.ok).toBe(false)
    const structure = report.diagnostics.filter((item) => item.rule === 'recipe-structure')
    expect(structure.some((item) => item.message.includes('EbDataWorkspace'))).toBe(true)
    // workspace-list 的挂件区与 EbWidget 已声明为可选，缺挂件不再报结构缺失；必需组件检测由 dashboard-overview 守住
    expect(structure.some((item) => item.message.includes('EbWidget'))).toBe(false)

    const requiredWidgetFile = join(dir, 'MissingRequiredWidget.vue')
    writeFileSync(requiredWidgetFile, `<template>
  <!-- recipe: dashboard-overview -->
  <eb-data-workspace :state="state" />
</template>
<script setup>const state = 'default'</script>`)
    const requiredReport = await verifyRecipeFiles(catalog, [requiredWidgetFile])
    expect(requiredReport.diagnostics.some((item) => item.rule === 'recipe-structure' && item.message.includes('EbWidget'))).toBe(true)

    // 用仍为 required 的 #filters 测缺必需槽位（#widgets 已改为可选）
    const missingSlotFile = join(dir, 'MissingSlot.vue')
    const source = skeletonSource('workspace-list').replace(
      `<template v-if="state === 'default'" #filters>`,
      `<template v-if="state === 'default'">`,
    )
    writeFileSync(missingSlotFile, source)
    report = await verifyRecipeFiles(catalog, [missingSlotFile])
    expect(report.ok).toBe(false)
    const slot = report.diagnostics.find((item) => item.rule === 'recipe-slot')
    expect(slot).toBeTruthy()
    expect(slot.message).toContain('#filters')
  })

  it('Pug 模板给出明确不支持诊断，不再误报缺组件或零组件', async () => {
    const dir = tempDir()
    const file = join(dir, 'PugPage.vue')
    writeFileSync(file, `<template lang="pug">
  <!-- recipe: workspace-list -->
  div.page
    span 你好
</template>
<style scoped>
.page { padding: var(--eb-space-3); }
</style>`)
    const report = await verifyRecipeFiles(catalog, [file])
    expect(report.ok).toBe(false)
    expect(report.diagnostics.some((item) => item.rule === 'pug-template')).toBe(true)
    expect(report.diagnostics.some((item) => ['recipe-structure', 'recipe-slot', 'no-component'].includes(item.rule))).toBe(false)
  })

  it('settings-form 无枚举字段时无需 EbSelect；缺枚举下拉可声明偏离并以 warning 放行', async () => {
    const dir = tempDir()
    const noEnum = join(dir, 'SettingsNoEnum.vue')
    writeFileSync(noEnum, settingsPage())
    let report = await verifyRecipeFiles(catalog, [noEnum])
    expect(report.ok, JSON.stringify(report.diagnostics)).toBe(true)
    expect(report.diagnostics.some((item) => item.rule === 'recipe-structure' && item.message.includes('EbSelect'))).toBe(false)

    const planResult = createPlan(catalog, 'settings-form', {
      intent: '查看资料并保存设置',
      dataShape: { profile: '{ name, email, dept }', preferences: '{ approval: boolean }' },
      states: ['default', 'loading', 'empty', 'error', 'dirty'],
      deviations: [{ component: 'select', reason: '页面没有枚举字段' }],
    })
    expect(planResult.ok, JSON.stringify(planResult.diagnostics)).toBe(true)
    expect(validatePlan(planResult.plan, catalog).ok).toBe(true)

    const withEnum = join(dir, 'SettingsWithEnum.vue')
    writeFileSync(withEnum, settingsPage({ enumField: true, deviation: '<!-- deviation: select | 页面没有枚举字段 -->' }))
    report = await verifyRecipeFiles(catalog, [withEnum], { plan: planResult.plan })
    expect(report.ok, JSON.stringify(report.diagnostics)).toBe(true)
    const warning = report.diagnostics.find((item) => item.rule === 'recipe-structure' && item.severity === 'warning')
    expect(warning).toBeTruthy()
    expect(warning.message).toContain('已声明偏离')

    // 没有偏离时必须报错
    const withoutDeviation = join(dir, 'SettingsNoDeviation.vue')
    writeFileSync(withoutDeviation, settingsPage({ enumField: true }))
    const blocked = await verifyRecipeFiles(catalog, [withoutDeviation])
    expect(blocked.ok).toBe(false)
    expect(blocked.diagnostics.some((item) => item.rule === 'recipe-structure' && item.message.includes('EbSelect'))).toBe(true)

    // plan 偏离原因必填
    const badPlan = validatePlan({ ...planResult.plan, deviations: [{ component: 'select', reason: '' }] }, catalog)
    expect(badPlan.ok).toBe(false)
    expect(badPlan.diagnostics.some((item) => item.rule === 'plan-deviation')).toBe(true)

    // 页面偏离注释原因必填
    const noReason = join(dir, 'SettingsNoReason.vue')
    writeFileSync(noReason, settingsPage({ enumField: true, deviation: '<!-- deviation: select | -->' }))
    const invalid = await verifyRecipeFiles(catalog, [noReason])
    expect(invalid.ok).toBe(false)
    expect(invalid.diagnostics.some((item) => item.rule === 'deviation-reason')).toBe(true)
  })

  it('structure.order 契约必须是正整数且同配方唯一', () => {
    const entry = getRecipeEntry(catalog, 'product-landing')
    const missing = structuredClone(entry.recipe)
    delete missing.structure[0].order
    const missingReport = validateRecipeContract({ recipe: missing, pkg: entry.pkg }, REPO_ROOT)
    expect(missingReport.some((item) => item.rule === 'recipe-contract' && item.message.includes('缺少合法的 order'))).toBe(true)

    const duplicate = structuredClone(entry.recipe)
    duplicate.structure[1].order = duplicate.structure[0].order
    const dupReport = validateRecipeContract({ recipe: duplicate, pkg: entry.pkg }, REPO_ROOT)
    expect(dupReport.some((item) => item.rule === 'recipe-contract' && item.message.includes('structure.order 重复'))).toBe(true)
  })

  it('同父容器内槽位顺序颠倒报 recipe-structure-order，偏离声明降级为 warning', async () => {
    const dir = tempDir()
    const source = skeletonSource('workspace-list')
    const widgets = source.match(/\n    <template v-if="state === 'default'" #widgets>[\s\S]*?\n    <\/template>\n/)?.[0]
    const filters = source.match(/\n    <!-- 当前视图内的高频筛选[\s\S]*?\n    <\/template>\n/)?.[0]
    expect(widgets && filters).toBeTruthy()
    const swapped = source
      .replace(widgets, '\n@@SWAP_WIDGETS@@\n')
      .replace(filters, widgets)
      .replace('\n@@SWAP_WIDGETS@@\n', filters)
    const swappedFile = join(dir, 'SwapSlots.vue')
    writeFileSync(swappedFile, swapped)

    let report = await verifyRecipeFiles(catalog, [swappedFile])
    expect(report.ok).toBe(false)
    const orderDiag = report.diagnostics.find((item) => item.rule === 'recipe-structure-order')
    expect(orderDiag).toBeTruthy()
    expect(orderDiag.severity).toBe('error')
    expect(orderDiag.line).toBeGreaterThan(1)
    expect(orderDiag.message).toContain('结构顺序不符')
    expect(orderDiag.expected).toContain('同一容器内的结构按 order 升序')
    expect(orderDiag.fix).toContain('recipe.structure')

    const deviated = swapped.replace(
      '<!-- recipe: workspace-list -->',
      '<!-- recipe: workspace-list -->\n  <!-- deviation: data-workspace | 该页面需要先展示筛选再展示挂件 -->',
    )
    const deviatedFile = join(dir, 'SwapSlotsDeviated.vue')
    writeFileSync(deviatedFile, deviated)
    report = await verifyRecipeFiles(catalog, [deviatedFile])
    const warning = report.diagnostics.find((item) => item.rule === 'recipe-structure-order')
    expect(warning).toBeTruthy()
    expect(warning.severity).toBe('warning')
    expect(warning.message).toContain('已声明偏离')
  })

  it('页面区块顺序颠倒被拦截；可选区块缺省、注释伪标签与同组件多实例不误报', async () => {
    const dir = tempDir()
    const source = readFileSync(resolve(REPO_ROOT, 'packages/evoke-ui/contracts/skeletons/product-landing.vue'), 'utf8')
    const hero = source.match(/\n    <EvHero[\s\S]*?\n    <\/EvHero>\n/)?.[0]
    const faq = source.match(/\n    <EvSection\n      id="faq"[\s\S]*?\n    <\/EvSection>\n/)?.[0]
    expect(hero && faq).toBeTruthy()
    const swapped = source
      .replace(hero, '\n@@SWAP_HERO@@\n')
      .replace(faq, hero)
      .replace('\n@@SWAP_HERO@@\n', faq)
    const swapFile = join(dir, 'HeroFaqSwap.vue')
    writeFileSync(swapFile, swapped)
    let report = await verifyRecipeFiles(catalog, [swapFile])
    expect(report.ok).toBe(false)
    expect(report.diagnostics.some((item) => item.rule === 'recipe-structure-order')).toBe(true)

    const logoSection = source.match(/\n    <EvSection v-if="[^"]+" align="center" width="default">\n      <EvLogoCloud[\s\S]*?\n    <\/EvSection>\n/)?.[0]
    expect(logoSection).toBeTruthy()
    const noLogo = join(dir, 'NoOptionalLogo.vue')
    writeFileSync(noLogo, source.replace(logoSection, '\n'))
    report = await verifyRecipeFiles(catalog, [noLogo])
    expect(report.ok, JSON.stringify(report.diagnostics)).toBe(true)

    const commented = skeletonSource('workspace-list').replace(
      '<!-- recipe: workspace-list -->',
      '<!-- recipe: workspace-list -->\n  <!-- <template #inspector></template><template #actions></template> -->',
    )
    const commentFile = join(dir, 'CommentOrder.vue')
    writeFileSync(commentFile, commented)
    report = await verifyRecipeFiles(catalog, [commentFile])
    expect(report.diagnostics.some((item) => item.rule === 'recipe-structure-order')).toBe(false)
  })

  it('adopt 从存量页面提取计划与结构缺口，产出 plan 可通过校验', async () => {
    const dir = tempDir()
    const legacyPage = join(dir, 'OldPage.vue')
    writeFileSync(legacyPage, `<template>
  <!-- recipe: workspace-list -->
  <eb-data-workspace :state="state" @retry="load">
    <template #actions><eb-button>导出</eb-button></template>
  </eb-data-workspace>
</template>
<script setup>
import { ref } from 'vue'
const state = ref('default')
const load = () => {}
</script>`)
    const planFile = join(dir, 'adopted-plan.json')
    const adopt = runCli(['adopt', legacyPage, '--out', planFile, '--json'], dir)
    expect(adopt.status, `${adopt.stdout}\n${adopt.stderr}`).toBe(0)
    const result = JSON.parse(adopt.stdout)
    expect(result.ok).toBe(true)
    expect(result.plan.recipe).toBe('workspace-list')
    expect(validatePlan(result.plan, catalog).ok).toBe(true)
    expect(result.migration.templateLanguage).toBe('html')
    // 可选 widget 缺失不计入迁移结构缺口；必需槽位（如 filters）仍照报
    expect(result.migration.missing.components).not.toContain('widget')
    expect(result.migration.missing.slots.some((item) => item.slot === 'filters')).toBe(true)
    expect(result.migration.nextSteps.length).toBeGreaterThanOrEqual(3)
    expect(existsSync(planFile)).toBe(true)
    const checkPlan = runCli(['verify', '--plan', planFile, '--json'], dir)
    expect(checkPlan.status, checkPlan.stdout).toBe(0)
  })

  it('verify 未带 plan 时 summary 显式标注已校验/未校验范围，带 plan 时 scope 为 plan+page', () => {
    const dir = tempDir()
    const pageFile = join(dir, 'Landing.vue')
    const planFile = join(dir, 'plan.json')
    // 32 个配方均声明 verification.runtime：不请求 --runtime 时标为 skipped 并列入 unchecked
    const landing = catalog.recipes.find(({ recipe }) => recipe.id === 'product-landing')
    const plan = createPlan(catalog, 'product-landing', {
      intent: '展示产品价值主张并引导试用',
      dataShape: Object.fromEntries(Object.keys(landing.recipe.dataShape).map((key) => [key, `${key} fixture`])),
    }).plan
    writeFileSync(planFile, JSON.stringify(plan, null, 2))
    expect(scaffoldFromPlan(catalog, plan, pageFile, { root: dir }).ok).toBe(true)

    const pageOnly = runCli(['verify', pageFile, '--json'], dir)
    expect(pageOnly.status, pageOnly.stdout).toBe(0)
    const pageOnlyReport = JSON.parse(pageOnly.stdout)
    expect(pageOnlyReport.summary.scope).toBe('page-only')
    expect(pageOnlyReport.summary.planValidated).toBe(false)
    expect(pageOnlyReport.summary.unchecked).toEqual(['dataShape', 'states', 'planChartSelection'])

    const full = runCli(['verify', pageFile, '--plan', planFile, '--json'], dir)
    expect(full.status, full.stdout).toBe(0)
    const fullReport = JSON.parse(full.stdout)
    expect(fullReport.summary.scope).toBe('plan+page')
    expect(fullReport.summary.planValidated).toBe(true)
    expect(fullReport.summary.runtime).toBe('skipped')
    expect(fullReport.summary.unchecked).toEqual(['runtime'])
    expect(fullReport.summary.complete).toBe(false)
  })

  it('诊断里的文件路径按被检项目目录显示，不相对仓库根输出 ../', async () => {
    const dir = tempDir()
    const pageFile = join(dir, 'Broken.vue')
    writeFileSync(pageFile, '<template>\n  <!-- recipe: workspace-list -->\n  <div>只有壳</div>\n</template>')
    const report = await verifyRecipeFiles(catalog, [pageFile], { displayRoot: dir })
    expect(report.ok).toBe(false)
    expect(report.diagnostics.every((item) => !item.file || item.file === 'Broken.vue')).toBe(true)
  })
})
