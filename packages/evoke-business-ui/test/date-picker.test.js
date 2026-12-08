import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import EbDatePicker from '../src/components/date-picker/index.vue'
import { dayjs } from '../src/components/date-picker/utils'
import { setPlatform } from '../src/composables/usePlatform'

const Harness = defineComponent({
  name: 'DatePickerHarness',
  components: { EbDatePicker },
  inheritAttrs: false,
  props: { modelValue: { type: null, default: null } },
  setup(props, { attrs }) {
    const value = ref(props.modelValue)
    return () => h(EbDatePicker, {
      ...attrs,
      modelValue: value.value,
      'onUpdate:modelValue': (v) => {
        value.value = v
      },
    })
  },
})

const mountedWrappers = []

function mountPicker(props = {}) {
  const wrapper = mount(Harness, { props, attachTo: document.body })
  mountedWrappers.push(wrapper)
  return { wrapper, picker: () => wrapper.findComponent(EbDatePicker) }
}

function flush(ms = 30) {
  return new Promise((r) => setTimeout(r, ms))
}

async function openPanel(wrapper) {
  await wrapper.find('.eb-input__wrapper').trigger('click')
  await flush()
}

/** 当前月内某天的单元格（跨两个面板时取左表） */
function dayCell(dayNum, tableIndex = 0) {
  const tables = document.querySelectorAll('.eb-date-table')
  const tds = [...tables[tableIndex].querySelectorAll('td')]
  return tds.find((td) =>
    td.textContent.trim() === String(dayNum)
    && !td.classList.contains('prev-month')
    && !td.classList.contains('next-month')
  )
}

function monthCell(monthIdx) {
  const tds = [...document.querySelectorAll('.eb-month-table td')]
  return tds[monthIdx]
}

function yearCellInDecade(year) {
  const tds = [...document.querySelectorAll('.eb-year-table td')]
  return tds.find((td) => td.textContent.trim() === String(year))
}

afterEach(() => {
  while (mountedWrappers.length) {
    mountedWrappers.pop().unmount()
  }
  document.body.innerHTML = ''
})

describe('EbDatePicker 渲染契约', () => {
  it('单值编辑器与 eb-input 同构 DOM', () => {
    const { wrapper } = mountPicker()
    expect(wrapper.classes()).toContain('eb-date-editor')
    expect(wrapper.find('.eb-input__wrapper').exists()).toBe(true)
    expect(wrapper.find('.eb-input__inner').exists()).toBe(true)
    expect(wrapper.find('.eb-input__prefix').exists()).toBe(true)
    expect(wrapper.find('.eb-input__inner').attributes('placeholder')).toBe('选择日期')
  })

  it('区间编辑器：双输入 + 分隔符 + 独立 placeholder', () => {
    const { wrapper } = mountPicker({ type: 'daterange' })
    const inputs = wrapper.findAll('.eb-range-input')
    expect(inputs.length).toBe(2)
    expect(wrapper.find('.eb-range-separator').text()).toBe('-')
    expect(inputs[0].attributes('placeholder')).toBe('开始日期')
    expect(inputs[1].attributes('placeholder')).toBe('结束日期')
    expect(wrapper.classes()).toContain('eb-date-editor--daterange')
  })

  it('datetime placeholder 组合', () => {
    const { wrapper } = mountPicker({ type: 'datetime' })
    expect(wrapper.find('.eb-input__inner').attributes('placeholder')).toContain('选择日期')
  })
})

