import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, markRaw } from 'vue'
import EvChart from '../src/chart.vue'
import { minOf, maxOf } from '../src/extent.js'
import { createAnimation, updateAnimation } from '../src/renderer/index.js'
import { createSvgRecorder, getTheme, getPadding, computeFacetGrids } from '../src/renderer/index.js'
import { CHART_COLORS } from '../src/types.js'
import { computeSankeyLayout } from '../src/renderer/charts-relation.js'
import { ganttHitTest } from '../src/renderer/charts-gantt.js'
import { waterfallSteps, minMaxDecimatePoints } from '../src/renderer/core.js'
import { allowExpectedConsoleWarning } from '../../../test/console-warning-guard.js'

// 两个用例刻意构造非法 options，断言开发态诊断后仍能安全更新/重绘
allowExpectedConsoleWarning([
  { kind: 'warn', test: /缺 data 的系列持续存在时/, message: /^\[EvChart\] options\.series\[0\]\.data 缺少必填字段/ },
  { kind: 'warn', test: /update 传入 __proto__ 自有键/, message: /^\[EvChart\] options\.title 应为 string/ },
])

// 本文件是健壮性回访回归：tooltip 转义、缺 data 系列、大数组极值、
// destroy 清理、gauge 边界、easing 回落、sankey nodeAlign。

let ctx

function mockCanvas() {
  const calls = new Map()
  const target = {
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
  }
  const ctxProxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (!calls.has(prop)) calls.set(prop, vi.fn())
      return calls.get(prop)
    },
  })
  ctxProxy.__calls = calls
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxProxy)
  return ctxProxy
}

const drawCount = () =>
  (ctx.__calls.get('clearRect')?.mock.calls.length ?? 0)
  + (ctx.__calls.get('fillRect')?.mock.calls.length ?? 0)
  + (ctx.__calls.get('fill')?.mock.calls.length ?? 0)
  + (ctx.__calls.get('stroke')?.mock.calls.length ?? 0)
  + (ctx.__calls.get('beginPath')?.mock.calls.length ?? 0)

const pendingFrames = new Set()

beforeEach(() => {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    const id = window.setTimeout(() => {
      pendingFrames.delete(id)
      cb(performance.now() + 1e9)
    }, 0)
    pendingFrames.add(id)
    return id
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    window.clearTimeout(id)
    pendingFrames.delete(id)
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return { left: 0, top: 0, right: 800, bottom: 400, width: 800, height: 400, x: 0, y: 0, toJSON: () => {} }
  })
  ctx = mockCanvas()
})

afterEach(() => {
  vi.restoreAllMocks()
  for (const id of pendingFrames) window.clearTimeout(id)
  pendingFrames.clear()
})

const flushRender = () => new Promise((r) => setTimeout(r, 40))

// jsdom 的 MouseEvent clientX 只读，VTU trigger 赋值会抛错：手动构造事件
const fireMove = (wrapper, x, y) =>
  wrapper.find('canvas').element.dispatchEvent(
    new MouseEvent('pointermove', { clientX: x, clientY: y, bubbles: true })
  )
// 收集命中链路抛进 window 的错误（jsdom 不把监听器异常回传给 dispatchEvent）
const captureWindowErrors = () => {
  const errors = []
  const onError = (e) => errors.push(e.error || e.message)
  window.addEventListener('error', onError)
  return { errors, done: () => window.removeEventListener('error', onError) }
}

describe('minOf / maxOf 循环归约', () => {
  it('大数据量不触发 RangeError（此前 Math.min(...arr) 约 10 万点即栈溢出）', () => {
    const big = Array.from({ length: 200001 }, (_, i) => i % 977)
    expect(minOf(big)).toBe(0)
    expect(maxOf(big)).toBe(976)
  })

  it('NaN 传播、空数组与额外常量语义与 Math.min/max 一致', () => {
    expect(minOf([3, NaN, 1])).toBeNaN()
    expect(maxOf([3, NaN, 1])).toBeNaN()
    expect(minOf([3, 1, 2])).toBe(1)
    expect(maxOf([3, 1, 2])).toBe(3)
    expect(minOf([], 5)).toBe(5)
    expect(maxOf([], -2)).toBe(-2)
    expect(minOf([])).toBe(Infinity)
    expect(maxOf([])).toBe(-Infinity)
    expect(minOf([4, 2], 0, 1)).toBe(0)
    expect(maxOf([1, 2], 9, 3)).toBe(9)
  })
})

describe('tooltip 默认模板转义', () => {
  it('类目名含 HTML 时进 tooltip 被转义，不产生真实节点', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'pie',
          animation: { enabled: false },
          pieData: [
            { name: '<img src=x onerror="alert(1)">', value: 60 },
            { name: '正常项', value: 40 },
          ],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    // jsdom 的 MouseEvent clientX 只读，VTU trigger 赋值会抛错：手动构造事件
    const fireMove = (x, y) => {
      wrapper.find('canvas').element.dispatchEvent(
        new MouseEvent('pointermove', { clientX: x, clientY: y, bubbles: true })
      )
    }
    // 饼图圆心必命中扇区，触发悬浮 tooltip
    fireMove(400, 200)
    await flushRender()
    const tip = wrapper.find('.ev-chart__tooltip')
    expect(tip.exists()).toBe(true)
    expect(tip.classes()).toContain('ec-tooltip')
    const html = tip.html()
    // 命中的正是恶意名扇区：原始 <img> 标签必须以文本形态出现（&lt;img），而非真实元素
    expect(html).toContain('&lt;img src=x')
    expect(html).not.toContain('<img src=x')
    wrapper.unmount()
  })
})

