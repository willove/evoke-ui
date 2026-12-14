import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import EbButton from '../src/components/button/index.vue'
import EbDataTable from '../src/components/data-table/index.vue'

/**
 * 操作列宽度与对齐。
 *
 * 背景：操作列宽度此前靠手写估算（示例写 72），而末列要吃 cell-pad-x(8) 与
 * --eb-table-edge-pad(12)，可用宽度只剩 44px，比一个「详情」按钮的 48px 还窄，
 * 于是被 text-overflow 裁成「详情 …」。同时表头左对齐、按钮文字被自身内边距
 * 推右 8px，两者错位。
 *
 * 现在：宽度按插槽里的操作数量推算，表头与内容都居中。
 */

const COLUMNS = [
  { prop: 'name', label: '名称' },
  { prop: 'amount', label: '金额' },
]
const ROWS = [
  { id: 1, name: '订单 A', amount: 100 },
  { id: 2, name: '订单 B', amount: 200 },
]

const mountWith = ({ buttons = 1, props = {}, slots } = {}) =>
  mount(EbDataTable, {
    props: { columns: COLUMNS, data: ROWS, showPagination: false, ...props },
    slots:
      slots ??
      {
        operations: () =>
          Array.from({ length: buttons }, (_, index) =>
            h(EbButton, { link: true, size: 'small' }, () => `操作${index}`),
          ),
      },
    attachTo: document.body,
  })

/** 操作列是最后一列，宽度落在它对应的 col 上 */
const settle = async (wrapper) => {
  await nextTick()
  await nextTick()
  return wrapper
}

const lastColWidth = (wrapper) => {
  const cols = wrapper.findAll('colgroup col')
  const style = cols[cols.length - 1]?.attributes('style') || ''
  const matched = /width:\s*(\d+)px/.exec(style)
  return matched ? Number(matched[1]) : null
}

const lastHeaderClass = (wrapper) => {
  const headers = wrapper.findAll('thead th')
  return headers[headers.length - 1]?.classes() || []
}

describe('EbDataTable — 操作列宽度与对齐', () => {
  it('一个操作按 88px 推算，够放一个 2 字文字按钮', async () => {
    const wrapper = await settle(mountWith({ buttons: 1 }))
    expect(lastColWidth(wrapper)).toBe(88)
    wrapper.unmount()
  })

  it('两个操作按 144px 推算，随数量增长而不是写死', async () => {
    const wrapper = await settle(mountWith({ buttons: 2 }))
    expect(lastColWidth(wrapper)).toBe(144)
    wrapper.unmount()
  })

  it('三个操作继续按同一增量增长', async () => {
    const wrapper = await settle(mountWith({ buttons: 3 }))
    expect(lastColWidth(wrapper)).toBe(200)
    wrapper.unmount()
  })

  it('显式传宽度时以传入值为准', async () => {
    const wrapper = await settle(mountWith({ buttons: 2, props: { operationsWidth: 120 } }))
    expect(lastColWidth(wrapper)).toBe(120)
    wrapper.unmount()
  })

  it('插槽依赖真实数据形态、探测失败时退回 136px 而不是崩掉', async () => {
    const wrapper = await settle(
      mountWith({
        props: { data: [{ id: 1, name: 'A', deep: { nested: { value: 'x' } } }] },
        slots: {
          operations: ({ row }) => h('span', `${row.deep.nested.value}`),
        },
      }),
    )
    expect(lastColWidth(wrapper)).toBe(136)
    wrapper.unmount()
  })

  it('表头与数据格都用居中，避免按钮内边距造成的错位', async () => {
    const wrapper = await settle(mountWith({ buttons: 1 }))
    expect(lastHeaderClass(wrapper)).toContain('is-center')
    const cells = wrapper.findAll('tbody tr:first-child td')
    expect(cells[cells.length - 1].classes()).toContain('is-center')
    wrapper.unmount()
  })

  it('没有操作插槽时不渲染操作列', async () => {
    const wrapper = await settle(
      mount(EbDataTable, {
        props: { columns: COLUMNS, data: ROWS, showPagination: false },
        attachTo: document.body,
      }),
    )
    const headers = wrapper.findAll('thead th')
    expect(headers.map((th) => th.text())).not.toContain('操作')
    wrapper.unmount()
  })
})
