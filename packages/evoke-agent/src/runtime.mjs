/**
 * 可选运行时验收：通过消费方安装的 Playwright 驱动真实页面。
 *
 * 本模块顶层不 import Playwright；只有真正请求 runtime 时才从消费方解析并加载，
 * 静态 CLI 不新增浏览器依赖。契约只接受受控的 action / assertion 数据，不执行配方内脚本。
 */
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { makeDiagnostic } from './shared.mjs'
import { getRecipeEntry } from './catalog.mjs'

export const RUNTIME_ACTION_TYPES = ['click', 'fill', 'press', 'hover', 'focus']
export const RUNTIME_ASSERTION_TYPES = [
  'visible',
  'hidden',
  'text',
  'count',
  'attribute',
  'focused',
  'widthUnchanged',
  'minHeight',
  'sameLeftEdge',
  'above',
  'noHorizontalOverflow',
  'canvasPainted',
  'noPageError',
  'noConsoleError',
]
const COLOR_SCHEMES = new Set(['light', 'dark'])
const TOP_KEYS = new Set([
  'url',
  'ready',
  'timeoutMs',
  'states',
  'defaultState',
  'stateAssertions',
  'colorSchemes',
  'viewports',
  'interactions',
  'allowedConsoleErrors',
])
const INTERACTION_KEYS = new Set(['name', 'state', 'theme', 'viewport', 'steps', 'assertions'])
const TARGET_KEYS = ['selector', 'role', 'text', 'label']
const DEFAULT_TIMEOUT_MS = 5000
const DEFAULT_VIEWPORT = { name: 'desktop', width: 1440, height: 900 }

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0
const isPositiveInt = (value) => Number.isInteger(value) && value > 0

function diag(rule, message, fix, extra = {}) {
  return {
    ...makeDiagnostic({
      rule,
      severity: extra.severity || 'error',
      file: extra.file || '',
      line: extra.line || 0,
      message,
      expected: extra.expected || '符合运行时验收契约',
      actual: extra.actual || message,
      fix,
    }),
    ...(extra.scenario ? { scenario: extra.scenario } : {}),
  }
}

function configError(where, message, fix) {
  return diag('runtime-config', `${where}：${message}`, fix)
}

function validateTarget(target, where, errors) {
  if (isNonEmptyString(target)) return
  if (!isPlainObject(target)) {
    errors.push(configError(where, 'target 必须是非空 CSS 字符串或定位对象', '写成 { selector: "..." } / { role: "button", name: "..." } / { text: "..." } / { label: "..." }'))
    return
  }
  const kinds = TARGET_KEYS.filter((key) => target[key] !== undefined)
  if (kinds.length !== 1) {
    errors.push(configError(where, `target 必须且只能提供 ${TARGET_KEYS.join(' / ')} 之一`, '去掉多余定位键，保持单一语义定位'))
    return
  }
  const kind = kinds[0]
  if (kind === 'role') {
    if (!isNonEmptyString(target.role)) errors.push(configError(where, 'role 必须是非空字符串', '填写 ARIA role，如 button / dialog / table'))
    if (target.name !== undefined && !isNonEmptyString(target.name)) errors.push(configError(where, 'role 的 name 必须是非空字符串', '省略 name 或填写可访问名称'))
  } else if (!isNonEmptyString(target[kind])) {
    errors.push(configError(where, `${kind} 必须是非空字符串`, '填写非空定位文本或选择器'))
  }
  if (target.exact !== undefined && typeof target.exact !== 'boolean') {
    errors.push(configError(where, 'target.exact 必须是布尔值', '省略或写 true / false'))
  }
  const allowed = new Set(kind === 'role' ? ['role', 'name', 'exact'] : [kind, 'exact'])
  for (const key of Object.keys(target)) {
    if (!allowed.has(key)) errors.push(configError(where, `target 含未知字段 ${key}`, `只使用 ${[...allowed].join(' / ')}`))
  }
}

function validatePosition(position, where, errors) {
  if (!isPlainObject(position)) {
    errors.push(configError(where, 'position 必须是 { x, y } 对象', '写像素 { "x": 12, "y": 24 } 或百分比 { "x": "50%", "y": "50%" }'))
    return
  }
  for (const key of Object.keys(position)) {
    if (!['x', 'y'].includes(key)) errors.push(configError(`${where}.${key}`, 'position 含未知字段', '只使用 x / y'))
  }
  for (const axis of ['x', 'y']) {
    const value = position[axis]
    if (value === undefined) {
      errors.push(configError(`${where}.${axis}`, 'position 缺少坐标', '同时提供 x 与 y'))
    } else if (!(typeof value === 'number' && Number.isFinite(value) && value >= 0)
      && !(typeof value === 'string' && /^\d+(\.\d+)?%$/.test(value))) {
      errors.push(configError(`${where}.${axis}`, '坐标必须是非负数字（像素）或百分比字符串', '例如 12 或 "50%"'))
    }
  }
}

function validateAction(action, where, errors) {
  if (!isPlainObject(action)) {
    errors.push(configError(where, 'action 必须是对象', '写 { type, target?, value?, key?, position? }'))
    return
  }
  if (!RUNTIME_ACTION_TYPES.includes(action.type)) {
    errors.push(configError(where, `未知 action.type：${action.type}`, `只允许 ${RUNTIME_ACTION_TYPES.join(' / ')}`))
    return
  }
  if (action.type === 'press') {
    if (!isNonEmptyString(action.key)) errors.push(configError(where, 'press 需要非空 key', '例如 { type: "press", key: "Escape" }'))
    if (action.target !== undefined) validateTarget(action.target, `${where}.target`, errors)
  } else {
    if (action.target === undefined) errors.push(configError(where, `${action.type} 缺少 target`, '补充受控 target'))
    else validateTarget(action.target, `${where}.target`, errors)
  }
  if (action.type === 'fill' && typeof action.value !== 'string') {
    errors.push(configError(where, 'fill 需要字符串 value', '提供要填入的文本'))
  }
  if (action.position !== undefined) {
    if (!['click', 'hover'].includes(action.type)) {
      errors.push(configError(where, `${action.type} 不支持 position`, 'position 只用于 click / hover'))
    } else {
      validatePosition(action.position, `${where}.position`, errors)
    }
  }
  for (const key of Object.keys(action)) {
    const allowed = action.type === 'fill'
      ? ['type', 'target', 'value']
      : action.type === 'press'
        ? ['type', 'key', 'target']
        : ['click', 'hover'].includes(action.type)
          ? ['type', 'target', 'position']
          : ['type', 'target']
    if (!allowed.includes(key)) errors.push(configError(where, `action 含未知字段 ${key}`, `只使用 ${allowed.join(' / ')}`))
  }
}

