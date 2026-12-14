import { mount } from '@vue/test-utils'
import { createCommentVNode, h, nextTick, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import EbInspector from '../src/components/inspector/index.vue'
import { closeAllPoppers, openPopperCount } from '../src/composables/usePopperStack'

const mountInspector = (options = {}) =>
  mount(EbInspector, {
    props: { modelValue: true, title: '订单', ...options.props },
    slots: { default: () => h('div', { class: 'detail' }, '内容') },
    attachTo: document.body,
    ...options,
  })

const asideOf = (wrapper) => wrapper.find('.eb-inspector')

describe('EbInspector 显示条件', () => {
  it('打开且有内容时显示', async () => {
    const wrapper = mountInspector()
    await nextTick()
    expect(asideOf(wrapper).element.style.display).not.toBe('none')
    wrapper.unmount()
  })

  it('关闭时不显示', async () => {
    const wrapper = mountInspector({ props: { modelValue: false } })
    await nextTick()
    expect(asideOf(wrapper).element.style.display).toBe('none')
    wrapper.unmount()
  })

  it('打开但插槽无内容时不显示——切页只清数据忘记关开合，不会留下一块白', async () => {
    const empty = ref(true)
    const wrapper = mount(EbInspector, {
      props: { modelValue: true, title: '订单' },
      slots: { default: () => (empty.value ? [] : [h('div', '内容')]) },
      attachTo: document.body,
    })
    await nextTick()
    expect(asideOf(wrapper).element.style.display).toBe('none')
    wrapper.unmount()
  })

  it('内容从有到空时收回，从空到有再出现', async () => {
    const empty = ref(false)
    const wrapper = mount(EbInspector, {
      props: { modelValue: true, title: '订单' },
      slots: { default: () => (empty.value ? [] : [h('div', '内容')]) },
      attachTo: document.body,
    })
    await nextTick()
    expect(asideOf(wrapper).element.style.display).not.toBe('none')

    empty.value = true
    await nextTick()
    await nextTick()
    expect(asideOf(wrapper).element.style.display).toBe('none')

    empty.value = false
    await nextTick()
    await nextTick()
    expect(asideOf(wrapper).element.style.display).not.toBe('none')
    wrapper.unmount()
  })

  it('内容变空后同时出栈，不留失效登记', async () => {
    const empty = ref(false)
    const before = openPopperCount()
    const wrapper = mount(EbInspector, {
      props: { modelValue: true, title: '订单' },
      slots: { default: () => (empty.value ? [] : [h('div', '内容')]) },
      attachTo: document.body,
    })
    await nextTick()
    expect(openPopperCount()).toBe(before + 1)

    empty.value = true
    await nextTick()
    await nextTick()
    expect(openPopperCount()).toBe(before)
    wrapper.unmount()
  })

  it('纯空白文本与注释不算内容', async () => {
    const wrapper = mount(EbInspector, {
      props: { modelValue: true, title: '订单' },
      slots: {
        // 业务写 <template v-if="cond" #inspector> 时，条件为假只会剩一个注释节点
        default: () => ['   ', createCommentVNode('v-if'), createCommentVNode('v-if')],
      },
      attachTo: document.body,
    })
    await nextTick()
    expect(asideOf(wrapper).element.style.display).toBe('none')
    wrapper.unmount()
  })
})

describe('EbInspector 遮罩', () => {
  /** 遮罩带 Transition，离开要等一帧才摘掉节点 */
  const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms))
  const backdropOf = (wrapper) => wrapper.find('.eb-inspector__backdrop')

  it('浮起形态默认带遮罩（模糊档），打开时锁页面滚动', async () => {
    const wrapper = mountInspector()
    await nextTick()
    expect(backdropOf(wrapper).exists()).toBe(true)
    expect(backdropOf(wrapper).classes()).toContain('is-modal-blur')
    expect(document.body.style.overflow).toBe('hidden')
    wrapper.unmount()
    expect(document.body.style.overflow).not.toBe('hidden')
  })

  it('modal=false 不铺遮罩，页面照常可点', async () => {
    const wrapper = mountInspector({ props: { modelValue: true, title: '订单', modal: false } })
    await nextTick()
    expect(backdropOf(wrapper).exists()).toBe(false)
    expect(document.body.style.overflow).not.toBe('hidden')
    wrapper.unmount()
  })

  it('流内并排形态不遮罩——它本身就是布局的一列', async () => {
    const wrapper = mountInspector({ props: { modelValue: true, title: '订单', docked: false } })
    await nextTick()
    expect(backdropOf(wrapper).exists()).toBe(false)
    wrapper.unmount()
  })

  it('modal-blur=false 只留纯色底；数字强度写到实例变量', async () => {
    let wrapper = mountInspector({ props: { modelValue: true, title: '订单', modalBlur: false } })
    await nextTick()
    expect(backdropOf(wrapper).classes()).not.toContain('is-modal-blur')
    wrapper.unmount()

    wrapper = mountInspector({ props: { modelValue: true, title: '订单', modalBlur: 8 } })
    await nextTick()
    expect(
      backdropOf(wrapper).element.style.getPropertyValue('--eb-inspector-modal-blur'),
    ).toBe('8px')
    wrapper.unmount()
  })

  it('点遮罩即关闭（发 update:modelValue=false）', async () => {
    const wrapper = mountInspector()
    await nextTick()
    await backdropOf(wrapper).trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('关闭后遮罩摘掉、滚动锁一起归还', async () => {
    const wrapper = mountInspector()
    await nextTick()
    await wrapper.setProps({ modelValue: false })
    await nextTick()
    await wait()
    expect(backdropOf(wrapper).exists()).toBe(false)
    expect(document.body.style.overflow).not.toBe('hidden')
    wrapper.unmount()
  })
})

describe('EbInspector 与浮起层栈', () => {
  it('打开时入栈，closeAllPoppers() 能把它收起来', async () => {
    const before = openPopperCount()
    const wrapper = mountInspector()
    await nextTick()
    expect(openPopperCount()).toBe(before + 1)

    const closed = closeAllPoppers()
    expect(closed).toBeGreaterThanOrEqual(1)
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('关闭后出栈', async () => {
    const before = openPopperCount()
    const wrapper = mountInspector({ props: { modelValue: false } })
    await nextTick()
    expect(openPopperCount()).toBe(before)
    wrapper.unmount()
  })

  it('卸载后不留登记——否则切换后 closeAllPoppers() 会命中失效实例', async () => {
    const before = openPopperCount()
    const wrapper = mountInspector()
    await nextTick()
    expect(openPopperCount()).toBe(before + 1)
    wrapper.unmount()
    expect(openPopperCount()).toBe(before)
  })
})
