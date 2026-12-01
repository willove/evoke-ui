import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref, nextTick } from 'vue'
import EbTabs from '../src/components/tabs/index.vue'
import EbTabPane from '../src/components/tabs/pane.vue'
import EbSelect from '../src/components/select/index.vue'
import EbOption from '../src/components/select/option.vue'
import EbDropdown from '../src/components/dropdown/index.vue'
import EbDropdownMenu from '../src/components/dropdown/menu.vue'
import EbDropdownItem from '../src/components/dropdown/item.vue'
import EbTable from '../src/components/table/index.vue'
import EbTableColumn from '../src/components/table/column.vue'
import EbPagination from '../src/components/pagination/index.vue'
import EbDialog from '../src/components/dialog/index.vue'
import EbTooltip from '../src/components/tooltip/index.vue'
import EbPopover from '../src/components/popover/index.vue'
import EbPopconfirm from '../src/components/popconfirm/index.vue'
import EbColorPicker from '../src/components/color-picker/index.vue'
import { useFocusTrap } from '../src/composables/useFocusTrap'

const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms))

// ─── EbTabs 键盘导航 ───

const TabsHarness = defineComponent({
  setup() {
    return () =>
      h(EbTabs, { modelValue: 'a' }, () => [
        h(EbTabPane, { label: 'A', name: 'a' }),
        h(EbTabPane, { label: 'B', name: 'b', disabled: true }),
        h(EbTabPane, { label: 'C', name: 'c' }),
      ])
  },
})

const pressKey = (el, key) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))

describe('EbTabs 键盘导航（回归：此前仅 Enter 可用）', () => {
  it('ArrowRight 激活下一可用页签并移动焦点（跳过禁用项）', async () => {
    const wrapper = mount(TabsHarness, { attachTo: document.body })
    await nextTick() // 页签头由 pane 注册后重渲染
    const items = () => document.querySelectorAll('.eb-tabs__item')
    items()[0].focus()
    pressKey(items()[0], 'ArrowRight')
    await nextTick()
    // b 被禁用 → 直接落到 c
    expect(document.activeElement).toBe(items()[2])
    expect(items()[2].classList.contains('is-active')).toBe(true)
    expect(wrapper.findComponent(EbTabs).emitted('update:modelValue')[0]).toEqual(['c'])
    wrapper.unmount()
  })

  it('ArrowLeft 反向 + 循环回绕', async () => {
    const wrapper = mount(TabsHarness, { attachTo: document.body })
    await nextTick()
    const items = () => document.querySelectorAll('.eb-tabs__item')
    // 从 a 向左 → 回绕到末尾可用项 c
    items()[0].focus()
    pressKey(items()[0], 'ArrowLeft')
    await nextTick()
    expect(items()[2].classList.contains('is-active')).toBe(true)
    // 再向左 → 跳过禁用的 b 回到 a
    pressKey(items()[0], 'ArrowLeft')
    await nextTick()
    expect(items()[0].classList.contains('is-active')).toBe(true)
    wrapper.unmount()
  })

  it('Home/End 跳首末可用页签', async () => {
    const wrapper = mount(TabsHarness, { attachTo: document.body })
    await nextTick()
    const items = () => document.querySelectorAll('.eb-tabs__item')
    items()[0].focus()
    pressKey(items()[0], 'End')
    await nextTick()
    expect(items()[2].classList.contains('is-active')).toBe(true)
    pressKey(items()[2], 'Home')
    await nextTick()
    expect(items()[0].classList.contains('is-active')).toBe(true)
    wrapper.unmount()
  })
})

// ─── EbSelect combobox / listbox 语义 ───

// selectedValues 从 modelValue 派生，选中断言须走真实 v-model
const SelectHarness = defineComponent({
  setup() {
    const val = ref('')
    return () =>
      h(EbSelect, {
        modelValue: val.value,
        'onUpdate:modelValue': (v) => (val.value = v),
      }, () => [
        h(EbOption, { value: 'a', label: '选项A' }),
        h(EbOption, { value: 'b', label: '选项B' }),
      ])
  },
})

