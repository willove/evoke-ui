// 饼族（pie / doughnut / rose）交互一致性：
// ① 命中几何与渲染几何同源——悬浮扇区抽出 12px 后，指针移到抽出后的扇区上仍命中它，
//    停在原位也仍命中（防抖），不再出现「看到的位置点不中、空出来的位置却点得中」；
// ② 隐藏一项后其余扇区保持自己的颜色槽，不整盘换色；
// ③ emphasis 在饼族上生效，校验器按 pieData 名称解析（文档环形图示例曾判非法）；
// ④ 外置引线跟随抽出扇区的圆心偏移；
// ⑤ 3D 饼/漏斗的上浮不改变命中区（静态拾取几何），不产生 hover 振荡；
// ⑥ 3D 饼图图例隐藏项保留为半透明项，可点回。
import { describe, it, expect } from 'vitest'
import {
  buildPieSlices,
  pieGeometry,
  pieHitTest,
  pieSliceColor,
  renderPieChart,
} from '../src/renderer/charts-basic.js'
import { collectLegendItems } from '../src/renderer/legend.js'
import { validateOptions } from '../src/schema.js'
import { render3d } from '../src/3d/renderer/index.js'
import { computeLegendItems } from '../src/3d/renderer/legend3d.js'

const THEME = {
  colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  backgroundColor: '#ffffff',
  textColor: '#111827',
  textColorSecondary: '#6b7280',
}
const PLOT = { x: 0, y: 0, width: 600, height: 300 }
const PIE_DATA = [
  { name: '甲', value: 50 },
  { name: '乙', value: 30 },
  { name: '丙', value: 20 },
]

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

describe('2D 饼族：命中几何与渲染同源', () => {
  const opts = (type = 'doughnut') => ({ type, pieData: PIE_DATA })
  const hoverAt = (geo, index, progress = 1) => {
    const s = geo.slices[index]
    return { x: geo.centerX + s.offsetX + Math.cos(s.midAngle) * ((s.innerRadius + s.radius) / 2), y: geo.centerY + s.offsetY + Math.sin(s.midAngle) * ((s.innerRadius + s.radius) / 2) }
  }

  it('悬浮扇区抽出后，指针在抽出后的位置上仍命中它', () => {
    const o = opts()
    const geo = pieGeometry(o, new Set(), THEME, PLOT, 1, 0, 1)
    const s = geo.slices[0]
    expect(s.offset).toBeGreaterThan(0)
    const p = { x: geo.centerX + s.offsetX + Math.cos(s.midAngle) * ((s.innerRadius + s.radius) / 2), y: geo.centerY + s.offsetY + Math.sin(s.midAngle) * ((s.innerRadius + s.radius) / 2) }
    const hit = pieHitTest(PLOT, o, THEME, new Set(), p.x, p.y, 0, 1)
    expect(hit, '抽出后的扇区上应命中它自己').toBeTruthy()
    expect(hit.index).toBe(0)
  })

  it('悬浮扇区抽出后，指针停在其原位仍命中它（防抖并集）', () => {
    const o = opts()
    const geo = pieGeometry(o, new Set(), THEME, PLOT, 1, 0, 1)
    const s = geo.slices[0]
    const home = { x: geo.centerX + Math.cos(s.midAngle) * ((s.innerRadius + s.radius) / 2), y: geo.centerY + Math.sin(s.midAngle) * ((s.innerRadius + s.radius) / 2) }
    const hit = pieHitTest(PLOT, o, THEME, new Set(), home.x, home.y, 0, 1)
    expect(hit).toBeTruthy()
    expect(hit.index).toBe(0)
  })

  it('未悬浮的扇区在它画出来的位置命中自己', () => {
    const o = opts()
    const geo = pieGeometry(o, new Set(), THEME, PLOT, 1, -1, 1)
    for (let i = 0; i < geo.slices.length; i++) {
      const s = geo.slices[i]
      const x = geo.centerX + Math.cos(s.midAngle) * ((s.innerRadius + s.radius) / 2)
      const y = geo.centerY + Math.sin(s.midAngle) * ((s.innerRadius + s.radius) / 2)
      const hit = pieHitTest(PLOT, o, THEME, new Set(), x, y, -1, 1)
      expect(hit && hit.index, `扇区 ${i} 应在原位命中自己`).toBe(i)
    }
  })

  it('环形内圈挖空处不命中', () => {
    const o = opts('doughnut')
    const geo = pieGeometry(o, new Set(), THEME, PLOT, 1, -1, 1)
    expect(pieHitTest(PLOT, o, THEME, new Set(), geo.centerX, geo.centerY, -1, 1)).toBeNull()
  })

  it('命中不再向外多算 12px 容差：扇区外一像素不命中', () => {
    const o = opts('pie')
    const geo = pieGeometry(o, new Set(), THEME, PLOT, 1, -1, 1)
    const s = geo.slices[0]
    const x = geo.centerX + Math.cos(s.midAngle) * (s.radius + 2)
    const y = geo.centerY + Math.sin(s.midAngle) * (s.radius + 2)
    expect(pieHitTest(PLOT, o, THEME, new Set(), x, y, -1, 1)).toBeNull()
  })

  it('玫瑰图按各扇区自身半径命中', () => {
    const o = { type: 'rose', pieData: [{ name: '大', value: 80 }, { name: '小', value: 5 }] }
    const geo = pieGeometry(o, new Set(), THEME, PLOT, 1, -1, 1)
    const small = geo.slices[1]
    // 小扇区中角方向、半径超过它自身 r 的点：落在环带但超出小扇区
    const x = geo.centerX + Math.cos(small.midAngle) * (small.roseRadius + 8)
    const y = geo.centerY + Math.sin(small.midAngle) * (small.roseRadius + 8)
    expect(pieHitTest(PLOT, o, THEME, new Set(), x, y, -1, 1)).toBeNull()
  })
})

