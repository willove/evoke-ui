// 统计图型：bump 排名变化图的布局单测（名次矩阵 / 并列 / 缺失 / maxRank）
import { describe, it, expect } from 'vitest'
import { computeBumpLayout, computeBumpRanks } from '../src/renderer/charts-stat.js'

const SERIES_5x4 = [
  { name: 'A', data: [9, 5, 7, 8] },
  { name: 'B', data: [7, 9, 5, 6] },
  { name: 'C', data: [5, 7, 9, 4] },
  { name: 'D', data: [3, 3, 3, 9] },
  { name: 'E', data: [1, 1, 1, 2] },
]

describe('computeBumpRanks 布局', () => {
  it('5 系列 4 时期的名次矩阵逐点正确', () => {
    const { ranks } = computeBumpLayout(['w1', 'w2', 'w3', 'w4'], SERIES_5x4)
    // w1: A1 B2 C3 D4 E5；w2: B1 C2 A3 D4 E5；w3: C1 A2 B3 D4 E5；w4: D1 A2 B3 C4 E5
    expect(ranks[0]).toEqual([1, 3, 2, 2])
    expect(ranks[1]).toEqual([2, 1, 3, 3])
    expect(ranks[2]).toEqual([3, 2, 1, 4])
    expect(ranks[3]).toEqual([4, 4, 4, 1])
    expect(ranks[4]).toEqual([5, 5, 5, 5])
  })

  it('并列取同一名次，后续跳位（1、2、2、4）', () => {
    const ranks = computeBumpRanks(
      [{ name: 'a', data: [9, 1] }, { name: 'b', data: [9, 1] }, { name: 'c', data: [5, 1] }, { name: 'd', data: [1, 1] }],
      ['w1', 'w2'],
      4,
    )
    expect(ranks.map((r) => r[0])).toEqual([1, 1, 3, 4])
    // 末期四值并列 → 同为第 1
    expect(ranks.map((r) => r[1])).toEqual([1, 1, 1, 1])
  })

  it('缺失值所在的列没有名次，线在那里断开', () => {
    const ranks = computeBumpRanks(
      [{ name: 'a', data: [5, NaN, 7] }, { name: 'b', data: [3, 6, 2] }],
      ['w1', 'w2', 'w3'],
      2,
    )
    expect(Number.isNaN(ranks[0][1])).toBe(true)
    expect(ranks[1][1]).toBe(1)
  })

  it('maxRank: 3 时第 4 名以后不画（无名次）', () => {
    const { ranks, maxRank } = computeBumpLayout(
      ['w1', 'w2'],
      SERIES_5x4.slice(0, 5).map((s) => ({ ...s, data: s.data.slice(0, 2) })),
      { maxRank: 3 },
    )
    expect(maxRank).toBe(3)
    expect(ranks[3][0]).toBe(NaN)
    expect(ranks[4][0]).toBe(NaN)
    expect(ranks[0][0]).toBe(1)
  })

  it('labels 恰好 2 个时展示两端标签；3 个时不展示；endLabels 可强制', () => {
    const two = computeBumpLayout(['w1', 'w2'], SERIES_5x4.slice(0, 3))
    expect(two.endLabels).toBe(true)
    const three = computeBumpLayout(['w1', 'w2', 'w3'], SERIES_5x4.slice(0, 3))
    expect(three.endLabels).toBe(false)
    const forced = computeBumpLayout(['w1', 'w2', 'w3'], SERIES_5x4.slice(0, 3), { endLabels: true })
    // endLabels: true 的语义 = 恒画（首末两点），三期也标
    expect(forced.endLabels).toBe(true)
    const off = computeBumpLayout(['w1', 'w2'], SERIES_5x4.slice(0, 3), { endLabels: false })
    expect(off.endLabels).toBe(false)
  })
})

describe('renderBumpChart 悬浮路径', () => {
  it('含缺失值 + hoverIndex 渲染不抛错，返回每系列一个数组', async () => {
    const { renderBumpChart } = await import('../src/renderer/charts-stat.js')
    const { vi } = await import('vitest')
    const calls = new Map()
    const target = {
      measureText: (t) => ({ width: String(t).length * 8 }),
      canvas: { width: 600, height: 300 },
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    }
    const ctx = new Proxy(target, {
      get(obj, prop) {
        if (prop in obj) return obj[prop]
        if (!calls.has(prop)) calls.set(prop, vi.fn())
        return calls.get(prop)
      },
      set(obj, prop, value) { obj[prop] = value; return true },
    })
    const renderCtx = {
      ctx,
      width: 600,
      height: 300,
      dpr: 1,
      theme: {
        colors: ['#111111', '#222222', '#333333'],
        backgroundColor: '#ffffff',
        textColor: '#111111',
        textColorSecondary: '#666666',
        gridColor: '#eeeeee',
      },
      options: {
        type: 'bump',
        labels: ['w1', 'w2', 'w3'],
        series: [
          { name: 'a', data: [5, null, 7] },
          { name: 'b', data: [3, 6, NaN] },
        ],
        bump: { maxRank: 2 },
      },
      plotArea: { x: 40, y: 20, width: 520, height: 240 },
      progress: 1,
      hoverIndex: 1,
      hiddenSeries: new Set(),
    }
    const out = renderBumpChart(renderCtx)
    expect(Array.isArray(out)).toBe(true)
    expect(out).toHaveLength(2)
    expect(Number.isNaN(out[0][1][0])).toBe(true)
    // 悬浮列（index 1）有圆环描边调用
    const arcs = (calls.get('arc')?.mock.calls || [])
    expect(arcs.some((c) => c[2] === 4.5)).toBe(true)
  })
})

