import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const PKG_ROOT = resolve(__dirname, '../..')
export const REPO_ROOT = resolve(PKG_ROOT, '../..')
export const CONTRACT_ROOT = join(PKG_ROOT, 'contracts')

const COMPONENT_CATEGORIES = new Set([
  'composition',
  'action',
  'form',
  'data',
  'feedback',
  'navigation',
  'overlay',
])
const COMPONENT_STATUSES = new Set(['stable', 'proposed', 'deprecated'])
const COMPONENT_FIELDS = new Set([
  'id',
  'name',
  'category',
  'status',
  'purpose',
  'useWhen',
  'avoidWhen',
  'slots',
  'events',
  'states',
  'tokens',
  'a11y',
  'forbidden',
])
const RECIPE_STATUSES = new Set(['draft', 'reference', 'stable'])
const REQUIRED_RECIPE_STATES = ['default', 'loading', 'empty', 'error']

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function walkFiles(input, out = []) {
  if (!existsSync(input)) return out
  const stat = statSync(input)
  if (stat.isDirectory()) {
    for (const name of readdirSync(input)) {
      if (name === 'node_modules' || name === 'dist') continue
      walkFiles(join(input, name), out)
    }
  } else if (extname(input) === '.vue') {
    out.push(input)
  }
  return out
}

function lineAt(source, index) {
  return source.slice(0, index).split('\n').length
}

/** 包内出现过的令牌：既包括声明（--eb-x:），也包括组件经 var(--eb-x, 回退值) 消费的公开变量 */
function collectDefinedTokens() {
  const files = []
  walkFilesRecursive(join(PKG_ROOT, 'src'), files)
  const tokens = new Set()
  for (const file of files) {
    if (!['.css', '.vue', '.js', '.ts'].includes(extname(file))) continue
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(/(--eb-[a-z0-9-]+)\s*:/g)) tokens.add(match[1])
    for (const match of source.matchAll(/var\(\s*(--eb-[a-z0-9-]+)/g)) tokens.add(match[1])
  }
  return tokens
}

function walkFilesRecursive(input, out) {
  if (!existsSync(input)) return
  const stat = statSync(input)
  if (!stat.isDirectory()) {
    out.push(input)
    return
  }
  for (const name of readdirSync(input)) {
    if (name === 'node_modules' || name === 'dist') continue
    walkFilesRecursive(join(input, name), out)
  }
}

export function loadContract() {
  const registry = readJson(join(CONTRACT_ROOT, 'components.json'))
  const recipeDir = join(CONTRACT_ROOT, 'recipes')
  const recipes = readdirSync(recipeDir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => readJson(join(recipeDir, name)))
  const indexSource = readFileSync(join(PKG_ROOT, 'src/index.js'), 'utf8')
  const definedTokens = collectDefinedTokens()
  const scale = loadScale()
  const selectionFile = join(CONTRACT_ROOT, 'selection.json')
  const selection = existsSync(selectionFile) ? readJson(selectionFile) : null
  return { registry, recipes, indexSource, definedTokens, scale, selection }
}

/* ── 刻度闭合 ──
   scale.json 只声明「哪些属性受管、数值从哪些令牌取」，一个数字都不写；
   这里把令牌展开成 px 数值集合。令牌改了刻度，规则自动跟随，不需要第二份枚举。 */

let scaleCache = null