function validateAssertion(assertion, where, errors) {
  if (!isPlainObject(assertion)) {
    errors.push(configError(where, 'assertion 必须是对象', '写 { type, target?, ...参数 }'))
    return
  }
  if (!RUNTIME_ASSERTION_TYPES.includes(assertion.type)) {
    errors.push(configError(where, `未知 assertion.type：${assertion.type}`, `只允许 ${RUNTIME_ASSERTION_TYPES.join(' / ')}`))
    return
  }
  const needsTarget = ['visible', 'hidden', 'text', 'count', 'attribute', 'focused', 'widthUnchanged', 'minHeight', 'sameLeftEdge', 'above', 'canvasPainted'].includes(assertion.type)
  if (needsTarget) {
    if (assertion.target === undefined) {
      errors.push(configError(where, `${assertion.type} 缺少 target`, '补充受控 target'))
    } else {
      validateTarget(assertion.target, `${where}.target`, errors)
    }
  }
  if (assertion.type === 'sameLeftEdge' || assertion.type === 'above') {
    if (assertion.with === undefined) {
      errors.push(configError(where, `${assertion.type} 断言需要 with 目标`, '补充第二个受控 target，验证两个元素的空间关系'))
    } else {
      validateTarget(assertion.with, `${where}.with`, errors)
    }
  }
  if (assertion.type === 'text') {
    const modes = ['equals', 'contains', 'notContains'].filter((key) => assertion[key] !== undefined)
    if (!modes.length) {
      errors.push(configError(where, 'text 断言需要 equals / contains / notContains 之一', '提供完整文本、包含片段或不包含片段'))
    }
    if (modes.length > 1) {
      errors.push(configError(where, 'text 断言 equals / contains / notContains 只能三选一', '避免预期含糊'))
    }
    for (const key of modes) {
      if (typeof assertion[key] !== 'string' || !assertion[key].trim()) {
        errors.push(configError(where, `${key} 必须是非空字符串`, '按页面实际文本填写'))
      }
    }
  }
  if (assertion.type === 'count') {
    const present = ['equals', 'gte', 'lte'].filter((key) => assertion[key] !== undefined)
    if (!present.length) errors.push(configError(where, 'count 断言需要 equals / gte / lte 之一', '设置至少一个整数条件'))
    for (const key of present) {
      if (!Number.isInteger(assertion[key]) || assertion[key] < 0) {
        errors.push(configError(where, `${key} 必须是非负整数`, '填写 >= 0 的整数'))
      }
    }
  }
  if (assertion.type === 'minHeight') {
    if (typeof assertion.min !== 'number' || !Number.isFinite(assertion.min) || assertion.min < 0) {
      errors.push(configError(where, 'minHeight 断言需要非负数字 min', '填写最小高度像素值，如 { "min": 280 }'))
    }
  }
  if (assertion.type === 'attribute') {
    if (!isNonEmptyString(assertion.name)) errors.push(configError(where, 'attribute 断言需要非空 name', '填写属性名，如 aria-expanded'))
    if (typeof assertion.value !== 'string') errors.push(configError(where, 'attribute 断言需要字符串 value', '填写期望属性值'))
  }
  const allowedByType = {
    visible: ['type', 'target'],
    hidden: ['type', 'target'],
    text: ['type', 'target', 'equals', 'contains', 'notContains'],
    count: ['type', 'target', 'equals', 'gte', 'lte'],
    attribute: ['type', 'target', 'name', 'value'],
    focused: ['type', 'target'],
    widthUnchanged: ['type', 'target'],
    minHeight: ['type', 'target', 'min'],
    sameLeftEdge: ['type', 'target', 'with'],
    above: ['type', 'target', 'with'],
    noHorizontalOverflow: ['type'],
    canvasPainted: ['type', 'target'],
    noPageError: ['type'],
    noConsoleError: ['type'],
  }
  const allowed = allowedByType[assertion.type]
  for (const key of Object.keys(assertion)) {
    if (!allowed.includes(key)) errors.push(configError(where, `assertion 含未知字段 ${key}`, `只使用 ${allowed.join(' / ')}`))
  }
}

/**
 * 校验可选 verification.runtime 或 --runtime-file；不依赖浏览器。
 * 返回结构化 runtime-config 诊断数组，空数组表示合法。
 */
