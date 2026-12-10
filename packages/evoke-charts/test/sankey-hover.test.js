// sankey 悬浮命中回归：chart.vue 曾漏 import computeSankeyLayout，
// 渲染正常但 pointermove 一进命中路径就 ReferenceError、tooltip 永不出现。
// 垫 2D context + 网格扫点（与命中坐标解耦，悬到任何节点/边都算数）。
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'

const flushRender = () => new Promise((r) => setTimeout(r, 60))

const SANKEY = () => ({
  type: 'sankey',
  sankeyData: {
    nodes: [{ name: '访问' }, { name: '注册' }, { name: '流失' }],
    links: [
      { source: '访问', target: '注册', value: 800 },
      { source: '访问', target: '流失', value: 200 },
    ],
  },
})

describe('sankey 悬浮命中（回归）', () => {
  it('pointermove 出 tooltip 且控制台无裸引用报错', async () => {
    const errors = []
    const spy = vi.spyOn(console, 'error').mockImplementation((...args) => errors.push(args.join(' ')))
    const calls = new Map()
    const ctx = new Proxy({}, {
      get(obj, prop) {
        if (prop === 'measureText') return () => ({ width: 10 })
        if (prop === 'canvas') return { width: 640, height: 320 }
        if (!calls.has(prop)) calls.set(prop, vi.fn())
        return calls.get(prop)
      },
      set(obj, prop, value) { obj[prop] = value; return true },
    })
    const realGet = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = () => ctx
    const rect = { left: 0, top: 0, right: 640, bottom: 320, width: 640, height: 320, x: 0, y: 0, toJSON: () => {} }
    const rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect)
    const clientSpy = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(640)

    try {
      const wrapper = mount(EvChart, { props: { options: SANKEY(), height: 320 }, attachTo: document.body })
      await nextTick()
      await flushRender()

      let tooltipSeen = false
      const canvas = wrapper.find('canvas').element
      for (let ix = 1; ix < 12 && !tooltipSeen; ix++) {
        for (let iy = 1; iy < 8 && !tooltipSeen; iy++) {
          canvas.dispatchEvent(new MouseEvent('pointermove', {
            clientX: (640 / 12) * ix,
            clientY: (320 / 8) * iy,
            bubbles: true,
          }))
          await flushRender()
          tooltipSeen = wrapper.find('.ev-chart__tooltip').exists()
        }
      }
      expect(tooltipSeen, '悬浮应出 tooltip').toBe(true)
      const fatal = errors.filter((t) => t.includes('computeSankeyLayout') || t.includes('is not defined'))
      expect(fatal, `不应有裸引用报错：${fatal[0] || ''}`).toEqual([])
      wrapper.unmount()
    } finally {
      HTMLCanvasElement.prototype.getContext = realGet
      rectSpy.mockRestore()
      clientSpy.mockRestore()
      spy.mockRestore()
    }
  })
})
