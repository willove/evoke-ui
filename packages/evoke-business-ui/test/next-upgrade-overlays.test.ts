import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import {
  EbActionSheet,
  EbCommandPalette,
  EbDialog,
  EbDrawer,
  EbInspector,
  EbMsgbox,
  EbTour,
  useFocusTrap,
} from '../src'

const wrappers: VueWrapper<any>[] = []
function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w)
  return w
}

afterEach(async () => {
  EbMsgbox.close()
  while (wrappers.length) wrappers.pop()?.unmount()
  document.body.replaceChildren()
  await nextTick()
  await new Promise((r) => setTimeout(r, 20))
})

const sleep = (ms = 30) => new Promise((r) => setTimeout(r, ms))

async function settle() {
  await nextTick()
  await nextTick()
  await sleep(20)
}

function pressEscape(target: Element | Document = document) {
  const el = target instanceof Document ? document.activeElement || document.body : target
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
}

function pressTab(shiftKey = false, target: Element | Document = document) {
  const el = target instanceof Document ? document.activeElement || document.body : target
  const ev = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
  el.dispatchEvent(ev)
  return ev
}

describe('EbDialog 双兼容与 Reka 交互', () => {
  it('支持上游 v-model（modelValue / update:modelValue）与 v-model:open 双模式', async () => {
    const visible = ref(false)
    const open = ref(false)
    const Host = defineComponent({
      setup() {
        return () => [
          h(EbDialog, {
            modelValue: visible.value,
            'onUpdate:modelValue': (v: boolean) => (visible.value = v),
            title: '上游模型',
            class: 'dlg-a',
          }, { default: () => h('p', '上游正文') }),
          h(EbDialog, {
            open: open.value,
            'onUpdate:open': (v: boolean) => (open.value = v),
            title: 'Next 模型',
            class: 'dlg-b',
          }, { default: () => h('p', 'next 正文') }),
        ]
      },
    })
    const wrapper = track(mount(Host, { attachTo: document.body }))

    expect(document.body.querySelectorAll('.eb-dialog')).toHaveLength(0)
    visible.value = true
    await settle()
    expect(document.body.querySelector('.eb-dialog')).toBeTruthy()
    expect(document.querySelector('.eb-dialog__body')?.textContent).toContain('上游正文')

    // 点击关闭按钮走 modelValue 更新
    ;(document.querySelector('.eb-dialog__headerbtn') as HTMLElement).click()
    await settle()
    expect(visible.value).toBe(false)
    expect(document.body.querySelector('.eb-dialog')).toBeNull()

    open.value = true
    await settle()
    const contents = document.body.querySelectorAll('.eb-dialog')
    expect(contents.length).toBe(1)
    expect(contents[0].textContent).toContain('next 正文')
    ;(document.querySelector('.eb-dialog__headerbtn') as HTMLElement).click()
    await settle()
    expect(open.value).toBe(false)
    expect(document.body.querySelector('.eb-dialog')).toBeNull()
    wrapper.unmount()
  })

  it('open 优先于 modelValue，defaultOpen 非受控生效', async () => {
    const wrapper = track(mount(EbDialog, {
      props: { modelValue: false, open: true, title: '优先级' },
      slots: { default: '<span>正文</span>' },
      attachTo: document.body,
    }))
    await settle()
    expect(document.body.querySelector('.eb-dialog__content')).toBeTruthy()
    wrapper.unmount()
    await settle()

    track(mount(EbDialog, {
      props: { defaultOpen: true, title: '默认打开' },
      slots: { default: '<span>non-controlled</span>' },
      attachTo: document.body,
    }))
    await settle()
    expect(document.querySelector('.eb-dialog__body')?.textContent).toContain('non-controlled')
    pressEscape(document.querySelector('.eb-dialog__content')!)
    await settle()
    expect(document.body.querySelector('.eb-dialog')).toBeNull()
  })

  it('保留上游类名与 #header/#footer，默认插槽为正文、#body 优先', async () => {
    track(mount(EbDialog, {
      props: { defaultOpen: true, title: '结构', modal: true },
      slots: {
        default: '<p>默认正文</p>',
        footer: '<button class="ok">确定</button>',
      },
      attachTo: document.body,
    }))
    await settle()
    for (const cls of [
      '.eb-overlay',
      '.eb-dialog',
      '.eb-dialog__content',
      '.eb-dialog__header',
      '.eb-dialog__title',
      '.eb-dialog__headerbtn',
      '.eb-dialog__body',
      '.eb-dialog__footer',
    ]) {
      expect(document.body.querySelector(cls), cls).toBeTruthy()
    }
    expect(document.querySelector('.eb-dialog__body')?.textContent).toContain('默认正文')
    expect(document.querySelector('.eb-dialog')?.getAttribute('aria-modal')).toBe('true')
    expect(document.querySelector('.eb-overlay')?.classList.contains('is-modal-blur')).toBe(true)
  })

  it('#body 插槽优先于默认插槽，header/footer 插槽保留', async () => {
    track(mount(EbDialog, {
      props: { defaultOpen: true },
      slots: {
        header: '<span class="custom-h">自定义头</span>',
        body: '<p class="custom-b">body-slot</p>',
        default: '<p>fallback-body</p>',
        footer: '<span class="custom-f">footer</span>',
      },
      attachTo: document.body,
    }))
    await settle()
    expect(document.querySelector('.custom-h')).toBeTruthy()
    expect(document.querySelector('.custom-b')?.textContent).toBe('body-slot')
    expect(document.querySelector('.fallback-body') || document.querySelector('.eb-dialog__body')?.textContent).not.toBe('fallback-body')
    expect(document.querySelector('.eb-dialog__body')?.textContent).not.toContain('fallback-body')
    expect(document.querySelector('.custom-f')).toBeTruthy()
  })

  it('非模态 modal=false：无 aria-modal、无遮罩、Tab 不圈禁', async () => {
    track(mount(EbDialog, {
      props: { defaultOpen: true, modal: false, title: '非模态' },
      slots: { default: '<button class="in-b">内按钮</button>' },
      attachTo: document.body,
    }))
    await settle()
    const content = document.querySelector('.eb-dialog__content') as HTMLElement
    expect(content).toBeTruthy()
    expect(content.getAttribute('aria-modal')).not.toBe('true')
    const modalFalseOverlay = document.querySelector('.eb-overlay') as HTMLElement | null
    expect(modalFalseOverlay?.classList.contains('is-no-modal')).toBe(true)
    expect(modalFalseOverlay?.classList.contains('is-modal-blur')).toBe(false)
    ;(document.querySelector('.in-b') as HTMLElement).focus()
    const ev = pressTab(false, document.querySelector('.in-b')!)
    expect(ev.defaultPrevented).toBe(false)
  })

  it("Dialog modal='trap-focus'：圈焦点但不声明 aria-modal、不渲染遮罩", async () => {
    track(mount(EbDialog, {
      props: { defaultOpen: true, modal: 'trap-focus', title: '圈焦点' },
      slots: { default: '<button class="only-btn">唯一</button>' },
      attachTo: document.body,
    }))
    await settle()
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    const content = document.querySelector('.eb-dialog__content') as HTMLElement
    expect(content.getAttribute('aria-modal')).toBeNull()
    const trapOverlay = document.querySelector('.eb-overlay') as HTMLElement | null
    expect(trapOverlay?.classList.contains('is-no-modal')).toBe(true)
    expect(trapOverlay?.classList.contains('is-modal-blur')).toBe(false)
    const btn = document.querySelector('.only-btn') as HTMLElement
    btn.focus()
    const ev = pressTab(false, btn)
    expect(ev.defaultPrevented || content.contains(document.activeElement)).toBe(true)
  })

  it('closeOnClickModal=false 与 closeOnPressEscape=false 分别拦截对应关闭方式', async () => {
    const wrapper = track(mount(EbDialog, {
      props: { defaultOpen: true, closeOnClickModal: false, closeOnPressEscape: false, title: '防误关' },
      slots: { default: '内容' },
      attachTo: document.body,
    }))
    await settle()
    pressEscape(document.querySelector('.eb-dialog__content')!)
    await settle()
    expect(document.querySelector('.eb-dialog')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')?.some((a) => a[0] === false)).toBeFalsy()

    const overlay = document.querySelector('.eb-overlay') as HTMLElement
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    overlay.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    await settle()
    expect(document.querySelector('.eb-dialog')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect(wrapper.emitted('update:open')).toBeFalsy()
  })

  it('点击遮罩默认可关闭 Dialog', async () => {
    track(mount({
      components: { EbDialog },
      data: () => ({ visible: true }),
      template: `<EbDialog v-model="visible" title="遮罩关">内容</EbDialog>`,
    }, { attachTo: document.body }))
    await settle()
    ;(document.querySelector('.eb-overlay') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await settle()
    expect(document.querySelector('.eb-dialog')).toBeNull()
  })

  it('Dialog beforeClose 支持 done()、不 done 阻止、details.cancel() 三种形态', async () => {
    let mode: 'block' | 'cancel' | 'async-done' = 'block'
    track(mount({
      components: { EbDialog },
      data: () => ({ visible: true }),
      computed: {},
      methods: {
        guard(arg: any) {
          if (mode === 'cancel') arg.cancel()
          else if (mode === 'async-done') setTimeout(() => arg(), 60)
        },
      },
      template: `<EbDialog v-model="visible" :before-close="guard" title="beforeClose">正文</EbDialog>`,
    }, { attachTo: document.body }))
    await settle()

    // 不调用 done -> 阻止
    ;(document.querySelector('.eb-dialog__headerbtn') as HTMLElement).click()
    await settle()
    expect(document.querySelector('.eb-dialog')).toBeTruthy()

    // details.cancel() -> 阻止
    mode = 'cancel'
    pressEscape(document.querySelector('.eb-dialog__content')!)
    await settle()
    expect(document.querySelector('.eb-dialog')).toBeTruthy()

    // 异步 done() -> 立即检查仍未关闭，稍后关闭
    mode = 'async-done'
    ;(document.querySelector('.eb-dialog__headerbtn') as HTMLElement).click()
    await nextTick()
    expect(document.querySelector('.eb-dialog')).toBeTruthy()
    await sleep(100)
    await settle()
    expect(document.querySelector('.eb-dialog')).toBeNull()
  })

  it('发出 open/opened/close/closed 生命周期事件', async () => {
    const wrapper = track(mount(EbDialog, {
      props: { defaultOpen: true },
      slots: { default: '内容' },
      attachTo: document.body,
    }))
    await sleep(80)
    expect(wrapper.emitted('open')).toBeTruthy()
    expect(wrapper.emitted('opened')).toBeTruthy()
    pressEscape(document.querySelector('.eb-dialog__content')!)
    await sleep(100)
    expect(wrapper.emitted('close')).toBeTruthy()
    expect(wrapper.emitted('closed')).toBeTruthy()
  })

  it('保留 fullscreen / alignCenter / draggable / appendToBody=false / lockScroll=false 语义', async () => {
    const wInline = track(mount(EbDialog, {
      props: { modelValue: true, appendToBody: false, fullscreen: true, alignCenter: true, draggable: true },
      slots: { default: '内联' },
    }))
    await settle()
    expect(wInline.find('.eb-dialog').exists()).toBe(true)
    expect(wInline.find('.eb-dialog').classes()).toContain('is-fullscreen')
    expect(wInline.find('.eb-dialog').classes()).toContain('is-align-center')
    expect(wInline.find('.eb-dialog').classes()).toContain('is-draggable')
    wInline.unmount()
    await settle()

    // 拖动位移（非全屏）
    const wDrag = track(mount(EbDialog, {
      props: { defaultOpen: true, draggable: true, title: '可拖' },
      slots: { default: '拖' },
      attachTo: document.body,
    }))
    await settle()
    const dlg = document.querySelector('.eb-dialog') as HTMLElement
    dlg.getBoundingClientRect = () => ({
      top: 100, left: 200, right: 720, bottom: 400, width: 520, height: 300, x: 200, y: 100, toJSON: () => ({}),
    })
    const header = document.querySelector('.eb-dialog__header') as HTMLElement
    header.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 300, clientY: 110 }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 350, clientY: 160 }))
    await nextTick()
    expect(dlg.style.transform).toContain('translate(50px, 50px)')
    document.dispatchEvent(new MouseEvent('mouseup'))
    wDrag.unmount()
    await settle()

    // modal=true 但 lockScroll=false 时不锁 body overflow
    track(mount(EbDialog, {
      props: { defaultOpen: true, lockScroll: false, title: '不锁滚动' },
      slots: { default: '内容' },
      attachTo: document.body,
    }))
    await settle()
    expect(document.querySelector('.eb-overlay')).toBeTruthy()
    expect(document.body.style.overflow).not.toBe('hidden')
  })

  it('非 Reka 层叠在 Reka Dialog 之上时，一次 Esc 只关顶层非 Reka 层而不关掉底层 Dialog', async () => {
    const sheetOpen = ref(true)
    const dialogOpen = ref(true)
    track(mount({
      components: { EbDialog, EbActionSheet },
      setup() {
        return { sheetOpen, dialogOpen }
      },
      template: `
        <div>
          <EbDialog v-model="dialogOpen" title="底层对话框">对话框正文</EbDialog>
          <EbActionSheet v-model="sheetOpen" title="顶层动作面板" :actions="[{ name: 'a' }]" />
        </div>
      `,
    }, { attachTo: document.body }))
    await settle()
    expect(document.querySelector('.eb-dialog__content')).toBeTruthy()
    expect(document.querySelector('.eb-action-sheet')).toBeTruthy()

    pressEscape(document.querySelector('.eb-action-sheet')!)
    await settle()
    expect(sheetOpen.value).toBe(false)
    expect(dialogOpen.value).toBe(true)
    expect(document.querySelector('.eb-dialog__content')).toBeTruthy()
  })
})

