// 全图型悬浮契约：对手 harness 规则内化——每个图型断言：①不进错误/空态
// ②指针扫点出 tooltip 且含数据里的名称或数值 ③换 options(新引用)重绘 ④暗色切换重绘。
// sankey 漏 import 那类「渲染正常、命中路径炸」bug 的图型级防线。
// 夹具在 hover-contract.fixtures.json（texts 为该图数据里允许命中的名称/数值子串）。
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'

const here = dirname(fileURLToPath(import.meta.url))
const FIXTURES = JSON.parse(readFileSync(join(here, 'hover-contract.fixtures.json'), 'utf8'))

const flushRender = () => new Promise((r) => setTimeout(r, 40))
let ctx
const drawCount = () =>
  (ctx.__calls.get('clearRect')?.mock.calls.length ?? 0)
  + (ctx.__calls.get('fillRect')?.mock.calls.length ?? 0)
  + (ctx.__calls.get('fill')?.mock.calls.length ?? 0)
  + (ctx.__calls.get('stroke')?.mock.calls.length ?? 0)

beforeEach(() => {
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
  ctx = proxy
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(proxy)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: 800, bottom: 400, width: 800, height: 400, x: 0, y: 0, toJSON: () => {} })
  document.body.innerHTML = ''
})

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.classList.remove('dark')
})

// 从夹具的数据键收集「tooltip 允许出现」的文本全集（名称/数值/日期）——
// 不同图型 tooltip 内容口径不同（系列名/类目名/单值/日期），手列必漏。
const DATA_KEYS = ['labels', 'series', 'pieData', 'scatterData', 'matrixData', 'funnelData', 'heatmapData', 'calendarData', 'candleData', 'bulletData', 'treemapData', 'boxData', 'sunburstData', 'radarSeries', 'radarIndicators', 'vennData', 'sankeyData', 'chordData', 'arcData', 'ganttData', 'violinData', 'gauge']
function collectTexts(obj, acc) {
  if (typeof obj === 'string') { if (obj) acc.add(obj); return }
  if (typeof obj === 'number') { acc.add(String(obj)); return }
  if (Array.isArray(obj)) { obj.forEach((x) => collectTexts(x, acc)); return }
  if (obj && typeof obj === 'object') Object.values(obj).forEach((x) => collectTexts(x, acc))
}
function allowedTexts(extra) {
  const acc = new Set()
  for (const key of DATA_KEYS) if (extra[key] !== undefined) collectTexts(extra[key], acc)
  return [...acc]
}

describe('全图型悬浮契约', () => {
  for (const [name, { options: extra }] of Object.entries(FIXTURES)) {
    it(`${name}: 出画、悬浮 tooltip、换数据与暗色重绘`, async () => {
      const options = { animation: { enabled: false }, type: name === 'arc-circular' ? 'arc' : name, ...extra }
      const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
      await nextTick()
      await flushRender()
      expect(wrapper.find('.ev-chart__error').exists(), `${name} 进了错误态`).toBe(false)
      expect(wrapper.find('.ev-chart__empty').exists(), `${name} 进了空态`).toBe(false)

      // 悬浮扫点：任一点出非空 tooltip 即命中；文本应含数据名或数值
      const canvas = wrapper.find('canvas').element
      let tipText = ''
      // 额外补 0.45/0.5/0.55 三列：方块格类布局（日历热力）居中后不再铺满整宽，需要扫到中轴
      const xs = [...Array.from({ length: 8 }, (_, i) => 0.06 + i * 0.125), 0.45, 0.5, 0.55]
      outer: for (let ix = 0; ix < xs.length; ix++) {
        for (let iy = 0; iy < 6; iy++) {
          canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: 800 * xs[ix], clientY: 400 * (0.08 + iy * 0.15), bubbles: true }))
          await nextTick()
          const tip = wrapper.find('.ev-chart__tooltip')
          if (tip.exists()) {
            const t = tip.text().trim()
            if (t) { tipText = t; break outer }
          }
        }
      }
      // 粗网格未扫中时（细线弧长图等），按 2 倍密度补扫一遍，避免几何微调后漏扫误报
      if (!tipText) {
        scan: for (let ix = 0; ix < 20; ix++) {
          for (let iy = 0; iy < 16; iy++) {
            canvas.dispatchEvent(new MouseEvent('pointermove', {
              clientX: 800 * (0.03 + ix * 0.048),
              clientY: 400 * (0.03 + iy * 0.06),
              bubbles: true,
            }))
            await nextTick()
            const tip = wrapper.find('.ev-chart__tooltip')
            if (tip.exists()) {
              const t = tip.text().trim()
              if (t) { tipText = t; break scan }
            }
          }
        }
      }
      const allowed = allowedTexts(extra)
      const hit = allowed.some((t) => tipText.includes(t))
      expect(hit, `${name} 扫点未出含数据名/数值的 tooltip；末次="${tipText.slice(0, 60)}"`).toBe(true)

      // 换 options（新引用）重绘
      const d1 = drawCount()
      await wrapper.setProps({ options: { ...options, title: '契约测试' } })
      await flushRender()
      expect(drawCount(), `${name} 换数据未重绘`).toBeGreaterThan(d1)

      // 暗色切换重绘（MutationObserver 监听 html.dark）
      const d2 = drawCount()
      document.documentElement.classList.add('dark')
      await flushRender()
      expect(drawCount(), `${name} 暗色切换未重绘`).toBeGreaterThan(d2)
      document.documentElement.classList.remove('dark')
      await flushRender()
      wrapper.unmount()
    })
  }
})
