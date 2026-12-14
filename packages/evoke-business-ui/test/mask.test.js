import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import EbPopper from '../src/components/popper/index.vue'
import EbPopover from '../src/components/popover/index.vue'
import EbDialog from '../src/components/dialog/index.vue'

/**
 * 遮罩（mask）契约 —— 浮层与对话框共用一套语义：
 *   modal / model-value 决定「有没有遮罩」
 *   modalBlur          决定「遮罩是纯色还是模糊」，true 走令牌默认的较少强度
 *
 * hover 型浮层不适用遮罩（鼠标移开就关，遮罩只会让画面闪），单独锁一条。
 */

const here = dirname(fileURLToPath(import.meta.url))
const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms))

let wrapper

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
})

async function openPopper(props = {}) {
  wrapper = mount(EbPopper, {
    props: { trigger: 'click', ...props },
    slots: {
      trigger: '<button class="t">触发</button>',
      default: '<div class="c">浮层内容</div>',
    },
    attachTo: document.body,
  })
  await nextTick()
  document.querySelector('.eb-popper-trigger .t').click()
  await nextTick()
  await wait()
  return wrapper
}

const mask = () => document.querySelector('.eb-popper-mask')

describe('EbPopper 遮罩', () => {
  it('默认不渲染遮罩', async () => {
    await openPopper()
    expect(document.querySelector('.eb-popper')).not.toBeNull()
    expect(mask()).toBeNull()
  })

  it('modal 打开时渲染遮罩，默认带模糊', async () => {
    await openPopper({ modal: true })
    expect(mask()).not.toBeNull()
    expect(mask().classList.contains('is-modal-blur')).toBe(true)
    // 有遮罩的浮层是主层：样式侧靠 .is-modal 抬阴影 + 缩放定位原点
    expect(document.querySelector('.eb-popper').classList.contains('is-modal')).toBe(true)
  })

  it('无遮罩时不带 is-modal（不影响默认外观）', async () => {
    await openPopper()
    expect(document.querySelector('.eb-popper').classList.contains('is-modal')).toBe(false)
  })

  it('modal-blur=false 时只留半透明底色，不加模糊类', async () => {
    await openPopper({ modal: true, modalBlur: false })
    expect(mask()).not.toBeNull()
    expect(mask().classList.contains('is-modal-blur')).toBe(false)
  })

  it('数字或字符串强度写到实例变量上', async () => {
    await openPopper({ modal: true, modalBlur: 8 })
    expect(mask().style.getPropertyValue('--eb-popper-modal-blur')).toBe('8px')

    wrapper.unmount()
    await openPopper({ modal: true, modalBlur: '12px' })
    expect(mask().style.getPropertyValue('--eb-popper-modal-blur')).toBe('12px')
  })

  it('遮罩层级固定在浮层之下', async () => {
    await openPopper({ modal: true })
    const popper = document.querySelector('.eb-popper')
    const maskZ = Number(mask().style.zIndex)
    const popperZ = Number(popper.style.zIndex)
    expect(maskZ).toBe(popperZ - 1)
  })

  it('hover 型浮层不套遮罩', async () => {
    wrapper = mount(EbPopper, {
      props: { trigger: 'hover', modal: true },
      slots: { trigger: '<button class="t">触发</button>', default: '<div class="c">内容</div>' },
      attachTo: document.body,
    })
    await nextTick()
    document.querySelector('.eb-popper-trigger').dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    await wait()
    expect(document.querySelector('.eb-popper')).not.toBeNull()
    expect(mask()).toBeNull()
  })

  it('关闭后遮罩一并移除', async () => {
    await openPopper({ modal: true })
    expect(mask()).not.toBeNull()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    await wait(260)
    expect(mask()).toBeNull()
  })
})

describe('EbPopover 透传遮罩', () => {
  it('modal 透传到基座', async () => {
    wrapper = mount(EbPopover, {
      props: { title: '筛选条件', modal: true },
      slots: { default: '<button class="t">打开</button>', content: '<div>面板</div>' },
      attachTo: document.body,
    })
    await nextTick()
    document.querySelector('.eb-popper-trigger .t').click()
    await nextTick()
    await wait()
    expect(mask()).not.toBeNull()
    expect(mask().classList.contains('is-modal-blur')).toBe(true)
  })
})

describe('EbDialog 遮罩模糊', () => {
  const mountDialog = (props = {}) =>
    mount(EbDialog, {
      props: { modelValue: true, title: '确认', ...props },
      slots: { default: '内容' },
      attachTo: document.body,
    })

  const overlay = () => document.querySelector('.eb-overlay')

  it('默认开启模糊（较少强度）', async () => {
    wrapper = mountDialog()
    await nextTick()
    expect(overlay()).not.toBeNull()
    expect(overlay().classList.contains('is-modal-blur')).toBe(true)
    // 未指定强度时不写实例变量，交给令牌 --eb-mask-blur
    expect(overlay().style.getPropertyValue('--eb-dialog-modal-blur')).toBe('')
  })

  it('modal-blur=false 退回纯色遮罩', async () => {
    wrapper = mountDialog({ modalBlur: false })
    await nextTick()
    expect(overlay().classList.contains('is-modal-blur')).toBe(false)
  })

  it('指定强度时写到实例变量上', async () => {
    wrapper = mountDialog({ modalBlur: 6 })
    await nextTick()
    expect(overlay().style.getPropertyValue('--eb-dialog-modal-blur')).toBe('6px')
  })

  it('modal=false（无遮罩模式）不加模糊类', async () => {
    wrapper = mountDialog({ modal: false })
    await nextTick()
    expect(overlay().classList.contains('is-modal-blur')).toBe(false)
  })
})

describe('遮罩令牌', () => {
  const read = (rel) => readFileSync(resolve(here, '../src/styles', rel), 'utf8')

  it('浅色与暗色都定义了模糊底色与默认强度', () => {
    expect(read('variables.css')).toMatch(/--eb-mask-bg:/)
    expect(read('variables.css')).toMatch(/--eb-mask-blur:\s*2px/)
    expect(read('dark.css')).toMatch(/--eb-mask-bg:/)
  })

  it('默认强度停在「失焦」这一档，不超过 2px——再高正文就糊成色块', () => {
    const value = Number(read('variables.css').match(/--eb-mask-blur:\s*(\d+(?:\.\d+)?)px/)[1])
    expect(value).toBeLessThanOrEqual(2)
  })

  it('抽屉跟随同一个强度令牌，不再自己写更重的档位', () => {
    const css = read('variables.css')
    expect(css).toMatch(/--eb-drawer-modal-blur:\s*var\(--eb-mask-blur\)/)
    expect(read('../components/drawer/style.css')).not.toMatch(/blur\([^)]*,\s*6px\)/)
  })

  it('浮层遮罩只另给更浅的底色，强度沿用全局令牌', () => {
    const light = read('variables.css')
    const dark = read('dark.css')
    expect(light).toMatch(/--eb-popper-mask-bg:/)
    expect(light).not.toMatch(/--eb-popper-mask-blur:/)
    expect(dark).toMatch(/--eb-popper-mask-bg:/)
  })
})
