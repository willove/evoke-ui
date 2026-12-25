import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'

import EbConfigProvider from '../src/components/config-provider/index.vue'
import EbTable from '../src/components/table/index.vue'
import EbTableColumn from '../src/components/table/column.vue'
import EbDataTable from '../src/components/data-table/index.vue'
import EbTablePage from '../src/components/table-page/index.vue'
import EbPagination from '../src/components/pagination/index.vue'
import EbTree from '../src/components/tree/index.vue'
import EbTransfer from '../src/components/transfer/index.vue'
import EbCollapse from '../src/components/collapse/index.vue'
import EbCollapseItem from '../src/components/collapse/item.vue'
import EbUpload from '../src/components/upload/index.vue'
import EbScrollbar from '../src/components/scrollbar/index.vue'
import EbSplitter from '../src/components/splitter/index.vue'
import EbSplitterPanel from '../src/components/splitter/panel.vue'

// 直接导入组件且不使用全局 app.use，确保各组件模板中的 eb-* 子组件均由本地导入正确解析
const wrappers: VueWrapper<any>[] = []

function mountC(component: any, options: Record<string, any> = {}): VueWrapper<any> {
  const wrapper = mount(component, { attachTo: document.body, ...options }) as VueWrapper<any>
  wrappers.push(wrapper)
  return wrapper
}

async function flushAll() {
  await nextTick()
  await nextTick()
  await new Promise((r) => setTimeout(r, 0))
  await nextTick()
}

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount()
  document.body.innerHTML = ''
  document.body.classList.remove('eb-tree-dragging', 'eb-table-resizing')
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
})

