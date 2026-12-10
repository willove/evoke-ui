// EbTracker — 周期状态历史条
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EbTracker from '../src/components/tracker/index.vue'

const ROWS = [
  { date: '12-01', status: 'up' },
  { date: '12-02', status: 'up' },
  { date: '12-03', status: 'down' },
  { date: '12-04', status: 'maintenance' },
  { date: '12-05', status: 'degraded' },
]

describe('EbTracker', () => {
  it('每段出一条，状态类名正确', () => {
    const w = mount(EbTracker, { props: { rows: ROWS } })
    const bars = w.findAll('.eb-tracker__bar')
    expect(bars.length).toBe(5)
    expect(bars[0].classes()).toContain('eb-tracker__bar--up')
    expect(bars[2].classes()).toContain('eb-tracker__bar--down')
    expect(bars[3].classes()).toContain('eb-tracker__bar--maintenance')
    expect(bars[4].classes()).toContain('eb-tracker__bar--degraded')
  })

  it('未知状态回退 empty 类与文案', () => {
    const w = mount(EbTracker, { props: { rows: [{ date: 'x', status: 'zzz' }] } })
    expect(w.find('.eb-tracker__bar--empty').exists()).toBe(true)
    expect(w.find('.eb-tracker__bar').attributes('title')).toContain('无数据')
  })

  it('title = 日期 + 状态文案', () => {
    const w = mount(EbTracker, { props: { rows: [{ date: '12-03', status: 'down' }] } })
    expect(w.find('.eb-tracker__bar').attributes('title')).toBe('12-03 故障')
  })

  it('statusLabels 覆盖文案进 title 与 aria', () => {
    const w = mount(EbTracker, {
      props: { rows: [{ date: 'd', status: 'up' }], statusLabels: { up: '在线' } },
    })
    expect(w.find('.eb-tracker__bar').attributes('title')).toBe('d 在线')
    expect(w.find('.eb-tracker').attributes('aria-label')).toContain('在线')
  })

  it('aria 汇总各状态段数', () => {
    const w = mount(EbTracker, { props: { rows: ROWS } })
    const aria = w.find('.eb-tracker').attributes('aria-label')
    expect(aria).toContain('2 段正常')
    expect(aria).toContain('1 段故障')
  })

  it('空 rows：容器 aria 为无数据', () => {
    const w = mount(EbTracker, { props: { rows: [] } })
    expect(w.find('.eb-tracker').attributes('aria-label')).toBe('无状态数据')
    expect(w.findAll('.eb-tracker__bar').length).toBe(0)
  })
})
