/**
 * 模板必需结构、槽位与顺序判定；verify 与 adopt 共用同一口径。
 * order 只在同一结构容器内比较：具名槽取其 template 位置，默认槽取实际内容位置，
 * 避免把嵌套子组件的逻辑角色顺序误当成页面文档顺序。
 */
import { componentTagCandidates } from './catalog.mjs'
import { isRecipeEntryRequired, dataShapeTextOf, findDeviation } from './recipes.mjs'

function tagSetFor(componentId, pkg) {
  return new Set(componentTagCandidates(componentId, pkg).map((tag) => tag.toLowerCase()))
}

function templateNodesFor(templateInfo, candidates) {
  const lowers = new Set(candidates.map((tag) => String(tag).toLowerCase()))
  return templateInfo.nodes.filter((node) => lowers.has(node.lowerTag))
}

/**
 * 为一个结构条目找锚点。锚点带 parentIndex，顺序只与同父容器的条目比较。
 * - 具名槽：owner 上的 <template #slot> 节点；
 * - 有具名槽的组件取默认内容：显式 #default 优先，否则取首个非槽直接子节点；
 * - 普通组件/容器：组件节点本身（section 等页面流容器按自身起点参与排序）。
 */
function anchorsForEntry(entry, templateInfo, pkg) {
  const candidates = componentTagCandidates(entry.component, pkg)
  if (!candidates.length) return []
  const tags = new Set(candidates.map((tag) => String(tag).toLowerCase()))
  const assignments = templateInfo.slotAssignments || []

  if (entry.slot && entry.slot !== 'default') {
    return assignments
      .filter((item) => tags.has(item.ownerComponent) && item.slot === entry.slot)
      .map((item) => ({
        documentIndex: item.documentIndex,
        parentIndex: item.ownerIndex,
        line: item.line,
      }))
  }

  const anchors = []
  for (const node of templateInfo.nodes.filter((item) => tags.has(item.lowerTag))) {
    const ownedSlots = assignments.filter((item) => item.ownerIndex === node.documentIndex)
    const explicitDefault = ownedSlots.find((item) => item.slot === 'default')
    if (explicitDefault) {
      anchors.push({
        documentIndex: explicitDefault.documentIndex,
        parentIndex: node.documentIndex,
        line: explicitDefault.line,
      })
      continue
    }
    if (ownedSlots.length) {
      const implicitContent = templateInfo.nodes.find((child) =>
        child.parentIndex === node.documentIndex && !child.slotName)
      if (implicitContent) {
        anchors.push({
          documentIndex: implicitContent.documentIndex,
          parentIndex: node.documentIndex,
          line: implicitContent.line,
        })
        continue
      }
    }
    anchors.push({
      documentIndex: node.documentIndex,
      parentIndex: node.parentIndex,
      line: node.line,
    })
  }
  return anchors
}

function entryLabel(entry, pkg) {
  const target = componentTagCandidates(entry.component, pkg)[0] || entry.component
  return entry.slot && entry.slot !== 'default' ? `<${target}> #${entry.slot}` : `<${target}>`
}

/**
 * 同父容器内按 order 升序寻找严格递增的文档位置子序列。
 * 同一组件多次出现时允许选择任一满足顺序的实例（例如页面有多个 EvSection）。
 */
function evaluateStructureOrder(relevant, templateInfo, pkg, deviations) {
  const scopes = new Map()
  for (const entry of relevant) {
    const anchors = anchorsForEntry(entry, templateInfo, pkg)
    if (!anchors.length) continue
    for (const anchor of anchors) {
      const parentKey = anchor.parentIndex === null || anchor.parentIndex === undefined
        ? 'root'
        : anchor.parentIndex
      if (!scopes.has(parentKey)) scopes.set(parentKey, new Map())
      const scopeEntries = scopes.get(parentKey)
      if (!scopeEntries.has(entry.order)) {
        scopeEntries.set(entry.order, { entry, anchors: [] })
      }
      scopeEntries.get(entry.order).anchors.push(anchor)
    }
  }

  const violations = []
  for (const scopeEntries of scopes.values()) {
    const sequence = [...scopeEntries.values()].sort((a, b) => a.entry.order - b.entry.order)
    if (sequence.length < 2) continue
    let cursor = -1
    let previous = null
    for (const item of sequence) {
      const candidates = [...item.anchors].sort((a, b) => a.documentIndex - b.documentIndex)
      const next = candidates.find((anchor) => anchor.documentIndex > cursor)
      if (!next) {
        const { entry } = item
        const candidatesTags = componentTagCandidates(entry.component, pkg)
        const deviation = findDeviation(deviations, {
          componentId: entry.component,
          candidates: candidatesTags,
          slot: entry.slot,
        })
        violations.push({
          kind: 'order',
          order: entry.order,
          componentId: entry.component,
          candidates: candidatesTags,
          slot: entry.slot || 'default',
          previousOrder: previous?.entry.order ?? null,
          previousComponent: previous?.entry.component ?? null,
          previousSlot: previous?.entry.slot || 'default',
          label: entryLabel(entry, pkg),
          previousLabel: previous ? entryLabel(previous.entry, pkg) : '前序结构',
          line: candidates[0]?.line || 1,
          deviation,
        })
        break
      }
      cursor = next.documentIndex
      previous = item
    }
  }
  return violations
}

function evaluateRequiredStructure(recipe, pkg, templateInfo, { plan = null, source = '', deviations = [] } = {}) {
  const dataShapeText = dataShapeTextOf(plan)
  const structure = recipe.structure || []
  const requiredEntries = structure.filter((entry) =>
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

  // 条件必需的条目仅在条件命中时参与；可选项缺省跳过，出现时参与同容器顺序比较。
  const relevant = structure.filter((entry) => {
    if (isRecipeEntryRequired(entry, { dataShapeText, source })) return true
    if (entry.required) return false
    return anchorsForEntry(entry, templateInfo, pkg).length > 0
  })
  const orderViolations = evaluateStructureOrder(relevant, templateInfo, pkg, deviations)
  return [...missing, ...orderViolations]
}

export { evaluateRequiredStructure }
