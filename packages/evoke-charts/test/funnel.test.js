import { describe, it, expect } from 'vitest'
import { computeFunnelGeometry, funnelStepColor, renderFunnelChart } from '../src/renderer/charts-advanced.js'
import { mixColor } from '../src/renderer/core.js'

const THEME = {
  colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  backgroundColor: '#ffffff',
  textColor: '#111827',
  textColorSecondary: '#6b7280',
}
const DARK_THEME = { ...THEME, backgroundColor: '#111827', textColor: '#f3f4f6' }
const PLOT = { x: 0, y: 0, width: 800, height: 300 }

// 校招漏斗：极差 23 倍，尾层退化成针尖的老案例
const CAMPUS = () => [
  { label: '收到简历', value: 4860 },
  { label: '笔试通过', value: 1620 },
  { label: '初面通过', value: 760 },
  { label: '终面通过', value: 285 },
  { label: '接受 Offer', value: 212 },
]

function geometry(data = CAMPUS(), options = {}, theme = THEME) {
  return computeFunnelGeometry(PLOT, { funnelData: data, ...options }, theme)
}

// 画布录制代理：收集绘制调用与赋值（jsdom 无 2d context）
function recorder() {
  const calls = []
  const target = { measureText: () => ({ width: 10 }) }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (typeof prop !== 'string') return undefined
      return (...args) => calls.push({ name: prop, args })
    },
    set(obj, prop, value) {
      calls.push({ name: `set:${String(prop)}`, args: [value] })
      return true
    },
  })
  return { proxy, calls }
}

describe('漏斗几何（宽度即数值 / 末端不收针尖）', () => {
  it('每层上宽 = 本层值 / 最大值 × 80% 绘图区宽', () => {
    const geo = geometry()
    expect(geo.maxWidth).toBeCloseTo(PLOT.width * 0.8, 6)
    geo.steps.forEach((step) => {
      expect(step.topWidth).toBeCloseTo((step.data.value / geo.maxValue) * geo.maxWidth, 6)
    })
  })

  it('下宽等于下一层的值，末层下宽等于自身宽度（底部是平边不是针尖）', () => {
    const geo = geometry()
    geo.steps.slice(0, -1).forEach((step, i) => {
      expect(step.bottomWidth).toBeCloseTo(geo.steps[i + 1].topWidth, 6)
    })
    const last = geo.steps[geo.steps.length - 1]
    expect(last.bottomWidth).toBeCloseTo(last.topWidth, 6)
    // 旧口径会把末层再收 50% 成尖：明确挡住回归
    expect(last.bottomWidth).toBeGreaterThan(last.topWidth * 0.9)
  })

  it('层高均分可用高度（上下各留 8px），宽度单调随数值', () => {
    const geo = geometry()
    expect(geo.stepHeight).toBeCloseTo((PLOT.height - 16) / 5, 6)
    expect(geo.steps[0].y).toBeCloseTo(PLOT.y + 8, 6)
    for (let i = 1; i < geo.steps.length; i++) {
      expect(geo.steps[i].topWidth).toBeLessThan(geo.steps[i - 1].topWidth)
    }
  })

  it('funnelMinRatio 压缩尾段：宽度映射为 min + (1−min) × 值/最大值，单调性不变', () => {
    const geo = geometry(CAMPUS(), { funnelMinRatio: 0.2 })
    const last = geo.steps[geo.steps.length - 1]
    const expected = geo.maxWidth * (0.2 + 0.8 * (212 / 4860))
    expect(last.topWidth).toBeCloseTo(expected, 6)
    for (let i = 1; i < geo.steps.length; i++) {
      expect(geo.steps[i].topWidth).toBeLessThan(geo.steps[i - 1].topWidth)
    }
    // 越界值夹在 0–0.5
    expect(geometry(CAMPUS(), { funnelMinRatio: 9 }).steps[4].topWidth).toBeCloseTo(geo.maxWidth * (0.5 + 0.5 * (212 / 4860)), 6)
    expect(geometry(CAMPUS(), { funnelMinRatio: -3 }).steps[4].topWidth).toBeCloseTo(geometry().steps[4].topWidth, 6)
  })

  it('pyramid 反转绘制顺序，但配色仍按数据层序（最大值始终是基准色）', () => {
    const geo = geometry(CAMPUS(), { pyramid: true })
    expect(geo.steps[0].data.label).toBe('接受 Offer')
    expect(geo.steps[0].topWidth).toBeLessThan(geo.steps[4].topWidth)
    expect(geo.steps[4].color).toBe(THEME.colors[0])
    expect(geo.steps[0].color).not.toBe(THEME.colors[0])
  })
})

