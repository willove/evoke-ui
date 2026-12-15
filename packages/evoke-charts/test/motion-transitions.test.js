// 全图型动效过渡（DESIGN §13.2）回归：
// ① 非饼族统一走「逐元素悬浮量」hoverAmounts——切换元素时旧元素缓退、新元素缓进可同帧共存，
//    不再瞬间弹回 / 从 0.35 起跳；
// ② 原先无缓动的图型（仪表盘 / 直方图 / 子弹图 / 甘特 / 散点 / 雷达 / 河流图 / 小提琴 / 迷你趋势）
//    接入同一通道，中间量产生中间态而非硬切；
// ③ 系列图例点选走数值补间（240ms），不再重放 1200ms 整图入场；ready 不重发；
// ④ 3D 绘制层按 hoverAmounts 连续插值强调（描边 / 提亮 / 放大）。
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'
import { getTheme, mixColor } from '../src/renderer/core.js'
import { renderGaugeChart } from '../src/renderer/charts-advanced.js'
import { renderWaterfallChart, renderSunburstChart } from '../src/renderer/charts-extra.js'
import { renderTreemapChart, renderBulletChart, squarifyTreemap } from '../src/renderer/charts-special.js'
import { renderVennChart } from '../src/renderer/charts-relation.js'
import { renderRadarChart } from '../src/renderer/charts-basic.js'
import { renderGanttChart } from '../src/renderer/charts-gantt.js'
import { renderToolbox } from '../src/renderer/legend.js'
import { drawScene, LAYER_DATA } from '../src/3d/renderer/draw.js'

const THEME = {
  colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  backgroundColor: '#ffffff',
  textColor: '#111827',
  textColorSecondary: '#6b7280',
  gridColor: '#e5e7eb',
  borderColor: '#e5e7eb',
  highlightColor: 'rgba(23,93,255,0.12)',
}
const PLOT = { x: 40, y: 20, width: 600, height: 300 }

/** 记录调用 + 当时生效的 fillStyle / globalAlpha / lineWidth（Proxy 兜底任意 ctx 方法） */
function recorder() {
  const calls = []
  const state = { fillStyle: '#000000', strokeStyle: '#000000', globalAlpha: 1, lineWidth: 1 }
  const target = {
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  const snapshot = (name, args) => ({
    name,
    args,
    fillStyle: state.fillStyle,
    strokeStyle: state.strokeStyle,
    globalAlpha: state.globalAlpha,
    lineWidth: state.lineWidth,
  })
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (prop in state) return state[prop]
      if (typeof prop !== 'string') return undefined
      return (...args) => calls.push(snapshot(prop, args))
    },
    set(obj, prop, value) {
      if (prop in state) state[prop] = value
      calls.push(snapshot(`set:${String(prop)}`, [value]))
      return true
    },
  })
  return { proxy, calls }
}

const fillStyles = (calls) => calls.filter((c) => c.name === 'fill').map((c) => c.fillStyle)

beforeEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})
afterEach(() => {
  vi.restoreAllMocks()
})

