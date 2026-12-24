/**
 * 运行时主题工具 — 换主色 / 语义色 / 暗色自适应 / 持久化 / 切密度
 *
 * 设计要点：
 * - 色阶派生与 variables.css 中手调梯度同一算法（sRGB 线性插值）：
 *   亮色模式 light-N = 主色向白混合 N×10%，dark-2 = 向黑混 20%；
 *   暗色模式反向（light-N 向黑混、dark-2 向白混），与 dark.css 手调梯度同向，
 *   保证 setPrimaryColor / setSemanticColors 后的视觉梯度与默认主题一致。
 * - 暗色自适应：运行时注入过主色/语义色后，监听 html.dark 切换并按新模式
 *   自动重注入（单例 MutationObserver，resetTheme 时断开）。
 * - 全部 DOM 访问在函数内守卫（SSR / Electron 安全）。
 * - 换色会派发全局 'eb-theme-change' 与 'ev-theme-change'（图表库读取面）事件，
 *   detail 均携带 { dark }；图表组件监听后者重绘；默认外观下图表配色以色系为准，不随新主色变化。
 * - 持久化：saveThemeConfig / loadThemeConfig / clearThemeConfig，
 *   存取 localStorage 'eb-theme-config'（{ primary, semantic }）。
 * - 颜色基元实现在 utils/color.ts（TS 试点模块）。
 */
import { normalizeHex, hexToRgb, rgbToHex, mixHex } from './color'
import type { HexColor } from './color'

export { normalizeHex, hexToRgb, rgbToHex, mixHex }

export type SemanticColorKey = 'success' | 'warning' | 'danger' | 'info'

/** 持久化主题配置（localStorage 'eb-theme-config' 的结构） */
export interface EbThemeConfig {
  primary?: string
  semantic?: Partial<Record<SemanticColorKey, string>>
}

export interface ThemeRampOptions {
  /** 缺省自动探测 html.dark */
  dark?: boolean
  /** 默认主色令牌前缀，语义色传 '--eb-color-success' 等 */
  prefix?: string
}

interface RuntimeThemeOptions extends ThemeRampOptions {
  target?: HTMLElement
}

export interface EbThemePreset {
  name: string
  value: string
}

const RAMP_LIGHT_STEPS: Array<[string, number]> = [
  ['light-3', 0.3],
  ['light-5', 0.5],
  ['light-7', 0.7],
  ['light-8', 0.8],
  ['light-9', 0.9],
]
const RAMP_DARK_STEPS: Array<[string, number]> = [['dark-2', 0.2]]

const THEME_CHANGE_EVENT = 'eb-theme-change'
// 外接图表库（evoke-charts）监听的令牌变更事件，换色时一并派发
const CHART_THEME_CHANGE_EVENT = 'ev-theme-change'
export const THEME_STORAGE_KEY = 'eb-theme-config'

function isDarkMode(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
}

/**
 * 生成任意颜色的完整梯度（8 令牌）
 * @param hex 基色（非法输入返回 null）
 */
export function generateColorRamp(
  hex: unknown,
  options: ThemeRampOptions = {},
): Record<string, string> | null {
  const base = normalizeHex(hex)
  if (!base) return null
  const dark = typeof options.dark === 'boolean' ? options.dark : isDarkMode()
  const prefix = options.prefix ?? '--eb-color-primary'
  const { r, g, b } = hexToRgb(base)!
  const ramp: Record<string, string> = {
    [`${prefix}`]: base,
    [`${prefix}-rgb`]: `${r}, ${g}, ${b}`,
  }
  // 亮色：light-N 趋白 / dark-2 趋黑；暗色：反向（与 dark.css 手调梯度同向）
  const toward = dark ? '#000000' : '#ffffff'
  const away = dark ? '#ffffff' : '#000000'
  for (const [name, t] of RAMP_LIGHT_STEPS) {
    ramp[`${prefix}-${name}`] = mixHex(base, toward, t)!
  }
  for (const [name, t] of RAMP_DARK_STEPS) {
    ramp[`${prefix}-${name}`] = mixHex(base, away, t)!
  }
  return ramp
}

export type DensityMode = 'compact' | 'default' | 'loose'

/** ConfigProvider 声明式主题层（只覆盖显式给出的字段，未给出的继承基础值与外层层） */
export interface ThemeLayerConfig {
  primary?: string
  semantic?: Partial<Record<SemanticColorKey, string>>
  series?: Array<string | undefined | null>
  density?: DensityMode
  glass?: boolean
}

interface NormalizedLayer {
  primary?: HexColor
  semantic?: Partial<Record<SemanticColorKey, string>>
  series?: Record<number, string>
  density?: DensityMode
  glass?: boolean
}

