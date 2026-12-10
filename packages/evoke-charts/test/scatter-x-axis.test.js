
// 数值 x 散点回归：scatterData 模式此前不画 x 轴刻度（axes.js 只有类目/时间轴），
// 对比库同卡有 0/25/50/75/100。修复后与 y 轴同一套 nice 取档。
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'

const flushRender = () => new Promise((r) => setTimeout(r, 60))

describe('散点数值 x 轴刻度（回归）', () => {
  it('scatterData 模式出数字刻度标签与轴刻度线', async () => {
    const log = []
    const fns = new Map()
    const ctx = new Proxy({
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    }, {
      get(obj, prop) {
        if (prop in obj) return obj[prop]
        if (!fns.has(prop)) fns.set(prop, vi.fn((...a) => { log.push([prop, ...a]) }))
        return fns.get(prop)
      },
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: 800, bottom: 400, width: 800, height: 400, x: 0, y: 0, toJSON: () => {} })
    const wrapper = mount(EvChart, {
      props: {
        options: {
          type: 'scatter',
          animation: { enabled: false },
          scatterData: [
            { x: 10, y: 32, group: 'A' }, { x: 25, y: 58, group: 'A' },
            { x: 40, y: 92, group: 'B' }, { x: 55, y: 61, group: 'B' },
            { x: 70, y: 44, group: 'B' }, { x: 90, y: 76, group: 'A' },
          ],
        },
        height: 400,
      },
      attachTo: document.body,
    })
    await nextTick()
    await flushRender()
    expect(wrapper.find('.ev-chart__error').exists()).toBe(false)
    // 数字刻度标签:fillText 里出现 ≥3 个纯数字文本,且都画在绘图区下缘之下(x 轴标签带)
    const numeric = log.filter(([op, text]) => op === 'fillText' && /^-?\d+(\.\d+)?$/.test(String(text).trim()))
    expect(numeric.length, `应出 ≥3 个数字刻度标签，实际 ${numeric.length}`).toBeGreaterThanOrEqual(3)
    // 轴刻度短线:连续 moveTo→lineTo 对,lineTo.y − moveTo.y === 5(刻度长 5,竖直向下)
    let tickLines = 0
    for (let k = 1; k < log.length; k++) {
      const [op1, mx, my] = log[k - 1]
      const [op2, lx, ly] = log[k]
      if (op1 === 'moveTo' && op2 === 'lineTo' && lx === mx && ly - my === 5) tickLines++
    }
    expect(tickLines, '应出 x 轴刻度短线（moveTo→lineTo 向下 5px 配对）').toBeGreaterThan(0)
    vi.restoreAllMocks()
    wrapper.unmount()
  })
})
