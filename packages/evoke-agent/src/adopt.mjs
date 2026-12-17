/**
 * 存量页面迁移：提取计划与结构缺口；不修改原页面。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { existsSync, readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { makeDiagnostic } from './shared.mjs'
import { analyzeVueTemplate, extractDeclaredRecipeFromText } from './vue.mjs'
import { getRecipeEntry } from './catalog.mjs'
import { recipeRequiredStates, parsePageDeviations, collectDeviations } from './recipes.mjs'
import { createPlan } from './plan.mjs'
import { evaluateRequiredStructure } from './structure.mjs'

/**
 * 存量页面迁移（retrofit）第一步：从现有页面提取配方计划与结构缺口。
 * 不修改原页面；生成可用于 scaffold / verify 的 plan，并列出模板语言与缺失结构。
 */
export function adoptExistingPage(catalog, pagePath, { recipeId = '', displayRoot = catalog.root } = {}) {
  const absFile = resolve(catalog.root, pagePath)
  const display = relative(displayRoot, absFile)
  if (!existsSync(absFile)) {
    return {
      ok: false,
      diagnostics: [makeDiagnostic({
        rule: 'adopt-input',
        file: display,
        message: `待迁移页面不存在：${pagePath}`,
        fix: '传入现有的 .vue 页面路径',
      })],
    }
  }
  const source = readFileSync(absFile, 'utf8')
  const templateInfo = analyzeVueTemplate(source, { file: absFile })
  const declared = templateInfo.recipeDeclared || (templateInfo.pug || !templateInfo.available ? extractDeclaredRecipeFromText(source) : null)
  const declaredId = declared ? (declared.id || declared[1]) : ''
  if (recipeId && declaredId && recipeId !== declaredId) {
    return {
      ok: false,
      diagnostics: [makeDiagnostic({
        rule: 'adopt-recipe-mismatch',
        file: display,
        message: `页面声明的配方 ${declaredId} 与 --recipe ${recipeId} 不一致`,
        expected: declaredId,
        actual: recipeId,
        fix: '统一页面标记与 --recipe，或去掉多余参数',
      })],
    }
  }
  const targetId = recipeId || declaredId
  if (!targetId) {
    return {
      ok: false,
      diagnostics: [makeDiagnostic({
        rule: 'adopt-recipe',
        file: display,
        message: '无法从页面确定所用配方',
        expected: '模板声明 <!-- recipe: <配方 id> --> 或传 --recipe <id>',
        actual: '未找到配方标记',
        fix: '先运行 evoke recipes list --intent "任务关键词" 选定配方，再用 --recipe 指定',
      })],
    }
  }
  const entry = getRecipeEntry(catalog, targetId)
  if (!entry) {
    return {
      ok: false,
      diagnostics: [makeDiagnostic({
        rule: 'adopt-recipe',
        file: display,
        message: `未找到配方：${targetId}`,
        fix: '运行 evoke recipes list 查找可用配方 id',
      })],
    }
  }
  const { recipe, pkg } = entry
  const dataShape = Object.fromEntries(
    Object.entries(recipe.dataShape || {}).map(([key, desc]) => [key, typeof desc === 'string' ? desc : String(desc)]),
  )
  const content = { title: recipe.title }
  if (recipe.chartSelection) {
    const allowed = recipe.chartSelection.allowedTypes || []
    const detected = /chartType:\s*\{\s*type:\s*String,\s*default:\s*'([^']+)'/.exec(source)
    content.chartType = detected && allowed.includes(detected[1])
      ? detected[1]
      : recipe.chartSelection.defaultType || allowed[0] || 'line'
    content.chartRationale = '沿用存量页面图型（adopt 提取，执行前请复核）'
  }
  const deviations = parsePageDeviations(source).filter((item) => item.reason)
  const task = {
    intent: recipe.intent,
    dataShape,
    states: recipeRequiredStates(recipe),
    content,
    ...(deviations.length ? { deviations } : {}),
  }
  const created = createPlan(catalog, recipe.id, task)
  if (!created.ok) return { ok: false, diagnostics: created.diagnostics }
  const plan = created.plan
  const allDeviations = collectDeviations(plan, source)
  const missing = templateInfo.pug
    ? []
    : evaluateRequiredStructure(recipe, pkg, templateInfo, { plan, source, deviations: allDeviations })
  const migration = {
    sourceFile: display,
    recipe: recipe.id,
    recipeVersion: recipe.version,
    templateLanguage: templateInfo.pug ? 'pug' : (templateInfo.lang || 'html'),
    declaredRecipe: declaredId || null,
    missing: {
      components: [...new Set(missing.filter((item) => item.kind === 'component').map((item) => item.componentId))],
      slots: missing.filter((item) => item.kind === 'slot').map((item) => ({ component: item.componentId, slot: item.slot })),
    },
    nextSteps: [
      `scaffold --plan <plan.json> --out <新页面.vue> 从配方 ${recipe.id} 骨架生成承载结构`,
      '把原页面 <script setup> 的业务数据与逻辑搬到新页面 @fill 处，模板结构保留骨架顺序与槽位',
      '页面确实缺少某条必需结构时，在 plan.deviations 或模板注释 <!-- deviation: 组件 | 原因 --> 写明原因',
      '运行 verify <新页面.vue> --plan <plan.json> --json，修复到 ok:true 并附报告',
    ],
  }
  return { ok: true, plan, migration, diagnostics: [] }
}
