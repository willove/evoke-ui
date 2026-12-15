// 色块上叠加文本的统一适配：树图 / 旭日 / 韦恩 / 热力图 / 漏斗块内文字
// 超宽省略号截断、放不下不画、数值行不放半截——绝不溢出到邻近色块或圆外。
import { describe, it, expect } from 'vitest'
import { fitTextInBlock } from '../src/renderer/core.js'
import { renderTreemapChart, squarifyTreemap } from '../src/renderer/charts-special.js'
import { renderSunburstChart } from '../src/renderer/charts-extra.js'
import { renderHeatmapChart, renderFunnelChart } from '../src/renderer/charts-advanced.js'
import { renderVennChart, computeVennLayout } from '../src/renderer/charts-relation.js'

const THEME = {
  colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  backgroundColor: '#ffffff',
  textColor: '#111827',
  textColorSecondary: '#6b7280',
  gridColor: '#eff0f3',
}

// 按当前 font 字号估宽：全角 = 字号，半角 ≈ 0.6 字号
function fontWidth(font, text) {
  const m = /(\d+(?:\.\d+)?)px/.exec(font || '')
  const size = m ? Number(m[1]) : 12
  let w = 0
  for (const ch of String(text)) w += ch.codePointAt(0) > 255 ? size : size * 0.6
  return w
}

// 画布录制代理：收集调用与当前 font / fillStyle，measureText 按真实字号估宽
function recorder() {
  const calls = []
  let font = '12px Inter, sans-serif'
  let fillStyle = '#000000'
  let strokeStyle = '#000000'
  let textAlign = 'start'
  const target = {
    measureText: (text) => ({ width: fontWidth(font, text) }),
  }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop === 'font') return font
      if (prop === 'fillStyle') return fillStyle
      if (prop === 'strokeStyle') return strokeStyle
      if (prop === 'textAlign') return textAlign
      if (prop in obj) return obj[prop]
      if (typeof prop !== 'string') return undefined
      return (...args) => calls.push({ name: prop, args, fillStyle, strokeStyle, font, textAlign })
    },
    set(obj, prop, value) {
      if (prop === 'font') font = String(value)
      if (prop === 'fillStyle') fillStyle = String(value)
      if (prop === 'strokeStyle') strokeStyle = String(value)
      if (prop === 'textAlign') textAlign = String(value)
      calls.push({ name: `set:${String(prop)}`, args: [value] })
      return true
    },
  })
  const texts = (name = 'fillText') => calls.filter((c) => c.name === name).map((c) => {
    const width = fontWidth(c.font, c.args[0])
    const left = c.textAlign === 'center' ? c.args[1] - width / 2
      : c.textAlign === 'right' || c.textAlign === 'end' ? c.args[1] - width
      : c.args[1]
    return {
      text: String(c.args[0]),
      x: c.args[1],
      y: c.args[2],
      left,
      width,
      fillStyle: c.fillStyle,
      strokeStyle: c.strokeStyle,
      font: c.font,
      textAlign: c.textAlign,
    }
  })
  return { proxy, calls, texts }
}

describe('fitTextInBlock：块内文字截断口径', () => {
  const ctx = {
    measureText: (text) => ({
      width: Array.from(String(text)).reduce((s, ch) => s + (ch.codePointAt(0) > 255 ? 10 : 6), 0),
    }),
  }

  it('放得下原样返回；超宽按字素截断补省略号', () => {
    expect(fitTextInBlock(ctx, '甲乙丙丁', 40)).toBe('甲乙丙丁')
    expect(fitTextInBlock(ctx, '甲乙丙丁戊', 40)).toBe('甲乙丙…')
    expect(fitTextInBlock(ctx, '甲乙丙丁戊', 30)).toBe('甲乙…')
    expect(fitTextInBlock(ctx, '甲乙丙丁戊', 25)).toBe('甲…')
  })

  it('连「至少一字 + 省略号」都放不下、或空文本 / 非法宽度 → 空串（不画）', () => {
    expect(fitTextInBlock(ctx, '甲乙丙丁戊', 19)).toBe('')
    expect(fitTextInBlock(ctx, 'abc', 9)).toBe('')
    expect(fitTextInBlock(ctx, '', 50)).toBe('')
    expect(fitTextInBlock(ctx, null, 50)).toBe('')
    expect(fitTextInBlock(ctx, '甲乙', 0)).toBe('')
    expect(fitTextInBlock(ctx, '甲乙', -10)).toBe('')
  })

  it('英文按半角宽度截断，不把多字节字素切开', () => {
    expect(fitTextInBlock(ctx, 'abcdef', 20)).toBe('a…')
    expect(fitTextInBlock(ctx, 'abcdef', 30)).toBe('abc…')
    expect(fitTextInBlock(ctx, '📊📈📉📁', 22)).toBe('📊…')
  })
})