describe('2D 饼族：隐藏后颜色槽不漂移', () => {
  it('隐藏第一项后，剩余扇区保持自己的原色（按 sourceIndex 取槽）', () => {
    const o = { type: 'doughnut', pieData: PIE_DATA }
    const visible = pieGeometry(o, new Set(['甲']), THEME, PLOT, 1, -1, 1)
    expect(visible.slices.map((s) => s.color)).toEqual([THEME.colors[1], THEME.colors[2]])
  })

  it('pieSliceColor 对聚合项按给定色，对普通项按 sourceIndex 槽', () => {
    expect(pieSliceColor({ sourceIndex: 2 }, 0, THEME)).toBe(THEME.colors[2])
    expect(pieSliceColor({ sourceIndex: 0, color: '#123456' }, 0, THEME)).toBe('#123456')
  })
})

describe('2D 饼族：长尾归并与图例同源', () => {
  const LONG_TAIL = [
    { name: '旗舰 A 系列', value: 4820 },
    { name: '旗舰 Pro 系列', value: 2510 },
    { name: '中端 X 系列', value: 1130 },
    { name: '入门 E1', value: 260 },
    { name: '入门 E2', value: 140 },
    { name: '运营商定制', value: 95 },
    { name: '海外特供', value: 60 },
  ]
  const OPTS = { type: 'pie', pieData: LONG_TAIL, pieHideThreshold: 6 }

  it('图例只列真实扇区（大项 + 其他），颜色与渲染同源', () => {
    const items = collectLegendItems(OPTS, THEME, new Set())
    expect(items.map((i) => i.name)).toEqual(['旗舰 A 系列', '旗舰 Pro 系列', '中端 X 系列', '其他'])
    expect(items.every((i) => i.hidden === false)).toBe(true)
    const geo = pieGeometry(OPTS, new Set(), THEME, PLOT, 1, -1, 1)
    expect(geo.slices.map((s) => s.data.label)).toEqual(items.map((i) => i.name))
    expect(items.map((i) => i.color)).toEqual(geo.slices.map((s) => s.color))
    // 「其他」聚合值 = 四个长尾项之和
    expect(geo.slices[3].data.value).toBe(555)
    expect(geo.slices[3].data.isAggregated).toBe(true)
  })

  it('隐藏「其他」后聚合扇区整体消失；其余扇区保持自己的色槽', () => {
    const hidden = new Set(['其他'])
    const slices = buildPieSlices(OPTS, hidden)
    expect(slices.map((s) => s.label)).toEqual(['旗舰 A 系列', '旗舰 Pro 系列', '中端 X 系列'])
    const items = collectLegendItems(OPTS, THEME, hidden)
    expect(items.map((i) => i.name)).toEqual(['旗舰 A 系列', '旗舰 Pro 系列', '中端 X 系列', '其他'])
    expect(items[3].hidden).toBe(true)
    // 图例颜色与「隐藏其他」后的渲染颜色一致
    const geo = pieGeometry(OPTS, hidden, THEME, PLOT, 1, -1, 1)
    expect(geo.slices.map((s) => s.color)).toEqual(items.slice(0, 3).map((i) => i.color))
  })

  it('隐藏大项后阈值分组不变，颜色仍按原 sourceIndex 槽位', () => {
    const hidden = new Set(['旗舰 Pro 系列'])
    const geo = pieGeometry(OPTS, hidden, THEME, PLOT, 1, -1, 1)
    expect(geo.slices.map((s) => s.data.label)).toEqual(['旗舰 A 系列', '中端 X 系列', '其他'])
    expect(geo.slices.map((s) => s.color)).toEqual([THEME.colors[0], THEME.colors[2], THEME.colors[3]])
    expect(geo.slices[2].data.value).toBe(555)
  })
})

