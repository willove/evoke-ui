import { describe, it, expect, vi, afterEach } from 'vitest'
import { parseDateLike } from '../src/dates.js'
import { parseTimeLabels } from '../src/renderer/core.js'
import { timeToX, xToTimeIndex, resetTimeAxisCache } from '../src/renderer/axes.js'

describe('parseDateLike 统一日期解析', () => {
  it('纯日期字符串按本地日历日解析（UTC 负偏移时区不再偏前一天）', () => {
    const ts = parseDateLike('2025-01-01')
    expect(ts).not.toBeNull()
    const d = new Date(ts)
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2025, 0, 1])
    expect([d.getHours(), d.getMinutes()]).toEqual([0, 0])
  })

  it('非法日期返回 null；number 时间戳与 Date 原样返回毫秒', () => {
    expect(parseDateLike('2026-02-31')).toBeNull()
    expect(parseDateLike('not-a-date')).toBeNull()
    expect(parseDateLike('')).toBeNull()
    expect(parseDateLike(null)).toBeNull()
    const date = new Date(2026, 5, 1, 12)
    expect(parseDateLike(date)).toBe(date.getTime())
    expect(parseDateLike(date.getTime())).toBe(date.getTime())
    const badDate = new Date(NaN)
    expect(parseDateLike(badDate)).toBeNull()
    expect(parseDateLike(Infinity)).toBeNull()
  })

  it('带时间的完整 ISO 字符串仍按 Date.parse 语义解析', () => {
    expect(parseDateLike('2026-01-01T00:00:00Z')).toBe(Date.parse('2026-01-01T00:00:00Z'))
  })

  it('parseTimeLabels 使用同一口径，非法项为 NaN', () => {
    const labels = parseTimeLabels(['2025-01-01', 'bad'])
    const d = new Date(labels[0])
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2025, 0, 1])
    expect(Number.isNaN(labels[1])).toBe(true)
  })
})

describe('时间轴命中与缓存', () => {
  const PLOT = { x: 0, y: 0, width: 600, height: 300 }
  afterEach(() => resetTimeAxisCache())

  it('时间轴按实际时间比例定位；xToTimeIndex 命中最近点', () => {
    const options = {
      xAxis: { type: 'time' },
      labels: ['2026-01-01', '2026-01-02', '2026-01-11'],
    }
    resetTimeAxisCache()
    const x0 = timeToX(options, PLOT, 0)
    const x1 = timeToX(options, PLOT, 1)
    const x2 = timeToX(options, PLOT, 2)
    expect(x0).toBe(PLOT.x)
    expect(x2).toBeCloseTo(PLOT.x + PLOT.width, 6)
    // 1 月 2 日距首日 1/10 跨度
    expect(x1).toBeCloseTo(PLOT.x + PLOT.width * 0.1, 6)
    expect(xToTimeIndex(options, PLOT, x1 + 3)).toBe(1)
    expect(xToTimeIndex(options, PLOT, x2 - 1)).toBe(2)
  })

  it('同 options / 绘图区复用刻度缓存，不逐点重复解析 labels', () => {
    resetTimeAxisCache()
    let elementReads = 0
    const raw = Array.from({ length: 2000 }, (_, i) => {
      const d = new Date(2026, 0, 1 + (i % 28))
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    })
    const labels = new Proxy(raw, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && /^\d+$/.test(prop)) elementReads++
        return Reflect.get(target, prop, receiver)
      },
    })
    const options = { xAxis: { type: 'time' }, labels }
    timeToX(options, PLOT, 0)
    const afterFirst = elementReads
    expect(afterFirst).toBeGreaterThanOrEqual(raw.length)
    for (let i = 0; i < 100; i++) timeToX(options, PLOT, i)
    xToTimeIndex(options, PLOT, 300)
    // 后续 101 次调用不再逐元素读 labels（只比较引用/长度/极值）
    expect(elementReads).toBe(afterFirst)
    // reset 后重新解析
    resetTimeAxisCache()
    timeToX(options, PLOT, 0)
    expect(elementReads).toBeGreaterThan(afterFirst)
  })

  it('无有效时间标签时 timeToX 回落左缘、xToTimeIndex 返回 -1', () => {
    resetTimeAxisCache()
    const options = { xAxis: { type: 'time' }, labels: ['bad', 'also-bad'] }
    expect(timeToX(options, PLOT, 0)).toBe(PLOT.x)
    expect(xToTimeIndex(options, PLOT, 100)).toBe(-1)
  })
})