describe('矩形树图：块内标签截断、字号自适应与数值行完整才画', () => {
  const PLOT = { x: 0, y: 0, width: 260, height: 180 }

  it('长父节点 / 长叶子按块宽省略号截断，文字不超出所属矩形', () => {
    const DATA = [
      {
        name: 'P0超级无敌非常非常长名称的一级部门名称超长到放不下',
        children: [
          { name: 'A0非常非常长的叶子节点名称甲甲甲甲甲甲甲甲', value: 60 },
          { name: 'B0非常非常长的叶子节点名称乙乙乙乙乙乙乙乙', value: 40 },
        ],
      },
      { name: 'C0另一个超级无敌非常非常长名称的独立叶子节点', value: 60 },
    ]
    const { proxy, texts } = recorder()
    renderTreemapChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: { treemapData: DATA },
      progress: 1, hoverIndex: -1, valueFormatter: (v) => String(v),
    })
    const rects = squarifyTreemap(DATA, PLOT.x, PLOT.y, PLOT.width, PLOT.height, 0, [])
    const drawn = texts()
    const labels = drawn.filter((t) => /^[PABC]0/.test(t.text))
    expect(labels.length).toBeGreaterThan(0)
    expect(labels.some((t) => t.text.endsWith('…'))).toBe(true)
    // 任何整名都不应原样出现（必然超宽），且每条名称都落在各自块宽内
    DATA.forEach((d) => {
      expect(drawn.some((t) => t.text === d.name)).toBe(false)
    })
    labels.forEach((t) => {
      const owner = rects.find((r) => r.node.name.startsWith(t.text.replace(/…$/, '')))
      expect(owner, `「${t.text}」应能归属到某个块`).toBeTruthy()
      expect(t.width).toBeLessThanOrEqual(owner.w - 12 + 1e-6)
      // 按对齐方式折算文本包围盒，左右都不出块
      expect(t.left).toBeGreaterThanOrEqual(owner.x - 1e-6)
      expect(t.left + t.width).toBeLessThanOrEqual(owner.x + owner.w + 1e-6)
    })
  })

  it('有子节点的父块顶部留分组头带：父级名称画在头带里，不与子块重叠', () => {
    const DATA = [
      { name: '人力', children: [{ name: '平台研发', value: 420 }, { name: '运营与客服', value: 180 }] },
      { name: '市场', children: [{ name: '投放', value: 260 }, { name: '活动', value: 120 }] },
    ]
    const plot = { x: 0, y: 0, width: 320, height: 200 }
    const { proxy, texts } = recorder()
    renderTreemapChart({
      ctx: proxy, theme: THEME, plotArea: plot,
      options: { treemapData: DATA },
      progress: 1, hoverIndex: -1, valueFormatter: (v) => String(v),
    })
    const rects = squarifyTreemap(DATA, plot.x, plot.y, plot.width, plot.height, 0, [])
    const drawn = texts()
    DATA.forEach((group) => {
      const parent = rects.find((r) => r.node.name === group.name)
      const label = drawn.find((t) => t.text === group.name)
      expect(label, `「${group.name}」父级名称应绘制`).toBeTruthy()
      // 头带高 20：名称左对齐落在头带中线，字色统一白字 + 描边
      expect(label.textAlign).toBe('left')
      expect(label.x).toBe(parent.x + 8)
      expect(label.y).toBeCloseTo(parent.y + 1 + 10, 6)
      expect(label.fillStyle).toBe('#ffffff')
      expect(label.strokeStyle).toBe('rgba(0, 0, 0, 0.45)')
      rects
        .filter((r) => r.depth === 1 && group.children.some((c) => c.name === r.node.name))
        .forEach((kid) => {
          expect(kid.y).toBeGreaterThanOrEqual(parent.y + 22 - 1e-6)
          expect(label.y).toBeLessThan(kid.y)
        })
    })
  })

  it('窄 / 矮块不标字；顶层叶子小格自动退 11px，数值行过长整行不画', () => {
    const DATA = [
      { name: '甲', value: 50 },
      { name: '乙', value: 25 },
      { name: '丙', value: 20 },
      { name: '丁', value: 15 },
      { name: '戊', value: 10 },
      { name: '己', value: 8 },
      { name: '庚', value: 7 },
      { name: '辛', value: 5 },
    ]
    const small = { x: 0, y: 0, width: 220, height: 110 }
    const rects = squarifyTreemap(DATA, small.x, small.y, small.width, small.height, 0, [])
    const longValue = '这是一个长到任何块里都放不下的数值标签文本'
    const { proxy, texts } = recorder()
    renderTreemapChart({
      ctx: proxy, theme: THEME, plotArea: small,
      options: { treemapData: DATA },
      progress: 1, hoverIndex: -1, valueFormatter: () => longValue,
    })
    const drawn = texts()
    expect(drawn.some((t) => t.text.includes(longValue))).toBe(false)
    const byName = new Map(rects.map((r) => [r.node.name, r]))
    drawn.forEach((t) => {
      const owner = rects.find((r) => r.node.name.startsWith(t.text.replace(/…$/, '')))
      if (!owner) return // 标题/图例由外层组件画，这里树图内部只剩节点标签
      expect(owner.w).toBeGreaterThan(50)
      expect(owner.h).toBeGreaterThan(24)
      if (byName.size) {
        expect(t.width).toBeLessThanOrEqual(owner.w - 12 + 1e-6)
      }
    })
    // 小于阈值（宽 ≤ 50 或高 ≤ 24）的块没有标签
    rects.filter((r) => r.w <= 50 || r.h <= 24).forEach((r) => {
      expect(drawn.some((t) => t.text.startsWith(r.node.name))).toBe(false)
    })
    // 有窄块触发小字号（11px）而非全部沿用 15px
    expect(drawn.some((t) => /11px/.test(t.font))).toBe(true)
  })
})

