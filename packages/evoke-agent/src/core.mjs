import { existsSync, readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = resolve(HERE, '../../..')
export const MANIFEST_PATH = 'tools/agent/generated/agent-manifest.json'
export const RECIPE_AUDIT_PATH = 'tools/agent/generated/recipe-audit.json'
export const RECIPE_STATUSES = ['draft', 'reference', 'stable', 'deprecated']
const RECIPE_REQUIRED_FIELDS = [
  'schemaVersion',
  'id',
  'version',
  'updatedAt',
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

let vueToolsCache

function loadVueTools() {
  if (vueToolsCache !== undefined) return vueToolsCache
  const bases = [
    import.meta.url,
    resolve(REPO_ROOT, 'packages/evoke-charts/package.json'),
    resolve(REPO_ROOT, 'packages/evoke-business-ui/package.json'),
    resolve(process.cwd(), 'package.json'),
  ]
  let resolved = null
  for (const base of bases) {
    try {
      const req = createRequire(base)
      const path = req.resolve('@vue/compiler-sfc')
      resolved = { sfc: req('@vue/compiler-sfc'), path }
      break
    } catch { /* 尝试下一个解析起点 */ }
  }
  if (!resolved) {
    vueToolsCache = null
    return vueToolsCache
  }
  let dom = null
  try {
    dom = createRequire(resolved.path)('@vue/compiler-dom')
  } catch { /* 尝试直接解析 */ }
  if (!dom) {
    for (const base of bases) {
      try {
        dom = createRequire(base)('@vue/compiler-dom')
        break
      } catch { /* 继续 */ }
    }
  }
  vueToolsCache = { sfc: resolved.sfc, dom, path: resolved.path }
  return vueToolsCache
}

function loadVueCompiler() {
  return loadVueTools()?.sfc || null
}

function slotDirectiveName(prop) {
  if (!prop || prop.type !== 7 || prop.name !== 'slot') return null
  if (!prop.arg) return 'default'
  if (prop.arg.isStatic === false) return null
  if (typeof prop.arg.content === 'string') return prop.arg.content
  if (typeof prop.arg.loc?.source === 'string') return prop.arg.loc.source.replace(/^:/, '')
  return null
}

function extractDeclaredRecipeFromText(text) {
  const declared = /<!--\s*recipe:\s*([a-z0-9-]+)\s*-->/.exec(text)
  return declared ? { id: declared[1], index: declared.index } : null
}

/**
 * 用 Vue 模板 AST 提取组件标签、槽位与注释，避免源码字面匹配被注释/字符串误导。
 * 非 HTML 模板（尤其 Pug）只返回 lang 标记，由调用方给出明确的暂不支持诊断。
 */
export function analyzeVueTemplate(source, { file = '' } = {}) {
  const tools = loadVueTools()
  const empty = {
    available: Boolean(tools),
    pug: false,
    lang: 'html',
    nodes: [],
    comments: [],
    recipeDeclared: null,
  }
  if (!tools) return empty
  let descriptor
  try {
    descriptor = tools.sfc.parse(source, { filename: file || 'component.vue' }).descriptor
  } catch {
    return empty
  }
  const templateBlock = descriptor.template
  if (!templateBlock) return { ...empty, available: true }
  if (templateBlock.lang && templateBlock.lang !== 'html') {
    const pugDeclared = templateBlock.lang === 'pug'
      ? /\/\/-?\s*recipe:\s*([a-z0-9-]+)/.exec(templateBlock.content)
      : null
    return {
      ...empty,
      available: true,
      pug: templateBlock.lang === 'pug',
      lang: templateBlock.lang,
      recipeDeclared: extractDeclaredRecipeFromText(templateBlock.content)
        || (pugDeclared ? { id: pugDeclared[1], index: pugDeclared.index } : null),
    }
  }
  if (!tools.dom) return { ...empty, available: true }
  let ast
  try {
    ast = tools.dom.parse(templateBlock.content, { parseMode: 'html', comments: true })
  } catch {
    return { ...empty, available: true }
  }
  const nodes = []
  const comments = []
  const walkNode = (node, stack) => {
    if (!node) return
    if (node.type === TEMPLATE_NODE_COMMENT) {
      comments.push({ content: node.content || '' })
      return
    }
    if (node.type === TEMPLATE_NODE_ELEMENT) {
      const entry = {
        tag: node.tag,
        lowerTag: String(node.tag || '').toLowerCase(),
        slots: new Set(),
        line: node.loc?.start?.line || 0,
      }
      const slotName = slotDirectiveName((node.props || []).find((prop) => prop.type === 7 && prop.name === 'slot'))
      if (slotName && stack.length) stack[stack.length - 1].slots.add(slotName)
      nodes.push(entry)
      for (const child of node.children || []) walkNode(child, [...stack, entry])
      return
    }
    for (const child of node.children || []) walkNode(child, stack)
  }
  walkNode(ast, [])
  const recipeComment = comments.find((comment) => /^\s*recipe:\s*[a-z0-9-]+\s*$/.test(comment.content))
  return {
    ...empty,
    available: true,
    nodes,
    comments,
    recipeDeclared: recipeComment ? extractDeclaredRecipeFromText(`<!--${recipeComment.content}-->`) : null,
  }
}

const TEMPLATE_NODE_ELEMENT = 1
const TEMPLATE_NODE_COMMENT = 3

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
    if (descriptor.template && !descriptor.template.lang) {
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

/** 配方资产（skeleton 等）在仓库里写作 `packages/<dir>/contracts/...`；消费方安装场景映射到包真实目录 */
export function resolveRecipeAsset(pkg, rel, root = REPO_ROOT) {
  if (!rel) return ''
  const baseDir = pkg?.baseDir
  if (baseDir) {
    const idx = String(rel).indexOf('/contracts/')
    if (idx >= 0) return join(baseDir, String(rel).slice(idx + 1))
    if (String(rel).startsWith('contracts/')) return join(baseDir, String(rel))
  }
  return resolve(root, rel)
}

function readPackageCatalog(pkgDir, root) {
  const contractsDir = join(pkgDir, 'contracts')
  const descriptorFile = join(contractsDir, 'agent.json')
  if (!existsSync(descriptorFile)) return null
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
  return {
    id: descriptor.id,
    title: descriptor.title || descriptor.id,
    packageName: descriptor.package || '',
    kind: descriptor.kind || 'components',
    descriptor,
    // 仓库工作区与外部 node_modules 两种位置都保留真实绝对目录，骨架 / 校验内核按它解析
    baseDir: pkgDir,
    dir: relative(root, pkgDir),
    contractsDir: relative(root, contractsDir),
    registry,
    selection,
    recipes,
  }
}

export function hasLocalCatalog(root) {
  const packagesRoot = join(root, 'packages')
  if (!existsSync(packagesRoot)) return false
  return readdirSync(packagesRoot, { withFileTypes: true }).some((entry) =>
    entry.isDirectory() && existsSync(join(packagesRoot, entry.name, 'contracts', 'agent.json'))
  )
}

export function hasInstalledCatalog(root) {
  const scopeRoot = join(root, 'node_modules', '@wil-works')
  if (!existsSync(scopeRoot)) return false
  return readdirSync(scopeRoot).some((name) =>
    existsSync(join(scopeRoot, name, 'contracts', 'agent.json')) || existsSync(join(scopeRoot, name, 'package.json')),
  )
}

const CONTRACT_PACKAGE_VERSIONS = {
  '@wil-works/evoke-business-ui': { id: 'business-ui', minVersion: '2.2.0' },
  '@wil-works/evoke-charts': { id: 'charts', minVersion: '2.6.0' },
  '@wil-works/evoke-ui': { id: 'ui', minVersion: '1.2.0' },
}

function compareSemver(left, right) {
  const parse = (value) => String(value).replace(/^v/, '').split(/[.-]/).slice(0, 3).map((part) => Number(part) || 0)
  const a = parse(left)
  const b = parse(right)
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

export function discoverLegacyPackages(root = REPO_ROOT) {
  const scopeRoot = join(root, 'node_modules', '@wil-works')
  if (!existsSync(scopeRoot)) return []
  const legacy = []
  for (const [packageName, info] of Object.entries(CONTRACT_PACKAGE_VERSIONS)) {
    const pkgDir = join(scopeRoot, packageName.replace('@wil-works/', ''))
    if (!existsSync(pkgDir)) continue
    const descriptor = join(pkgDir, 'contracts', 'agent.json')
    let version = ''
    try {
      version = readJson(join(pkgDir, 'package.json')).version || ''
    } catch { /* 旧包可能没有 package.json（本地夹具）时按有契约跳过 */ }
    if (existsSync(descriptor) && (!version || compareSemver(version, info.minVersion) >= 0)) continue
    if (existsSync(descriptor) && !version) continue
    legacy.push({
      name: packageName,
      packageId: info.id,
      version: version || '(未知)',
      minVersion: info.minVersion,
      reason: !existsSync(descriptor) ? 'missing-contracts' : 'outdated',
    })
  }
  return legacy
}

export function legacyPackageDiagnostics(catalog) {
  return (catalog?.legacyPackages || []).map((item) => makeDiagnostic({
    severity: 'warning',
    rule: 'legacy-package',
    message: item.reason === 'missing-contracts'
      ? `已安装的 ${item.name}@${item.version} 缺少 contracts/agent.json，无法读取 Agent 配方契约（需升级到 ≥${item.minVersion}）`
      : `已安装的 ${item.name}@${item.version} 低于配方契约要求（需升级到 ≥${item.minVersion}）`,
    expected: `${item.name} ≥ ${item.minVersion}`,
    actual: `${item.name}@${item.version}`,
    fix: `运行 pnpm add -D ${item.name}@^${item.minVersion} @wil-works/evoke-agent@latest；旧 --eb-ng-* / eb-ng-* 命名可用 evoke-agent migrate-tokens <路径> --write 迁移`,
  }))
}

/**
 * 发现契约包：优先当前项目 `packages/*`（monorepo），其次 `node_modules/@wil-works/*`（消费方安装场景）。
 * 同 id 只收一份，避免 monorepo 里本地包与 workspace 链接重复。
 */
export function discoverPackages(root = REPO_ROOT) {
  const packages = []
  const seen = new Set()
  const pushDir = (pkgDir) => {
    const pkg = readPackageCatalog(pkgDir, root)
    if (!pkg || seen.has(pkg.id)) return
    seen.add(pkg.id)
    packages.push(pkg)
  }
  const packagesRoot = join(root, 'packages')
  if (existsSync(packagesRoot)) {
    for (const entry of readdirSync(packagesRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) pushDir(join(packagesRoot, entry.name))
    }
  }
  const scopeRoot = join(root, 'node_modules', '@wil-works')
  if (existsSync(scopeRoot)) {
    for (const name of readdirSync(scopeRoot).sort((a, b) => a.localeCompare(b))) {
      pushDir(join(scopeRoot, name))
    }
  }
  return packages
}

/** 从项目目录逐级向上寻找契约来源（项目根 / 子目录直接运行 CLI 均可）。找不到时回退原目录便于输出诊断。 */
export function findCatalogRoot(start = process.cwd()) {
  let dir = resolve(start)
  while (true) {
    if (hasLocalCatalog(dir) || hasInstalledCatalog(dir)) return dir
    const parent = dirname(dir)
    if (parent === dir) return resolve(start)
    dir = parent
  }
}

export function loadCatalog(root = findCatalogRoot()) {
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
  return {
    root,
    mode: hasLocalCatalog(root) ? 'workspace' : 'installed',
    packages,
    recipes,
    duplicateRecipeIds: [...seen.entries()].filter(([, ids]) => ids.length > 1),
    legacyPackages: discoverLegacyPackages(root),
  }
}

export function getRecipeEntry(catalog, id) {
  return catalog.recipes.find((entry) => entry.recipe.id === id) || null
}

function recipeTokens(recipe) {
  return [recipe.title, recipe.intent, recipe.primaryTask, ...(recipe.forbidden || []), ...(recipe.components || []).map((item) => item.role || item.id)].join(' ')
}

export function searchRecipes(catalog, query, { includeDeprecated = false } = {}) {
  const terms = String(query || '')
    .split(/[\s,，、/|]+/)
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length >= 2)
  const pool = includeDeprecated
    ? catalog.recipes
    : catalog.recipes.filter((entry) => entry.recipe.status !== 'deprecated')
  if (!terms.length) return pool.slice()
  return pool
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

function containsFieldToken(haystack, field) {
  const token = String(field).toLowerCase()
  if (!token) return false
  if (!/^[a-z0-9_-]+$/.test(token)) return String(haystack).toLowerCase().includes(token)
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^a-z0-9_-])${escaped}(?:$|[^a-z0-9_-])`, 'i').test(haystack)
}

export function isRecipeEntryRequired(entry, { dataShapeText = '', source = '' } = {}) {
  if (!entry?.required) return false
  const when = entry.requiredWhen
  if (!when) return true
  const fields = Array.isArray(when.fields) ? when.fields : []
  if (!fields.length) return true
  const haystack = `${dataShapeText}\n${source}`
  return fields.some((field) => containsFieldToken(haystack, field))
}

export function parsePageDeviations(source) {
  const deviations = []
  const regex = /<!--\s*deviation:\s*([^\s|>]+)\s*\|\s*([\s\S]*?)\s*-->/g
  for (const match of String(source).matchAll(regex)) {
    const target = match[1].trim()
    const reason = match[2].trim()
    if (target.startsWith('slot:')) deviations.push({ slot: target.slice(5), reason })
    else if (target.startsWith('component:')) deviations.push({ component: target.slice(10), reason })
    else deviations.push({ component: target, reason })
  }
  return deviations
}

function normalizeDeviations(list) {
  if (!Array.isArray(list)) return []
  const normalized = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const reason = typeof item.reason === 'string' ? item.reason.trim() : ''
    if (!reason) continue
    normalized.push({
      ...(item.component ? { component: String(item.component) } : {}),
      ...(item.slot ? { slot: String(item.slot) } : {}),
      reason,
    })
  }
  return normalized
}

export function collectDeviations(plan, source) {
  const planDeviations = plan?.deviations ?? plan?.task?.deviations ?? []
  return [...normalizeDeviations(Array.isArray(planDeviations) ? planDeviations : []), ...parsePageDeviations(source)]
}

function findDeviation(deviations, { componentId = '', candidates = [], slot = '' }) {
  if (!Array.isArray(deviations)) return null
  return deviations.find((item) => {
    if (!item?.reason) return false
    if (item.component && (item.component === componentId || candidates.includes(item.component))) return true
    if (item.slot && slot && item.slot === slot) return true
    return false
  }) || null
}

export function dataShapeTextOf(plan) {
  const shape = plan?.task?.dataShape
  if (!shape || typeof shape !== 'object') return ''
  return Object.entries(shape).map(([key, value]) => `${key}: ${value}`).join('\n')
}

function hasValidRequiredWhen(entry) {
  if (!entry || entry.requiredWhen === undefined) return true
  const when = entry.requiredWhen
  if (!when || typeof when !== 'object' || Array.isArray(when)) return false
  if (!Array.isArray(when.fields) || !when.fields.length) return false
  if (when.fields.some((field) => typeof field !== 'string' || !field.trim())) return false
  if (when.description !== undefined && (typeof when.description !== 'string' || !when.description.trim())) return false
  return Object.keys(when).every((key) => key === 'fields' || key === 'description')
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
  if (recipe.version !== undefined && !/^\d+\.\d+\.\d+$/.test(String(recipe.version))) {
    diagnostics.push(makeDiagnostic({
      rule: 'recipe-contract',
      message: `${prefix} 的 version 必须为 x.y.z 语义化版本`,
      fix: '改为 1.0.0 形式；破坏性变更升 major 并在 CHANGELOG 写明迁移',
    }))
  }
  if (recipe.status !== undefined && !RECIPE_STATUSES.includes(recipe.status)) {
    diagnostics.push(makeDiagnostic({
      rule: 'recipe-contract',
      message: `${prefix} 的 status 非法：${recipe.status}`,
      fix: `status 只能是 ${RECIPE_STATUSES.join(' / ')}；不再维护的配方标 deprecated 并写 replacedBy`,
    }))
  }
  if (recipe.updatedAt !== undefined) {
    const validDate = typeof recipe.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(recipe.updatedAt) && !Number.isNaN(Date.parse(`${recipe.updatedAt}T00:00:00Z`))
    if (!validDate) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 updatedAt 必须是 YYYY-MM-DD 日期`,
        fix: '写入本次复核/变更日期；修改配方内容时同步更新，供 recipes audit 判断是否陈旧',
      }))
    }
  }
  if (recipe.status === 'deprecated') {
    if (!recipe.replacedBy) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 已标记 deprecated 但缺少 replacedBy`,
        fix: '写入替代配方 id；没有替代品时把配方改为 stable 并继续维护',
      }))
    } else if (catalog && !catalog.recipes.some((item) => item.recipe.id === recipe.replacedBy && item.recipe.id !== recipe.id)) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 replacedBy 指向不存在的配方：${recipe.replacedBy}`,
        fix: '改为当前存在的配方 id，或把废弃配方从 recipes 移除',
      }))
    }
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
    if (!hasValidRequiredWhen(entryItem)) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 structure 条目 ${entryItem.component} 的 requiredWhen 非法`,
        fix: 'requiredWhen 需为 { fields: [非空字段名...], description?: "条件说明" }，不得含其他字段',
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
  if (recipe.reference && catalog?.mode !== 'installed' && !existsSync(resolve(root, recipe.reference))) {
    diagnostics.push(makeDiagnostic({
      rule: 'recipe-reference',
      message: `${prefix} 的 reference 不存在：${recipe.reference}`,
      fix: '更新为仍有效的示例页/文档路径；参考页已迁移时同步改配方说明',
    }))
  }
  if (!recipe.skeleton) {
    if (recipe.status !== 'deprecated') {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-skeleton',
        message: `${prefix} 缺少可复制骨架 skeleton`,
        fix: '在 contracts/skeletons 下提供专属骨架并在模板内写 <!-- recipe: <id> -->；不再维护的配方标 deprecated 并写 replacedBy',
      }))
    }
  } else {
    const skeletonFile = resolveRecipeAsset(pkg, recipe.skeleton, root)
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
        diagnostics.push(makeDiagnostic({
          rule: 'recipe-skeleton',
          file: recipe.skeleton,
          message: `骨架声明的是配方 ${declaredMarker[1]}，与 ${recipe.id} 不一致`,
          fix: '为配方提供专属骨架并在模板内写 <!-- recipe: <id> -->；不要复用其他配方的骨架冒充归属',
        }))
      }
      const requiredEntries = (recipe.structure || []).filter((item) =>
        isRecipeEntryRequired(item, { source: skeletonSource }),
      )
      const templateInfo = analyzeVueTemplate(skeletonSource, { file: skeletonFile })
      const findTagNodes = (componentId) => {
        const candidates = componentTagCandidates(componentId, pkg)
        if (!candidates.length) return { candidates, nodes: [] }
        const lowers = new Set(candidates.map((tag) => tag.toLowerCase()))
        return { candidates, nodes: templateInfo.nodes.filter((node) => lowers.has(node.lowerTag)) }
      }
      const seenMissing = new Set()
      for (const item of requiredEntries) {
        const { candidates, nodes } = findTagNodes(item.component)
        if (!candidates.length) continue
        if (!nodes.length) {
          if (seenMissing.has(item.component)) continue
          seenMissing.add(item.component)
          diagnostics.push(makeDiagnostic({
            rule: 'recipe-skeleton-drift',
            file: recipe.skeleton,
            message: `配方 ${recipe.id} 要求必需组件 ${item.component}（候选标签 ${candidates.join(' / ')}），但骨架模板里没有`,
            expected: `骨架包含 <${candidates.join('> 或 <')}>`,
            actual: '缺失必需结构组件',
            fix: '补齐骨架中的必需结构，或同步调整 recipe.structure 的 required 标记；保持配方与骨架一致',
          }))
          continue
        }
        if (item.slot && item.slot !== 'default' && !nodes.some((node) => node.slots.has(item.slot))) {
          const key = `${item.component}#${item.slot}`
          if (seenMissing.has(key)) continue
          seenMissing.add(key)
          diagnostics.push(makeDiagnostic({
            rule: 'recipe-skeleton-drift',
            file: recipe.skeleton,
            message: `配方 ${recipe.id} 要求 ${item.component} 使用槽位 #${item.slot}，但骨架模板里没有`,
            expected: `骨架在 <${candidates[0]}> 内提供 <template #${item.slot}>`,
            actual: '缺失必需槽位',
            fix: '补齐骨架中的必需槽位，或同步调整 recipe.structure 的 slot/required 标记',
          }))
        }
      }
    }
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

