import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, config } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, transformVNodeArgs } from 'vue'
import EbDialog from '../src/components/dialog/index.vue'
import { EbMessage } from '../src/components/message'

/** Dialog Harness：v-model 控制 */
const DialogHarness = defineComponent({
  props: ['dialogProps'],
  setup(props) {
    const visible = ref(true)
    return () =>
      h(EbDialog, {
        modelValue: visible.value,
        'onUpdate:modelValue': (v) => (visible.value = v),
        ...props.dialogProps,
      }, () => h('p', '内容'))
  },
})

describe('EbDialog', () => {
  it('双 class + 结构 DOM（overlay/header/body/footer）', async () => {
    const wrapper = mount(DialogHarness, {
      props: { dialogProps: { title: '标题' } },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r))
    const dialog = document.querySelector('.eb-dialog')
    expect(dialog).toBeTruthy()
    expect(dialog.classList.contains('eb-dialog')).toBe(true)
    expect(document.querySelector('.eb-dialog__header')).toBeTruthy()
    expect(document.querySelector('.eb-dialog__title').textContent).toBe('标题')
    expect(document.querySelector('.eb-dialog__body').textContent).toBe('内容')
    wrapper.unmount()
  })

  it('modelValue=false 时不渲染', () => {
    const wrapper = mount(EbDialog, {
      props: { modelValue: false, appendToBody: false },
    })
    expect(wrapper.find('.eb-dialog').exists()).toBe(false)
    wrapper.unmount()
  })

  it('点击关闭按钮 → update:modelValue(false) + close 事件', async () => {
    const wrapper = mount(DialogHarness, {
      props: { dialogProps: { title: 'T' } },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r))
    document.querySelector('.eb-dialog__headerbtn').click()
    await new Promise((r) => setTimeout(r))
    expect(document.querySelector('.eb-dialog')).toBeNull()
    wrapper.unmount()
  })

  it('点击遮罩关闭（close-on-click-modal 默认 true）', async () => {
    const wrapper = mount(DialogHarness, {
      props: { dialogProps: { title: 'T' } },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r))
    const overlay = document.querySelector('.eb-overlay')
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await new Promise((r) => setTimeout(r))
    expect(document.querySelector('.eb-dialog')).toBeNull()
    wrapper.unmount()
  })

  it('close-on-click-modal=false 时遮罩点击不关闭', async () => {
    const wrapper = mount(DialogHarness, {
      props: { dialogProps: { closeOnClickModal: false } },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r))
    document.querySelector('.eb-overlay').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await new Promise((r) => setTimeout(r))
    expect(document.querySelector('.eb-dialog')).toBeTruthy()
    wrapper.unmount()
  })

  it('ESC 关闭（close-on-press-escape 默认 true）', async () => {
    const wrapper = mount(DialogHarness, {
      props: { dialogProps: { title: 'T' } },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await new Promise((r) => setTimeout(r))
    expect(document.querySelector('.eb-dialog')).toBeNull()
    wrapper.unmount()
  })

  it('before-close 钩子可阻止关闭', async () => {
    const wrapper = mount(DialogHarness, {
      props: {
        dialogProps: {
          title: 'T',
          beforeClose: () => {
            /* 不调用 done → 阻止 */
          },
        },
      },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r))
    document.querySelector('.eb-dialog__headerbtn').click()
    await new Promise((r) => setTimeout(r))
    expect(document.querySelector('.eb-dialog')).toBeTruthy()
    wrapper.unmount()
  })

  it('footer 插槽渲染', async () => {
    const wrapper = mount(
      {
        setup() {
          const visible = ref(true)
          return () =>
            h(EbDialog, { modelValue: visible.value, appendToBody: false, 'onUpdate:modelValue': () => {} }, {
              default: () => h('p', 'body'),
              footer: () => h('span', 'footer-slot'),
            })
        },
      },
    )
    expect(wrapper.find('.eb-dialog__footer').text()).toBe('footer-slot')
    wrapper.unmount()
  })

  it('fullscreen 全屏类', () => {
    const wrapper = mount(EbDialog, {
      props: { modelValue: true, appendToBody: false, fullscreen: true },
    })
    expect(wrapper.find('.eb-dialog').classes()).toContain('is-fullscreen')
    wrapper.unmount()
  })

  it('draggable 关闭：不带 is-draggable，拖动无位移', async () => {
    const wrapper = mount(EbDialog, {
      props: { modelValue: true, title: '固定', appendToBody: false },
    })
    const dialog = wrapper.find('.eb-dialog').element
    expect(dialog.classList.contains('is-draggable')).toBe(false)

    const header = dialog.querySelector('.eb-dialog__header')
    header.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 300, clientY: 110 }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 350, clientY: 160 }))
    await nextTick()
    expect(dialog.getAttribute('style') || '').not.toContain('translate')
    wrapper.unmount()
  })

  it('draggable：按住 header 移动，style 跟随位移', async () => {
    const wrapper = mount(EbDialog, {
      props: { modelValue: true, title: '可拖', draggable: true, appendToBody: false },
    })
    const dialog = wrapper.find('.eb-dialog').element
    expect(dialog.classList.contains('is-draggable')).toBe(true)
    dialog.getBoundingClientRect = () => ({
      top: 100, left: 200, right: 720, bottom: 400, width: 520, height: 300, x: 200, y: 100,
    })

    const header = dialog.querySelector('.eb-dialog__header')
    header.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 300, clientY: 110 }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 350, clientY: 160 }))
    await nextTick()
    expect(dialog.getAttribute('style')).toContain('translate(50px, 50px)')

    document.dispatchEvent(new MouseEvent('mouseup'))
    await nextTick()
    expect(document.body.classList.contains('eb-dialog-dragging')).toBe(false)
    wrapper.unmount()
  })

  it('draggable：overflow=false 时顶部至少留 8px', async () => {
    const wrapper = mount(EbDialog, {
      props: { modelValue: true, draggable: true, appendToBody: false },
    })
    const dialog = wrapper.find('.eb-dialog').element
    dialog.getBoundingClientRect = () => ({
      top: 100, left: 200, right: 720, bottom: 400, width: 520, height: 300, x: 200, y: 100,
    })
    const header = dialog.querySelector('.eb-dialog__header')
    header.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 300, clientY: 110 }))
    // 向上拖出 500px：ny 被钳到 8 - 100 = -92
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 300, clientY: -390 }))
    await nextTick()
    expect(dialog.getAttribute('style')).toContain('translate(0px, -92px)')
    document.dispatchEvent(new MouseEvent('mouseup'))
    wrapper.unmount()
  })

  it('draggable：从关闭按钮按下不进入拖动', async () => {
    const wrapper = mount(EbDialog, {
      props: { modelValue: true, draggable: true, appendToBody: false },
    })
    const dialog = wrapper.find('.eb-dialog').element
    dialog.getBoundingClientRect = () => ({
      top: 100, left: 200, right: 720, bottom: 400, width: 520, height: 300, x: 200, y: 100,
    })
    const btn = dialog.querySelector('.eb-dialog__headerbtn')
    btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 700, clientY: 120 }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 760, clientY: 200 }))
    await nextTick()
    expect(dialog.getAttribute('style') || '').not.toContain('translate')
    document.dispatchEvent(new MouseEvent('mouseup'))
    wrapper.unmount()
  })

  it('aria-modal 无障碍基线', async () => {
    const wrapper = mount(DialogHarness, {
      props: { dialogProps: {} },
      attachTo: document.body,
    })
    await new Promise((r) => setTimeout(r))
    expect(document.querySelector('.eb-dialog').getAttribute('aria-modal')).toBe('true')
    wrapper.unmount()
  })
})

