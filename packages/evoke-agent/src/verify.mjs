/**
 * 页面静态验收与 business-ui 深度规则装载。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { makeDiagnostic, summarize } from './shared.mjs'
import { analyzeVueTemplate, checkVueCompile, extractDeclaredRecipeFromText } from './vue.mjs'
import { legacyPackageDiagnostics, getRecipeEntry } from './catalog.mjs'
import { parsePageDeviations, collectDeviations, dataShapeTextOf } from './recipes.mjs'
import { validatePlan } from './plan.mjs'
import { evaluateRequiredStructure } from './structure.mjs'

function walkVue(input, out = []) {
  if (!existsSync(input)) return out
  const stat = statSync(input)
  if (stat.isDirectory()) {
    for (const name of readdirSync(input)) {
      if (name === 'node_modules' || name === 'dist' || name === '.git') continue
      walkVue(join(input, name), out)
    }
  } else if (extname(input) === '.vue') {
    out.push(input)
  }
  return out
}

function lineAt(source, index) {
  return source.slice(0, index).split('\n').length
}

async function loadBusinessSpecLib(pkg, root) {
  const candidates = []
  if (pkg?.baseDir) candidates.push(join(pkg.baseDir, 'scripts/spec/lib.mjs'))
  candidates.push(join(root, 'packages/evoke-business-ui/scripts/spec/lib.mjs'))
  const libPath = candidates.find((file) => file && existsSync(file))
  if (!libPath) return false
  try {
    const mod = await import(pathToFileURL(libPath).href)
    return typeof mod.checkVueSource === 'function' ? mod : false
  } catch {
    return false
  }
}

export async function verifyRecipeFiles(catalog, paths, { plan = null, displayRoot = catalog.root } = {}) {
  const { root } = catalog
  const diagnostics = []
  const files = []
  for (const input of paths) {
    const abs = resolve(root, input)
    if (!existsSync(abs)) {
      diagnostics.push(makeDiagnostic({
        rule: 'verify-input',
        file: input,
        message: `待校验路径不存在：${input}`,
        fix: '传入已生成的 .vue 文件或目录，或传入 plan.json 校验计划',
      }))
      continue
    }
    for (const file of walkVue(abs)) {
      if (!files.includes(file)) files.push(file)
    }
  }
  diagnostics.push(...legacyPackageDiagnostics(catalog))
  let businessLib = null
  let businessSpecWarned = false
  let partial = false
  let businessPages = 0
  let deepRan = false
  for (const absFile of files) {
    const display = relative(displayRoot, absFile)
    const source = readFileSync(absFile, 'utf8')
    diagnostics.push(...checkVueCompile(source, { file: absFile, displayFile: display }))
    const templateInfo = analyzeVueTemplate(source, { file: absFile })
    if (templateInfo.pug) {
      diagnostics.push(makeDiagnostic({
        rule: 'pug-template',
        file: display,
        line: 1,
        message: '页面使用 <template lang="pug">，evoke-agent 暂不支持 Pug 模板的结构与槽位校验',
        expected: '标准 HTML 模板（可参考配方骨架 contracts/skeletons/<配方>.vue）',
        actual: 'Pug 模板',
        fix: '把模板转为 HTML 语法后重新验收；不要保留 Pug 模板直接跑 verify',
      }))
    }
    const declared = templateInfo.recipeDeclared || (templateInfo.pug || !templateInfo.available ? extractDeclaredRecipeFromText(source) : null)
    if (!declared) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-declared',
        file: display,
        line: 1,
        message: '页面未声明所用配方',
        expected: '模板中包含 <!-- recipe: <配方 id> -->',
        actual: '未找到配方标记',
        fix: '先用 evoke plan 选定配方，再运行 evoke scaffold 生成骨架；不要从空白页手写整页面',
      }))
      continue
    }
    const recipeId = declared.id || declared[1]
    const entry = getRecipeEntry(catalog, recipeId)
    if (!entry) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-declared',
        file: display,
        line: declared.index !== undefined ? lineAt(source, declared.index) : 1,
        message: `声明了不存在的配方：${recipeId}`,
        expected: '配方 id 已登记在某个包的 contracts/recipes',
        actual: recipeId,
        fix: '运行 evoke recipes list 查找可用配方 id',
      }))
      continue
    }
    if (plan && plan.recipe && plan.recipe !== recipeId) {
      diagnostics.push(makeDiagnostic({
        rule: 'plan-file-mismatch',
        file: display,
        line: declared.index !== undefined ? lineAt(source, declared.index) : 1,
        message: `页面声明的配方 ${recipeId} 与计划中的配方 ${plan.recipe} 不一致`,
        expected: plan.recipe,
        actual: recipeId,
        fix: '按 verify 的计划重新 scaffold，不要在计划之外换配方或拼页面',
      }))
    }
    const { recipe, pkg } = entry
    if (recipe.chartSelection) {
      const allowed = recipe.chartSelection.allowedTypes || []
      const declaredType = /chartType:\s*\{\s*type:\s*String,\s*default:\s*'([^']+)'/.exec(source)
      if (!declaredType) {
        diagnostics.push(makeDiagnostic({
          rule: 'recipe-chart-type',
          file: display,
          line: 1,
          message: `图表配方 ${recipe.id} 未找到 chartType 声明`,
          expected: `组件内部声明 chartType 默认值，且属于 ${allowed.join(' / ')}`,
          actual: '未找到 chartType 默认值',
          fix: '保留骨架的 chartType prop 与默认值，由 scaffold 从计划注入；不要绕开它直接写死 options.type',
        }))
      } else {
        if (!allowed.includes(declaredType[1])) {
          diagnostics.push(makeDiagnostic({
            rule: 'recipe-chart-type',
            file: display,
            line: lineAt(source, declaredType.index),
            message: `配方 ${recipe.id} 不允许图型 ${declaredType[1]}`,
            expected: `chartType 属于 ${allowed.join(' / ')}`,
            actual: declaredType[1],
            fix: '按 packages/evoke-charts/contracts/selection.json 选择允许图型并同步 update plan，再重新 scaffold',
          }))
        }
        if (plan?.task?.content?.chartType && plan.task.content.chartType !== declaredType[1]) {
          diagnostics.push(makeDiagnostic({
            rule: 'plan-chart-type-mismatch',
            file: display,
            line: lineAt(source, declaredType.index),
            message: `页面 chartType（${declaredType[1]}）与计划中的 ${plan.task.content.chartType} 不一致`,
            expected: plan.task.content.chartType,
            actual: declaredType[1],
            fix: '按计划重新 scaffold，或修改 task/plan 的 chartType 与 chartRationale 后重新验收',
          }))
        }
      }
    }
    const existing = new Set()
    for (const deviation of parsePageDeviations(source)) {
      if (!deviation.reason) {
        diagnostics.push(makeDiagnostic({
          rule: 'deviation-reason',
          file: display,
          line: 1,
          message: '页面偏离声明缺少原因',
          expected: '<!-- deviation: <组件 id 或 slot:槽位> | <原因> -->',
          actual: '偏离原因为空',
          fix: '在竖线后写明为什么该页面不需要这条必需结构',
        }))
      }
    }
    const deviations = collectDeviations(plan, source)
    if (!templateInfo.pug) {
      const missing = evaluateRequiredStructure(recipe, pkg, templateInfo, { plan, source, deviations })
      for (const item of missing) {
        if (item.kind === 'order') {
          const prevOrder = item.previousOrder ?? '?'
          const baseMessage = `配方 ${recipe.id} 的结构顺序不符：${item.label}（order ${item.order}）应排在 ${item.previousLabel}（order ${prevOrder}）之后`
          const message = item.deviation
            ? `${baseMessage}（已声明偏离：${item.deviation.reason}）`
            : baseMessage
          existing.add(message)
          diagnostics.push(makeDiagnostic({
            severity: item.deviation ? 'warning' : 'error',
            rule: 'recipe-structure-order',
            file: display,
            line: item.line || 1,
            message,
            expected: `同一容器内的结构按 order 升序：${item.previousLabel}（${prevOrder}）→ ${item.label}（${item.order}）`,
            actual: item.deviation
              ? '已声明偏离，跳过该顺序要求'
              : `order ${item.order} 的结构锚点出现在 order ${prevOrder} 之前`,
            fix: item.deviation
              ? '偏离已记录；确认页面确实需要该顺序，或按 recipe.structure 调整模板'
              : '按 recipe.structure 的 order 调整同一容器内的组件/槽位顺序，不要重排配方来迁就页面',
          }))
          continue
        }
        if (item.kind === 'component') {
          const target = item.candidates[0]
          const baseMessage = `配方 ${recipe.id} 要求的组件 ${target} 没有出现在模板里`
          const message = item.deviation
            ? `${baseMessage}（已声明偏离：${item.deviation.reason}）`
            : baseMessage
          existing.add(message)
          diagnostics.push(makeDiagnostic({
            severity: item.deviation ? 'warning' : 'error',
            rule: 'recipe-structure',
            file: display,
            line: 1,
            message,
            expected: `模板包含 <${item.candidates.join('> 或 <')}>`,
            actual: item.deviation ? '已声明偏离，跳过必需组件' : '缺失必需结构组件',
            fix: item.deviation
              ? '偏离已记录；确认页面确实不需要该结构，或按 recipe.structure 补齐'
              : `按 recipe.structure 补齐 ${target}；不要用自绘 div 替代框架组件`,
          }))
        } else {
          const baseMessage = `配方 ${recipe.id} 要求 ${item.candidates[0]} 使用槽位 #${item.slot}，但模板里没有`
          const message = item.deviation
            ? `${baseMessage}（已声明偏离：${item.deviation.reason}）`
            : baseMessage
          existing.add(message)
          diagnostics.push(makeDiagnostic({
            severity: item.deviation ? 'warning' : 'error',
            rule: 'recipe-slot',
            file: display,
            line: 1,
            message,
            expected: `在 <${item.candidates[0]}> 内使用 <template #${item.slot}>`,
            actual: item.deviation ? '已声明偏离，跳过必需槽位' : '缺失必需槽位',
            fix: item.deviation
              ? '偏离已记录；确认页面确实不需要该槽位，或按 recipe.structure 补齐'
              : `按 recipe.structure 在 <${item.candidates[0]}> 内补 #${item.slot} 槽位；不要用自绘 div 替代`,
          }))
        }
      }
    }
    if (pkg.id === 'business-ui') {
      businessPages += 1
      if (businessLib === null) {
        businessLib = await loadBusinessSpecLib(pkg, root)
      }
      if (businessLib === false) {
        partial = true
        if (!businessSpecWarned) {
          businessSpecWarned = true
          diagnostics.push(makeDiagnostic({
            severity: 'warning',
            rule: 'business-spec-unavailable',
            message: '当前安装的 @wil-works/evoke-business-ui 缺少随包发布的校验内核（@wil-works/evoke-business-ui/spec），已跳过组件级静态规则（原生控件 / 硬编码色 / 刻度）',
            expected: '安装包含 ./spec 与 contracts/class-owners.json 的 @wil-works/evoke-business-ui（≥2.2.0）',
            actual: '校验内核不可用',
            fix: '升级 @wil-works/evoke-business-ui 到 ≥2.2.0（或从完整仓库运行）；本次结果按降级校验（partial）处理',
          }))
        }
      } else {
        deepRan = true
        let findings = []
        try {
          findings = businessLib.checkVueSource(absFile, source, pkg.registry, {
            displayFile: display,
            skipPugFinding: templateInfo.pug,
            skipRecipeStructure: true,
            deviations,
            dataShapeText: dataShapeTextOf(plan),
          })
        } catch {
          findings = []
          partial = true
        }
        for (const finding of findings) {
          if (existing.has(finding.message)) continue
          existing.add(finding.message)
          diagnostics.push(makeDiagnostic({
            severity: finding.severity,
            rule: finding.rule,
            file: display,
            line: finding.line,
            message: finding.message,
            expected: `符合配方 ${recipe.id} 的结构、令牌与组件契约`,
            actual: finding.message,
            fix: finding.hint || '按提示改用配方骨架与登记组件',
          }))
        }
      }
    }
  }
  return summarize(diagnostics, {
    files: files.length,
    recipeScan: plan?.recipe || null,
    partial,
    deepRules: businessPages === 0 ? 'not-applicable' : deepRan ? 'full' : 'degraded',
    scope: plan ? 'plan+page' : 'page-only',
  })
}

export function validatePlanFile(catalog, plan) {
  return validatePlan(plan, catalog)
}
