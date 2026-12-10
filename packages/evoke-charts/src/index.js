import EvChart from './chart.vue'
import { useChart, provideChartContext, injectChartContext } from './useChart'
import { applySeriesPalette, clearSeriesPalette } from './palette'
import { CHART_PALETTES, resolveChartPalette } from './palettes'
import { ngWidgetOptions } from './presets'
import { chartOptionsSchema, validateOptions } from './schema'
import {
  generateChartSpec,
  parseDataTable,
  buildChartPrompt,
  lintChartSpec,
} from './ai/index.js'

const components = {
  EvChart,
}

// ─── Vue Plugin Install ───
function install(app, _options = {}) {
  for (const [name, component] of Object.entries(components)) {
    app.component(name, component)
  }
}

export const EvokeCharts = { install }

export {
  // 组件
  EvChart,
  // Composables
  useChart,
  provideChartContext,
  injectChartContext,
  // 配色方案
  applySeriesPalette,
  clearSeriesPalette,
  // 内置色系（options.palette 一键固定）
  CHART_PALETTES,
  resolveChartPalette,
  // 挂件预设（看板图表缺省）
  ngWidgetOptions,
  // Spec 契约
  chartOptionsSchema,
  validateOptions,
  // AI 生成引擎（数据 → Spec 合成 / 提示词契约 / 渲染自检）
  // deprecated（2.0 移除）：主入口不再转出 AI 函数，请改从 '@wil-works/evoke-charts/ai' 引入
  generateChartSpec,
  parseDataTable,
  buildChartPrompt,
  lintChartSpec,
  // Install
  install,
  components,
}

export default { install }