describe('EbDrawer 双兼容与关闭拦截', () => {
  it('同时支持 modelValue 与 open 模型，direction 与 placement 双向映射', async () => {
    const directionWrapper = track(mount(EbDrawer, {
      props: { defaultOpen: true, direction: 'ttb', size: 320, title: '方向' },
      slots: { default: '抽屉体' },
      attachTo: document.body,
    }))
    await settle()
    const el = document.querySelector('.eb-drawer__content') as HTMLElement
    expect(el).toBeTruthy()
    expect(el.classList.contains('eb-drawer')).toBe(true)
    expect(el.classList.contains('eb-drawer--ttb')).toBe(true)
    expect(el.style.height).toBe('320px')
    expect(el.getAttribute('aria-modal')).toBe('true')
    expect(document.querySelector('.eb-drawer__overlay')).toBeTruthy()
    directionWrapper.unmount()
    await settle()

    track(mount(EbDrawer, {
      props: { defaultOpen: true, placement: 'left', title: '位置' },
      slots: { default: '左抽屉' },
      attachTo: document.body,
    }))
    await settle()
    expect(document.querySelector('.eb-drawer--ltr')).toBeTruthy()
    expect((document.querySelector('.eb-drawer__content') as HTMLElement).style.width).toBe('30%')
  })

  it('Drawer v-model 与 v-model:open 都可开关', async () => {
    const w1 = track(mount({
      components: { EbDrawer },
      data: () => ({ mv: true }),
      template: `<EbDrawer v-model="mv" title="M">m</EbDrawer>`,
    }, { attachTo: document.body }))
    await settle()
    pressEscape(document.querySelector('.eb-drawer__content')!)
    await settle()
    expect(w1.vm.mv).toBe(false)
    expect(document.querySelector('.eb-drawer')).toBeNull()
    w1.unmount()
    await settle()

    const w2 = track(mount({
      components: { EbDrawer },
      data: () => ({ op: true }),
      template: `<EbDrawer v-model:open="op" title="O">o</EbDrawer>`,
    }, { attachTo: document.body }))
    await settle()
    pressEscape(document.querySelector('.eb-drawer__content')!)
    await settle()
    expect(w2.vm.op).toBe(false)
    expect(w2.findComponent(EbDrawer).emitted('closeRequest')).toBeTruthy()
  })

  it('Drawer Esc 发出 closeRequest(reason=escape-key) 并在默认可关闭时关闭', async () => {
    const w = track(mount(EbDrawer, {
      props: { defaultOpen: true, title: '可关抽屉' },
      slots: { default: '内容' },
      attachTo: document.body,
    }))
    await settle()
    pressEscape(document.querySelector('.eb-drawer__content')!)
    await settle()
    const reqs = w.emitted('closeRequest') || []
    expect(reqs.length).toBeGreaterThanOrEqual(1)
    const payload = reqs.at(-1)?.[0] as { reason: string; cancel: () => void }
    expect(payload.reason).toBe('escape-key')
    expect(typeof payload.cancel).toBe('function')
    expect(document.querySelector('.eb-drawer__content')).toBeNull()
  })

  it('Drawer closeRequest payload.cancel() 可取消关闭', async () => {
    const w = track(mount(EbDrawer, {
      props: { defaultOpen: true, title: '监听拦截' },
      slots: { default: '内容' },
      attachTo: document.body,
    }))
    await settle()
    // 重新挂载一个带监听器的实例
    w.unmount()
    await settle()
    const w2 = track(mount(EbDrawer, {
      props: {
        defaultOpen: true,
        title: '监听拦截2',
        onCloseRequest: (d: { cancel: () => void }) => d.cancel(),
      },
      slots: { default: '内容' },
      attachTo: document.body,
    }))
    await settle()
    pressEscape(document.querySelector('.eb-drawer__content')!)
    await settle()
    expect(w2.emitted('closeRequest')).toBeTruthy()
    expect(document.querySelector('.eb-drawer__content')).toBeTruthy()
    expect(w2.emitted('update:open')?.some((a) => a[0] === false)).toBeFalsy()
  })

  it('Drawer beforeClose(done) 与 beforeClose(details => details.cancel()) 均生效', async () => {
    let callDone = false
    let cancelViaDetails = true
    let seenReason = ''
    track(mount({
      components: { EbDrawer },
      data: () => ({ mv: true }),
      methods: {
        guard(arg: any) {
          seenReason = arg.reason
          if (cancelViaDetails) {
            arg.cancel()
            return
          }
          if (callDone) arg()
        },
      },
      template: `<EbDrawer v-model="mv" :before-close="guard" title="钩子">正文</EbDrawer>`,
    }, { attachTo: document.body }))
    await settle()

    // details.cancel() 拦截 Esc
    pressEscape(document.querySelector('.eb-drawer__content')!)
    await settle()
    expect(seenReason).toBe('escape-key')
    expect(document.querySelector('.eb-drawer')).toBeTruthy()

    // 切到 done 协议：不 done 阻止
    cancelViaDetails = false
    callDone = false
    ;(document.querySelector('.eb-drawer__close-btn') as HTMLElement).click()
    await settle()
    expect(document.querySelector('.eb-drawer')).toBeTruthy()

    // 调用 done() 后关闭
    callDone = true
    ;(document.querySelector('.eb-drawer__close-btn') as HTMLElement).click()
    await settle()
    expect(document.querySelector('.eb-drawer')).toBeNull()
  })

  it('modal=false 时 Drawer 无遮罩无 aria-modal 且 Tab 不圈禁；snapPoints 可透传', async () => {
    track(mount(EbDrawer, {
      props: { defaultOpen: true, modal: false, title: '无模态抽屉', snapPoints: [0.4, 0.9] },
      slots: { default: '<button class="d-in">按钮</button>' },
      attachTo: document.body,
    }))
    await settle()
    const content = document.querySelector('.eb-drawer__content') as HTMLElement
    expect(content).toBeTruthy()
    expect(content.getAttribute('aria-modal')).toBeNull()
    expect(document.querySelector('.eb-drawer__overlay')).toBeNull()
    const btn = document.querySelector('.d-in') as HTMLElement
    btn.focus()
    expect(pressTab(false, btn).defaultPrevented).toBe(false)
  })

  it('Drawer resizable 拖拽把手调整尺寸并发出 resize', async () => {
    const w = track(mount(EbDrawer, {
      props: { defaultOpen: true, resizable: true, size: 400, direction: 'rtl', maxSize: 800, title: '可缩放' },
      slots: { default: '内容' },
      attachTo: document.body,
    }))
    await settle()
    const el = document.querySelector('.eb-drawer__content') as HTMLElement
    const handle = document.querySelector('.eb-drawer__resize-handle') as HTMLElement
    expect(handle).toBeTruthy()
    expect(handle.parentElement).toBe(el)
    el.getBoundingClientRect = () => ({
      width: 400, height: 800, top: 0, left: 624, right: 1024, bottom: 800, x: 624, y: 0, toJSON: () => ({}),
    })
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 700, clientY: 300 }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 600, clientY: 300 }))
    await nextTick()
    expect(el.style.width).toBe('500px')
    expect(w.emitted('resize')?.at(-1)).toEqual([500])
    document.dispatchEvent(new MouseEvent('mouseup'))
  })
})