describe('EbTable & EbTableColumn', () => {
  it('渲染表头、数据行、formatter 与自定义 cell 插槽，子组件均本地解析', async () => {
    const w = mountC(EbTable, {
      props: { data: [{ id: 1, name: '香蕉', qty: 2 }, { id: 2, name: '苹果', qty: 3 }], rowKey: 'id' },
      slots: {
        default: () => [
          h(EbTableColumn, { prop: 'name', label: '名称' }),
          h(EbTableColumn, { prop: 'qty', label: '数量', formatter: (row: any) => `×${row.qty}` }),
          h(
            EbTableColumn,
            { prop: 'custom', label: '自定义' },
            { default: ({ row }: any) => h('span', { class: 'custom-cell' }, `${row.name}!`) },
          ),
        ],
      },
    })
    await flushAll()

    expect(w.find('table.eb-table__header').exists()).toBe(true)
    expect(w.findAll('.eb-table__header th')).toHaveLength(3)
    const rows = w.findAll('.eb-table__body tbody tr.eb-table__row')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('香蕉')
    expect(rows[0].text()).toContain('×2')
    expect(w.findAll('.custom-cell').map((n) => n.text())).toEqual(['香蕉!', '苹果!'])
    expect(w.find('eb-table-column').exists()).toBe(false)
  })

  it('排序按钮 type=button、aria-sort、data-state 与排序数据联动，sort-change 上报', async () => {
    const w = mountC(EbTable, {
      props: { data: [{ id: 1, name: '香蕉' }, { id: 2, name: '苹果' }], rowKey: 'id' },
      slots: {
        default: () => [h(EbTableColumn, { prop: 'name', label: '名称', sortable: true })],
      },
    })
    await flushAll()

    const btn = w.find('button.eb-table__sort-wrapper')
    expect(btn.attributes('type')).toBe('button')
    expect(btn.attributes('data-state')).toBe('none')
    const th = w.find('th')
    expect(th.attributes('aria-sort')).toBe('none')

    await btn.trigger('click')
    expect(w.emitted('sort-change')?.[0]?.[0]).toMatchObject({ prop: 'name', order: 'ascending' })
    expect(th.attributes('aria-sort')).toBe('ascending')
    expect(btn.attributes('data-state')).toBe('ascending')
    expect(w.findAll('.eb-table__body tr.eb-table__row')[0].text()).toContain('苹果')

    await btn.trigger('click')
    expect(w.emitted('sort-change')?.[1]?.[0]).toMatchObject({ prop: 'name', order: 'descending' })
    expect(th.attributes('aria-sort')).toBe('descending')
    expect(w.findAll('.eb-table__body tr.eb-table__row')[0].text()).toContain('香蕉')

    await btn.trigger('click')
    expect(w.emitted('sort-change')?.[2]?.[0]).toMatchObject({ prop: 'name', order: null })
    expect(w.findAll('.eb-table__body tr.eb-table__row')[0].text()).toContain('香蕉')

    // 清空排序通知外部（远程排序联动可复位）
    w.vm.sort('name', 'ascending')
    await nextTick()
    w.vm.clearSort()
    const last = w.emitted('sort-change')!.at(-1)![0] as any
    expect(last.order).toBeNull()
  })

  it('勾选行更新 selection 与 data-state，且勾选操作不冒泡触发 row-click；radio 不显示 true 文案', async () => {
    const rowsData = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]
    const multi = mountC(EbTable, {
      props: { data: rowsData, rowKey: 'id' },
      slots: {
        default: () => [
          h(EbTableColumn, { type: 'selection' }),
          h(EbTableColumn, { prop: 'name', label: '名称' }),
        ],
      },
    })
    await flushAll()
    const firstLabel = multi.find('.eb-table__body .eb-checkbox')
    expect(firstLabel.exists()).toBe(true)
    await firstLabel.trigger('click')
    expect(multi.emitted('row-click')).toBeUndefined()
    expect(multi.emitted('selection-change')?.at(-1)?.[0]).toHaveLength(1)
    expect(multi.find('.eb-table__body tr.eb-table__row').classes()).toContain('is-selected')
    expect(multi.find('.eb-table__body tr.eb-table__row').attributes('data-state')).toBe('selected')

    const single = mountC(EbTable, {
      props: { data: rowsData, rowKey: 'id', selectionType: 'radio', selection: 'b' },
      slots: {
        default: () => [
          h(EbTableColumn, { type: 'selection' }),
          h(EbTableColumn, { prop: 'name', label: '名称' }),
        ],
      },
    })
    await flushAll()
    expect(single.findAll('.eb-radio__label')[0].text()).toBe('')
    const firstRadio = single.findAll('.eb-table__body .eb-radio')[0]
    await firstRadio.find('input[type="radio"]').setValue(true)
    expect(single.emitted('update:selection')?.at(-1)?.[0]).toBe('a')
  })

  it('showHeader=false 隐藏表头；列 label 动态更新与条件列插入位置保持插槽顺序', async () => {
    const noHeader = mountC(EbTable, {
      props: { showHeader: false, data: [{ name: 'x' }] },
      slots: { default: () => [h(EbTableColumn, { prop: 'name', label: '名称' })] },
    })
    await flushAll()
    expect(noHeader.find('.eb-table__header-wrapper').exists()).toBe(false)
    expect(noHeader.find('.eb-table__body').text()).toContain('x')

    const labelRef = ref('列一')
    const showMiddle = ref(false)
    const Host = defineComponent({
      setup() {
        return () =>
          h(EbTable, { data: [{ a: '1', b: '2', mid: 'm' }] }, {
            default: () => [
              h(EbTableColumn, { prop: 'a', label: labelRef.value }),
              showMiddle.value ? h(EbTableColumn, { prop: 'mid', label: '中间列' }) : null,
              h(EbTableColumn, { prop: 'b', label: '列二' }),
            ],
          })
      },
    })
    const host = mountC(Host)
    await flushAll()
    expect(host.findAll('.eb-table__header th').map((th) => th.text())).toEqual(['列一', '列二'])

    labelRef.value = '列一改'
    showMiddle.value = true
    await flushAll()
    expect(host.findAll('.eb-table__header th').map((th) => th.text())).toEqual(['列一改', '中间列', '列二'])
  })

  it('列筛选弹层 data-state 与 filter-method 过滤生效，filter-change 上报', async () => {
    const w = mountC(EbTable, {
      attachTo: document.body,
      props: { data: [{ id: 1, city: '北京' }, { id: 2, city: '上海' }] },
      slots: {
        default: () => [
          h(EbTableColumn, {
            prop: 'city',
            label: '城市',
            filters: [{ text: '北京', value: '北京' }, { text: '上海', value: '上海' }],
            filterMethod: (value: any, row: any) => row.city === value,
          }),
        ],
      },
    })
    await flushAll()
    expect(w.findAll('.eb-table__body tr.eb-table__row')).toHaveLength(2)

    const trigger = w.find('.eb-table__column-filter-trigger')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    await flushAll()

    const panel = document.body.querySelector('.eb-table__filter')
    expect(panel).toBeTruthy()
    expect(panel!.getAttribute('data-state')).toBe('open')
    expect(trigger.attributes('data-state')).toBe('open')

    ;(panel!.querySelectorAll('.eb-table__filter-list-item')[0] as HTMLElement).click()
    const applyBtn = Array.from(panel!.querySelectorAll('button')).find((b) => b.textContent?.includes('筛选'))!
    applyBtn.click()
    await flushAll()

    expect(w.emitted('filter-change')?.at(-1)?.[0]).toBeTruthy()
    const visibleRows = w.findAll('.eb-table__body tr.eb-table__row')
    expect(visibleRows).toHaveLength(1)
    expect(visibleRows[0].text()).toContain('北京')
    expect(document.body.querySelector('.eb-table__filter')).toBeNull()
  })

  it('展开列与 editable 单元格可用；冻结行提交编辑不抛错且发出 cell-change', async () => {
    const frozen = Object.freeze({ id: 1, name: '原名' })
    const w = mountC(EbTable, {
      props: { data: [frozen], rowKey: 'id' },
      slots: {
        default: () => [
          h(EbTableColumn, { type: 'expand' }, { default: ({ row }: any) => h('div', { class: 'exp-box' }, row.name) }),
          h(EbTableColumn, { prop: 'name', label: '名称', editable: true }),
        ],
      },
    })
    await flushAll()
    const expandBtn = w.find('button.eb-table__expand-icon')
    expect(expandBtn.attributes('type')).toBe('button')
    await expandBtn.trigger('click')
    expect(w.find('.exp-box').exists()).toBe(true)
    expect(w.emitted('expand-change')).toBeTruthy()

    await w.find('.eb-table__editable-text').trigger('click')
    const input = w.find('input.eb-table__edit-input')
    expect(input.exists()).toBe(true)
    await input.setValue('新名')
    await input.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('cell-change')?.[0]?.[0]).toMatchObject({ prop: 'name', value: '新名', oldValue: '原名' })
    expect(w.emitted('row-click')).toBeUndefined()
  })
})

