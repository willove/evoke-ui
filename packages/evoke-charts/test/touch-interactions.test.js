// 触屏交互：双指捏合缩放（含双指平移）、单指画窗、长按框选与短按 tap
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'
import { applyPinchZoom, INTERACTION } from '../src/interactions.js'

let ctx

function mockCanvas() {
  const calls = new Map()
  const target = {
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
  }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (!calls.has(prop)) calls.set(prop, vi.fn())
      return calls.get(prop)
    },
  })
  proxy.__calls = calls
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(proxy)
  return proxy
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

const flush = (ms = 40) => new Promise((r) => setTimeout(r, ms))

function firePointer(wrapper, type, { id = 1, x, y, pointerType = 'touch' }) {
  const ev = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
  })
  Object.defineProperty(ev, 'pointerId', { value: id })
  Object.defineProperty(ev, 'pointerType', { value: pointerType })
  wrapper.find('canvas').element.dispatchEvent(ev)
  return ev
}

async function mountChart(options) {
  const wrapper = mount(EvChart, {
    props: { options: { animation: { enabled: false }, ...options } },
    attachTo: document.body,
  })
  await nextTick()
  await flush()
  return wrapper
}

const ZOOM_LINE = () => ({
  type: 'line',
  labels: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'],
  series: [{ name: '销量', data: [10, 42, 35, 60, 25, 80, 55, 30, 70, 45] }],
  dataZoom: { enabled: true, start: 20, end: 80, position: 'bottom' },
})

describe('触屏双指捏合缩放', () => {
  it('双指张开缩放窗口收窄，锚点数据位置不变；双指抬起不派发 click', async () => {
    const wrapper = await mountChart(ZOOM_LINE())
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const x1 = plot.x + plot.width * 0.35
    const x2 = plot.x + plot.width * 0.65
    const center = (x1 + x2) / 2
    const startDist = x2 - x1
    firePointer(wrapper, 'pointerdown', { id: 1, x: x1, y })
    firePointer(wrapper, 'pointerdown', { id: 2, x: x2, y })
    // 张开两指到起始距离的 2 倍（中心不变）
    firePointer(wrapper, 'pointermove', { id: 1, x: center - startDist, y })
    firePointer(wrapper, 'pointermove', { id: 2, x: center + startDist, y })
    await nextTick()
    const startRatio = (center - plot.x) / plot.width
    const expected = applyPinchZoom({ start: 20, end: 80 }, startRatio, startRatio, 2)
    const zooms = wrapper.emitted('zoom')
    expect(zooms).toBeTruthy()
    const last = zooms[zooms.length - 1][0]
    expect(last.start).toBeCloseTo(expected.start, 4)
    expect(last.end).toBeCloseTo(expected.end, 4)
    expect(last.end - last.start).toBeCloseTo(30, 4)
    // 抬起：不触发点击
    firePointer(wrapper, 'pointerup', { id: 1, x: center - startDist, y })
    firePointer(wrapper, 'pointerup', { id: 2, x: center + startDist, y })
    await nextTick()
    expect(wrapper.emitted('click')).toBeFalsy()
    wrapper.unmount()
  })

  it('双指同向平移：距离不变时窗口整体平移（保留起点到中心的映射）', async () => {
    const wrapper = await mountChart(ZOOM_LINE())
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const x1 = plot.x + plot.width * 0.3
    const x2 = plot.x + plot.width * 0.6
    const startCenter = (x1 + x2) / 2
    firePointer(wrapper, 'pointerdown', { id: 1, x: x1, y })
    firePointer(wrapper, 'pointerdown', { id: 2, x: x2, y })
    const shift = plot.width * 0.1
    const end1 = x1 + shift
    const end2 = x2 + shift
    firePointer(wrapper, 'pointermove', { id: 1, x: end1, y })
    firePointer(wrapper, 'pointermove', { id: 2, x: end2, y })
    await nextTick()
    const startRatio = (startCenter - plot.x) / plot.width
    const currentRatio = (startCenter + shift - plot.x) / plot.width
    const expected = applyPinchZoom({ start: 20, end: 80 }, startRatio, currentRatio, 1)
    const last = wrapper.emitted('zoom').at(-1)[0]
    expect(last.start).toBeCloseTo(expected.start, 4)
    expect(last.end).toBeCloseTo(expected.end, 4)
    expect(last.end - last.start).toBeCloseTo(60, 4)
    wrapper.unmount()
  })

  it('单指横向拖拽仍画窗（与双指互不干扰）', async () => {
    const wrapper = await mountChart(ZOOM_LINE())
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const x = plot.x + plot.width * 0.4
    firePointer(wrapper, 'pointerdown', { id: 1, x, y })
    firePointer(wrapper, 'pointermove', { id: 1, x: x + plot.width * 0.1, y })
    await nextTick()
    const last = wrapper.emitted('zoom').at(-1)[0]
    expect(last.start).toBeLessThan(20)
    expect(last.end - last.start).toBeCloseTo(60, 5)
    firePointer(wrapper, 'pointerup', { id: 1, x: x + plot.width * 0.1, y })
    await nextTick()
    expect(wrapper.emitted('click')).toBeFalsy()
    wrapper.unmount()
  })

  it('双指手势不会误入框选，缩放窗口不因双指处理产生 NaN', async () => {
    const wrapper = await mountChart({
      ...ZOOM_LINE(),
      brush: { enabled: true },
    })
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const x1 = plot.x + plot.width * 0.3
    const x2 = plot.x + plot.width * 0.7
    firePointer(wrapper, 'pointerdown', { id: 1, x: x1, y })
    firePointer(wrapper, 'pointerdown', { id: 2, x: x2, y })
    firePointer(wrapper, 'pointermove', { id: 1, x: x1 - 20, y })
    firePointer(wrapper, 'pointermove', { id: 2, x: x2 + 20, y })
    await nextTick()
    expect(wrapper.emitted('brush-select')).toBeFalsy()
    for (const [z] of wrapper.emitted('zoom') || []) {
      expect(Number.isFinite(z.start)).toBe(true)
      expect(Number.isFinite(z.end)).toBe(true)
    }
    firePointer(wrapper, 'pointerup', { id: 1, x: x1 - 20, y })
    firePointer(wrapper, 'pointerup', { id: 2, x: x2 + 20, y })
    expect(wrapper.emitted('brush-select')).toBeFalsy()
    expect(wrapper.emitted('click')).toBeFalsy()
    wrapper.unmount()
  })
})

