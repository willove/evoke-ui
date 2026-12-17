/**
 * 图表图型浏览器抽测矩阵。
 *
 * - 18 个图表配方的默认图型由各配方 `verification.runtime` 覆盖（见 contracts/recipes）。
 * - 其余 allowedTypes 中当前骨架能直接映射数据形态的图型，由本矩阵通过
 *   harness `?recipe=<id>&chartType=<type>` 在真实 Chromium 抽测（canvasPainted）。
 * - 剩余图型沿用 packages/evoke-charts/test 的 32 图型单元/冒烟测试（见 unitOnly）。
 */
export const chartTypeBrowserSamples = [
  { recipe: 'trend-panel', type: 'area' },
  { recipe: 'trend-panel', type: 'stacked-bar' },
  { recipe: 'trend-panel', type: 'streamgraph' },
  { recipe: 'trend-panel', type: 'sparkline' },
  { recipe: 'comparison-panel', type: 'horizontal-bar' },
  { recipe: 'comparison-panel', type: 'radar' },
  { recipe: 'composition-panel', type: 'pie' },
  { recipe: 'composition-panel', type: 'rose' },
  { recipe: 'relation-panel', type: 'chord' },
  { recipe: 'relation-panel', type: 'arc' },
  { recipe: 'distribution-panel', type: 'violin' },
  { recipe: 'hierarchy-panel', type: 'sunburst' },
  { recipe: 'kpi-status-panel', type: 'bullet' },
]

export const chartTypeUnitOnly = [
  {
    type: 'candle',
    reason: 'candle 需要 OHLC 数据，而 trend-panel 的 dataShape 是单值时间序列，无法无损映射；由 chart-smoke / hover-contract / type-coverage 单测覆盖',
  },
]
