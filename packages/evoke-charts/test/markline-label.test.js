// markLine 横向参考线标注：文本前必须先垫画布底色半透明衬底（DESIGN §4）。
// 有序操作日志 + 分块断言（参照 stat-charts 的分块教训）。
import { describe, it, expect } from 'vitest'
import { renderChart } from '../src/renderer/index.js'

function makeStub(ops) {
  const ctx = new Proxy({}, {
    get(_, key) {
      if (key === 'measureText') return () => ({ width: 88 })
      if (key === 'canvas') return { width: 720, height: 360 }
      return (...args) => { ops.push([key, args]) }
    },
    set(_, key, value) { ops.push(['set:' + key, value]); return true },
  })
  return ctx
}

const OPTS = (markLines) => ({
  type: 'bar',
  labels: ['一月', '二月', '三月', '四月'],
  series: [{ name: '销售额', data: [186, 248, 305, 368] }],
  markLines,
})

describe('markLine 标注底衬（DESIGN §4）', () => {
  it('标注文本 fillText 之前必有同段衬底 fill（圆角、底色 85%）', () => {
    const ops = []
    const ctx = makeStub(ops)
    renderChart({ width: 720, height: 360, getContext: () => ctx }, {
      options: OPTS([{ y: 260, label: '月销目标', style: 'dashed' }]),
      ctx,
      dpr: 1,
      progress: 1,
      hoverIndex: -1,
      mouseX: -1,
      mouseY: -1,
    })
    const textIdx = ops.findIndex(([k, args]) => k === 'fillText' && String(args[0]).includes('月销目标'))
    expect(textIdx, '标注文本应被绘制').toBeGreaterThan(-1)
    let fillIdx = -1
    for (let i = textIdx - 1; i >= 0; i--) {
      if (ops[i][0] === 'fill') { fillIdx = i; break }
    }
    expect(fillIdx, '标注文本前应有衬底 fill').toBeGreaterThan(-1)
    const seg = ops.slice(Math.max(0, fillIdx - 12), fillIdx + 1)
    expect(seg.some(([k]) => k === 'beginPath'), '衬底应有独立 beginPath').toBe(true)
    expect(seg.some(([k]) => k === 'arcTo'), '衬底应为圆角矩形（arcTo）').toBe(true)
    const backingStyle = ops.slice(0, fillIdx + 1).reverse().find(([k]) => k === 'set:fillStyle')
    expect(String(backingStyle[1]), '衬底应为底色半透明（d9）').toMatch(/d9$/)
    const textStyle = ops.slice(fillIdx + 1, textIdx + 1).reverse().find(([k]) => k === 'set:fillStyle')
    expect(String(textStyle[1]), '文本色应与衬底不同').not.toBe(String(backingStyle[1]))
  })

  it('label 缺省时不画标注文本', () => {
    const ops = []
    const ctx = makeStub(ops)
    renderChart({ width: 720, height: 360, getContext: () => ctx }, {
      options: OPTS([{ y: 260, style: 'dashed' }]),
      ctx,
      dpr: 1,
      progress: 1,
      hoverIndex: -1,
      mouseX: -1,
      mouseY: -1,
    })
    expect(ops.some(([k, args]) => k === 'fillText' && String(args[0]).includes('月销目标'))).toBe(false)
  })
})
