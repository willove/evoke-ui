
// a11y 收尾三项：
// ①tabindex 门控——只有键盘巡历图型可聚焦（聚焦无反应比不可聚焦更伤）
// ②aria-live 区在 role=img（画布）之外——ARIA 规范下 role=img 后代是展示性内容
// ③数据替代文本——aria-label 自动汇总图型/标题/系列名，显式 ariaLabel 仍优先
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvChart from '../src/chart.vue'

const flush = () => new Promise((r) => setTimeout(r, 40))

describe('a11y 收尾', () => {
  it('全部巡历图型（含饼族 / 关系图）画布可聚焦', async () => {
    const bar = mount(EvChart, { props: { options: { type: 'bar', labels: ['一', '二'], series: [{ name: 'A', data: [1, 2] }] } }, attachTo: document.body })
    await flush()
    expect(bar.find('canvas').attributes('tabindex')).toBe('0')
    bar.unmount()
    const pie = mount(EvChart, { props: { options: { type: 'pie', pieData: [{ name: '甲', value: 50 }, { name: '乙', value: 50 }] } }, attachTo: document.body })
    await flush()
    expect(pie.find('canvas').attributes('tabindex')).toBe('0')
    pie.unmount()
    const sankey = mount(EvChart, { props: { options: { type: 'sankey', sankeyData: { nodes: [{ name: 'A' }, { name: 'B' }], links: [{ source: 'A', target: 'B', value: 1 }] } } }, attachTo: document.body })
    await flush()
    expect(sankey.find('canvas').attributes('tabindex')).toBe('0')
    sankey.unmount()
  })

  it('aria-live 区不在 role=img 元素内部（规范要求 role=img 后代为展示性内容）', async () => {
    const wrapper = mount(EvChart, { props: { options: { type: 'bar', labels: ['一', '二'], series: [{ name: 'A', data: [1, 2] }] } }, attachTo: document.body })
    await flush()
    const live = wrapper.find('[role="status"]')
    expect(live.exists()).toBe(true)
    const img = wrapper.find('[role="img"]')
    expect(img.exists()).toBe(true)
    expect(img.element.contains(live.element), 'aria-live 区必须在 role=img（画布）之外').toBe(false)
    wrapper.unmount()
  })

  it('数据替代文本：aria-label 汇总图型/标题/系列名，显式 ariaLabel 优先', async () => {
    const w1 = mount(EvChart, { props: { options: { type: 'bar', title: '月度销售', labels: ['一', '二', '三'], series: [{ name: '线上', data: [1, 2, 3] }, { name: '线下', data: [2, 1, 2] }] } }, attachTo: document.body })
    await flush()
    const label1 = w1.find('canvas').attributes('aria-label')
    expect(label1).toContain('柱状图')
    expect(label1).toContain('月度销售')
    expect(label1).toContain('线上')
    expect(label1).toContain('线下')
    w1.unmount()
    const w2 = mount(EvChart, { props: { options: { type: 'pie', pieData: [{ name: '会员', value: 86 }, { name: '社群', value: 62 }], ariaLabel: '自定义描述' } }, attachTo: document.body })
    await flush()
    expect(w2.find('canvas').attributes('aria-label')).toBe('自定义描述')
    w2.unmount()
  })

  it('关系图节点名进入 aria-label（桑基 / 弦 / 弧长的 nodes 对象不再漏读）', async () => {
    const cases = [
      {
        type: 'sankey',
        title: '流量转化',
        sankeyData: { nodes: [{ name: '搜索' }, { name: '直访' }, { name: '成交' }], links: [{ source: '搜索', target: '成交', value: 3 }, { source: '直访', target: '成交', value: 2 }] },
        expect: ['搜索', '直访', '成交'],
      },
      {
        type: 'chord',
        chordData: { nodes: [{ name: '华东' }, { name: '华南' }], links: [{ source: '华东', target: '华南', value: 4 }] },
        expect: ['华东', '华南'],
      },
      {
        type: 'arc',
        arcData: { nodes: [{ name: '入口' }, { name: '注册' }, { name: '下单' }], links: [{ source: '入口', target: '注册', value: 5 }, { source: '注册', target: '下单', value: 3 }] },
        expect: ['入口', '注册', '下单'],
      },
    ]
    for (const c of cases) {
      const { expect: expected, ...options } = c
      const wrapper = mount(EvChart, { props: { options }, attachTo: document.body })
      await flush()
      const label = wrapper.find('canvas').attributes('aria-label')
      expected.forEach((name) => expect(label).toContain(name))
      wrapper.unmount()
    }
  })

  it('空态/错误态画布不可聚焦', async () => {
    const wrapper = mount(EvChart, { props: { options: { labels: [], series: [] } }, attachTo: document.body })
    await flush()
    expect(wrapper.find('canvas').exists()).toBe(false)
    wrapper.unmount()
  })
})