describe('2D 饼族：emphasis 生效且校验不误报', () => {
  it('文档的环形图示例（emphasis.series 指向 pieData 名称）通过校验', () => {
    const r = validateOptions({
      type: 'doughnut',
      pieData: [
        { name: '连续包年', value: 6200 },
        { name: '年费会员', value: 3100 },
      ],
      emphasis: { series: '连续包年', dimOthers: true },
    })
    expect(r.ok).toBe(true)
    expect(r.warnings).toEqual([])
  })

  it('饼族 emphasis 填不存在的名称仍告警；非饼族仍按 series 校验', () => {
    const bad = validateOptions({ type: 'pie', pieData: PIE_DATA, emphasis: { series: '不存在' } })
    expect(bad.ok).toBe(false)
    expect(bad.warnings[0].path).toBe('options.emphasis.series')
    const line = validateOptions({
      type: 'line',
      labels: ['一月'],
      series: [{ name: '营收', data: [1] }],
      emphasis: { series: '营收' },
    })
    expect(line.ok).toBe(true)
  })

  it('渲染：焦点扇区保持原样，其余扇区降到 focusDimAlpha（与其它图型同一通道）', () => {
    const { proxy, calls } = recorder()
    renderPieChart({
      ctx: proxy,
      theme: THEME,
      plotArea: PLOT,
      options: { type: 'doughnut', pieData: PIE_DATA },
      progress: 1,
      hoverIndex: -1,
      hoverAnimProgress: 0,
      hiddenSeries: new Set(),
      focusSeries: '甲',
      focusAnimProgress: 1,
    })
    const alphas = []
    let cur = 1
    calls.forEach((c) => {
      if (c.name === 'set:globalAlpha') cur = c.args[0]
      else if (c.name === 'fill') alphas.push(cur)
    })
    // 3 个扇区 fill：焦点 1，另外两个为 0.22
    expect(alphas[0]).toBe(1)
    expect(alphas[1]).toBeCloseTo(0.22, 5)
    expect(alphas[2]).toBeCloseTo(0.22, 5)
  })
})

describe('2D 饼族：外置引线跟随抽出扇区', () => {
  it('悬浮时引线起点随扇区圆心平移，不悬空在原位', () => {
    const draw = (hoverIndex) => {
      const { proxy, calls } = recorder()
      renderPieChart({
        ctx: proxy,
        theme: THEME,
        plotArea: PLOT,
        options: { type: 'doughnut', pieData: PIE_DATA },
        progress: 1,
        hoverIndex,
        hoverAnimProgress: hoverIndex >= 0 ? 1 : 0,
        hiddenSeries: new Set(),
      })
      return calls.filter((c) => c.name === 'moveTo').map((c) => c.args)
    }
    const idle = draw(-1)
    const hover = draw(0)
    // 第一个扇区（甲，midAngle 在第一象限右上方）的引线起点应位移；其它两条不变
    const geo = pieGeometry({ type: 'doughnut', pieData: PIE_DATA }, new Set(), THEME, PLOT, 1, 0, 1)
    const s0 = geo.slices[0]
    expect(Math.hypot(s0.offsetX, s0.offsetY)).toBeGreaterThan(0)
    // 至少有一条 moveTo 的坐标发生变化
    const changed = idle.some((p, i) => hover[i] && (Math.abs(p[0] - hover[i][0]) > 0.5 || Math.abs(p[1] - hover[i][1]) > 0.5))
    expect(changed).toBe(true)
  })
})