describe('EbSelect combobox 语义', () => {
  it('触发器 combobox + aria-expanded/haspopup，展开同步', async () => {
    const wrapper = mount(EbSelect, {
      slots: {
        default: () => [
          h(EbOption, { value: 'a', label: '选项A' }),
          h(EbOption, { value: 'b', label: '选项B' }),
        ],
      },
      attachTo: document.body,
    })
    const box = wrapper.find('.eb-select__wrapper')
    expect(box.attributes('role')).toBe('combobox')
    expect(box.attributes('aria-haspopup')).toBe('listbox')
    expect(box.attributes('aria-expanded')).toBe('false')
    await box.trigger('click')
    await wait()
    expect(wrapper.find('.eb-select__wrapper').attributes('aria-expanded')).toBe('true')
    wrapper.unmount()
  })

  it('activedescendant：键盘高亮项 id 同步 + aria-controls + 打开焦点保持', async () => {
    const wrapper = mount(SelectHarness, { attachTo: document.body })
    const box = () => wrapper.find('.eb-select__wrapper')
    expect(box().attributes('tabindex')).toBe('0')
    await box().trigger('click')
    await wait()
    // 非过滤模式焦点保持在 combobox 触发器上
    expect(document.activeElement).toBe(box().element)
    // aria-controls 指向 listbox
    const list = document.querySelector('.eb-select-dropdown__list')
    expect(list.id).toBeTruthy()
    expect(box().attributes('aria-controls')).toBe(list.id)
    // 方向键走 document 全局监听，is-hovering 项 id 同步到 aria-activedescendant
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
    await nextTick()
    const first = list.querySelectorAll('.eb-select-dropdown__item')[0]
    expect(first.classList.contains('is-hovering')).toBe(true)
    expect(box().attributes('aria-activedescendant')).toBe(first.id)
    wrapper.unmount()
  })

  it('打开时定位已选项：activedescendant 直接指向已选 option', async () => {
    const wrapper = mount(SelectHarness, { attachTo: document.body })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await wait()
    document.querySelectorAll('.eb-select-dropdown__item')[1].click()
    await wait()
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await wait()
    const second = document.querySelectorAll('.eb-select-dropdown__item')[1]
    expect(second.classList.contains('is-hovering')).toBe(true)
    expect(wrapper.find('.eb-select__wrapper').attributes('aria-activedescendant')).toBe(second.id)
    wrapper.unmount()
  })

  it('选项列表 listbox + 选项 option/aria-selected', async () => {
    const wrapper = mount(SelectHarness, { attachTo: document.body })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await wait()
    const list = document.querySelector('.eb-select-dropdown__list')
    expect(list.getAttribute('role')).toBe('listbox')
    const items = list.querySelectorAll('.eb-select-dropdown__item')
    expect(items[0].getAttribute('role')).toBe('option')
    expect(items[0].getAttribute('aria-selected')).toBe('false')
    items[1].click()
    await wait()
    // 关闭后选项常驻 DOM（回显 label 用），aria-selected 同步已选值
    expect(document.querySelectorAll('.eb-select-dropdown__item')[1].getAttribute('aria-selected')).toBe('true')
    wrapper.unmount()
  })
})

// ─── EbDropdown 触发器 aria ───

describe('EbDropdown 触发器 aria', () => {
  it('fallback 触发器 aria-haspopup=menu，aria-expanded 跟随展开', async () => {
    const wrapper = mount(EbDropdown, {
      props: { trigger: 'click' },
      slots: {
        dropdown: () => h(EbDropdownMenu, () => [h(EbDropdownItem, { command: 'a', label: '操作A' })]),
      },
      attachTo: document.body,
    })
    const trigger = wrapper.find('.eb-dropdown__trigger-inner')
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    await wait()
    expect(wrapper.find('.eb-dropdown__trigger-inner').attributes('aria-expanded')).toBe('true')
    wrapper.unmount()
  })
})

// ─── useFocusTrap（dialog/drawer/msgbox/action-sheet 的圈闭核心） ───