// ─── 渲染层：中间悬浮量 → 中间态 ───
describe('逐元素悬浮量：中间量产生中间态（不是 0/1 硬切）', () => {
  it('仪表盘：光晕强度随悬浮量插值（shadowBlur = 12 × 量）', () => {
    const run = (amt) => {
      const { proxy, calls } = recorder()
      renderGaugeChart({
        ctx: proxy, theme: THEME, plotArea: PLOT,
        options: { type: 'gauge', gauge: { value: 60 } },
        progress: 1, hoverIndex: amt > 0 ? 0 : -1,
        hoverAmounts: new Map(amt > 0 ? [[0, amt]] : []),
      })
      return calls
    }
    const half = run(0.5)
    expect(half.some((c) => c.name === 'set:shadowBlur' && Math.abs(c.args[0] - 6) < 1e-6)).toBe(true)
    const full = run(1)
    expect(full.some((c) => c.name === 'set:shadowBlur' && Math.abs(c.args[0] - 12) < 1e-6)).toBe(true)
    expect(run(0).some((c) => c.name === 'set:shadowBlur')).toBe(false)
  })

  it('瀑布图：半量柱体的加深色介于基色与满量之间', () => {
    const run = (amt) => {
      const { proxy, calls } = recorder()
      renderWaterfallChart({
        ctx: proxy, theme: THEME, plotArea: PLOT,
        options: { type: 'waterfall', labels: ['一', '二', '三'], series: [{ name: 's', data: [10, 20, -5] }], waterfall: { increaseColor: '#175DFF', decreaseColor: '#E8684A', totalColor: '#175DFF' } },
        progress: 1, hiddenSeries: new Set(),
        hoverIndex: amt > 0 ? 1 : -1,
        hoverAmounts: new Map(amt > 0 ? [[1, amt]] : []),
        valueFormatter: (v) => String(v),
      }, { min: -10, max: 30 })
      return fillStyles(calls)
    }
    const base = '#175DFF'
    const mid = run(0.5)
    const full = run(1)
    expect(mid).toContain(mixColor(base, 0.06, '#000000'))
    expect(full).toContain(mixColor(base, 0.12, '#000000'))
    // 半量不是满量；其余未悬浮柱仍为基色
    expect(mid).not.toContain(mixColor(base, 0.12, '#000000'))
    expect(mid).toContain(base)
  })

  it('旭日图：聚焦量按 1-(1-0.25)×外部量×(1-自身量) 平滑过渡，切换中两焦点共存', () => {
    const data = [
      { name: '甲', children: [{ name: '甲一', value: 60 }, { name: '甲二', value: 40 }] },
      { name: '乙', value: 100 },
    ]
    const run = (map) => {
      const { proxy, calls } = recorder()
      renderSunburstChart({
        ctx: proxy, theme: THEME, plotArea: PLOT,
        options: { type: 'sunburst', sunburstData: data },
        progress: 1, hoverIndex: -1, hoverAmounts: map,
        valueFormatter: (v) => String(v),
      })
      return calls.filter((c) => c.name === 'set:globalAlpha').map((c) => c.args[0])
    }
    // 单焦点半量：子树原色 1，其余 1 - 0.75×0.5 = 0.625
    const half = run(new Map([[0, 0.5]]))
    expect(half).toContain(1)
    expect(half).toContain(0.625)
    expect(half).not.toContain(0.25)
    // 旧焦点退到 0.5、新焦点升到 0.5 同帧共存：没有任何段硬切回满量/满淡化之外
    const both = run(new Map([[0, 0.5], [2, 0.5]]))
    expect(both.every((a) => a > 0.25 && a <= 1)).toBe(true)
  })

  it('矩形树图：半量聚焦时非焦块为 0.625 而非满淡化 0.25', () => {
    const { proxy, calls } = recorder()
    renderTreemapChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: { type: 'treemap', treemapData: [{ name: '甲', children: [{ name: '甲一', value: 40 }, { name: '甲二', value: 60 }] }, { name: '乙', value: 100 }] },
      progress: 1, hoverIndex: -1, hoverAmounts: new Map([[0, 0.5]]),
      valueFormatter: (v) => String(v),
    })
    const alphas = calls.filter((c) => c.name === 'set:globalAlpha').map((c) => c.args[0])
    expect(alphas).toContain(0.625)
    expect(alphas).not.toContain(0.25)
  })

  it('甘特图：行高亮带与任务条强调随悬浮量插值', () => {
    const { proxy, calls } = recorder()
    renderGanttChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: {
        type: 'gantt',
        ganttData: [
          { name: '需求', start: '2026-01-01', end: '2026-01-10', progress: 1 },
          { name: '设计', start: '2026-01-12', end: '2026-01-25', progress: 0.6 },
        ],
      },
      progress: 1, hiddenSeries: new Set(), hoverIndex: -1,
      hoverAmounts: new Map([[0, 0.5]]),
    })
    // 高亮带 globalAlpha = 0.5
    expect(calls.some((c) => c.name === 'fillRect' && c.fillStyle === THEME.highlightColor && Math.abs(c.globalAlpha - 0.5) < 1e-9)).toBe(true)
  })

  it('韦恩图 hollow：描边线宽随悬浮量插值（2 + 量）', () => {
    const { proxy, calls } = recorder()
    renderVennChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: { type: 'venn', vennHollow: true, vennData: [{ name: 'A', value: 300 }, { name: 'B', value: 200 }] },
      progress: 1, hiddenSeries: new Set(), hoverIndex: -1,
      hoverAmounts: new Map([[0, 0.5]]),
    })
    const strokes = calls.filter((c) => c.name === 'stroke')
    expect(strokes.some((c) => Math.abs(c.lineWidth - 2.5) < 1e-9)).toBe(true)
  })

  it('雷达图：轴标签主色随悬浮量混合（半量落在中间色）', () => {
    const { proxy, calls } = recorder()
    renderRadarChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: {
        type: 'radar',
        radarIndicators: [{ name: 'A', max: 100 }, { name: 'B', max: 100 }, { name: 'C', max: 100 }],
        radarSeries: [{ name: 's', data: [50, 60, 70] }],
      },
      progress: 1, hiddenSeries: new Set(), hoverIndex: -1,
      hoverAmounts: new Map([[0, 0.5]]),
    })
    const styles = calls.filter((c) => c.name === 'fillText').map((c) => c.fillStyle)
    expect(styles).toContain(mixColor(THEME.textColorSecondary, 0.5, THEME.textColor))
  })

  it('直方图 / 子弹图：强调透明度随悬浮量缓动', () => {
    const { proxy, calls } = recorder()
    renderBulletChart({
      ctx: proxy, theme: THEME, plotArea: PLOT,
      options: { type: 'bullet', bulletData: [{ name: '营收', value: 80, target: 100 }] },
      progress: 1, hiddenSeries: new Set(), hoverIndex: -1,
      hoverAmounts: new Map([[0, 0.5]]),
      valueFormatter: (v) => String(v),
    })
    // 值条 alpha = 0.87 + 0.13 × 0.5 = 0.935
    const fills = calls.filter((c) => c.name === 'fill')
    expect(fills.some((c) => Math.abs(c.globalAlpha - 0.935) < 1e-9)).toBe(true)
  })

  it('工具箱按钮：底色与图标色随逐按钮悬浮量缓动（半量 alpha=0.5）', () => {
    const { proxy, calls } = recorder()
    renderToolbox({
      ctx: proxy, theme: THEME, options: { toolbox: { show: true, features: ['saveAsImage', 'restore'] } }, width: 800,
      toolboxHoverAmounts: new Map([['saveAsImage', 0.5]]),
      hoveredToolbox: 'saveAsImage',
    })
    const fills = calls.filter((c) => c.name === 'fill')
    expect(fills.some((c) => Math.abs(c.globalAlpha - 0.5) < 1e-9)).toBe(true)
  })

  it('3D 绘制层：按 hoverAmounts 连续插值描边线宽与提亮（半量居中）', () => {
    const run = (amt) => {
      const { proxy, calls } = recorder()
      const item = {
        kind: 'face',
        layer: LAYER_DATA,
        screen: [[0, 0], [20, 0], [20, 20], [0, 20]],
        fill: '#175DFF',
        strokeWidth: 1,
        meta: { key: 'k' },
      }
      drawScene(proxy, { items: [item] }, {
        theme: THEME,
        hoverKey: amt > 0 ? 'k' : null,
        hoverAmounts: new Map(amt > 0 ? [['k', amt]] : []),
      })
      return calls
    }
    const half = run(0.5)
    const full = run(1)
    const base = run(0)
    expect(base.some((c) => c.name === 'stroke')).toBe(false)
    expect(half.some((c) => c.name === 'stroke' && Math.abs(c.lineWidth - 1.3) < 1e-9)).toBe(true)
    expect(full.some((c) => c.name === 'stroke' && Math.abs(c.lineWidth - 1.6) < 1e-9)).toBe(true)
    const baseFill = base.find((c) => c.name === 'fill').fillStyle
    const halfFill = half.find((c) => c.name === 'fill').fillStyle
    const fullFill = full.find((c) => c.name === 'fill').fillStyle
    expect(halfFill).not.toBe(baseFill)
    expect(halfFill).not.toBe(fullFill)
  })
})