describe('3D 饼 / 漏斗：上浮不改变命中区，不振荡', () => {
  function stubCtx() {
    const target = {
      measureText: () => ({ width: 24 }),
      canvas: { width: 600, height: 400 },
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    }
    return new Proxy(target, { get(o, p) { if (p in o) return o[p]; return () => {} }, set(o, p, v) { o[p] = v; return true } })
  }
  const fakeCanvas = (ctx) => ({ width: 600, height: 400, getContext: () => ctx })
  const THEME3D = {
    isDark: false,
    colors: THEME.colors,
    backgroundColor: 'transparent',
    backdropColor: '#ffffff',
    textColor: '#1f2937',
    textColorSecondary: '#6b7280',
    gridColor: 'rgba(31,41,55,0.10)',
    wallColor: 'rgba(31,41,55,0.035)',
    borderColor: 'rgba(31,41,55,0.16)',
    highlightColor: 'rgba(23,93,255,0.16)',
    fontFamily: 'sans-serif',
  }
  const render = (options, hoverKey = null) =>
    render3d(fakeCanvas(stubCtx()), { options, dpr: 1, progress: 1, hiddenSeries: new Set(), hoverKey, theme: THEME3D })

  it('3D 饼图：扇区上浮后其静态拾取几何仍在原位，原位置命中不变', () => {
    const options = { type: 'pie3d', pieData: PIE_DATA, animation: { enabled: false } }
    const base = render(options)
    const face = base.projected.items.find((i) => i.visible !== false && i.pickable && i.kind === 'face')
    const cx = face.screen.reduce((s, p) => s + p[0], 0) / face.screen.length
    const cy = face.screen.reduce((s, p) => s + p[1], 0) / face.screen.length
    const key = face.meta.key
    const hit0 = base.pickAt(cx, cy)
    expect(hit0).toBeTruthy()
    const hovered = render(options, key)
    const hoverFace = hovered.projected.items.find((i) => i.visible !== false && i.pickable && i.kind === 'face' && i.meta.key === key)
    expect(hoverFace.pickScreen, '上浮的扇区应有静态拾取几何').toBeTruthy()
    const hit1 = hovered.pickAt(cx, cy)
    expect(hit1 && hit1.meta.key).toBe(hit0.meta.key)
  })

  it('3D 饼图：hover 状态网格扫描无振荡（旧实现可扫出 pie:0↔pie:2 循环）', () => {
    const options = { type: 'pie3d', pieData: PIE_DATA, pie: { radius: 0.42, thickness: 0.18 }, animation: { enabled: false } }
    for (let gx = 220; gx <= 380; gx += 20) {
      for (let gy = 140; gy <= 280; gy += 20) {
        let hover = null
        for (let i = 0; i < 5; i++) {
          const r = render(options, hover)
          const h = r.pickAt(gx, gy)
          const k = h ? h.meta.key : null
          expect(k === hover || k === null || i === 0, `(${gx},${gy}) 在 ${hover} 上又切到 ${k}`).toBe(true)
          if (k === hover || k === null) break
          hover = k
        }
      }
    }
  })

  it('3D 漏斗：悬浮层沿 z 上浮（文档承诺），且拾取几何锁定原位', () => {
    const options = { type: 'funnel3d', funnelData: [{ name: '甲', value: 50 }, { name: '乙', value: 30 }], animation: { enabled: false } }
    const base = render(options)
    const top0 = base.projected.items.filter((i) => i.pickable && i.kind === 'face' && i.meta.key === 'funnel:0')
    expect(top0.length).toBeGreaterThan(0)
    const hovered = render(options, 'funnel:0')
    const top1 = hovered.projected.items.filter((i) => i.pickable && i.kind === 'face' && i.meta.key === 'funnel:0')
    expect(top1.some((i) => i.pickScreen), '上浮层应有静态拾取几何').toBe(true)
    // 上浮：z 坐标整体抬高（面顶点的平均 z 比未悬浮大）
    const face0 = base.projected.items.find((i) => i.kind === 'face' && i.meta && i.meta.key === 'funnel:0')
    const face1 = hovered.projected.items.find((i) => i.kind === 'face' && i.meta && i.meta.key === 'funnel:0')
    expect(face1.centroid[2]).toBeGreaterThan(face0.centroid[2])
  })

  it('3D 饼图图例：隐藏项保留（hidden 标记），可点回', () => {
    const items = computeLegendItems({ type: 'pie3d', pieData: PIE_DATA }, THEME3D, new Set(['乙']))
    expect(items.map((i) => i.name)).toEqual(['甲', '乙', '丙'])
    expect(items.map((i) => i.hidden)).toEqual([false, true, false])
    expect(items[2].color).toBe(THEME.colors[2])
  })
})