describe('漏斗同色系深浅（不用彩虹）', () => {
  it('首层取主题首色，逐层向白混合 15%（上限 60%）', () => {
    const geo = geometry()
    expect(geo.steps[0].color).toBe(THEME.colors[0])
    expect(geo.steps[1].color).toBe(mixColor(THEME.colors[0], 0.15, '#ffffff'))
    expect(geo.steps[4].color).toBe(mixColor(THEME.colors[0], 0.6, '#ffffff'))
  })

  it('段色不再逐层取多色相', () => {
    const colors = geometry().steps.map((s) => s.color)
    expect(new Set(colors).size).toBe(colors.length)
    colors.slice(1).forEach((c) => expect(THEME.colors).not.toContain(c))
  })

  it('暗色主题向黑混合 12%/层（上限 45%）', () => {
    const geo = geometry(CAMPUS(), {}, DARK_THEME)
    expect(geo.steps[0].color).toBe(DARK_THEME.colors[0])
    expect(geo.steps[1].color).toBe(mixColor(DARK_THEME.colors[0], 0.12, '#000000'))
    expect(geo.steps[4].color).toBe(mixColor(DARK_THEME.colors[0], 0.45, '#000000'))
  })

  it('显式 color 是该层定色，不参与逐层混合', () => {
    const data = CAMPUS()
    data[2].color = '#B91C1C'
    expect(funnelStepColor(data[2], 2, THEME)).toBe('#B91C1C')
    expect(geometry(data).steps[2].color).toBe('#B91C1C')
  })
})

describe('漏斗渲染与几何同口径', () => {
  function render(options = {}, theme = THEME) {
    const { proxy, calls } = recorder()
    renderFunnelChart({
      ctx: proxy,
      theme,
      plotArea: PLOT,
      options: { funnelData: CAMPUS(), ...options },
      progress: 1,
      hoverIndex: -1,
      hiddenSeries: new Set(),
      valueFormatter: (v) => String(v),
    })
    return calls
  }

  it('梯形四个顶点与几何口径一致（首层左右对称于中心）', () => {
    const geo = geometry()
    const calls = render()
    const moves = calls.filter((c) => c.name === 'moveTo' || c.name === 'lineTo')
    const first = geo.steps[0]
    expect(moves[0].args).toEqual([geo.centerX - first.topWidth / 2, first.y])
    expect(moves[1].args).toEqual([geo.centerX + first.topWidth / 2, first.y])
    expect(moves[2].args).toEqual([geo.centerX + first.bottomWidth / 2, first.y + geo.stepHeight])
    expect(moves[3].args).toEqual([geo.centerX - first.bottomWidth / 2, first.y + geo.stepHeight])
  })

  /** 层片填充色 = 每次 fill() 之前最后一次 fillStyle 赋值（文字色走 fillText，不会混进来） */
  function bandFills(calls) {
    const out = []
    let last = null
    calls.forEach((c) => {
      if (c.name === 'set:fillStyle') last = c.args[0]
      else if (c.name === 'fill') out.push(last)
    })
    return out
  }

  it('每层填充色就是几何给出的段色，悬浮时同色加深 8%（不位移）', () => {
    const geo = geometry()
    expect(bandFills(render())).toEqual(geo.steps.map((s) => s.color))

    const { proxy, calls: hoverCalls } = recorder()
    renderFunnelChart({
      ctx: proxy,
      theme: THEME,
      plotArea: PLOT,
      options: { funnelData: CAMPUS() },
      progress: 1,
      hoverIndex: 1,
      hiddenSeries: new Set(),
      valueFormatter: (v) => String(v),
    })
    const hoverFills = bandFills(hoverCalls)
    expect(hoverFills[1]).toBe(mixColor(geo.steps[1].color, 0.08, '#000000'))
    expect(hoverFills[0]).toBe(geo.steps[0].color)
    // 悬浮只换色不动形：顶点坐标与常态渲染逐点相同
    const pick = (list) => list.filter((c) => c.name === 'moveTo' || c.name === 'lineTo').map((c) => c.args)
    expect(pick(hoverCalls)).toEqual(pick(render()))
  })

  it('占比按最大值折算，整数不补小数位', () => {
    const calls = render()
    const texts = calls.filter((c) => c.name === 'fillText').map((c) => String(c.args[0]))
    expect(texts).toContain('4860 (100%)')
    expect(texts).toContain('1620 (33.3%)')
    expect(texts).toContain('212 (4.4%)')
  })

  it('段内叠加文字与旭日 / 树图同套：统一白字 + 深色描边，不按底色黑白混搭', () => {
    // 矮容器挤掉外侧标签，只剩段内两行
    const { proxy, calls } = recorder()
    renderFunnelChart({
      ctx: proxy,
      theme: THEME,
      plotArea: { ...PLOT, height: 420 },
      options: { funnelData: CAMPUS() },
      progress: 1,
      hoverIndex: -1,
      hiddenSeries: new Set(),
      valueFormatter: (v) => String(v),
    })
    const drawings = []
    let state = {}
    calls.forEach((c) => {
      if (c.name.startsWith('set:')) state[c.name.slice(4)] = c.args[0]
      else if (c.name === 'fillText' || c.name === 'strokeText') {
        drawings.push({ name: c.name, text: String(c.args[0]), ...state })
      }
    })
    // 只取段内叠加文字（居中），外侧引线标签仍走主题主色 / 次要色
    const insideFills = drawings.filter((d) => d.name === 'fillText' && d.textAlign === 'center')
    const strokes = drawings.filter((d) => d.name === 'strokeText')
    expect(insideFills.length).toBeGreaterThan(0)
    // 首层深蓝与末层浅蓝（提亮后）都用同一套白字描边，不再转深字
    insideFills.forEach((d) => expect(d.fillStyle).toBe('#ffffff'))
    expect(strokes.map((d) => d.text)).toEqual(insideFills.map((d) => d.text))
    strokes.forEach((d) => {
      expect(d.strokeStyle).toBe('rgba(0, 0, 0, 0.45)')
      expect(d.lineWidth).toBe(2)
      expect(d.lineJoin).toBe('round')
    })
  })

  it('隐藏层后剩余层重新等比（宽度口径跟着可见数据走）', () => {
    const { proxy, calls } = recorder()
    renderFunnelChart({
      ctx: proxy,
      theme: THEME,
      plotArea: PLOT,
      options: { funnelData: CAMPUS() },
      progress: 1,
      hoverIndex: -1,
      hiddenSeries: new Set(['收到简历']),
      valueFormatter: (v) => String(v),
    })
    const moves = calls.filter((c) => c.name === 'moveTo' || c.name === 'lineTo')
    // 最大值（1620）铺满 80% 绘图区，其后按剩余可见数据等比
    expect(moves[1].args[0] - moves[0].args[0]).toBeCloseTo(PLOT.width * 0.8, 6)
    expect(moves[5].args[0] - moves[4].args[0]).toBeCloseTo((760 / 1620) * PLOT.width * 0.8, 6)
  })
})