// ─── 组件层：时间轴上的交叉过渡与图例补间 ───
function stubCanvas() {
  const calls = []
  const state = { fillStyle: '#000000', strokeStyle: '#000000', globalAlpha: 1, lineWidth: 1 }
  const target = {
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  const snapshot = (name, args) => ({
    name, args, fillStyle: state.fillStyle, strokeStyle: state.strokeStyle, globalAlpha: state.globalAlpha,
  })
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (prop in state) return state[prop]
      if (typeof prop !== 'string') return undefined
      return (...args) => calls.push(snapshot(prop, args))
    },
    set(obj, prop, value) {
      if (prop in state) state[prop] = value
      calls.push(snapshot(`set:${String(prop)}`, [value]))
      return true
    },
  })
  return { proxy, calls }
}
function installClock() {
  let now = 100000
  let seq = 0
  const queue = new Map()
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    const id = ++seq
    queue.set(id, cb)
    return id
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => queue.delete(id))
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(Date, 'now').mockImplementation(() => now)
  return {
    step(ms) {
      now += ms
      const entries = [...queue.entries()]
      queue.clear()
      entries.forEach(([, cb]) => cb(now))
    },
  }
}
function setupDom() {
  const { proxy, calls } = stubCanvas()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(proxy)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0, top: 0, right: 800, bottom: 400, width: 800, height: 400, x: 0, y: 0, toJSON: () => ({}),
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400)
  return { proxy, calls }
}

