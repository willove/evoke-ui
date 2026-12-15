// 非直角系图型键盘巡历：几何落点表 + 真实组件步进（tooltip / aria-live / Enter click / 焦点离开清态）
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'
import { computeKeyNavTargets, getTheme } from '../src/renderer/index.js'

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

beforeEach(() => {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    setTimeout(() => cb(performance.now() + 1e9), 0)
    return 1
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
})

const flush = () => new Promise((r) => setTimeout(r, 40))
const press = (wrapper, key) => {
  wrapper.find('canvas').element.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  )
}
const tipTitle = (wrapper) => wrapper.find('.ev-chart__tooltip-title').text()

const SANK_D = {
  nodes: [{ name: '搜索' }, { name: '直访' }, { name: '成交' }],
  links: [{ source: '搜索', target: '成交', value: 3 }, { source: '直访', target: '成交', value: 2 }],
}
const REL_D = {
  nodes: [{ name: '华东' }, { name: '华南' }, { name: '华北' }],
  links: [
    { source: '华东', target: '华南', value: 4 },
    { source: '华东', target: '华北', value: 2 },
    { source: '华南', target: '华北', value: 1 },
  ],
}

const CASES = [
  ['pie', { type: 'pie', pieData: [{ name: '甲', value: 50 }, { name: '乙', value: 30 }, { name: '丙', value: 20 }] }, 3],
  ['doughnut', { type: 'doughnut', pieData: [{ name: '甲', value: 50 }, { name: '乙', value: 30 }, { name: '丙', value: 20 }] }, 3],
  ['rose', { type: 'rose', pieData: [{ name: '甲', value: 50 }, { name: '乙', value: 30 }, { name: '丙', value: 20 }] }, 3],
  ['radar', { type: 'radar', radarIndicators: [{ name: '速度', max: 100 }, { name: '力量', max: 100 }, { name: '耐力', max: 100 }], radarSeries: [{ name: '选手', data: [80, 60, 70] }] }, 3],
  ['scatter', { type: 'scatter', scatterData: [{ x: 1, y: 10 }, { x: 2, y: 30 }, { x: 3, y: 20 }] }, 3],
  ['scatter-facet', { type: 'scatter', facet: true, scatterData: [{ group: 'A', x: 1, y: 10 }, { group: 'A', x: 2, y: 20 }, { group: 'B', x: 1, y: 15 }, { group: 'B', x: 2, y: 25 }] }, 4],
  ['scatter-matrix', { type: 'scatter-matrix', matrixFields: ['a', 'b'], matrixData: [{ label: 'P1', a: 1, b: 2 }, { label: 'P2', a: 3, b: 5 }, { label: 'P3', a: 4, b: 1 }] }, 6],
  ['funnel', { type: 'funnel', funnelData: [{ label: '访问', value: 100 }, { label: '注册', value: 60 }, { label: '下单', value: 20 }] }, 3],
  ['gauge', { type: 'gauge', gauge: { value: 60, max: 100 } }, 1],
  ['heatmap', { type: 'heatmap', heatmapData: [{ x: '周一', y: '上午', value: 5 }, { x: '周二', y: '下午', value: 8 }] }, 2],
  ['calendar-heatmap', { type: 'calendar-heatmap', calendarData: [
    { date: '2025-01-01', value: 3 }, { date: '2025-01-02', value: 8 }, { date: '2025-01-03', value: 0 },
  ] }, 3],
  ['candle', { type: 'candle', candleData: [
    { label: '一', open: 10, close: 12, high: 15, low: 9 },
    { label: '二', open: 12, close: 9, high: 13, low: 8 },
  ] }, 2],
  ['bin', { type: 'bin', series: [{ name: '样本', data: [1, 2, 3, 4, 5, 6, 7, 8] }], binConfig: { binCount: 4 } }, 4],
  ['bullet', { type: 'bullet', bulletData: [{ name: '营收', value: 270, target: 300 }, { name: '利润', value: 80, target: 100 }] }, 2],
  ['treemap', { type: 'treemap', treemapData: [{ name: '甲', children: [{ name: '甲一', value: 40 }, { name: '甲二', value: 60 }] }, { name: '乙', value: 100 }] }, 4],
  ['sparkline', { type: 'sparkline', labels: ['一', '二', '三'], series: [{ name: 'A', data: [1, 4, 2] }] }, 3],
  ['boxplot', { type: 'boxplot', boxData: [
    { label: '甲', min: 10, q1: 20, median: 30, q3: 40, max: 50 },
    { label: '乙', min: 15, q1: 25, median: 35, q3: 45, max: 55 },
  ] }, 2],
  ['sunburst', { type: 'sunburst', sunburstData: [
    { name: '自有', children: [{ name: '启动', value: 540 }, { name: '官网', value: 260 }] },
    { name: '付费', children: [{ name: '信息流', value: 380 }, { name: '搜索', value: 220 }] },
  ] }, 6],
  ['sankey', { type: 'sankey', sankeyData: SANK_D }, 5],
  ['venn', { type: 'venn', vennData: [
    { name: 'A', value: 300 }, { name: 'B', value: 200 }, { name: 'A∩B', sets: ['A', 'B'], value: 80 },
  ] }, 3],
  ['chord', { type: 'chord', chordData: REL_D }, 6],
  ['arc', { type: 'arc', arcData: REL_D }, 6],
  ['arc-circular', { type: 'arc', arcCircular: true, arcData: REL_D }, 6],
  ['gantt', { type: 'gantt', ganttData: [
    { name: '需求', start: '2026-01-01', end: '2026-01-10', progress: 1 },
    { name: '设计', start: '2026-01-12', end: '2026-01-25', progress: 0.6 },
  ] }, 2],
]

