/**
 * Vue SFC 编译与模板 AST；不依赖任何具体组件或配方。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { REPO_ROOT, makeDiagnostic } from './shared.mjs'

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
    slotAssignments: [],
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
  const slotAssignments = []
  const comments = []
  let documentIndex = 0
  const walkNode = (node, stack, path = []) => {
    if (!node) return
    if (node.type === TEMPLATE_NODE_COMMENT) {
      comments.push({ content: node.content || '' })
      return
    }
    if (node.type === TEMPLATE_NODE_ELEMENT) {
      const index = documentIndex++
      const entry = {
        tag: node.tag,
        lowerTag: String(node.tag || '').toLowerCase(),
        slots: new Set(),
        line: node.loc?.start?.line || 0,
        documentIndex: index,
        path,
        ancestors: stack.map((item) => item.documentIndex),
        parentIndex: stack.length ? stack[stack.length - 1].documentIndex : null,
      }
      const slotName = slotDirectiveName((node.props || []).find((prop) => prop.type === 7 && prop.name === 'slot'))
      if (slotName) entry.slotName = slotName
      if (slotName && stack.length) {
        const owner = stack[stack.length - 1]
        owner.slots.add(slotName)
        slotAssignments.push({
          ownerComponent: owner.lowerTag,
          ownerIndex: owner.documentIndex,
          slot: slotName,
          documentIndex: index,
          path,
          line: entry.line,
        })
      }
      nodes.push(entry)
      const children = node.children || []
      children.forEach((child, childIndex) => walkNode(child, [...stack, entry], [...path, childIndex]))
      return
    }
    const children = node.children || []
    children.forEach((child, childIndex) => walkNode(child, stack, [...path, childIndex]))
  }
  const rootChildren = ast.children || []
  rootChildren.forEach((child, childIndex) => walkNode(child, [], [childIndex]))
  const recipeComment = comments.find((comment) => /^\s*recipe:\s*[a-z0-9-]+\s*$/.test(comment.content))
  return {
    ...empty,
    available: true,
    nodes,
    slotAssignments,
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

export { extractDeclaredRecipeFromText }
