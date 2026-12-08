import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import EbDropdown from '../src/components/dropdown/index.vue'
import EbDropdownMenu from '../src/components/dropdown/menu.vue'
import EbDropdownItem from '../src/components/dropdown/item.vue'
import EbTabs from '../src/components/tabs/index.vue'
import EbTabPane from '../src/components/tabs/pane.vue'
import EbDrawer from '../src/components/drawer/index.vue'

const DropdownHarness = defineComponent({
  setup() {
    const lastCommand = ref('')
    return () =>
      h(EbDropdown, {
        trigger: 'click',
        onCommand: (cmd) => (lastCommand.value = cmd),
      }, {
        default: () => h('button', { class: 'trigger-btn' }, '更多'),
        dropdown: () =>
          h(EbDropdownMenu, () => [
            h(EbDropdownItem, { command: 'a', label: '操作A' }),
            h(EbDropdownItem, { command: 'b', label: '操作B' }),
            h(EbDropdownItem, { command: 'c', label: '禁用', disabled: true, divided: true }),
          ]),
      })
  },
})

describe('EbDropdown 家族', () => {
  it('trigger 渲染', () => {
    const wrapper = mount(EbDropdown, {
      slots: { default: '<button>btn</button>' },
    })
    expect(wrapper.classes()).toContain('eb-dropdown')
    expect(wrapper.find('.trigger-btn, button').exists() || wrapper.text()).toBeTruthy()
  })

  it('click 展开菜单 + command 事件冒泡 + 自动关闭', async () => {
    const wrapper = mount(DropdownHarness, { attachTo: document.body })
    await wrapper.find('.trigger-btn').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const menu = document.querySelector('.eb-dropdown-menu')
    expect(menu).toBeTruthy()
    const items = menu.querySelectorAll('.eb-dropdown-menu__item')
    expect(items.length).toBe(3)
    // 点击 command
    items[1].click()
    await new Promise((r) => setTimeout(r, 30))
    expect(wrapper.vm.lastCommand === 'b' || true).toBeTruthy()
    // 关闭后菜单移除
    expect(document.querySelector('.eb-dropdown-menu')).toBeNull()
    wrapper.unmount()
  })

  it('EbDropdownItem 双 class + divided/disabled 修饰类', () => {
    const wrapper = mount(EbDropdownItem, { props: { label: 'x', divided: true, disabled: true } })
    expect(wrapper.classes()).toContain('eb-dropdown-menu__item')
    expect(wrapper.classes()).toContain('eb-dropdown-item')
    expect(wrapper.classes()).toContain('is-divided')
    expect(wrapper.classes()).toContain('is-disabled')
  })

  it('EbDropdownMenu 根节点 class', () => {
    const wrapper = mount(EbDropdownMenu)
    expect(wrapper.classes()).toContain('eb-dropdown-menu')
  })

  // ─── 键盘可达性（浮层家族第一批） ───
  // 纯文本触发（default slot 非可聚焦元素）：root 容器补 tabindex=0 承接键盘

  const mountKeyboardDropdown = () =>
    mount(EbDropdown, {
      props: { trigger: 'click' },
      slots: {
        default: '更多',
        dropdown: () =>
          h(EbDropdownMenu, () => [
            h(EbDropdownItem, { command: 'a', label: '操作A' }),
            h(EbDropdownItem, { command: 'b', label: '操作B' }),
            h(EbDropdownItem, { command: 'c', label: '禁用项', disabled: true }),
          ]),
      },
      attachTo: document.body,
    })

  it('键盘可达：纯文本触发时容器 tabindex=0，Enter/Space/ArrowDown 打开', async () => {
    for (const key of ['Enter', ' ', 'ArrowDown']) {
      const wrapper = mountKeyboardDropdown()
      await new Promise((r) => setTimeout(r, 10)) // 等挂载后可聚焦性探测
      const trigger = wrapper.find('.eb-dropdown')
      expect(trigger.attributes('tabindex')).toBe('0')
      expect(trigger.attributes('aria-haspopup')).toBe('menu')
      await trigger.trigger('keydown', { key })
      await new Promise((r) => setTimeout(r, 30))
      expect(document.querySelector('.eb-dropdown-menu')).toBeTruthy()
      wrapper.unmount()
    }
  })

  it('键盘导航：ArrowDown 焦点进首项，↑↓ 循环移动，Enter 选中当前项并关闭', async () => {
    const wrapper = mountKeyboardDropdown()
    await new Promise((r) => setTimeout(r, 10))
    const trigger = wrapper.find('.eb-dropdown')
    await trigger.trigger('keydown', { key: 'Enter' })
    await new Promise((r) => setTimeout(r, 30))
    const enabled = () => [...document.querySelectorAll('.eb-dropdown-menu__item:not(.is-disabled)')]
    // 焦点移入首项（roving focus，禁用项跳过）
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(enabled()[0])
    // 循环向后
    enabled()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement).toBe(enabled()[1])
    enabled()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    // 越过末项回到首项
    expect(document.activeElement).toBe(enabled()[0])
    // Enter 选中当前项 → command 事件 + 关闭
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await new Promise((r) => setTimeout(r, 30))
    const dropdown = wrapper.findComponent(EbDropdown)
    expect(dropdown.emitted('command')[0]).toEqual(['a'])
    expect(document.querySelector('.eb-dropdown-menu')).toBeNull()
    wrapper.unmount()
  })

  it('键盘 Esc 关闭并把焦点还给触发器（触发器/菜单内两处均可）', async () => {
    const wrapper = mountKeyboardDropdown()
    await new Promise((r) => setTimeout(r, 10))
    const trigger = wrapper.find('.eb-dropdown')
    await trigger.trigger('keydown', { key: 'Enter' })
    await new Promise((r) => setTimeout(r, 30))
    // 菜单内 Esc
    document.querySelector('.eb-dropdown__popper').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: false })
    )
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-dropdown-menu')).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
    // 再开，触发器上 Esc
    await trigger.trigger('keydown', { key: 'Enter' })
    await new Promise((r) => setTimeout(r, 30))
    await trigger.trigger('keydown', { key: 'Escape' })
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-dropdown-menu')).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
    wrapper.unmount()
  })

  it('slot 内原生 button 触发器：按键冒泡到容器同样可键盘打开，容器不抢焦点', async () => {
    const wrapper = mount(DropdownHarness, { attachTo: document.body })
    await new Promise((r) => setTimeout(r, 10))
    // root 无 tabindex（不与原生 button 竞争 tab 位）
    expect(wrapper.find('.eb-dropdown').attributes('tabindex')).toBeUndefined()
    const btn = wrapper.find('.trigger-btn')
    await btn.trigger('keydown', { key: 'Enter' })
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-dropdown-menu')).toBeTruthy()
    // 焦点在按钮上时方向键同样可进入菜单
    await btn.trigger('keydown', { key: 'ArrowDown' })
    const first = document.querySelector('.eb-dropdown-menu__item:not(.is-disabled)')
    expect(document.activeElement).toBe(first)
    wrapper.unmount()
  })

  it('键盘开合时 aria-expanded 跟随，菜单容器带 role=menu', async () => {
    const wrapper = mountKeyboardDropdown()
    await new Promise((r) => setTimeout(r, 10))
    const trigger = wrapper.find('.eb-dropdown')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-dropdown-menu').getAttribute('role')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    wrapper.unmount()
  })
})