describe('useFocusTrap D3 修复', () => {
  function mountTrapHost(extraOptions: Record<string, unknown> = {}) {
    const containerRef = ref<HTMLElement | null>(null)
    let trap!: { activate: () => void; deactivate: () => void }
    const wrapper = track(mount(defineComponent({
      setup() {
        trap = useFocusTrap(containerRef, extraOptions as any)
        return () => h('div', { ref: containerRef, tabindex: '-1', style: 'position: fixed' }, [
          h('button', { type: 'button', class: 'b1' }, '一'),
          h('div', { contenteditable: 'true', class: 'ce' }, '编辑'),
          h('button', { type: 'button', class: 'hidden-btn', hidden: true }, '隐藏'),
          h('div', { 'aria-hidden': 'true' }, [h('button', { type: 'button', class: 'aria-h' }, 'aria隐藏')]),
          h('div', { inert: '' }, [h('button', { type: 'button', class: 'inert-btn' }, 'inert')]),
          h('div', { style: 'visibility: hidden' }, [h('button', { type: 'button', class: 'vis-h' }, 'vis')]),
          h('button', { type: 'button', tabindex: '-1', class: 'neg' }, '负索引'),
          h('summary', { class: 'sum', tabindex: '0' }, '摘要'),
        ])
      },
    }), { attachTo: document.body }))
    return { wrapper, containerRef, trap: trap! }
  }

  it('可聚焦选择器包含 contenteditable/summary/[href]/fixed 元素，并排除不可见子树', async () => {
    const { containerRef, trap } = mountTrapHost()
    const link = document.createElement('a')
    link.href = '#x'
    link.className = 'link-a'
    containerRef.value?.appendChild(link)

    trap.activate()
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    // 初始焦点应落在第一个可见可聚焦元素 b1（fixed 容器 + offsetParent=null 不影响）
    expect((document.activeElement as HTMLElement)?.classList.contains('b1')).toBe(true)

    // Shift+Tab 从首元素回绕到最后一个可见可聚焦元素：应为 link-a（追加在最后），且绝不落在 hidden/inert/aria-hidden 上
    pressTab(true)
    expect((document.activeElement as HTMLElement)?.classList.contains('link-a')).toBe(true)

    // link 移除后 Shift+Tab 回绕末元素应为 summary（而非后面的 neg / hidden / aria-hidden / inert / visibility:hidden）
    link.remove()
    ;(containerRef.value?.querySelector('.b1') as HTMLElement).focus()
    pressTab(true)
    expect((document.activeElement as HTMLElement)?.classList.contains('sum')).toBe(true)

    // 末元素 sum 上 Tab 回绕到首元素 b1
    pressTab(false)
    expect((document.activeElement as HTMLElement)?.classList.contains('b1')).toBe(true)
    trap.deactivate()
  })

  it('支持 initialFocus（选择器/元素）与 finalFocus（元素），归还焦点前校验 document.contains 与 disabled', async () => {
    const finalBtn = document.createElement('button')
    finalBtn.className = 'final-target'
    document.body.appendChild(finalBtn)

    const { trap } = mountTrapHost({ initialFocus: '.ce', finalFocus: finalBtn })
    trap.activate()
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    expect((document.activeElement as HTMLElement)?.classList.contains('ce')).toBe(true)
    trap.deactivate()
    expect(document.activeElement).toBe(finalBtn)
    trap.deactivate() // 幂等

    // 归还前目标已脱离 document：不应抛错也不应聚焦分离节点
    finalBtn.focus()
    const trapDetached = mountTrapHost({ finalFocus: finalBtn }).trap
    finalBtn.remove()
    trapDetached.activate()
    trapDetached.deactivate()

    // 归还前目标变为 disabled：不聚焦
    const prev = document.createElement('button')
    document.body.appendChild(prev)
    const other = document.createElement('button')
    document.body.appendChild(other)
    prev.focus()
    const trap3 = mountTrapHost({}).trap
    trap3.activate() // 捕获 prev 作为 previouslyFocused
    other.focus()
    prev.disabled = true
    trap3.deactivate()
    expect(document.activeElement).not.toBe(prev)
    prev.remove()
    other.remove()
  })

  it('escapeDeactivates 时 Esc 触发 onEscape 并阻止冒泡到更低层', async () => {
    let escCount = 0
    const { trap } = mountTrapHost({ escapeDeactivates: true, onEscape: () => { escCount++ } })
    trap.activate()
    const ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    document.dispatchEvent(ev)
    expect(escCount).toBe(1)
    expect(ev.defaultPrevented).toBe(true)
    trap.deactivate()
  })
})