export function validateRuntimeConfig(config, { file = '' } = {}) {
  if (!isPlainObject(config)) {
    return [diag('runtime-config', 'runtime 契约必须是对象', '参考 packages/evoke-agent/README.md 的运行时验收结构', { file })]
  }
  const errors = []
  const at = 'runtime'
  for (const key of Object.keys(config)) {
    if (!TOP_KEYS.has(key)) errors.push(configError(`${at}.${key}`, '未知字段', `只使用 ${[...TOP_KEYS].join(' / ')}`))
  }
  if (config.url !== undefined && !isNonEmptyString(config.url)) errors.push(configError(`${at}.url`, '必须是非空字符串', '写相对路径或含 {state}/{theme}/{viewport} 占位符的 URL'))
  if (config.timeoutMs !== undefined && (!Number.isInteger(config.timeoutMs) || config.timeoutMs < 100 || config.timeoutMs > 120000)) {
    errors.push(configError(`${at}.timeoutMs`, '必须是 100–120000 的整数', '按毫秒填写合理超时'))
  }
  if (config.ready !== undefined) validateTarget(config.ready, `${at}.ready`, errors)

  let states = ['default']
  if (config.states !== undefined) {
    if (!Array.isArray(config.states) || !config.states.length || config.states.some((item) => !isNonEmptyString(item))) {
      errors.push(configError(`${at}.states`, '必须是非空字符串数组', '例如 ["default", "loading", "empty", "error"]'))
    } else if (new Set(config.states).size !== config.states.length) {
      errors.push(configError(`${at}.states`, '不得重复', '每个状态只列一次'))
    } else {
      states = config.states
    }
  } else if (isNonEmptyString(config.defaultState)) {
    states = [config.defaultState]
  }
  const defaultState = config.defaultState ?? states[0]
  if (!isNonEmptyString(defaultState) || !states.includes(defaultState)) {
    errors.push(configError(`${at}.defaultState`, `必须属于 states（${states.join(' / ')}）`, '指定其中一个状态作为默认态'))
  }

  if (config.colorSchemes !== undefined) {
    if (!Array.isArray(config.colorSchemes) || !config.colorSchemes.length) {
      errors.push(configError(`${at}.colorSchemes`, '必须是非空数组', '例如 ["light", "dark"]'))
    } else {
      for (const scheme of config.colorSchemes) {
        if (!COLOR_SCHEMES.has(scheme)) errors.push(configError(`${at}.colorSchemes`, `不支持 ${scheme}`, '只允许 light / dark'))
      }
      if (new Set(config.colorSchemes).size !== config.colorSchemes.length) errors.push(configError(`${at}.colorSchemes`, '不得重复', '每个主题只列一次'))
    }
  }

  const viewportNames = new Set()
  if (config.viewports !== undefined) {
    if (!Array.isArray(config.viewports) || !config.viewports.length) {
      errors.push(configError(`${at}.viewports`, '必须是非空数组', '例如 [{ name: "desktop", width: 1440, height: 900 }]'))
    } else {
      config.viewports.forEach((viewport, index) => {
        const where = `${at}.viewports[${index}]`
        if (!isPlainObject(viewport)) {
          errors.push(configError(where, '必须是对象', '写 { name, width, height }'))
          return
        }
        if (!isNonEmptyString(viewport.name)) errors.push(configError(where, 'name 必须是非空字符串', '为视口命名'))
        else if (viewportNames.has(viewport.name)) errors.push(configError(where, `name 重复：${viewport.name}`, '视口名必须唯一'))
        else viewportNames.add(viewport.name)
        if (!isPositiveInt(viewport.width) || viewport.width > 20000) errors.push(configError(where, 'width 必须是 1–20000 的整数', '填写像素宽'))
        if (!isPositiveInt(viewport.height) || viewport.height > 20000) errors.push(configError(where, 'height 必须是 1–20000 的整数', '填写像素高'))
        for (const key of Object.keys(viewport)) {
          if (!['name', 'width', 'height'].includes(key)) errors.push(configError(`${where}.${key}`, '未知字段', '只使用 name / width / height'))
        }
      })
    }
  }

  if (config.stateAssertions !== undefined) {
    if (!isPlainObject(config.stateAssertions)) {
      errors.push(configError(`${at}.stateAssertions`, '必须是对象', '按状态名写 assertion 数组'))
    } else {
      for (const [state, assertions] of Object.entries(config.stateAssertions)) {
        if (!states.includes(state)) errors.push(configError(`${at}.stateAssertions.${state}`, '状态未在 states 声明', '补进 states 或删除该键'))
        if (!Array.isArray(assertions)) {
          errors.push(configError(`${at}.stateAssertions.${state}`, '必须是数组', '写 assertion 列表'))
        } else {
          assertions.forEach((item, index) => validateAssertion(item, `${at}.stateAssertions.${state}[${index}]`, errors))
        }
      }
    }
  }

  const schemes = Array.isArray(config.colorSchemes) && config.colorSchemes.length ? config.colorSchemes : ['light']
  const viewports = Array.isArray(config.viewports) && config.viewports.length ? config.viewports : [DEFAULT_VIEWPORT]
  const firstScheme = schemes[0]
  const firstViewport = viewports[0]?.name
  if (config.interactions !== undefined) {
    if (!Array.isArray(config.interactions)) {
      errors.push(configError(`${at}.interactions`, '必须是数组', '每项写 { name, state?, theme?, viewport?, steps, assertions }'))
    } else {
      const names = new Set()
      config.interactions.forEach((item, index) => {
        const where = `${at}.interactions[${index}]`
        if (!isPlainObject(item)) {
          errors.push(configError(where, '必须是对象', '写 { name, state?, theme?, viewport?, steps, assertions }'))
          return
        }
        if (!isNonEmptyString(item.name)) errors.push(configError(where, 'name 必须是非空字符串', '为交互用例命名'))
        else if (names.has(item.name)) errors.push(configError(where, `name 重复：${item.name}`, '交互用例名必须唯一'))
        else names.add(item.name)
        if (item.state !== undefined && !states.includes(item.state)) errors.push(configError(where, `state 不属于 states：${item.state}`, '使用已声明状态'))
        if (item.theme !== undefined && !schemes.includes(item.theme)) errors.push(configError(where, `theme 不属于 colorSchemes：${item.theme}`, '使用已声明主题'))
        if (item.viewport !== undefined && !viewports.some((vp) => vp?.name === item.viewport)) errors.push(configError(where, `viewport 不存在：${item.viewport}`, '使用 viewports 中已命名的视口'))
        if (item.steps !== undefined && !Array.isArray(item.steps)) errors.push(configError(`${where}.steps`, '必须是数组', '写受控 action 列表'))
        if (item.assertions !== undefined && !Array.isArray(item.assertions)) errors.push(configError(`${where}.assertions`, '必须是数组', '写 assertion 列表'))
        for (const key of Object.keys(item)) {
          if (!INTERACTION_KEYS.has(key)) errors.push(configError(`${where}.${key}`, '未知字段', `只使用 ${[...INTERACTION_KEYS].join(' / ')}`))
        }
        ;(Array.isArray(item.steps) ? item.steps : []).forEach((step, stepIndex) => validateAction(step, `${where}.steps[${stepIndex}]`, errors))
        ;(Array.isArray(item.assertions) ? item.assertions : []).forEach((assertion, assertionIndex) => validateAssertion(assertion, `${where}.assertions[${assertionIndex}]`, errors))
      })
    }
  }

  if (config.allowedConsoleErrors !== undefined) {
    if (!Array.isArray(config.allowedConsoleErrors) || config.allowedConsoleErrors.some((item) => !isNonEmptyString(item))) {
      errors.push(configError(`${at}.allowedConsoleErrors`, '必须是字符串数组', '只登记页面确实预期的控制台错误片段'))
    }
  }
  return errors.map((item) => ({ ...item, file: item.file || file }))
}