describe('series 缺 data 不再卡死更新链路', () => {
  it('缺 data 的系列持续存在时，其余数据更新仍能触发重绘', async () => {
    const broken = () => ({
      type: 'line',
      animation: { enabled: false },
      labels: ['一', '二'],
      series: [{ name: '缺数据' }, { name: '正常', data: [1, 2] }],
    })
    const wrapper = mount(EvChart, { props: { options: broken() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    await wrapper.setProps({ options: { ...broken() } })
    await flushRender()
    const before = drawCount()
    await wrapper.setProps({ options: { ...broken(), series: [{ name: '缺数据' }, { name: '正常', data: [3, 4] }] } })
    await flushRender()
    // 修复前：deep watch 回调在快照克隆处抛错，debouncedRender 永不再执行
    expect(drawCount()).toBeGreaterThan(before)
    wrapper.unmount()
  })
})

describe('缺 data 系列的命中链路不抛 TypeError', () => {
  const OPTIONS = (extra = {}) => ({
    type: 'line',
    animation: { enabled: false },
    labels: ['一', '二'],
    series: [{ name: '缺数据' }, { name: '正常', data: [5, 10] }],
    ...extra,
  })

  it('多系列命中路径：缺 data 系列不炸，tooltip 只列正常系列', async () => {
    const wrapper = mount(EvChart, { props: { options: OPTIONS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    const win = captureWindowErrors()
    fireMove(wrapper, 400, 200)
    await flushRender()
    win.done()
    // 修复前：缺 data 系列在 s.data[dataIndex] 处抛 TypeError，tooltip 永不出
    expect(win.errors).toEqual([])
    const tip = wrapper.find('.ev-chart__tooltip')
    expect(tip.exists()).toBe(true)
    expect(tip.text()).toContain('正常')
    expect(tip.text()).not.toContain('缺数据')
    wrapper.unmount()
  })

  it('showAllSeries 关闭时首列即缺 data：命中返回空且无 tooltip', async () => {
    const wrapper = mount(EvChart, {
      props: { options: OPTIONS({ tooltip: { showAllSeries: false } }) },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    const win = captureWindowErrors()
    fireMove(wrapper, 400, 200)
    await flushRender()
    win.done()
    expect(win.errors).toEqual([])
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(false)
    wrapper.unmount()
  })

  it('getDataExtent 跳过缺 data 系列（直接调用即抛/不抛可见）', () => {
    const wrapper = mount(EvChart, { props: { options: OPTIONS() }, attachTo: document.body })
    let extent
    expect(() => { extent = wrapper.vm.getDataExtent() }).not.toThrow()
    // 缺数据系列的缺失被跳过，极值只来自正常系列
    expect(extent).toEqual({ min: 5, max: 10 })
    wrapper.unmount()
  })
})

describe('highlightSeries 健壮性', () => {
  it('无 series 的图型（饼图）调用不抛错、不改隐藏集', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'pie',
          animation: { enabled: false },
          pieData: [{ name: '甲', value: 3 }, { name: '乙', value: 5 }],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(() => wrapper.vm.highlightSeries('不存在')).not.toThrow()
    expect(wrapper.vm.getHiddenSeries()).toEqual([])
    wrapper.unmount()
  })

  it('未命中 / 空名不隐藏任何系列；命中后只保留目标系列可见', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'line',
          animation: { enabled: false },
          labels: ['一', '二'],
          series: [{ name: 'A', data: [1, 2] }, { name: 'B', data: [2, 1] }],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    wrapper.vm.highlightSeries('不存在')
    expect(wrapper.vm.getHiddenSeries()).toEqual([])
    wrapper.vm.highlightSeries('')
    expect(wrapper.vm.getHiddenSeries()).toEqual([])
    wrapper.vm.highlightSeries('A')
    expect(wrapper.vm.getHiddenSeries()).toEqual(['B'])
    wrapper.vm.clearHighlight()
    expect(wrapper.vm.getHiddenSeries()).toEqual([])
    wrapper.unmount()
  })
})

describe('实例 destroy() 清理面', () => {
  it('重复调用与销毁后交互均不抛错', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'line',
          animation: { enabled: false },
          labels: ['一', '二'],
          series: [{ name: 'A', data: [1, 2] }],
          connectGroup: 'g1',
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(() => wrapper.vm.destroy()).not.toThrow()
    expect(() => wrapper.vm.destroy()).not.toThrow()
    expect(() => wrapper.find('canvas').element.dispatchEvent(
      new MouseEvent('pointermove', { clientX: 10, clientY: 10, bubbles: true })
    )).not.toThrow()
    window.dispatchEvent(new Event('pointerup'))
    wrapper.unmount()
  })

  it('销毁后清空画布；再改 options / 指针移动均不再重绘或弹 tooltip', async () => {
    const options = {
      type: 'line',
      animation: { enabled: false },
      labels: ['一', '二'],
      series: [{ name: 'A', data: [1, 2] }],
      tooltip: { show: true },
    }
    const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
    await nextTick()
    await flushRender()
    const canvas = wrapper.find('canvas').element
    expect(drawCount()).toBeGreaterThan(0)
    const before = drawCount()
    wrapper.vm.destroy()
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    await wrapper.setProps({ options: { ...options, title: '销毁后改标题' } })
    await flushRender()
    expect(drawCount()).toBe(before)
    expect(() => fireMove(wrapper, 20, 20)).not.toThrow()
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('gauge 边界', () => {
  it('number 简写与 max: 0 / 负区间均正常渲染', async () => {
    const cases = [
      { type: 'gauge', animation: { enabled: false }, gauge: 75 },
      { type: 'gauge', animation: { enabled: false }, gauge: { value: 0, max: 0 } },
      { type: 'gauge', animation: { enabled: false }, gauge: { min: -40, max: 0, value: -20 } },
    ]
    for (const options of cases) {
      const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
      await nextTick()
      await flushRender()
      expect(wrapper.find('.ev-chart__error').exists()).toBe(false)
      expect(wrapper.find('canvas.ev-chart__canvas').exists()).toBe(true)
      expect(drawCount()).toBeGreaterThan(0)
      wrapper.unmount()
      ctx.__calls.clear()
    }
  })
})

describe('未知 easing 名回落默认曲线', () => {
  it('拼写错误不再逐帧抛错', () => {
    const state = createAnimation({ enabled: true, duration: 300, easing: 'noSuchEasing' })
    state.startTime = Date.now() - 150
    expect(() => updateAnimation(state)).not.toThrow()
    expect(state.progress).toBeGreaterThan(0)
  })
})

describe('sankey nodeAlign（DESIGN §3.5）', () => {
  // A→B→C 与 A→D：C 深度 2、D 深度 1（汇点）
  const DATA = () => ({
    nodes: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }],
    links: [
      { source: 'A', target: 'B', value: 10 },
      { source: 'B', target: 'C', value: 10 },
      { source: 'A', target: 'D', value: 5 },
    ],
  })
  const THEME = {
    colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#E8684A'],
    backgroundColor: '#ffffff',
    textColor: '#111827',
    textColorSecondary: '#6b7280',
  }
  const PLOT = { x: 0, y: 0, width: 800, height: 400 }
  const colOf = (layout, name) => layout.nodes.find((n) => n.name === name).col

  it('默认 justify：末端汇点右移到末列贴右缘', () => {
    const layout = computeSankeyLayout(PLOT, { sankeyData: DATA() }, THEME, new Set())
    expect(colOf(layout, 'C')).toBe(2)
    expect(colOf(layout, 'D')).toBe(2)
    expect(colOf(layout, 'A')).toBe(0)
  })

  it('left：汇点保持原始拓扑深度', () => {
    const layout = computeSankeyLayout(PLOT, { sankeyData: DATA(), sankey: { nodeAlign: 'left' } }, THEME, new Set())
    expect(colOf(layout, 'C')).toBe(2)
    expect(colOf(layout, 'D')).toBe(1)
  })

  it('布局不回写用户传入的 nodes（value 缺省汇总进局部 Map）', () => {
    const data = DATA()
    computeSankeyLayout(PLOT, { sankeyData: data }, THEME, new Set())
    expect(data.nodes.every((n) => n.value === undefined)).toBe(true)
  })
})

describe('waterfallSteps 共享口径', () => {  it('增量累计、合计列重置、缺失值标记三处消费同一份', () => {
    const steps = waterfallSteps([10, -4, null, 20], [3])
    expect(steps[0]).toEqual({ value: 10, from: 0, to: 10, isTotal: false, missing: false })
    expect(steps[1]).toEqual({ value: -4, from: 10, to: 6, isTotal: false, missing: false })
    expect(steps[2].missing).toBe(true)
    expect(steps[2].from).toBe(6)
    expect(steps[2].to).toBe(6)
    expect(steps[3]).toEqual({ value: 20, from: 0, to: 20, isTotal: true, missing: false })
  })
})

describe('minMaxDecimatePoints（DESIGN §16）', () => {
  const px = (x, y) => [x, y]

  it('列内保首/末/最小/最大，输出 x 单调且索引映射保留', () => {
    // 一列内：首 5、谷 1、峰 9、末 3 —— 四个代表点都要在
    const points = [px(0, 5), px(1, 4), px(2, 1), px(3, 9), px(4, 3)]
    const out = minMaxDecimatePoints(points, 1)
    expect(out.map((e) => e.i)).toEqual([0, 2, 3, 4])
    expect(out.map((e) => e.p[1])).toEqual([5, 1, 9, 3])
  })

  it('整列缺失保留段断标记，不跨缺口连线', () => {
    const points = [px(0, 1), px(1, 2), null, null, px(4, 5), px(5, 1)]
    const out = minMaxDecimatePoints(points, 3)
    // 中列全缺：第一段与第二段之间必须有 null 断段标记
    const gapIdx = out.findIndex((e) => e.p === null)
    expect(gapIdx).toBeGreaterThan(-1)
    expect(out[0].i).toBe(0)
    expect(out[out.length - 1].i).toBe(5)
    // 除断段标记外 x 单调递增
    const coords = out.filter((e) => e.p).map((e) => e.p[0])
    expect(coords).toEqual([...coords].sort((a, b) => a - b))
  })

  it('峰谷保留：正弦数据抽稀后极值仍在输出中', () => {
    const n = 6000
    const points = Array.from({ length: n }, (_, i) => px(i, 100 + 80 * Math.sin(i / 25)))
    const out = minMaxDecimatePoints(points, 700)
    expect(out.length).toBeLessThan(700 * 4 + 10)
    const ys = out.map((e) => e.p[1])
    expect(Math.min(...ys)).toBeLessThanOrEqual(100 + 80 * Math.sin(25 * Math.PI * 0) + 1)
    // 全局最小值点必须保留
    let minI = 0
    for (let i = 1; i < n; i++) if (points[i][1] < points[minI][1]) minI = i
    expect(out.some((e) => e.i === minI)).toBe(true)
    // 全局最大值点必须保留
    let maxI = 0
    for (let i = 1; i < n; i++) if (points[i][1] > points[maxI][1]) maxI = i
    expect(out.some((e) => e.i === maxI)).toBe(true)
  })
})

describe('大数据折线渲染（抽稀生效）', () => {
  it('6000 点折线绘制调用被压到像素列量级，且不进错误态', async () => {
    const points = Array.from({ length: 6000 }, (_, i) => 50 + 40 * Math.sin(i / 30))
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'line',
          animation: { enabled: false },
          labels: points.map((_, i) => String(i)),
          series: [{ name: '高频', data: points }],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(wrapper.find('.ev-chart__error').exists()).toBe(false)
    expect(wrapper.find('canvas.ev-chart__canvas').exists()).toBe(true)
    const lineTo = ctx.__calls.get('lineTo')?.mock.calls.length ?? 0
    // 未抽稀时约 6000+ lineTo；抽稀后 ≤ 4×像素列（约 730 列）
    expect(lineTo).toBeGreaterThan(0)
    expect(lineTo).toBeLessThan(4000)
    wrapper.unmount()
  })
})

describe('bin 直方图大样本不展开数组', () => {
  it('20 万样本渲染不抛 RangeError（此前 push(...arr) 展开即栈溢出）', async () => {
    const big = Array.from({ length: 200001 }, (_, i) => (i % 977) + 1)
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'bin',
          animation: { enabled: false },
          series: [{ name: '样本', data: big }],
          binConfig: { binCount: 8 },
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    // 修复前：computeBins 与 getPadding 的 bin 分支都在 push 展开处抛 RangeError，
    // 图表进错误态（.ev-chart__error）；修复后正常出画布
    expect(wrapper.find('.ev-chart__error').exists()).toBe(false)
    expect(wrapper.find('canvas.ev-chart__canvas').exists()).toBe(true)
    expect(drawCount()).toBeGreaterThan(0)
    wrapper.unmount()
  })
})

describe('平滑堆叠面积基线回程（回归——逐点直线留白）', () => {
    const OPTS = () => ({
      type: 'area',
      animation: { enabled: false },
      smooth: true,
      labels: ['一', '二', '三', '四'],
      series: [
        { name: 'A', data: [4, 1, 5, 2] },
        { name: 'B', data: [2, 3, 1, 4] },
      ],
      stackAreas: true,
    })
    it('叠在真基线上的带：回程复用平滑插值（lineTo 后接 bezier）', async () => {
      const log = []
      const fns = new Map()
      const orderedCtx = new Proxy({
        measureText: () => ({ width: 10 }),
        createLinearGradient: () => ({ addColorStop: () => {} }),
        createRadialGradient: () => ({ addColorStop: () => {} }),
      }, {
        get(obj, prop) {
          if (prop in obj) return obj[prop]
          if (!fns.has(prop)) {
            fns.set(prop, vi.fn((...args) => { log.push([prop, args[0], args[1]]) }))
          }
          return fns.get(prop)
        },
      })
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(orderedCtx)
      const wrapper = mount(EvChart, { props: { options: OPTS() }, attachTo: document.body })
      await nextTick()
      await flushRender()
      // 只认 moveTo→closePath 填充组。修复态：叠在真基线上的带回程 = lineTo 后接 bezier 链
      // （基线与上缘同一条单调三次插值）。底层带基线是平地（单直线，合法）；
      // 描边路径无 closePath，其贝塞尔链不参与分组。回归态（逐点 lineTo）全图无该相邻。
      let cur = []
      let smoothFills = 0
      let returnSmoothed = false
      const finish = () => {
        if (cur.length <= 2) { cur = []; return }
        const closeIdx = cur.findIndex(([op]) => op === 'closePath')
        if (closeIdx === -1) { cur = []; return }
        const firstBezier = cur.findIndex(([op]) => op === 'bezierCurveTo')
        if (firstBezier !== -1) {
          smoothFills++
          for (let k = firstBezier + 1; k < closeIdx - 1; k++) {
            if (cur[k][0] === 'lineTo' && cur[k + 1][0] === 'bezierCurveTo') { returnSmoothed = true; break }
          }
        }
        cur = []
      }
      for (const [op, a, b] of log) {
        if (op === 'moveTo') finish()
        cur.push([op, a, b])
        if (op === 'closePath') finish()
      }
      expect(smoothFills, '平滑堆叠面积应有带 bezier 的填充组').toBeGreaterThan(0)
      expect(returnSmoothed, '叠在真基线上的带：回程应复用平滑插值（lineTo 后接 bezier），逐点 lineTo 即带间留白回归').toBe(true)
      vi.restoreAllMocks()
      wrapper.unmount()
    })
  })


describe('堆叠面积 null 断段基线', () => {
  // B 系列前置 null：段首原始索引是 1（不是 0），基线应为 A[1]
  const OPTS = () => ({
    type: 'area',
    animation: { enabled: false },
    labels: ['一', '二', '三'],
    series: [
      { name: 'A', data: [1, 2, 3] },
      { name: 'B', data: [null, 4, 5] },
    ],
    stackAreas: true,
  })

  it('渲染 + exportSVG 不炸，路径坐标不含 NaN', async () => {
    const wrapper = mount(EvChart, { props: { options: OPTS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    expect(wrapper.find('.ev-chart__error').exists()).toBe(false)
    const svg = wrapper.vm.exportSVG()
    expect(svg).toContain('<path')
    expect(svg).not.toContain('NaN')
    wrapper.unmount()
  })

  it('断段起点锚在段首逐点基线：面积路径首 moveTo 与回程末 lineTo 闭合', async () => {
    // moveTo/lineTo 的时序在分方法的 mock.calls 里丢失：换有序日志的 ctx 代理
    const log = []
    const fns = new Map()
    const orderedCtx = new Proxy({
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    }, {
      get(obj, prop) {
        if (prop in obj) return obj[prop]
        if (prop === '__log') return log
        if (!fns.has(prop)) {
          fns.set(prop, vi.fn((...args) => { log.push([prop, args[0], args[1]]) }))
        }
        return fns.get(prop)
      },
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(orderedCtx)
    const wrapper = mount(EvChart, { props: { options: OPTS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    // 闭合路径（面积填充）的几何契约：首 moveTo 与回程末 lineTo 同 x 时必同 y。
    // 修复前 baseValue 恒用索引 0（基线取 A[0]=1），回程按段首原始索引（A[1]=2），
    // B 系列断段多边形同 x 两个 y 不闭合
    let cur = []
    let checked = 0
    const finishGroup = () => {
      if (cur.length > 2) {
        const [op0, mx, my] = cur[0]
        const [opN, lx, ly] = cur[cur.length - 1]
        if (op0 === 'moveTo' && opN === 'lineTo' && lx === mx) {
          expect(ly).toBe(my)
          checked++
        }
      }
      cur = []
    }
    for (const entry of log) {
      const prop = entry[0]
      if (prop === 'moveTo' || prop === 'lineTo') cur.push(entry)
      else if (prop === 'closePath') finishGroup()
      else if (prop === 'beginPath') cur = []
    }
    expect(checked).toBeGreaterThan(0)
    wrapper.unmount()
  })
})

describe('setSpec 清空命中缓存', () => {
  it('setSpec 换数据后 padding 缓存同步失效，不残留旧布局的命中区', async () => {
    // markRaw 模拟生产里非响应式普通 options：deep watch 不会兜底清缓存，
    // 只能靠 setSpec 自己失效（VTU 直传的普通对象会被包成 reactive，测不出本 bug）
    const wrapper = mount(EvChart, {
      props: {
        options: markRaw({
          type: 'horizontal-bar',
          animation: { enabled: false },
          labels: ['A', 'B'],
          series: [{ name: '系列', data: [5, 8] }],
        }),
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    // 短分类名：绘图区左缘约 40，x=90 在绘图区内，命中第一个类目
    fireMove(wrapper, 90, 300)
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(true)
    // setSpec 换成超宽分类名：绘图区左缘实测推到约 134，x=90 落在图区外
    wrapper.vm.setSpec({
      type: 'horizontal-bar',
      animation: { enabled: false },
      labels: ['特别长的分类名称甲', '特别长的分类名称乙'],
      series: [{ name: '系列', data: [5, 8] },
      ],
    })
    await flushRender()
    fireMove(wrapper, 90, 300)
    await flushRender()
    // 修复前：padding 缓存按 options 引用键控且 setSpec 不清空，仍按 40px 左缘命中，
    // tooltip 残留旧数据；修复后必须重算 padding，图区外不再命中
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('静默边界改空态占位', () => {
  it('饼图全 0 不再留白画布，进空态', async () => {
    const wrapper = mount(EvChart, {
      props: { options: { type: 'pie', animation: { enabled: false }, pieData: [{ name: '甲', value: 0 }, { name: '乙', value: 0 }] } },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(wrapper.find('.ev-chart__empty').exists()).toBe(true)
    expect(wrapper.find('canvas').exists()).toBe(false)
    wrapper.unmount()
  })

  it('韦恩超 3 集合（无闭合解）进空态', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'venn',
          animation: { enabled: false },
          vennData: [
            { name: '甲', value: 10 }, { name: '乙', value: 10 },
            { name: '丙', value: 10 }, { name: '丁', value: 10 },
          ],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(wrapper.find('.ev-chart__empty').exists()).toBe(true)
    wrapper.unmount()
  })

  it('散点含 NaN 值仍正常渲染（量程过滤非有限值）', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'scatter',
          animation: { enabled: false },
          scatterData: [{ x: 1, y: NaN }, { x: 2, y: 5 }, { x: 3, y: 8 }],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(wrapper.find('.ev-chart__error').exists()).toBe(false)
    expect(wrapper.find('canvas.ev-chart__canvas').exists()).toBe(true)
    expect(drawCount()).toBeGreaterThan(0)
    wrapper.unmount()
  })
})

describe('键盘巡历（DESIGN §13.7 期 1–2）', () => {
  const BAR_OPTIONS = () => ({
    type: 'bar',
    animation: { enabled: false },
    labels: ['一', '二', '三', '四'],
    series: [{ name: '销量', data: [10, 40, 25, 60] }],
  })
  const press = (wrapper, key) => {
    wrapper.find('canvas').element.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    )
  }

  it('画布可聚焦，方向键步进悬浮且 tooltip / 播报跟随', async () => {
    const wrapper = mount(EvChart, { props: { options: BAR_OPTIONS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    expect(wrapper.find('canvas').attributes('tabindex')).toBe('0')
    press(wrapper, 'ArrowRight')
    await flushRender()
    const tip = wrapper.find('.ev-chart__tooltip')
    expect(tip.exists()).toBe(true)
    expect(tip.find('.ev-chart__tooltip-title').text()).toBe('一')
    expect(wrapper.find('.ev-chart__sr-only').text()).toContain('销量')
    press(wrapper, 'ArrowRight')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('二')
    press(wrapper, 'End')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('四')
    press(wrapper, 'Home')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('一')
    wrapper.unmount()
  })

  it('方向键步进两次，aria-live 播报跟随每次索引变化', async () => {
    const wrapper = mount(EvChart, { props: { options: BAR_OPTIONS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    press(wrapper, 'ArrowRight')
    await flushRender()
    expect(wrapper.find('.ev-chart__sr-only').text()).toContain('销量: 10')
    press(wrapper, 'ArrowRight')
    await flushRender()
    // 修复前：播报锁在「从无到有」分支，第二次步进后读屏仍收旧值
    expect(wrapper.find('.ev-chart__sr-only').text()).toContain('销量: 40')
    expect(wrapper.find('.ev-chart__sr-only').text()).not.toContain('10')
    wrapper.unmount()
  })

  it('横向条形图 ↑/↓ 步进', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: { ...BAR_OPTIONS(), type: 'horizontal-bar' },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    press(wrapper, 'ArrowUp')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('一')
    press(wrapper, 'ArrowUp')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('二')
    wrapper.unmount()
  })

  it('焦点离开清空悬浮态', async () => {
    const wrapper = mount(EvChart, { props: { options: BAR_OPTIONS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    press(wrapper, 'ArrowRight')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(true)
    wrapper.find('canvas').element.dispatchEvent(new Event('focusout', { bubbles: false }))
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(false)
    wrapper.unmount()
  })

  it('Enter 在巡历落点触发 click（与指针同一事件载荷）', async () => {
    const wrapper = mount(EvChart, { props: { options: BAR_OPTIONS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    press(wrapper, 'ArrowRight')
    await flushRender()
    press(wrapper, 'Enter')
    await flushRender()
    const clicks = wrapper.emitted('click')
    expect(clicks).toBeTruthy()
    const payload = clicks[0][0]
    expect(payload.dataIndex).toBe(0)
    expect(payload.name).toBe('一')
    expect(payload.seriesName).toBe('销量')
    // 未巡历时 Enter 不触发
    const wrapper2 = mount(EvChart, { props: { options: BAR_OPTIONS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    press(wrapper2, 'Enter')
    expect(wrapper2.emitted('click')).toBeFalsy()
    wrapper.unmount()
    wrapper2.unmount()
  })

  it('dataZoom 缩窗下步进走切片 labels：逐格推进不丢悬浮，Home/End 对应窗口首末', async () => {
    // 10 类目开 40–70 窗口：切片为 五/六/七 3 类，巡历 count 必须取切片口径
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'bar',
          animation: { enabled: false },
          labels: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'],
          series: [{ name: '销量', data: [10, 42, 35, 60, 25, 80, 55, 30, 70, 45] }],
          dataZoom: { enabled: true, start: 40, end: 70 },
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    // 修复前：坐标按全量 10 类合成，第 2 步起落点留在「五」，越过窗口末端还会回跳
    press(wrapper, 'ArrowRight')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('五')
    press(wrapper, 'ArrowRight')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('六')
    press(wrapper, 'ArrowRight')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('七')
    // 窗口末端继续步进：保持末格悬浮，不回跳也不丢
    press(wrapper, 'ArrowRight')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('七')
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(true)
    press(wrapper, 'End')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('七')
    press(wrapper, 'Home')
    await flushRender()
    expect(wrapper.find('.ev-chart__tooltip-title').text()).toBe('五')
    wrapper.unmount()
  })
})

describe('exportSVG 旋转文本保真', () => {
  it('旋转上下文的 text 带 transform 矩阵，无旋转的不带', () => {
    const real = { measureText: () => ({ width: 10 }) }
    const recorder = createSvgRecorder(real)
    recorder.ctx.translate(100, 50)
    recorder.ctx.rotate(-Math.PI / 2)
    recorder.ctx.fillText('维度', 0, 0)
    const svg = recorder.toSvg(800, 400, '#ffffff')
    expect(svg).toContain('维度')
    expect(svg).toContain('transform="matrix(')

    const plain = createSvgRecorder({ measureText: () => ({ width: 10 }) })
    plain.ctx.fillText('横排', 10, 10)
    const svg2 = plain.toSvg(800, 400, '#ffffff')
    expect(svg2).toContain('横排')
    expect(svg2).not.toContain('transform=')
  })
})

describe('ganttHitTest 预计算布局契约', () => {
  it('传入布局直接命中，不再内部重算', () => {
    const layout = {
      rows: [{ name: '任务A', color: '#000', start: '2026-01-01', end: '2026-01-05', progress: 0.5, isMilestone: false }],
      rowH: 40,
    }
    const plot = { x: 0, y: 0, width: 800, height: 400 }
    const hit = ganttHitTest(10, 10, plot, {}, { colors: [] }, new Set(), layout)
    expect(hit.index).toBe(0)
    expect(hit.params.name).toBe('任务A')
    expect(hit.params.extra.progress).toBe(0.5)
  })
})

describe('原型链污染防护（update / setSpec / getSpec）', () => {
  it('update 传入 __proto__ 自有键不替换 options 原型（不可信 JSON 场景）', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'line',
          animation: { enabled: false },
          labels: ['a'],
          series: [{ name: 's', data: [1] }],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    // JSON.parse 会把 "__proto__" 生成为自有数据键（对象字面量则不会），模拟宿主透传不可信 JSON
    const poisoned = JSON.parse('{"title":{"show":true},"__proto__":{"polluted":true}}')
    wrapper.vm.update(poisoned)
    await flushRender()
    const opts = wrapper.vm.getOption()
    expect(opts.title).toEqual({ show: true })
    expect(Object.getPrototypeOf(opts)).toBe(Object.prototype)
    expect(opts.polluted).toBeUndefined()
    wrapper.unmount()
  })

  it('setSpec/getSpec 往返丢弃 __proto__ 键，克隆对象原型不被替换', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'line',
          animation: { enabled: false },
          labels: ['a'],
          series: [{ name: 's', data: [1] }],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    wrapper.vm.setSpec(JSON.parse('{"type":"line","labels":["b"],"series":[{"name":"s","data":[2]}],"__proto__":{"polluted":true}}'))
    await flushRender()
    const spec = wrapper.vm.getSpec()
    expect(spec.labels).toEqual(['b'])
    expect(Object.getPrototypeOf(spec)).toBe(Object.prototype)
    expect(spec.polluted).toBeUndefined()
    wrapper.unmount()
  })
})

describe('dataZoom 图导出剔除滑块', () => {
  it('exportSVG 产物不含滑块特征（遮罩底/窗口底），只保留切片后内容', async () => {
    const theme = getTheme(false)
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'line',
          animation: { enabled: false },
          labels: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'],
          series: [{ name: '营收', data: [10, 42, 35, 60, 25, 80, 55, 30, 70, 45] }],
          dataZoom: { enabled: true, start: 40, end: 70 },
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(wrapper.vm.getDataZoomRange()).toEqual({ start: 40, end: 70 })
    const svg = wrapper.vm.exportSVG()
    expect(svg).toContain('<path')
    // 滑块特征取自 renderer/dataZoom.js：遮罩 fill = 背景色+"aa"，
    // 窗口 fill = 准线色改成 0.12 透明度；导出无需交互件，修复前会混进产物
    expect(svg).not.toContain(`${theme.backgroundColor}aa`)
    expect(svg).not.toContain('0.12)')
    wrapper.unmount()
  })
})

describe('脏数据 NaN 容错（命中/渲染）', () => {
  // 有序日志 ctx：方法调用与样式赋值按序记账（手法同堆叠面积断段用例）
  const orderedCtxOf = (log) => {
    const fns = new Map()
    return new Proxy({
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    }, {
      get(obj, prop) {
        if (prop in obj) return obj[prop]
        if (!fns.has(prop)) {
          fns.set(prop, vi.fn((...args) => { log.push([prop, args[0], args[1]]) }))
        }
        return fns.get(prop)
      },
      set(obj, prop, value) {
        log.push([`set:${String(prop)}`, value])
        return true
      },
    })
  }

  it('箱线离群点含 NaN：量程过滤后悬浮仍正常命中', async () => {
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'boxplot',
          animation: { enabled: false },
          boxData: [
            { label: '甲', min: 10, q1: 20, median: 30, q3: 40, max: 50, outliers: [5, NaN, 60] },
            { label: '乙', min: 15, q1: 25, median: 35, q3: 45, max: 55 },
          ],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    // 修复前：NaN 随 outliers 进极值，量程为 NaN，箱体几何全部画在 NaN 坐标上（图表不可见）
    const fillRects = ctx.__calls.get('fillRect')?.mock.calls ?? []
    expect(fillRects.length).toBeGreaterThan(0)
    expect(fillRects.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).toBe(true)
    fireMove(wrapper, 250, 200)
    await flushRender()
    const tip = wrapper.find('.ev-chart__tooltip')
    expect(tip.exists()).toBe(true)
    expect(tip.find('.ev-chart__tooltip-title').text()).toContain('甲')
    wrapper.unmount()
  })

  it('热力值含 NaN：valueRange 保持有效，单元格 fillStyle 全部落到色阶', async () => {
    const log = []
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(orderedCtxOf(log))
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'heatmap',
          animation: { enabled: false },
          heatmapData: [
            { x: '周一', y: '上午', value: 5 },
            { x: '周二', y: '上午', value: NaN },
            { x: '周三', y: '下午', value: 10 },
          ],
        },
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    const fills = log.filter((e) => e[0] === 'set:fillStyle').map((e) => e[1])
    // 修复前：NaN 极值使配色比例失效，fillStyle 拿到 undefined（像素沿用上一帧）
    expect(fills).not.toContain(undefined)
    const scale = CHART_COLORS.heatmapScale
    // 最小值 5 → 色阶首格，最大值 10 → 末格；NaN 格回落首格
    expect(fills).toContain(scale[0])
    expect(fills).toContain(scale[scale.length - 1])
    wrapper.unmount()
  })
})

describe('分面散点渲染/命中取色一致', () => {
  const FACET_OPTIONS = () => ({
    type: 'scatter',
    facet: true,
    animation: { enabled: false },
    // 「线下」格内局部序号 0/1，全量序号 2/3——两种口径取色不同，正好区分
    scatterData: [
      { x: 10, y: 32, label: 'A项目', group: '线上' },
      { x: 30, y: 48, label: 'B项目', group: '线上' },
      { x: 50, y: 60, label: 'C项目', group: '线下' },
      { x: 70, y: 90, label: 'D项目', group: '线下' },
    ],
  })

  it('格内点按全量序号取色：渲染 stroke 与 tooltip 色块同色', async () => {
    const log = []
    const fns = new Map()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    }, {
      get(obj, prop) {
        if (prop in obj) return obj[prop]
        if (!fns.has(prop)) {
          fns.set(prop, vi.fn((...args) => { log.push([prop, args[0], args[1]]) }))
        }
        return fns.get(prop)
      },
      set(obj, prop, value) {
        log.push([`set:${String(prop)}`, value])
        return true
      },
    }))
    const wrapper = mount(EvChart, { props: { options: FACET_OPTIONS() }, attachTo: document.body })
    await nextTick()
    await flushRender()
    // 命中坐标用渲染同一份分面几何合成：悬浮 C项目（全量序号 2）
    const padding = getPadding(FACET_OPTIONS(), 800)
    const plotArea = {
      x: padding.left,
      y: padding.top,
      width: 800 - padding.left - padding.right,
      height: 400 - padding.top - padding.bottom,
    }
    const grid = computeFacetGrids(FACET_OPTIONS().scatterData, plotArea, {})
    const facet = grid.facets.find((f) => f.name === '线下')
    fireMove(wrapper, facet.toX(50), facet.toY(60))
    await flushRender()
    const expected = getTheme(false).colors[2]
    // 修复前渲染按格内局部序号取 colors[0]，命中侧按全量序号取 colors[2]，色块对不上
    expect(log).toContainEqual(['set:strokeStyle', expected])
    const tip = wrapper.find('.ev-chart__tooltip')
    expect(tip.exists()).toBe(true)
    const dot = tip.find('.ev-chart__tooltip-dot')
    expect(dot.exists()).toBe(true)
    expect(dot.attributes('style')).toContain(`background: ${expected}`)
    wrapper.unmount()
  })
})

// 堆叠缺值镜像回归（二审 P1 修复）：基线回程复用下层带上缘的实际几何——
// 共享索引对上，上层带基线命令必须与下层带上缘命令互为镜像（控制点对调、端点互换）。
// 缺值断段的索引对走 lineTo 直连（下层带缺席），不在比对范围。
describe('堆叠缺值基线镜像', () => {
  const render = async (A, B, labels) => {
    const log = []
    const fns = new Map()
    const orderedCtx = new Proxy({
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    }, {
      get(obj, prop) {
        if (prop in obj) return obj[prop]
        if (!fns.has(prop)) fns.set(prop, vi.fn((...args) => { log.push([prop, ...args]) }))
        return fns.get(prop)
      },
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(orderedCtx)
    const series = B ? [{ name: 'A', data: A }, { name: 'B', data: B }] : [{ name: 'A', data: A }]
    const wrapper = mount(EvChart, {
      props: { options: { type: 'area', stackAreas: true, smooth: true, animation: { enabled: false }, labels, series } },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    wrapper.unmount()
    return log
  }
  const fillGroups = (log) => {
    const groups = []
    let cur = null
    for (const op of log) {
      if (op[0] === 'moveTo') { cur = [op]; continue }
      if (!cur) continue
      cur.push(op)
      if (op[0] === 'closePath') { groups.push(cur); cur = null }
    }
    return groups.filter(g => g.some(op => op[0] === 'bezierCurveTo'))
  }
  const parseSeg = (group) => {
    const fb = group.findIndex(op => op[0] === 'bezierCurveTo')
    if (fb === -1) return null
    let t = fb
    const top = []
    while (group[t] && group[t][0] === 'bezierCurveTo') { top.push(group[t]); t++ }
    return { rise: group[fb - 1], top, drop: group[t], base: group.slice(t + 1, group.length - 1) }
  }
  const topEdges = (groups) => {
    const list = []
    for (const g of groups) {
      const parsed = parseSeg(g)
      if (!parsed) continue
      let p0 = [parsed.rise[1], parsed.rise[2]]
      for (const c of parsed.top) {
        list.push({ x0: p0[0], y0: p0[1], cmd: [c[1], c[2], c[3], c[4], c[5], c[6]] })
        p0 = [c[5], c[6]]
      }
    }
    return list
  }
  const baseBeziers = (groups) => {
    const list = []
    for (const g of groups) {
      const parsed = parseSeg(g)
      if (!parsed) continue
      for (const c of parsed.base) if (c[0] === 'bezierCurveTo') list.push(c)
    }
    return list
  }
  const check = async (A, B, labels) => {
    const logA = await render(A, null, labels)
    const kA = fillGroups(logA).length
    const log = await render(A, B, labels)
    const groups = fillGroups(log)
    const TA = topEdges(groups.slice(0, kA))
    const TB = baseBeziers(groups.slice(kA))
    const byX0 = new Map(TA.map(e => [e.x0, e]))
    let unmatched = 0
    let mismatched = 0
    for (const tb of TB) {
      const e = byX0.get(tb[5])
      if (!e) { unmatched++; continue }
      const m = [e.cmd[2], e.cmd[3], e.cmd[0], e.cmd[1], e.x0, e.y0]
      const args = tb.slice(1)
      if (!args.every((v, i) => Math.abs(v - m[i]) < 1e-6)) mismatched++
    }
    expect(TB.length, '上层带基线应存在镜像贝塞尔').toBeGreaterThan(0)
    expect(unmatched, '基线贝塞尔终点必须对应下层带上缘的某条边').toBe(0)
    expect(mismatched, '基线命令与下层带上缘命令应互为镜像').toBe(0)
  }
  it('下层中段缺值：共享索引对逐边镜像', async () => {
    await check([4, 1, null, 5, 2, 3], [2, 3, 1, 4, 2, 3], ['一', '二', '三', '四', '五', '六'])
  })
  it('上层中段缺值：有下层边的索引对逐边镜像（断段空档不画）', async () => {
    await check([4, 1, 5, 2, 3, 4], [2, 3, null, 4, 2, 3], ['一', '二', '三', '四', '五', '六'])
  })
})