describe('EbPagination', () => {
  it('渲染页码按钮（type=button、aria-current），点击下一页与页码触发对应事件', async () => {
    const w = mountC(EbPagination, {
      props: { currentPage: 2, pageSize: 10, total: 95, layout: 'prev, pager, next' },
    })
    expect(w.attributes('role')).toBe('navigation')
    const pageButtons = w.findAll('button.eb-pager__btn')
    expect(pageButtons.length).toBeGreaterThanOrEqual(5)
    expect(pageButtons.every((b) => b.attributes('type') === 'button')).toBe(true)
    const active = w.find('li[aria-current="page"] button.eb-pager__btn, button.eb-pager__btn.is-active')
    expect(active.text()).toBe('2')

    await w.find('button.btn-next').trigger('click')
    expect(w.emitted('update:currentPage')?.at(-1)).toEqual([3])
    expect(w.emitted('current-change')?.at(-1)).toEqual([3])
    expect(w.emitted('next-click')?.at(-1)).toEqual([3])

    const btn5 = pageButtons.find((b) => b.text() === '5')!
    await btn5.trigger('click')
    expect(w.emitted('update:currentPage')?.at(-1)).toEqual([5])
    expect(w.emitted('current-change')?.at(-1)).toEqual([5])

    const countBefore = w.emitted('update:currentPage')!.length
    await active.trigger('click')
    expect(w.emitted('update:currentPage')!.length).toBe(countBefore)

    await w.find('button.btn-prev').trigger('click')
    expect(w.emitted('prev-click')?.at(-1)).toEqual([1])
  })

  it('hideOnSinglePage 生效；disabled 阻止翻页并外显 data-state；size 默认跟随 ConfigProvider', async () => {
    const hidden = mountC(EbPagination, {
      props: { total: 5, pageSize: 10, hideOnSinglePage: true },
    })
    expect(hidden.find('.eb-pagination').exists()).toBe(false)

    const disabled = mountC(EbPagination, {
      props: { currentPage: 2, total: 50, disabled: true, layout: 'prev, pager, next' },
    })
    expect(disabled.attributes('data-state')).toBe('disabled')
    await disabled.find('.eb-pager__btn').trigger('click')
    expect(disabled.emitted('update:currentPage')).toBeUndefined()

    const viaConfig = mountC(EbConfigProvider, {
      props: { size: 'small' },
      slots: { default: () => h(EbPagination, { total: 50 }) },
    })
    expect(viaConfig.find('.eb-pagination').classes()).toContain('eb-pagination--small')
  })
})