export function loadScale() {
  if (scaleCache) return scaleCache
  const file = join(CONTRACT_ROOT, 'scale.json')
  if (!existsSync(file)) return (scaleCache = null)
  const scale = readJson(file)
  const raw = new Map()
  for (const rel of scale.sources || []) {
    const source = join(PKG_ROOT, rel)
    if (!existsSync(source)) continue
    for (const match of readFileSync(source, 'utf8').matchAll(/(--[a-z0-9-]+)\s*:\s*([^;{}]+)/g)) {
      const name = match[1]
      if (!raw.has(name)) raw.set(name, [])
      raw.get(name).push(match[2].trim())
    }
  }
  const cache = new Map()
  const expand = (name, depth = 0) => {
    if (cache.has(name)) return cache.get(name)
    const values = new Set()
    if (depth < 6) {
      for (const text of raw.get(name) || []) {
        for (const m of text.matchAll(/(-?\d+(?:\.\d+)?)px/g)) values.add(Math.abs(parseFloat(m[1])))
        for (const m of text.matchAll(/var\(\s*(--[a-z0-9-]+)/g)) {
          for (const v of expand(m[1], depth + 1)) values.add(v)
        }
      }
    }
    cache.set(name, values)
    return values
  }
  const groups = {}
  for (const [id, group] of Object.entries(scale.groups || {})) {
    const values = new Set()
    const prefixes = group.tokens || []
    for (const name of raw.keys()) {
      if (!prefixes.some((prefix) => name.startsWith(prefix))) continue
      for (const v of expand(name)) values.add(v)
    }
    groups[id] = { ...group, values: [...values].sort((a, b) => a - b) }
  }
  scaleCache = { ...scale, groups }
  return scaleCache
}

export function validateScale(scale, definedTokens, errors) {
  if (!scale) return
  if (scale.schemaVersion !== 1) issue(errors, 'scale.json 的 schemaVersion 必须为 1')
  for (const [id, group] of Object.entries(scale.groups || {})) {
    if (!group.properties?.length) issue(errors, `scale.json 的 ${id} 组缺少 properties`)
    if (!group.tokens?.length) issue(errors, `scale.json 的 ${id} 组缺少 tokens`)
    // 通配写错会静默失效，刻度凭空放宽；每个通配都必须真的命中令牌
    for (const prefix of group.tokens || []) {
      if (![...definedTokens].some((token) => token.startsWith(prefix))) {
        issue(errors, `scale.json 的 ${id} 组令牌前缀未命中任何已定义令牌：${prefix}`)
      }
    }
    if (!group.values.length) issue(errors, `scale.json 的 ${id} 组没有取到任何刻度值`)
  }
}

function issue(errors, message, hint) {
  errors.push(hint ? `${message} — ${hint}` : message)
}

function validateComponent(component, { indexSource, definedTokens, seenIds, seenNames }, errors) {
  if (!/^[a-z][a-z0-9-]+$/.test(component.id || '')) {
    issue(errors, `组件 id 非法：${component.id}`, '使用小写 kebab-case')
  }
  if (seenIds.has(component.id)) issue(errors, `组件 id 重复：${component.id}`)
  seenIds.add(component.id)

  if (!/^Eb[A-Z][A-Za-z0-9]+$/.test(component.name || '')) {
    issue(errors, `组件名非法：${component.name}`, '必须以 Eb 开头并使用 PascalCase')
  }
  if (seenNames.has(component.name)) issue(errors, `组件名重复：${component.name}`)
  seenNames.add(component.name)

  if (!COMPONENT_CATEGORIES.has(component.category)) {
    issue(errors, `${component.id} 的 category 非法：${component.category}`)
  }
  if (!COMPONENT_STATUSES.has(component.status)) {
    issue(errors, `${component.id} 的 status 非法：${component.status}`)
  }
  if (!indexSource.includes(component.name)) {
    issue(errors, `注册表组件 ${component.name} 未在 src/index.js 中导出`)
  }
  for (const field of ['useWhen', 'avoidWhen', 'states', 'a11y', 'forbidden']) {
    if (!Array.isArray(component[field]) || component[field].length === 0) {
      issue(errors, `${component.id} 缺少非空字段 ${field}`)
    }
  }
  if (!Array.isArray(component.slots) || !Array.isArray(component.events)) {
    issue(errors, `${component.id} 的 slots/events 必须是数组`)
  }
  for (const token of component.tokens || []) {
    if (!/^--eb-[a-z0-9-]+$/.test(token)) {
      issue(errors, `${component.id} 的令牌命名非法：${token}`)
    } else if (!definedTokens.has(token)) {
      issue(errors, `${component.id} 引用了未定义令牌：${token}`)
    }
  }

  // purpose 是 AI 判断「这个组件干什么」的第一手材料，一句话都说不清就没法选型
  if (typeof component.purpose !== 'string' || component.purpose.trim().length < 10) {
    issue(errors, `${component.id} 的 purpose 缺失或过短`, '至少一句话说清它解决什么问题')
  }

  // slots / events 只收录会影响选型与对接的那部分，但收录的必须完整，否则生成文档与被引用处都会失真
  for (const slot of component.slots || []) {
    if (!slot || typeof slot.name !== 'string' || !slot.name) {
      issue(errors, `${component.id} 的槽位缺少 name`)
    }
    if (!slot || typeof slot.purpose !== 'string' || !slot.purpose) {
      issue(errors, `${component.id} 的槽位 ${slot?.name || '?'} 缺少 purpose`)
    }
    for (const key of Object.keys(slot || {})) {
      if (key !== 'name' && key !== 'purpose') {
        issue(errors, `${component.id} 的槽位 ${slot.name} 含未定义字段 ${key}`)
      }
    }
  }
  for (const event of component.events || []) {
    if (!event || typeof event.name !== 'string' || !event.name) {
      issue(errors, `${component.id} 的事件缺少 name`)
    }
    if (!event || typeof event.payload !== 'string' || !event.payload) {
      issue(errors, `${component.id} 的事件 ${event?.name || '?'} 缺少 payload`)
    }
    for (const key of Object.keys(event || {})) {
      if (key !== 'name' && key !== 'payload') {
        issue(errors, `${component.id} 的事件 ${event.name} 含未定义字段 ${key}`)
      }
    }
  }

  // schema 声明 additionalProperties: false —— 多写的字段不会有人读，只会让人误以为契约支持它
  for (const key of Object.keys(component)) {
    if (!COMPONENT_FIELDS.has(key)) {
      issue(errors, `${component.id} 含未定义字段 ${key}`)
    }
  }
}

function validateRecipe(recipe, { componentsById, definedTokens, registry }, errors) {
  if (recipe.schemaVersion !== 1) issue(errors, `配方 ${recipe.id} 的 schemaVersion 必须为 1`)
  if (!RECIPE_STATUSES.has(recipe.status)) issue(errors, `配方 ${recipe.id} 的 status 非法`)
  if (!recipe.reference || !existsSync(resolve(REPO_ROOT, recipe.reference))) {
    issue(errors, `配方 ${recipe.id} 的 reference 文件不存在：${recipe.reference}`)
  }

  // 页面级配方（结构里出现工作区骨架）必须给可复制骨架，否则生成方又回到自由发挥
  const pageLevel = (recipe.structure || []).some((entry) => entry.component === 'data-workspace')
  if (pageLevel && !recipe.skeleton) {
    issue(errors, `配方 ${recipe.id} 是页面级配方，必须提供 skeleton`, '在 contracts/skeletons 下补一份可复制的最小页')
  }
  if (recipe.skeleton) {
    const file = resolve(REPO_ROOT, recipe.skeleton)
    if (!existsSync(file)) {
      issue(errors, `配方 ${recipe.id} 的骨架文件不存在：${recipe.skeleton}`)
    } else {
      // 骨架自己必须过页面规则：它是被抄写的样板，样板不合规等于没有约束
      const findings = checkVueSource(file, readFileSync(file, 'utf8'), registry)
      for (const finding of findings.filter((item) => item.severity === 'error')) {
        issue(errors, `配方 ${recipe.id} 的骨架不合规：${finding.file}:${finding.line} [${finding.rule}] ${finding.message}`)
      }
    }
  }

  for (const entry of recipe.components || []) {
    if (!componentsById.has(entry.id)) {
      issue(errors, `配方 ${recipe.id} 引用了未登记组件：${entry.id}`)
    }
  }

  for (const entry of recipe.structure || []) {
    const component = componentsById.get(entry.component)
    if (!component) {
      issue(errors, `配方 ${recipe.id} 结构引用了未登记组件：${entry.component}`)
      continue
    }
    const slots = new Set((component.slots || []).map((slot) => slot.name))
    if (!slots.has(entry.slot)) {
      issue(errors, `配方 ${recipe.id} 使用了 ${entry.component} 不存在的槽位：${entry.slot}`)
    }
    if (entry.requiredWhen !== undefined) {
      const when = entry.requiredWhen
      if (!when || typeof when !== 'object' || Array.isArray(when)) {
        issue(errors, `配方 ${recipe.id} 的 requiredWhen 必须是对象`)
      } else {
        if (!Array.isArray(when.fields) || !when.fields.length || when.fields.some((field) => typeof field !== 'string' || !field.trim())) {
          issue(errors, `配方 ${recipe.id} 的 requiredWhen.fields 必须是非空字符串数组`, '写明触发必需条件的字段名，例如 ["dept", "role"]')
        }
        if (when.description !== undefined && (typeof when.description !== 'string' || !when.description.trim())) {
          issue(errors, `配方 ${recipe.id} 的 requiredWhen.description 必须是非空字符串`)
        }
        for (const key of Object.keys(when)) {
          if (!['fields', 'description'].includes(key)) {
            issue(errors, `配方 ${recipe.id} 的 requiredWhen 含未定义字段 ${key}`)
          }
        }
      }
    }
  }

  const states = new Set((recipe.stateMatrix || []).map((entry) => entry.state))
  for (const state of REQUIRED_RECIPE_STATES) {
    if (!states.has(state)) issue(errors, `配方 ${recipe.id} 缺少必需状态：${state}`)
  }

  for (const token of recipe.tokens || []) {
    if (!definedTokens.has(token)) issue(errors, `配方 ${recipe.id} 引用了未定义令牌：${token}`)
  }

  for (const field of ['forbidden', 'acceptance', 'keyboard', 'dataShape']) {
    const value = recipe[field]
    if (!value || (Array.isArray(value) && value.length === 0)) {
      issue(errors, `配方 ${recipe.id} 缺少 ${field}`)
    }
  }
}

export function validateContract({ registry, recipes, indexSource, definedTokens, scale, selection }) {
  const errors = []
  if (registry.schemaVersion !== 1) issue(errors, '注册表 schemaVersion 必须为 1')
  const seenIds = new Set()
  const seenNames = new Set()
  for (const component of registry.components || []) {
    validateComponent(component, { indexSource, definedTokens, seenIds, seenNames }, errors)
  }
  const componentsById = new Map((registry.components || []).map((component) => [component.id, component]))
  for (const recipe of recipes) {
    validateRecipe(recipe, { componentsById, definedTokens, registry }, errors)
  }
  validateScale(scale, definedTokens, errors)
  if (selection) {
    validateSelection(selection, { componentsById, indexSource }, errors)
  }

  return {
    errors,
    stats: {
      components: registry.components?.length || 0,
      recipes: recipes.length,
      tokens: definedTokens.size,
      scaleGroups: Object.keys(scale?.groups || {}).length,
      selectionGroups: selection?.groups?.length || 0,
    },
  }
}

/**
 * 选型表是 AI 判断「该用哪个」的入口，比单个组件的 avoidWhen 更容易漂移：
 * 组件改名、下线、或凭印象写一个不存在的 id，都不会有人发现。所以逐个核对引用。
 */
const SELECTION_GROUP_FIELDS = new Set(['id', 'question', 'rule', 'misuse', 'options', 'commands'])
const SELECTION_OPTION_FIELDS = new Set(['component', 'when'])

function validateSelection(selection, { componentsById, indexSource }, errors) {
  if (selection.schemaVersion !== 1) issue(errors, '选型表 schemaVersion 必须为 1')
  if (!Array.isArray(selection.groups) || selection.groups.length === 0) {
    issue(errors, '选型表缺少 groups')
    return
  }
  const declaredCommands = new Set((selection.commands || []).map((c) => c.name))
  for (const command of selection.commands || []) {
    if (!/^Eb[A-Z][A-Za-z0-9]+$/.test(command.name || '')) {
      issue(errors, `命令式 API 命名非法：${command.name}`)
    } else if (!indexSource.includes(command.name)) {
      issue(errors, `命令式 API ${command.name} 未在 src/index.js 中导出`)
    }
    for (const field of ['when', 'invoke']) {
      if (typeof command[field] !== 'string' || !command[field].trim()) {
        issue(errors, `命令式 API ${command.name} 缺少 ${field}`)
      }
    }
  }
  const seen = new Set()
  for (const group of selection.groups) {
    if (!/^[a-z][a-z0-9-]+$/.test(group.id || '')) {
      issue(errors, `选型组 id 非法：${group.id}`)
    }
    if (seen.has(group.id)) issue(errors, `选型组 id 重复：${group.id}`)
    seen.add(group.id)
    for (const field of ['question', 'rule']) {
      if (typeof group[field] !== 'string' || !group[field].trim()) {
        issue(errors, `选型组 ${group.id} 缺少 ${field}`)
      }
    }
    for (const key of Object.keys(group)) {
      if (!SELECTION_GROUP_FIELDS.has(key)) issue(errors, `选型组 ${group.id} 含未定义字段 ${key}`)
    }
    for (const name of group.commands || []) {
      if (!declaredCommands.has(name)) {
        issue(errors, `选型组 ${group.id} 引用了未声明的命令式 API ${name}`)
      }
    }
    if (!Array.isArray(group.options) || group.options.length < 2) {
      issue(errors, `选型组 ${group.id} 至少要有两个候选，否则不构成选择`)
      continue
    }
    const inGroup = new Set()
    for (const option of group.options) {
      if (!option || typeof option.component !== 'string') {
        issue(errors, `选型组 ${group.id} 的候选缺少 component`)
        continue
      }
      const component = componentsById.get(option.component)
      if (!component) {
        issue(errors, `选型组 ${group.id} 引用了未登记组件 ${option.component}`)
      } else if (component.status === 'deprecated') {
        issue(errors, `选型组 ${group.id} 推荐了已下线组件 ${option.component}`)
      }
      if (inGroup.has(option.component)) {
        issue(errors, `选型组 ${group.id} 重复列出 ${option.component}`)
      }
      inGroup.add(option.component)
      if (typeof option.when !== 'string' || !option.when.trim()) {
        issue(errors, `选型组 ${group.id} 的候选 ${option.component} 缺少 when`)
      }
      for (const key of Object.keys(option)) {
        if (!SELECTION_OPTION_FIELDS.has(key)) {
          issue(errors, `选型组 ${group.id} 的候选 ${option.component} 含未定义字段 ${key}`)
        }
      }
    }
  }
}

function registryTagMap(registry) {
  const map = new Map()
  for (const component of registry.components || []) {
    const kebab = component.name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    map.set(kebab, component.name)
    map.set(component.name, component.name)
  }
  return map
}

function pushFinding(findings, rule, severity, file, source, index, message, hint) {
  findings.push({
    rule,
    severity,
    file: relative(REPO_ROOT, file),
    line: lineAt(source, index),
    message,
    hint,
  })
}

const CARD_TAGS = ['eb-widget', 'eb-board-card']

/**
 * 收集「把内距明确归零」的类名，以及类名自带通栏语义的（flush / no-padding / bare）。
 * 只认 padding 简写全零——`padding: 0 var(--x)` 这类水平仍有内距，不算。
 * 返回 name → 类名在 style 文本里的偏移，用于把告警指到声明处。
 */
function collectZeroPaddingClasses(styleText) {
  const found = new Map()
  for (const block of styleText.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selectors = block[1]
    const body = block[2]
    const zeroPadding = /(?:^|;)\s*padding\s*:\s*0(?:\s*!important)?\s*(?:;|$)/.test(body)
    const named = /\.([\w-]*(?:flush|no-padding|--bare)[\w-]*)/.test(selectors)
    if (!zeroPadding && !named) continue
    for (const cls of selectors.matchAll(/\.([\w-]+)/g)) {
      if (found.has(cls[1])) continue
      found.set(cls[1], block.index + selectors.indexOf(cls[0]))
    }
  }
  return found
}

/** 从开标签之后找到同名闭合标签的位置（按嵌套计数，自闭合不计层） */
function findClosingTag(template, from, tag) {
  const openRe = new RegExp(`<${tag}\\b[^>]*>`, 'g')
  const closeRe = new RegExp(`</${tag}\\s*>`, 'g')
  let depth = 1
  let index = from
  while (index < template.length) {
    openRe.lastIndex = index
    closeRe.lastIndex = index
    const open = openRe.exec(template)
    const close = closeRe.exec(template)
    if (!close) return -1
    if (open && open.index < close.index) {
      if (!open[0].endsWith('/>')) depth += 1
      index = open.index + open[0].length
      continue
    }
    depth -= 1
    if (depth === 0) return close.index
    index = close.index + close[0].length
  }
  return -1
}

function toKebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

/** 卡片里套卡片：栈扫描。自闭合的卡片照样算嵌套，只是不压栈 */
function findNestedCard(template) {
  const re = new RegExp(`<(/?)(${CARD_TAGS.map((tag) => tag.replace('-', '\\-')).join('|')})\\b[^>]*?(/?)>`, 'g')
  const stack = []
  for (const match of template.matchAll(re)) {
    if (match[1] === '/') {
      const index = stack.lastIndexOf(match[2])
      if (index >= 0) stack.length = index
      continue
    }
    if (stack.length) return match.index
    if (match[3] !== '/') stack.push(match[2])
  }
  return -1
}

/**
 * 结构类反模式：刻度与颜色管的是「写错了值」，这里管的是「整页的形态就错了」。
 * 每一条都能在不合规样本上命中、在六份参考页与骨架上 0 误报，判据都写成了一句话。
 */
function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '))
}