// ─── 运行时注入状态（基础层 + 声明式覆盖栈；暗色自适应跟随用） ───
let appliedPrimary: HexColor | null = null
let appliedSemantic: Partial<Record<SemanticColorKey, string>> | null = null
let appliedSeries: Record<number, string> | null = null
let darkObserver: MutationObserver | null = null
let lastDark = false

const baseTheme: Required<Pick<NormalizedLayer, 'semantic' | 'series' | 'density' | 'glass'>> & { primary: HexColor | null } = {
  primary: null,
  semantic: {},
  series: {},
  density: typeof document !== 'undefined' && document.documentElement.getAttribute('data-eb-density') !== null
    ? (document.documentElement.getAttribute('data-eb-density') as DensityMode)
    : 'default',
  glass: typeof document !== 'undefined' && document.documentElement.getAttribute('data-eb-glass') === 'on',
}
const themeLayers = new Map<symbol, NormalizedLayer>()

const SEMANTIC_KEYS: SemanticColorKey[] = ['success', 'warning', 'danger', 'info']
const RAMP_TOKEN_NAMES = ['', '-rgb', '-light-3', '-light-5', '-light-7', '-light-8', '-light-9', '-dark-2']
const DENSITY_MODES = new Set(['compact', 'default', 'loose'])

function injectRamp(ramp: Record<string, string> | null | undefined, target?: HTMLElement | null): void {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el || !ramp) return
  for (const [name, value] of Object.entries(ramp)) {
    el.style.setProperty(name, value)
  }
}

function dispatchThemeChange(dark: boolean): void {
  if (typeof document === 'undefined') return
  // 派发在 documentElement 上并冒泡：兼容监听 documentElement 与 document 的两方（图表）
  document.documentElement.dispatchEvent(
    new CustomEvent(THEME_CHANGE_EVENT, { bubbles: true, detail: { dark } }),
  )
  document.documentElement.dispatchEvent(
    new CustomEvent(CHART_THEME_CHANGE_EVENT, { bubbles: true, detail: { dark } }),
  )
}

function normalizeSemanticInput(
  colors: Partial<Record<SemanticColorKey, string>> | null | undefined,
): Partial<Record<SemanticColorKey, string>> | null {
  if (!colors || typeof colors !== 'object') return null
  const result: Partial<Record<SemanticColorKey, string>> = {}
  for (const key of SEMANTIC_KEYS) {
    const hex = normalizeHex(colors[key])
    if (hex) result[key] = hex
  }
  return Object.keys(result).length ? result : null
}

function normalizeSeriesInput(colors: Array<string | undefined | null>): Record<number, string> | null {
  if (!Array.isArray(colors)) return null
  const result: Record<number, string> = {}
  colors.slice(0, 8).forEach((hex, i) => {
    const base = normalizeHex(hex)
    if (base) result[i + 1] = base
  })
  return result
}

function clearTokenProperties(el: HTMLElement): void {
  const prefixes = ['--eb-color-primary', ...SEMANTIC_KEYS.map((k) => `--eb-color-${k}`)]
  for (const prefix of prefixes) {
    for (const suffix of RAMP_TOKEN_NAMES) el.style.removeProperty(`${prefix}${suffix}`)
  }
  for (let i = 1; i <= 8; i++) el.style.removeProperty(`--ev-color-series-${i}`)
}

function applyDensityAttr(mode: DensityMode): void {
  if (typeof document === 'undefined') return
  if (mode === 'default') document.documentElement.removeAttribute('data-eb-density')
  else document.documentElement.setAttribute('data-eb-density', mode)
}

function applyGlassAttr(on: boolean): void {
  if (typeof document === 'undefined') return
  if (on) document.documentElement.setAttribute('data-eb-glass', 'on')
  else document.documentElement.removeAttribute('data-eb-glass')
}

function applyThemeAttributes(): void {
  let density = baseTheme.density
  let glass = baseTheme.glass
  for (const layer of themeLayers.values()) {
    if (layer.density !== undefined) density = layer.density
    if (layer.glass !== undefined) glass = layer.glass
  }
  applyDensityAttr(density)
  applyGlassAttr(glass)
}

function applyThemeTokens(dark: boolean, emit = true): void {
  if (typeof document === 'undefined') return
  const el = document.documentElement
  clearTokenProperties(el)

  let primary = baseTheme.primary
  const semantic: Partial<Record<SemanticColorKey, string>> = { ...baseTheme.semantic }
  const series: Record<number, string> = { ...baseTheme.series }
  for (const layer of themeLayers.values()) {
    if (layer.primary) primary = layer.primary
    if (layer.semantic) Object.assign(semantic, layer.semantic)
    if (layer.series) Object.assign(series, layer.series)
  }

  if (primary) injectRamp(generateColorRamp(primary, { dark }), el)
  for (const key of SEMANTIC_KEYS) {
    const hex = semantic[key]
    if (hex) injectRamp(generateColorRamp(hex, { dark, prefix: `--eb-color-${key}` }), el)
  }
  for (const [slot, hex] of Object.entries(series)) {
    el.style.setProperty(`--ev-color-series-${slot}`, hex)
  }

  appliedPrimary = primary
  appliedSemantic = Object.keys(semantic).length ? semantic : null
  appliedSeries = Object.keys(series).length ? series : null
  if (appliedPrimary || appliedSemantic) ensureDarkObserver()
  else stopDarkObserver()
  if (emit) dispatchThemeChange(dark)
}