function normalizeRuntimeConfig(config = {}, { url } = {}) {
  const raw = isPlainObject(config) ? config : {}
  const states = Array.isArray(raw.states) && raw.states.length ? [...raw.states] : [raw.defaultState || 'default']
  const defaultState = raw.defaultState ?? states[0]
  const colorSchemes = Array.isArray(raw.colorSchemes) && raw.colorSchemes.length ? [...raw.colorSchemes] : ['light']
  const viewports = Array.isArray(raw.viewports) && raw.viewports.length
    ? raw.viewports.map((vp) => ({ name: vp.name, width: vp.width, height: vp.height }))
    : [{ ...DEFAULT_VIEWPORT }]
  const interactions = Array.isArray(raw.interactions)
    ? raw.interactions.map((item, index) => ({
        name: item.name || `interaction-${index + 1}`,
        state: item.state ?? defaultState,
        theme: item.theme ?? colorSchemes[0],
        viewport: item.viewport ?? viewports[0].name,
        steps: Array.isArray(item.steps) ? item.steps : [],
        assertions: Array.isArray(item.assertions) ? item.assertions : [],
      }))
    : []
  return {
    url: url ?? raw.url ?? '/',
    ready: raw.ready ?? 'body',
    timeoutMs: raw.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    states,
    defaultState,
    stateAssertions: isPlainObject(raw.stateAssertions) ? raw.stateAssertions : {},
    colorSchemes,
    viewports,
    interactions,
    allowedConsoleErrors: Array.isArray(raw.allowedConsoleErrors) ? [...raw.allowedConsoleErrors] : [],
  }
}

/** 默认态跑全部主题×视口；非默认态跑首主题×首视口；交互用例按显式组合追加。 */
function buildScenarios(config) {
  const scenarios = []
  const firstScheme = config.colorSchemes[0]
  const firstViewport = config.viewports[0]
  for (const state of config.states) {
    const themes = state === config.defaultState ? config.colorSchemes : [firstScheme]
    const viewports = state === config.defaultState ? config.viewports : [firstViewport]
    for (const theme of themes) {
      for (const viewport of viewports) {
        scenarios.push({
          kind: 'state',
          name: `state:${state}/${theme}/${viewport.name}`,
          state,
          theme,
          viewport,
          steps: [],
          assertions: config.stateAssertions[state] || [],
        })
      }
    }
  }
  for (const item of config.interactions) {
    const viewport = config.viewports.find((vp) => vp.name === item.viewport) || firstViewport
    scenarios.push({
      kind: 'interaction',
      name: `interaction:${item.name}`,
      state: item.state,
      theme: item.theme,
      viewport,
      steps: item.steps,
      assertions: item.assertions,
    })
  }
  return scenarios
}

function fillTemplate(template, scenario) {
  return template
    .split('{state}').join(encodeURIComponent(scenario.state))
    .split('{theme}').join(encodeURIComponent(scenario.theme))
    .split('{viewport}').join(encodeURIComponent(scenario.viewport.name))
}

function resolveScenarioUrl(template, baseUrl, scenario) {
  const filled = fillTemplate(template, scenario)
  if (baseUrl) return new URL(filled, baseUrl).toString()
  return new URL(filled).toString()
}

function locatorFor(page, target) {
  if (typeof target === 'string') return page.locator(target)
  if (target.selector !== undefined) return page.locator(target.selector)
  if (target.role !== undefined) return page.getByRole(target.role, { name: target.name, exact: target.exact === true })
  if (target.text !== undefined) return page.getByText(target.text, { exact: target.exact === true })
  return page.getByLabel(target.label, { exact: target.exact === true })
}

async function resolvePosition(locator, position, timeout) {
  const box = await locator.boundingBox({ timeout })
  if (!box) throw new Error('无法读取目标位置')
  const axis = (value, size) => (typeof value === 'number' ? value : (parseFloat(value) / 100) * size)
  return { x: axis(position.x, box.width), y: axis(position.y, box.height) }
}

async function runAction(page, action, timeout) {
  if (action.type === 'press') {
    if (action.target !== undefined) await locatorFor(page, action.target).press(action.key, { timeout })
    else await page.keyboard.press(action.key)
    return
  }
  const locator = locatorFor(page, action.target)
  if (action.type === 'click') {
    const position = action.position ? await resolvePosition(locator, action.position, timeout) : undefined
    await locator.click({ timeout, ...(position ? { position } : {}) })
  } else if (action.type === 'fill') await locator.fill(action.value, { timeout })
  else if (action.type === 'hover') {
    const position = action.position ? await resolvePosition(locator, action.position, timeout) : undefined
    await locator.hover({ timeout, ...(position ? { position } : {}) })
  } else if (action.type === 'focus') await locator.focus({ timeout })
}