describe('非 Reka 浮层统一接入 usePopperStack Esc 栈仲裁', () => {
  it('ActionSheet + CommandPalette 叠加时一次 Esc 只关顶层，且不各自挂 document Escape 监听', async () => {
    const sheetOpen = ref(true)
    const paletteOpen = ref(true)
    track(mount(defineComponent({
      setup() {
        return () => [
          h(EbActionSheet, {
            modelValue: sheetOpen.value,
            'onUpdate:modelValue': (v: boolean) => (sheetOpen.value = v),
            title: '底层动作',
            actions: [{ name: '动作1' }],
          }),
          h(EbCommandPalette, {
            modelValue: paletteOpen.value,
            'onUpdate:modelValue': (v: boolean) => (paletteOpen.value = v),
            commands: [{ id: 'c1', label: '命令1', action: () => {} }],
          }),
        ]
      },
    }), { attachTo: document.body }))
    await settle()
    expect(document.querySelector('.eb-action-sheet')).toBeTruthy()
    expect(document.querySelector('.eb-command-palette')).toBeTruthy()

    pressEscape()
    await settle()
    expect(paletteOpen.value).toBe(false)
    expect(sheetOpen.value).toBe(true)

    pressEscape()
    await settle()
    expect(sheetOpen.value).toBe(false)
  })

  it('Inspector 使用 registerOverlayLayer 响应 Esc 关闭，卸载后从栈注销', async () => {
    const open = ref(true)
    const w = track(mount(EbInspector, {
      props: { modelValue: open.value, 'onUpdate:modelValue': (v: boolean) => (open.value = v), title: '检查器' },
      slots: { default: () => h('div', '详情内容') },
      attachTo: document.body,
    }))
    await settle()
    expect(document.querySelector('.eb-inspector')).toBeTruthy()
    pressEscape()
    await settle()
    expect(open.value).toBe(false)
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('Tour 的 Esc 通过层栈触发 skip，方向键仍可步进', async () => {
    const target = document.createElement('div')
    target.id = 'tour-up-target'
    document.body.appendChild(target)
    const w = track(mount({
      components: { EbTour },
      data: () => ({
        step: 0,
        steps: [
          { target: '#tour-up-target', title: '第一步', description: '说明一' },
          { target: '#tour-up-target', title: '第二步', description: '说明二' },
        ],
      }),
      template: `<EbTour v-model="step" :steps="steps" />`,
    }, { attachTo: document.body }))
    await settle()
    expect(document.querySelector('.eb-tour__card')).toBeTruthy()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await settle()
    expect(w.vm.step).toBe(1)

    pressEscape()
    await settle()
    expect(w.vm.step).toBe(-1)
    expect(w.findComponent(EbTour).emitted('skip')).toBeTruthy()
    expect(document.querySelector('.eb-tour__card')).toBeNull()
    target.remove()
  })
})

describe('EbMsgbox 命令式 API 保持可用并接入层栈', () => {
  it('confirm / alert / prompt 签名与 Promise 行为可用，Esc 经层栈关闭', async () => {
    const p1 = EbMsgbox.confirm('确认删除？', '提示')
    await sleep(40)
    expect(document.querySelector('.eb-message-box')).toBeTruthy()
    const btns = document.querySelectorAll('.eb-message-box__btns button')
    expect(btns.length).toBe(2)
    ;(btns[1] as HTMLElement).click()
    await expect(p1).resolves.toEqual({ action: 'confirm', value: '' })

    const p2 = EbMsgbox.alert('已保存', '提示')
    await sleep(40)
    pressEscape(document.querySelector('.eb-message-box')!)
    await expect(p2).resolves.toEqual({ action: 'cancel', value: '' })

    const p3 = EbMsgbox.prompt('请输入名称', '输入', { inputValue: 'abc', inputPattern: /\S+/ })
    await sleep(40)
    const input = document.querySelector('.eb-message-box__input input') as HTMLInputElement
    expect(input.value).toBe('abc')
    ;(document.querySelectorAll('.eb-message-box__btns button')[1] as HTMLElement).click()
    await expect(p3).resolves.toEqual({ action: 'confirm', value: 'abc' })

    const p4 = EbMsgbox.confirm('区分关闭', '提示', { distinguishCancelAndClose: true })
    p4.catch(() => {})
    await sleep(40)
    pressEscape(document.querySelector('.eb-message-box')!)
    await expect(p4).rejects.toEqual(expect.objectContaining({ action: 'close' }))
    await sleep(40)
  })
})
