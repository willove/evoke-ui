/**
 * Charts 性能基准场景（仅基准入口使用，不进产品包）。
 *
 * 所有数据由固定种子生成、时间固定、无网络请求；同一提交每次生成的数据与规模一致。
 * `buildOptions(id)` / `buildUpdateOptions(id)` 返回彼此独立的克隆，避免 update 原地合并影响下一轮采样。
 */
import { getPadding, minMaxDecimatePoints } from '../../../../packages/evoke-charts/src/renderer/core.js'
import { zoomToSlice } from '../../../../packages/evoke-charts/src/renderer/dataZoom.js'

export const BENCH_WIDTH = 960
export const BENCH_HEIGHT = 480

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeLineBase(type, count, seed) {
  const labels = new Array(count)
  const data = new Array(count)
  const rnd = mulberry32(seed)
  const breakEvery = count >= 100000 ? 10000 : 2000
  const breakWidth = count >= 100000 ? 25 : 6
  const wave = Math.max(25, count / 180)
  for (let i = 0; i < count; i++) {
    labels[i] = String(i + 1)
    const phase = i % breakEvery
    if (phase >= breakEvery / 2 && phase < breakEvery / 2 + breakWidth) {
      data[i] = null
    } else {
      data[i] = Math.round((120 + Math.sin(i / wave) * 35 + Math.sin(i / 17) * 8 + rnd() * 4) * 100) / 100
    }
  }
  return {
    type,
    title: `${type === 'area' ? '面积图' : '折线图'} ${count.toLocaleString('en-US')} 点`,
    labels,
    series: [{ name: '指标', data }],
    animation: { enabled: false },
    tooltip: { show: true },
    dataZoom: { enabled: true, start: 60, end: 100 },
  }
}

function makeScatterBase(count, seed) {
  const rnd = mulberry32(seed)
  const groups = ['搜索', '信息流', '门店']
  const scatterData = new Array(count)
  for (let i = 0; i < count; i++) {
    scatterData[i] = {
      x: Math.round(rnd() * 1000 * 100) / 100,
      y: Math.round(rnd() * 600 * 100) / 100,
      label: `点${i + 1}`,
      group: groups[i % groups.length],
    }
  }
  return {
    type: 'scatter',
    title: `散点图 ${count.toLocaleString('en-US')} 点`,
    scatterData,
    animation: { enabled: false },
    tooltip: { show: true },
    legend: { show: true },
    xAxis: {},
    yAxis: {},
  }
}

function makeCalendarBase() {
  const start = Date.UTC(2026, 0, 1)
  const calendarData = new Array(365)
  for (let i = 0; i < 365; i++) {
    const date = new Date(start + i * 86400000).toISOString().slice(0, 10)
    const value = i % 11 === 0 ? 0 : (i * 7 + (i % 5) * 3) % 23
    calendarData[i] = { date, value }
  }
  return {
    type: 'calendar-heatmap',
    title: '全年活跃日历（365 天）',
    calendarData,
    calendar: { start: '2026-01-01', end: '2026-12-31', weekStart: 1, today: '2026-12-17' },
    animation: { enabled: false },
  }
}

function makeHierarchyTree(seed) {
  const rnd = mulberry32(seed)
  const roots = []
  const names = ['产品', '增长', '交付', '服务']
  const groups = ['研发', '设计', '运营', '市场']
  const subs = ['基础', '应用', '数据']
  for (let a = 0; a < names.length; a++) {
    const children = []
    for (let b = 0; b < groups.length; b++) {
      const subChildren = []
      for (let c = 0; c < subs.length; c++) {
        const leaves = []
        for (let d = 0; d < 2; d++) {
          leaves.push({
            name: `${names[a]}${groups[b]}${subs[c]}${d + 1}`,
            value: Math.round(20 + rnd() * 80),
          })
        }
        subChildren.push({ name: `${names[a]}-${subs[c]}`, children: leaves })
      }
      children.push({ name: `${names[a]}-${groups[b]}`, children: subChildren })
    }
    roots.push({ name: `业务线${a + 1}-${names[a]}`, children })
  }
  return roots
}

function countTree(nodes) {
  let total = 0
  let leaves = 0
  let maxDepth = 0
  const walk = (list, depth) => {
    for (const node of list) {
      total++
      maxDepth = Math.max(maxDepth, depth)
      if (Array.isArray(node.children) && node.children.length) walk(node.children, depth + 1)
      else leaves++
    }
  }
  walk(nodes, 1)
  return { nodes: total, leaves, depth: maxDepth }
}

function makeTreemapBase() {
  return {
    type: 'treemap',
    title: '深层级矩形树图',
    treemapData: makeHierarchyTree(20261218),
    animation: { enabled: false },
  }
}

function makeSunburstBase() {
  return {
    type: 'sunburst',
    title: '深层级旭日图',
    sunburstData: makeHierarchyTree(20261219),
    animation: { enabled: false },
  }
}

