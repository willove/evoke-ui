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
