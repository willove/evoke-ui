import { resolveThemeVars, EV_RADIUS_PRESETS, EV_COLOR_PRESETS } from '../../../packages/evoke-ui/src/presets'
import { generatePrimaryRamp, hexToRgb, mixHex } from '../../../packages/evoke-ui/src/utils/color'

export interface StudioThemeState {
  primary: string
  radius: string
  dark: boolean
}

export const STUDIO_DEFAULT_THEME: StudioThemeState = {
  primary: EV_COLOR_PRESETS.emerald.primary,
  radius: 'default',
  dark: false,
}

export const STUDIO_COLOR_SWATCHES = Object.values(EV_COLOR_PRESETS)

export const STUDIO_RADIUS_OPTIONS = Object.entries(EV_RADIUS_PRESETS).map(([value, item]) => ({
  label: item.label,
  value,
}))

const DARK_SURFACE = '#17171c'

/** business-ui（--eb-*）的官方梯度算法：暗色 light-* 向黑混、dark-2 向白混 */
function buildBusinessVars(theme: StudioThemeState): Record<string, string> {
  const vars: Record<string, string> = {}
  const toward = theme.dark ? '#000000' : '#ffffff'
  const away = theme.dark ? '#ffffff' : '#000000'
  for (const [name, t] of [['light-3', 0.3], ['light-5', 0.5], ['light-7', 0.7], ['light-8', 0.8], ['light-9', 0.9]] as const) {
    vars[`--eb-color-primary-${name}`] = mixHex(theme.primary, toward, t)
  }
  vars['--eb-color-primary'] = theme.primary
  vars['--eb-color-primary-dark-2'] = mixHex(theme.primary, away, 0.2)
  const rgb = hexToRgb(theme.primary)
  if (rgb) vars['--eb-color-primary-rgb'] = `${rgb.r}, ${rgb.g}, ${rgb.b}`

  // 图表默认色板槽位（--ev-color-series-1..8）：第 1 槽直接用主色，其余槽位做柔和过渡，驱动单系列折线随主题换色
  for (let slot = 1; slot <= 8; slot++) {
    vars[`--ev-color-series-${slot}`] =
      slot === 1 ? theme.primary : mixHex(theme.primary, slot % 2 === 0 ? '#64748b' : '#ffffff', Math.min(0.62, slot * 0.08))
  }

  const scale = (EV_RADIUS_PRESETS as Record<string, { scale: number }>)[theme.radius]?.scale ?? 1
  for (const [name, base] of [['xs', 2], ['sm', 4], ['md', 6], ['lg', 8], ['xl', 12]] as const) {
    vars[`--eb-radius-${name}`] = `${Math.round(base * scale)}px`
  }
  return vars
}

/**
 * 生成作用域主题的 CSS 变量表。
 * 暗色模式下 tokens.css 的 light-3…9 语义与浅色相反（light-9 是深色淡底），
 * 所以这里同步重算主色淡色阶，避免 outline hover 在暗色下浮出白底。
 */
export function buildStudioVars(theme: StudioThemeState): Record<string, string> {
  const baseVars = resolveThemeVars({ primary: theme.primary, radius: theme.radius }) as Record<string, string>
  if (!theme.dark) return { ...baseVars, ...buildBusinessVars(theme) }

  const ramp = generatePrimaryRamp(theme.primary)
  if (!ramp) return { ...baseVars, ...buildBusinessVars(theme) }

  return {
    ...baseVars,
    ...buildBusinessVars(theme),
    // 主色基准保持原色，保证实心按钮白字与品牌大字对比度；只把淡色阶翻成暗色底纹
    // 注意 mixHex(from, to, t) 中 t 是混入 to 的比例：dark-2/light-3 混白提亮，light-5…9 由深底混主色生成淡底
    '--ev-color-primary-dark-2': mixHex(theme.primary, '#ffffff', 0.18),
    '--ev-color-primary-light-3': mixHex(theme.primary, '#ffffff', 0.15),
    '--ev-color-primary-light-5': mixHex(DARK_SURFACE, theme.primary, 0.5),
    '--ev-color-primary-light-7': mixHex(DARK_SURFACE, theme.primary, 0.28),
    '--ev-color-primary-light-8': mixHex(DARK_SURFACE, theme.primary, 0.2),
    '--ev-color-primary-light-9': mixHex(DARK_SURFACE, theme.primary, 0.13),
  }
}

const MANAGED_VAR_KEYS = [
  ...Object.keys(
    resolveThemeVars({
      primary: '#000000',
      radius: 'default',
    }),
  ),
  ...Array.from({ length: 8 }, (_, i) => `--ev-color-series-${i + 1}`),
]

/** 把主题变量应用到当前文档（仅在 studio 预览 iframe 内调用），并切换 html.dark */
const SEMANTIC_DARK_KEYS = ['success', 'warning', 'danger', 'info'].flatMap((name) => [
  `--ev-color-${name}-light-9`,
  `--ev-color-${name}-light-5`,
])

export function applyStudioVarsToDocument(theme: StudioThemeState) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  for (const key of [...MANAGED_VAR_KEYS, ...SEMANTIC_DARK_KEYS]) root.style.removeProperty(key)
  const vars = buildStudioVars(theme)
  for (const [key, value] of Object.entries(vars)) root.style.setProperty(key, value)
  root.classList.toggle('dark', theme.dark)
  if (theme.dark) {
    // 语义色 light-9 在 variables.css 中暗色未重映射（仍是浅底），这里一并压成深底淡彩以保证 Tag 可读
    const computedStyle = getComputedStyle(root)
    for (const name of ['success', 'warning', 'danger', 'info']) {
      const hex = computedStyle.getPropertyValue(`--ev-color-${name}`).trim()
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
        root.style.setProperty(`--ev-color-${name}-light-9`, mixHex(DARK_SURFACE, hex, 0.16))
        root.style.setProperty(`--ev-color-${name}-light-5`, mixHex(DARK_SURFACE, hex, 0.45))
      }
    }
  }
  root.style.backgroundColor = 'var(--ev-bg-page)'
  if (document.body) document.body.style.backgroundColor = 'var(--ev-bg-page)'
  // 通知业务组件与图表库重绘（ev-theme-change 是 business / evoke-charts 共用的主题事件）
  root.dispatchEvent(new CustomEvent('ev-theme-change', { bubbles: true, detail: { dark: theme.dark } }))
  window.dispatchEvent(new CustomEvent('ev-studio-theme-applied', { detail: { dark: theme.dark, primary: theme.primary } }))
}

/** 生成可导出到业务项目的 :root / html.dark 双套 CSS 变量片段 */
export function exportStudioCss(theme: StudioThemeState): string {
  const toBlock = (vars: Record<string, string>, selector: string, indent: string) =>
    `${selector} {\n${Object.entries(vars)
      .map(([key, value]) => `${indent}${key}: ${value};`)
      .join('\n')}\n}`

  const lightBlock = toBlock(buildStudioVars({ ...theme, dark: false }), ':root', '  ')
  const darkVars = buildStudioVars({ ...theme, dark: true })
  const darkOnlyVars = Object.fromEntries(
    Object.entries(darkVars).filter(
      ([key, value]) =>
        !key.startsWith('--ev-radius') &&
        !key.startsWith('--eb-radius') &&
        value !== buildStudioVars({ ...theme, dark: false })[key],
    ),
  )
  const darkBlock = toBlock(darkOnlyVars, 'html.dark', '  ')
  return `/* Evoke UI Theme Studio 导出 · 在主样式之后引入 */\n${lightBlock}\n\n${darkBlock}\n`
}
