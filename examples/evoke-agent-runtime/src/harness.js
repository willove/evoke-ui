/**
 * Harness 纯逻辑：URL 协议解析与骨架状态入口解析。
 * 单独成模块，便于单元测试直接校验协议，不必启动 Vite 或浏览器。
 */

export const HARNESS_STATES = ['default', 'loading', 'empty', 'error']
export const HARNESS_THEMES = ['light', 'dark']

/**
 * 解析 `/?recipe=<id>&state=<state>&theme=<light|dark>`。
 * 缺省 recipe 为空、state 为 default、theme 为 light；未知 theme 回落 light。
 */
export function parseHarnessQuery(search = '') {
  const params = new URLSearchParams(search)
  const recipeId = (params.get('recipe') || '').trim()
  const state = (params.get('state') || 'default').trim() || 'default'
  const requestedTheme = (params.get('theme') || 'light').trim()
  const theme = HARNESS_THEMES.includes(requestedTheme) ? requestedTheme : 'light'
  // 可选 chartType：仅图表骨架使用，用于浏览器抽测 allowedTypes 中的非默认图型
  const chartType = (params.get('chartType') || '').trim()
  return { recipeId, state, theme, ...(chartType ? { chartType } : {}) }
}

function declaredProps(component) {
  const props = component?.props
  if (!props) return []
  if (Array.isArray(props)) return props
  if (typeof props === 'object') return Object.keys(props)
  return []
}

/**
 * 把 URL 的 state 映射到骨架声明的入口：
 * - 有 `state` prop 的骨架（挂件卡 / 表单页）直接传 state；
 * - 内部持有演示状态的骨架（工作区四态页）传可选 `initialState`；
 * - 都没有则只传空对象，由配方契约测试拦截，不在 harness 里假装通过。
 */
export function resolveSkeletonProps(component, state) {
  const props = declaredProps(component)
  if (props.includes('state')) return { state }
  if (props.includes('initialState')) return { initialState: state }
  return {}
}

/** 配方 id 与骨架文件名一一对应（skeletons/<id>.vue）。 */
export function skeletonIdFromPath(path) {
  const base = String(path).split('/').pop() || ''
  return base.replace(/\.vue$/, '')
}

/** 骨架声明了 chartType 才允许 URL 覆盖图型；非图表骨架忽略该参数。 */
export function resolveChartTypeOverride(component, chartType) {
  if (!chartType) return {}
  return declaredProps(component).includes('chartType') ? { chartType } : {}
}