export function auditRecipes(catalog, { maxAgeDays = 180, now = new Date() } = {}) {
  const diagnostics = []
  const recipeInfo = []
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime()
  const skeletonUsers = new Map()

  for (const entry of catalog.recipes) {
    const { recipe, pkg } = entry
    const info = {
      id: recipe.id,
      package: pkg.id,
      version: recipe.version,
      status: recipe.status,
      updatedAt: recipe.updatedAt || null,
      ageDays: null,
      stale: false,
      skeleton: recipe.skeleton || null,
      components: (recipe.components || []).length,
    }
    if (recipe.updatedAt && /^\d{4}-\d{2}-\d{2}$/.test(recipe.updatedAt)) {
      const stamp = Date.parse(`${recipe.updatedAt}T00:00:00Z`)
      if (!Number.isNaN(stamp)) {
        const ageDays = Math.floor((nowMs - stamp) / 86400000)
        info.ageDays = ageDays
        if (ageDays > maxAgeDays) {
          info.stale = true
          diagnostics.push(makeDiagnostic({
            rule: 'recipe-stale',
            severity: 'warning',
            message: `配方 ${recipe.id}@${recipe.version} 已 ${ageDays} 天未复核（阈值 ${maxAgeDays} 天，updatedAt=${recipe.updatedAt}）`,
            expected: `近 ${maxAgeDays} 天内复核并更新 updatedAt`,
            actual: `${recipe.updatedAt}（${ageDays} 天前）`,
            fix: '对照 contracts/components.json、当前示例与骨架复核：组件/槽位/数据形态/禁用项是否仍成立；确认或修改后把 updatedAt 更新为复核日期，再跑 pnpm agent:check',
          }))
        }
      }
    }
    for (const field of ['title', 'intent']) {
      if (!recipe[field]) {
        diagnostics.push(makeDiagnostic({
          rule: 'recipe-meta',
          severity: 'warning',
          message: `配方 ${recipe.id} 缺少 ${field}`,
          fix: '补全配方定位与意图，避免 Agent 选型时只凭 id 猜测',
        }))
      }
    }
    if (recipe.status === 'deprecated') {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-deprecated',
        severity: 'warning',
        message: `配方 ${recipe.id} 已废弃${recipe.replacedBy ? `，替代配方：${recipe.replacedBy}` : ''}`,
        fix: '仅保留历史说明；新页面不要再选它，确认无引用后可从 recipes 与骨架中删除',
      }))
    }
    if (recipe.skeleton) {
      const list = skeletonUsers.get(recipe.skeleton) || []
      list.push(recipe.id)
      skeletonUsers.set(recipe.skeleton, list)
    }

    const auditSkeleton = resolveRecipeAsset(pkg, recipe.skeleton, catalog.root)
    if (recipe.skeleton && existsSync(auditSkeleton)) {
      const skeletonSource = readFileSync(auditSkeleton, 'utf8')
      const templateInfo = analyzeVueTemplate(skeletonSource, { file: auditSkeleton })
      const lowerTags = new Set(templateInfo.nodes.map((node) => node.lowerTag))
      const declaredMissing = []
      for (const component of recipe.components || []) {
        if (!component || !component.id) continue
        const candidates = componentTagCandidates(component.id, pkg)
        if (!candidates.length) continue
        if (!candidates.some((tag) => lowerTags.has(String(tag).toLowerCase()))) declaredMissing.push(component.id)
      }
      if (declaredMissing.length) {
        diagnostics.push(makeDiagnostic({
          rule: 'recipe-skeleton-drift',
          severity: 'warning',
          message: `配方 ${recipe.id} 声明了组件角色但骨架未使用：${declaredMissing.join('、')}`,
          expected: 'recipe.components 与骨架实际使用的组件一致',
          actual: `骨架 ${recipe.skeleton} 未见 ${declaredMissing.join(' / ')}`,
          fix: '把骨架里实际用到的组件补进 recipe.components，或从 recipe.components 删除已过期的角色说明',
        }))
      }
    }

    recipeInfo.push(info)
  }

  for (const pkg of catalog.packages) {
    const updatedAt = pkg.selection?.updatedAt
    if (updatedAt && /^\d{4}-\d{2}-\d{2}$/.test(updatedAt)) {
      const ageDays = Math.floor((nowMs - Date.parse(`${updatedAt}T00:00:00Z`)) / 86400000)
      if (ageDays > maxAgeDays) {
        diagnostics.push(makeDiagnostic({
          rule: 'selection-stale',
          severity: 'warning',
          message: `${pkg.id} 的选型矩阵已 ${ageDays} 天未复核（updatedAt=${updatedAt}，阈值 ${maxAgeDays} 天）`,
          expected: '选型矩阵与组件状态、配方覆盖保持一致',
          actual: `${updatedAt}（${ageDays} 天前）`,
          fix: '核对 selection.json 的候选顺序、when 与已废弃组件，必要时同步更新 updatedAt',
        }))
      }
    }
  }

  for (const [skeleton, ids] of skeletonUsers) {
    if (ids.length > 1) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-shared-skeleton',
        severity: 'warning',
        message: `多个配方共用同一骨架 ${skeleton}：${ids.join('、')}`,
        fix: '为每个配方提供专属骨架；共享骨架会掩盖结构与角色差异，让配方契约与实际页面脱节',
      }))
    }
  }

  for (const pkg of catalog.packages) {
    const pkgRecipes = catalog.recipes.filter((entry) => entry.pkg.id === pkg.id)
    for (let i = 0; i < pkgRecipes.length; i += 1) {
      for (let j = i + 1; j < pkgRecipes.length; j += 1) {
        const a = pkgRecipes[i].recipe
        const b = pkgRecipes[j].recipe
        if (a.skeleton && b.skeleton && a.skeleton === b.skeleton) continue
        const aComponents = (a.components || []).map((item) => item.id).sort().join(',')
        const bComponents = (b.components || []).map((item) => item.id).sort().join(',')
        const aShape = Object.keys(a.dataShape || {}).sort().join(',')
        const bShape = Object.keys(b.dataShape || {}).sort().join(',')
        const aTypes = (a.chartSelection?.allowedTypes || []).slice().sort().join(',')
        const bTypes = (b.chartSelection?.allowedTypes || []).slice().sort().join(',')
        if (aComponents === bComponents && aShape === bShape && aTypes === bTypes && aComponents) {
          diagnostics.push(makeDiagnostic({
            rule: 'recipe-overlap',
            severity: 'warning',
            message: `配方 ${a.id} 与 ${b.id} 的组件组成和数据形态完全一致，存在重复维护风险`,
            fix: '合并为一个配方并用 dataShape/变体区分，或拉开两者差异（不同组件组合、数据形态或约束）后同步更新骨架与参考页',
          }))
        }
      }
    }
  }

  const coverage = []
  for (const pkg of catalog.packages) {
    const items = registryItems(pkg)
    if (!items.length) continue
    const recipeUsed = new Set()
    for (const entry of catalog.recipes.filter((item) => item.pkg.id === pkg.id)) {
      const recipe = entry.recipe
      for (const component of recipe.components || []) recipeUsed.add(component.id)
      for (const item of recipe.structure || []) if (item.component) recipeUsed.add(item.component)
      if (recipe.chartSelection) for (const type of recipe.chartSelection.allowedTypes || []) recipeUsed.add(type)
    }
    const selectionUsed = new Set()
    for (const group of pkg.selection?.groups || []) {
      for (const opt of group.options || []) {
        if (typeof opt === 'string') selectionUsed.add(opt)
        else if (opt?.component) selectionUsed.add(opt.component)
        else if (opt?.type) selectionUsed.add(opt.type)
      }
    }
    const coveredIds = new Set([...recipeUsed, ...selectionUsed])
    const unused = items.map((item) => item.id).filter((id) => !coveredIds.has(id))
    const recipeCovered = items.filter((item) => recipeUsed.has(item.id)).length
    const entry = {
      package: pkg.id,
      registryItems: items.length,
      coveredByRecipes: recipeCovered,
      recipeCoverageRatio: items.length ? Number((recipeCovered / items.length).toFixed(3)) : 1,
      coveredBySelection: items.filter((item) => selectionUsed.has(item.id)).length,
      covered: items.length - unused.length,
      coverageRatio: items.length ? Number(((items.length - unused.length) / items.length).toFixed(3)) : 1,
      unusedCount: unused.length,
      unused,
    }
    if (unused.length) {
      const byCategory = {}
      for (const item of items) {
        if (!unused.includes(item.id)) continue
        const category = item.category || item.family || 'other'
        byCategory[category] = (byCategory[category] || 0) + 1
      }
      entry.unusedByCategory = byCategory
      if (pkg.id === 'business-ui' && entry.coverageRatio < 0.2) {
        diagnostics.push(makeDiagnostic({
          rule: 'recipe-coverage',
          severity: 'warning',
          message: `业务配方与选型仅覆盖 ${entry.covered}/${entry.registryItems} 个登记项（${Math.round(entry.coverageRatio * 100)}%）`,
          expected: '高频页面骨架与区块组件至少有参考配方或单点选型入口',
          actual: `未进入任何配方/选型：${unused.length} 项`,
          fix: '按真实页面原型补配方（表单、设置、列表、详情、看板、移动端等）；纯基础控件保持由 selection.json 承担选型',
        }))
      }
    }
    coverage.push(entry)
  }

  const errors = diagnostics.filter((item) => item.severity === 'error')
  const warnings = diagnostics.filter((item) => item.severity !== 'error')
  return {
    ok: errors.length === 0,
    generatedAt: new Date(nowMs).toISOString(),
    thresholds: { maxAgeDays },
    summary: {
      recipes: catalog.recipes.length,
      packages: catalog.packages.length,
      errors: errors.length,
      warnings: warnings.length,
      stale: recipeInfo.filter((item) => item.stale).length,
      deprecated: recipeInfo.filter((item) => item.status === 'deprecated').length,
      missingSkeleton: recipeInfo.filter((item) => !item.skeleton).length,
    },
    coverage,
    recipes: recipeInfo,
    diagnostics,
  }
}

