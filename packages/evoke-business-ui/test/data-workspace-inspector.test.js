import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import EbDataWorkspace from '../src/components/data-workspace/index.vue'
import EbInspector from '../src/components/inspector/index.vue'

/**
 * 上下文面板的开合契约。
 *
 * 默认非受控：内部持有状态，openInspector() / closeInspector() 或点击关闭来改。
 * 传了 inspector-open 即受控：面板只听外部，内部方法只发 update:inspector-open。
 *
 * 注意它表示「要不要打开」，不等于「此刻是否看得见」——面板没有内容时不显示，
 * 所以清空详情数据不会在页面上留下一块白。
 */

const mountWith = (props = {}, detail = () => h('div', { class: 'detail' }, '订单详情')) =>
  mount(EbDataWorkspace, {
    props: { title: '订单管理', ...props },
    slots: { inspector: detail },
    attachTo: document.body,
  })

const inspectorOf = (w) => w.findComponent(EbInspector)

describe('EbDataWorkspace 上下文面板：非受控（默认）', () => {
  it('初始关闭；调用 openInspector() 后打开', async () => {
    const w = mountWith()
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(false)

    w.vm.openInspector()
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(true)
    expect(w.find('.eb-workspace__body').classes()).toContain('is-inspected')
    w.unmount()
  })

  it('调用 closeInspector() 后关闭', async () => {
    const w = mountWith()
    w.vm.openInspector()
    await nextTick()
    w.vm.closeInspector()
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(false)
    w.unmount()
  })

  it('非 default 状态下不允许打开，且自动关闭已打开的', async () => {
    const state = ref('default')
    const w = mountWith({ state: state.value, 'onUpdate:state': (v) => (state.value = v) })
    w.vm.openInspector()
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(true)

    await w.setProps({ state: 'loading' })
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(false)

    w.vm.openInspector()
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(false)
    w.unmount()
  })

  it('开合变化都会发出 update:inspector-open，供外部监听', async () => {
    const w = mountWith()
    w.vm.openInspector()
    await nextTick()
    expect(w.emitted('update:inspector-open')?.at(-1)).toEqual([true])

    w.vm.closeInspector()
    await nextTick()
    expect(w.emitted('update:inspector-open')?.at(-1)).toEqual([false])
    w.unmount()
  })
})

describe('EbDataWorkspace 上下文面板：受控（传 inspector-open）', () => {
  it('传 false 时内部方法打不开，只发事件', async () => {
    const w = mountWith({ inspectorOpen: false })
    w.vm.openInspector()
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(false)
    expect(w.emitted('update:inspector-open')?.at(-1)).toEqual([true])
    w.unmount()
  })

  it('传 true 时直接打开', async () => {
    const w = mountWith({ inspectorOpen: true })
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(true)
    w.unmount()
  })

  it('外部把值改回 false 即关闭', async () => {
    const w = mountWith({ inspectorOpen: true })
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(true)

    await w.setProps({ inspectorOpen: false })
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(false)
    w.unmount()
  })

  it('点击关闭只发事件，不会自己改受控值', async () => {
    const w = mountWith({ inspectorOpen: true })
    await nextTick()
    await w.find('.eb-inspector__close').trigger('click')
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(true)
    expect(w.emitted('update:inspector-open')?.at(-1)).toEqual([false])
    w.unmount()
  })

  it('受控值表示「要不要打开」：内容为空时仍不显示，但值不被改写', async () => {
    const detail = ref(null)
    const w = mount(EbDataWorkspace, {
      props: { title: '订单管理', inspectorOpen: true },
      slots: { inspector: () => (detail.value ? [h('div', '订单详情')] : []) },
      attachTo: document.body,
    })
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(true)
    expect(w.find('.eb-inspector').element.style.display).toBe('none')
    expect(w.emitted('update:inspector-open')).toBeUndefined()

    detail.value = { id: 1 }
    await nextTick()
    await nextTick()
    expect(w.find('.eb-inspector').element.style.display).not.toBe('none')
    w.unmount()
  })

  it('从受控切回非受控时，停在最后一次操作的位置', async () => {
    const w = mountWith({ inspectorOpen: true })
    await nextTick()
    await w.setProps({ inspectorOpen: undefined })
    await nextTick()
    expect(inspectorOf(w).props('modelValue')).toBe(true)
    w.unmount()
  })
})