function isPugTemplate(source) {
  return /<template\b[^>]*\blang\s*=\s*(?:["']pug["']|pug(?=[\s>]))/i.test(source)
}

function containsFieldToken(haystack, field) {
  const token = String(field).toLowerCase()
  if (!token) return false
  if (!/^[a-z0-9_-]+$/.test(token)) return haystack.includes(token)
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

function findDeviation(deviations, { componentId = '', candidates = [], slot = '' }) {
  if (!Array.isArray(deviations)) return null
  return deviations.find((item) => {
    if (!item || typeof item !== 'object' || typeof item.reason !== 'string' || !item.reason.trim()) return false
    if (item.component && (item.component === componentId || candidates.includes(item.component))) return true
    if (item.slot && slot && item.slot === slot) return true
    return false
  }) || null
}

function checkStructure({ file, source, template, templateOffset, styleText, styleOffset, registry, recipes, findings, pugTemplate = false, options = {} }) {
  for (const match of styleText.matchAll(/\b(linear|radial|conic)-gradient\b/g)) {
    pushFinding(
      findings,
      'gradient',
      'error',
      file,
      source,
      styleOffset + match.index,
      `样式使用 ${match[0]}`,
      '默认外观不用渐变；层级靠表面色差、留白与字重',
    )
  }

  for (const match of styleText.matchAll(/grid-template-columns\s*:\s*repeat\(\s*(\d+)\s*,/g)) {
    if (Number(match[1]) < 3) continue
    pushFinding(
      findings,
      'card-grid',
      'warning',
      file,
      source,
      styleOffset + match.index,
      `网格固定重复 ${match[1]} 列`,
      '确认不是等大卡片阵列；多条记录优先 EbDataTable 或 EbBoard',
    )
  }

  if (pugTemplate) return

  /* 通栏容器里的表格：容器把内距归零后，表格首列只剩单元格自带的
     --eb-cell-pad-x(8px)，会贴着容器壁，与容器标题的 20px 差出一截。
     框架已为 EbSectionCard padding=false 与 workspace 主体自动补
     --eb-table-edge-pad；页面自写的 flush 面板不在其中，这里点名。 */
  const flushClasses = collectZeroPaddingClasses(styleText)
  for (const [name, styleIndex] of flushClasses) {
    const openRe = new RegExp(`<([a-z][\\w-]*)\\b[^>]*\\bclass="[^"]*(?<![\\w-])${name}(?![\\w-])[^"]*"[^>]*>`, 'g')
    for (const open of template.matchAll(openRe)) {
      const tag = open[1]
      // 框架容器自带边缘内距，不算问题
      if (tag === 'eb-section-card') continue
      if (/eb-section-card__body/.test(open[0])) continue
      const openEnd = open.index + open[0].length
      if (open[0].endsWith('/>')) continue
      const closeIndex = findClosingTag(template, openEnd, tag)
      if (closeIndex < 0) continue
      const inner = template.slice(openEnd, closeIndex)
      if (!/<(?:eb-data-table|eb-table)\b/.test(inner)) continue
      pushFinding(
        findings,
        'flush-table',
        'warning',
        file,
        source,
        styleOffset + styleIndex,
        `通栏容器 .${name} 内含表格，表格首列只余 8px 内距，会贴着容器壁`,
        '容器改用 EbSectionCard 的 padding=false（自动补 --eb-table-edge-pad），或给表格首末列补该令牌',
      )
    }
  }

  const nested = findNestedCard(template)
  if (nested >= 0) {
    pushFinding(
      findings,
      'nested-card',
      'error',
      file,
      source,
      templateOffset + nested,
      '卡片类组件里再套卡片',
      '卡片只承载独立模块；需要分区时用留白与字重，不叠卡片',
    )
  }

  for (const match of template.matchAll(/<(input|select|textarea)\b/g)) {
    pushFinding(
      findings,
      'raw-control',
      'error',
      file,
      source,
      templateOffset + match.index,
      `使用原生 <${match[1]}>`,
      '改用 EbInput / EbSelect / EbTextarea，保留校验、可访问性与密度档',
    )
  }

  for (const match of template.matchAll(/(?::style|style)\s*=\s*"[^"]*(#[0-9a-fA-F]{3,8}|rgba?\()/g)) {
    pushFinding(
      findings,
      'inline-color',
      'error',
      file,
      source,
      templateOffset + match.index,
      '模板内联样式里写颜色',
      '状态色与表面色走 --eb-* 令牌，写在样式块里',
    )
  }

  const componentTags = (template.match(/<(eb-[a-z0-9-]+|Eb[A-Z][A-Za-z0-9]+)\b/g) || []).length
  const templateLines = template.split('\n').filter((line) => line.trim()).length
  // 零组件 + 有数据渲染就已经是在自绘页面了，不必等到几十行
  if (!componentTags && (templateLines > 20 || /v-for=/.test(template))) {
    pushFinding(
      findings,
      'no-component',
      'error',
      file,
      source,
      templateOffset,
      `模板 ${templateLines} 行里没有用一个 Eb 组件`,
      '整页自绘会同时丢掉令牌、密度、可访问性与状态；从 contracts/skeletons 里选骨架',
    )
  }

  // 页面自报家门：声明配方后，配方里必需的结构组件必须真的在
  if (!template.includes('eb-data-workspace')) return
  const declared = /<!--\s*recipe:\s*([a-z0-9-]+)\s*-->/.exec(options.rawTemplate || template)
  if (!declared) {
    pushFinding(
      findings,
      'recipe-declared',
      'error',
      file,
      source,
      templateOffset,
      '工作区页面没有声明所用配方',
      '在根模板首行写 <!-- recipe: workspace-list -->，配方见 contracts/recipes',
    )
    return
  }
  const recipe = (recipes || []).find((item) => item.id === declared[1])
  if (!recipe) {
    pushFinding(
      findings,
      'recipe-declared',
      'error',
      file,
      source,
      templateOffset,
      `声明了不存在的配方：${declared[1]}`,
      '从 contracts/recipes 里选一个已登记的配方',
    )
    return
  }
  if (options.skipRecipeStructure) return
  const deviations = [...parsePageDeviations(source), ...(Array.isArray(options.deviations) ? options.deviations : [])]
  const required = [...new Set(
    (recipe.structure || [])
      .filter((entry) => isRecipeEntryRequired(entry, { dataShapeText: options.dataShapeText || '', source }))
      .map((entry) => entry.component),
  )]
  for (const id of required) {
    const component = (registry.components || []).find((item) => item.id === id)
    if (!component) continue
    const kebab = toKebab(component.name)
    if (template.includes(`<${kebab}`) || template.includes(`<${component.name}`)) continue
    const deviation = findDeviation(deviations, { componentId: id, candidates: [component.name, kebab] })
    const message = deviation
      ? `配方 ${recipe.id} 要求的 ${component.name} 没有出现在模板里（已声明偏离：${deviation.reason}）`
      : `配方 ${recipe.id} 要求的 ${component.name} 没有出现在模板里`
    pushFinding(
      findings,
      'recipe-declared',
      deviation ? 'warning' : 'error',
      file,
      source,
      templateOffset,
      message,
      deviation ? '偏离已记录；确认页面确实不需要该结构，或按 recipe.structure 补齐' : '要么补上该结构，要么换一个匹配的配方',
    )
  }
}


let propIndexCache = null

function scalePropIndex(scale) {
  if (propIndexCache && propIndexCache.scale === scale) return propIndexCache.map
  const map = new Map()
  for (const [id, group] of Object.entries(scale.groups || {})) {
    for (const prop of group.properties || []) map.set(prop, id)
  }
  propIndexCache = { scale, map }
  return map
}

/**
 * 刻度闭合：受管属性出现的每个 px 都必须落在令牌刻度上。
 * 允许集来自 scale.json 声明的令牌分组（loadScale 展开），不在这里维护第二份数字表。
 * max-width 交给 private-max-width，避免同一处报两条。
 */
function checkScaleStyles({ styleText, styleOffset, file, source, findings, scale }) {
  const propIndex = scalePropIndex(scale)
  const ignores = new Set((scale.ignoreProperties || []).map((prop) => prop.toLowerCase()))
  const patterns = (scale.ignorePatterns || []).map((pattern) => pattern.toLowerCase())
  const extra = new Set(scale.extra || [])
  const declarationRe = /(?:^|[;{}])\s*([a-z][a-z-]*)\s*:\s*([^;{}]+)/gm
  for (const match of styleText.matchAll(declarationRe)) {
    const prop = match[1].toLowerCase()
    if (prop === 'max-width' || ignores.has(prop)) continue
    const groupId = propIndex.get(prop)
    if (!groupId) continue
    const value = match[2]
    // 简写里混一个合法令牌不能让整条免检：剥掉 var() 后，剩下的裸数字照旧要过刻度。
    // calc / clamp / min / max 的结果不是字面值，整条跳过。
    const stripped = value.replace(/var\([^()]*\)/g, '').toLowerCase()
    if (patterns.some((pattern) => stripped.includes(pattern))) continue
    const numbers = [...stripped.matchAll(/(-?\d+(?:\.\d+)?)px/g)].map((m) => Math.abs(parseFloat(m[1])))
    if (!numbers.length) continue
    const group = scale.groups[groupId]
    const off = numbers.filter((n) => {
      if (n <= 1) return false
      if (extra.has(n)) return false
      if (group.values.includes(n)) return false
      if (group.grid && n % group.grid === 0) return false
      return true
    })
    if (!off.length) continue
    const unique = [...new Set(off)]
    const tiers = group.values.filter((n) => n > 1)
    // 尺寸组能取到二十多个令牌值，全列在提示里反而看不清；只列得短的档位
    const tiersText = tiers.length <= 12 ? `；档位令牌 ${tiers.join('/')}` : '；组件尺寸优先用挂件、面板与控件令牌'
    // match.index 可能指在上一条声明的分号上（正则的前导 [;{}] 会跨行吃缩进），
    // 审计注释与行号都要按属性名自身的偏移算
    const declStart = match.index + match[0].indexOf(prop)
    // 数据图形的柱间距、半像素对齐这类几何值不在节奏刻度上，允许就地说明。
    // 豁免必须带理由且仍然输出 warning，避免「加一行注释就消失」变成默认做法。
    const lineStart = styleText.lastIndexOf('\n', declStart) + 1
    const prevStart = styleText.lastIndexOf('\n', lineStart - 1) + 1
    const lineEnd = styleText.indexOf('\n', declStart)
    const context = styleText.slice(prevStart, lineEnd === -1 ? styleText.length : lineEnd)
    const audit = /\/\*\s*scale-audit:\s*([^\s*][^*]{3,}?)\s*\*\//.exec(context)
    pushFinding(
      findings,
      'off-scale',
      audit ? 'warning' : 'error',
      file,
      source,
      styleOffset + declStart,
      `${prop} 出现刻度外数值 ${unique.map((n) => `${n}px`).join('、')}${audit ? `（已标注：${audit[1]}）` : ''}`,
      group.grid
        ? `按 ${group.grid}px 基线取整${tiersText}`
        : `${group.label}只认 ${tiers.join('/')}`,
    )
  }
}

/**
 * 取 SFC 的根模板块。页面里会嵌套 <template #slot>，非贪婪正则会在第一个嵌套块处截断，
 * 所以优先按行首定位：根 <template> 与根 </template> 都顶格书写，嵌套块有缩进。
 * 整个根模板写在同一行时（测试夹具），退回到离得最近的 </template>。
 */
function extractTemplate(source) {
  const open = /^<template\b[^>]*>/m.exec(source) || /<template\b[^>]*>/.exec(source)
  if (!open) return { text: '', offset: 0 }
  const start = open.index + open[0].length
  const close = source.indexOf('\n</template>', start)
  const end = close === -1 ? source.indexOf('</template>', start) : close
  return { text: source.slice(start, end === -1 ? source.length : end), offset: start }
}

let recipesCache = null

function getRecipes() {
  if (!recipesCache) {
    const recipeDir = join(CONTRACT_ROOT, 'recipes')
    recipesCache = existsSync(recipeDir)
      ? readdirSync(recipeDir)
          .filter((name) => name.endsWith('.json'))
          .sort()
          .map((name) => readJson(join(recipeDir, name)))
      : []
  }
  return recipesCache
}

/**
 * 组件类名归属：base 类名 → 拥有它的组件。
 *
 * 页面自己写 eb-* 类名、模板里却没有对应组件，等于照着组件的样子重画了一遍
 * （上一轮删掉的手写头像组就是这样）。难点是类名前缀与组件 id 并不总是同名：
 * data-workspace 的类名是 .eb-workspace__*，靠 id 推导会漏检。
 * 所以按「这个 base 在哪份组件源码里出现最多」统计归属，父组件引用子组件类名时，
 * 子组件在自己的文件里出现次数更多，归属仍然正确。
 */
let classOwnerCache = null

const EB_CLASS_RE = /eb-[a-z][a-z0-9]*(?:-[a-z0-9]+)*/g

function collectEbClassCounts(text, counts) {
  for (const match of text.matchAll(/\.(eb-[a-z0-9-]+)/g)) {
    counts.set(match[1], (counts.get(match[1]) || 0) + 1)
  }
  for (const match of text.matchAll(/class="([^"]*)"/g)) {
    for (const token of match[1].match(EB_CLASS_RE) || []) {
      counts.set(token, (counts.get(token) || 0) + 1)
    }
  }
}

function baseOfClass(token) {
  return token.split('__')[0].replace(/--.*$/, '')
}

function computeComponentClassOwners() {
  const owners = new Map()
  const indexFile = join(PKG_ROOT, 'src/index.js')
  if (!existsSync(indexFile)) return owners
  const indexSource = readFileSync(indexFile, 'utf8')

  const entries = []
  for (const match of indexSource.matchAll(/import\s+(?:(\w+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s+'([^']+)'/g)) {
    const [, defaultName, named, rel] = match
    const names = []
    if (defaultName) names.push(defaultName)
    if (named) {
      for (const part of named.split(',')) {
        const name = part.trim().split(/\s+as\s+/).pop()
        if (/^Eb[A-Z]/.test(name)) names.push(name)
      }
    }
    if (!names.length) continue
    let file = join(PKG_ROOT, 'src', rel.replace(/^\.\//, ''))
    const isFile = (p) => existsSync(p) && statSync(p).isFile()
    if (!isFile(file)) {
      const found = ['.vue', '.ts', '/index.vue', '/index.ts'].find((suffix) => isFile(file + suffix))
      file = found ? file + found : null
    }
    if (!file) continue
    entries.push({ names, file })
  }

  const perComponent = new Map()
  for (const { names, file } of entries) {
    if (!file || !existsSync(file)) continue
    const counts = new Map()
    collectEbClassCounts(readFileSync(file, 'utf8'), counts)
    const dir = dirname(file)
    if (existsSync(dir)) {
      for (const sibling of readdirSync(dir)) {
        if (sibling.endsWith('.css')) {
          collectEbClassCounts(readFileSync(join(dir, sibling), 'utf8'), counts)
        }
      }
    }
    for (const name of names) {
      perComponent.set(name, counts)
    }
  }

  const tally = new Map()
  for (const [name, counts] of perComponent) {
    for (const [token, count] of counts) {
      const base = baseOfClass(token)
      if (!tally.has(base)) tally.set(base, new Map())
      const byName = tally.get(base)
      byName.set(name, (byName.get(name) || 0) + count)
    }
  }
  for (const [base, byName] of tally) {
    let best = null
    for (const [name, count] of byName) {
      if (!best || count > best.count) best = { name, count }
    }
    if (best && best.count >= 2) owners.set(base, best.name)
  }
  return owners
}

/** 供发布包携带：消费方没有业务源码时直接从 contracts/class-owners.json 读归属表 */
export function buildClassOwnersData() {
  return Object.fromEntries([...computeComponentClassOwners().entries()].sort(([a], [b]) => a.localeCompare(b)))
}

function componentClassOwners() {
  if (classOwnerCache) return classOwnerCache
  const precomputed = join(CONTRACT_ROOT, 'class-owners.json')
  if (existsSync(precomputed)) {
    classOwnerCache = new Map(Object.entries(readJson(precomputed)))
    return classOwnerCache
  }
  classOwnerCache = computeComponentClassOwners()
  return classOwnerCache
}

export function checkVueSource(file, source, registry, options = {}) {
  const findings = []
  const tagMap = registryTagMap(registry)
  const pugTemplate = isPugTemplate(source)
  const { text: rawTemplate, offset: templateOffset } = extractTemplate(source)
  const template = stripHtmlComments(rawTemplate)
  const styles = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
  const styleText = styles.map((match) => match[1]).join('\n')
  const styleOffset = styles.length ? source.indexOf(styleText) : 0

  if (pugTemplate && !options.skipPugFinding) {
    pushFinding(
      findings,
      'pug-template',
      'error',
      file,
      source,
      0,
      '页面使用 <template lang="pug">，静态检查暂不支持 Pug 模板结构',
      '把模板转为标准 HTML 模板后再验收；可参考配方骨架 contracts/skeletons/<配方>.vue',
    )
  }

  const tagRe = /<(eb-[a-z0-9-]+|Eb[A-Z][A-Za-z0-9]+)\b/g
  const seenUnknown = new Set()
  const usedTags = new Set()
  if (!pugTemplate) {
    for (const match of template.matchAll(tagRe)) {
      const tag = match[1]
      usedTags.add(tag.toLowerCase())
      const registeredName = tagMap.get(tag)
      if (registeredName) usedTags.add(registeredName.toLowerCase())
      if (!tagMap.has(tag) && !seenUnknown.has(tag)) {
        seenUnknown.add(tag)
        pushFinding(
          findings,
          'unknown-component',
          'error',
          file,
          source,
          templateOffset + match.index,
          `组件 <${tag}> 未在 contracts/components.json 登记`,
          '先在注册表登记组件用途、槽位与状态',
        )
      }
    }

    // 手写组件类名：模板或样式里写了 eb-* 内部类名，模板里却没有对应组件。
    // 这不是「样式复用」，是照着组件重画了一遍——组件库有能力却被绕开。
    const owners = componentClassOwners()
    const reportedClasses = new Set()
    const classUses = []
    for (const match of template.matchAll(/class="([^"]*)"/g)) {
      for (const token of match[1].match(EB_CLASS_RE) || []) {
        classUses.push({ token, index: templateOffset + match.index })
      }
    }
    for (const match of styleText.matchAll(/\.(eb-[a-z0-9-]+)/g)) {
      classUses.push({ token: match[1], index: styleOffset + match.index })
    }
    for (const { token, index } of classUses) {
      const base = baseOfClass(token)
      if (reportedClasses.has(base)) continue
      const ownerName = owners.get(base)
      if (!ownerName) continue
      if (usedTags.has(base) || usedTags.has(ownerName.toLowerCase())) continue
      reportedClasses.add(base)
      pushFinding(
        findings,
        'hand-rolled',
        'warning',
        file,
        source,
        index,
        `手写组件类名 ${base}，但模板里没有用 ${ownerName}`,
        `改用 <${ownerName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}>；确实要自定义结构时就别复用组件的类名`,
      )
    }
  }

  for (const match of source.matchAll(/:deep\s*\(/g)) {
    pushFinding(
      findings,
      'private-dom',
      'error',
      file,
      source,
      match.index,
      '使用 :deep() 穿透组件私有 DOM',
      '改用公共 props、槽位或组件令牌',
    )
  }

  for (const match of styleText.matchAll(/!important/g)) {
    pushFinding(
      findings,
      'important',
      'error',
      file,
      source,
      styleOffset + match.index,
      '样式使用 !important',
      '通过令牌或更高层组合解决优先级',
    )
  }

  for (const match of styleText.matchAll(/transition\s*:\s*all\b/g)) {
    pushFinding(
      findings,
      'transition-all',
      'error',
      file,
      source,
      styleOffset + match.index,
      '使用 transition: all',
      '显式列出过渡属性，避免布局属性被动动画',
    )
  }

  for (const match of styleText.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g)) {
    const lineStart = styleText.lastIndexOf('\n', match.index) + 1
    const line = styleText.slice(lineStart, styleText.indexOf('\n', match.index)).trim()
    if (line.startsWith('--')) continue
    pushFinding(
      findings,
      'hardcoded-color',
      'error',
      file,
      source,
      styleOffset + match.index,
      `样式中出现硬编码颜色：${match[0]}`,
      '改用 --eb-* / --eb-* 语义令牌',
    )
  }

  for (const match of styleText.matchAll(/max-width\s*:\s*([^;]+);/g)) {
    if (!/\d+px/.test(match[1])) continue
    const lineStart = styleText.lastIndexOf('\n', match.index) + 1
    const line = styleText.slice(lineStart, styleText.indexOf('\n', match.index)).trim()
    if (line.startsWith('@media')) continue
    pushFinding(
      findings,
      'private-max-width',
      'error',
      file,
      source,
      styleOffset + match.index,
      `页面私写像素宽度：${match[0]}`,
      '使用布局档位令牌或组件容器',
    )
  }

  const scale = loadScale()
  if (scale) checkScaleStyles({ styleText, styleOffset, file, source, findings, scale })

  checkStructure({
    file,
    source,
    template,
    templateOffset,
    styleText,
    styleOffset,
    registry,
    recipes: getRecipes(),
    findings,
    pugTemplate,
    options: { ...options, rawTemplate },
  })

  if (!pugTemplate) {
    for (const match of template.matchAll(/<button\b[^>]*>/g)) {
      const tag = match[0]
      if (!/icon-btn/.test(tag)) continue
      if (!/aria-label=|title=/.test(tag)) {
        pushFinding(
          findings,
          'icon-button-name',
          'error',
          file,
          source,
          templateOffset + match.index,
          '图标按钮缺少可访问名称',
          '补充 aria-label 或 title',
        )
      }
    }

    if (/v-html\s*=/.test(template)) {
      const index = template.indexOf('v-html')
      pushFinding(findings, 'v-html', 'error', file, source, templateOffset + index, '模板使用 v-html', '改为结构化组件或显式清洗')
    }

    if (template.includes('eb-data-workspace')) {
      if (!/:state\s*=/.test(template)) {
        pushFinding(
          findings,
          'workspace-state',
          'error',
          file,
          source,
          templateOffset,
          'EbDataWorkspace 未绑定 :state',
          '显式提供 default/loading/empty/error',
        )
      }
      for (const state of ['loading', 'empty', 'error']) {
        if (!new RegExp(`['"\`]${state}['"\`]`).test(source)) {
          pushFinding(
            findings,
            'workspace-state',
            'error',
            file,
            source,
            templateOffset,
            `EbDataWorkspace 缺少 ${state} 状态处理`,
            '在状态计算或模板中覆盖该状态',
          )
        }
      }
      if (!/@retry\s*=/.test(template)) {
        pushFinding(
          findings,
          'workspace-retry',
          'error',
          file,
          source,
          templateOffset,
          'EbDataWorkspace 异常态未接 @retry',
          '错误状态必须提供可执行恢复入口',
        )
      }
      if (/<table\b/.test(template)) {
        const index = template.search(/<table\b/)
        pushFinding(
          findings,
          'raw-table',
          'error',
          file,
          source,
          templateOffset + index,
          '默认外观工作区直接使用原生 <table>',
          '使用 EbDataTable 或 EbTable 以保留键盘与列能力',
        )
      }
    }

    const formFields = (template.match(/<eb-input\b|<eb-textarea\b|<select\b/g) || []).length
    if (formFields > 8) {
      pushFinding(
        findings,
        'form-density',
        'warning',
        file,
        source,
        templateOffset,
        `页面包含 ${formFields} 个可输入控件`,
        '超过 8 个字段时分组、分步或折叠高级选项',
      )
    }

    /* 对话框里的主按钮属于对话框自己那一屏，不计入页面同屏数量；
       条件槽位（选择后、空态、Inspector）里的主按钮仍计入。静态计数分不清上下文，
       使用方确认过各主按钮不会同屏后，可在根模板里写
       <!-- primary-audit: 各主按钮所属上下文 --> 说明，写明后不再提示 */
    const pageTemplate = template.replace(/<eb-dialog\b[^>]*>([\s\S]*?)<\/eb-dialog>/g, '')
    // 原理 2：提示写成文字（页头摘要、行尾注记、下一步卡片），不横贯页面。Alert 只属于对话框内部。
    for (const match of pageTemplate.matchAll(/<eb-alert\b/g)) {
      pushFinding(
        findings,
        'page-alert',
        'warning',
        file,
        source,
        templateOffset + match.index,
        '页面直接使用 EbAlert',
        '摘要写页头 description，告警写筛选行尾注记，解释写详情页的下一步；Alert 只用在对话框里',
      )
    }
    const primaryActions = (pageTemplate.match(/<eb-button\b[^>]*type="primary"/g) || []).length
    const audited = /<!--\s*primary-audit:\s*\S/.test(rawTemplate)
    if (primaryActions > 3 && !audited) {
      pushFinding(
        findings,
        'primary-actions',
        'warning',
        file,
        source,
        templateOffset,
        `对话框之外有 ${primaryActions} 处 primary 按钮`,
        '确认任意一屏同时可见的强调主操作不超过 2 个',
      )
    }
  }

  for (const match of source.matchAll(/console\.(log|debug)\s*\(/g)) {
    pushFinding(
      findings,
      'console',
      'warning',
      file,
      source,
      match.index,
      '源码保留调试输出',
      '提交前移除或改用项目日志设施',
    )
  }

  return findings
}

export function checkPaths(paths, registry) {
  const files = paths.flatMap((path) => walkFiles(resolve(REPO_ROOT, path)))
  const findings = files.flatMap((file) => checkVueSource(file, readFileSync(file, 'utf8'), registry))
  return { files, findings }
}

export function renderRegistryMarkdown(registry) {
  const lines = [
    '# 组件注册表',
    '',
    `契约版本：\`${registry.contractVersion}\` · 组件：${registry.components.length} 个 · 状态：\`${registry.status}\``,
    '',
    registry.coverage?.note || '',
    '',
    '| 组件 | 分类 | 状态 | 用途 |',
    '| --- | --- | --- | --- |',
  ]
  for (const component of registry.components) {
    lines.push(`| \`${component.name}\` | ${component.category} | ${component.status} | ${component.purpose} |`)
  }
  lines.push('', '## 槽位、状态与约束', '')
  for (const component of registry.components) {
    lines.push(`### ${component.name}`, '')
    lines.push(`- 用途：${component.purpose}`)
    lines.push(`- 适用：${component.useWhen.join('；')}`)
    lines.push(`- 不适用：${component.avoidWhen.join('；')}`)
    lines.push(`- 槽位：${component.slots.length ? component.slots.map((slot) => `\`${slot.name}\``).join('、') : '无'}`)
    lines.push(`- 状态：${component.states.join('、')}`)
    lines.push(`- 令牌：${component.tokens.map((token) => `\`${token}\``).join('、') || '无'}`)
    lines.push(`- 禁止：${component.forbidden.join('；')}`)
    lines.push('')
  }
  return `${lines.join('\n').trim()}\n`
}

export function renderSelectionMarkdown(selection, registry) {
  const nameOf = new Map(registry.components.map((component) => [component.id, component.name]))
  const lines = [
    '# 组件选型表',
    '',
    selection.intent,
    '',
    '## 怎么用',
    '',
    ...selection.howToUse.map((line) => `- ${line}`),
    '',
  ]
  if (selection.commands?.length) {
    lines.push('## 命令式 API', '', '| API | 何时用 | 调用 |', '| --- | --- | --- |')
    for (const command of selection.commands) {
      lines.push(`| \`${command.name}\` | ${command.when} | \`${command.invoke}\` |`)
    }
    lines.push('')
  }
  for (const group of selection.groups) {
    lines.push(`## ${group.question}`, '')
    lines.push(`**判断顺序**：${group.rule}`, '')
    lines.push('| 优先 | 组件 | 何时选它 |', '| --- | --- | --- |')
    group.options.forEach((option, index) => {
      const name = nameOf.get(option.component) || option.component
      lines.push(`| ${index + 1} | \`${name}\` | ${option.when} |`)
    })
    lines.push('')
    if (group.commands?.length) {
      lines.push(`命令式入口：${group.commands.map((name) => `\`${name}\``).join('、')}`, '')
    }
    if (group.misuse?.length) {
      lines.push('常见错配：')
      for (const item of group.misuse) lines.push(`- ${item}`)
      lines.push('')
    }
  }
  return `${lines.join('\n').trim()}\n`
}

export function renderRecipeMarkdown(recipe, registry) {
  const byId = new Map(registry.components.map((component) => [component.id, component]))
  const lines = [
    `# ${recipe.title}`,
    '',
    `配方：\`${recipe.id}\` · 版本：${recipe.version} · 状态：\`${recipe.status}\``,
    '',
    recipe.intent,
    '',
    '## 主路径',
    '',
    recipe.primaryTask,
    '',
    '## 使用组件',
    '',
    '| 组件 | 角色 |',
    '| --- | --- |',
  ]
  for (const entry of recipe.components) {
    const component = byId.get(entry.id)
    lines.push(`| \`${component?.name || entry.id}\` | ${entry.role} |`)
  }
  lines.push('', '## 结构', '', '| 顺序 | 槽位 | 组件 | 必需 | 规则 |', '| --- | --- | --- | --- | --- |')
  for (const entry of recipe.structure) {
    const component = byId.get(entry.component)
    const required = entry.required
      ? entry.requiredWhen
        ? `条件（${entry.requiredWhen.description || entry.requiredWhen.fields?.join('/') || ''}）`
        : '是'
      : '否'
    lines.push(`| ${entry.order} | \`${entry.slot}\` | \`${component?.name || entry.component}\` | ${required} | ${entry.rule} |`)
  }
  lines.push('', '## 状态矩阵', '', '| 状态 | 行为 |', '| --- | --- |')
  for (const entry of recipe.stateMatrix) lines.push(`| ${entry.state} | ${entry.behavior} |`)
  lines.push('', '## 键盘路径', '', '| 按键 | 行为 |', '| --- | --- |')
  for (const entry of recipe.keyboard) lines.push(`| \`${entry.keys}\` | ${entry.behavior} |`)
  lines.push('', '## 禁止', '')
  for (const item of recipe.forbidden) lines.push(`- ${item}`)
  lines.push('', '## 验收', '')
  recipe.acceptance.forEach((item, index) => lines.push(`${index + 1}. ${item}`))
  lines.push('', '## 校验', '')
  lines.push('```bash')
  lines.push('pnpm spec:contract')
  lines.push('pnpm spec:check')
  lines.push('```')
  if (recipe.skeleton) {
    lines.push('', '## 骨架', '')
    lines.push(`可直接复制：\`${recipe.skeleton}\``)
    lines.push('', '骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。')
  }
  lines.push('', `参考实现：\`${recipe.reference}\``)
  return `${lines.join('\n').trim()}\n`
}