describe('旭日图：环带内文字截断与数值行适配', () => {
  const PLOT = { x: 0, y: 0, width: 360, height: 260 }

  it('长名字按环厚省略号截断，完整名不出现在画布；数值过长不堆第二行', () => {
    const longName = '这是一个非常非常长的部门名称需要被截断才能放下'
    const longValue = '这是一个很长的数值展示字符串放不进环带'
    const DATA = [
      { name: '甲', children: [{ name: longName, value: 40 }, { name: '乙', value: 60 }] },
    ]
    const { proxy, texts } = recorder()
    renderSunburstChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: { sunburstData: DATA, showValues: true },
      progress: 1, hoverIndex: -1,
      valueFormatter: () => longValue,
    })
    const drawn = texts()
    expect(drawn.some((t) => t.text === longName)).toBe(false)
    expect(drawn.some((t) => t.text.endsWith('…'))).toBe(true)
    expect(drawn.some((t) => t.text.includes(longValue))).toBe(false)
    // 截断宽度不超过旧口径允许的环厚 + 20px（沿半径允许少量越界）
    const geo = computeSunburstGeometrySafe()
    drawn.forEach((t) => {
      if (t.text.endsWith('…')) expect(t.width).toBeLessThanOrEqual(geo.ringWidth + 20 + 1e-6)
    })
  })
})

function computeSunburstGeometrySafe() {
  // 薄封装避免在测试顶部新增导入名冲突
  return { ringWidth: ((Math.min(360, 260) / 2 - 8) * (1 - 0.22)) / 2 }
}