const FocusHost = defineComponent({
  emits: ['esc'],
  setup(_, { expose, emit }) {
    const box = ref(null)
    const trap = useFocusTrap(box, { onEscape: () => emit('esc') })
    expose({ box, trap })
    return () =>
      h('div', { ref: box, tabindex: '-1', class: 'trap-box' }, [
        h('button', { class: 'b1', type: 'button' }, '一'),
        h('button', { class: 'b2', type: 'button' }, '二'),
      ])
  },
})

// jsdom 无布局、offsetParent 恒 null，焦点圈闭按可见过滤会拿空列表——桩化可见性
const stubVisible = (wrapper) => {
  for (const b of wrapper.findAll('button')) {
    Object.defineProperty(b.element, 'offsetParent', { get: () => document.body, configurable: true })
  }
}

const raf = () => new Promise((r) => requestAnimationFrame(() => r()))
const tab = (shift = false) =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: shift }))

describe('useFocusTrap', () => {
  it('activate 后初始焦点落到首个可聚焦元素', async () => {
    const wrapper = mount(FocusHost, { attachTo: document.body })
    stubVisible(wrapper)
    wrapper.vm.trap.activate()
    await raf()
    expect(document.activeElement.classList.contains('b1')).toBe(true)
    wrapper.vm.trap.deactivate()
    wrapper.unmount()
  })

  it('Tab 在容器内循环圈禁（末尾回首个）', async () => {
    const wrapper = mount(FocusHost, { attachTo: document.body })
    stubVisible(wrapper)
    wrapper.vm.trap.activate()
    await raf()
    wrapper.find('.b2').element.focus()
    tab()
    expect(document.activeElement.classList.contains('b1')).toBe(true)
    wrapper.vm.trap.deactivate()
    wrapper.unmount()
  })

  it('Shift+Tab 从首元素回绕到末元素', async () => {
    const wrapper = mount(FocusHost, { attachTo: document.body })
    stubVisible(wrapper)
    wrapper.vm.trap.activate()
    await raf()
    wrapper.find('.b1').element.focus()
    tab(true)
    expect(document.activeElement.classList.contains('b2')).toBe(true)
    wrapper.vm.trap.deactivate()
    wrapper.unmount()
  })

  it('焦点在容器外时 Tab 拉回圈禁首元素', async () => {
    const wrapper = mount(FocusHost, { attachTo: document.body })
    stubVisible(wrapper)
    wrapper.vm.trap.activate()
    await raf()
    document.body.focus()
    tab()
    expect(document.activeElement.classList.contains('b1')).toBe(true)
    wrapper.vm.trap.deactivate()
    wrapper.unmount()
  })

  it('deactivate 归还焦点到激活前元素', async () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.focus()
    const wrapper = mount(FocusHost, { attachTo: document.body })
    stubVisible(wrapper)
    wrapper.vm.trap.activate()
    await raf()
    expect(document.activeElement).not.toBe(outside)
    wrapper.vm.trap.deactivate()
    expect(document.activeElement).toBe(outside)
    outside.remove()
    wrapper.unmount()
  })

  it('Esc 触发 onEscape 回调（escapeDeactivates 默认 true）', async () => {
    const wrapper = mount(FocusHost, { attachTo: document.body })
    stubVisible(wrapper)
    wrapper.vm.trap.activate()
    await raf()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('esc')).toHaveLength(1)
    wrapper.vm.trap.deactivate()
    wrapper.unmount()
  })
})

// ─── EbTable 行级键盘导航 ───

const tableRows = [
  { id: 1, name: '苹果' },
  { id: 2, name: '香蕉' },
  { id: 3, name: '橙子' },
]

const mountKeyboardTable = () =>
  mount(EbTable, {
    props: { data: tableRows },
    slots: {
      default: () => h('div', [h(EbTableColumn, { prop: 'name', label: '名称' })]),
    },
    attachTo: document.body,
  })

