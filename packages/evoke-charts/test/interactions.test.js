// 交互规范：常量快照（防漂移闸门）+ 纯函数行为 + Esc 清态冒烟
import { describe, it, expect } from 'vitest'
import { INTERACTION, applyWheelZoom, applyPinchZoom, resolveCursor, pickTooltipRows } from '../src/interactions.js'
import { mount } from '@vue/test-utils'
import EvChart from '../src/chart.vue'
import { allowExpectedConsoleWarning } from '../../../test/console-warning-guard.js'

// jsdom 无 canvas 2d context；该用例只验证 Esc 清理不抛错，渲染边界错误由 chart-smoke 覆盖
allowExpectedConsoleWarning({ kind: 'error', test: /挂载后派发 Escape 不抛错/, message: /^\[EvChart\] render error:/ })

describe('交互常量单一事实源（DESIGN.md 交互规范）', () => {
  it('规范数值快照：改动必须先改 DESIGN.md 并同步本快照', () => {
    expect(INTERACTION).toEqual({
      focusDimAlpha: 0.22,
      legendHiddenAlpha: { icon: 0.4, text: 0.6 },
      hierarchyDimAlpha: 0.25,
      zoom: { wheelFactor: 1.15, minSpan: 2 },
      touch: { longPressMs: 500, moveSlop: 8 },
      tooltip: {
        cursorGap: 12,
        posTransition:
          'left 0.25s cubic-bezier(0.22, 1, 0.36, 1), top 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
        fadeTransition: 'opacity 0.18s ease',
      },
      motion: { hover: 220, focus: 180, legend: 240 },
      animation: { duration: 1200, easing: 'easeOut' },
    })
  })
})

describe('applyWheelZoom：光标锚点滚轮缩放', () => {
  it('缩放保持锚点比例：锚在窗口中点，缩完仍在原中心', () => {
    const next = applyWheelZoom({ start: 20, end: 40 }, 30, -1)
    const mid = (next.start + next.end) / 2
    expect(Math.abs(mid - 30)).toBeLessThan(0.01)
    expect(next.end - next.start).toBeCloseTo(20 / 1.15, 5)
  })

  it('deltaY > 0 扩窗（拉远），deltaY < 0 收窗（推近）', () => {
    const out = applyWheelZoom({ start: 40, end: 60 }, 50, 1)
    expect(out.end - out.start).toBeGreaterThan(20)
    const inR = applyWheelZoom({ start: 40, end: 60 }, 50, -1)
    expect(inR.end - inR.start).toBeLessThan(20)
  })

  it('窗口下限 2%，不因继续收窗而更小', () => {
    const next = applyWheelZoom({ start: 50, end: 51 }, 50.5, -1)
    expect(next.end - next.start).toBe(2)
  })

  it('边界钳制：不出 0–100', () => {
    const left = applyWheelZoom({ start: 0, end: 10 }, 2, -1)
    expect(left.start).toBeGreaterThanOrEqual(0)
    const right = applyWheelZoom({ start: 90, end: 100 }, 99, 1)
    expect(right.end).toBeLessThanOrEqual(100)
    expect(right.start).toBeGreaterThanOrEqual(0)
  })
})

describe('applyPinchZoom：双指捏合缩放与中心平移', () => {
  it('中心不动时以两指中心为锚点缩放：窗口收窄且锚点数据位置不变', () => {
    const start = { start: 20, end: 60 }
    const next = applyPinchZoom(start, 0.5, 0.5, 2)
    expect(next.end - next.start).toBeCloseTo(20, 5)
    // 起始中心对应数据 40%，缩放后仍位于窗口中点
    expect((next.start + next.end) / 2).toBeCloseTo(40, 5)
  })

  it('两指中心移动时同步平移：同一数据点跟随当前中心', () => {
    const start = { start: 20, end: 60 }
    const next = applyPinchZoom(start, 0.25, 0.5, 1)
    expect(next.end - next.start).toBeCloseTo(40, 5)
    // 起始 0.25 处数据点 = 30；当前中心 0.5 → 新窗口中心应为 30
    expect((next.start + next.end) / 2).toBeCloseTo(30, 5)
  })

  it('窗口下限 2%、上限 100%，且边界钳制在 0–100', () => {
    const min = applyPinchZoom({ start: 40, end: 50 }, 0.5, 0.5, 1000)
    expect(min.end - min.start).toBe(2)
    const max = applyPinchZoom({ start: 40, end: 50 }, 0.5, 0.5, 0.001)
    expect(max.end - max.start).toBeLessThanOrEqual(100)
    const left = applyPinchZoom({ start: 0, end: 30 }, 0.1, 0, 1)
    expect(left.start).toBeGreaterThanOrEqual(0)
    const right = applyPinchZoom({ start: 70, end: 100 }, 0.9, 1, 1)
    expect(right.end).toBeLessThanOrEqual(100)
  })

  it('非法 scale 退化为 1，不产生 NaN', () => {
    for (const bad of [0, -2, NaN, Infinity]) {
      const next = applyPinchZoom({ start: 20, end: 60 }, 0.5, 0.5, bad)
      expect(Number.isFinite(next.start)).toBe(true)
      expect(Number.isFinite(next.end)).toBe(true)
      expect(next.end).toBeGreaterThan(next.start)
    }
  })
})

describe('resolveCursor：光标语义', () => {
  it('绘图区 crosshair、图例/工具箱 pointer、滑块 grab/grabbing、其余 default', () => {
    expect(resolveCursor('plot')).toBe('crosshair')
    expect(resolveCursor('legend')).toBe('pointer')
    expect(resolveCursor('toolbox')).toBe('pointer')
    expect(resolveCursor('slider')).toBe('grab')
    expect(resolveCursor('slider', true)).toBe('grabbing')
    expect(resolveCursor('other')).toBe('default')
  })
})

describe('pickTooltipRows：空值行不渲染', () => {
  it('过滤 null / undefined / NaN，保留 0、空串与数组值（K 线 / 箱线）', () => {
    const rows = pickTooltipRows([
      { seriesName: 'a', value: 12 },
      { seriesName: 'b', value: null },
      { seriesName: 'c', value: 0 },
      { seriesName: 'd', value: undefined },
      { seriesName: 'e', value: NaN },
      { seriesName: 'f', value: [1, 2, 3, 4] },
      { seriesName: 'g', value: '' },
    ])
    expect(rows.map((r) => r.seriesName)).toEqual(['a', 'c', 'f', 'g'])
  })

  it('非数组输入原样返回（单系列 params）', () => {
    const p = { seriesName: 'a', value: null }
    expect(pickTooltipRows(p)).toBe(p)
  })
})

describe('Esc 清态冒烟', () => {
  it('挂载后派发 Escape 不抛错', () => {
    const wrapper = mount(EvChart, {
      props: {
        options: { type: 'line', labels: ['一', '二'], series: [{ name: 'a', data: [1, 2] }] },
        width: 400,
        height: 260,
        responsive: false,
      },
    })
    expect(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    }).not.toThrow()
    wrapper.unmount()
  })
})
