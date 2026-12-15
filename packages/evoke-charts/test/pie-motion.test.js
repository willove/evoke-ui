// 饼族悬浮 / 图例交互渐变动画（触感打磨）：
// ① 切换扇区时，旧扇区从当前抽出量缓退、新扇区缓进，同时进行——不再「旧扇区瞬间弹回、新扇区从 0.35 猛跳」；
// ② 图例悬浮焦点从 A 切到 B：A 缓退、B 缓进，逐系列档位交叉过渡，不再硬切；
// ③ 饼族点图例显隐：值补间（隐藏项缓缩到 0、显示项缓长回原位），不重放整图入场动画；
// ④ 3D 饼 / 漏斗的悬浮上浮量按时间插值，不再瞬间抬起 / 落下。
// 饼族 = pie（饼图）/ doughnut（环形图）/ rose（玫瑰图），三者走同一套动画链路；
// 下面的组件级用例逐个类型锁定（含环比 · 玫瑰按自身半径算抽出距离）。
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'
import { pieGeometry, pieHitTest } from '../src/renderer/charts-basic.js'
import { getPadding, getTheme, focusAlpha } from '../src/renderer/core.js'
import { getLegendBounds } from '../src/renderer/legend.js'
import { render3d } from '../src/3d/renderer/index.js'

const PIE_DATA = [
  { name: '甲', value: 50 },
  { name: '乙', value: 30 },
  { name: '丙', value: 20 },
]
const THEME = {
  colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  backgroundColor: '#ffffff',
  textColor: '#111827',
  textColorSecondary: '#6b7280',
}

function stubCanvas() {
  const calls = []
  const target = {
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
  }
  let alpha = 1
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (typeof prop !== 'string') return undefined
      if (prop === 'globalAlpha') return alpha
      return (...args) => calls.push({ name: prop, args, alpha })
    },
    set(obj, prop, value) {
      if (prop === 'globalAlpha') {
        alpha = value
        calls.push({ name: 'set:globalAlpha', args: [value] })
        return true
      }
      calls.push({ name: `set:${String(prop)}`, args: [value] })
      return true
    },
  })
  return { proxy, calls }
}

/** 手动步进的假时钟：接管 rAF / performance.now / Date.now，帧只在 step() 时推进 */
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

