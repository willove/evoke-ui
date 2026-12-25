import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { computed, nextTick, provide, ref } from 'vue'
import {
  EbButton,
  EbContextMenu,
  EbDropdown,
  EbDropdownItem,
  EbDropdownMenu,
  EbOption,
  EbOptionGroup,
  EbPopconfirm,
  EbPopover,
  EbSelect,
  EbSegmented,
  EbTabPane,
  EbTabs,
  EbTooltip,
} from '../src'
import { formItemContextKey } from '../src/composables/useFormItem'

const wrappers: VueWrapper<any>[] = []
function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w)
  return w
}

async function settle(ms = 40) {
  await nextTick()
  await nextTick()
  await new Promise((r) => setTimeout(r, ms))
  await nextTick()
}

function pressEscape(el: Element) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
}

afterEach(() => {
  while (wrappers.length) wrappers.pop()?.unmount()
  document.body.replaceChildren()
})

describe('EbSelect Reka 升级', () => {
  it('options 数据模式：单选 v-model、change、label 回显与关闭', async () => {
    const value = ref('')
    const Host = {
      components: { EbSelect },
      setup: () => ({ value, opts: [{ label: '甲', value: 'a' }, { label: '乙', value: 'b', disabled: true }, { label: '丙', value: 'c' }] }),
      template: '<EbSelect v-model="value" :options="opts" placeholder="请选择" />',
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    expect(wrapper.find('.eb-select').exists()).toBe(true)
    expect(wrapper.find('.eb-select__wrapper').exists()).toBe(true)
    expect(wrapper.find('.eb-select__placeholder').text()).toBe('请选择')

    await wrapper.find('.eb-select__wrapper').trigger('click')
    await settle()
    expect(document.querySelector('.eb-select__dropdown')).toBeTruthy()
    const items = document.querySelectorAll<HTMLElement>('.eb-select__dropdown .eb-select-dropdown__item')
    expect(items.length).toBe(3)
    expect(items[1].classList.contains('is-disabled')).toBe(true)

    items[1].click()
    await settle()
    expect(value.value).toBe('')

    items[0].click()
    await settle()
    expect(value.value).toBe('a')
    expect(wrapper.text()).toContain('甲')
    expect((wrapper.findComponent(EbSelect).emitted('change') || []).at(-1)).toEqual(['a'])
    expect(wrapper.find('.eb-select__wrapper').attributes('aria-expanded')).toBe('false')
  })

  it('插槽模式：EbOption / EbOptionGroup 分组 label、多选 tag、remove-tag 与 clear', async () => {
    const value = ref<string[]>(['a'])
    const Host = {
      components: { EbSelect, EbOption, EbOptionGroup },
      setup: () => ({ value }),
      template: `
        <EbSelect v-model="value" multiple clearable collapse-tags :max-collapse-tags="1">
          <EbOptionGroup label="组一">
            <EbOption label="Alpha" value="a" />
            <EbOption label="Beta" value="b" />
          </EbOptionGroup>
          <EbOptionGroup label="组二">
            <EbOption label="Gamma" value="c" />
          </EbOptionGroup>
        </EbSelect>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await nextTick()
    expect(wrapper.findAll('.eb-select__tag').length).toBe(1)
    expect(wrapper.find('.eb-select__tag').text()).toContain('Alpha')

    await wrapper.find('.eb-select__wrapper').trigger('click')
    await settle()
    expect(document.querySelectorAll('.eb-select-group__title').length).toBe(2)
    expect(document.querySelector('.eb-select-group__title')?.textContent).toBe('组一')

    const items = () => document.querySelectorAll<HTMLElement>('.eb-select__dropdown .eb-select-dropdown__item')
    expect(items().length).toBe(3)
    items()[1].click()
    await settle()
    expect(value.value).toEqual(['a', 'b'])
    // 多选保持展开
    expect(wrapper.find('.eb-select__wrapper').attributes('aria-expanded')).toBe('true')
    items()[0].click()
    await settle()
    expect(value.value).toEqual(['b'])

    const select = wrapper.findComponent(EbSelect)
    expect(select.emitted('remove-tag')).toBeTruthy()
    await wrapper.find('.eb-select__clear').trigger('click')
    await settle()
    expect(value.value).toEqual([])
    expect(select.emitted('clear')).toBeTruthy()
  })

  it('filterable 过滤、visible-change 与键盘打开', async () => {
    const value = ref('')
    const Host = {
      components: { EbSelect },
      setup: () => ({ value, opts: [{ label: '北京', value: 'bj' }, { label: '上海', value: 'sh' }, { label: '广州', value: 'gz' }] }),
      template: '<EbSelect v-model="value" :options="opts" filterable />',
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await wrapper.find('.eb-select__wrapper').trigger('keydown', { key: 'Enter' })
    await settle()
    expect(wrapper.findComponent(EbSelect).emitted('visible-change')?.[0]).toEqual([true])

    const input = wrapper.find('.eb-select__input')
    await input.setValue('上')
    await settle()
    const items = document.querySelectorAll('.eb-select__dropdown .eb-select-dropdown__item')
    expect(items.length).toBe(1)
    expect(items[0].textContent).toContain('上海')
    expect(wrapper.findComponent(EbSelect).emitted('filter-change')).toBeTruthy()

    items[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await settle()
    expect(value.value).toBe('sh')
  })

  it('表单校验：change 与 blur 触发 formItem.validate，Expose 方法保留', async () => {
    const validate = vi.fn(() => Promise.resolve(true))
    const Host = {
      components: { EbSelect, EbOption },
      setup() {
        provide(formItemContextKey, {
          size: computed(() => 'default'),
          validate,
        } as any)
        return {}
      },
      template: '<EbSelect id="city"><EbOption label="杭州" value="hz" /></EbSelect>',
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const box = wrapper.find('.eb-select__wrapper')
    expect(box.attributes('id')).toBe('city')
    expect(wrapper.find('.eb-select').attributes('id')).toBeUndefined()

    await box.trigger('click')
    await settle()
    document.querySelector<HTMLElement>('.eb-select-dropdown__item')?.click()
    await settle()
    expect(validate).toHaveBeenCalledWith('change')

    box.element.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    box.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }))
    await settle()
    expect(validate).toHaveBeenCalledWith('blur')

    const vm = wrapper.findComponent(EbSelect).vm as any
    expect(typeof vm.focus).toBe('function')
    expect(typeof vm.blur).toBe('function')
    expect(typeof vm.toggleDropdown).toBe('function')
    expect(typeof vm.updateDropdown).toBe('function')
  })

  it('labelInValue、maxCount、键盘 is-hovering 与 Esc 关闭抛 visible-change', async () => {
    const value = ref<any[]>([])
    const Host = {
      components: { EbSelect, EbOption },
      setup: () => ({ value }),
      template: `
        <EbSelect v-model="value" multiple label-in-value :max-count="2">
          <EbOption label="一" value="1" />
          <EbOption label="二" value="2" />
          <EbOption label="三" value="3" />
        </EbSelect>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const box = wrapper.find('.eb-select__wrapper')
    await box.trigger('click')
    await settle()
    const items = () => document.querySelectorAll<HTMLElement>('.eb-select__dropdown .eb-select-dropdown__item')
    items()[0].click()
    await settle(15)
    items()[1].click()
    await settle(15)
    expect(value.value).toEqual([
      { value: '1', label: '一' },
      { value: '2', label: '二' },
    ])
    expect(items()[2].classList.contains('is-disabled')).toBe(true)
    items()[2].click()
    await settle(15)
    expect(value.value.length).toBe(2)

    await box.trigger('keydown', { key: 'ArrowDown' })
    await settle(10)
    const hovering = document.querySelectorAll('.eb-select__dropdown .eb-select-dropdown__item.is-hovering')
    expect(hovering.length).toBe(1)

    pressEscape(document.querySelector('.eb-select__dropdown')!)
    await settle(20)
    expect(wrapper.findComponent(EbSelect).emitted('visible-change')?.at(-1)).toEqual([false])
    expect(box.attributes('aria-expanded')).toBe('false')
  })
})

describe('EbDropdown Reka 升级', () => {
  it('#dropdown + EbDropdownMenu/Item：click 打开、command 冒泡并关闭、expose 方法', async () => {
    const Host = {
      components: { EbDropdown, EbDropdownMenu, EbDropdownItem },
      template: `
        <EbDropdown trigger="click" placement="bottom-end">
          <template #trigger><button type="button" class="dd-trigger">更多</button></template>
          <template #dropdown>
            <EbDropdownMenu>
              <EbDropdownItem command="edit" label="编辑" />
              <EbDropdownItem command="del" label="删除" divided />
              <EbDropdownItem command="off" label="禁用" disabled />
            </EbDropdownMenu>
          </template>
        </EbDropdown>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const trigger = wrapper.find('.eb-dropdown__trigger-inner')
    expect(trigger.exists()).toBe(true)
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    await settle()
    expect(document.querySelector('.eb-dropdown-menu')).toBeTruthy()
    expect(document.querySelectorAll('.eb-dropdown-menu__item').length).toBe(3)
    expect(trigger.attributes('aria-expanded')).toBe('true')

    document.querySelectorAll<HTMLElement>('.eb-dropdown-menu__item')[1].click()
    await settle()
    const dd = wrapper.findComponent(EbDropdown)
    expect(dd.emitted('command')?.[0]).toEqual(['del'])
    expect(dd.emitted('visible-change')?.map((e) => e[0])).toEqual([true, false])
    expect(document.querySelector('.eb-dropdown-menu')).toBeNull()

    const vm = dd.vm as any
    vm.open()
    await settle()
    expect(document.querySelector('.eb-dropdown-menu')).toBeTruthy()
    vm.close()
    await settle()
    expect(document.querySelector('.eb-dropdown-menu')).toBeNull()
  })

  it('Esc 关闭菜单且不触发外层 document Escape 监听', async () => {
    const outerEsc = vi.fn()
    document.addEventListener('keydown', outerEsc)
    const Host = {
      components: { EbDropdown, EbDropdownMenu, EbDropdownItem },
      template: `
        <EbDropdown trigger="click">
          <button type="button">打开菜单</button>
          <template #dropdown>
            <EbDropdownMenu><EbDropdownItem command="a">A</EbDropdownItem></EbDropdownMenu>
          </template>
        </EbDropdown>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await wrapper.find('button').trigger('click')
    await settle()
    const popper = document.querySelector('.eb-dropdown__popper')!
    expect(popper).toBeTruthy()
    pressEscape(popper)
    await settle()
    expect(document.querySelector('.eb-dropdown-menu')).toBeNull()
    expect(outerEsc).not.toHaveBeenCalled()
    document.removeEventListener('keydown', outerEsc)
  })
})

describe('EbTabs Reka 升级', () => {
  it('v-model、tab-change、#label 插槽、disabled、card 类型与切换内容', async () => {
    const active = ref('a')
    const Host = {
      components: { EbTabs, EbTabPane },
      setup: () => ({ active }),
      template: `
        <EbTabs v-model="active" type="card">
          <EbTabPane label="第一页" name="a"><div class="pane-a">内容A</div></EbTabPane>
          <EbTabPane name="b" :closable="true">
            <template #label><span class="custom-label">自定义B</span></template>
            <div class="pane-b">内容B</div>
          </EbTabPane>
          <EbTabPane label="禁用" name="c" disabled>内容C</EbTabPane>
        </EbTabs>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await settle()
    expect(wrapper.find('.eb-tabs').classes()).toContain('eb-tabs--card')
    expect(wrapper.findAll('.eb-tabs__item').length).toBe(3)
    expect(wrapper.find('.eb-tabs__item').classes()).toContain('is-active')
    expect(wrapper.text()).toContain('内容A')
    expect(wrapper.find('.custom-label').text()).toBe('自定义B')

    await wrapper.findAll('.eb-tabs__item')[1].trigger('click')
    await settle()
    expect(active.value).toBe('b')
    expect(wrapper.text()).toContain('内容B')
    expect(wrapper.findComponent(EbTabs).emitted('tab-change')).toBeTruthy()

    await wrapper.findAll('.eb-tabs__item')[2].trigger('click')
    await settle()
    expect(active.value).toBe('b')
  })

  it('键盘方向键切换跳过禁用项，closable 抛 tab-remove(name)', async () => {
    const active = ref('a')
    const Host = {
      components: { EbTabs, EbTabPane },
      setup: () => ({ active }),
      template: `
        <EbTabs v-model="active" closable>
          <EbTabPane label="A" name="a" />
          <EbTabPane label="B" name="b" disabled />
          <EbTabPane label="C" name="c" />
        </EbTabs>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await settle()
    const first = wrapper.findAll('.eb-tabs__item')[0]
    ;(first.element as HTMLElement).focus()
    await first.trigger('keydown', { key: 'ArrowRight' })
    await settle()
    expect(active.value).toBe('c')

    await wrapper.find('.eb-tabs__close-icon').trigger('click')
    await settle()
    expect(wrapper.findComponent(EbTabs).emitted('tab-remove')).toBeTruthy()
  })

  it('modelValue 为空时默认激活第一个可用 pane', async () => {
    const value = ref('')
    const Host = {
      components: { EbTabs, EbTabPane },
      setup: () => ({ value }),
      template: `
        <EbTabs v-model="value">
          <EbTabPane label="甲" name="first"><p class="first-body">首面板</p></EbTabPane>
          <EbTabPane label="乙" name="second"><p class="second-body">次面板</p></EbTabPane>
        </EbTabs>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await settle()
    expect(value.value).toBe('first')
    expect(wrapper.find('.first-body').exists()).toBe(true)
    expect(wrapper.find('.eb-tabs__item').attributes('aria-selected')).toBe('true')
    expect(wrapper.find('.eb-tabs__item').attributes('aria-controls')).toBeTruthy()
  })
})

describe('EbPopover 双 API 与层叠 Esc', () => {
  it('next 模式：v-model:open、EbButton 单 button 根、ARIA、Esc 只关 Popover 不关外层', async () => {
    const open = ref(false)
    const outerOpen = ref(true)
    const onOuterEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') outerOpen.value = false
    }
    document.addEventListener('keydown', onOuterEsc)

    const Host = {
      components: { EbPopover, EbButton },
      setup: () => ({ open, outerOpen }),
      template: `
        <div>
          <EbPopover v-model:open="open" title="退回原因" width="240" placement="bottom-end">
            <EbButton class="btn-trigger">气泡触发器</EbButton>
            <template #content><div class="pop-inner">填写退回原因</div></template>
          </EbPopover>
        </div>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    expect(wrapper.findAll('button').length).toBe(1)
    const trigger = wrapper.find('button.btn-trigger')
    expect(trigger.attributes('aria-haspopup')).toBe('dialog')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')
    await settle(80)
    expect(open.value).toBe(true)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    const panel = document.body.querySelector('.eb-popover__content') as HTMLElement
    expect(panel).toBeTruthy()
    const bodyEl = document.body.querySelector('.eb-popover__body') as HTMLElement
    expect(bodyEl?.style.width || panel.style.width).toBe('240px')
    expect(document.body.querySelector('.eb-popover__title')?.textContent).toContain('退回原因')
    expect(panel.querySelector('.pop-inner')?.textContent).toBe('填写退回原因')

    pressEscape(panel)
    await settle()
    expect(open.value).toBe(false)
    expect(outerOpen.value).toBe(true)
    expect(document.body.querySelector('.eb-popover__content')).toBeNull()
    document.removeEventListener('keydown', onOuterEsc)
  })

  it('reference 模式：reference 插槽触发、content prop / 默认插槽正文、expose hide/close', async () => {
    const Host = {
      components: { EbPopover },
      template: `
        <EbPopover title="标题" content="正文内容" trigger="click">
          <template #reference><button type="button" class="ref-btn">参考触发</button></template>
        </EbPopover>
      `,
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await wrapper.find('.ref-btn').trigger('click')
    await settle(60)
    const panel = document.body.querySelector('.eb-popover') as HTMLElement
    expect(panel).toBeTruthy()
    expect(panel.querySelector('.eb-popover__title')?.textContent).toBe('标题')
    expect(panel.querySelector('.eb-popover__body-text')?.textContent).toBe('正文内容')

    const vm = wrapper.findComponent(EbPopover).vm as any
    expect(typeof vm.hide).toBe('function')
    expect(typeof vm.close).toBe('function')
    vm.hide()
    await settle(120)
    expect(document.body.querySelector('.eb-popover')).toBeNull()

    const wrapper2 = track(mount({
      components: { EbPopover },
      template: '<EbPopover trigger="hover" :show-after="0" :hide-after="0"><template #reference><span>悬停</span></template><span class="slot-body">默认正文</span></EbPopover>',
    }, { attachTo: document.body }))
    await wrapper2.find('.eb-popper-trigger').trigger('mouseenter')
    await settle(40)
    expect(document.body.querySelector('.eb-popover .slot-body')?.textContent).toBe('默认正文')
  })
})

describe('EbTooltip Reka 升级', () => {
  it('hover 触发显示/隐藏、effect=light 类与 disabled 不吞事件', async () => {
    const onBtnClick = vi.fn()
    const wrapper = track(mount(EbTooltip, {
      props: { content: '提示内容', showAfter: 0, hideAfter: 0, effect: 'light' },
      slots: { default: '<button type="button" class="tip-btn">悬停我</button>' },
      attachTo: document.body,
    }))
    await wrapper.find('.eb-popper-trigger').trigger('mouseenter')
    await settle(20)
    const popper = document.body.querySelector('.eb-tooltip__popper') as HTMLElement
    expect(popper).toBeTruthy()
    expect(popper.classList.contains('is-light')).toBe(true)
    expect(popper.textContent).toContain('提示内容')

    await wrapper.find('.eb-popper-trigger').trigger('mouseleave')
    await settle(20)
    expect(document.body.querySelector('.eb-tooltip__popper')).toBeNull()
    wrapper.unmount()

    const disabledWrapper = track(mount({
      components: { EbTooltip },
      setup: () => ({ onBtnClick }),
      template: '<EbTooltip content="不应出现" disabled><button type="button" class="d-btn" @click="onBtnClick">按钮</button></EbTooltip>',
    }, { attachTo: document.body }))
    await disabledWrapper.find('.eb-popper-trigger').trigger('mouseenter')
    await disabledWrapper.find('.d-btn').trigger('click')
    await settle(20)
    expect(document.body.querySelector('.eb-tooltip__popper')).toBeNull()
    expect(onBtnClick).toHaveBeenCalledTimes(1)
  })

  it('trigger=click 切换与命令式 show/hide', async () => {
    const wrapper = track(mount(EbTooltip, {
      props: { content: '点击提示', trigger: 'click', showAfter: 0, hideAfter: 0 },
      slots: { default: '<span class="t">文本</span>' },
      attachTo: document.body,
    }))
    await wrapper.find('.eb-popper-trigger').trigger('click')
    await settle(20)
    expect(document.body.querySelector('.eb-tooltip__popper')).toBeTruthy()
    ;(wrapper.vm as any).hide()
    await settle(20)
    expect(document.body.querySelector('.eb-tooltip__popper')).toBeNull()
    ;(wrapper.vm as any).show()
    await settle(20)
    expect(document.body.querySelector('.eb-tooltip__popper')).toBeTruthy()
  })
})

describe('EbPopconfirm Reka 升级', () => {
  it('confirm/cancel 事件、默认文案与 Esc 不冒泡到外层', async () => {
    const outerEsc = vi.fn()
    document.addEventListener('keydown', outerEsc)
    const wrapper = track(mount(EbPopconfirm, {
      props: { title: '确认删除？', type: 'danger' },
      slots: { default: '<button type="button" class="pc-trigger">删除</button>' },
      attachTo: document.body,
    }))
    await wrapper.find('.pc-trigger').trigger('click')
    await settle(50)
    const pop = document.body.querySelector('.eb-popconfirm') as HTMLElement
    expect(pop).toBeTruthy()
    expect(pop.getAttribute('role')).toBe('alertdialog')
    expect(pop.querySelector('.eb-popconfirm__title')?.textContent).toBe('确认删除？')
    expect(pop.querySelector('.eb-popconfirm__icon')?.classList.contains('is-danger')).toBe(true)
    const btns = pop.querySelectorAll('button')
    expect(btns[0].textContent?.trim()).toBe('取消')
    expect(btns[1].textContent?.trim()).toBe('确定')

    ;(btns[1] as HTMLElement).click()
    await settle(30)
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(document.body.querySelector('.eb-popconfirm')).toBeNull()

    await wrapper.find('.pc-trigger').trigger('click')
    await settle(40)
    const pop2 = document.body.querySelector('.eb-popconfirm') as HTMLElement
    pressEscape(pop2)
    await settle(20)
    expect(document.body.querySelector('.eb-popconfirm')).toBeNull()
    expect(outerEsc).not.toHaveBeenCalled()

    await wrapper.find('.pc-trigger').trigger('click')
    await settle(40)
    const cancelBtn = document.body.querySelectorAll<HTMLElement>('.eb-popconfirm__action button')[0]
    cancelBtn.click()
    await settle(20)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    document.removeEventListener('keydown', outerEsc)
  })
})

describe('EbContextMenu Reka 升级', () => {
  const ITEMS = [
    { label: '复制', command: 'copy' },
    { label: '编辑', command: 'edit', disabled: true },
    { label: '删除', command: 'del', danger: true, divided: true },
  ]

  it('区域右键打开、disabled 拦截、点击项抛 command 并收起', async () => {
    const wrapper = track(mount(EbContextMenu, {
      props: { items: ITEMS },
      slots: { default: '<div class="ctx-region">右键区域</div>' },
      attachTo: document.body,
    }))
    await wrapper.find('.ctx-region').trigger('contextmenu', { clientX: 30, clientY: 40 })
    await settle(50)
    const menu = document.body.querySelector('.eb-context-menu__popper') as HTMLElement
    expect(menu).toBeTruthy()
    expect(menu.getAttribute('role')).toBe('menu')
    const items = menu.querySelectorAll('.eb-context-menu__item')
    expect(items.length).toBe(3)
    expect(items[1].classList.contains('is-disabled')).toBe(true)
    expect(items[2].classList.contains('is-danger')).toBe(true)

    ;(items[1] as HTMLElement).click()
    await settle(20)
    expect(wrapper.emitted('command')).toBeUndefined()

    ;(items[0] as HTMLElement).click()
    await settle(20)
    expect(wrapper.emitted('command')?.[0]).toEqual(['copy'])
    expect(wrapper.emitted('visible-change')?.map((e) => e[0])).toEqual([true, false])
    expect(document.body.querySelector('.eb-context-menu__popper')).toBeNull()
  })

  it('children 子菜单使用 Reka 原语展开并支持子项 command', async () => {
    const wrapper = track(mount(EbContextMenu, {
      props: { items: [{ label: '排序', children: [{ label: '升序', command: 'asc' }] }] },
      slots: { default: '<div class="ctx-r">区域</div>' },
      attachTo: document.body,
    }))
    await wrapper.find('.ctx-r').trigger('contextmenu')
    await settle(40)
    const subTrigger = document.body.querySelector<HTMLElement>('.eb-context-menu__item')!
    expect(subTrigger.getAttribute('aria-haspopup')).toBe('menu')
    subTrigger.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }))
    await settle(220)
    const sub = document.body.querySelector('.eb-context-menu__submenu') as HTMLElement
    expect(sub).toBeTruthy()
    sub.querySelector<HTMLElement>('.eb-context-menu__item')?.click()
    await settle(20)
    expect(wrapper.emitted('command')?.[0]).toEqual(['asc'])
    expect(document.body.querySelector('.eb-context-menu__popper')).toBeNull()
  })

  it('命令式 open/close 与 itemsOverride、Esc 收起', async () => {
    const wrapper = track(mount(EbContextMenu, {
      props: { items: ITEMS },
      slots: { default: '<div>区域</div>' },
      attachTo: document.body,
    }))
    const vm = wrapper.vm as any
    vm.open({ x: 60, y: 70 }, [{ label: '仅此一项', command: 'only' }])
    await settle(50)
    const menu = document.body.querySelector('.eb-context-menu__popper') as HTMLElement
    expect(menu?.textContent).toContain('仅此一项')

    pressEscape(menu)
    await settle(20)
    expect(document.body.querySelector('.eb-context-menu__popper')).toBeNull()
  })
})

describe('EbSegmented Reka 升级', () => {
  it('字符串与对象 options、v-model/change、block/size、键盘切换', async () => {
    const value = ref<string | number>('list')
    const Host = {
      components: { EbSegmented },
      setup: () => ({ value, opts: ['list', { label: '看板', value: 'board' }, { label: '禁用', value: 'off', disabled: true }] }),
      template: '<EbSegmented v-model="value" :options="opts" block size="small" />',
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const root = wrapper.find('.eb-segmented')
    expect(root.exists()).toBe(true)
    expect(root.classes()).toContain('is-block')
    expect(root.classes()).toContain('eb-segmented--small')

    const items = wrapper.findAll('.eb-segmented__item')
    expect(items.length).toBe(3)
    expect(items[0].classes()).toContain('is-selected')
    expect(items[0].attributes('aria-pressed')).toBe('true')

    await items[1].trigger('click')
    await settle(10)
    expect(value.value).toBe('board')
    expect(items[1].classes()).toContain('is-selected')
    expect(wrapper.findComponent(EbSegmented).emitted('change')?.[0]).toEqual(['board'])

    await items[2].trigger('click')
    await settle(10)
    expect(value.value).toBe('board')

    await items[1].trigger('keydown', { key: 'ArrowLeft' })
    await settle(10)
    expect(value.value).toBe('list')
  })

  it('数值型 options 选中保持不反选', async () => {
    const value = ref<number>(1)
    const Host = {
      components: { EbSegmented },
      setup: () => ({ value, opts: [{ label: '一', value: 1 }, { label: '二', value: 2 }] }),
      template: '<EbSegmented v-model="value" :options="opts" />',
    }
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const items = wrapper.findAll('.eb-segmented__item')
    await items[1].trigger('click')
    expect(value.value).toBe(2)
    await items[1].trigger('click')
    expect(value.value).toBe(2)
    expect(items[1].attributes('data-state')).toBe('on')
  })
})