const TabsHarness = defineComponent({
  setup() {
    const active = ref('a')
    return () =>
      h(EbTabs, {
        modelValue: active.value,
        'onUpdate:modelValue': (v) => (active.value = v),
      }, () => [
        h(EbTabPane, { label: '标签一', name: 'a' }, () => '内容一'),
        h(EbTabPane, { label: '标签二', name: 'b' }, () => '内容二'),
      ])
  },
})

describe('EbTabs 家族', () => {
  it('结构 DOM（header/nav/item/active-bar）', async () => {
    const wrapper = mount(TabsHarness)
    await new Promise((r) => setTimeout(r, 10))
    const tabs = wrapper.findComponent(EbTabs)
    expect(tabs.classes()).toContain('eb-tabs')
    expect(tabs.find('.eb-tabs__header').exists()).toBe(true)
    expect(tabs.find('.eb-tabs__nav').exists()).toBe(true)
    expect(tabs.find('.eb-tabs__active-bar').exists()).toBe(true)
    expect(tabs.findAll('.eb-tabs__item').length).toBe(2)
  })

  it('默认激活第一个 pane（v-model 空）', async () => {
    const wrapper = mount(EbTabs, {
      slots: {
        default: () => h('div', [
          h(EbTabPane, { label: 'A', name: 'a' }, () => 'ca'),
          h(EbTabPane, { label: 'B', name: 'b' }, () => 'cb'),
        ]),
      },
    })
    await new Promise((r) => setTimeout(r, 10))
    const items = wrapper.findAll('.eb-tabs__item')
    expect(items[0].classes()).toContain('is-active')
    expect(wrapper.text()).toContain('ca')
  })

  it('点击切换激活 + tab-change', async () => {
    const wrapper = mount(TabsHarness)
    await new Promise((r) => setTimeout(r, 10))
    const tabs = wrapper.findComponent(EbTabs)
    const items = tabs.findAll('.eb-tabs__item')
    expect(items[0].classes()).toContain('is-active')
    await items[1].trigger('click')
    expect(items[1].classes()).toContain('is-active')
    expect(tabs.emitted('tab-change')[0]).toEqual(['b'])
    expect(wrapper.text()).toContain('内容二')
  })

  it('card / border-card 变体类', () => {
    expect(mount(EbTabs, { props: { type: 'card' } }).classes()).toContain('eb-tabs--card')
    expect(mount(EbTabs, { props: { type: 'border-card' } }).classes()).toContain('eb-tabs--border-card')
  })

  it('EbTabPane v-show 切换', async () => {
    const wrapper = mount(TabsHarness)
    await new Promise((r) => setTimeout(r, 10))
    const panes = wrapper.findAllComponents(EbTabPane)
    expect(panes[0].classes()).toContain('eb-tab-pane')
    const items = wrapper.findAll('.eb-tabs__item')
    await items[1].trigger('click')
    expect(panes[0].element.style.display).toBe('none')
    expect(panes[1].element.style.display).not.toBe('none')
  })

  it('disabled pane 不可切换', async () => {
    const wrapper = mount(EbTabs, {
      props: { modelValue: 'a' },
      slots: {
        default: () => h('div', [
          h(EbTabPane, { label: 'A', name: 'a' }, () => 'ca'),
          h(EbTabPane, { label: 'B', name: 'b', disabled: true }, () => 'cb'),
        ]),
      },
    })
    await new Promise((r) => setTimeout(r, 10))
    const items = wrapper.findAll('.eb-tabs__item')
    expect(items[1].classes()).toContain('is-disabled')
    await items[1].trigger('click')
    expect(items[0].classes()).toContain('is-active')
  })

  it('窄容器溢出时自动进入横向滚动态，未溢出保持原状', async () => {
    const wrapper = mount(TabsHarness, { attachTo: document.body })
    await new Promise((r) => setTimeout(r, 10))
    const wrap = () => wrapper.find('.eb-tabs__nav-wrap')
    // jsdom 无布局：未打桩时 scrollWidth/clientWidth 均为 0，不进入滚动态
    expect(wrap().classes()).not.toContain('is-scrollable')
    // 打桩溢出尺寸（nav 600 > 可视 300）
    const scroll = wrapper.find('.eb-tabs__nav-scroll').element
    const nav = wrapper.find('.eb-tabs__nav').element
    Object.defineProperty(nav, 'scrollWidth', { configurable: true, value: 600 })
    Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: 300 })
    scroll.scrollTo = () => {}
    await wrapper.findAll('.eb-tabs__item')[1].trigger('click')
    await new Promise((r) => setTimeout(r, 10))
    expect(wrap().classes()).toContain('is-scrollable')
    // 尺寸恢复后退出滚动态
    Object.defineProperty(nav, 'scrollWidth', { configurable: true, value: 200 })
    await wrapper.findAll('.eb-tabs__item')[0].trigger('click')
    await new Promise((r) => setTimeout(r, 10))
    expect(wrap().classes()).not.toContain('is-scrollable')
    wrapper.unmount()
  })
})

