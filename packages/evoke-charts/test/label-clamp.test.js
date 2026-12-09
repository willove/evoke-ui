// 首末类目标签画布夹取：末位标签越出画布边缘时向内收，首位标签不动
import { describe, it, expect, vi } from 'vitest'
import { renderChart } from '../src/renderer/index.js'

function stubCtx() {
  const calls = new Map()
  const target = {
    measureText: (t) => ({ width: String(t).length * 12 }),
    canvas: { width: 800, height: 400 },
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (!calls.has(prop)) calls.set(prop, vi.fn())
      return calls.get(prop)
    },
    set(obj, prop, value) { obj[prop] = value; return true },
  })
  proxy.__calls = calls
  return proxy
}

function fakeCanvas(ctx) {
  return { width: 800, height: 400, getContext: () => ctx }
}

const OPTS = () => ({
  type: 'line',
  labels: ['一', '二', '三', '四', '五', '六', '末尾标签六个字'],
  series: [{ name: '示例', data: [1, 2, 3, 4, 5, 6, 7] }],
  animation: { enabled: false },
  legend: { show: false },
})

function render(stub) {
  renderChart(fakeCanvas(stub), {
    options: OPTS(),
    ctx: stub,
    dpr: 1,
    progress: 1,
    hoverIndex: -1,
    mouseX: -1,
    mouseY: -1,
    showCrosshair: false,
  })
}

describe('首末类目标签画布夹取', () => {
  it('末位长标签向内夹到画布内缘（7 字 × 12 = 84，半宽 42；800 − 42 − 2 = 756）', () => {
    const stub = stubCtx()
    render(stub)
    const calls = stub.__calls.get('fillText').mock.calls
    const last = calls.find((c) => c[0] === '末尾标签六个字')
    expect(last).toBeTruthy()
    expect(last[1]).toBe(756)
  })

  it('首位短标签与中间标签不移动', () => {
    const stub = stubCtx()
    render(stub)
    const calls = stub.__calls.get('fillText').mock.calls
    const first = calls.find((c) => c[0] === '一')
    expect(first).toBeTruthy()
    // 首位数据点 x = plotArea.x（左 40 缺省起点）+ 0，居中定位不变（宽 12 半宽 6，不会越界）
    expect(first[1]).toBeLessThan(60)
    const mid = calls.find((c) => c[0] === '四')
    expect(mid).toBeTruthy()
    expect(mid[1]).toBeGreaterThan(300)
  })
})