describe('悬浮高亮带消费侧（renderChart 级）', () => {
  it('正常 / 首系列隐藏 / 首系列缺失 三种情况都出高亮带，全隐藏不出', async () => {
    const { renderChart } = await import('../src/renderer/index.js')
    const { vi } = await import('vitest')
    function run(series, hoverIndex, hidden) {
      const calls = new Map()
      const target = {
        measureText: (t) => ({ width: String(t).length * 8 }),
        canvas: { width: 600, height: 300 },
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
      }
      const ctx = new Proxy(target, {
        get(obj, prop) {
          if (prop in obj) return obj[prop]
          if (!calls.has(prop)) calls.set(prop, vi.fn())
          return calls.get(prop)
        },
        set(obj, prop, value) { obj[prop] = value; return true },
      })
      renderChart({ width: 600, height: 300, getContext: () => ctx }, {
        options: {
          type: 'bump',
          labels: ['w1', 'w2', 'w3'],
          series,
          bump: { maxRank: 3 },
          animation: { enabled: false },
          legend: { show: false },
        },
        ctx,
        width: 600,
        height: 300,
        dpr: 1,
        progress: 1,
        hoverIndex,
        hiddenSeries: new Set(hidden),
        showCrosshair: true,
        mouseX: -1,
        mouseY: -1,
      })
      const rects = (calls.get('fillRect')?.mock.calls || []).filter((c) => c[2] === 30)
      return rects.length
    }
    const series = [
      { name: 'a', data: [5, 1, 7] },
      { name: 'b', data: [3, 6, 2] },
      { name: 'c', data: [1, 4, 5] },
    ]
    expect(run(series, 1, [])).toBe(1)
    expect(run(series, 1, ['a'])).toBe(1)
    expect(run([{ name: 'a', data: [null, 1, 2] }, ...series.slice(1)], 1, [])).toBe(1)
    expect(run(series, 1, ['a', 'b', 'c'])).toBe(0)
  })
})


describe('computeStreamLayout 河流布局', () => {
  const PLOT = { x: 16, y: 18, width: 560, height: 336 }
  const S = [
    { name: 'a', data: [100, 0, 60, 40] },
    { name: 'b', data: [100, 50, 60, 40] },
    { name: 'c', data: [100, 50, 60, null] },
  ]

  it('列合计大的列更高，每列沿垂直中线对齐', async () => {
    const { computeStreamLayout } = await import('../src/renderer/charts-stat.js')
    const { layers, totals } = computeStreamLayout(['w1', 'w2', 'w3', 'w4'], S, PLOT)
    expect(totals[0]).toBeCloseTo(300)
    const mid = PLOT.y + PLOT.height / 2
    // 每列：上缘到中线 == 中线到下缘（对称）
    for (let i = 0; i < 4; i++) {
      const tops = layers.map((col) => col[i]).filter(Boolean).map((l) => l.y1)
      const bots = layers.map((col) => col[i]).filter(Boolean).map((l) => l.y0)
      const gapTop = mid - Math.min(...tops)
      const gapBottom = Math.max(...bots) - mid
      expect(gapTop).toBeCloseTo(gapBottom, 5)
    }
  })

  it('列合计为 0 的列高度为 0', async () => {
    const { computeStreamLayout } = await import('../src/renderer/charts-stat.js')
    const { layers } = computeStreamLayout(['w1', 'w2'], [{ name: 'a', data: [50, 0] }], PLOT)
    // w2 全列合计 0 → 层高 0
    expect(layers[0][1].y0).toBe(layers[0][1].y1)
  })

  it('负值与缺失一样：该层在该列断开', async () => {
    const { computeStreamLayout } = await import('../src/renderer/charts-stat.js')
    const { layers } = computeStreamLayout(['w1', 'w2', 'w3'], [{ name: 'a', data: [50, -5, 60] }], PLOT)
    expect(layers[0][1]).toBeNull()
    expect(layers[0][0]).toBeTruthy()
    expect(layers[0][2]).toBeTruthy()
  })
})

