import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const PKG_ROOT = resolve(__dirname, '../..')
export const REPO_ROOT = resolve(PKG_ROOT, '../..')
export const CONTRACT_ROOT = join(PKG_ROOT, 'ng')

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
  return { registry, recipes, indexSource, definedTokens }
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
}

function validateRecipe(recipe, { componentsById, definedTokens }, errors) {
  if (recipe.schemaVersion !== 1) issue(errors, `配方 ${recipe.id} 的 schemaVersion 必须为 1`)
  if (!RECIPE_STATUSES.has(recipe.status)) issue(errors, `配方 ${recipe.id} 的 status 非法`)
  if (!recipe.reference || !existsSync(resolve(REPO_ROOT, recipe.reference))) {
    issue(errors, `配方 ${recipe.id} 的 reference 文件不存在：${recipe.reference}`)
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

export function validateContract({ registry, recipes, indexSource, definedTokens }) {
  const errors = []
  if (registry.schemaVersion !== 1) issue(errors, '注册表 schemaVersion 必须为 1')
  const seenIds = new Set()
  const seenNames = new Set()
  for (const component of registry.components || []) {
    validateComponent(component, { indexSource, definedTokens, seenIds, seenNames }, errors)
  }
  const componentsById = new Map((registry.components || []).map((component) => [component.id, component]))
  for (const recipe of recipes) {
    validateRecipe(recipe, { componentsById, definedTokens }, errors)
  }

  return {
    errors,
    stats: {
      components: registry.components?.length || 0,
      recipes: recipes.length,
      tokens: definedTokens.size,
    },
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

export function checkVueSource(file, source, registry) {
  const findings = []
  const tagMap = registryTagMap(registry)
  const { text: template, offset: templateOffset } = extractTemplate(source)
  const styles = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
  const styleText = styles.map((match) => match[1]).join('\n')
  const styleOffset = styles.length ? source.indexOf(styleText) : 0

  const tagRe = /<(eb-[a-z0-9-]+|Eb[A-Z][A-Za-z0-9]+)\b/g
  const seenUnknown = new Set()
  for (const match of template.matchAll(tagRe)) {
    const tag = match[1]
    if (!tagMap.has(tag) && !seenUnknown.has(tag)) {
      seenUnknown.add(tag)
      pushFinding(
        findings,
        'unknown-component',
        'error',
        file,
        source,
        templateOffset + match.index,
        `组件 <${tag}> 未在 ng/components.json 登记`,
        '先在注册表登记组件用途、槽位与状态',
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
      '改用 --eb-* / --eb-ng-* 语义令牌',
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

  for (const match of template.matchAll(/<button\b[^>]*>/g)) {
    const tag = match[0]
    if (!/ng-icon-btn|icon-btn/.test(tag)) continue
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
        'NG 工作区直接使用原生 <table>',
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
     <!-- ng-primary-audit: 各主按钮所属上下文 --> 说明，写明后不再提示 */
  const pageTemplate = template.replace(/<eb-dialog\b[^>]*>([\s\S]*?)<\/eb-dialog>/g, '')
  const primaryActions = (pageTemplate.match(/<eb-button\b[^>]*type="primary"/g) || []).length
  const audited = /<!--\s*ng-primary-audit:\s*\S/.test(template)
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
    '# NG 组件注册表',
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
    lines.push(`| ${entry.order} | \`${entry.slot}\` | \`${component?.name || entry.component}\` | ${entry.required ? '是' : '否'} | ${entry.rule} |`)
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
  lines.push('pnpm ng:contract')
  lines.push('pnpm ng:check')
  lines.push('```')
  lines.push('', `参考实现：\`${recipe.reference}\``)
  return `${lines.join('\n').trim()}\n`
}
