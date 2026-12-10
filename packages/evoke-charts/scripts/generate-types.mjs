// 从 schema 契约生成 TS 声明（dist/index.d.ts / dist/3d.d.ts / dist/ai.d.ts）。
// 源事实是 chartOptionsSchema / chart3dOptionsSchema；从构建产物 dist/*.mjs 读取
// （src 源码是无扩展名导入，node 直接跑不动），因此必须在 vite build 之后执行。
// package.json exports 的 types 条件指向这些文件；改 API 先改 schema，再 build+本脚本。
import { writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const distDir = resolve(here, '../dist')

const { chartOptionsSchema } = await import(pathToFileURL(resolve(distDir, 'index.mjs')).href)
const mod3d = await import(pathToFileURL(resolve(distDir, '3d.mjs')).href)

/** schema 节点 → TS 类型表达式（pad 控制内联对象缩进） */
function tsType(node, root, pad) {
  if (!node || typeof node !== 'object') return 'unknown'
  if (node.$ref) {
    const key = node.$ref.split('/').pop()
    const target = root.properties && root.properties[key]
    return tsType(target, root, pad)
  }
  if (node.oneOf) return node.oneOf.map((b) => tsType(b, root, pad)).join(' | ')
  if (node.enum) return node.enum.map((v) => JSON.stringify(v)).join(' | ')
  if (Array.isArray(node.type)) return node.type.map((t) => tsType({ type: t }, root, pad)).join(' | ')
  switch (node.type) {
    case 'string':
      return 'string'
    case 'number':
    case 'integer':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'function':
      return '(...args: any[]) => unknown'
    case 'array':
      if (node.items && node.items.type === 'object' && node.items.properties) {
        return 'Array<' + tsType(node.items, root, pad) + '>'
      }
      return tsType(node.items, root, pad) + '[]'
    case 'object': {
      if (!node.properties) return 'Record<string, unknown>'
      const lines = Object.entries(node.properties).map(([k, sub]) => {
        const opt = (node.required || []).includes(k) ? '' : '?'
        return `${pad}  ${k}${opt}: ${tsType(sub, root, `${pad}  `)};`
      })
      return `{\n${lines.join('\n')}\n${pad}}`
    }
    default:
      return 'unknown'
  }
}

const seriesNode = chartOptionsSchema.properties.series.items
const optsType = tsType(chartOptionsSchema, chartOptionsSchema, '')

const header = '// 本文件由 scripts/generate-types.mjs 从 chartOptionsSchema 生成，勿手改\n'
const header3d = '// 本文件由 scripts/generate-types.mjs 从 chart3dOptionsSchema 生成，勿手改\n'

const indexDts = `${header}import type { DefineComponent } from 'vue'

export interface EvChartSeriesItem ${tsType(seriesNode, chartOptionsSchema, '')}

export interface EvChartOptions ${optsType}

export interface EvChartProps {
  /** 图表配置（见 options 全量键；docs: https://evoke-charts.wil-works.com/chart/api） */
  options: EvChartOptions
  width?: string | number
  height?: string | number
  responsive?: boolean
  devicePixelRatio?: number
}

type EvDefine<P> = DefineComponent<P, any, any, any, any, any, any, any, any, any, any, any>

export declare const EvChart: EvDefine<EvChartProps>

/** 生成一份深拷贝默认配置（组件库安装入口与按需组件表） */
export declare const EvokeCharts: { install(app: unknown, opts?: unknown): void }
export declare const install: (app: unknown, opts?: unknown) => void
export declare const components: Record<string, unknown>
export declare function useChart(...args: any[]): any
export declare function provideChartContext(...args: any[]): any
export declare function injectChartContext(...args: any[]): any
export declare const applySeriesPalette: any
export declare const clearSeriesPalette: any
export declare const CHART_PALETTES: any
export declare const resolveChartPalette: any
export declare const ngWidgetOptions: any
export declare const chartOptionsSchema: {
  properties: Record<string, unknown>
} & Record<string, any>
export declare function validateOptions(options: unknown): {
  ok: boolean
  warnings: Array<{ path: string; message: string }>
}
/** @deprecated 主入口不再转出 AI 函数，改从 '@wil-works/evoke-charts/ai' 引入；2.0 移除 */
export declare const generateChartSpec: any
/** @deprecated 主入口不再转出 AI 函数，改从 '@wil-works/evoke-charts/ai' 引入；2.0 移除 */
export declare const parseDataTable: any
/** @deprecated 主入口不再转出 AI 函数，改从 '@wil-works/evoke-charts/ai' 引入；2.0 移除 */
export declare const buildChartPrompt: any
/** @deprecated 主入口不再转出 AI 函数，改从 '@wil-works/evoke-charts/ai' 引入；2.0 移除 */
export declare const lintChartSpec: any
`

const union3d = (mod3d.CHART3D_TYPES || []).map((t) => JSON.stringify(t)).join(' | ')
const opts3d = tsType(mod3d.chart3dOptionsSchema, mod3d.chart3dOptionsSchema, '')

const dts3d = `${header3d}import type { DefineComponent } from 'vue'

export interface EvChart3dOptions ${opts3d}

export interface EvChart3dProps {
  options: EvChart3dOptions
  width?: string | number
  height?: string | number
}

type EvDefine<P> = DefineComponent<P, any, any, any, any, any, any, any, any, any, any, any>

export declare const EvChart3d: EvDefine<EvChart3dProps>

export declare const CHART3D_TYPES: readonly ${union3d || 'string'}[]
export declare const CHART3D_PALETTES: any
export declare const CHART3D_PALETTE_IDS: any
export declare const CHART3D_RAMPS: any
export declare const CHART_COLORS: any
export declare const Charts3d: { install(app: unknown, opts?: unknown): void }
export declare const DEFAULT_CAMERA: { yaw: number; pitch: number; distance: number } & Record<string, unknown>
export declare const applySeriesPalette: any
export declare const clearSeriesPalette: any
export declare const components: Record<string, unknown>
export declare const createSvgRecorder: any
export declare const easings: any
export declare const getTheme: any
export declare const install: (app: unknown, opts?: unknown) => void
export declare const pickScene: any
export declare const projectScene: any
export declare const render3d: (...args: any[]) => unknown
export declare const resolveCamera: any
export declare const resolveChartPalette: any
export declare const resolveChartRamp: any
export declare const useChart3d: any
export declare const validateOptions3d: (options: unknown) => {
  ok: boolean
  warnings: Array<{ path: string; message: string }>
}
`

// ai 子入口：函数面广而类型薄，逐名 any（主入口已带部分同名具名导出）
const modAi = await import(pathToFileURL(resolve(distDir, 'ai.mjs')).href)
const aiLines = Object.keys(modAi)
  .map((k) => `export declare const ${k}: any`)
  .join('\n')
const dtsAi = `// 本文件由 scripts/generate-types.mjs 生成，勿手改\n${aiLines}\n`

writeFileSync(resolve(distDir, 'index.d.ts'), indexDts)
writeFileSync(resolve(distDir, '3d.d.ts'), dts3d)
writeFileSync(resolve(distDir, 'ai.d.ts'), dtsAi)
