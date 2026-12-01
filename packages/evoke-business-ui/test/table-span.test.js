import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import EbTable from '../src/components/table/index.vue'
import EbTableColumn from '../src/components/table/column.vue'

const rows = [
  { region: '华东', name: '设备 A', owner: '张三', amount: 12000 },
  { region: '华东', name: '设备 B', owner: '李四', amount: 8000 },
  { region: '华南', name: '设备 C', owner: '王五', amount: 15000 },
  { region: '合计', name: '', owner: '—', amount: 35000 },
]

const columns = () => [
  h(EbTableColumn, { prop: 'region', label: '区域' }),
  h(EbTableColumn, { prop: 'name', label: '项目' }),
  h(EbTableColumn, { prop: 'owner', label: '负责人' }),
  h(EbTableColumn, { prop: 'amount', label: '金额' }),
]

function mountTable(props = {}) {
  return mount(EbTable, {
    props: { data: rows, ...props },
    slots: { default: columns },
    attachTo: document.body,
  })
}

const bodyRows = (wrapper) => wrapper.findAll('tbody tr[data-row-index]')

describe('EbTable span-method', () => {
  it('数组返回值：rowspan 合并 + 0 值格不渲染 + colspan 合并', async () => {
    const wrapper = mountTable({
      spanMethod: ({ rowIndex, columnIndex }) => {
        if (columnIndex === 0 && rowIndex === 0) return [2, 1]
        if (columnIndex === 0 && rowIndex === 1) return [0, 0]
        if (rowIndex === 3 && columnIndex === 0) return [1, 2]
        if (rowIndex === 3 && columnIndex === 1) return [0, 0]
        return undefined
      },
    })
    await nextTick()
    const trs = bodyRows(wrapper)
    expect(trs.length).toBe(4)

    // 第 1 行：区域列跨 2 行，其余 3 列正常
    const firstRowCells = trs[0].findAll('td')
    expect(firstRowCells.length).toBe(4)
    expect(firstRowCells[0].attributes('rowspan')).toBe('2')

    // 第 2 行：区域格被合并掉，只剩 3 格
    expect(trs[1].findAll('td').length).toBe(3)

    // 第 4 行：区域 + 项目合并成 1 格，再加班负责人/金额 → 3 格
    const lastRowCells = trs[3].findAll('td')
    expect(lastRowCells.length).toBe(3)
    expect(lastRowCells[0].attributes('colspan')).toBe('2')
    wrapper.unmount()
  })

  it('对象返回值：{ rowspan, colspan } 与数组等价', async () => {
    const wrapper = mountTable({
      spanMethod: ({ rowIndex, columnIndex }) => {
        if (columnIndex === 0 && rowIndex === 0) return { rowspan: 2, colspan: 1 }
        if (columnIndex === 0 && rowIndex === 1) return { rowspan: 0, colspan: 0 }
      },
    })
    await nextTick()
    const trs = bodyRows(wrapper)
    expect(trs[0].findAll('td')[0].attributes('rowspan')).toBe('2')
    expect(trs[1].findAll('td').length).toBe(3)
    wrapper.unmount()
  })

  it('virtual 模式下忽略合并并只提示一次', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountTable({ virtual: true, height: 200, rowHeight: 40, spanMethod: () => [2, 1] })
    await nextTick()
    const trs = bodyRows(wrapper)
    expect(trs.length).toBeGreaterThan(0)
    expect(trs[0].findAll('td')[0].attributes('rowspan')).toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0][0])).toContain('span-method')
    warn.mockRestore()
    wrapper.unmount()
  })
})