async function poll(check, accept, timeout, interval = 40) {
  const deadline = Date.now() + timeout
  let last
  while (true) {
    try {
      last = await check()
      if (accept(last)) return { ok: true, value: last }
    } catch (error) {
      last = error?.message || String(error)
    }
    if (Date.now() >= deadline) return { ok: false, value: last }
    await new Promise((done) => setTimeout(done, interval))
  }
}

function firstLine(error) {
  return String(error?.message || error || '未知错误').split(/\r?\n/).map((line) => line.trim()).find(Boolean) || '未知错误'
}

async function measureWidth(page, target) {
  const locator = locatorFor(page, target)
  const count = await locator.count()
  if (!count) return null
  return locator.first().evaluate((element) => element.getBoundingClientRect().width)
}

const widthBaselineKey = (assertion) => JSON.stringify(assertion.target)

async function checkAssertion(page, assertion, timeout, context) {
  const { pageErrors, consoleErrors } = context
  if (assertion.type === 'focused') {
    const locator = locatorFor(page, assertion.target)
    const result = await poll(async () => {
      const count = await locator.count()
      if (!count) return { ok: false, reason: '目标不存在' }
      return locator.evaluateAll((elements) => {
        if (elements.some((element) => element === document.activeElement)) return { ok: true, reason: '' }
        const active = document.activeElement
        const label = active?.getAttribute?.('aria-label') || active?.textContent?.trim().slice(0, 40) || ''
        return { ok: false, reason: `当前焦点在 <${active?.tagName?.toLowerCase() || 'unknown'}>${label ? `（${label}）` : ''}` }
      })
    }, (value) => Boolean(value?.ok), timeout)
    if (result.ok) return null
    return {
      expected: '目标元素持有焦点',
      actual: result.value?.reason || '焦点不在目标元素上',
      fix: '确认浮层关闭后焦点归还给触发元素；键盘打开/关闭链路需保持焦点连续',
    }
  }
  if (assertion.type === 'widthUnchanged') {
    const key = widthBaselineKey(assertion)
    const before = context.widthBaselines?.get(key)
    if (before === null || before === undefined) {
      return {
        expected: '目标存在且交互前后宽度不变',
        actual: '记录宽度基线时目标不存在',
        fix: '检查 widthUnchanged 的 target 是否在交互前可见',
      }
    }
    let after
    try {
      after = await measureWidth(page, assertion.target)
    } catch (error) {
      return { expected: `宽度保持 ${before}px 不变`, actual: firstLine(error), fix: '确认交互后目标仍留在 DOM 中' }
    }
    if (after === null) {
      return { expected: `宽度保持 ${before}px 不变`, actual: '交互后目标不存在', fix: '确认交互不会卸载被测量的布局容器' }
    }
    if (Math.abs(after - before) > 0.5) {
      return {
        expected: `宽度保持 ${Math.round(before * 10) / 10}px 不变`,
        actual: `宽度变为 ${Math.round(after * 10) / 10}px`,
        fix: '浮层面板不应挤压主内容；检查是否改成了占位布局或写了随状态变化的宽度',
      }
    }
    return null
  }
  if (assertion.type === 'minHeight') {
    const locator = locatorFor(page, assertion.target)
    try {
      const result = await poll(async () => {
        const count = await locator.count()
        if (!count) return null
        return locator.first().evaluate((element) => element.getBoundingClientRect().height)
      }, (value) => typeof value === 'number' && value >= assertion.min, timeout)
      if (result.ok) return null
      const actual = typeof result.value === 'number' ? `实际高度 ${Math.round(result.value * 10) / 10}px` : '目标不存在'
      return {
        expected: `高度至少 ${assertion.min}px`,
        actual,
        fix: '确认加载/空/错误状态保留图表最小高度，不因状态切换塌陷',
      }
    } catch (error) {
      return { expected: `高度至少 ${assertion.min}px`, actual: firstLine(error), fix: '确认目标存在且可测量' }
    }
  }
  if (assertion.type === 'sameLeftEdge' || assertion.type === 'above') {
    const round = (value) => Math.round(value * 10) / 10
    const measure = async (target) => {
      const locator = locatorFor(page, target).first()
      await locator.waitFor({ state: 'visible', timeout })
      const box = await locator.boundingBox({ timeout })
      if (!box) throw new Error('无法读取目标元素位置')
      return box
    }
    try {
      const left = await measure(assertion.target)
      const right = await measure(assertion.with)
      if (assertion.type === 'sameLeftEdge') {
        if (Math.abs(left.x - right.x) <= 1) return null
        return {
          expected: '目标左边缘与 with 对齐（±1px）',
          actual: `左边缘 ${round(left.x)}px vs ${round(right.x)}px`,
          fix: '标题与主体应共用同一容器；不要给标题或主体内层单独写 max-width / padding',
        }
      }
      if (left.y < right.y - 0.5) return null
      return {
        expected: '目标位于 with 之前（上方）',
        actual: `目标 top=${round(left.y)}px，with top=${round(right.y)}px`,
        fix: '核对 DOM 与布局顺序是否和 recipe.structure 一致，避免 CSS 重排/反序',
      }
    } catch (error) {
      return {
        expected: assertion.type === 'sameLeftEdge' ? '两个目标左边缘对齐' : '目标位于 with 之前（上方）',
        actual: firstLine(error),
        fix: '确认 target 与 with 都存在且可见，再验证布局关系',
      }
    }
  }
  if (assertion.type === 'noHorizontalOverflow') {
    const value = await page.evaluate(() => ({
      scrollWidth: Math.max(document.documentElement?.scrollWidth || 0, document.body?.scrollWidth || 0),
      clientWidth: Math.max(document.documentElement?.clientWidth || 0, window.innerWidth || 0),
    }))
    if (value.scrollWidth > value.clientWidth + 1) {
      return { expected: '页面无横向溢出', actual: `scrollWidth=${value.scrollWidth} > clientWidth=${value.clientWidth}`, fix: '检查固定宽元素、未换行内容或视口 meta' }
    }
    return null
  }
  if (assertion.type === 'noPageError') {
    return pageErrors.length
      ? { expected: '页面无未捕获异常', actual: pageErrors[0], fix: '修复页面运行时异常后重试' }
      : null
  }
  if (assertion.type === 'noConsoleError') {
    return consoleErrors.length
      ? { expected: '控制台无 error', actual: consoleErrors[0], fix: '修复控制台错误，或在 allowedConsoleErrors 精确登记预期错误片段' }
      : null
  }
  const locator = locatorFor(page, assertion.target)
  if (assertion.type === 'visible') {
    try {
      await locator.first().waitFor({ state: 'visible', timeout })
      return null
    } catch (error) {
      return { expected: '目标可见', actual: firstLine(error), fix: '确认状态渲染、选择器与可见性；不要用固定 sleep 掩盖' }
    }
  }
  if (assertion.type === 'hidden') {
    try {
      await locator.first().waitFor({ state: 'hidden', timeout })
      return null
    } catch (error) {
      return { expected: '目标隐藏或不存在', actual: firstLine(error), fix: '确认关闭/空态/错误态真的移除了目标' }
    }
  }
  if (assertion.type === 'text') {
    try {
      await locator.first().waitFor({ state: 'visible', timeout })
      const raw = await locator.first().innerText({ timeout })
      const normalize = (text) => String(text).replace(/\s+/g, ' ').trim()
      const actual = normalize(raw)
      if (assertion.equals !== undefined) {
        const expected = normalize(assertion.equals)
        return actual === expected ? null : { expected: `文本等于「${expected}」`, actual, fix: '核对状态文案与状态参数是否对应' }
      }
      if (assertion.notContains !== undefined) {
        const expected = normalize(assertion.notContains)
        return actual.includes(expected) ? { expected: `文本不包含「${expected}」`, actual, fix: '确认交互已隐藏/移除目标内容，而不是只改了外观' } : null
      }
      const expected = normalize(assertion.contains)
      return actual.includes(expected) ? null : { expected: `文本包含「${expected}」`, actual, fix: '核对状态文案与状态参数是否对应' }
    } catch (error) {
      return { expected: '目标可读取文本', actual: firstLine(error), fix: '确认目标状态可见且包含文本' }
    }
  }
  if (assertion.type === 'count') {
    const result = await poll(async () => locator.count(), (count) => {
      if (assertion.equals !== undefined && count !== assertion.equals) return false
      if (assertion.gte !== undefined && count < assertion.gte) return false
      if (assertion.lte !== undefined && count > assertion.lte) return false
      return true
    }, timeout)
    if (result.ok) return null
    const rules = [
      assertion.equals !== undefined ? `= ${assertion.equals}` : '',
      assertion.gte !== undefined ? `>= ${assertion.gte}` : '',
      assertion.lte !== undefined ? `<= ${assertion.lte}` : '',
    ].filter(Boolean).join(' 且 ')
    return { expected: `元素数量 ${rules}`, actual: `实际数量 ${result.value}`, fix: '核对列表/行/卡片渲染条数与状态数据' }
  }
  if (assertion.type === 'attribute') {
    const result = await poll(async () => {
      const count = await locator.count()
      return count ? locator.first().getAttribute(assertion.name, { timeout }) : null
    }, (value) => value === assertion.value, timeout)
    if (result.ok) return null
    return { expected: `属性 ${assertion.name}="${assertion.value}"`, actual: result.value === null ? '元素不存在或属性缺失' : `实际为 "${result.value}"`, fix: '核对 ARIA/展开状态等属性是否随交互同步' }
  }
  if (assertion.type === 'canvasPainted') {
    const result = await poll(async () => {
      const count = await locator.count()
      if (!count) return { ok: false, reason: 'canvas 不存在' }
      return locator.evaluateAll((canvases) => {
        if (!canvases.length) return { ok: false, reason: 'canvas 不存在' }
        for (const canvas of canvases) {
          const width = canvas.width
          const height = canvas.height
          if (!width || !height) continue
          const ctx = canvas.getContext('2d')
          if (!ctx) continue
          try {
            const data = ctx.getImageData(0, 0, width, height).data
            for (let index = 3; index < data.length; index += 4) {
              if (data[index] !== 0) return { ok: true, reason: `canvas ${width}×${height} 有非透明像素` }
            }
          } catch (error) {
            return { ok: false, reason: `canvas 像素不可读：${error?.message || error}` }
          }
        }
        return { ok: false, reason: '所有 canvas 均为空或透明' }
      })
    }, (value) => Boolean(value?.ok), timeout)
    if (result.ok) return null
    const detail = result.value?.reason || String(result.value || 'canvas 未绘制')
    return { expected: 'canvas 存在且至少有一个非透明像素', actual: detail, fix: '等待图表进入 ready 后重跑；若仍为空检查数据与渲染入口' }
  }
  return null
}