function setupCanvasAndLayout() {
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

const arcCentres = (calls) => calls.filter((c) => c.name === 'arc').map((c) => [c.args[0], c.args[1]])
const fillAlphas = (calls) => calls.filter((c) => c.name === 'fill').map((c) => c.alpha)
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

beforeEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('饼族：逐扇区悬浮量与命中几何', () => {
  it('pieGeometry 读取 hoverAmounts：两个扇区可同时处于部分抽出', () => {
    const opt = { type: 'doughnut', pieData: PIE_DATA }
    const amounts = new Map([[0, 0.25], [1, 0.75]])
    const geo = pieGeometry(opt, new Set(), THEME, { x: 0, y: 0, width: 600, height: 300 }, 1, -1, 0, amounts)
    expect(geo.slices.map((s) => s.offset)).toEqual([12 * 0.25, 12 * 0.75, 0])
  })

  it('pieHitTest 传入 hoverAmounts 时，抽出中的扇区按当前抽出的位置命中', () => {
    const opt = { type: 'doughnut', pieData: PIE_DATA }
    const plot = { x: 0, y: 0, width: 600, height: 300 }
    const amounts = new Map([[1, 0.5]])
    const geo = pieGeometry(opt, new Set(), THEME, plot, 1, -1, 0, amounts)
    const s = geo.slices[1]
    const r = (s.innerRadius + s.radius) / 2
    const x = geo.centerX + Math.cos(s.midAngle) * r + s.offsetX
    const y = geo.centerY + Math.sin(s.midAngle) * r + s.offsetY
    const hit = pieHitTest(plot, opt, THEME, new Set(), x, y, -1, 0, amounts)
    expect(hit).toBeTruthy()
    expect(hit.index).toBe(1)
  })

  it('玫瑰图：hoverAmounts 的抽出距离按该扇区自身半径（max(10, roseRadius×0.15)）算', () => {
    const opt = { type: 'rose', pieData: PIE_DATA }
    const plot = { x: 0, y: 0, width: 600, height: 300 }
    const geo = pieGeometry(opt, new Set(), THEME, plot, 1, -1, 0, new Map([[0, 0.5], [1, 1]]))
    expect(geo.isRose).toBe(true)
    const [s0, s1] = geo.slices
    expect(s0.offset).toBeCloseTo(Math.max(10, s0.roseRadius * 0.15) * 0.5, 4)
    expect(s1.offset).toBeCloseTo(Math.max(10, s1.roseRadius * 0.15), 4)
  })

  it('饼图：pieGeometry 读取 hoverAmounts 时与环形同一口径（固定 12px × 量）', () => {
    const opt = { type: 'pie', pieData: PIE_DATA }
    const plot = { x: 0, y: 0, width: 600, height: 300 }
    const geo = pieGeometry(opt, new Set(), THEME, plot, 1, -1, 0, new Map([[0, 0.25], [1, 0.75]]))
    expect(geo.isRose).toBe(false)
    expect(geo.isDoughnut).toBe(false)
    expect(geo.slices.map((s) => s.offset)).toEqual([12 * 0.25, 12 * 0.75, 0])
  })
})

describe('焦点淡化：逐系列交叉过渡', () => {
  it('focusDim 同时容纳旧焦点（缓退）与新焦点（缓进）', () => {
    const ctx = {
      focusDim: { base: 1, overrides: new Map([['甲', 0.75], ['乙', 0.25]]) },
      focusSeries: '乙',
      focusAnimProgress: 1,
    }
    // 甲：淡化档 0.75 → alpha = 1 - 0.78*0.75 = 0.415
    expect(focusAlpha(ctx, '甲')).toBeCloseTo(1 - 0.78 * 0.75, 5)
    // 乙：淡化档 0.25 → alpha = 1 - 0.78*0.25 = 0.805
    expect(focusAlpha(ctx, '乙')).toBeCloseTo(1 - 0.78 * 0.25, 5)
    // 其余：满淡化
    expect(focusAlpha(ctx, '丙')).toBeCloseTo(0.22, 5)
  })

  it('无 focusDim 时沿用旧口径（focusSeries + focusAnimProgress）', () => {
    expect(focusAlpha({ focusSeries: '甲', focusAnimProgress: 0.5 }, '乙')).toBeCloseTo(1 - 0.78 * 0.5, 5)
    expect(focusAlpha({ focusSeries: '甲' }, '甲')).toBe(1)
  })
})

describe('3D 饼 / 漏斗：悬浮上浮量逐帧插值', () => {
  const stubCtx = () => {
    const target = {
      measureText: () => ({ width: 24 }),
      canvas: { width: 600, height: 400 },
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    }
    return new Proxy(target, { get(o, p) { if (p in o) return o[p]; return () => {} }, set(o, p, v) { o[p] = v; return true } })
  }
  const fakeCanvas = (ctx) => ({ width: 600, height: 400, getContext: () => ctx })
  const T3 = { ...THEME, isDark: false, backdropColor: '#ffffff', gridColor: 'rgba(31,41,55,0.10)', wallColor: 'rgba(31,41,55,0.035)', borderColor: 'rgba(31,41,55,0.16)', highlightColor: 'rgba(23,93,255,0.16)', fontFamily: 'sans-serif' }
  const render = (options, hoverKey = null, hoverAmounts = null) =>
    render3d(fakeCanvas(stubCtx()), { options, dpr: 1, progress: 1, hiddenSeries: new Set(), hoverKey, hoverAmounts, theme: T3 })
  const maxZ = (result, key) => {
    let z = -Infinity
    for (const item of result.projected.items) {
      if (item.visible === false || item.kind !== 'face' || !item.meta || item.meta.key !== key) continue
      for (const p of item.points) z = Math.max(z, p[2])
    }
    return z
  }

  it('pie3d：hoverAmounts 取半档时，上浮高度落在原位与满量之间', () => {
    const options = { type: 'pie3d', pieData: PIE_DATA, animation: { enabled: false } }
    const base = maxZ(render(options), 'pie:0')
    const full = maxZ(render(options, 'pie:0'), 'pie:0')
    const half = maxZ(render(options, null, new Map([['pie:0', 0.5]])), 'pie:0')
    expect(full).toBeGreaterThan(base)
    expect(half).toBeGreaterThan(base)
    expect(half).toBeLessThan(full)
    expect(half - base).toBeCloseTo((full - base) * 0.5, 4)
  })

  it('funnel3d：hoverAmounts 取半档时，上浮高度落在原位与满量之间', () => {
    const options = { type: 'funnel3d', funnelData: [{ name: '甲', value: 50 }, { name: '乙', value: 30 }], animation: { enabled: false } }
    const base = maxZ(render(options), 'funnel:0')
    const full = maxZ(render(options, 'funnel:0'), 'funnel:0')
    const half = maxZ(render(options, null, new Map([['funnel:0', 0.5]])), 'funnel:0')
    expect(full).toBeGreaterThan(base)
    expect(half).toBeGreaterThan(base)
    expect(half).toBeLessThan(full)
    expect(half - base).toBeCloseTo((full - base) * 0.5, 4)
  })
})

describe('EvChart 饼族组件：切换扇区的抽出动画', () => {
  it('从扇区 A 移到 B：A 缓退、B 缓进同时发生，不瞬间弹回也不从 0.35 起跳', async () => {
    const { calls } = setupCanvasAndLayout()
    const clock = installClock()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const options = { type: 'doughnut', pieData: PIE_DATA, animation: { duration: 20 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40) // 进场动画收尾
    expect(wrapper.emitted('ready')).toBeTruthy()
    const padding = getPadding(options, 800)
    const plot = { x: padding.left, y: padding.top, width: 800 - padding.left - padding.right, height: 400 - padding.top - padding.bottom }
    const geo = pieGeometry(options, new Set(), THEME, plot, 1, -1, 0)
    const cx = geo.centerX
    const cy = geo.centerY
    const midPt = (i) => {
      const s = geo.slices[i]
      const r = (s.innerRadius + s.radius) / 2
      return { x: cx + Math.cos(s.midAngle) * r, y: cy + Math.sin(s.midAngle) * r }
    }
    const canvas = wrapper.find('canvas').element
    const move = (p) => canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: p.x, clientY: p.y, bubbles: true }))

    // 进入扇区 0
    move(midPt(0))
    clock.step(0)
    clock.step(260) // 抽出到位（220ms）
    calls.length = 0
    // 移到扇区 1，只走半程
    move(midPt(1))
    clock.step(0)
    calls.length = 0
    clock.step(110)
    const centres = arcCentres(calls)
    expect(centres.length).toBeGreaterThanOrEqual(6) // 3 扇区 × 外/内弧
    expect(dist(centres[0], [cx, cy])).toBeGreaterThan(0.5) // 旧扇区还在缓退途中
    expect(dist(centres[0], [cx, cy])).toBeLessThan(11.5)
    expect(dist(centres[2], [cx, cy])).toBeGreaterThan(0.5) // 新扇区还在缓进途中
    expect(dist(centres[2], [cx, cy])).toBeLessThan(11.5)

    // 收尾后：旧扇区回到原位，新扇区满量抽出
    calls.length = 0
    clock.step(160)
    const done = arcCentres(calls)
    expect(dist(done[0], [cx, cy])).toBeLessThan(0.1)
    expect(dist(done[2], [cx, cy])).toBeCloseTo(12, 1)
    wrapper.unmount()
  })

  it.each(['pie', 'rose'])('%s 也走逐扇区缓动：切换时旧扇区缓退、新扇区缓进', async (type) => {
    const { calls } = setupCanvasAndLayout()
    const clock = installClock()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const options = { type, pieData: PIE_DATA, animation: { duration: 20 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    const padding = getPadding(options, 800)
    const plot = { x: padding.left, y: padding.top, width: 800 - padding.left - padding.right, height: 400 - padding.top - padding.bottom }
    const geo = pieGeometry(options, new Set(), THEME, plot, 1, -1, 0)
    const cx = geo.centerX
    const cy = geo.centerY
    const midPt = (i) => {
      const s = geo.slices[i]
      // 玫瑰图没有内圈，取 0.6×该扇区自身半径；饼图与环形取环带中点
      const r = s.innerRadius > 0 ? (s.innerRadius + s.radius) / 2 : s.radius * 0.6
      return { x: cx + Math.cos(s.midAngle) * r, y: cy + Math.sin(s.midAngle) * r }
    }
    const canvas = wrapper.find('canvas').element
    const move = (p) => canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: p.x, clientY: p.y, bubbles: true }))

    move(midPt(0))
    clock.step(0)
    clock.step(260)
    calls.length = 0
    move(midPt(1))
    clock.step(0)
    calls.length = 0
    clock.step(110)
    // 中间帧：饼图与玫瑰每扇区一次 arc（非环形没有内弧），3 扇区即 3 次
    const centres = arcCentres(calls)
    expect(centres.length).toBeGreaterThanOrEqual(3)
    const offsets = centres.map(([x, y]) => dist([x, y], [cx, cy]))
    // 三个扇区中至少两个处于部分抽出（新旧各一），不出现「全回原位」或「全满量」
    expect(offsets.filter((d) => d > 0.5).length).toBeGreaterThanOrEqual(2)
    const maxOffset = Math.max(...offsets)
    const fullDistance = type === 'rose' ? Math.max(10, geo.slices[1].roseRadius * 15 / 100) : 12
    expect(maxOffset).toBeLessThan(fullDistance - 0.2) // 还没到满量
    wrapper.unmount()
  })
})