describe('触屏长按框选（brush）', () => {
  const BRUSH_BAR = () => ({
    type: 'bar',
    labels: ['一', '二', '三', '四', '五', '六'],
    series: [{ name: '销量', data: [10, 42, 35, 60, 25, 80] }],
    brush: { enabled: true },
  })

  it('长按超过阈值后拖动出选区，抬起派发 brush-select', async () => {
    const wrapper = await mountChart(BRUSH_BAR())
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const xStart = plot.x + plot.width * 0.12
    const xEnd = plot.x + plot.width * 0.72
    firePointer(wrapper, 'pointerdown', { id: 1, x: xStart, y })
    await flush(INTERACTION.touch.longPressMs + 40)
    firePointer(wrapper, 'pointermove', { id: 1, x: xEnd, y })
    await nextTick()
    firePointer(wrapper, 'pointerup', { id: 1, x: xEnd, y })
    await nextTick()
    const events = wrapper.emitted('brush-select')
    expect(events).toBeTruthy()
    const payload = events.at(-1)[0]
    expect(payload.startIndex).toBeGreaterThanOrEqual(0)
    expect(payload.endIndex).toBeGreaterThan(payload.startIndex)
    expect(payload.endIndex).toBeLessThanOrEqual(5)
    expect(wrapper.emitted('click')).toBeFalsy()
    wrapper.unmount()
  })

  it('未达长按时长短按仍为点击，不产生框选', async () => {
    const wrapper = await mountChart(BRUSH_BAR())
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const x = plot.x + plot.width * 0.4
    firePointer(wrapper, 'pointerdown', { id: 1, x, y })
    await flush(80)
    firePointer(wrapper, 'pointerup', { id: 1, x, y })
    await nextTick()
    expect(wrapper.emitted('brush-select')).toBeFalsy()
    expect(wrapper.emitted('click')).toBeTruthy()
    wrapper.unmount()
  })

  it('长按前移动超过阈值取消框选；同时开启 dataZoom 时转为单指平移', async () => {
    const wrapper = await mountChart({
      ...BRUSH_BAR(),
      dataZoom: { enabled: true, start: 20, end: 80, position: 'bottom' },
    })
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const x = plot.x + plot.width * 0.4
    firePointer(wrapper, 'pointerdown', { id: 1, x, y })
    firePointer(wrapper, 'pointermove', { id: 1, x: x + 30, y })
    await nextTick()
    expect(wrapper.emitted('zoom')).toBeTruthy()
    await flush(INTERACTION.touch.longPressMs + 30)
    firePointer(wrapper, 'pointerup', { id: 1, x: x + 30, y })
    await nextTick()
    expect(wrapper.emitted('brush-select')).toBeFalsy()
    expect(wrapper.emitted('click')).toBeFalsy()
    wrapper.unmount()
  })

  it('长按前移动超过阈值取消框选（无 dataZoom）', async () => {
    const wrapper = await mountChart(BRUSH_BAR())
    const plot = wrapper.vm.getPlotArea()
    const y = plot.y + plot.height / 2
    const x = plot.x + plot.width * 0.4
    firePointer(wrapper, 'pointerdown', { id: 1, x, y })
    firePointer(wrapper, 'pointermove', { id: 1, x: x + 30, y })
    await flush(INTERACTION.touch.longPressMs + 30)
    firePointer(wrapper, 'pointerup', { id: 1, x: x + 30, y })
    await nextTick()
    expect(wrapper.emitted('brush-select')).toBeFalsy()
    expect(wrapper.emitted('click')).toBeFalsy()
    wrapper.unmount()
  })
})