function makeBar3dBase() {
  const rnd = mulberry32(77)
  const labels = Array.from({ length: 10 }, (_, i) => `类目${String(i + 1).padStart(2, '0')}`)
  const series = Array.from({ length: 8 }, (_, si) => ({
    name: `系列${si + 1}`,
    data: labels.map(() => Math.round(40 + rnd() * 160)),
  }))
  return {
    type: 'bar3d',
    title: '三维柱林（80 柱）',
    labels,
    series,
    legend: { show: true },
    animation: { enabled: false },
  }
}

function makeScatter3dBase() {
  const rnd = mulberry32(88)
  const count = 2000
  const scatterData = new Array(count)
  for (let i = 0; i < count; i++) {
    scatterData[i] = [
      Math.round((rnd() * 2 - 1) * 2.2 * 1000) / 1000,
      Math.round((rnd() * 2 - 1) * 2.2 * 1000) / 1000,
      Math.round((0.4 + rnd() * 1.8) * 1000) / 1000,
    ]
  }
  return {
    type: 'scatter3d',
    title: '三维散点（2000 点）',
    scatterData,
    animation: { enabled: false },
    legend: { show: false },
  }
}

function makeSurface3dBase() {
  const size = 40
  const x = Array.from({ length: size }, (_, i) => Math.round((-2 + (4 * i) / (size - 1)) * 1000) / 1000)
  const y = x.slice()
  const z = y.map((yv) => x.map((xv) => Math.round((Math.sin(xv * 1.2) * Math.cos(yv * 0.9) + 0.3 * Math.sin((xv + yv) * 2)) * 1000) / 1000))
  return {
    type: 'surface3d',
    title: '三维曲面（40×40）',
    surfaceData: { x, y, z },
    animation: { enabled: false },
    legend: { show: false },
  }
}

function mapTreeValues(nodes, fn) {
  for (const node of nodes) {
    if (Array.isArray(node.children) && node.children.length) mapTreeValues(node.children, fn)
    else node.value = fn(node.value)
  }
}

function lineDecimatedMeta(options) {
  const zoom = options.dataZoom
  const total = options.labels.length
  const { startIdx, endIdx } = zoomToSlice({ start: zoom.start, end: zoom.end }, total)
  const sliced = {
    ...options,
    labels: options.labels.slice(startIdx, endIdx),
    series: options.series.map((s) => ({ ...s, data: s.data.slice(startIdx, endIdx) })),
  }
  const padding = getPadding(sliced, BENCH_WIDTH)
  const columns = Math.max(2, Math.floor(BENCH_WIDTH - padding.left - padding.right))
  let decimated = 0
  for (const series of sliced.series) {
    const points = series.data.map((value, index) => (value === null || value === undefined || Number.isNaN(value) ? null : [index, value]))
    decimated += minMaxDecimatePoints(points, columns).filter((item) => item.p).length
  }
  return { inputPoints: total, visiblePoints: endIdx - startIdx, columns, decimatedPoints: decimated }
}

function defineScenario(definition) {
  let baseCache = null
  const getBase = () => {
    if (!baseCache) baseCache = definition.makeBase()
    return baseCache
  }
  return {
    ...definition,
    getBase,
    buildOptions() {
      return structuredClone(getBase())
    },
    buildUpdateOptions() {
      const next = structuredClone(getBase())
      definition.applyUpdate(next)
      return next
    },
    describe() {
      const base = getBase()
      return {
        id: definition.id,
        label: definition.label,
        chartType: base.type,
        engine: definition.engine,
        hover: definition.hover !== false,
        resize: true,
        dataScale: definition.dataScale(base),
        decimatedPoints: definition.decimatedPoints ? definition.decimatedPoints(base) : null,
      }
    },
  }
}

const TREE_SCALE = (key) => (base) => {
  const tree = base[key]
  return { ...countTree(tree), hierarchy: '4 级' }
}

