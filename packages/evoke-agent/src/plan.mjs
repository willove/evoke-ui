/**
 * 计划校验、创建与从骨架生成页面。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { makeDiagnostic, summarize } from './shared.mjs'
import { resolveRecipeAsset, getRecipeEntry } from './catalog.mjs'
import { recipeDataShapeKeys, recipeRequiredStates } from './recipes.mjs'

export function validatePlan(plan, catalog) {
  const diagnostics = []
  if (!plan || typeof plan !== 'object') {
    diagnostics.push(makeDiagnostic({ rule: 'plan-schema', file: 'plan', message: '计划不是合法 JSON 对象', fix: '用 evoke plan 生成计划，不要手写空对象' }))
    return summarize(diagnostics)
  }
  if (plan.schemaVersion !== 1) {
    diagnostics.push(makeDiagnostic({ rule: 'plan-schema', file: 'plan', message: '计划的 schemaVersion 必须为 1', fix: '用 evoke plan 重新生成' }))
  }
  const entry = getRecipeEntry(catalog, plan.recipe)
  if (!entry) {
    diagnostics.push(makeDiagnostic({ rule: 'plan-recipe', file: 'plan', message: `计划引用了不存在的配方：${plan.recipe}`, fix: '先用 evoke recipes list 查找配方 id' }))
    return summarize(diagnostics)
  }
  const { recipe } = entry
  if (plan.recipeVersion !== recipe.version) {
    diagnostics.push(makeDiagnostic({
      rule: 'plan-recipe-version',
      file: 'plan',
      message: `计划配方版本 ${plan.recipeVersion || '(缺失)'} 与当前配方 ${recipe.version} 不一致`,
      fix: '重新运行 evoke plan 生成最新计划，并对照配方变更说明',
    }))
  }
  const task = plan.task || {}
  if (typeof task.intent !== 'string' || !task.intent.trim()) {
    diagnostics.push(makeDiagnostic({
      rule: 'plan-task-intent',
      file: 'plan',
      message: '计划缺少 task.intent（一句任务意图）',
      fix: '在 task.json 写入 intent，例如「一屏管理会员，支持筛选与批量启用」',
    }))
  }
  const shape = task.dataShape
  if (!shape || typeof shape !== 'object' || Array.isArray(shape)) {
    diagnostics.push(makeDiagnostic({
      rule: 'plan-data-shape',
      file: 'plan',
      message: '计划缺少 task.dataShape 数据形态契约',
      fix: `按配方 dataShape 提供字段：${recipeDataShapeKeys(recipe).join(' / ')}`,
    }))
  } else {
    for (const key of recipeDataShapeKeys(recipe)) {
      const value = shape[key]
      if (value === undefined || value === null || value === '' || (typeof value === 'object' && Object.keys(value).length === 0)) {
        diagnostics.push(makeDiagnostic({
          rule: 'plan-data-shape',
          file: 'plan',
          message: `计划 dataShape 缺少字段 ${key}`,
          fix: `在 task.json 的 dataShape 补上 ${key}（配方类型：${recipe.dataShape[key]}）`,
        }))
      }
    }
  }
  const states = Array.isArray(task.states) ? task.states : []
  for (const state of recipeRequiredStates(recipe)) {
    if (!states.includes(state)) {
      diagnostics.push(makeDiagnostic({
        rule: 'plan-states',
        file: 'plan',
        message: `计划未覆盖状态 ${state}`,
        fix: `在 task.states 补齐 ${state}；配方要求：${recipeRequiredStates(recipe).join(', ')}`,
      }))
    }
  }
  if (recipe.chartSelection) {
    const selection = recipe.chartSelection
    const allowed = selection.allowedTypes || []
    const content = task.content || {}
    if (!content.chartType || !allowed.includes(content.chartType)) {
      diagnostics.push(makeDiagnostic({
        rule: 'plan-chart-selection',
        file: 'plan',
        message: `图表任务缺少合法的 chartType（允许：${allowed.join(' / ')}）`,
        fix: `在 task.content 写入 chartType（默认 ${selection.defaultType || allowed[0] || 'line'}）；依据见 packages/evoke-charts/contracts/selection.json`,
      }))
    }
    if (typeof content.chartRationale !== 'string' || !content.chartRationale.trim()) {
      diagnostics.push(makeDiagnostic({
        rule: 'plan-chart-selection',
        file: 'plan',
        message: '图表任务缺少 chartRationale 选型依据',
        fix: '在 task.content.chartRationale 用一句话写明数据形态与选择该图型的理由',
      }))
    }
  }
  if (!recipe.skeleton || !existsSync(resolveRecipeAsset(entry.pkg, recipe.skeleton, catalog.root))) {
    diagnostics.push(makeDiagnostic({
      rule: 'plan-skeleton',
      file: 'plan',
      message: `配方 ${recipe.id} 缺少可用的骨架文件，不能进入 scaffold`,
      fix: '补充 skeleton 后再规划；不要从空白页手写整页布局',
    }))
  }
  const rawDeviations = plan.deviations ?? plan.task?.deviations
  if (rawDeviations !== undefined && !Array.isArray(rawDeviations)) {
    diagnostics.push(makeDiagnostic({
      rule: 'plan-deviation',
      file: 'plan',
      message: 'plan.deviations 必须是数组',
      fix: '写成 [{ component: "select", reason: "页面没有枚举字段" }]，每条必须写明原因',
    }))
  } else {
    for (const [index, deviation] of (rawDeviations || []).entries()) {
      const where = `plan.deviations[${index}]`
      if (!deviation || typeof deviation !== 'object' || Array.isArray(deviation)) {
        diagnostics.push(makeDiagnostic({
          rule: 'plan-deviation',
          file: 'plan',
          message: `${where} 不是合法对象`,
          fix: '每条偏离写 { component 或 slot, reason }；reason 必填',
        }))
        continue
      }
      if (typeof deviation.reason !== 'string' || !deviation.reason.trim()) {
        diagnostics.push(makeDiagnostic({
          rule: 'plan-deviation',
          file: 'plan',
          message: `${where} 缺少偏离原因 reason`,
          fix: '写明为什么该页面不需要这条必需结构，例如「设置页没有枚举字段」',
        }))
      }
      if (!deviation.component && !deviation.slot) {
        diagnostics.push(makeDiagnostic({
          rule: 'plan-deviation',
          file: 'plan',
          message: `${where} 缺少 component 或 slot 目标`,
          fix: '指明偏离针对的组件 id（component）或槽位（slot）',
        }))
      }
    }
  }
  return summarize(diagnostics)
}

export function createPlan(catalog, recipeId, task, { taskFile = '' } = {}) {
  const entry = getRecipeEntry(catalog, recipeId)
  if (!entry) {
    return {
      ok: false,
      diagnostics: [makeDiagnostic({
        rule: 'plan-recipe',
        message: `未找到配方：${recipeId}`,
        fix: '运行 evoke-agent recipes list --intent "任务关键词" 查找可用配方',
      })],
    }
  }
  if (!task || typeof task !== 'object' || Array.isArray(task)) {
    return {
      ok: false,
      diagnostics: [makeDiagnostic({ rule: 'plan-task', message: 'task 文件必须是 JSON 对象', fix: '提供 { intent, dataShape, states, content }' })],
    }
  }
  const { recipe, pkg } = entry
  const states = Array.isArray(task.states) ? [...task.states] : recipeRequiredStates(recipe)
  const dataShape = task.dataShape && typeof task.dataShape === 'object' && !Array.isArray(task.dataShape)
    ? { ...task.dataShape }
    : { ...(recipe.dataShape || {}) }
  const content = task.content && typeof task.content === 'object' && !Array.isArray(task.content) ? { ...task.content } : {}
  const deviations = Array.isArray(task.deviations) ? task.deviations : undefined
  const plan = {
    schemaVersion: 1,
    recipe: recipe.id,
    recipeVersion: recipe.version,
    package: pkg.id,
    task: {
      intent: typeof task.intent === 'string' ? task.intent.trim() : '',
      dataShape,
      states,
      content,
      ...(taskFile ? { taskFile: relative(catalog.root, taskFile) } : {}),
    },
    ...(deviations ? { deviations } : {}),
    title: recipe.title,
    primaryTask: recipe.primaryTask,
    components: recipe.components || [],
    structure: recipe.structure || [],
    skeleton: recipe.skeleton || '',
    stateMatrix: recipe.stateMatrix || [],
    tokens: recipe.tokens || [],
    forbidden: recipe.forbidden || [],
    acceptance: recipe.acceptance || [],
    verification: recipe.verification || {},
    steps: [
      `按配方 ${recipe.id}@${recipe.version} 规划：${recipe.intent}`,
      '运行 scaffold 从骨架起步，禁止从空白页自由布局或手写整页样式',
      '只填充 @fill 业务内容与数据接入，组件与结构顺序以 plan.structure 为准',
      `覆盖状态：${states.join(' / ')}`,
      '完成后运行 verify <页面> --json，按诊断修复直到 ok:true，并在交付中附报告',
    ],
  }
  const validation = validatePlan(plan, catalog)
  if (!validation.ok) return { ok: false, diagnostics: validation.diagnostics }
  return { ok: true, plan, diagnostics: [] }
}

export function scaffoldFromPlan(catalog, plan, outPath, { root = catalog.root, force = false } = {}) {
  const validation = validatePlan(plan, catalog)
  if (!validation.ok) return { ok: false, diagnostics: validation.diagnostics }
  const entry = getRecipeEntry(catalog, plan.recipe)
  const { recipe } = entry
  const skeletonFile = resolveRecipeAsset(entry.pkg, recipe.skeleton, catalog.root)
  let source = readFileSync(skeletonFile, 'utf8')
  const content = plan.task?.content || {}
  const replacements = []
  source = source.replace(/\[\[\s*([a-zA-Z0-9_-]+)\s*\]\]/g, (match, key) => {
    if (content[key] === undefined || content[key] === null) return match
    replacements.push(key)
    return String(content[key])
  })
  if (recipe.chartSelection && content.chartType) {
    const chartTypePattern = /(chartType:\s*\{\s*type:\s*String,\s*default:\s*')[^']*(')/
    if (chartTypePattern.test(source)) {
      const next = source.replace(chartTypePattern, `$1${content.chartType}$2`)
      if (next !== source) {
        source = next
        replacements.push('chartType')
      }
    }
  }
  const outFile = resolve(root, outPath)
  if (existsSync(outFile) && !force) {
    return {
      ok: false,
      diagnostics: [makeDiagnostic({
        rule: 'scaffold-exists',
        file: relative(root, outFile),
        message: `目标文件已存在：${relative(root, outFile)}`,
        fix: '确认是否覆盖：先在现有文件上继续填充并运行 verify，确需重建时加 --force',
      })],
    }
  }
  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, source)
  const untouchedFills = [...source.matchAll(/@fill[^\n]*/g)].map((match) => match[0].trim())
  return {
    ok: true,
    diagnostics: [],
    result: {
      ok: true,
      recipe: recipe.id,
      recipeVersion: recipe.version,
      skeleton: recipe.skeleton,
      out: relative(root, outFile),
      bytes: Buffer.byteLength(source),
      fills: untouchedFills.length,
      fillMarkers: untouchedFills,
      replacements: [...new Set(replacements)],
    },
  }
}