describe('EbTree', () => {
  const makeData = () => [
    { id: 1, label: '父节点', children: [{ id: 2, label: '子节点' }] },
    { id: 3, label: '禁用父', disabled: true, children: [{ id: 4, label: '禁用子', disabled: true }] },
  ]

  it('渲染节点、点击展开与选中触发事件，节点 checkbox 勾选触发 check 与 check-change', async () => {
    const w = mountC(EbTree, {
      props: { data: makeData(), nodeKey: 'id', showCheckbox: true, highlightCurrent: true },
    })
    expect(w.attributes('role')).toBe('tree')
    expect(w.find('eb-tree-node').exists()).toBe(false)
    expect(w.find('.eb-tree-node').classes()).toContain('eb-tree-node')
    expect(w.find('.eb-tree-node').attributes('data-state')).toBe('closed')
    const childGroup = w.find('.eb-tree-node__children')
    expect(childGroup.isVisible()).toBe(false)

    await w.find('.eb-tree-node__expand-icon').trigger('click')
    expect(w.emitted('node-expand')).toBeTruthy()
    expect(childGroup.isVisible()).toBe(true)
    expect(w.find('.eb-tree-node').attributes('data-state')).toBe('open')
    expect(w.find('.eb-tree-node').attributes('aria-expanded')).toBe('true')

    await w.find('.eb-tree-node__content').trigger('click')
    expect(w.emitted('node-click')?.at(-1)?.[0]).toMatchObject({ id: 1 })
    expect(w.emitted('current-change')?.at(-1)?.[0]).toMatchObject({ id: 1 })
    expect(w.find('.eb-tree-node').classes()).toContain('is-current')

    await w.find('.eb-tree-node__checkbox input[type="checkbox"]').setValue(true)
    expect(w.emitted('check')).toHaveLength(1)
    expect((w.emitted('check')![0][1] as any).checkedKeys).toEqual(expect.arrayContaining([1, 2]))
    expect(w.emitted('check-change')?.[0]).toEqual([expect.objectContaining({ id: 1 }), true])
  })

  it('父级勾选不强制勾选禁用后代；取消全选类操作保留非禁用已选边界', async () => {
    const w = mountC(EbTree, {
      props: {
        data: [
          { id: 10, label: '父', children: [{ id: 11, label: '可选项' }, { id: 12, label: '锁定项', disabled: true }] },
        ],
        nodeKey: 'id',
        showCheckbox: true,
      },
    })
    await w.find('.eb-tree-node__checkbox input[type="checkbox"]').setValue(true)
    const keys = (w.vm as any).getCheckedKeys()
    expect(keys).toContain(11)
    expect(keys).not.toContain(12)
    // 因禁用子项 12 未勾选，父级 10 处于半选态（不强制把禁用子项算作全选）
    expect((w.vm as any).getHalfCheckedKeys()).toContain(10)
  })

  it('键盘方向键展开/移动、aria-activedescendant 同步，内部 input 上的空格不被根键盘重复处理', async () => {
    const w = mountC(EbTree, {
      props: { data: makeData(), nodeKey: 'id', showCheckbox: true },
    })
    await w.trigger('keydown', { key: 'ArrowDown' })
    const activeId = w.attributes('aria-activedescendant')
    expect(activeId).toBeTruthy()
    expect(w.find(`#${activeId}`).exists()).toBe(true)

    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('node-expand')).toBeTruthy()

    await w.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('node-click')).toBeTruthy()

    const checkCount = w.emitted('check')?.length ?? 0
    await w.find('input[type="checkbox"]').trigger('keydown', { key: ' ' })
    // 原生 input 自身响应空格恰好切换一次（不能被根 keydown 再叠加一次造成双翻转）
    expect(w.emitted('check')?.length ?? 0).toBe(checkCount + 1)
    expect(w.emitted('check-change')?.at(-1)?.[1]).toBe(true)
  })

  it('filterNodeMethod 函数属性配合 filter() 实例方法过滤节点', async () => {
    const w = mountC(EbTree, {
      props: {
        data: makeData(),
        nodeKey: 'id',
        filterNodeMethod: (value: string, raw: any) => String(raw.label).includes(value),
      },
    })
    ;(w.vm as any).filter('子节点')
    await flushAll()
    expect(w.text()).toContain('子节点')
    expect(w.text()).not.toContain('禁用子')
  })

  it('数据引用刷新时保留已展开与已勾选状态', async () => {
    const w = mountC(EbTree, {
      props: { data: makeData(), nodeKey: 'id', showCheckbox: true, defaultExpandedKeys: [1], defaultCheckedKeys: [2] },
    })
    expect((w.vm as any).getCheckedKeys()).toContain(2)
    await w.setProps({
      data: [{ id: 1, label: '父节点改名', children: [{ id: 2, label: '子节点' }] }],
    })
    expect(w.find('.eb-tree-node').classes()).toContain('is-expanded')
    expect((w.vm as any).getCheckedKeys()).toContain(2)
  })
})

