import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import EbTable from '../src/components/table/index.vue'
import EbTableColumn from '../src/components/table/column.vue'

const rows = [{ name: 'A', amount: 1 }]

function mountTable(props = {}) {
  return mount(EbTable, {
    props: { data: rows, border: true, ...props },
    slots: {
      default: () => [
        h(EbTableColumn, { prop: 'name', label: '名称', width: 120 }),
        h(EbTableColumn, { prop: 'amount', label: '金额', width: 120 }),
      ],
    },
    attachTo: document.body,
  })
}

describe('EbTable 列宽拖拽', () => {
  it('resizable=false 不渲染拖拽把手', () => {
    const wrapper = mountTable()
    expect(wrapper.find('.eb-table__resize-handle').exists()).toBe(false)
    wrapper.unmount()
  })

  it('拖拽右缘更新列宽并 emit header-dragend', async () => {
    const wrapper = mountTable({ resizable: true })
    await nextTick()
    const th = wrapper.findAll('thead th')[0]
    th.element.getBoundingClientRect = () => ({ width: 120, height: 40, top: 0, left: 0, right: 120, bottom: 40 })
    const handle = th.find('.eb-table__resize-handle')
    expect(handle.exists()).toBe(true)

    await handle.trigger('mousedown', { clientX: 100, button: 0 })
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 160 }))
    await nextTick()
    expect(wrapper.findAll('col')[0].attributes('style')).toContain('width: 180px')
    expect(document.body.classList.contains('eb-table-resizing')).toBe(true)

    document.dispatchEvent(new MouseEvent('mouseup', { clientX: 160 }))
    await nextTick()
    expect(document.body.classList.contains('eb-table-resizing')).toBe(false)
    const event = wrapper.emitted('header-dragend')[0]
    expect(event[0]).toBe(180)
    expect(event[1]).toBe(120)
    expect(event[2].prop).toBe('name')
    wrapper.unmount()
  })

  it('向左拖过下限时钳到最小宽度', async () => {
    const wrapper = mountTable({ resizable: true })
    await nextTick()
    const th = wrapper.findAll('thead th')[0]
    th.element.getBoundingClientRect = () => ({ width: 120, height: 40, top: 0, left: 0, right: 120, bottom: 40 })
    const handle = th.find('.eb-table__resize-handle')
    await handle.trigger('mousedown', { clientX: 100, button: 0 })
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: -400 }))
    await nextTick()
    expect(wrapper.findAll('col')[0].attributes('style')).toContain('width: 60px')
    document.dispatchEvent(new MouseEvent('mouseup', { clientX: -400 }))
    wrapper.unmount()
  })
})
