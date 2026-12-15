import { existsSync, readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = resolve(HERE, '../../..')
export const MANIFEST_PATH = 'tools/agent/generated/agent-manifest.json'

const RECIPE_REQUIRED_FIELDS = [
  'schemaVersion',
  'id',
  'version',
  'title',
  'status',
  'intent',
  'primaryTask',
  'components',
  'structure',
  'dataShape',
  'stateMatrix',
  'keyboard',
  'tokens',
  'forbidden',
  'acceptance',
  'verification',
]

let vueCompilerCache
function loadVueCompiler() {
  if (vueCompilerCache !== undefined) return vueCompilerCache
  try {
    const requireFromCharts = createRequire(resolve(REPO_ROOT, 'packages/evoke-charts/package.json'))
    vueCompilerCache = requireFromCharts('@vue/compiler-sfc')
  } catch {
    vueCompilerCache = null
  }
  return vueCompilerCache
}

export function checkVueCompile(source, { file = '', displayFile = file } = {}) {
  const compiler = loadVueCompiler()
  if (!compiler) return []
  const diagnostics = []
  const { parse, compileScript, compileTemplate } = compiler
  let descriptor
  try {
    const parsed = parse(source, { filename: file || 'component.vue' })
    descriptor = parsed.descriptor
    for (const error of parsed.errors || []) {
      diagnostics.push(makeDiagnostic({
        rule: 'sfc-compile',
        file: displayFile,
        line: error.loc?.start?.line || 1,
        message: `Vue SFC 解析失败：${error.message || error}`,
        fix: '修复模板标签闭合或结构后重试；页面必须能通过 Vue SFC 编译',
      }))
    }
  } catch (error) {
    diagnostics.push(makeDiagnostic({
      rule: 'sfc-compile',
      file: displayFile,
      line: error.loc?.start?.line || 1,
      message: `Vue SFC 解析异常：${error.message}`,
      fix: '按骨架结构恢复模板与脚本，不要留下半截标签',
    }))
    return diagnostics
  }
  if (diagnostics.length) return diagnostics
  try {
    const hasScript = descriptor.script || descriptor.scriptSetup
    const script = hasScript ? compileScript(descriptor, { id: displayFile || 'component' }) : null
    if (descriptor.template) {
      const compiled = compileTemplate({
        source: descriptor.template.content,
        filename: file || 'component.vue',
        id: displayFile || 'component',
        compilerOptions: { bindingMetadata: script?.bindings },
      })
      for (const error of compiled.errors || []) {
        diagnostics.push(makeDiagnostic({
          rule: 'sfc-compile',
          file: displayFile,
          line: error.loc?.start?.line || 1,
          message: `模板编译失败：${error.message || error}`,
          fix: '按 Vue 模板语法修正表达式或指令，再运行 verify',
        }))
      }
    }
  } catch (error) {
    diagnostics.push(makeDiagnostic({
      rule: 'sfc-compile',
      file: displayFile,
      line: error.loc?.start?.line || 1,
      message: `Vue 脚本无法编译：${error.message}`,
      fix: '检查 <script setup> 的语法与绑定；骨架必须可编译通过',
    }))
  }
  return diagnostics
}

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

export function makeDiagnostic({
  rule,
  severity = 'error',
  message,
  fix = '',
  file = '',
  line = 0,
  expected = '',
  actual = '',
}) {
  return {
    severity,
    rule,
    ...(file ? { file } : {}),
    ...(line ? { line } : {}),
    message,
    expected: expected || '符合契约',
    actual: actual || message,
    fix,
  }
}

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

export function registryItems(pkg) {
  return pkg.registry?.components ?? pkg.registry?.types ?? []
}

export function discoverPackages(root = REPO_ROOT) {
  const packagesRoot = join(root, 'packages')
  if (!existsSync(packagesRoot)) return []
  const packages = []
  for (const entry of readdirSync(packagesRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue
    const pkgDir = join(packagesRoot, entry.name)
    const contractsDir = join(pkgDir, 'contracts')
    const descriptorFile = join(contractsDir, 'agent.json')
    if (!existsSync(descriptorFile)) continue
    const descriptor = readJson(descriptorFile)
    const registryFile = descriptor.registry ? join(contractsDir, descriptor.registry) : null
    const registry = registryFile && existsSync(registryFile) ? readJson(registryFile) : null
    const selectionFile = descriptor.selection ? join(contractsDir, descriptor.selection) : null
    const selection = selectionFile && existsSync(selectionFile) ? readJson(selectionFile) : null
    const recipesDir = join(contractsDir, descriptor.recipesDir || 'recipes')
    const recipes = existsSync(recipesDir)
      ? readdirSync(recipesDir)
          .filter((name) => name.endsWith('.json'))
          .sort()
          .map((name) => readJson(join(recipesDir, name)))
      : []
    packages.push({
      id: descriptor.id,
      title: descriptor.title || descriptor.id,
      packageName: descriptor.package || '',
      kind: descriptor.kind || 'components',
      descriptor,
      dir: relative(root, pkgDir),
      contractsDir: relative(root, contractsDir),
      registry,
      selection,
      recipes,
    })
  }
  return packages
}

export function loadCatalog(root = REPO_ROOT) {
  const packages = discoverPackages(root)
  const recipes = []
  const seen = new Map()
  for (const pkg of packages) {
    for (const recipe of pkg.recipes) {
      recipes.push({ recipe, pkg })
      if (seen.has(recipe.id)) {
        seen.get(recipe.id).push(pkg.id)
      } else {
        seen.set(recipe.id, [pkg.id])
      }
    }
  }
  return { root, packages, recipes, duplicateRecipeIds: [...seen.entries()].filter(([, ids]) => ids.length > 1) }
}

export function getRecipeEntry(catalog, id) {
  return catalog.recipes.find((entry) => entry.recipe.id === id) || null
}

function recipeTokens(recipe) {
  return [recipe.title, recipe.intent, recipe.primaryTask, ...(recipe.forbidden || []), ...(recipe.components || []).map((item) => item.role || item.id)].join(' ')
}

export function searchRecipes(catalog, query) {
  const terms = String(query || '')
    .split(/[\s,，、/|]+/)
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length >= 2)
  if (!terms.length) return catalog.recipes.slice()
  return catalog.recipes
    .map((entry) => {
      const haystack = recipeTokens(entry.recipe).toLowerCase()
      const matched = terms.filter((term) => haystack.includes(term))
      return { ...entry, score: matched.length, matched }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.recipe.id.localeCompare(b.recipe.id))
}

export function recipeDataShapeKeys(recipe) {
  return recipe.dataShape && typeof recipe.dataShape === 'object' && !Array.isArray(recipe.dataShape)
    ? Object.keys(recipe.dataShape)
    : []
}

export function recipeRequiredStates(recipe) {
  return (recipe.stateMatrix || []).map((entry) => entry.state).filter(Boolean)
}

export function validateRecipeContract(entry, root = REPO_ROOT, catalog = null) {
  const { recipe, pkg } = entry
  const diagnostics = []
  const prefix = `配方 ${recipe.id || '(未命名)'}`
  for (const field of RECIPE_REQUIRED_FIELDS) {
    const value = recipe[field]
    const emptyArray = Array.isArray(value) && value.length === 0
    const emptyObject = value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0
    if (value === undefined || value === null || value === '' || emptyArray || emptyObject) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 缺少 ${field}`,
        fix: `在 ${pkg.contractsDir}/${pkg.descriptor.recipesDir || 'recipes'}/${recipe.id || 'recipe'}.json 补全 ${field}`,
      }))
    }
  }
  if (recipe.schemaVersion !== undefined && recipe.schemaVersion !== 1) {
    diagnostics.push(makeDiagnostic({ rule: 'recipe-contract', message: `${prefix} 的 schemaVersion 必须为 1`, fix: '改为 1' }))
  }
  if (recipe.id && !/^[a-z0-9][a-z0-9-]*$/.test(recipe.id)) {
    diagnostics.push(makeDiagnostic({ rule: 'recipe-contract', message: `${prefix} 的 id 只能使用小写字母、数字与连字符`, fix: '改为 kebab-case id' }))
  }
  const componentIds = new Set([
    ...(recipe.components || []).map((item) => item.id),
    ...registryItems(pkg).map((item) => item.id),
  ])
  for (const entryItem of recipe.structure || []) {
    if (!entryItem.component || !componentIds.has(entryItem.component)) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 structure 引用了未在 components 登记的 ${entryItem.component}`,
        fix: '先在 recipe.components 登记该组件角色，或改用已登记组件',
      }))
    }
  }
  const states = recipeRequiredStates(recipe)
  for (const state of ['default', 'loading', 'empty', 'error']) {
    if (!states.includes(state)) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 stateMatrix 缺少必需状态 ${state}`,
        fix: `在 stateMatrix 补充 ${state} 状态及行为`,
      }))
    }
  }
  if (recipe.skeleton) {
    const skeletonFile = resolve(root, recipe.skeleton)
    if (!existsSync(skeletonFile)) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-skeleton',
        message: `${prefix} 的骨架不存在：${recipe.skeleton}`,
        fix: '在 contracts/skeletons 下补骨架文件，或移除 recipe.skeleton',
      }))
    } else {
      const skeletonSource = readFileSync(skeletonFile, 'utf8')
      diagnostics.push(...checkVueCompile(skeletonSource, { file: skeletonFile, displayFile: recipe.skeleton }))
      const declaredMarker = /<!--\s*recipe:\s*([a-z0-9-]+)\s*-->/.exec(skeletonSource)
      if (!declaredMarker) {
        diagnostics.push(makeDiagnostic({
          rule: 'recipe-skeleton',
          file: recipe.skeleton,
          message: `骨架未声明配方标记 <!-- recipe: ${recipe.id} -->`,
          fix: '在骨架模板首行补上配方标记，保证 scaffold 产物可回验',
        }))
      } else if (declaredMarker[1] !== recipe.id) {
        const shared = (catalog?.recipes || []).some(
          (item) => item.recipe.id === declaredMarker[1] && item.recipe.skeleton === recipe.skeleton,
        )
        if (!shared) {
          diagnostics.push(makeDiagnostic({
            rule: 'recipe-skeleton',
            file: recipe.skeleton,
            message: `骨架声明的是配方 ${declaredMarker[1]}，与 ${recipe.id} 不一致且未共享骨架`,
            fix: '为配方提供专属骨架并在模板内写 <!-- recipe: <id> -->',
          }))
        }
      }    }
  }
  return diagnostics
}

export function validateChartPackage(pkg) {
  const diagnostics = []
  if (pkg.kind !== 'charts') return diagnostics
  const types = pkg.registry?.types
  if (!Array.isArray(types) || !types.length) {
    diagnostics.push(makeDiagnostic({
      rule: 'chart-registry',
      message: `图表包 ${pkg.id} 缺少非空的 chart-types 注册表`,
      fix: '在 contracts/chart-types.json 登记全部图型',
    }))
    return diagnostics
  }
  const ids = new Set()
  for (const item of types) {
    if (!item.id || !/^[a-z0-9-]+$/.test(item.id)) {
      diagnostics.push(makeDiagnostic({ rule: 'chart-registry', message: `图型注册表存在非法 id：${item.id}`, fix: '使用小写 kebab-case 图型 id' }))
      continue
    }
    if (ids.has(item.id)) {
      diagnostics.push(makeDiagnostic({ rule: 'chart-registry', message: `图型注册表 id 重复：${item.id}`, fix: '每种图型只登记一条' }))
    }
    ids.add(item.id)
    for (const field of ['name', 'family', 'dataShape', 'when', 'avoid']) {
      if (!item[field]) {
        diagnostics.push(makeDiagnostic({
          rule: 'chart-registry',
          message: `图型 ${item.id} 缺少 ${field}`,
          fix: `在 chart-types.json 补全 ${field}，供选型与契约校验使用`,
        }))
      }
    }
    if (!Array.isArray(item.alternatives) || !item.alternatives.length) {
      diagnostics.push(makeDiagnostic({ rule: 'chart-registry', message: `图型 ${item.id} 缺少 alternatives`, fix: '列出 1–3 个可替代图型' }))
    }
  }
  for (const item of types) {
    if (!item.id || !ids.has(item.id)) continue
    for (const alt of item.alternatives || []) {
      if (alt === item.id) {
        diagnostics.push(makeDiagnostic({
          rule: 'chart-registry',
          message: `图型 ${item.id} 的替代图型不能是自己`,
          fix: '换成另一种可替代图型',
        }))
      } else if (!ids.has(alt)) {
        diagnostics.push(makeDiagnostic({
          rule: 'chart-registry',
          message: `图型 ${item.id} 的替代图型 ${alt} 不在注册表中`,
          fix: '从已登记图型中选择替代项',
        }))
      }
    }
  }
  const selection = pkg.selection
  if (!selection || !Array.isArray(selection.groups) || !selection.groups.length) {
    diagnostics.push(makeDiagnostic({
      rule: 'chart-selection',
      message: `图表包 ${pkg.id} 缺少选型矩阵 selection.json`,
      fix: '按数据形态与阅读任务补 groups，候选 type 必须来自 chart-types.json',
    }))
  } else {
    const covered = new Set()
    for (const group of selection.groups) {
      if (!group.id || !group.question || !Array.isArray(group.options) || !group.options.length) {
        diagnostics.push(makeDiagnostic({
          rule: 'chart-selection',
          message: `选型分组 ${group.id || '(无 id)'} 缺少 question 或 options`,
          fix: '每组至少给一个问题与按优先级排列的候选图型',
        }))
        continue
      }
      for (const option of group.options) {
        if (!ids.has(option.type)) {
          diagnostics.push(makeDiagnostic({
            rule: 'chart-selection',
            message: `选型分组 ${group.id} 引用了未登记的图型 ${option.type}`,
            fix: '改为 chart-types.json 中存在的图型 id',
          }))
        } else {
          covered.add(option.type)
        }
        if (!option.when) {
          diagnostics.push(makeDiagnostic({
            rule: 'chart-selection',
            message: `选型分组 ${group.id} 的候选 ${option.type} 缺少 when`,
            fix: '写明该图型成立的数据形态与阅读条件',
          }))
        }
      }
    }
    for (const id of ids) {
      if (!covered.has(id)) {
        diagnostics.push(makeDiagnostic({
          rule: 'chart-selection',
          message: `图型 ${id} 未被任何选型分组覆盖`,
          fix: '把它加入最匹配的数据形态分组，或说明为何不可选',
        }))
      }
    }
  }
  for (const recipe of pkg.recipes) {
    if (!recipe.chartSelection) continue
    const allowed = recipe.chartSelection.allowedTypes || []
    if (!allowed.length) {
      diagnostics.push(makeDiagnostic({
        rule: 'chart-recipe-selection',
        message: `图表配方 ${recipe.id} 的 chartSelection 缺少 allowedTypes`,
        fix: '限定该配方允许的图型子集，并把默认图型写进 defaultType',
      }))
    }
    for (const type of allowed) {
      if (!ids.has(type)) {
        diagnostics.push(makeDiagnostic({
          rule: 'chart-recipe-selection',
          message: `图表配方 ${recipe.id} 允许了未登记图型 ${type}`,
          fix: '改为 chart-types.json 中存在的图型 id',
        }))
      }
    }
    if (recipe.chartSelection.defaultType && !allowed.includes(recipe.chartSelection.defaultType)) {
      diagnostics.push(makeDiagnostic({
        rule: 'chart-recipe-selection',
        message: `图表配方 ${recipe.id} 的 defaultType ${recipe.chartSelection.defaultType} 不在 allowedTypes 内`,
        fix: '把默认图型加入 allowedTypes 或改为允许项之一',
      }))
    }
  }
  return diagnostics
}

export function validateAllRecipeContracts(catalog) {
  const diagnostics = []
  for (const duplicate of catalog.duplicateRecipeIds || []) {
    diagnostics.push(makeDiagnostic({
      rule: 'recipe-duplicate',
      message: `配方 id 重复：${duplicate[0]}（${duplicate[1].join(', ')}）`,
      fix: '配方 id 必须全局唯一，改名并同步引用它的页面',
    }))
  }
  for (const pkg of catalog.packages) {
    diagnostics.push(...validateChartPackage(pkg))
  }
  for (const entry of catalog.recipes) {
    diagnostics.push(...validateRecipeContract(entry, catalog.root, catalog))
  }
  return summarize(diagnostics, { recipes: catalog.recipes.length, packages: catalog.packages.length })
}

function summarize(diagnostics, extra = {}) {
  const errors = diagnostics.filter((item) => item.severity === 'error')
  const warnings = diagnostics.filter((item) => item.severity !== 'error')
  return {
    ok: errors.length === 0,
    summary: { errors: errors.length, warnings: warnings.length, ...extra },
    diagnostics,
  }
}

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
  if (!recipe.skeleton || !existsSync(resolve(catalog.root, recipe.skeleton))) {
    diagnostics.push(makeDiagnostic({
      rule: 'plan-skeleton',
      file: 'plan',
      message: `配方 ${recipe.id} 缺少可用的骨架文件，不能进入 scaffold`,
      fix: '补充 skeleton 后再规划；不要从空白页手写整页布局',
    }))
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
        fix: '运行 node tools/agent/cli.mjs recipes list --intent "任务关键词" 查找可用配方',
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
  const skeletonFile = resolve(catalog.root, recipe.skeleton)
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

function componentTagCandidates(componentId, pkg) {
  const mapped = pkg.descriptor?.tagMap?.[componentId]
  if (Array.isArray(mapped) && mapped.length) return mapped
  const item = registryItems(pkg).find((entry) => entry.id === componentId || entry.name === componentId)
  if (!item) return []
  const name = item.name || componentId
  const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  return [...new Set([name, kebab, componentId])].filter(Boolean)
}

function lineAt(source, index) {
  return source.slice(0, index).split('\n').length
}

export async function verifyRecipeFiles(catalog, paths, { plan = null } = {}) {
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
  let businessLib = null
  for (const absFile of files) {
    const display = relative(root, absFile)
    const source = readFileSync(absFile, 'utf8')
    diagnostics.push(...checkVueCompile(source, { file: absFile, displayFile: display }))
    const declared = /<!--\s*recipe:\s*([a-z0-9-]+)\s*-->/.exec(source)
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
    const recipeId = declared[1]
    const entry = getRecipeEntry(catalog, recipeId)
    if (!entry) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-declared',
        file: display,
        line: lineAt(source, declared.index),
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
        line: lineAt(source, declared.index),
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
            fix: `按 packages/evoke-charts/contracts/selection.json 选择允许图型并同步 update plan，再重新 scaffold`,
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
    const requiredIds = [...new Set((recipe.structure || []).filter((item) => item.required).map((item) => item.component))]
    for (const componentId of requiredIds) {
      const candidates = componentTagCandidates(componentId, pkg)
      if (!candidates.length) continue
      const present = candidates.some((tag) => source.includes(`<${tag}`))
      if (!present) {
        const message = `配方 ${recipe.id} 要求的组件 ${candidates[0]} 没有出现在模板里`
        existing.add(message)
        diagnostics.push(makeDiagnostic({
          rule: 'recipe-structure',
          file: display,
          line: 1,
          message,
          expected: `模板包含 <${candidates.join('> 或 <')}>`,
          actual: '缺失必需结构组件',
          fix: `按 recipe.structure 补齐 ${candidates[0]} 槽位；不要用自绘 div 替代框架组件`,
        }))
      }
    }
    if (pkg.kind === 'components' || pkg.id === 'business-ui') {
      if (!businessLib) {
        const libUrl = pathToFileURL(join(root, 'packages/evoke-business-ui/scripts/spec/lib.mjs')).href
        businessLib = await import(libUrl)
      }
      const findings = businessLib.checkVueSource(absFile, source, pkg.registry)
      for (const finding of findings) {
        if (existing.has(finding.message)) continue
        existing.add(finding.message)
        diagnostics.push(makeDiagnostic({
          severity: finding.severity,
          rule: finding.rule,
          file: finding.file,
          line: finding.line,
          message: finding.message,
          expected: `符合配方 ${recipe.id} 的结构、令牌与组件契约`,
          actual: finding.message,
          fix: finding.hint || '按提示改用配方骨架与登记组件',
        }))
      }
    }
  }
  return summarize(diagnostics, { files: files.length, recipeScan: plan?.recipe || null })
}

export function validatePlanFile(catalog, plan) {
  return validatePlan(plan, catalog)
}

export function buildManifest(catalog) {
  const packages = [...catalog.packages]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((pkg) => ({
      id: pkg.id,
      title: pkg.title,
      package: pkg.packageName,
      kind: pkg.kind,
      contractsDir: pkg.contractsDir,
      registry: pkg.descriptor.registry || null,
      selection: pkg.descriptor.selection || null,
      counts: {
        registryItems: registryItems(pkg).length,
        recipes: pkg.recipes.length,
        selectionGroups: pkg.selection?.groups?.length ?? 0,
      },
      recipes: [...pkg.recipes]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((recipe) => ({
          id: recipe.id,
          version: recipe.version,
          title: recipe.title,
          status: recipe.status,
          intent: recipe.intent,
          primaryTask: recipe.primaryTask,
          components: (recipe.components || []).map((item) => item.id),
          states: recipeRequiredStates(recipe),
          dataShape: recipeDataShapeKeys(recipe),
          skeleton: recipe.skeleton || null,
        })),
    }))
  return {
    schemaVersion: 1,
    generator: 'tools/agent/cli.mjs',
    packages,
  }
}

export function writeManifest(catalog, { root = catalog.root } = {}) {
  const file = resolve(root, MANIFEST_PATH)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(buildManifest(catalog), null, 2)}\n`)
  return file
}

export function checkManifest(catalog, { root = catalog.root } = {}) {
  const file = resolve(root, MANIFEST_PATH)
  const expected = `${JSON.stringify(buildManifest(catalog), null, 2)}\n`
  if (!existsSync(file)) {
    return { ok: false, message: `manifest 缺失：${MANIFEST_PATH}`, fix: '运行 pnpm agent:manifest（或 node tools/agent/cli.mjs manifest --write）生成' }
  }
  const actual = readFileSync(file, 'utf8')
  if (actual !== expected) {
    return { ok: false, message: `manifest 已漂移：${MANIFEST_PATH}`, fix: '运行 pnpm agent:manifest 重新生成并提交，不要手改 generated 文件' }
  }
  return { ok: true, message: `manifest 同步：${MANIFEST_PATH}` }
}