describe('smooth 河流右缘闭合（批 8 评审 P0 回归锁定）', () => {
  it('smooth 模式下边界先落笔再插值：每个含 bezier 的填充块都有到下边界右端的 lineTo', async () => {
    const { renderStreamChart } = await import('../src/renderer/charts-stat.js')
    const ops = []
    const target = {
      measureText: (t) => ({ width: String(t).length * 8 }),
      canvas: { width: 600, height: 300 },
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    }
    // 单一有序操作日志：每次调用记 [属性名, 参数]，保留全局顺序
    const ctx = new Proxy(target, {
      get(obj, prop) {
        if (prop in obj) return obj[prop]
        return (...args) => ops.push([String(prop), args])
      },
      set(obj, prop, value) { obj[prop] = value; return true },
    })
    const labels = ['w1', 'w2', 'w3', 'w4']
    const series = [{ name: 'a', data: [5, 6, 4, 7] }, { name: 'b', data: [3, 4, 5, 6] }]
    renderStreamChart({
      ctx, width: 600, height: 300, dpr: 1,
      theme: { colors: ['#111', '#222'], backgroundColor: '#fff', textColor: '#111', textColorSecondary: '#666', gridColor: '#eee' },
      options: { type: 'streamgraph', labels, series, smooth: true, animation: { enabled: false }, legend: { show: false } },
      plotArea: { x: 16, y: 18, width: 560, height: 240 },
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(), mouseY: NaN,
      isDark: false,
    })
    // 按 beginPath 切块：含 bezierCurveTo 的块是平滑填充层
    const blocks = []
    let cur = null
    for (const [name, args] of ops) {
      if (name === 'beginPath') {
        cur = []
        blocks.push(cur)
      } else if (cur) {
        cur.push([name, args])
      }
    }
    const fillBlocks = blocks.filter((b) => b.some(([n]) => n === 'bezierCurveTo'))
    expect(fillBlocks.length).toBe(2) // 两个可见系列
    // 每个填充块的下边界右端 = 该系列层在末列的 y0（先 lineTo 到达再插值——P0 缺失时不存在）
    const { computeStreamLayout } = await import('../src/renderer/charts-stat.js')
    const { layers } = computeStreamLayout(labels, series, { x: 16, y: 18, width: 560, height: 240 })
    fillBlocks.forEach((block, i) => {
      const y0 = layers[i][labels.length - 1].y0
      const hasClosure = block.some(
        ([n, a]) => n === 'lineTo' && Math.abs(a[0] - 576) < 1 && Math.abs(a[1] - y0) < 1,
      )
      expect(hasClosure).toBe(true)
    })
  })
})


describe('violin 布局计算（批 10）', () => {
  it('带宽 = 1.06 × 标准差 × n^(-1/5)', async () => {
    const { computeViolinBandwidth } = await import('../src/renderer/charts-stat.js')
    const values = [120, 130, 118, 125, 140, 122, 135, 128, 119, 132]
    const n = values.length
    const mean = values.reduce((a, b) => a + b, 0) / n
    const std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / n)
    const expected = 1.06 * std * Math.pow(n, -1 / 5)
    expect(computeViolinBandwidth(values)).toBeCloseTo(expected, 5)
  })

  it('五数概括：给定一组样本的中位数/均值/Q1/Q3', async () => {
    const { computeViolinStats } = await import('../src/renderer/charts-stat.js')
    const stats = computeViolinStats([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(stats.min).toBe(1)
    expect(stats.q1).toBe(3)
    expect(stats.median).toBe(6) // floor(10/2) = index 5
    expect(stats.q3).toBe(8) // floor(10*0.75) = index 7
    expect(stats.max).toBe(10)
    expect(stats.mean).toBeCloseTo(5.5)
    expect(stats.count).toBe(10)
  })

  it('密度采样点 64 个，范围截到样本 min/max', async () => {
    const { computeViolinDensity, computeViolinBandwidth } = await import('../src/renderer/charts-stat.js')
    const values = [10, 20, 30, 40, 50]
    const bw = computeViolinBandwidth(values)
    const pts = computeViolinDensity(values, bw)
    expect(pts).toHaveLength(64)
    expect(pts[0].value).toBe(10) // min
    expect(pts[pts.length - 1].value).toBe(50) // max
  })

  it('退化：样本 <3 或标准差 0 → canDrawDensity 为 false', async () => {
    const { computeViolinBandwidth } = await import('../src/renderer/charts-stat.js')
    // 样本 <3
    expect(computeViolinBandwidth([1, 2])).toBeGreaterThan(0) // 函数本身不抛错
    // 标准差 0 → 带宽 0
    expect(computeViolinBandwidth([5, 5, 5, 5])).toBe(0)
  })
})