describe('组件层动效过渡', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
  })

  it('柱状图切换类目：旧柱缓退、新柱缓进可同帧共存（交叉过渡，无瞬间归零）', async () => {
    const { proxy, calls } = setupDom()
    const clock = installClock()
    const theme = getTheme(false, undefined)
    const base = theme.colors[0]
    const full = mixColor(base, 0.12, '#000000')
    const options = { type: 'bar', labels: ['一', '二'], series: [{ name: 'A', data: [10, 20] }], animation: { duration: 20 }, legend: { show: false } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    expect(wrapper.emitted('ready')).toHaveLength(1)
    const plot = wrapper.vm.getPlotArea()
    const canvas = wrapper.find('canvas').element
    const moveTo = (cat) => canvas.dispatchEvent(new MouseEvent('pointermove', {
      clientX: plot.x + plot.width * ((cat + 0.5) / 2),
      clientY: plot.y + plot.height * 0.5,
      bubbles: true,
    }))
    // 悬浮类目 0 并走完 220ms
    moveTo(0)
    clock.step(0)
    clock.step(260)
    calls.length = 0
    // 切到类目 1：半程时旧柱（h≈0.645）与新柱（h≈0.355）都处于中间量
    moveTo(1)
    clock.step(0)
    calls.length = 0
    clock.step(110)
    const styles = fillStyles(calls)
    const partial = styles.filter((s) => s !== base && s !== full && typeof s === 'string' && s.startsWith('#'))
    expect(partial.length, '切换半程应同时存在两根中间色柱体').toBeGreaterThanOrEqual(2)
    // 收尾后：新柱满量、旧柱回基色
    calls.length = 0
    clock.step(200)
    const done = fillStyles(calls)
    expect(done).toContain(full)
    expect(done).toContain(base)
    wrapper.unmount()
  })

  it('系列图例点选：走 240ms 数值补间，不重放 1200ms 入场（ready 不重发）', async () => {
    const { proxy, calls } = setupDom()
    const clock = installClock()
    const options = {
      type: 'line',
      labels: ['一', '二', '三'],
      series: [{ name: 'A', data: [10, 20, 30] }, { name: 'B', data: [5, 15, 25] }],
      animation: { duration: 20 },
    }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    expect(wrapper.emitted('ready')).toHaveLength(1)
    calls.length = 0
    wrapper.vm.toggleSeries('B')
    // 补间启动：首帧推进，期间产生多个中间帧（不是一次最终态）
    clock.step(0)
    clock.step(120)
    expect(calls.filter((c) => c.name === 'stroke').length).toBeGreaterThan(0)
    clock.step(200)
    expect(wrapper.vm.getHiddenSeries()).toEqual(['B'])
    expect(wrapper.emitted('ready')).toHaveLength(1)
    expect(wrapper.emitted('animation-end')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('层级图（矩形树图 / 旭日图）：跟手悬浮与跨型切换过渡', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
  })

  const DATA = [
    { name: '甲', children: [{ name: '甲一', value: 40 }, { name: '甲二', value: 60 }] },
    { name: '乙', value: 100 },
  ]

  it('矩形树图上连续 pointermove 不重启计时：220ms 内强调量到位', async () => {
    const { calls } = setupDom()
    const clock = installClock()
    const options = { type: 'treemap', treemapData: DATA, animation: { duration: 20 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    const plot = wrapper.vm.getPlotArea()
    const rects = squarifyTreemap(DATA, plot.x, plot.y, plot.width, plot.height, 0, [])
    // 选叶子块（「乙」）中心：父块被透明覆盖，命中落在叶子上
    const leaf = rects.find((r) => r.node.name === '乙')
    const cx = leaf.x + leaf.w / 2
    const cy = leaf.y + leaf.h / 2
    const canvas = wrapper.find('canvas').element
    const hover = () => {
      canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: cx, clientY: cy, bubbles: true }))
      canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: cx + 1, clientY: cy, bubbles: true }))
    }
    hover()
    clock.step(0)
    calls.length = 0
    for (let i = 0; i < 9; i++) {
      clock.step(20)
      hover()
    }
    clock.step(60)
    // 满量强调：hovered 块 = 该块色向黑 8%（叶子「乙」为顶层色槽 0）
    const theme = getTheme(false, undefined)
    const base = leaf.node.color || theme.colors[leaf.colorSeed % theme.colors.length]
    const full = mixColor(base, 0.08, '#000000')
    const styles = calls.filter((c) => c.name === 'set:fillStyle').map((c) => c.args[0])
    expect(styles).toContain(full)
    wrapper.unmount()
  })

  it('矩形树图 → 旭日图：播入场动画并叠旧帧淡出（drawImage 旧画布），ready 重新发出', async () => {
    const { calls } = setupDom()
    const clock = installClock()
    const options = { type: 'treemap', treemapData: DATA, sunburstData: DATA, animation: { duration: 200 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(400)
    expect(wrapper.emitted('ready')).toHaveLength(1)
    calls.length = 0
    await wrapper.setProps({ options: { ...options, type: 'sunburst' } })
    await nextTick()
    await new Promise((r) => setTimeout(r, 30))
    await nextTick()
    clock.step(0)
    clock.step(80)
    // 叠旧帧淡出：drawImage 带目标尺寸（5 个参数）；抓取旧帧本身只有 3 个参数
    expect(calls.some((c) => c.name === 'drawImage' && c.args.length === 5)).toBe(true)
    expect(wrapper.emitted('ready')).toHaveLength(1) // 入场动画进行中
    clock.step(400)
    expect(wrapper.emitted('ready')).toHaveLength(2)
    wrapper.unmount()
  })
})