function applyThemeState(): void {
  applyThemeTokens(isDarkMode())
  applyThemeAttributes()
}

/** 暗色切换跟随：单例观察者，按当前有效层重注入全部梯度 */
function ensureDarkObserver(): void {
  if (darkObserver || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
  lastDark = isDarkMode()
  darkObserver = new MutationObserver(() => {
    const dark = isDarkMode()
    if (dark === lastDark) return
    lastDark = dark
    applyThemeTokens(dark)
  })
  darkObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
}

function stopDarkObserver(): void {
  darkObserver?.disconnect()
  darkObserver = null
}

/** 内部接缝：登记或更新某个 ConfigProvider 实例的主题层（owner 保持 Map 插入顺序，更新不插队） */
export function setThemeLayer(owner: symbol, config: ThemeLayerConfig): void {
  const prev = themeLayers.get(owner) ?? {}
  const next: NormalizedLayer = { ...prev }
  if (config.primary !== undefined) next.primary = normalizeHex(config.primary) || undefined
  else if ('primary' in config) delete next.primary
  if (config.semantic !== undefined) next.semantic = normalizeSemanticInput(config.semantic) ?? undefined
  else if ('semantic' in config) delete next.semantic
  if (config.series !== undefined) next.series = normalizeSeriesInput(config.series) ?? undefined
  else if ('series' in config) delete next.series
  if (config.density !== undefined && DENSITY_MODES.has(config.density)) next.density = config.density
  else if ('density' in config) delete next.density
  if (config.glass !== undefined) next.glass = config.glass
  else if ('glass' in config) delete next.glass
  themeLayers.set(owner, next)
  applyThemeState()
}

/** 内部接缝：移除某个 ConfigProvider 实例的主题层并回退到外层或宿主基础值 */
export function clearThemeLayer(owner: symbol): void {
  if (!themeLayers.delete(owner)) return
  applyThemeState()
}

/**
 * 运行时换主色：一条语句完成全部 7 档梯度 + rgb 三元组注入；
 * 写入基础层，活动中的 Provider 覆盖层仍优先；卸载后回到此值
 */
export function setPrimaryColor(
  hex: string,
  options?: RuntimeThemeOptions | null,
): Record<string, string> | null {
  const opts = options ?? {}
  const dark = typeof opts.dark === 'boolean' ? opts.dark : isDarkMode()
  const ramp = generateColorRamp(hex, { dark })
  if (!ramp) return null
  if (opts.target) {
    injectRamp(ramp, opts.target)
    return ramp
  }
  baseTheme.primary = normalizeHex(hex)
  applyThemeTokens(dark)
  return ramp
}

/** 运行时配置语义色（只更新传入的合法键） */
export function setSemanticColors(
  colors: Partial<Record<SemanticColorKey, string>> | null | undefined,
  options?: RuntimeThemeOptions | null,
): Partial<Record<SemanticColorKey, string>> | null {
  const opts = options ?? {}
  const dark = typeof opts.dark === 'boolean' ? opts.dark : isDarkMode()
  const injected = normalizeSemanticInput(colors)
  if (!injected) return null
  if (opts.target) {
    for (const [key, hex] of Object.entries(injected)) {
      injectRamp(generateColorRamp(hex, { dark, prefix: `--eb-color-${key}` }), opts.target)
    }
    return injected
  }
  Object.assign(baseTheme.semantic, injected)
  applyThemeTokens(dark)
  return injected
}

/** 图表系列色板：逐槽写入基础层，活动中的 Provider 覆盖层仍优先 */
export function setSeriesPalette(
  colors: (string | undefined | null)[] | null | undefined,
  options?: RuntimeThemeOptions | null,
): Record<number, string> | null {
  const opts = options ?? {}
  const el = opts.target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el || !Array.isArray(colors)) return null
  const injected = normalizeSeriesInput(colors)
  if (!injected || Object.keys(injected).length === 0) return null
  if (opts.target) {
    for (const [slot, hex] of Object.entries(injected)) el.style.setProperty(`--ev-color-series-${slot}`, hex)
    return injected
  }
  Object.assign(baseTheme.series, injected)
  applyThemeTokens(typeof opts.dark === 'boolean' ? opts.dark : isDarkMode())
  return injected
}