const SCENARIOS = [
  defineScenario({
    id: 'line-10k',
    label: '折线 1 万点（null 断段 + dataZoom）',
    engine: '2d',
    makeBase: () => makeLineBase('line', 10000, 101),
    applyUpdate(options) {
      for (const series of options.series) {
        for (let i = 0; i < series.data.length; i++) {
          if (series.data[i] !== null) series.data[i] = Math.round((series.data[i] * 1.03 + 1) * 100) / 100
        }
      }
    },
    dataScale: () => ({ points: 10000, series: 1, nullBreaks: 5, dataZoom: '60-100%', seriesType: 'line' }),
    decimatedPoints: (options) => lineDecimatedMeta(options),
  }),
  defineScenario({
    id: 'area-10k',
    label: '面积 1 万点（null 断段 + dataZoom）',
    engine: '2d',
    makeBase: () => makeLineBase('area', 10000, 102),
    applyUpdate(options) {
      for (const series of options.series) {
        for (let i = 0; i < series.data.length; i++) {
          if (series.data[i] !== null) series.data[i] = Math.round((series.data[i] * 1.03 + 1) * 100) / 100
        }
      }
    },
    dataScale: () => ({ points: 10000, series: 1, nullBreaks: 5, dataZoom: '60-100%', seriesType: 'area' }),
    decimatedPoints: (options) => lineDecimatedMeta(options),
  }),
  defineScenario({
    id: 'line-100k',
    label: '折线 10 万点（null 断段 + dataZoom）',
    engine: '2d',
    makeBase: () => makeLineBase('line', 100000, 103),
    applyUpdate(options) {
      for (const series of options.series) {
        for (let i = 0; i < series.data.length; i++) {
          if (series.data[i] !== null) series.data[i] = Math.round((series.data[i] * 1.03 + 1) * 100) / 100
        }
      }
    },
    dataScale: () => ({ points: 100000, series: 1, nullBreaks: 10, dataZoom: '60-100%', seriesType: 'line' }),
    decimatedPoints: (options) => lineDecimatedMeta(options),
  }),
  defineScenario({
    id: 'area-100k',
    label: '面积 10 万点（null 断段 + dataZoom）',
    engine: '2d',
    makeBase: () => makeLineBase('area', 100000, 104),
    applyUpdate(options) {
      for (const series of options.series) {
        for (let i = 0; i < series.data.length; i++) {
          if (series.data[i] !== null) series.data[i] = Math.round((series.data[i] * 1.03 + 1) * 100) / 100
        }
      }
    },
    dataScale: () => ({ points: 100000, series: 1, nullBreaks: 10, dataZoom: '60-100%', seriesType: 'area' }),
    decimatedPoints: (options) => lineDecimatedMeta(options),
  }),
  defineScenario({
    id: 'scatter-10k',
    label: '散点 1 万点（位置缓存 + 连续 hover）',
    engine: '2d',
    makeBase: () => makeScatterBase(10000, 201),
    applyUpdate(options) {
      for (const point of options.scatterData) {
        point.x = Math.round(((point.x + 13) % 1000) * 100) / 100
        point.y = Math.round(((point.y * 1.02) % 600) * 100) / 100
      }
    },
    dataScale: () => ({ points: 10000, groups: 3, continuousHover: true }),
  }),
  defineScenario({
    id: 'calendar-365',
    label: '日历热力（整年 365 天）',
    engine: '2d',
    makeBase: () => makeCalendarBase(),
    applyUpdate(options) {
      options.calendarData.forEach((item, i) => {
        item.value = (item.value + (i % 3) + 1) % 25
      })
    },
    dataScale: () => ({ days: 365, year: 2026 }),
  }),
  defineScenario({
    id: 'treemap-deep',
    label: '矩形树图（4 级深层级 + 大量标签）',
    engine: '2d',
    makeBase: () => makeTreemapBase(),
    applyUpdate(options) {
      mapTreeValues(options.treemapData, (value) => Math.round(value * 1.05 + 1))
    },
    dataScale: TREE_SCALE('treemapData'),
  }),
  defineScenario({
    id: 'sunburst-deep',
    label: '旭日图（4 级深层级 + 大量标签）',
    engine: '2d',
    makeBase: () => makeSunburstBase(),
    applyUpdate(options) {
      mapTreeValues(options.sunburstData, (value) => Math.round(value * 1.05 + 1))
    },
    dataScale: TREE_SCALE('sunburstData'),
  }),
  defineScenario({
    id: 'bar3d-forest',
    label: '3D 柱林（10 类目 × 8 系列）',
    engine: '3d',
    hover: false,
    makeBase: () => makeBar3dBase(),
    applyUpdate(options) {
      for (const series of options.series) {
        series.data = series.data.map((value) => Math.round(value * 1.04 + 2))
      }
    },
    dataScale: () => ({ categories: 10, series: 8, bars: 80 }),
  }),
  defineScenario({
    id: 'scatter3d-cloud',
    label: '3D 散点（2000 点）',
    engine: '3d',
    hover: false,
    makeBase: () => makeScatter3dBase(),
    applyUpdate(options) {
      options.scatterData = options.scatterData.map(([x, y, z]) => [x, y, Math.round((z + 0.1) * 1000) / 1000])
    },
    dataScale: () => ({ points: 2000, mode: 'triple' }),
  }),
  defineScenario({
    id: 'surface3d-grid',
    label: '3D 曲面（40×40 网格）',
    engine: '3d',
    hover: false,
    makeBase: () => makeSurface3dBase(),
    applyUpdate(options) {
      options.surfaceData.z = options.surfaceData.z.map((row) => row.map((value) => Math.round((value * 0.98 + 0.05) * 1000) / 1000))
    },
    dataScale: () => ({ grid: '40x40', cells: 1600, vertices: 1600 }),
  }),
]

const scenarioMap = new Map(SCENARIOS.map((scenario) => [scenario.id, scenario]))

export function getScenario(id) {
  const scenario = scenarioMap.get(id)
  if (!scenario) throw new Error(`未知基准场景：${id}`)
  return scenario
}

export function getScenarioIds() {
  return SCENARIOS.map((scenario) => scenario.id)
}

export function describeScenarios() {
  return SCENARIOS.map((scenario) => scenario.describe())
}
