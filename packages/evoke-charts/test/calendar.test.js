import { describe, it, expect } from 'vitest'
import { computeCalendarLayout, renderCalendarHeatmapChart, calendarHitTest } from '../src/renderer/charts-advanced.js'

const THEME = {
  colors: ['#175DFF', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  backgroundColor: '#ffffff',
  textColor: '#111827',
  textColorSecondary: '#6b7280',
  gridColor: '#eff0f3',
}

const PLOT = { x: 40, y: 10, width: 800, height: 220 }

// 固定区间：2026-06-01（周一）～ 2026-08-31（周一），weekStart 1
function data(start, end, step = 864e5) {
  const out = []
  for (let ts = Date.parse(start); ts <= Date.parse(end); ts += step) {
    const d = new Date(ts)
    const dow = d.getDay()
    const base = dow === 0 || dow === 6 ? 2 : 20
    out.push({ date: d.toISOString().slice(0, 10), value: base + (ts / 864e5) % 7 })
  }
  return out
}

const OPTS = (extra = {}) => ({
  type: 'calendar-heatmap',
  calendarData: data('2026-06-01', '2026-08-31'),
  calendar: { start: '2026-06-01', end: '2026-08-31', weekStart: 1, today: '2026-08-15', ...extra },
})

function recorder() {
  const calls = []
  const target = { measureText: () => ({ width: 10 }) }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (typeof prop !== 'string') return undefined
      return (...args) => calls.push({ name: prop, args })
    },
    set(obj, prop, value) {
      calls.push({ name: `set:${String(prop)}`, args: [value] })
      return true
    },
  })
  return { proxy, calls }
}

describe('日历热力布局（列=周 / 行=星期 / 月标签 / 今日）', () => {
  it('格子数量 = 区间天数；周一对齐后 92 天 → 14 周（尾部补齐到周日）', () => {
    const geo = computeCalendarLayout(PLOT, OPTS(), THEME)
    // 6-01 至 8-31 共 92 天；首周对齐（周一开始已是周界），尾周补到周日
    expect(geo.cols).toBe(Math.ceil(92 / 7))
    expect(geo.cells.length).toBe(92)
    // 行数 7：每列周一（row 0）到周日（row 6）
    expect(geo.cells[0].row).toBe(0)
  })

  it('数值等宽分档：满档值落第 4 档、低值落第 1 档、缺测为空档（ramps[0]）', () => {
    const geo = computeCalendarLayout(PLOT, OPTS(), THEME)
    const values = geo.cells.map((c) => c.value)
    const vMax = Math.max(...values)
    const top = geo.cells.find((c) => c.value === vMax)
    expect(top.color).toBe(geo.ramps[4])
    // 低值（≤ vMax/4）落第 1 档
    const low = geo.cells.find((c) => c.value > 0 && c.value <= vMax / 4)
    expect(low.color).toBe(geo.ramps[1])
    const none = computeCalendarLayout(PLOT, {
      calendarData: [{ date: '2026-06-05', value: 0 }],
      calendar: { start: '2026-06-01', end: '2026-06-07' },
    }, THEME)
    expect(none.cells.find((c) => c.label === '2026-06-05').color).toBe(none.ramps[0])
  })

  it('今日格打标；月份标签在月份变化列生成', () => {
    const geo = computeCalendarLayout(PLOT, OPTS(), THEME)
    const today = geo.cells.find((c) => c.today)
    expect(today.label).toBe('2026-08-15')
    const labels = geo.monthLabels.map((m) => m.label)
    expect(labels).toContain('7月')
    expect(labels).toContain('8月')
  })

  it('方块格：宽高相等、受方形上限约束并网格居中（宽画布不再拉成长条）', () => {
    const geo = computeCalendarLayout(PLOT, OPTS(), THEME)
    expect(geo.cellW).toBe(geo.cellH)
    expect(geo.cellH).toBeLessThanOrEqual(26)
    // 92 天 / 14 周：高度受限（availH = 220 - 18 - 22 = 180；7 行 6 间隙）
    expect(geo.cellH).toBeCloseTo((220 - 18 - 22 - 6 * 3) / 7, 5)
    // 网格在绘图区内水平居中（左右留白对称）
    const gridLeft = Math.min(...geo.cells.map((c) => c.x))
    const gridRight = Math.max(...geo.cells.map((c) => c.x + c.w))
    expect(gridLeft - PLOT.x).toBeCloseTo(PLOT.x + PLOT.width - gridRight, 1)
    // 周粒度：按月分列、每周一块纵向排列（3 个月 3 列；6 月 5 周、7 月 4 周、8 月 5 周）
    const week = computeCalendarLayout(PLOT, OPTS({ granularity: 'week' }), THEME)
    expect(week.cols).toBe(3)
    expect(week.rows).toBe(5)
    expect(week.cells.length).toBe(14)
    expect(week.cells.filter((c) => c.col === 0).map((c) => c.row)).toEqual([0, 1, 2, 3, 4])
    expect(week.cells.filter((c) => c.col === 1).map((c) => c.row)).toEqual([0, 1, 2, 3])
    expect(week.cells.filter((c) => c.col === 2).map((c) => c.row)).toEqual([0, 1, 2, 3, 4])
    expect(week.monthLabels.map((m) => m.label)).toEqual(['6月', '7月', '8月'])
    const firstWeek = week.cells.find((c) => c.col === 0 && c.row === 0)
    expect(firstWeek.value).toBeGreaterThan(30)
    expect(firstWeek.label).toBe('2026年6月1日 当周')
    expect(week.cellW).toBe(week.cellH)
    expect(week.cellW).toBe(26)
    const month = computeCalendarLayout(PLOT, OPTS({ granularity: 'month' }), THEME)
    expect(month.cols).toBe(3)
    expect(month.cellW).toBe(26)
    // cellSize 可覆盖方形上限
    const small = computeCalendarLayout(PLOT, OPTS({ cellSize: 14 }), THEME)
    expect(small.cellW).toBe(14)
    expect(small.cellH).toBe(14)
  })

  it('星期标签默认只标一/三/五（weekStart=1 → row 0/2/4）', () => {
    const geo = computeCalendarLayout(PLOT, OPTS(), THEME)
    expect(geo.showRows.map((r) => r.name)).toEqual(['一', '三', '五'])
    const geo2 = computeCalendarLayout(PLOT, OPTS({ showAllWeekdays: true }), THEME)
    expect(geo2.showRows.length).toBe(7)
  })
})