function toolDiagnostic(rule, scenario, message, fix, extra = {}) {
  return diag(rule, message, fix, { file: extra.file || '', scenario: scenario?.name || '', expected: extra.expected, actual: extra.actual })
}

function summarizeRuntime(diagnostics, cases, planned, extra = {}) {
  const errors = diagnostics.filter((item) => item.severity === 'error').length
  const warnings = diagnostics.filter((item) => item.severity !== 'error').length
  const failed = cases.filter((item) => item.status === 'failed').length
  const passed = cases.filter((item) => item.status === 'passed').length
  const runtimeStatus = errors === 0 && failed === 0 ? 'passed' : 'failed'
  const complete = runtimeStatus === 'passed' && passed === planned && planned > 0
  const report = {
    ok: errors === 0 && failed === 0,
    summary: {
      errors,
      warnings,
      scope: extra.scope || 'runtime',
      static: extra.static || 'not-requested',
      runtime: runtimeStatus,
      visual: 'not-requested',
      complete,
      partial: false,
      planValidated: false,
      deepRules: 'not-applicable',
      cases: { planned, passed, failed, skipped: Math.max(0, planned - cases.length) },
      unchecked: [],
      ...(extra.recipe ? { recipe: extra.recipe } : {}),
    },
    diagnostics,
    cases,
    ...(extra.artifacts?.length ? { artifacts: extra.artifacts } : {}),
  }
  if (extra.requireComplete && !report.summary.complete) {
    if (!report.diagnostics.some((item) => item.severity === 'error')) {
      report.diagnostics.push(diag('runtime-incomplete', `运行时验收未完整执行（计划 ${planned} 个用例，实际 ${cases.length} 个）`, '修复 runtime 配置/依赖后重跑，不要用不完整报告交付'))
      report.summary.errors += 1
    }
    report.ok = false
  }
  return report
}

