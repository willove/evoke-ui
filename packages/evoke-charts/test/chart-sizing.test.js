// 图表主体大小适配：圆盘 / 关系图 / 树图的几何尽量撑满绘图区，
// 同时标签不出界、面积严格等比——渲染、命中与键盘巡历共用同一份布局。
import { describe, it, expect } from 'vitest'
import { computePieMaxRadius, computeRadarGeometry } from '../src/renderer/charts-basic.js'
import { computeSunburstGeometry } from '../src/renderer/charts-extra.js'
import { computeVennLayout, computeChordLayout } from '../src/renderer/charts-relation.js'
import { squarifyTreemap, treemapHeaderHeight, TREEMAP_GAP, TREEMAP_INSET } from '../src/renderer/charts-special.js'
import { getPadding } from '../src/renderer/core.js'

const THEME = {
  colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  backgroundColor: '#ffffff',
  textColor: '#111827',
  textColorSecondary: '#6b7280',
  gridColor: '#eff0f3',
}

const inRect = (r, plot, tol = 1e-6) =>
  r.x >= plot.x - tol && r.y >= plot.y - tol &&
  r.x + r.w <= plot.x + plot.width + tol &&
  r.y + r.h <= plot.y + plot.height + tol

describe('图表主体尺寸适配（撑满绘图区）', () => {
  it('无轴图型默认上下留白回收为 12（关系图族底部 28），不再空出标题/图例死区', () => {
    const radar = getPadding({
      type: 'radar', title: '雷达', legend: { show: true },
      radarIndicators: [{ name: 'A', max: 100 }], radarSeries: [{ name: 's', data: [50] }],
    }, 800)
    expect(radar.top).toBe(12 + 26)
    expect(radar.bottom).toBe(12 + 26)
    expect(radar.left).toBe(20)
    const venn = getPadding({
      type: 'venn', title: '韦恩', legend: { show: true },
      vennData: [{ name: 'A', value: 100 }],
    }, 800)
    expect(venn.bottom).toBe(28 + 26)
    // 轴类图型默认口径不变
    const line = getPadding({ type: 'line', labels: ['一'], series: [{ name: 'x', data: [1] }], legend: { show: false } }, 800)
    expect(line.top).toBe(18)
    expect(line.bottom).toBe(46)
  })

  it('饼图半径按扇区实际中角的外置标签反推：四等分可撑满高度，五等分保持最坏方向约束', () => {
    const PLOT = { x: 0, y: 0, width: 760, height: 172 }
    const oldRadius = Math.min(PLOT.width, PLOT.height) / 2 - 20
    const four = computePieMaxRadius(
      [1, 2, 3, 4].map((i) => ({ label: `类目${i}`, value: 25 })),
      {},
      PLOT,
    )
    expect(four).toBeGreaterThan(oldRadius + 8)
    expect(four).toBeLessThanOrEqual(Math.min(PLOT.width, PLOT.height) / 2 - 6)
    // 5 等分有一片正中下方（sin=1）：半径回到半高 − 标签引线 − 文字半高
    const five = computePieMaxRadius(
      [1, 2, 3, 4, 5].map((i) => ({ label: `类目${i}`, value: 20 })),
      {},
      PLOT,
    )
    expect(five).toBeLessThanOrEqual(PLOT.height / 2 - 14 - 6 + 1e-6)
    expect(five).toBeGreaterThanOrEqual(oldRadius - 0.001)
    // 标签文字更长时水平方向自动收半径（不溢出绘图区）
    const long = computePieMaxRadius(
      [
        { label: '超长类目名称一', value: 25 },
        { label: '超长类目名称二', value: 25 },
        { label: '超长类目名称三', value: 25 },
        { label: '超长类目名称四', value: 25 },
      ],
      {},
      { x: 0, y: 0, width: 300, height: 172 },
    )
    expect(long).toBeLessThan(four)
    expect(long).toBeGreaterThanOrEqual(30)
  })

  it('雷达几何按各维度标签包围盒反推半径：大于旧固定扣 30 口径，且标签不出绘图区', () => {
    const PLOT = { x: 0, y: 38, width: 760, height: 224 }
    const options = {
      radarIndicators: ['销售', '技术', '运营', '服务', '财务'].map((name) => ({ name, max: 100 })),
    }
    const geo = computeRadarGeometry(PLOT, options)
    const oldRadius = Math.min(PLOT.width, PLOT.height) / 2 - 30
    expect(geo.radius).toBeGreaterThan(oldRadius + 2)
    expect(geo.radius).toBeLessThanOrEqual(Math.min(PLOT.width, PLOT.height) / 2)
    // 逐标签按渲染对齐/基线规则算包围盒，必须全在绘图区内
    options.radarIndicators.forEach((ind, i) => {
      const angle = i * geo.angleStep - Math.PI / 2
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const w = ind.name.length * 12
      const x = geo.centerX + cos * (geo.radius + geo.labelOffset)
      const y = geo.centerY + sin * (geo.radius + geo.labelOffset)
      const left = cos > 0.1 ? x : cos < -0.1 ? x - w : x - w / 2
      const top = sin > 0.1 ? y : sin < -0.1 ? y - 12 : y - 6
      expect(left).toBeGreaterThanOrEqual(PLOT.x - 1e-6)
      expect(left + w).toBeLessThanOrEqual(PLOT.x + PLOT.width + 1e-6)
      expect(top).toBeGreaterThanOrEqual(PLOT.y - 1e-6)
      expect(top + 12).toBeLessThanOrEqual(PLOT.y + PLOT.height + 1e-6)
    })
    // 标签外移量增大 → 半径同步收缩
    const far = computeRadarGeometry(PLOT, { ...options, radarLabelOffset: 30 })
    expect(far.radius).toBeLessThan(geo.radius)
  })

  it('韦恩图：半径按 √值等面积（不再多除 √π），整体包围盒贴合绘图区', () => {
    const PLOT = { x: 10, y: 20, width: 600, height: 400 }
    const single = computeVennLayout(PLOT, {
      vennData: [{ name: 'A', value: 100 }],
    }, THEME)
    // 单集合最大半径应接近半高（旧口径只有约 0.46 × 0.564 ≈ 26% 高）
    expect(single.circles[0].r).toBeGreaterThan(180)
    expect(inRect({
      x: single.circles[0].x - single.circles[0].r,
      y: single.circles[0].y - single.circles[0].r,
      w: single.circles[0].r * 2,
      h: single.circles[0].r * 2,
    }, PLOT))

    const two = computeVennLayout(PLOT, {
      vennData: [
        { name: 'A', value: 300 }, { name: 'B', value: 200 },
        { sets: ['A', 'B'], value: 80 },
      ],
    }, THEME)
    expect(two.circles[0].r / two.circles[1].r).toBeCloseTo(Math.sqrt(300 / 200), 6)
    const boxes = two.circles.map((c) => ({ x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 }))
    boxes.forEach((b) => expect(inRect(b, PLOT, 1e-6)).toBe(true))
    const heightSpan = Math.max(...boxes.map((b) => b.y + b.h)) - Math.min(...boxes.map((b) => b.y))
    expect(heightSpan).toBeGreaterThan(PLOT.height * 0.8)

    const three = computeVennLayout(PLOT, {
      vennData: [
        { name: 'A', value: 300 }, { name: 'B', value: 260 }, { name: 'C', value: 200 },
        { sets: ['A', 'B'], value: 120 }, { sets: ['A', 'C'], value: 90 }, { sets: ['B', 'C'], value: 70 },
      ],
    }, THEME)
    const threeBoxes = three.circles.map((c) => ({ x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 }))
    threeBoxes.forEach((b) => expect(inRect(b, PLOT, 1e-6)).toBe(true))
    const span = Math.max(
      Math.max(...threeBoxes.map((b) => b.y + b.h)) - Math.min(...threeBoxes.map((b) => b.y)),
      Math.max(...threeBoxes.map((b) => b.x + b.w)) - Math.min(...threeBoxes.map((b) => b.x)),
    )
    expect(span).toBeGreaterThan(Math.min(PLOT.width, PLOT.height) * 0.8)
  })

  it('弦图：半径按节点标签包围盒反推，四节点斜向排布较旧固定扣 30 放大且标签不出绘图区', () => {
    const PLOT = { x: 0, y: 0, width: 760, height: 300 }
    const options = {
      chordData: {
        nodes: [{ name: '研发' }, { name: '设计' }, { name: '产品' }, { name: '市场' }],
        links: [
          { source: '研发', target: '设计', value: 46 },
          { source: '研发', target: '产品', value: 38 },
          { source: '设计', target: '市场', value: 30 },
          { source: '产品', target: '市场', value: 26 },
        ],
      },
    }
    const geo = computeChordLayout(PLOT, options, THEME, new Set())
    const cap = Math.min(PLOT.width, PLOT.height) / 2 - 6
    expect(geo.R).toBeLessThanOrEqual(cap + 1e-6)
    expect(geo.R).toBeGreaterThan(Math.min(PLOT.width, PLOT.height) / 2 - 30)
    // 标签锚点 + 文字包围盒都不出绘图区
    geo.nodeArcs.forEach((n) => {
      const cos = Math.cos(n.midAngle)
      const sin = Math.sin(n.midAngle)
      const x = geo.cx + cos * (geo.R + 18)
      const y = geo.cy + sin * (geo.R + 18)
      const w = n.name.length * 12
      const left = cos > 0.15 ? x : cos < -0.15 ? x - w : x - w / 2
      const top = sin > 0.15 ? y : sin < -0.15 ? y - 12 : y - 6
      expect(left).toBeGreaterThanOrEqual(PLOT.x - 1e-6)
      expect(left + w).toBeLessThanOrEqual(PLOT.x + PLOT.width + 1e-6)
      expect(top).toBeGreaterThanOrEqual(PLOT.y - 1e-6)
      expect(top + 12).toBeLessThanOrEqual(PLOT.y + PLOT.height + 1e-6)
    })
  })

  it('旭日图：标签在盘内旋转，半径预算只留 8px 呼吸（旧口径扣 20）', () => {
    const PLOT = { x: 0, y: 0, width: 800, height: 400 }
    const geo = computeSunburstGeometry(PLOT, {
      sunburstData: [{ name: '甲', children: [{ name: '甲一', value: 40 }, { name: '甲二', value: 60 }] }],
    }, THEME, String)
    expect(geo.maxR).toBeCloseTo(Math.min(PLOT.width, PLOT.height) / 2 - 8, 6)
    expect(geo.segments.every((s) => s.r1 <= geo.maxR + 1e-9)).toBe(true)
  })
})