describe('computeKeyNavTargets：几何落点与命中同源', () => {
  const THEME = getTheme(false, undefined)
  const PLOT = { x: 24, y: 30, width: 752, height: 340 }

  it.each(CASES.map(([name, options]) => [name, options]))('%s 产出有限坐标落点', (_name, options) => {
    const targets = computeKeyNavTargets(PLOT, options, THEME, new Set())
    expect(Array.isArray(targets)).toBe(true)
    expect(targets.length).toBeGreaterThan(0)
    targets.forEach((t) => {
      expect(Number.isFinite(t.x)).toBe(true)
      expect(Number.isFinite(t.y)).toBe(true)
      expect(t.x).toBeGreaterThanOrEqual(PLOT.x - 1)
      expect(t.x).toBeLessThanOrEqual(PLOT.x + PLOT.width + 1)
      expect(t.y).toBeGreaterThanOrEqual(PLOT.y - 1)
      expect(t.y).toBeLessThanOrEqual(PLOT.y + PLOT.height + 1)
    })
  })

  it('饼族 / 热力 / 日历 / 甘特等计数与可见数据项一致', () => {
    for (const [name, options, expected] of CASES) {
      const targets = computeKeyNavTargets(PLOT, options, THEME, new Set())
      expect(targets.length, name).toBe(expected)
    }
  })

  it('隐藏项不进入巡历落点（饼族 / 漏斗 / 甘特）', () => {
    const hidden = new Set(['乙'])
    const pie = computeKeyNavTargets(PLOT, { type: 'pie', pieData: [{ name: '甲', value: 50 }, { name: '乙', value: 30 }] }, THEME, hidden)
    expect(pie.length).toBe(1)
    const funnel = computeKeyNavTargets(PLOT, { type: 'funnel', funnelData: [{ label: '访问', value: 100 }, { label: '注册', value: 60 }] }, THEME, new Set(['注册']))
    expect(funnel.length).toBe(1)
    const gantt = computeKeyNavTargets(PLOT, { type: 'gantt', ganttData: [
      { name: '需求', start: '2026-01-01', end: '2026-01-10' },
      { name: '设计', start: '2026-01-12', end: '2026-01-25' },
    ] }, THEME, new Set(['设计']))
    expect(gantt.length).toBe(1)
  })

  it('无数据 / 空配置返回空数组（不抛错）', () => {
    for (const options of [
      { type: 'pie', pieData: [] },
      { type: 'funnel', funnelData: [] },
      { type: 'treemap', treemapData: [] },
      { type: 'sankey', sankeyData: {} },
      { type: 'gantt', ganttData: [] },
    ]) {
      expect(computeKeyNavTargets(PLOT, options, THEME, new Set())).toEqual([])
    }
  })
})