describe('EbTable 行级键盘导航', () => {
  const flush = () => new Promise((r) => setTimeout(r, 10))
  const dataRows = (w) => w.findAll('tbody tr[data-row-index]')

  it('roving tabindex：首行 0 其余 -1，focusin 同步焦点位', async () => {
    const wrapper = mountKeyboardTable()
    await flush()
    const rows = dataRows(wrapper)
    expect(rows.length).toBe(3)
    expect(rows[0].attributes('tabindex')).toBe('0')
    expect(rows[1].attributes('tabindex')).toBe('-1')
    rows[2].element.focus()
    await nextTick()
    expect(rows[0].attributes('tabindex')).toBe('-1')
    expect(rows[2].attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })

  it('ArrowDown/ArrowUp 移动行焦点', async () => {
    const wrapper = mountKeyboardTable()
    await flush()
    const rows = dataRows(wrapper)
    rows[0].element.focus()
    rows[0].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(document.activeElement).toBe(rows[1].element)
    rows[1].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    await nextTick()
    expect(document.activeElement).toBe(rows[0].element)
    wrapper.unmount()
  })

  it('Home/End 跳首末行', async () => {
    const wrapper = mountKeyboardTable()
    await flush()
    const rows = dataRows(wrapper)
    rows[0].element.focus()
    rows[0].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    await nextTick()
    expect(document.activeElement).toBe(rows[2].element)
    rows[2].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    await nextTick()
    expect(document.activeElement).toBe(rows[0].element)
    wrapper.unmount()
  })

  it('Enter/Space 等价点击：emit row-click 同载荷', async () => {
    const wrapper = mountKeyboardTable()
    await flush()
    const rows = dataRows(wrapper)
    rows[1].element.focus()
    rows[1].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    rows[1].element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
    await nextTick()
    const emitted = wrapper.findComponent(EbTable).emitted('row-click')
    expect(emitted.length).toBe(2)
    expect(emitted[0][0]).toEqual(tableRows[1])
    expect(emitted[0][1]).toBe(1)
    wrapper.unmount()
  })

  it('数据缩减后焦点位回钳到首行', async () => {
    const wrapper = mountKeyboardTable()
    await flush()
    dataRows(wrapper)[2].element.focus()
    await nextTick()
    await wrapper.setProps({ data: tableRows.slice(0, 1) })
    await flush()
    const rows = dataRows(wrapper)
    expect(rows.length).toBe(1)
    expect(rows[0].attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })
})

// ─── A11y 硬缺陷批（2026-12-01） ───

const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms))

describe('Pagination 语义', () => {
  it('根节点使用合法的 navigation role，而不是不存在的 pagination role', () => {
    const wrapper = mount(EbPagination, { props: { total: 100 } })
    expect(wrapper.attributes('role')).toBe('navigation')
    expect(wrapper.attributes('aria-label')).toBeTruthy()
    wrapper.unmount()
  })
})