describe('矩形树图 squarify 切分', () => {
  const FLAT = [
    ['中国大陆', 3120], ['北美', 2840], ['欧洲', 1980], ['东南亚', 1260], ['印度', 1040],
    ['日韩', 860], ['中东', 520], ['拉美', 470], ['非洲', 310], ['大洋洲', 180],
  ].map(([name, value]) => ({ name, value }))

  it('扁平常见的 10 类目：槽位面积严格等比、同级尽量接近正方形，色块四周留 4px 缝隙', () => {
    const PLOT = { x: 0, y: 0, width: 800, height: 260 }
    const rects = squarifyTreemap(FLAT, PLOT.x, PLOT.y, PLOT.width, PLOT.height, 0, [])
    expect(rects).toHaveLength(FLAT.length)
    const total = FLAT.reduce((s, d) => s + d.value, 0)
    const totalArea = PLOT.width * PLOT.height
    let sumSlotArea = 0
    let maxAspect = 1
    rects.forEach((r) => {
      expect(r.w).toBeGreaterThan(0)
      expect(r.h).toBeGreaterThan(0)
      expect(inRect(r, PLOT, 1e-6)).toBe(true)
      // 槽位 = 可视块 + 四周缝隙，槽位严格按值占比切分容器面积
      const slotW = r.w + TREEMAP_GAP
      const slotH = r.h + TREEMAP_GAP
      sumSlotArea += slotW * slotH
      expect((slotW * slotH) / totalArea).toBeCloseTo(r.node.value / total, 6)
      // 长宽比按槽位衡量（块内缩同量缝隙并非等比缩放）
      maxAspect = Math.max(maxAspect, Math.max(slotW / slotH, slotH / slotW))
      // 缝隙露底：可视块从槽位内缩 gap/2，不再用背景色描边切分
      expect(slotW - r.w).toBeCloseTo(TREEMAP_GAP, 6)
    })
    expect(sumSlotArea).toBeCloseTo(totalArea, 6)
    // 简单依序竖条切分的大量级数据：最坏长宽比 > 10；squarify 收到 2.5 内
    expect(maxAspect).toBeLessThan(2.5)
    // 大块也不该过于扁平
    const big = rects.find((r) => r.node.name === '中国大陆')
    const bigAspect = Math.max((big.w + TREEMAP_GAP) / (big.h + TREEMAP_GAP), (big.h + TREEMAP_GAP) / (big.w + TREEMAP_GAP))
    expect(bigAspect).toBeLessThan(2)
  })

  it('嵌套层级：父块顶部留分组头带、四周留容器内边距，子块槽位按兄弟占比铺满余区', () => {
    const DATA = [
      { name: '人力', children: [{ name: '研发', value: 420 }, { name: '运营', value: 180 }] },
      { name: '市场', children: [{ name: '投放', value: 260 }, { name: '活动', value: 120 }] },
      { name: '云资源', value: 150 },
    ]
    const PLOT = { x: 10, y: 20, width: 800, height: 300 }
    const rects = squarifyTreemap(DATA, PLOT.x, PLOT.y, PLOT.width, PLOT.height, 0, [])
    expect(rects).toHaveLength(7)
    const top = rects.filter((r) => r.depth === 0)
    expect(top.map((r) => r.node.name)).toEqual(['人力', '市场', '云资源'])
    top.forEach((parent) => {
      if (!parent.node.children) return
      const headerH = treemapHeaderHeight(parent.node, parent.w, parent.h)
      expect(headerH).toBe(20)
      const kids = rects.filter((r) => r.depth === 1 && r.node.name !== undefined &&
        parent.node.children.some((c) => c.name === r.node.name))
      expect(kids).toHaveLength(2)
      kids.forEach((k) => {
        expect(k.x).toBeGreaterThanOrEqual(parent.x + TREEMAP_INSET + TREEMAP_GAP / 2 - 1e-6)
        expect(k.y).toBeGreaterThanOrEqual(parent.y + headerH + TREEMAP_GAP / 2 - 1e-6)
        expect(k.x + k.w).toBeLessThanOrEqual(parent.x + parent.w - TREEMAP_INSET - TREEMAP_GAP / 2 + 1e-6)
        expect(k.y + k.h).toBeLessThanOrEqual(parent.y + parent.h - TREEMAP_INSET - TREEMAP_GAP / 2 + 1e-6)
      })
      // 子块槽位 = 可视块 + 缝隙，合计铺满容器余区（扣头带与内边距）
      const contentW = parent.w - TREEMAP_INSET * 2
      const contentH = parent.h - headerH - TREEMAP_INSET
      const kidsSlotArea = kids.reduce((s, k) => s + (k.w + TREEMAP_GAP) * (k.h + TREEMAP_GAP), 0)
      expect(kidsSlotArea).toBeCloseTo(contentW * contentH, 4)
      const sum = kids.reduce((s, k) => s + k.node.value, 0)
      kids.forEach((k) => {
        expect((k.w + TREEMAP_GAP) * (k.h + TREEMAP_GAP) / (contentW * contentH)).toBeCloseTo(k.node.value / sum, 4)
      })
    })
    // 过矮 / 过窄的父块不启用头带（避免头带把子块挤没）
    expect(treemapHeaderHeight(DATA[0], 200, 51)).toBe(0)
    expect(treemapHeaderHeight(DATA[0], 50, 200)).toBe(0)
    expect(treemapHeaderHeight({ name: '叶', value: 1 }, 200, 100)).toBe(0)
  })

  it('零值 / 负值 / 非数值节点不占面积，也不产生 NaN 矩形', () => {
    const rects = squarifyTreemap([
      { name: 'A', value: 50 },
      { name: 'B', value: 0 },
      { name: 'C', value: -10 },
      { name: 'D', value: NaN },
      { name: 'E', value: 50 },
    ], 0, 0, 400, 200, 0, [])
    expect(rects.map((r) => r.node.name).sort()).toEqual(['A', 'E'])
    rects.forEach((r) => {
      expect(Number.isFinite(r.x) && Number.isFinite(r.y)).toBe(true)
      expect(r.w).toBeGreaterThan(0)
      expect(r.h).toBeGreaterThan(0)
    })
    expect(squarifyTreemap([], 0, 0, 400, 200, 0, [])).toEqual([])
    expect(squarifyTreemap([{ name: 'X', value: 0 }], 0, 0, 400, 200, 0, [])).toEqual([])
  })
})