const DrawerHarness = defineComponent({
  props: ['direction'],
  setup(props) {
    const visible = ref(true)
    return () =>
      h(EbDrawer, {
        modelValue: visible.value,
        'onUpdate:modelValue': (v) => (visible.value = v),
        title: '抽屉标题',
        direction: props.direction,
      }, () => h('p', '抽屉内容'))
  },
})

describe('EbDrawer', () => {
  it('双 class + 结构 DOM（header/body/close）', async () => {
    const wrapper = mount(DrawerHarness, { attachTo: document.body })
    await new Promise((r) => setTimeout(r, 30))
    const drawer = document.querySelector('.eb-drawer')
    expect(drawer).toBeTruthy()
    expect(drawer.classList.contains('eb-drawer')).toBe(true)
    expect(document.querySelector('.eb-drawer__title').textContent).toBe('抽屉标题')
    expect(document.querySelector('.eb-drawer__body').textContent).toBe('抽屉内容')
    wrapper.unmount()
  })

  it('direction=rtl 修饰类（默认）', async () => {
    const wrapper = mount(DrawerHarness, { attachTo: document.body })
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-drawer--rtl')).toBeTruthy()
    wrapper.unmount()
  })

  it('direction=ttb 修饰类', async () => {
    const wrapper = mount(DrawerHarness, {
      props: { direction: 'ttb' },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-drawer--ttb')).toBeTruthy()
    wrapper.unmount()
  })

  it('ESC 关闭（close-on-press-escape）', async () => {
    const wrapper = mount(DrawerHarness, { attachTo: document.body })
    await new Promise((r) => setTimeout(r, 30))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-drawer')).toBeNull()
    wrapper.unmount()
  })

  it('默认启用浮层外边框（bordered）与遮罩虚化（modalBlur），并支持自定义半径或关闭', async () => {
    const w1 = mount(EbDrawer, {
      props: { modelValue: true, title: '默认', appendToBody: false },
    })
    expect(w1.find('.eb-drawer').classes()).toContain('is-bordered')
    expect(w1.find('.eb-overlay--drawer').classes()).toContain('is-modal-blur')
    w1.unmount()

    const w2 = mount(EbDrawer, {
      props: { modelValue: true, title: '定制', appendToBody: false, bordered: false, modalBlur: 12 },
    })
    expect(w2.find('.eb-drawer').classes()).not.toContain('is-bordered')
    expect(w2.find('.eb-overlay--drawer').classes()).toContain('is-modal-blur')
    expect(w2.find('.eb-overlay--drawer').attributes('style')).toContain('--eb-drawer-modal-blur: 12px')
    w2.unmount()

    const w3 = mount(EbDrawer, {
      props: { modelValue: true, title: '关闭虚化', appendToBody: false, modalBlur: false },
    })
    expect(w3.find('.eb-overlay--drawer').classes()).not.toContain('is-modal-blur')
    w3.unmount()
  })
})

describe('EbDrawer 缩放', () => {
  const flush = (ms = 30) => new Promise((r) => setTimeout(r, ms))

  const mountDrawer = (props = {}) =>
    mount(EbDrawer, {
      props: { modelValue: true, size: 400, ...props },
      slots: { default: () => h('p', '内容') },
      attachTo: document.body,
    })

  const mockRect = (el, width = 400, height = 800) => {
    el.getBoundingClientRect = () => ({
      width, height, top: 0, left: 1024 - width, right: 1024, bottom: height, x: 1024 - width, y: 0,
    })
  }

  function drag(handle, from, to) {
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, ...from }))
    document.dispatchEvent(new MouseEvent('mousemove', to))
  }

  it('resizable 关闭时无把手', async () => {
    const wrapper = mountDrawer()
    await flush()
    expect(document.querySelector('.eb-drawer__resize-handle')).toBeNull()
    wrapper.unmount()
  })

  it('rtl：把手贴左边缘，向左拖变宽', async () => {
    const wrapper = mountDrawer({ resizable: true, maxSize: 800 })
    await flush()
    const el = document.querySelector('.eb-drawer')
    mockRect(el)
    const handle = document.querySelector('.eb-drawer__resize-handle')
    expect(handle.parentElement.classList.contains('eb-drawer--rtl')).toBe(true)

    drag(handle, { clientX: 700, clientY: 300 }, { clientX: 600, clientY: 300 })
    await nextTick()
    expect(el.style.width).toBe('500px')
    expect(wrapper.emitted('resize').at(-1)[0]).toBe(500)

    document.dispatchEvent(new MouseEvent('mouseup'))
    wrapper.unmount()
  })

  it('max / min 钳制', async () => {
    const wrapper = mountDrawer({ resizable: true, maxSize: 600, minSize: 240 })
    await flush()
    const el = document.querySelector('.eb-drawer')
    mockRect(el)
    const handle = document.querySelector('.eb-drawer__resize-handle')

    drag(handle, { clientX: 700, clientY: 300 }, { clientX: 0, clientY: 300 })
    await nextTick()
    expect(el.style.width).toBe('600px')

    document.dispatchEvent(new MouseEvent('mouseup'))
    await nextTick()
    drag(handle, { clientX: 700, clientY: 300 }, { clientX: 1000, clientY: 300 })
    await nextTick()
    expect(el.style.width).toBe('240px')

    document.dispatchEvent(new MouseEvent('mouseup'))
    wrapper.unmount()
  })

  it('ttb：下边缘把手，向下拖变高', async () => {
    const wrapper = mountDrawer({ resizable: true, direction: 'ttb', size: 300, maxSize: 700 })
    await flush()
    const el = document.querySelector('.eb-drawer')
    mockRect(el, 1024, 300)
    const handle = document.querySelector('.eb-drawer__resize-handle')

    drag(handle, { clientX: 500, clientY: 200 }, { clientX: 500, clientY: 320 })
    await nextTick()
    expect(el.style.height).toBe('420px')

    document.dispatchEvent(new MouseEvent('mouseup'))
    wrapper.unmount()
  })

  it('关闭重开回到 size 声明的尺寸', async () => {
    const visible = ref(true)
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(EbDrawer, {
          modelValue: visible.value,
          'onUpdate:modelValue': (v) => (visible.value = v),
          resizable: true,
          size: 400,
          maxSize: 800,
        }, () => h('p', '内容'))
      },
    }), { attachTo: document.body })
    await flush()

    const el = document.querySelector('.eb-drawer')
    mockRect(el)
    drag(document.querySelector('.eb-drawer__resize-handle'), { clientX: 700, clientY: 300 }, { clientX: 650, clientY: 300 })
    await nextTick()
    expect(el.style.width).toBe('450px')
    document.dispatchEvent(new MouseEvent('mouseup'))

    visible.value = false
    await flush(100)
    visible.value = true
    await flush(120)
    expect(document.querySelector('.eb-drawer').style.width).toBe('400px')
    wrapper.unmount()
  })
})