function unavailableReport(reason, options = {}) {
  const diagnostic = diag('runtime-unavailable', reason, '安装 @playwright/test（如 pnpm add -D @playwright/test）并执行 pnpm exec playwright install chromium 后重试', { file: options.file || '' })
  return summarizeRuntime([diagnostic], [], 0, { ...options, scope: options.scope })
}

function emptyFailedReport(diagnostics, options = {}) {
  return summarizeRuntime(diagnostics, [], 0, { ...options, scope: options.scope })
}

/**
 * 动态从消费方项目解析 Playwright。测试可通过显式注入绕过解析；静态命令不调用本函数。
 */
export function loadPlaywrightModule({ cwd = process.cwd(), root } = {}) {
  const baseList = [resolve(cwd, 'package.json')]
  if (root) baseList.push(resolve(root, 'package.json'))
  baseList.push(import.meta.url)
  const envValue = process.env.EVOKE_AGENT_PLAYWRIGHT
  if (envValue === 'none') return { ok: false, reason: '已通过 EVOKE_AGENT_PLAYWRIGHT=none 禁用 Playwright（测试夹具或无浏览器环境）' }
  const names = envValue ? [envValue, '@playwright/test', 'playwright'] : ['@playwright/test', 'playwright']
  const tried = []
  for (const base of baseList) {
    let req
    try {
      req = createRequire(base)
    } catch {
      continue
    }
    for (const name of names) {
      try {
        const resolved = req.resolve(name)
        const mod = req(name)
        if (mod?.chromium) return { ok: true, module: mod, name, resolved }
        tried.push(`${name} 缺少 chromium 导出`)
      } catch {
        tried.push(`${name} @ ${base === import.meta.url ? 'evoke-agent' : base}`)
      }
    }
  }
  return { ok: false, reason: `无法从消费方项目解析 Playwright（尝试：${tried.slice(0, 6).join('；')}）` }
}

/**
 * 按归一化 runtime 契约执行真实浏览器验收。调用方负责把结果合并进 verify 报告。
 */
