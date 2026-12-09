// 挂件预设 ngWidgetOptions：合并规则、轴落位、schema/lint 契约与 320×120 渲染
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ngWidgetOptions } from '../src/presets.js'
import { validateOptions } from '../src/schema.js'
import { generateChartSpec, lintChartSpec, buildChartPrompt } from '../src/ai/index.js'
import EvChart from '../src/chart.vue'

const base = () => ({
  type: 'line',
  labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  series: [{ name: '成交额', data: [320, 356, 401, 388, 520, 560, 610] }],
})

describe('ngWidgetOptions', () => {
  it('返回新对象，入参不被修改', () => {
    const input = base()
    const snapshot = JSON.stringify(input)
    const out = ngWidgetOptions(input)
    expect(out).not.toBe(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('入参字段优先：padding 只给 top 也并齐四边', () => {
    const out = ngWidgetOptions({ ...base(), padding: { top: 0 } })
    expect(out.padding).toEqual({ top: 0, right: 16, bottom: 24, left: 28 })
  })

  it('只传 type/labels/series 时输出等于预设', () => {
    expect(ngWidgetOptions(base())).toEqual({
      type: 'line',
      labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      series: [{ name: '成交额', data: [320, 356, 401, 388, 520, 560, 610] }],
      padding: { top: 8, right: 16, bottom: 24, left: 28 },
      legend: { show: false },
      animation: { enabled: false },
      theme: { backgroundColor: 'transparent' },
      yAxis: { ticks: 3, axisLine: { show: false }, grid: { style: 'dashed' } },
    })
  })

  it('theme 逐字段合并', () => {
    const out = ngWidgetOptions({ ...base(), theme: { textColor: '#111111' } })
    expect(out.theme).toEqual({ backgroundColor: 'transparent', textColor: '#111111' })
  })

  it('sparkline 不写 padding', () => {
    const out = ngWidgetOptions({ type: 'sparkline', series: [{ name: 'x', data: [1, 2, 3] }] })
    expect(out.padding).toBeUndefined()
  })

  it('sparkline 自带 padding 时不再删除，按逐字段合并', () => {
    const out = ngWidgetOptions({ type: 'sparkline', series: [{ name: 'x', data: [1, 2, 3] }], padding: { top: 2, bottom: 2 } })
    expect(out.padding).toEqual({ top: 2, right: 16, bottom: 2, left: 28 })
  })

  it('horizontal-bar 入参 yAxis 原样保留', () => {
    const out = ngWidgetOptions({
      type: 'horizontal-bar',
      labels: ['a', 'b', 'c'],
      series: [{ name: 'x', data: [3, 2, 1] }],
      yAxis: { show: false },
    })
    expect(out.yAxis).toEqual({ show: false })
    expect(out.xAxis).toEqual({ ticks: 3, axisLine: { show: false }, grid: { style: 'dashed' } })
  })

  it('horizontal-bar 的轴设置落 xAxis，yAxis 里没有', () => {
    const out = ngWidgetOptions({
      type: 'horizontal-bar',
      labels: ['a', 'b', 'c'],
      series: [{ name: 'x', data: [3, 2, 1] }],
    })
    expect(out.xAxis).toEqual({ ticks: 3, axisLine: { show: false }, grid: { style: 'dashed' } })
    expect(out.yAxis).toBeUndefined()
  })

  it('输出过 validateOptions 零告警、lintChartSpec 零 error', () => {
    const out = ngWidgetOptions(base())
    expect(validateOptions(out).warnings).toHaveLength(0)
    const linted = lintChartSpec(JSON.parse(JSON.stringify(out)), { profile: 'ng-widget' })
    expect(linted.issues.filter((i) => i.level === 'error')).toHaveLength(0)
  })

  it('同入参两次调用深相等', () => {
    expect(JSON.stringify(ngWidgetOptions(base()))).toBe(JSON.stringify(ngWidgetOptions(base())))
  })
})

describe('AI 面接预设', () => {
  const data = '日期,成交额\n周一,320\n周二,356\n周三,401\n周四,388\n周五,520\n周六,560\n周日,610'

  it('profile ng-widget 的产出带预设字段', () => {
    const { spec } = generateChartSpec(data, { profile: 'ng-widget' })
    expect(spec.padding).toEqual({ top: 8, right: 16, bottom: 24, left: 28 })
    expect(spec.legend).toEqual({ show: false })
    expect(spec.yAxis.ticks).toBe(3)
  })

  it('不传 profile 时产出不带预设字段', () => {
    const { spec } = generateChartSpec(data, {})
    expect(spec.padding).toBeUndefined()
    expect(spec.yAxis?.ticks).toBeUndefined()
  })

  it('buildChartPrompt 含挂件规则与示例', () => {
    const prompt = buildChartPrompt({ data })
    expect(prompt).toContain('ngWidgetOptions')
    expect(prompt).toContain('看板挂件里放一条近 7 天成交额的迷你趋势')
  })

  it('profile 生成饼图不套留白与轴，图例关', () => {
    const csv = '渠道,销售额\n小程序,320\n门店,268\n直播,96'
    const { spec } = generateChartSpec(csv, { profile: 'ng-widget', intent: 'share' })
    expect(spec.type).toBe('pie')
    expect(spec.padding).toBeUndefined()
    expect(spec.yAxis).toBeUndefined()
    expect(spec.legend).toEqual({ show: false })
    expect(spec.animation).toEqual({ enabled: false })
    expect(spec.theme).toEqual({ backgroundColor: 'transparent' })
  })

  it('profile 生成多系列折线图例也是关的', () => {
    const csv = '日期,线上,线下\n周一,320,280\n周二,356,302\n周三,401,346\n周四,388,331'
    const { spec } = generateChartSpec(csv, { profile: 'ng-widget' })
    expect(spec.legend).toEqual({ show: false })
    expect(spec.yAxis.ticks).toBe(3)
  })
})

describe('挂件渲染（320×120）', () => {
  it('绘图区落在 8/96 之间，y 刻度 ≤3，虚线网格', async () => {
    const calls = new Map()
    const target = {
      measureText: () => ({ width: 24 }),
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
    const realGet = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = () => ctx
    const spies = [
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320),
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(320),
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(120),
    ]
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: 320, bottom: 120, width: 320, height: 120, x: 0, y: 0, toJSON: () => {} })
    const wrapper = mount(EvChart, { props: { options: ngWidgetOptions(base()), height: 120 } })
    await new Promise((r) => setTimeout(r, 60))
    HTMLCanvasElement.prototype.getContext = realGet
    spies.forEach((s) => s.mockRestore())
    const canvas = wrapper.find('canvas').element
    expect(canvas.width || canvas.getAttribute('width')).toBeTruthy()

    // y 轴数字标签（x 在左缘留白内）不超过 3 个
    const texts = (calls.get('fillText')?.mock.calls || []).filter((c) => /^-?[\d.]+(万|亿)?$/.test(String(c[0])) && c[2] < 40)
    expect(new Set(texts.map((c) => c[0])).size).toBeLessThanOrEqual(3)
    // 虚线网格：setLineDash 收到 [4, 4]
    const dashes = (calls.get('setLineDash')?.mock.calls || []).map((c) => c[0])
    expect(dashes).toContainEqual([4, 4])
    // 绘图区纵向范围：绘图区 [8, 96]（高 88），x 轴短横再向下 5px 到 101
    const ys = (calls.get('lineTo')?.mock.calls || []).map((c) => c[1]).filter((y) => typeof y === 'number')
    expect(ys.length).toBeGreaterThan(0)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(7.5)
    expect(Math.max(...ys)).toBeLessThanOrEqual(101.5)
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThanOrEqual(86)
    wrapper.unmount()
  })
})