describe('EbCollapse & EbCollapseItem', () => {
  it('v-model 非手风琴多开、手风琴单开切换与 change 事件、aria-expanded 与 data-state', async () => {
    const w = mountC(EbCollapse, {
      props: { modelValue: [] },
      slots: {
        default: () => [
          h(EbCollapseItem, { name: 'a', title: '面板A' }, { default: () => '内容A' }),
          h(EbCollapseItem, { name: 'b', title: '面板B' }, { default: () => '内容B' }),
        ],
      },
    })
    const items = w.findAll('.eb-collapse-item')
    expect(items).toHaveLength(2)
    expect(items[0].attributes('data-state')).toBe('closed')
    const headerA = items[0].find('button.eb-collapse-item__header')
    expect(headerA.attributes('type')).toBe('button')
    expect(headerA.attributes('aria-expanded')).toBe('false')

    await headerA.trigger('click')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([['a']])
    expect(w.emitted('change')?.at(-1)).toEqual([['a']])
    await w.setProps({ modelValue: ['a'] })
    expect(items[0].attributes('data-state')).toBe('open')
    expect(headerA.attributes('aria-expanded')).toBe('true')
    expect(items[0].find('.eb-collapse-item__wrap').isVisible()).toBe(true)
    expect(items[0].find('.eb-collapse-item__wrap').attributes('aria-labelledby')).toBe(headerA.attributes('id'))

    await items[1].find('button').trigger('click')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([['a', 'b']])

    const acc = mountC(EbCollapse, {
      props: { modelValue: 'a', accordion: true },
      slots: {
        default: () => [
          h(EbCollapseItem, { name: 'a', title: 'A' }, { default: () => '1' }),
          h(EbCollapseItem, { name: 'b', title: 'B' }, { default: () => '2' }),
          h(EbCollapseItem, { name: 'c', title: 'C', disabled: true }, { default: () => '3' }),
        ],
      },
    })
    const accItems = acc.findAll('.eb-collapse-item')
    expect(accItems[0].attributes('data-state')).toBe('open')
    await accItems[1].find('button').trigger('click')
    expect(acc.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
    await acc.setProps({ modelValue: 'b' })
    expect(accItems[0].attributes('data-state')).toBe('closed')
    expect(accItems[1].attributes('data-state')).toBe('open')
    await accItems[2].find('button').trigger('click')
    expect(accItems[2].find('button').attributes('disabled')).toBeDefined()
    expect(acc.emitted('update:modelValue')).toHaveLength(1)
  })
})

describe('EbTransfer', () => {
  it('列表渲染、无嵌套 label、勾选移动触发 change 并同步两侧列表', async () => {
    const w = mountC(EbTransfer, {
      props: {
        data: [
          { key: '1', label: '选项一' },
          { key: '2', label: '禁用项', disabled: true },
          { key: '3', label: '选项三' },
        ],
        modelValue: [],
      },
    })
    expect(w.findAll('label label')).toHaveLength(0)
    expect(w.find('eb-checkbox').exists()).toBe(false)
    expect(w.find('.eb-checkbox').exists()).toBe(true)

    const leftPanel = w.findAll('.eb-transfer-panel')[0]
    expect(leftPanel.findAll('.eb-transfer-panel__item')).toHaveLength(3)
    const moveRight = w.find('button[aria-label="向右移动"]')
    expect(moveRight.attributes('disabled')).toBeDefined()

    // 点击第一行文字勾选，不触发二次切换
    await leftPanel.findAll('.eb-transfer-panel__item-label')[0].trigger('click')
    expect(w.emitted('left-check-change')?.at(-1)).toEqual([['1'], ['1']])
    expect(moveRight.attributes('disabled')).toBeUndefined()

    // 禁用行点击不勾选
    await leftPanel.findAll('.eb-transfer-panel__item-label')[1].trigger('click')
    expect(w.emitted('left-check-change')).toHaveLength(1)

    await moveRight.trigger('click')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([['1']])
    expect(w.emitted('change')?.at(-1)).toEqual([['1'], 'right', ['1']])

    await w.setProps({ modelValue: ['1'] })
    expect(w.findAll('.eb-transfer-panel')[0].findAll('.eb-transfer-panel__item')).toHaveLength(2)
    expect(w.findAll('.eb-transfer-panel')[1].findAll('.eb-transfer-panel__item')).toHaveLength(1)
  })

  it('全选后取消全选的 left-check-change 第二参包含被取消的 key；filterable 过滤外显 filtered 状态', async () => {
    const w = mountC(EbTransfer, {
      props: {
        data: [{ key: '1', label: '苹果' }, { key: '2', label: '香蕉' }],
        modelValue: [],
        filterable: true,
      },
    })
    const headerInput = w.find('.eb-transfer-panel__header input[type="checkbox"]')
    await headerInput.setValue(true)
    expect(w.emitted('left-check-change')?.at(-1)).toEqual([['1', '2'], ['1', '2']])
    await headerInput.setValue(false)
    expect(w.emitted('left-check-change')?.at(-1)).toEqual([[], ['1', '2']])

    const search = w.find('.eb-transfer-panel__filter input')
    await search.setValue('苹果')
    expect(w.attributes('data-state')).toBe('filtered')
    expect(w.findAll('.eb-transfer-panel')[0].findAll('.eb-transfer-panel__item')).toHaveLength(1)
  })
})

describe('EbUpload', () => {
  function selectFiles(w: VueWrapper<any>, files: File[]) {
    const input = w.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: files, configurable: true })
    return input.trigger('change')
  }

  it('手动模式渲染文件列表、多文件批量添加不丢文件（受控 fileList 未同步回写场景）与移除事件', async () => {
    const initial = [{ uid: 99, name: '已有.txt', status: 'success' }]
    const w = mountC(EbUpload, {
      props: { fileList: initial, multiple: true, autoUpload: false },
    })
    expect(w.findAll('.eb-upload-list__item')).toHaveLength(1)

    await selectFiles(w, [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')])
    const lastUpdate = w.emitted('update:fileList')?.at(-1)?.[0] as any[]
    expect(lastUpdate).toHaveLength(3)
    expect(lastUpdate.map((f) => f.name)).toEqual(['已有.txt', 'a.txt', 'b.txt'])
    expect(new Set(lastUpdate.map((f) => f.uid)).size).toBe(3)

    // 非受控下移除
    const local = mountC(EbUpload, { props: { autoUpload: false } })
    await selectFiles(local, [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')])
    expect(local.findAll('.eb-upload-list__item')).toHaveLength(2)
    await local.find('.eb-upload-list__item-close').trigger('click')
    expect(local.emitted('remove')).toHaveLength(1)
    expect(local.findAll('.eb-upload-list__item')).toHaveLength(1)
  })

  it('自定义 httpRequest 上传回调 progress/success，beforeUpload=false 撤回幽灵文件且不调用上传', async () => {
    const httpRequest = vi.fn(({ onProgress }: any) => {
      onProgress(50)
      return Promise.resolve({ ok: true })
    })
    const w = mountC(EbUpload, {
      props: { httpRequest, autoUpload: true },
    })
    await selectFiles(w, [new File(['hello'], 'hello.txt')])
    await flushAll()

    expect(httpRequest).toHaveBeenCalledTimes(1)
    expect(w.emitted('progress')?.[0]?.[0]).toBe(50)
    expect(w.emitted('success')).toHaveLength(1)
    expect(w.find('.eb-upload-list__item').attributes('data-state')).toBe('success')
    expect(w.text()).toContain('hello.txt')

    const httpReject = vi.fn()
    const rejected = mountC(EbUpload, {
      props: { httpRequest: httpReject, beforeUpload: () => false },
    })
    await selectFiles(rejected, [new File(['x'], 'x.txt')])
    await flushAll()
    expect(httpReject).not.toHaveBeenCalled()
    expect(rejected.findAll('.eb-upload-list__item')).toHaveLength(0)
  })

  it('limit 超限时触发 exceed 且不添加超限文件', async () => {
    const w = mountC(EbUpload, { props: { limit: 1, autoUpload: false } })
    await selectFiles(w, [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')])
    expect(w.emitted('exceed')).toHaveLength(1)
    expect(w.findAll('.eb-upload-list__item')).toHaveLength(0)
  })

  it('键盘触发仅调用一次 input.click，禁用态外显 disabled 且不可聚焦/触发', async () => {
    const w = mountC(EbUpload, { props: { autoUpload: false } })
    const inputEl = w.find('input[type="file"]').element as HTMLInputElement
    const clickSpy = vi.spyOn(inputEl, 'click')
    const trigger = w.find('.eb-upload__trigger')
    expect(trigger.attributes('role')).toBe('button')
    expect(trigger.attributes('tabindex')).toBe('0')

    await trigger.trigger('keydown', { key: 'Enter' })
    expect(clickSpy).toHaveBeenCalledTimes(1)
    await trigger.trigger('keydown', { key: ' ' })
    expect(clickSpy).toHaveBeenCalledTimes(2)
    await trigger.trigger('click')
    expect(clickSpy).toHaveBeenCalledTimes(3)

    const disabled = mountC(EbUpload, { props: { disabled: true } })
    expect(disabled.attributes('data-state')).toBe('disabled')
    expect(disabled.find('.eb-upload__trigger').attributes('tabindex')).toBe('-1')
    expect(disabled.find('input[type="file"]').attributes('disabled')).toBeDefined()
  })
})

describe('EbDataTable 与 EbTablePage', () => {
  it('EbDataTable 渲染 columns/data/自定义列插槽、selection/index 列、分页翻页与 tableAttrs.height 透传', async () => {
    const w = mountC(EbDataTable, {
      props: {
        title: '用户表',
        data: [{ id: 1, name: '张三', age: 20 }, { id: 2, name: '李四', age: 25 }],
        columns: [{ prop: 'name', label: '姓名' }, { prop: 'age', label: '年龄' }],
        selectable: true,
        showIndex: true,
        total: 50,
        page: 1,
        pageSize: 10,
        tableAttrs: { height: 240, border: true },
      },
      slots: {
        name: ({ row }: any) => h('strong', { class: 'name-custom' }, row.name),
      },
    })
    await flushAll()
    expect(w.text()).toContain('用户表')
    expect(w.findAll('.eb-table__header th')).toHaveLength(4)
    expect(w.findAll('.name-custom').map((n) => n.text())).toEqual(['张三', '李四'])
    expect(w.find('.eb-table').classes()).toContain('eb-table--border')
    expect(w.find('.eb-table').attributes('style')).toContain('height: 240px')

    await w.find('.eb-data-table__pagination .btn-next').trigger('click')
    expect(w.emitted('page-change')?.at(-1)).toEqual([{ page: 2, pageSize: 10 }])
    expect(w.emitted('update:page')?.at(-1)).toEqual([2])

    await w.findAll('.eb-table__body .eb-checkbox')[0].trigger('click')
    expect(w.emitted('selection-change')?.length).toBeGreaterThan(0)
  })

  it('EbDataTable loading 态与 formatter 生效', async () => {
    const w = mountC(EbDataTable, {
      props: {
        data: [{ v: 5 }],
        columns: [{ prop: 'v', label: '值', formatter: (row: any) => `值:${row.v}` }],
        loading: true,
      },
    })
    await flushAll()
    expect(w.attributes('data-state')).toBe('loading')
    expect(w.text()).toContain('值:5')
    expect(w.find('.eb-data-table__loading-mask').exists()).toBe(true)
  })

  it('EbTablePage 通过 useTable 代理 request 首查、搜索、远程排序与翻页，search 插槽拿到解包后的 loading', async () => {
    const calls: any[] = []
    const request = vi.fn(async (params: any) => {
      calls.push(params)
      return { list: [{ id: 1, name: `第${params.page}页-${params.keyword || '全部'}` }], total: 35 }
    })
    let slotLoadingType = ''
    const w = mountC(EbTablePage, {
      attachTo: document.body,
      props: {
        request,
        columns: [{ prop: 'name', label: '名称', sortable: true }],
        fields: [{ prop: 'keyword', label: '关键词' }],
        pageSizes: [10, 20],
        immediate: true,
        remoteSort: true,
      },
      slots: {
        // 不覆盖 fields 分支（fields 非空时优先 EbSearchFilter）；另挂载纯 search 插槽用例见下
      },
    })
    await flushAll()
    expect(request).toHaveBeenCalled()
    expect(calls[0]).toMatchObject({ page: 1, pageSize: 10 })
    expect(w.text()).toContain('第1页-全部')

    await w.vm.search({ keyword: '苹果' })
    await flushAll()
    expect(calls.at(-1)).toMatchObject({ keyword: '苹果', page: 1 })

    await w.find('.eb-table__sort-wrapper').trigger('click')
    await flushAll()
    expect(calls.at(-1)).toMatchObject({ sortProp: 'name', sortOrder: 'asc' })
    expect(w.emitted('sort-change')).toBeTruthy()

    await w.find('.eb-pagination .btn-next').trigger('click')
    await flushAll()
    expect(calls.at(-1)?.page).toBe(2)
    expect(w.emitted('page-change')?.at(-1)?.[0]).toMatchObject({ page: 2 })

    const customSearch = mountC(EbTablePage, {
      props: { request, columns: [{ prop: 'name', label: '名称' }], fields: [], immediate: false },
      slots: {
        search: (ctx: any) => {
          slotLoadingType = typeof ctx.loading
          return h('div', { class: 'custom-search' }, `loading:${String(ctx.loading)}`)
        },
      },
    })
    expect(slotLoadingType).toBe('boolean')
    expect(customSearch.find('.custom-search').text()).toBe('loading:false')
  })
})

describe('EbScrollbar 与 EbSplitter', () => {
  it('EbScrollbar 挂载类名、wrapClass/wrapStyle 生效，update 不误发 scroll 而原生滚动发出 scroll', async () => {
    const w = mountC(EbScrollbar, {
      props: { height: 120, maxHeight: 200, wrapClass: 'my-wrap', wrapStyle: 'overflow-x: hidden' },
      slots: { default: () => h('div', { style: 'height: 500px' }, '长内容') },
    })
    expect(w.classes()).toContain('eb-scrollbar')
    expect(w.attributes('data-state')).toBe('default')
    const wrap = w.find('.eb-scrollbar__wrap')
    expect(wrap.classes()).toContain('my-wrap')
    expect(wrap.attributes('tabindex')).toBe('0')
    expect(wrap.attributes('style')).toContain('height: 120px')
    expect(wrap.attributes('style')).toContain('max-height: 200px')
    expect(wrap.attributes('style')).toContain('overflow-x: hidden')

    await flushAll()
    w.vm.update()
    expect(w.emitted('scroll')).toBeUndefined()

    Object.defineProperty(wrap.element, 'scrollTop', { value: 40, configurable: true })
    Object.defineProperty(wrap.element, 'scrollHeight', { value: 500, configurable: true })
    Object.defineProperty(wrap.element, 'clientHeight', { value: 120, configurable: true })
    await wrap.trigger('scroll')
    expect(w.emitted('scroll')?.at(-1)).toEqual([{ scrollTop: 40, scrollLeft: 0 }])
    expect(w.vm.setScrollTop).toBeTypeOf('function')
  })

  it('EbSplitter 面板尺寸模型、键盘 separator 调整且受 min/max 双侧约束、折叠展开状态外显', async () => {
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 800 } })
    try {
      const w = mountC(EbSplitter, {
        props: { layout: 'horizontal' },
        slots: {
          default: () => [
            h(EbSplitterPanel, { defaultSize: '50%', min: 100, max: 600, collapsible: { start: true, end: true }, class: 'left-panel' }, { default: () => '左' }),
            h(EbSplitterPanel, { min: 300, class: 'right-panel' }, { default: () => '右' }),
          ],
        },
      })
      await flushAll()
      expect(w.classes()).toContain('eb-splitter')
      expect(w.findAll('.eb-splitter-panel')).toHaveLength(2)
      expect(w.find('.left-panel').exists()).toBe(true)

      const bar = w.find('.eb-splitter__bar[role="separator"]')
      expect(bar.attributes('tabindex')).toBe('0')
      expect(Number(bar.attributes('aria-valuenow'))).toBe(400)

      await bar.trigger('keydown', { key: 'ArrowRight' })
      expect(Number(bar.attributes('aria-valuenow'))).toBe(408)
      expect(w.emitted('resize')?.length).toBeGreaterThan(0)

      // Home/End 到 min/max，且受后一面板 min=300 约束：A max 600 时 B 只剩 200 < 300，应被夹到 500/300
      await bar.trigger('keydown', { key: 'End' })
      expect(Number(bar.attributes('aria-valuenow'))).toBe(500)

      const collapseBtn = w.find('button[aria-label="向后折叠"]')
      await collapseBtn.trigger('click')
      expect(w.find('.left-panel').attributes('data-state')).toBe('collapsed')
      expect(w.find('.left-panel .eb-splitter-panel__content').attributes('aria-hidden')).toBe('true')
      expect(w.attributes('data-state')).toBe('collapsed')

      await w.find('button[aria-label="展开面板"]').trigger('click')
      expect(w.find('.left-panel').attributes('data-state')).toBe('default')
    } finally {
      if (desc) Object.defineProperty(HTMLElement.prototype, 'clientWidth', desc)
    }
  })
})