describe('整年日历热力（53 周 / 12 个月标签）', () => {
  const YEAR_OPTS = (calendar = {}, dataOverride) => ({
    type: 'calendar-heatmap',
    calendarData: dataOverride || data('2025-01-01', '2025-12-31'),
    calendar: { start: '2025-01-01', end: '2025-12-31', weekStart: 1, today: '2025-12-31', ...calendar },
  })
  const estWidth = (text) => [...String(text)].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 255 ? 11 : 6.2), 0)

  it('365 天铺满 53 周；月份标签 1月…12月，首列从 1 月起（不误标上一年 12 月）', () => {
    const geo = computeCalendarLayout(PLOT, YEAR_OPTS(), THEME)
    expect(geo.cols).toBe(53)
    expect(geo.cells.length).toBe(365)
    expect(geo.monthLabels.map((m) => m.label)).toEqual([
      '1月', '2月', '3月', '4月', '5月', '6月',
      '7月', '8月', '9月', '10月', '11月', '12月',
    ])
    // 2025-01-01 是周三：落在首列第 3 行（row 2），首个月份标签贴首列
    expect(geo.cells.find((c) => c.label === '2025-01-01').row).toBe(2)
    expect(geo.monthLabels[0].x).toBe(geo.originX)
  })

  it('月粒度整年输出 12 格并改用短标签，避免 "2026-01" 叠字', () => {
    const geo = computeCalendarLayout(PLOT, YEAR_OPTS({ granularity: 'month' }), THEME)
    expect(geo.cols).toBe(12)
    expect(geo.cells.length).toBe(12)
    expect(geo.monthLabels.map((m) => m.label)).toEqual([
      '1月', '2月', '3月', '4月', '5月', '6月',
      '7月', '8月', '9月', '10月', '11月', '12月',
    ])
    // 标签两两不重叠（按 11px 字号估算宽度）
    for (let i = 1; i < geo.monthLabels.length; i++) {
      expect(geo.monthLabels[i].x - geo.monthLabels[i - 1].x).toBeGreaterThanOrEqual(
        estWidth(geo.monthLabels[i - 1].label) + 4 - 1e-6,
      )
    }
  })

  it('周粒度整年按月分 12 列、每周一块纵向排列（共 53 块，最多 5 行），顶部标 1月…12月', () => {
    const geo = computeCalendarLayout(PLOT, YEAR_OPTS({ granularity: 'week' }), THEME)
    expect(geo.cols).toBe(12)
    expect(geo.rows).toBe(5)
    expect(geo.cells.length).toBe(53)
    expect(geo.monthLabels.map((m) => m.label)).toEqual([
      '1月', '2月', '3月', '4月', '5月', '6月',
      '7月', '8月', '9月', '10月', '11月', '12月',
    ])
    expect(geo.monthLabels[0].x).toBe(geo.originX)
    // 每月列内周块自上而下紧密排列（行号 0..n-1）
    for (let col = 0; col < 12; col++) {
      const rows = geo.cells.filter((c) => c.col === col).map((c) => c.row)
      expect(rows).toEqual(Array.from({ length: rows.length }, (_, i) => i))
      expect(rows.length).toBeGreaterThanOrEqual(4)
      expect(rows.length).toBeLessThanOrEqual(5)
    }
    // 2025-01-01（周三）所在周归 1 月首块；数值取该周区间内合计
    const jan1 = geo.cells.find((c) => c.col === 0 && c.row === 0)
    expect(jan1.label).toBe('2025年1月1日 当周')
    expect(jan1.value).toBeGreaterThan(0)
    const nextWeek = geo.cells.find((c) => c.col === 0 && c.row === 1)
    expect(nextWeek.label).toBe('2025年1月6日 当周')
    expect(nextWeek.value).not.toBe(jan1.value)
    // 跨月周归区间内首日所在月：2025-06-30（周一）那周留在 6 月列末块
    const junLast = geo.cells.find((c) => c.col === 5 && c.row === 4)
    expect(junLast.label).toBe('2025年6月30日 当周')
    // 命中该周块返回当周合计；块间空隙不命中
    const hit = calendarHitTest(jan1.x + jan1.w / 2, jan1.y + jan1.h / 2, PLOT, YEAR_OPTS({ granularity: 'week' }), THEME)
    expect(hit.params.name).toBe('2025年1月1日 当周')
    expect(hit.params.value).toBe(jan1.value)
    const miss = calendarHitTest(jan1.x - geo.gap - 1, jan1.y + 1, PLOT, YEAR_OPTS({ granularity: 'week' }), THEME)
    expect(miss === null || miss.params.name !== jan1.label).toBe(true)
  })

  it('窄画布上月份标签自动跳过放不下的项，不叠字；跨年时 1 月带年份', () => {
    const narrow = computeCalendarLayout({ x: 0, y: 0, width: 100, height: 220 }, YEAR_OPTS({ granularity: 'month' }), THEME)
    // 列距过窄时同年份改用月份数字（1…12），仍放不下才跳过
    expect(narrow.monthLabels.every((m) => /^\d{1,2}$/.test(m.label))).toBe(true)
    expect(narrow.monthLabels.length).toBeLessThan(12)
    for (let i = 1; i < narrow.monthLabels.length; i++) {
      expect(narrow.monthLabels[i].x - narrow.monthLabels[i - 1].x).toBeGreaterThanOrEqual(
        estWidth(narrow.monthLabels[i - 1].label) + 4 - 1e-6,
      )
    }
    const cross = computeCalendarLayout(PLOT, {
      type: 'calendar-heatmap',
      calendarData: data('2025-12-01', '2026-01-31'),
      calendar: { start: '2025-12-01', end: '2026-01-31', weekStart: 1, today: '2026-01-15' },
    }, THEME)
    expect(cross.monthLabels.map((m) => m.label)).toEqual(['12月', '2026年1月'])
  })
})