export async function verifyRuntime({
  config = {},
  baseUrl = '',
  url = '',
  file = '',
  recipe = '',
  scope = 'runtime',
  requireComplete = false,
  artifactsDir = '',
  cwd = process.cwd(),
  root = '',
  playwright,
  headless = true,
} = {}) {
  const options = { file, recipe, scope, requireComplete }
  const validation = validateRuntimeConfig(config, { file })
  if (validation.length) return emptyFailedReport(validation, options)

  let normalized
  try {
    normalized = normalizeRuntimeConfig(config, url ? { url } : {})
  } catch (error) {
    return emptyFailedReport([diag('runtime-config', `runtime 契约归一化失败：${firstLine(error)}`, '检查 runtime 字段类型', { file })], options)
  }
  if (!isNonEmptyString(normalized.url)) {
    return emptyFailedReport([diag('runtime-config', 'runtime.url 不能为空', '提供页面路径或完整 URL', { file })], options)
  }
  const scenarios = buildScenarios(normalized)
  const urlErrors = []
  for (const scenario of scenarios) {
    try {
      resolveScenarioUrl(normalized.url, baseUrl, scenario)
    } catch (error) {
      urlErrors.push(diag('runtime-config', `无法解析 ${scenario.name} 的 URL：${firstLine(error)}`, '提供合法 --base-url，或让 runtime.url 为绝对 URL', { file, scenario: scenario.name }))
    }
  }
  if (urlErrors.length) return emptyFailedReport(urlErrors, options)

  let playwrightModule = playwright
  if (playwright === undefined) {
    const loaded = loadPlaywrightModule({ cwd, root })
    if (!loaded.ok) return unavailableReport(loaded.reason, options)
    playwrightModule = loaded.module
  }
  if (!playwrightModule?.chromium) return unavailableReport('Playwright 模块缺少 chromium 浏览器实现', options)

  let browser
  try {
    browser = await playwrightModule.chromium.launch({ headless })
  } catch (error) {
    return unavailableReport(`Playwright Chromium 启动失败：${firstLine(error)}`, options)
  }

  const diagnostics = []
  const cases = []
  const artifacts = []
  if (artifactsDir) mkdirSync(artifactsDir, { recursive: true })

  try {
    for (const scenario of scenarios) {
      const started = Date.now()
      const caseDiagnostics = []
      const pageErrors = []
      const consoleErrors = []
      let navigationFailed = false
      const context = await browser.newContext({
        viewport: { width: scenario.viewport.width, height: scenario.viewport.height },
        colorScheme: scenario.theme,
        locale: 'zh-CN',
        timezoneId: 'Asia/Shanghai',
        reducedMotion: 'reduce',
      })
      const page = await context.newPage()
      page.setDefaultTimeout(normalized.timeoutMs)
      page.on('pageerror', (error) => pageErrors.push(firstLine(error)))
      page.on('console', (message) => {
        if (message.type() !== 'error') return
        const text = message.text()
        if (normalized.allowedConsoleErrors.some((fragment) => text.includes(fragment))) return
        consoleErrors.push(text)
      })
      const add = (rule, message, fix, extra = {}) => {
        const item = toolDiagnostic(rule, scenario, message, fix, { file, ...extra })
        caseDiagnostics.push(item)
        diagnostics.push(item)
      }
      const scenarioUrl = resolveScenarioUrl(normalized.url, baseUrl, scenario)
      try {
        try {
          await page.goto(scenarioUrl, { waitUntil: 'load', timeout: Math.max(normalized.timeoutMs * 2, 10000) })
        } catch (error) {
          navigationFailed = true
          add('runtime-navigation', `无法打开页面 ${scenarioUrl}：${firstLine(error)}`, '确认 --base-url 可达、路径存在且 dev/preview server 已启动')
        }
        if (!navigationFailed) {
          try {
            await locatorFor(page, normalized.ready).first().waitFor({ state: 'visible', timeout: normalized.timeoutMs })
          } catch (error) {
            add('runtime-ready', `页面未进入 ready 状态：${firstLine(error)}`, '检查 ready 定位目标是否出现；不要用固定 sleep 代替 ready 信号')
          }
        }
        if (!navigationFailed && caseDiagnostics.length === 0) {
          // widthUnchanged 需要在动作前记录基线，动作后只比较同一元素
          const widthBaselines = new Map()
          for (const assertion of scenario.assertions) {
            if (assertion.type !== 'widthUnchanged') continue
            try {
              widthBaselines.set(widthBaselineKey(assertion), await measureWidth(page, assertion.target))
            } catch {
              widthBaselines.set(widthBaselineKey(assertion), null)
            }
          }
          for (const [index, step] of scenario.steps.entries()) {
            try {
              await runAction(page, step, normalized.timeoutMs)
            } catch (error) {
              add('runtime-action', `第 ${index + 1} 步 ${step.type} 执行失败：${firstLine(error)}`, '确认动作目标可见可操作；交互顺序必须由页面真实流程驱动')
              break
            }
          }
          if (!caseDiagnostics.some((item) => item.rule === 'runtime-action')) {
            for (const [index, assertion] of scenario.assertions.entries()) {
              const failure = await checkAssertion(page, assertion, normalized.timeoutMs, { pageErrors, consoleErrors, widthBaselines })
              if (failure) {
                add('runtime-assertion', `第 ${index + 1} 条断言 ${assertion.type} 未通过：${failure.expected || ''}`, failure.fix || '按断言修正页面状态或契约', { expected: failure.expected, actual: failure.actual })
              }
            }
          }
        }
        for (const message of pageErrors) {
          if (!caseDiagnostics.some((item) => item.rule === 'runtime-page-error' && item.actual === message)) {
            add('runtime-page-error', `页面抛出未捕获异常：${message}`, '修复页面运行时错误后重跑', { expected: '无 pageerror', actual: message })
          }
        }
        for (const message of consoleErrors) {
          if (!caseDiagnostics.some((item) => item.rule === 'runtime-console-error' && item.actual === message)) {
            add('runtime-console-error', `控制台输出 error：${message}`, '修复错误；确属预期的片段写入 allowedConsoleErrors 并限制范围', { expected: '无 console.error', actual: message })
          }
        }
        if (caseDiagnostics.length && artifactsDir) {
          const safeName = scenario.name.replace(/[^a-z0-9._-]+/gi, '-')
          const artifact = resolve(artifactsDir, `${safeName}.png`)
          try {
            await page.screenshot({ path: artifact, fullPage: true })
            artifacts.push(artifact)
          } catch { /* 截图失败不覆盖主诊断 */ }
        }
      } finally {
        await context.close().catch(() => {})
      }
      cases.push({
        name: scenario.name,
        kind: scenario.kind,
        state: scenario.state,
        theme: scenario.theme,
        viewport: scenario.viewport.name,
        url: scenarioUrl,
        status: caseDiagnostics.length ? 'failed' : 'passed',
        elapsedMs: Date.now() - started,
        errors: caseDiagnostics.length,
      })
    }
  } finally {
    await browser.close().catch(() => {})
  }
  return summarizeRuntime(diagnostics, cases, scenarios.length, { ...options, artifacts })
}

/**
 * 按配方 verification.runtime 执行。缺失该字段记为 runtime-config，不暗中跳过。
 */
export async function verifyRecipeRuntime(catalog, recipeId, options = {}) {
  const entry = getRecipeEntry(catalog, recipeId)
  if (!entry) {
    return emptyFailedReport([diag('recipe-missing', `未找到配方：${recipeId}`, '运行 evoke-agent recipes list 查找可用配方 id', { file: recipeId })], {
      recipe: recipeId,
      scope: 'recipe-runtime',
      requireComplete: options.requireComplete,
    })
  }
  const runtimeConfig = entry.recipe.verification?.runtime
  if (runtimeConfig === undefined) {
    return emptyFailedReport([diag('runtime-config', `配方 ${recipeId} 未声明 verification.runtime`, '在配方 verification.runtime 写运行时契约，或先实现 harness/', { file: entry.recipe.skeleton || recipeId })], {
      recipe: recipeId,
      scope: 'recipe-runtime',
      requireComplete: options.requireComplete,
    })
  }
  return verifyRuntime({
    ...options,
    config: runtimeConfig,
    file: entry.recipe.skeleton || recipeId,
    recipe: recipeId,
    scope: 'recipe-runtime',
  })
}