export function writeRecipeAudit(report, { root = REPO_ROOT } = {}) {
  const file = resolve(root, RECIPE_AUDIT_PATH)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`)
  return file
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

function templateNodesFor(templateInfo, candidates) {
  const lowers = new Set(candidates.map((tag) => String(tag).toLowerCase()))
  return templateInfo.nodes.filter((node) => lowers.has(node.lowerTag))
}

function evaluateRequiredStructure(recipe, pkg, templateInfo, { plan = null, source = '', deviations = [] } = {}) {
  const dataShapeText = dataShapeTextOf(plan)
  const requiredEntries = (recipe.structure || []).filter((entry) =>
    isRecipeEntryRequired(entry, { dataShapeText, source }),
  )
  const missing = []
  const seenComponents = new Set()
  const seenSlots = new Set()
  for (const entry of requiredEntries) {
    const componentId = entry.component
    const candidates = componentTagCandidates(componentId, pkg)
    if (!candidates.length) continue
    const nodes = templateNodesFor(templateInfo, candidates)
    if (!nodes.length) {
      if (seenComponents.has(componentId)) continue
      seenComponents.add(componentId)
      const deviation = findDeviation(deviations, { componentId, candidates, slot: entry.slot })
      missing.push({ kind: 'component', componentId, candidates, slot: entry.slot, deviation })
      continue
    }
    if (entry.slot && entry.slot !== 'default' && !nodes.some((node) => node.slots.has(entry.slot))) {
      const key = `${componentId}#${entry.slot}`
      if (seenSlots.has(key)) continue
      seenSlots.add(key)
      const deviation = findDeviation(deviations, { componentId, candidates, slot: entry.slot })
      missing.push({ kind: 'slot', componentId, candidates, slot: entry.slot, deviation })
    }
  }
  return missing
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