describe('日历热力渲染与命中同口径', () => {
  it('命中格子返回日期 + 数值；格间空隙不命中', () => {
    const geo = computeCalendarLayout(PLOT, OPTS(), THEME)
    const c = geo.cells[10]
    const hit = calendarHitTest(c.x + c.w / 2, c.y + c.h / 2, PLOT, OPTS(), THEME)
    expect(hit.params.name).toBe(c.label)
    expect(hit.params.value).toBe(c.value)
    const miss = calendarHitTest(c.x - Math.max(2, geo.gap / 2) - 1, c.y + 1, PLOT, OPTS(), THEME)
    expect(miss === null || miss.params.name !== c.label).toBe(true)
  })

  it('今日格有主色描边（stroke 出现在 fill 之后的两轮绘制里）', () => {
    const { proxy, calls } = recorder()
    renderCalendarHeatmapChart({
      ctx: proxy,
      theme: THEME,
      plotArea: PLOT,
      options: OPTS(),
      progress: 1,
      hoverIndex: -1,
    })
    const strokes = calls.filter((c) => c.name === 'stroke')
    expect(strokes.length).toBeGreaterThanOrEqual(1)
  })

  it('showScale 关闭后不画「少/多」', () => {
    const on = recorder()
    renderCalendarHeatmapChart({ ctx: on.proxy, theme: THEME, plotArea: PLOT, options: OPTS(), progress: 1, hoverIndex: -1 })
    const textsOn = on.calls.filter((c) => c.name === 'fillText').map((c) => String(c.args[0]))
    expect(textsOn).toContain('少')
    const off = recorder()
    renderCalendarHeatmapChart({ ctx: off.proxy, theme: THEME, plotArea: PLOT, options: OPTS({ showScale: false }), progress: 1, hoverIndex: -1 })
    const textsOff = off.calls.filter((c) => c.name === 'fillText').map((c) => String(c.args[0]))
    expect(textsOff).not.toContain('少')
  })
})