describe('EbMessage 命令式 API', () => {
  beforeEach(async () => {
    // 防御式清理：清空前序测试可能泄漏的消息 DOM
    vi.useRealTimers()
    EbMessage.closeAll()
    await new Promise((r) => setTimeout(r, 0))
    document.querySelectorAll('.eb-message-container').forEach((el) => el.remove())
    document.querySelectorAll('.eb-message').forEach((el) => el.remove())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('默认 info：双 class + 内容 + 挂载 body', () => {
    EbMessage('普通消息')
    const el = document.querySelector('.eb-message')
    expect(el).toBeTruthy()
    expect(el.classList.contains('eb-message')).toBe(true)
    expect(el.classList.contains('eb-message--info')).toBe(true)
    expect(document.querySelector('.eb-message__content').textContent).toBe('普通消息')
    EbMessage.closeAll()
  })

  it('快捷方法 success/warning/error 类型类', () => {
    EbMessage.success('成功')
    EbMessage.error('失败')
    const els = document.querySelectorAll('.eb-message')
    expect(els[0].classList.contains('eb-message--success')).toBe(true)
    expect(els[1].classList.contains('eb-message--error')).toBe(true)
    EbMessage.closeAll()
  })

  it('堆叠：多实例垂直排布（top 递增）', () => {
    EbMessage('第一条')
    EbMessage('第二条')
    const containers = document.querySelectorAll('.eb-message-container')
    expect(containers.length).toBe(2)
    const top1 = Number(containers[0].style.top.replace('px', ''))
    const top2 = Number(containers[1].style.top.replace('px', ''))
    expect(top2).toBeGreaterThan(top1)
    EbMessage.closeAll()
  })

  it('duration 自动关闭（fake timers）', async () => {
    vi.useFakeTimers()
    EbMessage({ message: '自动关闭', duration: 1000 })
    expect(document.querySelector('.eb-message')).toBeTruthy()
    vi.advanceTimersByTime(1100)
    await vi.runAllTimersAsync()
    // fake timers 下用 microtask flush（不能用真实 setTimeout）
    await Promise.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(document.querySelector('.eb-message')).toBeNull()
  })

  it('自然到期销毁后新消息回到顶部 16px（幽灵实例回归）', async () => {
    // 前序 mount() 让 VTU 装了全局 vnode 转换器，后续命令式 render 的 Transition 一律被 stub，
    // afterLeave 永不触发；这里重置转换器，让真实过渡跑通销毁链路
    transformVNodeArgs(undefined)
    // 真实计时器 + jsdom rAF 驱动真实离开过渡（jsdom 无 transition 样式 → Vue 立即完成离开）
    vi.useRealTimers()
    EbMessage({ message: '先出现的', duration: 30 })
    await new Promise((r) => setTimeout(r, 250))
    // 到期销毁必须同步清出 instances，否则新消息的 top 按幽灵实例累加偏移
    expect(document.querySelector('.eb-message-container')).toBeNull()
    expect(EbMessage._instances.length).toBe(0)
    EbMessage('新消息')
    const c = document.querySelector('.eb-message-container')
    expect(c).toBeTruthy()
    expect(c.style.top).toBe('16px')
    EbMessage.closeAll()
    await new Promise((r) => setTimeout(r, 50))
  }, 5000)

  it('duration=0 不自动关闭', async () => {
    vi.useFakeTimers()
    EbMessage({ message: '常驻', duration: 0 })
    vi.advanceTimersByTime(10000)
    await vi.runAllTimersAsync()
    expect(document.querySelector('.eb-message')).toBeTruthy()
    EbMessage.closeAll()
    await vi.runAllTimersAsync()
    await Promise.resolve()
  })

  it('handle.close() 手动关闭单个', async () => {
    const h1 = EbMessage('保留')
    const h2 = EbMessage('关闭我')
    h2.close()
    // 真实离开过渡：DOM 移除在 afterLeave（下一帧），比微任务晚
    await new Promise((r) => setTimeout(r, 50))
    expect(document.querySelector('.eb-message__content').textContent).toBe('保留')
    h1.close()
    await new Promise((r) => setTimeout(r, 50))
    expect(document.querySelector('.eb-message')).toBeNull()
  })

  it('closeAll 清空全部（close 语义）', async () => {
    EbMessage('1')
    EbMessage('2')
    EbMessage('3')
    expect(document.querySelectorAll('.eb-message').length).toBe(3)
    EbMessage.close()
    await new Promise((r) => setTimeout(r, 50))
    expect(document.querySelector('.eb-message')).toBeNull()
  })

  it('grouping：同类型同文案合并（复用实例重置计时）', async () => {
    vi.useFakeTimers()
    EbMessage({ message: '重复', type: 'success', grouping: true, duration: 1000 })
    EbMessage({ message: '重复', type: 'success', grouping: true, duration: 1000 })
    expect(document.querySelectorAll('.eb-message').length).toBe(1)
    vi.advanceTimersByTime(500)
    // 合并后重置计时：再过 600ms（累计 1100ms > 1000ms）仍存活
    EbMessage({ message: '重复', type: 'success', grouping: true, duration: 1000 })
    vi.advanceTimersByTime(600)
    expect(document.querySelectorAll('.eb-message').length).toBe(1)
    EbMessage.closeAll()
    await vi.runAllTimersAsync()
    await Promise.resolve()
  })

  it('showClose 渲染关闭按钮并可点击关闭', async () => {
    EbMessage({ message: '可关闭', showClose: true })
    const btn = document.querySelector('.eb-message__closeBtn')
    expect(btn).toBeTruthy()
    btn.click()
    await new Promise((r) => setTimeout(r, 50))
    expect(document.querySelector('.eb-message')).toBeNull()
  })

  it('onClose 回调触发', async () => {
    const spy = vi.fn()
    const handle = EbMessage({ message: 'x', onClose: spy })
    handle.close()
    await new Promise((r) => setTimeout(r))
    expect(spy).toHaveBeenCalledTimes(1)
  })
})