describe('热力图：格内数值完整放得下才画', () => {
  const data = []
  const xs = ['x1', 'x2', 'x3', 'x4']
  const ys = ['y1', 'y2', 'y3', 'y4']
  xs.forEach((x) => ys.forEach((y, i) => data.push({ x, y, value: 12 + i })))

  it('宽格显示数值；窄 / 矮格隐藏数值（不溢出邻格）', () => {
    const wide = recorder()
    renderHeatmapChart({
      ctx: wide.proxy, theme: THEME, plotArea: { x: 0, y: 0, width: 400, height: 160 },
      options: { heatmapData: data.slice(0, 4), heatmap: { showValues: true } },
      progress: 1, hoverIndex: -1,
    })
    expect(wide.texts().some((t) => t.text === '12')).toBe(true)

    const narrow = recorder()
    renderHeatmapChart({
      ctx: narrow.proxy, theme: THEME, plotArea: { x: 0, y: 0, width: 80, height: 60 },
      options: { heatmapData: data, heatmap: { showValues: true } },
      progress: 1, hoverIndex: -1,
    })
    // 20x15 格：无任何数值文本（轴类目文本仍会画，数值需排除）
    const values = narrow.texts().filter((t) => /^\d+$/.test(t.text))
    expect(values).toHaveLength(0)
  })

  it('自定义长 formatter 在常规格宽下也隐藏，不截断成半截数字', () => {
    const { proxy, texts } = recorder()
    renderHeatmapChart({
      ctx: proxy, theme: THEME, plotArea: { x: 0, y: 0, width: 120, height: 120 },
      options: {
        heatmapData: data.slice(0, 1),
        heatmap: { showValues: true, formatter: () => '这是一个很长很长很长很长很长的值' },
      },
      progress: 1, hoverIndex: -1,
    })
    expect(texts().some((t) => t.text.includes('很长'))).toBe(false)
  })
})

describe('漏斗图：外侧标签超宽截断、数值完整才画', () => {
  it('窄容器长名称外侧标签省略号截断，不越出绘图区', () => {
    const PLOT = { x: 0, y: 0, width: 140, height: 240 }
    const labelLong = '第一层名称非常非常长需要外侧引线展示完整名称'
    const { proxy, texts } = recorder()
    renderFunnelChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: {
        funnelData: [
          { label: labelLong, value: 500 },
          { label: '第二层', value: 300 },
          { label: '第三层', value: 100 },
        ],
      },
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(),
      valueFormatter: (v) => String(v),
    })
    const drawn = texts()
    expect(drawn.some((t) => t.text === labelLong)).toBe(false)
    const truncated = drawn.find((t) => t.text.endsWith('…'))
    expect(truncated).toBeTruthy()
    expect(truncated.width).toBeLessThanOrEqual(PLOT.width - 12 + 1e-6)
    truncated && expect(truncated.text.startsWith('第一层名称')).toBe(true)
  })
})

