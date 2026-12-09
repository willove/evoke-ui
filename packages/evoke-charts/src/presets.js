// ─── 挂件预设：看板挂件里图表的缺省（DESIGN.md「NG 档」NG.6）───
// 入参给出的键优先，六个对象逐字段合并；horizontal-bar 的数值轴在 x，
// 轴设置落 xAxis；sparkline 缺省四周 6px，不写 padding；
// 不碰 series / palette / tooltip，不读 CSS 变量，同入参同输出。

const WIDGET_PRESET = {
  padding: { top: 8, right: 16, bottom: 24, left: 28 },
  legend: { show: false },
  animation: { enabled: false },
  theme: { backgroundColor: 'transparent' },
  yAxis: { ticks: 3, axisLine: { show: false }, grid: { style: 'dashed' } },
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

export function ngWidgetOptions(options = {}) {
  const src = options || {}
  const out = { ...src }
  for (const key of Object.keys(WIDGET_PRESET)) {
    const given = src[key]
    if (given === undefined) {
      out[key] = clone(WIDGET_PRESET[key])
    } else if (typeof given === 'object' && given !== null && !Array.isArray(given) && typeof WIDGET_PRESET[key] === 'object') {
      out[key] = { ...clone(WIDGET_PRESET[key]), ...given }
    } else {
      out[key] = given
    }
  }
  if (src.type === 'horizontal-bar') {
    // 预设的 yAxis 轴设置写到 xAxis；入参自己的 yAxis 原样保留（类目轴配置）
    out.xAxis = { ...clone(WIDGET_PRESET.yAxis || {}), ...(src.xAxis || {}) }
    if (src.yAxis !== undefined) out.yAxis = src.yAxis
    else delete out.yAxis
    if (!Object.keys(out.xAxis).length) delete out.xAxis
  }
  if (src.type === 'sparkline' && src.padding === undefined) delete out.padding
  return out
}