const MIGRATION_EXTS = new Set(['.vue', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.css', '.scss', '.less', '.html', '.md'])

function walkMigrationFiles(input, out = []) {
  if (!existsSync(input)) return out
  const stat = statSync(input)
  if (stat.isDirectory()) {
    for (const name of readdirSync(input)) {
      if (name === 'node_modules' || name === 'dist' || name === '.git') continue
      walkMigrationFiles(join(input, name), out)
    }
  } else if (MIGRATION_EXTS.has(extname(input))) {
    out.push(input)
  }
  return out
}

export function migrateLegacyTokens(targets, { root = process.cwd(), write = false } = {}) {
  const files = []
  for (const target of targets) {
    for (const file of walkMigrationFiles(resolve(root, target))) {
      if (!files.includes(file)) files.push(file)
    }
  }
  const changed = []
  let replacements = 0
  for (const absFile of files) {
    const source = readFileSync(absFile, 'utf8')
    let count = 0
    const next = source
      .replace(/--eb-ng-/g, () => {
        count += 1
        return '--eb-'
      })
      .replace(/(?<![a-zA-Z0-9_-])eb-ng-/g, () => {
        count += 1
        return 'eb-'
      })
    if (!count) continue
    if (write) writeFileSync(absFile, next)
    changed.push({ file: relative(root, absFile), replacements: count })
    replacements += count
  }
  return { ok: true, write: Boolean(write), filesScanned: files.length, changedFiles: changed.length, replacements, files: changed }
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
          updatedAt: recipe.updatedAt || null,
          title: recipe.title,
          status: recipe.status,
          ...(recipe.replacedBy ? { replacedBy: recipe.replacedBy } : {}),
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
    return { ok: false, message: `manifest 缺失：${MANIFEST_PATH}`, fix: '运行 evoke-agent manifest --write（仓库内为 pnpm agent:manifest）生成' }
  }
  const actual = readFileSync(file, 'utf8')
  if (actual !== expected) {
    return { ok: false, message: `manifest 已漂移：${MANIFEST_PATH}`, fix: '运行 pnpm agent:manifest 重新生成并提交，不要手改 generated 文件' }
  }
  return { ok: true, message: `manifest 同步：${MANIFEST_PATH}` }
}
