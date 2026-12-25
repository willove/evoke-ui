import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
import EbDatePicker from '../src/components/date-picker/index.vue'
import EbTimePicker from '../src/components/time-picker/index.vue'
import EbTimeSelect from '../src/components/time-select/index.vue'
import EbCascader from '../src/components/cascader/index.vue'
import EbTreeSelect from '../src/components/tree-select/index.vue'
import EbColorPicker from '../src/components/color-picker/index.vue'
import EbAutoComplete from '../src/components/auto-complete/index.vue'
import EbMention from '../src/components/mention/index.vue'
import EbPopper from '../src/components/popper/index.vue'
import EbMenu from '../src/components/menu/index.vue'
import EbSubMenu from '../src/components/menu/sub-menu.vue'
import EbMenuItem from '../src/components/menu/item.vue'
import EbImageViewer from '../src/components/image-viewer/index.vue'
import { EbMessage } from '../src/components/message'
import { EbNotify } from '../src/components/notify'
import { EbLoading, createLoadingDirective } from '../src/components/loading'
import { closeAllOverlays } from '../src/composables/usePopperStack'

const wrappers: Array<{ unmount: () => void }> = []
const loadingHandles: Array<{ close: () => void }> = []

function track<T extends { unmount: () => void }>(w: T): T {
  wrappers.push(w)
  return w
}

function trackLoading<T extends { close: () => void }>(h: T): T {
  loadingHandles.push(h)
  return h
}

afterEach(async () => {
  for (const w of wrappers.splice(0)) {
    try {
      w.unmount()
    } catch {
      /* ignore */
    }
  }
  try {
    EbMessage.close()
    EbNotify.close()
  } catch {
    /* ignore */
  }
  for (const h of loadingHandles.splice(0)) {
    try {
      h.close()
    } catch {
      /* ignore */
    }
  }
  closeAllOverlays()
  await new Promise((r) => setTimeout(r, 260))
  document.body.replaceChildren()
  await nextTick()
})

async function flush(ms = 50): Promise<void> {
  await nextTick()
  await new Promise((r) => setTimeout(r, ms))
  await nextTick()
}

async function waitFor(cond: () => boolean, timeout = 2000): Promise<void> {
  const start = Date.now()
  while (!cond()) {
    if (Date.now() - start > timeout) {
      throw new Error('waitFor 超时')
    }
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
  }
}

function pressEscape(target?: Element | Document): KeyboardEvent {
  const el = target ?? document.activeElement ?? document.body
  const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  el.dispatchEvent(e)
  return e
}

function dispatchPointerDown(target: Element | Document): void {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
}