describe('非直角系图型键盘巡历（组件）', () => {
  const run = async (options) => {
    const wrapper = mount(EvChart, {
      props: { options: { animation: { enabled: false }, ...options } },
      attachTo: document.body,
    })
    await nextTick()
    await flush()
    return wrapper
  }

  it('所有非直角系图型画布可聚焦（tabindex=0）', async () => {
    for (const [name, options] of CASES) {
      const wrapper = await run(options)
      expect(wrapper.find('canvas').attributes('tabindex'), name).toBe('0')
      wrapper.unmount()
    }
  })

  it('方向键逐项步进并出 tooltip / aria-live，Home / End 跳首末', async () => {
    for (const [name, options, expected] of CASES) {
      if (expected < 2) continue
      const wrapper = await run(options)
      press(wrapper, 'ArrowRight')
      await flush()
      expect(wrapper.find('.ev-chart__tooltip').exists(), `${name} 首次步进出 tooltip`).toBe(true)
      expect(tipTitle(wrapper), name).not.toBe('')
      expect(wrapper.find('.ev-chart__sr-only').text(), `${name} aria-live`).not.toBe('')
      press(wrapper, 'End')
      await flush()
      expect(wrapper.find('.ev-chart__tooltip').exists(), `${name} End`).toBe(true)
      press(wrapper, 'Home')
      await flush()
      expect(wrapper.find('.ev-chart__tooltip').exists(), `${name} Home`).toBe(true)
      // 从首项逐项步进：每个落点都能命中且对应不同数据项
      const titles = new Set([tipTitle(wrapper)])
      for (let i = 1; i < expected; i++) {
        press(wrapper, 'ArrowRight')
        await flush()
        if (wrapper.find('.ev-chart__tooltip').exists()) titles.add(tipTitle(wrapper))
      }
      expect(titles.size, `${name} 逐项标题 ${[...titles].join('|')}`).toBe(expected)
      // 继续越界步进不丢悬浮
      for (let i = 0; i < 3; i++) {
        press(wrapper, 'ArrowDown')
        await flush()
      }
      expect(wrapper.find('.ev-chart__tooltip').exists(), `${name} 末项保持`).toBe(true)
      wrapper.unmount()
    }
  }, 30000)

  it('饼图逐扇区步进切换标题，Enter 在落点触发 click', async () => {
    const wrapper = await run({
      type: 'pie',
      pieData: [{ name: '甲', value: 50 }, { name: '乙', value: 30 }, { name: '丙', value: 20 }],
    })
    press(wrapper, 'ArrowRight')
    await flush()
    expect(tipTitle(wrapper)).toContain('甲')
    press(wrapper, 'ArrowRight')
    await flush()
    expect(tipTitle(wrapper)).toContain('乙')
    press(wrapper, 'Enter')
    await flush()
    const clicks = wrapper.emitted('click')
    expect(clicks).toBeTruthy()
    expect(clicks[clicks.length - 1][0].name).toBe('乙')
    wrapper.unmount()
  })

  it('未巡历时 Enter 不触发；鼠标接管后 / 焦点离开清态并重置游标', async () => {
    const wrapper = await run({
      type: 'treemap',
      treemapData: [{ name: 'A', value: 60 }, { name: 'B', value: 40 }],
    })
    press(wrapper, 'Enter')
    expect(wrapper.emitted('click')).toBeFalsy()
    press(wrapper, 'ArrowRight')
    await flush()
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(true)
    wrapper.find('canvas').element.dispatchEvent(new Event('focusout', { bubbles: false }))
    await flush()
    expect(wrapper.find('.ev-chart__tooltip').exists()).toBe(false)
    // 清态后重新巡历从第一项开始
    press(wrapper, 'ArrowRight')
    await flush()
    expect(tipTitle(wrapper)).toBe('A')
    wrapper.unmount()
  })

  it('关系图（桑基）节点与流带均可巡历', async () => {
    const wrapper = await run({ type: 'sankey', sankeyData: SANK_D })
    const titles = new Set()
    for (let i = 0; i < 5; i++) {
      press(wrapper, 'ArrowRight')
      await flush()
      if (wrapper.find('.ev-chart__tooltip').exists()) titles.add(tipTitle(wrapper))
    }
    expect(titles.size).toBeGreaterThanOrEqual(3)
    wrapper.unmount()
  })
})