describe('EvChart 饼族组件：图例悬浮焦点交叉过渡与点选补间', () => {
  it('图例悬浮从 A 切到 B：中间帧出现部分淡化（不再硬切），收尾落到 22% / 100%', async () => {
    const { calls } = setupCanvasAndLayout()
    const clock = installClock()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const options = { type: 'doughnut', pieData: PIE_DATA, animation: { duration: 20 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    const ctx = wrapper.find('canvas').element.getContext('2d')
    const padding = getPadding(options, 800)
    const plot = { x: padding.left, y: padding.top, width: 800 - padding.left - padding.right, height: 400 - padding.top - padding.bottom }
    const bounds = getLegendBounds(ctx, options, plot, 800, 400, THEME, new Set())
    expect(bounds.length).toBeGreaterThanOrEqual(3)
    const legPt = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })
    const canvas = wrapper.find('canvas').element
    const move = (p) => canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: p.x, clientY: p.y, bubbles: true }))

    move(legPt(bounds[0]))
    clock.step(0)
    clock.step(260) // 焦点到位：甲 原样，其余 22%
    calls.length = 0
    move(legPt(bounds[1]))
    clock.step(0)
    calls.length = 0
    clock.step(110)
    const mid = fillAlphas(calls)
    expect(mid.some((a) => a > 0.23 && a < 0.99)).toBe(true) // 交叉过渡中的中间档位
    calls.length = 0
    clock.step(160)
    const settled = fillAlphas(calls)
    expect(settled.some((a) => Math.abs(a - 0.22) < 0.001)).toBe(true)
    expect(settled.some((a) => Math.abs(a - 1) < 0.001)).toBe(true)
    wrapper.unmount()
  })

  it.each(['pie', 'doughnut', 'rose'])('%s 点图例显隐：值补间而非重放整图入场动画（ready 不重发）', async (type) => {
    setupCanvasAndLayout()
    const clock = installClock()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const options = { type, pieData: PIE_DATA, animation: { duration: 20 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    expect(wrapper.emitted('ready')).toHaveLength(1)
    wrapper.vm.toggleSeries('乙')
    expect(wrapper.vm.getHiddenSeries()).toEqual(['乙'])
    clock.step(16)
    clock.step(40)
    clock.step(400)
    expect(wrapper.emitted('ready')).toHaveLength(1) // 没有重放整图入场
    expect(wrapper.vm.getHiddenSeries()).toEqual(['乙'])
    wrapper.unmount()
  })
})