describe('EbDatePicker 面板与选择（date）', () => {
  it('打开面板：eb-picker__popper + eb-date-picker + 6×7 网格', async () => {
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
    expect(document.querySelector('.eb-picker-panel.eb-date-picker')).toBeTruthy()
    expect(document.querySelectorAll('.eb-date-table td').length).toBe(42)
    expect(document.querySelectorAll('.eb-date-table th').length).toBe(7)
  })

  it('点击日期：update/change 传 Date（当天零点）并关闭', async () => {
    const { wrapper, picker } = mountPicker()
    await openPanel(wrapper)
    const today = dayjs()
    dayCell(today.date()).click()
    await flush()
    const emitted = picker().emitted('update:modelValue')[0][0]
    expect(emitted instanceof Date).toBe(true)
    expect(dayjs(emitted).format('YYYY-MM-DD')).toBe(today.format('YYYY-MM-DD'))
    expect(picker().emitted('change')).toBeTruthy()
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('value-format 输出字符串', async () => {
    const { wrapper, picker } = mountPicker({ valueFormat: 'YYYY-MM-DD' })
    await openPanel(wrapper)
    const today = dayjs()
    dayCell(today.date()).click()
    await flush()
    expect(picker().emitted('update:modelValue')[0][0]).toBe(today.format('YYYY-MM-DD'))
  })

  it('初始 Date 值回显 + 表格 current 高亮', async () => {
    const d = dayjs().subtract(1, 'month').date(15).toDate()
    const { wrapper } = mountPicker({ modelValue: d })
    expect(wrapper.find('.eb-input__inner').element.value).toBe(
      dayjs(d).format('YYYY-MM-DD')
    )
    await openPanel(wrapper)
    const current = document.querySelector('.eb-date-table td.current')
    expect(current?.textContent.trim()).toBe('15')
  })

  it('手动输入合法日期解析，非法回滚', async () => {
    const { wrapper, picker } = mountPicker()
    const input = wrapper.find('.eb-input__inner')
    // setValue 自带 input+change 触发
    await input.setValue('2026-01-15')
    await flush()
    expect(dayjs(picker().emitted('update:modelValue')[0][0]).format('YYYY-MM-DD')).toBe('2026-01-15')
    // 非法输入 → 回滚且不提交
    await input.setValue('not-a-date')
    await flush()
    const emits = picker().emitted('update:modelValue')
    expect(emits.length).toBe(1)
    expect(input.element.value).toBe('2026-01-15')
  })

  it('disabled-date 禁用不可选', async () => {
    const { wrapper, picker } = mountPicker({
      disabledDate: (d) => dayjs(d).date() > 20,
    })
    await openPanel(wrapper)
    const today = dayjs()
    if (today.date() > 20) {
      // 当天被禁用 → 点击无效
      dayCell(today.date()).click()
      await flush()
      expect(picker().emitted('update:modelValue')).toBeUndefined()
      expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
    } else {
      dayCell(25).click()
      await flush()
      expect(picker().emitted('update:modelValue')).toBeUndefined()
    }
  })

  it('shortcuts 快捷选项应用并关闭', async () => {
    const yesterday = dayjs().subtract(1, 'day').toDate()
    const { wrapper, picker } = mountPicker({
      shortcuts: [{ text: '昨天', value: yesterday }],
    })
    await openPanel(wrapper)
    expect(document.querySelector('.eb-picker-panel__sidebar')).toBeTruthy()
    document.querySelector('.eb-picker-panel__shortcut').click()
    await flush()
    const emitted = picker().emitted('update:modelValue')[0][0]
    expect(dayjs(emitted).format('YYYY-MM-DD')).toBe(dayjs(yesterday).format('YYYY-MM-DD'))
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('clearable 清空', async () => {
    const { wrapper, picker } = mountPicker({ modelValue: new Date() })
    await wrapper.find('.eb-range__close-icon').trigger('click')
    await flush()
    expect(picker().emitted('update:modelValue')[0][0]).toBeNull()
    expect(picker().emitted('clear')).toBeTruthy()
  })

  it('视图切换：月份视图选月回到日期视图', async () => {
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    // 月份标签（第二个）→ 月份视图
    document.querySelectorAll('.eb-date-picker__header-label')[1].click()
    await flush()
    expect(document.querySelectorAll('.eb-month-table td').length).toBe(12)
    monthCell(0).click() // 1 月
    await flush()
    expect(document.querySelector('.eb-date-table')).toBeTruthy()
    const label = document.querySelector('.eb-date-picker__header-label').textContent
    expect(label).toContain('2026')
  })

  it('年份视图：十年网格 + 点击年份进入月份视图', async () => {
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    const labels = document.querySelectorAll('.eb-date-picker__header-label')
    labels[0].click() // 年份标签 → 年视图
    await flush()
    const tds = document.querySelectorAll('.eb-year-table td')
    expect(tds.length).toBe(12)
    expect(document.querySelector('.eb-year-table td.prev-decade')).toBeTruthy()
    expect(document.querySelector('.eb-year-table td.next-decade')).toBeTruthy()
    yearCellInDecade(2026).click()
    await flush()
    expect(document.querySelector('.eb-month-table')).toBeTruthy()
  })
})

describe('EbDatePicker month/year 类型', () => {
  it('month：直接月份网格，点选输出月初', async () => {
    const { wrapper, picker } = mountPicker({ type: 'month' })
    await openPanel(wrapper)
    expect(document.querySelector('.eb-month-table')).toBeTruthy()
    monthCell(2).click() // 3 月
    await flush()
    const emitted = picker().emitted('update:modelValue')[0][0]
    expect(dayjs(emitted).format('YYYY-MM')).toBe(`${dayjs().year()}-03`)
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('year：十年网格，点选输出年初', async () => {
    const { wrapper, picker } = mountPicker({ type: 'year' })
    await openPanel(wrapper)
    expect(document.querySelector('.eb-year-table')).toBeTruthy()
    yearCellInDecade(2025).click()
    await flush()
    expect(dayjs(picker().emitted('update:modelValue')[0][0]).format('YYYY')).toBe('2025')
  })
})

describe('EbDatePicker quarter 类型', () => {
  it('quarter：Q1-Q4 网格，点选输出季度首日', async () => {
    const { wrapper, picker } = mountPicker({ type: 'quarter', modelValue: '2026-02-10' })
    await openPanel(wrapper)
    const table = document.querySelector('.eb-quarter-table')
    expect(table).toBeTruthy()
    const cells = table.querySelectorAll('td')
    expect(cells.length).toBe(4)
    cells[1].click() // Q2
    await flush()
    const emitted = dayjs(picker().emitted('update:modelValue')[0][0])
    expect(emitted.format('YYYY-MM-DD')).toBe('2026-04-01')
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('quarter：输入框展示 YYYY-Qn', async () => {
    const { wrapper } = mountPicker({ type: 'quarter', modelValue: '2026-04-01' })
    await flush()
    expect(wrapper.find('input').element.value).toBe('2026-Q2')
  })

  it('quarter：季度末被 disabled-date 命中时整格禁用', async () => {
    const { wrapper } = mountPicker({
      type: 'quarter',
      modelValue: '2026-02-10',
      disabledDate: (date) => dayjs(date).format('YYYY-MM-DD') === '2026-06-30',
    })
    await openPanel(wrapper)
    const cells = document.querySelectorAll('.eb-quarter-table td')
    expect(cells[1].classList.contains('disabled')).toBe(true)
    expect(cells[0].classList.contains('disabled')).toBe(false)
  })
})

describe('EbDatePicker dates（多日期）', () => {
  const datesOf = (picker) =>
    (picker().emitted('update:modelValue').at(-1)?.[0] ?? []).map((d) => dayjs(d).format('YYYY-MM-DD'))

  it('数组值按 format 逗号拼接展示', async () => {
    const { wrapper } = mountPicker({ type: 'dates', modelValue: ['2026-03-02', '2026-03-05'] })
    await flush()
    expect(wrapper.find('input').element.value).toBe('2026-03-02, 2026-03-05')
  })

  it('点选累积、再点取消，面板保持打开', async () => {
    const { wrapper, picker } = mountPicker({ type: 'dates', modelValue: [] })
    await openPanel(wrapper)
    dayCell(10).click()
    await flush()
    expect(datesOf(picker)[0].slice(-2)).toBe('10')
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()

    dayCell(12).click()
    await flush()
    expect(datesOf(picker).map((d) => d.slice(-2))).toEqual(['10', '12'])

    dayCell(10).click()
    await flush()
    expect(datesOf(picker).map((d) => d.slice(-2))).toEqual(['12'])
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
  })

  it('选中项在网格内高亮 current', async () => {
    const { wrapper } = mountPicker({ type: 'dates', modelValue: [dayjs().date(8).toDate()] })
    await openPanel(wrapper)
    const cell = dayCell(8)
    expect(cell.classList.contains('current')).toBe(true)
    expect(cell.getAttribute('aria-selected')).toBe('true')
  })

  it('清空输出空数组', async () => {
    const { wrapper, picker } = mountPicker({ type: 'dates', modelValue: ['2026-03-02'] })
    await flush()
    await wrapper.find('.eb-input__suffix .eb-input__icon').trigger('click')
    await flush()
    expect(picker().emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  it('手输中英文逗号分隔均解析，非法输入回滚', async () => {
    const { wrapper, picker } = mountPicker({ type: 'dates', modelValue: [] })
    const input = wrapper.find('input')
    input.element.value = '2026-03-01，2026-03-03'
    await input.trigger('change')
    await flush()
    expect(datesOf(picker)).toEqual(['2026-03-01', '2026-03-03'])

    input.element.value = '2026-03-01, 乱写'
    await input.trigger('change')
    await flush()
    expect(input.element.value).toBe('2026-03-01, 2026-03-03')
  })
})

describe('EbDatePicker week 类型', () => {
  it('展示 YYYY 第 N 周，表头以周一为首列', async () => {
    const { wrapper } = mountPicker({ type: 'week', modelValue: '2026-12-02' })
    await flush()
    expect(wrapper.find('input').element.value).toBe('2026 第 49 周')

    await openPanel(wrapper)
    const headers = [...document.querySelectorAll('.eb-date-table th')].map((th) => th.textContent.trim())
    expect(headers[0]).toBe('一')
    expect(headers[6]).toBe('日')
  })

  it('点选周内任一天，输出该周周一', async () => {
    const { wrapper, picker } = mountPicker({ type: 'week', modelValue: '2026-12-02' })
    await openPanel(wrapper)
    dayCell(9).click()
    await flush()
    expect(dayjs(picker().emitted('update:modelValue')[0][0]).format('YYYY-MM-DD')).toBe('2026-12-07')
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('整周高亮：周首 start-date、中间 in-range、周末 end-date', async () => {
    const { wrapper } = mountPicker({ type: 'week', modelValue: '2026-12-09' })
    await openPanel(wrapper)
    const row = [...document.querySelectorAll('.eb-date-table tr')].find((tr) =>
      [...tr.querySelectorAll('td')].some((td) => td.textContent.trim() === '9')
    )
    const tds = [...row.querySelectorAll('td')]
    expect(tds[0].classList.contains('start-date')).toBe(true)
    expect(tds[1].classList.contains('in-range')).toBe(true)
    expect(tds[6].classList.contains('end-date')).toBe(true)
    expect(tds.every((td) => td.getAttribute('aria-selected') === 'true')).toBe(true)
  })

  it('手输 YYYY-MM-DD 归一到周一', async () => {
    const { wrapper, picker } = mountPicker({ type: 'week', modelValue: '' })
    const input = wrapper.find('input')
    input.element.value = '2026-12-10'
    await input.trigger('change')
    await flush()
    expect(dayjs(picker().emitted('update:modelValue').at(-1)[0]).format('YYYY-MM-DD')).toBe('2026-12-07')
  })
})

describe('EbDatePicker datetime（单值）', () => {
  it('选日期不关闭，confirm 关闭', async () => {
    const { wrapper, picker } = mountPicker({ type: 'datetime' })
    await openPanel(wrapper)
    const today = dayjs()
    dayCell(today.date()).click()
    await flush()
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
    expect(dayjs(picker().emitted('update:modelValue')[0][0]).format('YYYY-MM-DD HH:mm:ss'))
      .toBe(today.format('YYYY-MM-DD 00:00:00'))
    // footer 确定
    const btns = [...document.querySelectorAll('.eb-picker-panel__footer .eb-picker-panel__btn')]
    btns.find((b) => b.textContent.includes('确 定') || b.textContent.trim() === '确定').click()
    await flush()
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('default-time 应用于日期选择', async () => {
    const { wrapper, picker } = mountPicker({ type: 'datetime', defaultTime: '09:30:00' })
    await openPanel(wrapper)
    const today = dayjs()
    dayCell(today.date()).click()
    await flush()
    expect(dayjs(picker().emitted('update:modelValue')[0][0]).format('HH:mm:ss')).toBe('09:30:00')
  })

  it('时间按钮打开滚轮并调整时间', async () => {
    const { wrapper, picker } = mountPicker({ type: 'datetime' })
    await openPanel(wrapper)
    const today = dayjs()
    dayCell(today.date()).click()
    await flush()
    document.querySelector('.eb-date-picker__time-btn').click()
    await flush()
    expect(document.querySelector('.eb-time-panel')).toBeTruthy()
    // 点 10 时
    const hourCol = document.querySelector('.eb-time-spinner__wrapper')
    const hour10 = [...hourCol.querySelectorAll('.eb-time-spinner__item')].find((li) =>
      li.textContent.trim() === '10'
    )
    hour10.click()
    await flush()
    expect(dayjs(picker().emitted('update:modelValue').at(-1)[0]).format('HH:mm:ss'))
      .toBe('10:00:00')
  })

  it('此刻按钮：设为当前时间并关闭', async () => {
    const { wrapper, picker } = mountPicker({ type: 'datetime' })
    await openPanel(wrapper)
    const btns = [...document.querySelectorAll('.eb-picker-panel__footer .eb-picker-panel__btn')]
    btns.find((b) => b.textContent.includes('此刻')).click()
    await flush()
    const emitted = picker().emitted('update:modelValue')[0][0]
    expect(dayjs(emitted).format('YYYY-MM-DD')).toBe(dayjs().format('YYYY-MM-DD'))
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })
})

describe('EbDatePicker 区间', () => {
  it('daterange：两次点选 + calendar-change + 排序输出', async () => {
    const { wrapper, picker } = mountPicker({ type: 'daterange' })
    await openPanel(wrapper)
    expect(document.querySelector('.eb-date-range-picker')).toBeTruthy()
    expect(document.querySelectorAll('.eb-date-table').length).toBe(2)
    const today = dayjs()
    const d1 = today.date() > 20 ? today.date() - 10 : today.date() + 5
    const d2 = d1 + 3
    dayCell(d1).click()
    await flush()
    expect(picker().emitted('calendar-change')).toBeTruthy()
    dayCell(d2).click()
    await flush()
    const [s, e] = picker().emitted('update:modelValue')[0][0]
    expect(dayjs(s).date()).toBe(d1)
    expect(dayjs(e).date()).toBe(d2)
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('daterange 反向点选自动以先者重选起点', async () => {
    const { wrapper, picker } = mountPicker({ type: 'daterange' })
    await openPanel(wrapper)
    const today = dayjs()
    const d1 = today.date() > 25 ? 20 : 26
    const d2 = 2
    dayCell(d1).click()
    await flush()
    dayCell(d2).click() // 更早 → 重设起点
    await flush()
    const evt = picker().emitted('update:modelValue')
    expect(evt).toBeUndefined() // 未完成区间
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
  })

  it('datetimerange + default-time：选完保持打开，confirm 关闭且带时间', async () => {
    const { wrapper, picker } = mountPicker({
      type: 'datetimerange',
      defaultTime: ['00:00:00', '23:59:59'],
    })
    await openPanel(wrapper)
    const today = dayjs()
    const d1 = today.date() > 20 ? today.date() - 10 : today.date() + 1
    const d2 = d1 + 2
    dayCell(d1).click()
    await flush()
    dayCell(d2).click()
    await flush()
    // 未关闭
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
    const [s, e] = picker().emitted('update:modelValue')[0][0]
    expect(dayjs(e).format('HH:mm:ss')).toBe('23:59:59')
    // confirm
    document.querySelector('.eb-picker-panel__footer .eb-picker-panel__btn').click()
    await flush()
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('monthrange：月份网格区间选择', async () => {
    const { wrapper, picker } = mountPicker({ type: 'monthrange' })
    await openPanel(wrapper)
    expect(document.querySelectorAll('.eb-month-table').length).toBe(2)
    monthCell(1).click()
    await flush()
    monthCell(3).click()
    await flush()
    const [s, e] = picker().emitted('update:modelValue')[0][0]
    expect(dayjs(s).month()).toBe(1)
    expect(dayjs(e).month()).toBe(3)
  })

  it('unlink-panels：右面板独立翻页', async () => {
    const { wrapper } = mountPicker({ type: 'daterange', unlinkPanels: true })
    await openPanel(wrapper)
    const rightHeader = [...document.querySelectorAll('.eb-date-range-picker__header')]
    const rightLabelBefore = rightHeader[1].textContent
    // 右面板下一年
    const btns = document.querySelectorAll('.eb-picker-panel__icon-btn.d-arrow-right')
    btns[btns.length - 1].click()
    await flush()
    const rightLabelAfter = [...document.querySelectorAll('.eb-date-range-picker__header')][1].textContent
    expect(rightLabelBefore).not.toBe(rightLabelAfter)
  })

  it('区间清空', async () => {
    const { wrapper, picker } = mountPicker({
      type: 'daterange',
      modelValue: [new Date(), new Date()],
    })
    await wrapper.find('.eb-range__close-icon').trigger('click')
    await flush()
    expect(picker().emitted('update:modelValue')[0][0]).toEqual([null, null])
  })
})

describe('EbDatePicker 键盘导航与 aria', () => {
  it('触发器 combobox 语义：expanded/controls 随开合切换，面板 role=dialog', async () => {
    const { wrapper } = mountPicker()
    const input = wrapper.find('.eb-input__inner')
    expect(input.attributes('role')).toBe('combobox')
    expect(input.attributes('aria-haspopup')).toBe('dialog')
    expect(input.attributes('aria-expanded')).toBe('false')
    await openPanel(wrapper)
    expect(input.attributes('aria-expanded')).toBe('true')
    const controls = input.attributes('aria-controls')
    expect(controls).toBeTruthy()
    expect(document.getElementById(controls)).toBeTruthy()
    expect(document.querySelector('[role="dialog"].eb-picker-panel')).toBeTruthy()
  })

  it('日期网格 grid 语义：42 个 gridcell，唯一 roving tabindex，今日 aria-current', async () => {
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    const grid = document.querySelector('.eb-date-table')
    expect(grid.getAttribute('role')).toBe('grid')
    expect(grid.querySelectorAll('[role="gridcell"]').length).toBe(42)
    const focusables = grid.querySelectorAll('td[tabindex="0"]')
    expect(focusables.length).toBe(1)
    expect(grid.querySelector('td[aria-current="date"]')).toBeTruthy()
    // 默认活动日 = 今天
    expect(focusables[0].getAttribute('aria-label')).toBe(dayjs().format('YYYY-MM-DD'))
  })

  it('ArrowDown 打开面板并把焦点送进网格', async () => {
    const { wrapper } = mountPicker()
    await wrapper.find('.eb-input__inner').trigger('keydown', { key: 'ArrowDown' })
    await flush()
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
    expect(document.activeElement?.tagName).toBe('TD')
  })

  it('方向键移动活动日，Enter 选中并关闭', async () => {
    const { wrapper, picker } = mountPicker()
    await openPanel(wrapper)
    const grid = document.querySelector('.eb-date-table')
    await grid.querySelector('td[tabindex="0"]').focus()
    grid.querySelector('td[tabindex="0"]')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await flush()
    const moved = grid.querySelector('td[tabindex="0"]')
    expect(moved.getAttribute('aria-label')).toBe(dayjs().add(1, 'day').format('YYYY-MM-DD'))
    moved.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flush()
    const emitted = picker().emitted('update:modelValue')[0][0]
    expect(dayjs(emitted).format('YYYY-MM-DD')).toBe(dayjs().add(1, 'day').format('YYYY-MM-DD'))
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
  })

  it('Esc 在网格内关闭面板且焦点回归输入框', async () => {
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    const active = document.querySelector('.eb-date-table td[tabindex="0"]')
    active.focus()
    active.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await flush()
    expect(document.querySelector('.eb-picker__popper')).toBeNull()
    expect(document.activeElement).toBe(wrapper.find('.eb-input__inner').element)
  })

  it('空格键等价选中（Space）', async () => {
    const { wrapper, picker } = mountPicker()
    await openPanel(wrapper)
    const active = document.querySelector('.eb-date-table td[tabindex="0"]')
    active.focus()
    active.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    await flush()
    expect(picker().emitted('update:modelValue')).toBeTruthy()
  })

  it('禁用日顺延：今天被禁则活动日落到明天', async () => {
    const { wrapper } = mountPicker({
      disabledDate: (d) => dayjs(d).isSame(dayjs(), 'day'),
    })
    await openPanel(wrapper)
    const active = document.querySelector('.eb-date-table td[tabindex="0"]')
    expect(active.getAttribute('aria-label')).toBe(dayjs().add(1, 'day').format('YYYY-MM-DD'))
    expect(active.getAttribute('aria-disabled')).toBeNull()
  })

  it('禁用日移动跳过：ArrowRight 跨过禁用日', async () => {
    const { wrapper } = mountPicker({
      disabledDate: (d) => dayjs(d).isSame(dayjs().add(1, 'day'), 'day'),
    })
    await openPanel(wrapper)
    const grid = document.querySelector('.eb-date-table')
    const active = grid.querySelector('td[tabindex="0"]')
    active.focus()
    active.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await flush()
    expect(grid.querySelector('td[tabindex="0"]').getAttribute('aria-label')).toBe(
      dayjs().add(2, 'day').format('YYYY-MM-DD')
    )
  })

  it('PageUp/PageDown 翻月，Shift+PageUp 翻年', async () => {
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    const grid = document.querySelector('.eb-date-table')
    const active = grid.querySelector('td[tabindex="0"]')
    active.focus()
    active.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }))
    await flush()
    expect(grid.querySelector('td[tabindex="0"]').getAttribute('aria-label')).toBe(
      dayjs().add(1, 'month').format('YYYY-MM-DD')
    )
    const next = grid.querySelector('td[tabindex="0"]')
    next.focus()
    next.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'PageUp', shiftKey: true, bubbles: true, cancelable: true })
    )
    await flush()
    expect(grid.querySelector('td[tabindex="0"]').getAttribute('aria-label')).toBe(
      dayjs().add(1, 'month').subtract(1, 'year').format('YYYY-MM-DD')
    )
  })

  it('Home/End 定位本周首尾', async () => {
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    const grid = document.querySelector('.eb-date-table')
    const active = grid.querySelector('td[tabindex="0"]')
    active.focus()
    active.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    await flush()
    expect(grid.querySelector('td[tabindex="0"]').getAttribute('aria-label')).toBe(
      dayjs().startOf('week').format('YYYY-MM-DD')
    )
  })

  it('键盘跨月：月末 ArrowRight 翻页后焦点保持在新活动日', async () => {
    const end = dayjs().endOf('month').startOf('day')
    const { wrapper } = mountPicker({ modelValue: end.toDate() })
    await openPanel(wrapper)
    const grid = document.querySelector('.eb-date-table')
    const active = grid.querySelector('td[tabindex="0"]')
    active.focus()
    active.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await flush()
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
    expect(document.activeElement?.tagName).toBe('TD')
    expect(grid.querySelector('td[tabindex="0"]').getAttribute('aria-label')).toBe(
      end.add(1, 'day').format('YYYY-MM-DD')
    )
  })

  it('区间面板：键盘 Enter 走首击/次击流程', async () => {
    const { wrapper, picker } = mountPicker({ type: 'daterange' })
    await openPanel(wrapper)
    const startCell = dayCell(dayjs().date())
    startCell.focus()
    startCell.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flush()
    // 首击后处于 selecting，面板保持打开
    expect(document.querySelector('.eb-picker__popper')).toBeTruthy()
    // 方向键把活动日移动一周（7 次 ArrowRight），Enter 定终点
    for (let i = 0; i < 7; i++) {
      const cell = document.querySelector('.eb-date-table td[tabindex="0"]')
      cell.focus()
      cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      await flush()
    }
    expect(document.querySelector('.eb-date-table td[tabindex="0"]').getAttribute('aria-label')).toBe(
      dayjs().add(7, 'day').format('YYYY-MM-DD')
    )
    document.querySelector('.eb-date-table td[tabindex="0"]')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flush()
    const emitted = picker().emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const [s, e] = emitted[emitted.length - 1][0]
    expect([dayjs(s).format('YYYY-MM-DD'), dayjs(e).format('YYYY-MM-DD')]).toEqual([
      dayjs().format('YYYY-MM-DD'),
      dayjs().add(7, 'day').format('YYYY-MM-DD'),
    ])
  })
})

describe('EbDatePicker 移动端底部面板', () => {
  afterEach(() => {
    setPlatform('auto')
  })

  it('底部面板沿用浮层的面板样式作用域，日历网格完整', async () => {
    setPlatform('mobile')
    const { wrapper } = mountPicker()
    await openPanel(wrapper)
    const sheet = document.querySelector('.eb-picker__sheet-mask')
    expect(sheet).toBeTruthy()
    // 移动端不出桌面浮层
    expect(document.querySelector('.eb-popper:not(.eb-picker__sheet-panel)')).toBeNull()
    const scope = sheet.querySelector('.eb-picker__sheet-panel')
    // 面板内部的规则都挂在 .eb-picker__popper 下，底部面板必须带同一个作用域类
    expect(scope.classList.contains('eb-picker__popper')).toBe(true)
    expect(scope.querySelector('.eb-picker-panel.eb-date-picker')).toBeTruthy()
    expect(scope.querySelectorAll('.eb-date-table td').length).toBe(42)
    expect(scope.querySelectorAll('.eb-date-table th').length).toBe(7)
    expect(scope.querySelector('.eb-date-picker__header-label')).toBeTruthy()
    expect(scope.querySelector('.eb-picker-panel__icon-btn')).toBeTruthy()
    expect(sheet.querySelector('.eb-picker__sheet-head .eb-icon')).toBeTruthy()
  })

  it('底部面板里点选日期照常输出', async () => {
    setPlatform('mobile')
    const { wrapper, picker } = mountPicker()
    await openPanel(wrapper)
    dayCell(dayjs().date()).click()
    await flush()
    const emitted = picker().emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(dayjs(emitted[emitted.length - 1][0]).format('YYYY-MM-DD')).toBe(dayjs().format('YYYY-MM-DD'))
  })

  it('区间在底部面板里同样完整渲染', async () => {
    setPlatform('mobile')
    const { wrapper } = mountPicker({ type: 'daterange' })
    await openPanel(wrapper)
    const scope = document.querySelector('.eb-picker__sheet-mask .eb-picker__sheet-panel')
    expect(scope.classList.contains('eb-picker__popper')).toBe(true)
    expect(scope.querySelectorAll('.eb-date-table').length).toBe(2)
    expect(scope.querySelectorAll('.eb-date-table td').length).toBe(84)
  })

  it('移动端 appendToBody=false：底板内 pointerdown 不误关闭，点遮罩/关闭钮正常关闭', async () => {
    setPlatform('mobile')
    const { wrapper } = mountPicker({ appendToBody: false })
    try {
      await openPanel(wrapper)
      const mask = wrapper.find('.eb-picker__sheet-mask')
      expect(mask.exists()).toBe(true)
      const nextBtn = wrapper.find('.eb-picker__sheet .eb-picker-panel__icon-btn')
      nextBtn.element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      await flush()
      expect(wrapper.find('.eb-picker__sheet-mask').exists()).toBe(true)
      await wrapper.find('.eb-picker__sheet-close').trigger('click')
      await flush()
      expect(wrapper.find('.eb-picker__sheet-mask').exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it('未传 v-model（非受控）仍可正常点选并回填输入框', async () => {
    setPlatform('desktop')
    const wrapper = mount(EbDatePicker, {
      props: { type: 'datetime', defaultTime: '09:30:00' },
      attachTo: document.body,
    })
    await openPanel(wrapper)
    dayCell(15).click()
    await flush()
    expect(wrapper.find('.eb-input__inner').element.value).toMatch(/^\d{4}-\d{2}-15 09:30:00$/)
    wrapper.unmount()
  })
})
