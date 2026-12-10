// EbBarList — 排名条列表
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EbBarList from '../src/components/bar-list/index.vue'

const ITEMS = [
  { label: '华东', value: 400, extra: '32%' },
  { label: '华南', value: 200 },
  { label: '华北', value: 100 },
]

describe('EbBarList', () => {
  it('每行出齐五要素，排名自 1 起', () => {
    const w = mount(EbBarList, { props: { items: ITEMS } })
    const rows = w.findAll('.eb-bar-list__row')
    expect(rows.length).toBe(3)
    expect(rows[0].find('.eb-bar-list__rank').text()).toBe('1')
    expect(rows[2].find('.eb-bar-list__rank').text()).toBe('3')
    expect(rows[1].find('.eb-bar-list__label').text()).toBe('华南')
  })

  it('条长基准 = 最大值：首行 100%，半值 50%', () => {
    const w = mount(EbBarList, { props: { items: ITEMS } })
    const fills = w.findAll('.eb-bar-list__fill')
    expect(fills[0].attributes('style')).toContain('width: 100%')
    expect(fills[1].attributes('style')).toContain('width: 50%')
    expect(fills[2].attributes('style')).toContain('width: 25%')
  })

  it('format 函数作用于数值列', () => {
    const w = mount(EbBarList, { props: { items: ITEMS, format: (v) => v + ' 万' } })
    expect(w.findAll('.eb-bar-list__value')[0].text()).toBe('400 万')
  })

  it('showRank=false 隐藏序号列', () => {
    const w = mount(EbBarList, { props: { items: ITEMS, showRank: false } })
    expect(w.find('.eb-bar-list__rank').exists()).toBe(false)
  })

  it('extra 副信息渲染', () => {
    const w = mount(EbBarList, { props: { items: ITEMS } })
    expect(w.findAll('.eb-bar-list__extra')[0].text()).toBe('32%')
    expect(w.findAll('.eb-bar-list__extra').length).toBe(1)
  })

  it('全零与空数组：条长 0 不出 NaN', () => {
    const w = mount(EbBarList, { props: { items: [{ label: 'a', value: 0 }] } })
    expect(w.find('.eb-bar-list__fill').attributes('style')).toContain('width: 0%')
    const w2 = mount(EbBarList, { props: { items: [] } })
    expect(w2.findAll('.eb-bar-list__row').length).toBe(0)
  })
})