describe('自绘弹层 Esc 栈仲裁（registerOverlayLayer / D2）', () => {
  it('DatePicker 打开后按一次 Esc 只关闭面板，不触发外层 Esc 监听，且 aria/data-state 合规', async () => {
    const bodyEscSpy = vi.fn()
    document.body.addEventListener('keydown', bodyEscSpy)

    const wrapper = track(mount(EbDatePicker, {
      props: { modelValue: '2026-12-01', valueFormat: 'YYYY-MM-DD' },
      attachTo: document.body,
    }))

    expect(wrapper.find('.eb-date-editor').attributes('data-state')).toBe('closed')
    await wrapper.find('.eb-input__wrapper').trigger('click')
    await flush()

    expect(document.body.querySelector('.eb-picker__popper')).toBeTruthy()
    expect(wrapper.find('.eb-date-editor').attributes('data-state')).toBe('open')
    expect(wrapper.find('input').attributes('aria-expanded')).toBe('true')
    const dialog = document.body.querySelector('.eb-picker-panel[role="dialog"]')
    expect(dialog).toBeTruthy()
    expect(dialog?.getAttribute('aria-modal')).not.toBe('true')

    const input = wrapper.find('input').element as HTMLInputElement
    input.focus()
    const escEvent = pressEscape(input)
    await flush(80)

    expect(escEvent.defaultPrevented).toBe(true)
    expect(bodyEscSpy).not.toHaveBeenCalled()
    expect(wrapper.find('.eb-date-editor').attributes('data-state')).toBe('closed')
    expect(wrapper.find('input').attributes('aria-expanded')).toBe('false')
    expect(document.body.querySelector('.eb-picker__popper')).toBeNull()

    // 弹层关闭后栈已注销：再按 Esc 正常冒泡到外层监听，不泄漏拦截
    const afterEsc = pressEscape(document.body)
    await flush(20)
    expect(bodyEscSpy).toHaveBeenCalledTimes(1)
    expect(afterEsc.defaultPrevented).toBe(false)
    document.body.removeEventListener('keydown', bodyEscSpy)
  })

  it('DatePicker + TimeSelect 两个非 Reka 弹层叠加：Esc 从栈顶逐个关闭且不冒泡，关闭后无泄漏', async () => {
    const Host = defineComponent({
      components: { EbDatePicker, EbTimeSelect },
      template: `
        <div>
          <EbDatePicker class="dp" model-value="2026-12-01" value-format="YYYY-MM-DD" />
          <EbTimeSelect class="ts" model-value="10:00" />
        </div>
      `,
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const bodyEscSpy = vi.fn()
    document.body.addEventListener('keydown', bodyEscSpy)

    const dpRoot = wrapper.find('.eb-date-editor:not(.eb-time-select)')
    const tsRoot = wrapper.find('.eb-time-select')

    await dpRoot.find('.eb-input__wrapper').trigger('click')
    await flush()
    await tsRoot.find('.eb-input__wrapper').trigger('click')
    await flush()

    expect(document.body.querySelector('.eb-picker__popper')).toBeTruthy()
    expect(document.body.querySelector('.eb-time-select-dropdown')).toBeTruthy()
    expect(tsRoot.attributes('data-state')).toBe('open')
    expect(document.body.querySelector('.eb-time-select-dropdown[role="listbox"]')).toBeTruthy()
    expect(document.body.querySelectorAll('.eb-time-select-dropdown [role="option"]').length).toBeGreaterThan(0)

    const tsInput = tsRoot.find('input').element as HTMLInputElement
    tsInput.focus()

    // 第一次 Esc：只关栈顶 TimeSelect，DatePicker 保持打开，外层收不到 Esc
    pressEscape(tsInput)
    await flush(80)
    expect(tsRoot.attributes('data-state')).toBe('closed')
    expect(dpRoot.attributes('data-state')).toBe('open')
    expect(document.body.querySelector('.eb-picker__popper')).toBeTruthy()
    expect(document.body.querySelector('.eb-time-select-dropdown')).toBeNull()
    expect(bodyEscSpy).not.toHaveBeenCalled()

    // 第二次 Esc：关闭 DatePicker
    pressEscape(document.activeElement ?? document.body)
    await flush(80)
    expect(dpRoot.attributes('data-state')).toBe('closed')
    expect(document.body.querySelector('.eb-picker__popper')).toBeNull()
    expect(bodyEscSpy).not.toHaveBeenCalled()

    // 第三次 Esc：两层均已注销，事件正常送达外层且未被 preventDefault
    pressEscape(document.body)
    await flush(20)
    expect(bodyEscSpy).toHaveBeenCalledTimes(1)
    document.body.removeEventListener('keydown', bodyEscSpy)
  })

  it('多个自绘弹层叠加时：点击上层浮层不误关下层；点击空白处只关栈顶', async () => {
    const Host = defineComponent({
      components: { EbDatePicker, EbTimeSelect },
      template: `
        <div>
          <EbDatePicker class="dp" />
          <EbTimeSelect class="ts" />
        </div>
      `,
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const dpRoot = wrapper.find('.eb-date-editor:not(.eb-time-select)')
    const tsRoot = wrapper.find('.eb-time-select')

    await dpRoot.find('.eb-input__wrapper').trigger('click')
    await flush()
    await tsRoot.find('.eb-input__wrapper').trigger('click')
    await flush()

    // 点击上层 TimeSelect 下拉内部（pointerdown）：下层 DatePicker 不应被 clickoutside 误关
    const tsDropdown = document.body.querySelector('.eb-time-select-dropdown')!
    dispatchPointerDown(tsDropdown.querySelector('.eb-time-select__item') || tsDropdown)
    await flush(30)
    expect(tsRoot.attributes('data-state')).toBe('open')
    expect(dpRoot.attributes('data-state')).toBe('open')

    // 点击所有弹层之外的空白处：只关闭栈顶 TimeSelect，下层 DatePicker 保持打开
    dispatchPointerDown(document.body)
    await flush(60)
    expect(tsRoot.attributes('data-state')).toBe('closed')
    expect(dpRoot.attributes('data-state')).toBe('open')

    // 再点一次空白处：DatePicker 关闭
    dispatchPointerDown(document.body)
    await flush(60)
    expect(dpRoot.attributes('data-state')).toBe('closed')
  })

  it('TimePicker / EbPopper / ImageViewer 弹层 Esc 接入层栈且不穿透外层', async () => {
    const bodyEscSpy = vi.fn()
    document.body.addEventListener('keydown', bodyEscSpy)

    // TimePicker
    const tp = track(mount(EbTimePicker, { attachTo: document.body }))
    await tp.find('.eb-input__wrapper').trigger('click')
    await flush()
    expect(tp.find('.eb-time-picker').attributes('data-state')).toBe('open')
    expect(document.body.querySelector('.eb-time-picker__popper')).toBeTruthy()
    pressEscape(document.activeElement ?? document.body)
    await flush(80)
    expect(tp.find('.eb-time-picker').attributes('data-state')).toBe('closed')
    expect(bodyEscSpy).not.toHaveBeenCalled()
    tp.unmount()

    // EbPopper manual 模式
    const popVisible = ref(false)
    const popHost = track(mount(defineComponent({
      components: { EbPopper },
      setup() {
        return { popVisible }
      },
      template: `
        <EbPopper :visible="popVisible" trigger="manual" content-role="dialog" @hide="popVisible = false">
          <button class="pop-btn" type="button">触发</button>
          <div class="pop-content">浮层内容</div>
        </EbPopper>
      `,
    }), { attachTo: document.body }))
    void popHost
    popVisible.value = true
    await flush(60)
    expect(document.body.querySelector('.pop-content')).toBeTruthy()
    expect(document.body.querySelector('.eb-popper-trigger')?.getAttribute('data-state')).toBe('open')
    pressEscape(document.body)
    await flush(80)
    expect(popVisible.value).toBe(false)
    expect(document.body.querySelector('.pop-content')).toBeNull()
    expect(document.body.querySelector('.eb-popper-trigger')?.getAttribute('data-state')).toBe('closed')
    expect(bodyEscSpy).not.toHaveBeenCalled()

    // ImageViewer（模态，aria-modal=true 合理；Esc 只关预览不冒泡）
    const ivVisible = ref(true)
    const ivHost = track(mount(defineComponent({
      components: { EbImageViewer },
      setup() {
        return { ivVisible }
      },
      template: `<EbImageViewer v-model="ivVisible" :url-list="['https://example.com/a.png']" />`,
    }), { attachTo: document.body }))
    await flush(60)
    const viewerEl = document.body.querySelector('.eb-image-viewer__wrapper')
    expect(viewerEl).toBeTruthy()
    pressEscape(viewerEl || document.body)
    await flush(80)
    expect(ivVisible.value).toBe(false)
    expect(bodyEscSpy).not.toHaveBeenCalled()
    document.body.removeEventListener('keydown', bodyEscSpy)
  })

  it('浮出 SubMenu 打开时注册进层栈并带 data-state，Esc 收起且不穿透', async () => {
    const bodyEscSpy = vi.fn()
    document.body.addEventListener('keydown', bodyEscSpy)

    const Host = defineComponent({
      components: { EbMenu, EbSubMenu, EbMenuItem },
      template: `
        <EbMenu mode="horizontal" menu-trigger="click" default-active="nav-1">
          <EbSubMenu index="nav" title="导航">
            <EbMenuItem index="nav-1">子项一</EbMenuItem>
          </EbSubMenu>
        </EbMenu>
      `,
    })
    const host = track(mount(Host, { attachTo: document.body }))
    await host.find('.eb-sub-menu__title').trigger('click')
    await flush(50)
    expect(host.find('.eb-sub-menu').attributes('data-state')).toBe('open')
    expect(document.body.querySelector('.eb-menu--popper[role="menu"]')).toBeTruthy()

    pressEscape(document.activeElement ?? document.body)
    await flush(60)
    expect(host.find('.eb-sub-menu').attributes('data-state')).toBe('closed')
    expect(bodyEscSpy).not.toHaveBeenCalled()
    expect(document.body.querySelector('.eb-menu--popper [aria-current="page"], .eb-menu-item[aria-current="page"]')).toBeTruthy()
    document.body.removeEventListener('keydown', bodyEscSpy)
  })

  it('ImageViewer closeOnPressEscape=false 时 Esc 被层栈拦截但不关闭预览', async () => {
    const bodyEscSpy = vi.fn()
    document.body.addEventListener('keydown', bodyEscSpy)
    const wrapper = track(mount(EbImageViewer, {
      props: { modelValue: true, urlList: ['https://example.com/a.png'], closeOnPressEscape: false },
      attachTo: document.body,
    }))
    await flush(40)
    expect(document.body.querySelector('.eb-image-viewer__wrapper')).toBeTruthy()
    pressEscape(document.body.querySelector('.eb-image-viewer__wrapper') || document.body)
    await flush(40)
    expect(document.body.querySelector('.eb-image-viewer__wrapper')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect(bodyEscSpy).not.toHaveBeenCalled()
    document.body.removeEventListener('keydown', bodyEscSpy)
  })
})

describe('选择器基本交互与 ARIA（D1/D3/D4）', () => {
  it('TreeSelect 展开并点选树节点更新 v-model', async () => {
    const treeData = [
      { value: '1', label: '父节点', children: [{ value: '1-1', label: '子节点A' }] },
      { value: '2', label: '叶子B' },
    ]
    const val = ref<string | undefined>(undefined)
    const Host = defineComponent({
      components: { EbTreeSelect },
      setup() {
        return { val, treeData }
      },
      template: `<EbTreeSelect v-model="val" :data="treeData" default-expand-all />`,
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await flush()

    expect(wrapper.find('.eb-tree-select').attributes('data-state')).toBe('closed')
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await flush()
    expect(wrapper.find('.eb-tree-select').attributes('data-state')).toBe('open')
    expect(document.body.querySelector('.eb-tree-select__popper [role="tree"]')).toBeTruthy()

    const node = document.body.querySelector('.eb-tree-select__popper .eb-tree-node[data-key="2"]') as HTMLElement
    expect(node).toBeTruthy()
    node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await flush()

    expect(val.value).toBe('2')
    expect(wrapper.find('.eb-tree-select').attributes('data-state')).toBe('closed')
  })

  it('Cascader 逐级点击选中更新 v-model，菜单带 menu/menuitem 语义', async () => {
    const options = [
      { value: 'zj', label: '浙江', children: [{ value: 'hz', label: '杭州' }, { value: 'nb', label: '宁波' }] },
      { value: 'js', label: '江苏', children: [{ value: 'nj', label: '南京' }] },
    ]
    const val = ref<string[] | null>(null)
    const Host = defineComponent({
      components: { EbCascader },
      setup() {
        return { val, options }
      },
      template: `<EbCascader v-model="val" :options="options" />`,
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await flush()

    expect(wrapper.find('.eb-cascader').attributes('data-state')).toBe('closed')
    await wrapper.find('.eb-cascader .eb-input__wrapper').trigger('click')
    await flush()
    expect(wrapper.find('.eb-cascader').attributes('data-state')).toBe('open')

    const findNodeByText = (text: string) =>
      Array.from(document.body.querySelectorAll<HTMLElement>('.eb-cascader__dropdown .eb-cascader-node'))
        .find((el) => el.textContent?.trim() === text)!

    const parentNode = findNodeByText('浙江')
    expect(parentNode.getAttribute('role')).toBe('menuitem')
    expect(document.body.querySelector('.eb-cascader__dropdown .eb-cascader-menu__list')?.getAttribute('role')).toBe('menu')
    parentNode.click()
    await flush()

    findNodeByText('杭州').click()
    await flush()

    expect(val.value).toEqual(['zj', 'hz'])
    expect(wrapper.find('.eb-cascader').attributes('data-state')).toBe('closed')
  })

  it('ColorPicker 面板开关、预设色变更与非模态 aria-modal', async () => {
    const color = ref('#000000')
    const Host = defineComponent({
      components: { EbColorPicker },
      setup() {
        return { color, presets: ['#ff0000', '#00ff00'] }
      },
      template: `<EbColorPicker v-model="color" :predefine="presets" />`,
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await flush()

    expect(wrapper.find('.eb-color-picker').attributes('data-state')).toBe('closed')
    await wrapper.find('.eb-color-picker__trigger').trigger('click')
    await flush(60)

    const panel = document.body.querySelector('.eb-color-picker__panel')!
    expect(panel).toBeTruthy()
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(panel.getAttribute('aria-modal')).toBeNull()
    expect(wrapper.find('.eb-color-picker').attributes('data-state')).toBe('open')

    const presetBtn = document.body.querySelector<HTMLElement>('[aria-label="预设色 #00ff00"]')!
    expect(presetBtn).toBeTruthy()
    presetBtn.click()
    await flush(30)
    expect(color.value).toBe('#00ff00')

    // Esc 关闭面板
    pressEscape(document.activeElement ?? document.body)
    await flush(80)
    expect(wrapper.find('.eb-color-picker').attributes('data-state')).toBe('closed')
    expect(document.body.querySelector('.eb-color-picker__panel')).toBeNull()

    // 再次打开后点击触发器关闭
    await wrapper.find('.eb-color-picker__trigger').trigger('click')
    await flush(60)
    expect(document.body.querySelector('.eb-color-picker__panel')).toBeTruthy()
    await wrapper.find('.eb-color-picker__trigger').trigger('click')
    await flush(80)
    expect(document.body.querySelector('.eb-color-picker__panel')).toBeNull()
  })

  it('AutoComplete 输入联想列表打开、Esc 关闭与选中回填', async () => {
    const text = ref('')
    const Host = defineComponent({
      components: { EbAutoComplete },
      setup() {
        return { text, items: ['apple', 'application', 'banana'] }
      },
      template: `<EbAutoComplete v-model="text" :suggestions="items" :debounce="0" />`,
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))
    await flush()

    const inputEl = wrapper.find('input').element as HTMLInputElement
    inputEl.focus()
    inputEl.value = 'app'
    inputEl.dispatchEvent(new Event('input', { bubbles: true }))
    await flush(80)

    const menu = document.body.querySelector('.eb-autocomplete__menu')
    expect(menu).toBeTruthy()
    expect(menu?.getAttribute('role')).toBe('listbox')
    expect(menu?.getAttribute('data-state')).toBe('open')
    expect(document.body.querySelectorAll('.eb-autocomplete__option').length).toBe(2)

    // Esc 关闭联想浮层
    inputEl.focus()
    pressEscape(inputEl)
    await flush(80)
    expect(document.body.querySelector('.eb-autocomplete__menu')).toBeNull()

    // 重新联想并点选候选
    inputEl.value = 'app'
    inputEl.dispatchEvent(new Event('input', { bubbles: true }))
    await flush(80)
    expect(document.body.querySelector('.eb-autocomplete__menu')).toBeTruthy()
    const firstOption = document.body.querySelector<HTMLElement>('.eb-autocomplete__option')!
    expect(firstOption.getAttribute('role')).toBe('option')
    firstOption.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    await flush(80)
    expect(text.value).toBe('apple')
    expect(document.body.querySelector('.eb-autocomplete__menu')).toBeNull()
  })

  it('Mention 输入前缀打开候选面板并通过 Esc 关闭', async () => {
    const text = ref('')
    const Host = defineComponent({
      components: { EbMention },
      setup() {
        return { text }
      },
      template: `<EbMention v-model="text" :options="['alice', 'bob']" />`,
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))
    const ta = wrapper.find('textarea').element as HTMLTextAreaElement
    ta.focus()
    ta.value = '@'
    ta.setSelectionRange(1, 1)
    ta.dispatchEvent(new Event('input', { bubbles: true }))
    await flush(30)

    expect(wrapper.find('.eb-mention__panel[role="listbox"]').exists()).toBe(true)
    expect(wrapper.find('.eb-mention').attributes('data-state')).toBe('open')
    pressEscape(ta)
    await flush(30)
    expect(wrapper.find('.eb-mention__panel').exists()).toBe(false)
  })
})

describe('命令式服务在 jsdom 下的挂载与销毁', () => {
  it('EbMessage / EbMessage.success 挂载到 body 并可关闭销毁，无组件解析告警', async () => {
    const warnSpy = vi.spyOn(console, 'warn')
    const errSpy = vi.spyOn(console, 'error')
    try {
      const h1 = EbMessage('普通消息', { duration: 0 })
      const h2 = EbMessage.success('成功提示', { duration: 0 })
      await nextTick()

      const messages = document.body.querySelectorAll('.eb-message')
      expect(messages.length).toBe(2)
      expect(document.body.textContent).toContain('普通消息')
      expect(document.body.textContent).toContain('成功提示')
      expect(document.body.querySelectorAll('.eb-message--success').length).toBe(1)
      expect(document.body.querySelectorAll('.eb-message .eb-icon svg').length).toBeGreaterThan(0)
      expect(document.body.querySelector('.eb-message')?.getAttribute('role')).toBe('alert')

      h1.close()
      await waitFor(() => document.body.querySelectorAll('.eb-message').length === 1)
      h2.close()
      EbMessage.close()
      await waitFor(() =>
        document.body.querySelectorAll('.eb-message').length === 0 &&
        document.body.querySelectorAll('.eb-message-container').length === 0 &&
        EbMessage._instances.length === 0,
      )

      const vueWarns = warnSpy.mock.calls.filter((args) => String(args[0]).includes('[Vue warn]'))
      const vueErrs = errSpy.mock.calls.filter((args) => String(args[0]).includes('[Vue warn]'))
      expect(vueWarns).toEqual([])
      expect(vueErrs).toEqual([])
    } finally {
      warnSpy.mockRestore()
      errSpy.mockRestore()
    }
  })

  it('EbNotify / EbNotify.success 挂载与关闭后 DOM 和实例栈清理正确', async () => {
    const n1 = EbNotify({ title: '通知标题', message: '通知内容', duration: 0 })
    const n2 = EbNotify.success('成功标题', '成功内容', { duration: 0 })
    await nextTick()

    expect(document.body.querySelectorAll('.eb-notification').length).toBe(2)
    expect(document.body.textContent).toContain('通知标题')
    expect(document.body.textContent).toContain('成功内容')

    n1.close()
    await waitFor(() => document.body.querySelectorAll('.eb-notification').length === 1)
    n2.close()
    EbNotify.close()
    await waitFor(() =>
      document.body.querySelectorAll('.eb-notification').length === 0 &&
      Object.values(EbNotify._columns).every((list) => list.length === 0),
    )
  })

  it('EbLoading.service 挂载/关闭及 createLoadingDirective 指令生命周期正常', async () => {
    const l1 = trackLoading(EbLoading.service({ fullscreen: true, text: '加载中' }))
    await nextTick()
    expect(document.body.querySelector('.eb-loading-mask.is-fullscreen')).toBeTruthy()
    expect(document.body.textContent).toContain('加载中')

    // 全屏单例：第二次 service 替换前一个
    const l2 = trackLoading(EbLoading.service({ fullscreen: true, text: '第二次加载' }))
    await nextTick()
    expect(document.body.querySelectorAll('.eb-loading-mask').length).toBe(1)
    expect(document.body.textContent).toContain('第二次加载')

    l2.close()
    await flush(30)
    expect(document.body.querySelector('.eb-loading-mask')).toBeNull()
    void l1

    // v-loading 指令
    const flag = ref<unknown>({ text: '指令加载' })
    const Host = defineComponent({
      setup() {
        return { flag }
      },
      template: `<div class="loading-box" v-loading="flag">内容</div>`,
    })
    const wrapper = track(mount(Host, {
      global: { directives: { loading: createLoadingDirective() } },
      attachTo: document.body,
    }))
    await flush(30)
    const box = wrapper.find('.loading-box')
    expect(box.classes()).toContain('eb-loading-parent--relative')
    expect(box.find('.eb-loading-mask').exists()).toBe(true)
    expect(box.find('.eb-loading-text').text()).toBe('指令加载')

    flag.value = null
    await flush(60)
    expect(box.find('.eb-loading-mask').exists()).toBe(false)

    flag.value = { text: '再次加载' }
    await flush(60)
    expect(box.find('.eb-loading-mask').exists()).toBe(true)

    wrapper.unmount()
    wrappers.pop()
    await flush(30)
    expect(document.body.querySelector('.eb-loading-mask')).toBeNull()
  })
})