/** 清除基础层图表系列色板（仍受活动 Provider 覆盖层约束） */
export function clearSeriesPalette(options?: RuntimeThemeOptions | null): void {
  const opts = options ?? {}
  const el = opts.target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el || typeof el.style === 'undefined') return
  if (opts.target) {
    for (let i = 1; i <= 8; i++) el.style.removeProperty(`--ev-color-series-${i}`)
    return
  }
  baseTheme.series = {}
  applyThemeTokens(isDarkMode())
}

/** 当前运行时图表系列色板（未注入过返回 null） */
export function getSeriesPalette(): Record<number, string> | null {
  return appliedSeries
}

/**
 * 重置全部运行时主题（基础层与声明式覆盖栈一并清空），回到样式表默认值；
 * 默认保留持久化存档，传 { clearStorage: true } 一并清除
 */
export function resetTheme(options: { clearStorage?: boolean } = {}): void {
  themeLayers.clear()
  baseTheme.primary = null
  baseTheme.semantic = {}
  baseTheme.series = {}
  baseTheme.density = 'default'
  baseTheme.glass = false
  applyThemeAttributes()
  appliedPrimary = null
  appliedSemantic = null
  appliedSeries = null
  stopDarkObserver()
  if (typeof document === 'undefined') return
  clearTokenProperties(document.documentElement)
  dispatchThemeChange(isDarkMode())
  if (options.clearStorage) clearThemeConfig()
}

/** 当前运行时主色（未注入过返回 null） */
export function getPrimaryColor(): string | null {
  return appliedPrimary
}

// ─── 主题持久化 ───

/** 保存主题配置到 localStorage（SSR / 无 storage 环境静默跳过） */
export function saveThemeConfig(config?: EbThemeConfig | null): boolean {
  if (typeof localStorage === 'undefined') return false
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config ?? {}))
    return true
  } catch {
    return false
  }
}

/** 读取持久化的主题配置；无存档返回 null */
export function loadThemeConfig(): EbThemeConfig | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as EbThemeConfig) : null
  } catch {
    return null
  }
}

/** 清除持久化的主题配置 */
export function clearThemeConfig(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    /* 忽略 */
  }
}

/** 常用主题色预设，可直接生成换色选项 */
export const EB_THEME_PRESETS: EbThemePreset[] = [
  { name: '靛蓝', value: '#5a5bdc' },
  { name: '湛蓝', value: '#175dff' },
  { name: '翡翠绿', value: '#0fa968' },
  { name: '琥珀橙', value: '#f08c00' },
  { name: '绛红', value: '#f5222d' },
  { name: '紫罗兰', value: '#7b2ff2' },
  { name: '石墨黑', value: '#111827' },
]

/** 全局磨砂开关（写入基础层）：html[data-eb-glass]，容器类组件的 is-glass 态据此生效 */
export function setGlass(on: boolean): boolean {
  if (typeof document === 'undefined') return false
  baseTheme.glass = Boolean(on)
  applyThemeAttributes()
  return true
}

/** 全局密度切换（写入基础层）：html[data-eb-density] */
export function setDensity(mode: DensityMode): boolean {
  if (!DENSITY_MODES.has(mode) || typeof document === 'undefined') return false
  baseTheme.density = mode
  applyThemeAttributes()
  return true
}

export function getDensity(): DensityMode {
  if (typeof document === 'undefined') return 'default'
  return (document.documentElement.getAttribute('data-eb-density') as DensityMode) || 'default'
}

/** 全局堆叠卡片开关：html[data-eb-stack]，默认外观挂件与看板卡片的叠纸边据此生效 */
export function setStacked(on: boolean): boolean {
  if (typeof document === 'undefined') return false
  if (on) document.documentElement.setAttribute('data-eb-stack', 'on')
  else document.documentElement.removeAttribute('data-eb-stack')
  return true
}

export function isStacked(): boolean {
  if (typeof document === 'undefined') return false
  return document.documentElement.getAttribute('data-eb-stack') === 'on'
}

/** 全局激活涟漪开关：html[data-eb-ripple]，关闭后所有输入类组件聚焦不再播放涟漪。
 *  组件级 :ripple="false" / Form 级 :ripple="false" 可局部关闭 */
export function setRipple(enabled: boolean): boolean {
  if (typeof document === 'undefined') return false
  if (enabled) document.documentElement.removeAttribute('data-eb-ripple')
  else document.documentElement.setAttribute('data-eb-ripple', 'off')
  return true
}

export function getRipple(): boolean {
  if (typeof document === 'undefined') return true
  return document.documentElement.getAttribute('data-eb-ripple') !== 'off'
}