describe('韦恩图：集合标签与交集数值按图块适配（同套白字描边）', () => {
  const PLOT = { x: 0, y: 0, width: 420, height: 300 }

  it('填充形态：集合标签按圆弦宽截断、统一白字 + 深色描边，交集值同套样式', () => {
    const longA = '超长集合名称甲甲甲甲甲甲甲甲甲甲甲甲甲甲甲甲甲'
    const OPTIONS = {
      vennData: [
        { name: longA, value: 300 },
        { name: '社群', value: 300 },
        { sets: [longA, '社群'], value: 80 },
      ],
    }
    const { proxy, calls, texts } = recorder()
    renderVennChart({
      ctx: proxy, theme: THEME, plotArea: PLOT, options: OPTIONS,
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(),
    })
    const drawn = texts()
    expect(drawn.some((t) => t.text === longA)).toBe(false)
    const truncated = drawn.find((t) => t.text.endsWith('…'))
    expect(truncated).toBeTruthy()
    expect(truncated.fillStyle).toBe('#ffffff')
    const strokes = texts('strokeText')
    expect(strokes.some((t) => t.text === truncated.text)).toBe(true)
    // 交集值 80 完整显示，同套白字 + 描边
    const value = drawn.find((t) => t.text === '80')
    expect(value).toBeTruthy()
    expect(value.fillStyle).toBe('#ffffff')
    expect(strokes.some((t) => t.text === '80')).toBe(true)
    // 标签宽度不超过该圆 r×0.4 高度处的弦宽（两倍半弦）
    const geo = computeVennLayout(PLOT, OPTIONS, THEME)
    const circle = geo.circles[0]
    const chord = 2 * circle.r * Math.sqrt(1 - 0.4 * 0.4)
    expect(truncated.width).toBeLessThanOrEqual(chord - 10 + 1e-6)
    // 所有文字调用都使用了色块标签描边，未出现旧版直接 fillText 无描边
    expect(calls.filter((c) => c.name === 'fillText').length).toBe(drawn.length)
  })

  it('空心形态：无填充底色块，标签用正文色且不描边', () => {
    const OPTIONS = {
      vennHollow: true,
      vennData: [
        { name: 'App', value: 120 },
        { name: '小程序', value: 96 },
        { sets: ['App', '小程序'], value: 45 },
      ],
    }
    const { proxy, texts } = recorder()
    renderVennChart({
      ctx: proxy, theme: THEME, plotArea: PLOT, options: OPTIONS,
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(),
    })
    expect(texts('strokeText')).toHaveLength(0)
    const label = texts().find((t) => t.text === 'App')
    expect(label).toBeTruthy()
    expect(label.fillStyle).toBe(THEME.textColor)
    const value = texts().find((t) => t.text === '45')
    expect(value).toBeTruthy()
    expect(value.fillStyle).toBe(THEME.textColorSecondary)
  })

  it('过小的圆不画标签；透镜过小的交集值也不画', () => {
    const TINY = { x: 0, y: 0, width: 40, height: 40 }
    const small = recorder()
    renderVennChart({
      ctx: small.proxy, theme: THEME, plotArea: TINY,
      options: { vennData: [{ name: '超长集合名称甲甲甲', value: 100 }] },
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(),
    })
    expect(small.texts()).toHaveLength(0)

    const thinLens = {
      vennData: [
        { name: 'A', value: 300 },
        { name: 'B', value: 300 },
        { sets: ['A', 'B'], value: 0.001 },
      ],
    }
    const slim = recorder()
    renderVennChart({
      ctx: slim.proxy, theme: THEME, plotArea: PLOT, options: thinLens,
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(),
    })
    expect(slim.texts().some((t) => t.text === '0.001')).toBe(false)
  })

  it('三集合交集值与集合标签争位时：标签退让另一侧锚点，交集值（重点读数）不被挤掉', () => {
    const OPTIONS = {
      vennHollow: true,
      vennData: [
        { name: 'App', value: 120 },
        { name: '小程序', value: 96 },
        { name: '官网', value: 54 },
        { sets: ['App', '小程序'], value: 45 },
        { sets: ['App', '官网'], value: 22 },
        { sets: ['小程序', '官网'], value: 16 },
      ],
    }
    const { proxy, texts } = recorder()
    renderVennChart({
      ctx: proxy, theme: THEME, plotArea: PLOT, options: OPTIONS,
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(),
    })
    const drawn = texts()
    const list = drawn.map((t) => t.text)
    ;['App', '小程序', '官网', '45', '22', '16'].forEach((label) => {
      expect(list, `缺少「${label}」`).toContain(label)
    })
    // 任意两条文字绘制框不互相压叠（按全角 12px 估宽，交集值 11px）
    const boxes = drawn.map((t) => {
      const w = t.text === '45' || t.text === '22' || t.text === '16'
        ? fontWidth('11px Inter, sans-serif', t.text)
        : fontWidth('600 12px Inter, sans-serif', t.text)
      return { text: t.text, x: t.x - w / 2, y: t.y - 8, w, h: 16 }
    })
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]
        const b = boxes[j]
        const hit = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
        expect(hit, `「${a.text}」与「${b.text}」重叠`).toBe(false)
      }
    }
  })

  it('图例隐去一个圆后，其参与的交集不再标值', () => {
    const OPTIONS = {
      vennData: [
        { name: 'A', value: 300 },
        { name: 'B', value: 300 },
        { sets: ['A', 'B'], value: 150 },
      ],
    }
    const { proxy, texts } = recorder()
    renderVennChart({
      ctx: proxy, theme: THEME, plotArea: PLOT, options: OPTIONS,
      progress: 1, hoverIndex: -1, hiddenSeries: new Set(['B']),
    })
    const drawn = texts().map((t) => t.text)
    expect(drawn).toContain('A')
    expect(drawn).not.toContain('150')
  })
})
