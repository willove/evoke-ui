/**
 * 配方检索、契约校验与治理审计。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { REPO_ROOT, RECIPE_AUDIT_PATH, RECIPE_STATUSES, makeDiagnostic, summarize, RECIPE_REQUIRED_FIELDS } from './shared.mjs'
import { registryItems, resolveRecipeAsset, componentTagCandidates } from './catalog.mjs'
import { analyzeVueTemplate, checkVueCompile } from './vue.mjs'
import { validateRuntimeConfig } from './runtime.mjs'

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
  const seenStructureOrders = new Map()
  for (const entryItem of recipe.structure || []) {
    if (!entryItem.component || !componentIds.has(entryItem.component)) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 structure 引用了未在 components 登记的 ${entryItem.component}`,
        fix: '先在 recipe.components 登记该组件角色，或改用已登记组件',
      }))
    }
    if (!Number.isInteger(entryItem.order) || entryItem.order < 1) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 structure 条目 ${entryItem.component} 缺少合法的 order（必须为正整数）`,
        fix: '为每条 structure 写入从 1 开始的唯一整数 order；verify 按该值检查同容器结构顺序',
      }))
    } else if (seenStructureOrders.has(entryItem.order)) {
      diagnostics.push(makeDiagnostic({
        rule: 'recipe-contract',
        message: `${prefix} 的 structure.order 重复：${entryItem.order}（${seenStructureOrders.get(entryItem.order)} 与 ${entryItem.component}）`,
        fix: '同配方内每条 structure 使用唯一 order，避免顺序检查产生歧义',
      }))
    } else {
      seenStructureOrders.set(entryItem.order, entryItem.component)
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
  if (recipe.verification && typeof recipe.verification === 'object' && recipe.verification.runtime !== undefined) {
    diagnostics.push(...validateRuntimeConfig(recipe.verification.runtime, { file: recipe.skeleton || '' }))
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

export { findDeviation }