describe('EvChart 饼族组件：悬浮跟手（不因指针移动重启、图例悬浮同步抽出）', () => {
  it('同一扇区上连续 pointermove 不重启计时：从首次进入起 220ms 内到位（不等鼠标停下）', async () => {
    const { calls } = setupCanvasAndLayout()
    const clock = installClock()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const options = { type: 'doughnut', pieData: PIE_DATA, animation: { duration: 20 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    const padding = getPadding(options, 800)
    const plot = { x: padding.left, y: padding.top, width: 800 - padding.left - padding.right, height: 400 - padding.top - padding.bottom }
    const geo = pieGeometry(options, new Set(), THEME, plot, 1, -1, 0)
    const cx = geo.centerX
    const cy = geo.centerY
    const s = geo.slices[0]
    const r = (s.innerRadius + s.radius) / 2
    const pt = { x: cx + Math.cos(s.midAngle) * r, y: cy + Math.sin(s.midAngle) * r }
    const canvas = wrapper.find('canvas').element
    const move = () => canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: pt.x, clientY: pt.y, bubbles: true }))
    move()
    clock.step(0)
    calls.length = 0
    // 指针在扇区上持续移动（每 20ms 一次）：不得把动画反复打回起点
    for (let i = 0; i < 9; i++) {
      clock.step(20)
      move()
    }
    clock.step(60) // 从首次进入累计 240ms，已过 220ms 缓动时长
    const centres = arcCentres(calls)
    const maxDist = Math.max(...centres.map(([x, y]) => dist([x, y], [cx, cy])))
    expect(maxDist).toBeCloseTo(12, 1)
    wrapper.unmount()
  })

  it('图例悬浮同步抽出对应扇区；切到另一图例时旧扇区立刻按自己的时钟收回', async () => {
    const { calls } = setupCanvasAndLayout()
    const clock = installClock()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const options = { type: 'pie', pieData: PIE_DATA, animation: { duration: 20 } }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    clock.step(16)
    clock.step(40)
    const padding = getPadding(options, 800)
    const plot = { x: padding.left, y: padding.top, width: 800 - padding.left - padding.right, height: 400 - padding.top - padding.bottom }
    const geo = pieGeometry(options, new Set(), THEME, plot, 1, -1, 0)
    const cx = geo.centerX
    const cy = geo.centerY
    const ctx = wrapper.find('canvas').element.getContext('2d')
    const bounds = getLegendBounds(ctx, options, plot, 800, 400, THEME, new Set())
    const legPt = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })
    const canvas = wrapper.find('canvas').element
    const move = (p) => canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: p.x, clientY: p.y, bubbles: true }))

    // 悬浮图例「甲」→ 对应扇区 0 缓出
    move(legPt(bounds[0]))
    clock.step(0)
    clock.step(60)
    calls.length = 0
    // 直接切到图例「丙」：80ms 后旧扇区已明显收回、新扇区已抽出
    move(legPt(bounds[2]))
    clock.step(0)
    calls.length = 0
    clock.step(80)
    // 同帧先跑焦点缓动再跑扇区缓动：取最后一轮渲染的 3 条弧
    const mid = arcCentres(calls).slice(-3)
    expect(dist(mid[0], [cx, cy])).toBeLessThan(7) // 旧扇区从 60ms 处继续退回，不重置
    expect(dist(mid[2], [cx, cy])).toBeGreaterThan(4) // 新扇区立刻抽出
    calls.length = 0
    clock.step(240)
    const done = arcCentres(calls).slice(-3)
    expect(dist(done[0], [cx, cy])).toBeLessThan(0.1)
    expect(dist(done[2], [cx, cy])).toBeCloseTo(12, 1)
    wrapper.unmount()
  })
})