describe('Table 表头语义与键盘可达', () => {
  const mountSortable = () =>
    mount(EbTable, {
      props: { data: tableRows },
      slots: {
        default: () =>
          h('div', [
            h(EbTableColumn, {
              prop: 'name',
              label: '名称',
              sortable: true,
              filters: [{ text: '苹果', value: '苹果' }],
            }),
          ]),
      },
      attachTo: document.body,
    })

  it('th 有 scope=col 与 aria-sort，排序/筛选是原生按钮', async () => {
    const wrapper = mountSortable()
    await settle()
    const th = wrapper.find('thead th')
    expect(th.attributes('scope')).toBe('col')
    expect(th.attributes('aria-sort')).toBe('none')

    const sortBtn = th.find('.eb-table__sort-wrapper')
    const filterBtn = th.find('.eb-table__column-filter-trigger')
    expect(sortBtn.element.tagName).toBe('BUTTON')
    expect(sortBtn.attributes('type')).toBe('button')
    expect(filterBtn.element.tagName).toBe('BUTTON')
    expect(filterBtn.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('点击排序后 aria-sort 跟随状态；筛选按钮 aria-expanded 跟随展开', async () => {
    const wrapper = mountSortable()
    await settle()
    const th = wrapper.find('thead th')
    await th.find('.eb-table__sort-wrapper').trigger('click')
    await nextTick()
    expect(th.attributes('aria-sort')).toBe('ascending')

    const filterBtn = th.find('.eb-table__column-filter-trigger')
    await filterBtn.trigger('click')
    await settle()
    expect(filterBtn.attributes('aria-expanded')).toBe('true')
    wrapper.unmount()
  })
})

describe('Dialog / Tooltip / Popover / Popconfirm 语义', () => {
  it('Dialog：aria-labelledby 指向 header，关闭按钮文案本地化', async () => {
    const wrapper = mount(EbDialog, {
      props: { modelValue: true, title: '标题' },
      slots: { default: () => h('p', '内容') },
      attachTo: document.body,
    })
    await settle()
    const dialog = document.querySelector('.eb-dialog')
    const id = dialog.getAttribute('aria-labelledby')
    expect(id).toBeTruthy()
    expect(document.getElementById(id)).toBe(dialog.querySelector('.eb-dialog__header'))
    expect(dialog.querySelector('.eb-dialog__headerbtn').getAttribute('aria-label')).toBe('关闭')
    wrapper.unmount()
  })

  it('Tooltip：浮层 role=tooltip，触发器 aria-describedby 指向浮层 id', async () => {
    const wrapper = mount(EbTooltip, {
      props: { content: '提示', showAfter: 0, hideAfter: 0 },
      slots: { default: () => h('button', 'hover') },
      attachTo: document.body,
    })
    const trigger = wrapper.find('.eb-popper-trigger')
    await trigger.trigger('mouseenter')
    await settle()
    const popper = document.querySelector('.eb-popper')
    expect(popper.getAttribute('role')).toBe('tooltip')
    const id = popper.getAttribute('id')
    expect(id).toBeTruthy()
    expect(wrapper.find('.eb-popper-trigger button').attributes('aria-describedby')).toBe(id)
    wrapper.unmount()
  })

  it('Popover：内容 role=dialog + 标题关联，触发器 haspopup/expanded', async () => {
    const wrapper = mount(EbPopover, {
      props: { title: '说明', trigger: 'click' },
      slots: { default: () => h('button', 'open'), content: () => h('p', '内容') },
      attachTo: document.body,
    })
    const trigger = wrapper.find('.eb-popper-trigger')
    await trigger.trigger('click')
    await settle()
    const body = document.querySelector('.eb-popover__body')
    expect(body.getAttribute('role')).toBe('dialog')
    expect(document.getElementById(body.getAttribute('aria-labelledby'))).toBeTruthy()
    const innerTrigger = wrapper.find('.eb-popper-trigger button')
    expect(innerTrigger.attributes('aria-haspopup')).toBe('dialog')
    expect(innerTrigger.attributes('aria-expanded')).toBe('true')
    wrapper.unmount()
  })

  it('Popconfirm：role=alertdialog 且以标题命名', async () => {
    const wrapper = mount(EbPopconfirm, {
      props: { title: '确认删除' },
      slots: { default: () => h('button', '删除') },
      attachTo: document.body,
    })
    await wrapper.find('.eb-popper-trigger').trigger('click')
    await settle()
    const popper = document.querySelector('.eb-popconfirm')
    expect(popper.getAttribute('role')).toBe('alertdialog')
    expect(popper.getAttribute('aria-label')).toBe('确认删除')
    wrapper.unmount()
  })
})

describe('ColorPicker 面板语义与焦点', () => {
  it('触发器 expanded 跟随面板；面板 role=dialog，Esc 关闭并归还焦点', async () => {
    const wrapper = mount(EbColorPicker, {
      props: { modelValue: '#ff0000' },
      attachTo: document.body,
    })
    const trigger = wrapper.find('.eb-color-picker__trigger')
    await trigger.trigger('click')
    await settle()
    const panel = document.querySelector('.eb-color-picker__panel')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(panel.getAttribute('aria-label')).toBe('颜色选择器')
    expect(document.activeElement).toBe(panel)
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await settle(80)
    expect(document.querySelector('.eb-color-picker__panel')).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
    wrapper.unmount()
  })
})