/** 按真实字宽模拟的录制器：measureText 可随当前 font 变化，并记录每次 fillText 时的状态 */
function measuredRecorder(widthOf = () => 10) {
  const calls = []
  let font = '11px sans-serif'
  const target = { measureText: (text) => ({ width: widthOf(String(text), font) }) }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (typeof prop !== 'string') return undefined
      return (...args) => calls.push({ name: prop, args })
    },
    set(obj, prop, value) {
      if (prop === 'font') font = String(value)
      calls.push({ name: `set:${String(prop)}`, args: [value] })
      return true
    },
  })
  return { proxy, calls }
}

function fillTextStates(calls) {
  const out = []
  let state = {}
  for (const c of calls) {
    if (c.name.startsWith('set:')) state[c.name.slice(4)] = c.args[0]
    else if (c.name === 'fillText') out.push({ text: String(c.args[0]), x: c.args[1], y: c.args[2], ...state })
  }
  return out
}

describe('漏斗内侧标签贴合梯形斜边（按行实测宽度与层高自适应）', () => {
  // 映射 docs 案例画布 702×280：绘图区 662×204，层高 37.6
  const NARROW_PLOT = { x: 0, y: 0, width: 662, height: 204 }
  // 映射更宽画布 806×280：绘图区 766×204，层高 37.6
  const WIDE_PLOT = { x: 0, y: 0, width: 766, height: 204 }
  // 实际字宽（13px/11px Inter 的近似值）
  const widthOf = (text) => {
    if (text === '收到简历') return 52
    if (text === '笔试通过') return 52
    if (text.startsWith('4860')) return 62
    if (text.startsWith('1620')) return 66
    return 60
  }
  function renderAt(plotArea, data = CAMPUS()) {
    const { proxy, calls } = measuredRecorder(widthOf)
    renderFunnelChart({
      ctx: proxy,
      theme: THEME,
      plotArea,
      options: { funnelData: data },
      progress: 1,
      hoverIndex: -1,
      hiddenSeries: new Set(),
      valueFormatter: (v) => String(v),
    })
    return { calls, geo: computeFunnelGeometry(plotArea, { funnelData: data }, THEME), texts: fillTextStates(calls) }
  }

  it('窄绘图区第二层数值行在梯形下沿处放不下：整层转外侧引线，不再压斜边', () => {
    const { calls, geo, texts } = renderAt(NARROW_PLOT)
    const label = texts.find((t) => t.text === '笔试通过')
    const value = texts.find((t) => t.text === '1620 (33.3%)')
    expect(label).toBeTruthy()
    expect(label.textAlign).toBe('right')
    expect(label.fillStyle).toBe(THEME.textColor)
    expect(value.fillStyle).toBe(THEME.textColorSecondary)
    // 该层段色用于外侧虚线（层内标签不会用段色描边）
    expect(calls.some((c) => c.name === 'set:strokeStyle' && c.args[0] === geo.steps[1].color)).toBe(true)
    // 首层仍留在段内（空间充足），白字居中
    const first = texts.find((t) => t.text === '收到简历')
    expect(first.textAlign).toBe('center')
    expect(first.fillStyle).toBe('#ffffff')
  })

  it('宽绘图区同一层两行均留足安全边距：保留段内叠加文本', () => {
    const { calls, geo, texts } = renderAt(WIDE_PLOT)
    const label = texts.find((t) => t.text === '笔试通过')
    expect(label.textAlign).toBe('center')
    // 叠加文字统一白字（配深色描边），与旭日 / 树图浅色主题口径一致
    expect(label.fillStyle).toBe('#ffffff')
    expect(label.font).toMatch(/^bold 1[12]\.?\d*px/)
    // 第一层的段色不应出现在外侧虚线上（它留在段内）
    expect(calls.some((c) => c.name === 'set:strokeStyle' && c.args[0] === geo.steps[0].color)).toBe(false)
  })

  it('层高偏紧时按比例收紧字号与行距，保留上下呼吸边（不顶分隔线）', () => {
    const { texts } = renderAt(WIDE_PLOT)
    const label = texts.find((t) => t.text === '收到简历')
    const value = texts.find((t) => t.text === '4860 (100%)')
    const scale = (37.6 - 5 * 2) / 30
    expect(label.font).toBe(`bold ${13 * scale}px Inter, sans-serif`)
    expect(value.font).toBe(`${11 * scale}px Inter, sans-serif`)
    // 行中线间距同步收紧（±9 × scale）
    expect(value.y - label.y).toBeCloseTo(18 * scale, 6)
  })

  it('外侧引线从该层中线处的斜边起笔，而非上沿角点（不脱开色块）', () => {
    const data = [
      { label: '第一层名称很长需要外侧引线展示完整名称', value: 500 },
      { label: '第二层名称同样很长需要外侧引线展示', value: 300 },
    ]
    const plot = { x: 0, y: 0, width: 300, height: 220 }
    const longLabel = data[0].label
    const { proxy, calls } = measuredRecorder((text) => (text === longLabel ? 200 : 60))
    renderFunnelChart({
      ctx: proxy,
      theme: THEME,
      plotArea: plot,
      options: { funnelData: data },
      progress: 1,
      hoverIndex: -1,
      hiddenSeries: new Set(),
      valueFormatter: (v) => String(v),
    })
    const geo = computeFunnelGeometry(plot, { funnelData: data }, THEME)
    const step = geo.steps[0]
    const labelY = step.y + geo.stepHeight / 2
    const expectedX = geo.centerX + (step.topWidth + step.bottomWidth) / 4
    const moves = calls.filter((c) => c.name === 'moveTo').map((c) => c.args)
    expect(moves.some(([x, y]) => Math.abs(x - expectedX) < 1e-6 && Math.abs(y - labelY) < 1e-6)).toBe(true)
  })
})

describe('漏斗外侧引线跟随层色', () => {
  it('外侧引线虚线使用该层段色（与图例色块一致），不再统一灰线', () => {
    const data = [
      { label: '第一层名称很长需要外侧引线展示完整名称', value: 500 },
      { label: '第二层名称同样很长需要外侧引线展示', value: 300 },
    ]
    const narrow = { x: 0, y: 0, width: 36, height: 220 }
    const { proxy, calls } = recorder()
    renderFunnelChart({
      ctx: proxy,
      theme: THEME,
      plotArea: narrow,
      options: { funnelData: data },
      progress: 1,
      hoverIndex: -1,
      hiddenSeries: new Set(),
      valueFormatter: (v) => String(v),
    })
    const geo = computeFunnelGeometry(narrow, { funnelData: data }, THEME)
    expect(calls.some((c) => c.name === 'set:strokeStyle' && c.args[0] === geo.steps[0].color)).toBe(true)
    expect(calls.some((c) => c.name === 'setLineDash' && Array.isArray(c.args[0]) && c.args[0].length === 2)).toBe(true)
  })
})
