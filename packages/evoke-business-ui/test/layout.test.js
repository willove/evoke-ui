import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EbContainer from '../src/components/container/index.vue'
import EbHeader from '../src/components/header/index.vue'
import EbAside from '../src/components/aside/index.vue'
import EbMain from '../src/components/main/index.vue'
import EbFooter from '../src/components/footer/index.vue'
import EbRow from '../src/components/row/index.vue'
import EbCol from '../src/components/col/index.vue'
import EbSpace from '../src/components/space/index.vue'
import EbScrollbar from '../src/components/scrollbar/index.vue'
import EbStack from '../src/components/stack/index.vue'

const LAYOUT = { components: { EbContainer, EbHeader, EbAside, EbMain, EbFooter } }

describe('布局五件（Container/Header/Aside/Main/Footer）', () => {
  it('Container 默认 horizontal', () => {
    const wrapper = mount(EbContainer, { slots: { default: 'x' } })
    expect(wrapper.classes()).toContain('eb-container')
    expect(wrapper.classes()).not.toContain('is-vertical')
  })

  it('direction 显式指定', () => {
    expect(mount(EbContainer, { props: { direction: 'vertical' } }).classes()).toContain('is-vertical')
    expect(mount(EbContainer, { props: { direction: 'horizontal' } }).classes()).not.toContain('is-vertical')
  })

  it('自动检测：子级含 EbHeader → vertical', () => {
    const wrapper = mount(
      {
        ...LAYOUT,
        template: `<eb-container><eb-header>top</eb-header><eb-main>content</eb-main></eb-container>`,
      },
      { slots: {} },
    )
    expect(wrapper.find('.eb-container').classes()).toContain('is-vertical')
  })

  it('自动检测：仅 EbAside/Main → horizontal', () => {
    const wrapper = mount({
      ...LAYOUT,
      template: `<eb-container><eb-aside/><eb-main/></eb-container>`,
    })
    expect(wrapper.find('.eb-container').classes()).not.toContain('is-vertical')
  })

  it('Header/Footer 高度、Aside 宽度透传 + 原生标签', () => {
    const header = mount(EbHeader, { props: { height: '80px' } })
    expect(header.element.tagName).toBe('HEADER')
    expect(header.attributes('style')).toContain('height: 80px')
    const aside = mount(EbAside, { props: { width: '240px' } })
    expect(aside.element.tagName).toBe('ASIDE')
    expect(aside.attributes('style')).toContain('width: 240px')
    const footer = mount(EbFooter)
    expect(footer.element.tagName).toBe('FOOTER')
    const main = mount(EbMain)
    expect(main.element.tagName).toBe('MAIN')
  })
})

describe('EbRow / EbCol', () => {
  it('Row justify/align 修饰类', () => {
    const wrapper = mount(EbRow, { props: { justify: 'center', align: 'middle' }, slots: { default: 'x' } })
    expect(wrapper.classes()).toContain('eb-row')
    expect(wrapper.classes()).toContain('is-justify-center')
    expect(wrapper.classes()).toContain('is-align-middle')
  })

  it('gutter 负 margin + 列 padding', () => {
    const wrapper = mount(
      {
        components: { EbRow, EbCol },
        template: `<eb-row :gutter="20"><eb-col :span="12">a</eb-col></eb-row>`,
      },
    )
    expect(wrapper.find('.eb-row').attributes('style')).toContain('margin-left: -10px')
    const col = wrapper.find('.eb-col')
    expect(col.attributes('style')).toContain('padding-left: 10px')
    expect(col.classes()).toContain('eb-col-12')
  })

  it('Col span/offset/push/pull 类', () => {
    const wrapper = mount(EbCol, { props: { span: 8, offset: 2, push: 1, pull: 0 } })
    expect(wrapper.classes()).toContain('eb-col-8')
    expect(wrapper.classes()).toContain('eb-col-offset-2')
    expect(wrapper.classes()).toContain('eb-col-push-1')
  })

  it('Col 响应式对象（md: {span, offset}）', () => {
    const wrapper = mount(EbCol, { props: { md: { span: 12, offset: 3 } } })
    expect(wrapper.classes()).toContain('eb-col-md-12')
    expect(wrapper.classes()).toContain('eb-col-md-offset-3')
  })

  it('Col 响应式数字（lg: 6）', () => {
    expect(mount(EbCol, { props: { lg: 6 } }).classes()).toContain('eb-col-lg-6')
  })

  it('自定义 tag', () => {
    expect(mount(EbRow, { props: { tag: 'ul' } }).element.tagName).toBe('UL')
    expect(mount(EbCol, { props: { tag: 'li' } }).element.tagName).toBe('LI')
  })
})

describe('EbSpace', () => {
  it('item 包装', () => {
    const wrapper = mount(EbSpace, { slots: { default: '<a>1</a><b>2</b>' } })
    expect(wrapper.classes()).toContain('eb-space')
    expect(wrapper.classes()).toContain('eb-space--horizontal')
    expect(wrapper.findAll('.eb-space__item')).toHaveLength(2)
  })

  it('direction/wrap/alignment', () => {
    const wrapper = mount(EbSpace, {
      props: { direction: 'vertical', wrap: true, alignment: 'center' },
      slots: { default: '<a>1</a>' },
    })
    expect(wrapper.classes()).toContain('eb-space--vertical')
    expect(wrapper.classes()).toContain('is-wrap')
    expect(wrapper.attributes('style')).toContain('align-items: center')
  })

  it('size 枚举与数字映射为 gap 变量', () => {
    const s = mount(EbSpace, { props: { size: 'large' }, slots: { default: 'x' } })
    expect(s.attributes('style')).toContain('--eb-space-gap-x: 16px')
    const n = mount(EbSpace, { props: { size: 24 }, slots: { default: 'x' } })
    expect(n.attributes('style')).toContain('--eb-space-gap-x: 24px')
  })

  it('size 数组 [x, y]', () => {
    const wrapper = mount(EbSpace, { props: { size: [10, 20] }, slots: { default: 'x' } })
    expect(wrapper.attributes('style')).toContain('--eb-space-gap-x: 10px')
    expect(wrapper.attributes('style')).toContain('--eb-space-gap-y: 20px')
  })

  it('fill 撑满', () => {
    const wrapper = mount(EbSpace, { props: { fill: true }, slots: { default: 'x' } })
    expect(wrapper.classes()).toContain('is-fill')
  })
})

describe('EbScrollbar', () => {
  it('wrap/view 结构', () => {
    const wrapper = mount(EbScrollbar, { props: { height: '200px' }, slots: { default: '内容' } })
    expect(wrapper.classes()).toContain('eb-scrollbar')
    expect(wrapper.find('.eb-scrollbar__wrap').exists()).toBe(true)
    expect(wrapper.find('.eb-scrollbar__view').text()).toBe('内容')
    expect(wrapper.find('.eb-scrollbar__wrap').attributes('style')).toContain('height: 200px')
    expect(wrapper.find('.eb-scrollbar__bar.is-horizontal').exists()).toBe(true)
    expect(wrapper.find('.eb-scrollbar__bar.is-vertical').exists()).toBe(true)
  })

  it('maxHeight 透传', () => {
    const wrapper = mount(EbScrollbar, { props: { maxHeight: '100px' } })
    expect(wrapper.find('.eb-scrollbar__wrap').attributes('style')).toContain('max-height: 100px')
  })

  it('native 模式隐藏自绘 bar', () => {
    const wrapper = mount(EbScrollbar, { props: { native: true } })
    expect(wrapper.find('.eb-scrollbar__bar').exists()).toBe(false)
  })

  it('scroll 事件 + thumb 几何换算', async () => {
    const wrapper = mount(EbScrollbar, { props: { height: '100px' }, slots: { default: 'x' }, attachTo: document.body })
    const wrap = wrapper.find('.eb-scrollbar__wrap')
    // jsdom 无真实布局：手动设置 scroll 状态
    Object.defineProperty(wrap.element, 'scrollTop', { value: 50, configurable: true })
    Object.defineProperty(wrap.element, 'scrollHeight', { value: 300, configurable: true })
    Object.defineProperty(wrap.element, 'clientHeight', { value: 100, configurable: true })
    await wrap.trigger('scroll')
    expect(wrapper.emitted('scroll')[0][0].scrollTop).toBe(50)
    const thumb = wrapper.find('.eb-scrollbar__bar.is-vertical .eb-scrollbar__thumb')
    // thumb 高 = 100/300*100 ≈ 33.33px；translateY = 50/200*(100-33.3) ≈ 16.67px
    expect(thumb.attributes('style')).toContain('height: 33.33')
    expect(thumb.attributes('style')).toContain('translateY(16.66')
    wrapper.unmount()
  })

  it('expose setScrollTop/scrollTo/update', () => {
    const wrapper = mount(EbScrollbar, { attachTo: document.body })
    expect(typeof wrapper.vm.setScrollTop).toBe('function')
    expect(() => wrapper.vm.update()).not.toThrow()
    expect(() => wrapper.vm.scrollTo({ top: 10 })).not.toThrow()
    wrapper.unmount()
  })
})

describe('EbStack', () => {
  it('双 class + variant/direction 修饰类 + item 渲染', () => {
    const wrapper = mount(EbStack, {
      props: { items: ['a', 'b', 'c'], direction: 'top' },
    })
    expect(wrapper.classes()).toContain('eb-stack')
    expect(wrapper.classes()).toContain('eb-stack--card')
    expect(wrapper.classes()).toContain('eb-stack--dir-top')
    expect(wrapper.findAll('.eb-stack__item')).toHaveLength(3)
    expect(wrapper.findAll('.eb-stack__card')).toHaveLength(3)
  })

  it('circular 变体渲染圆形 + img', () => {
    const wrapper = mount(EbStack, {
      props: { items: [{ src: 'x.png' }, 'b'], variant: 'circular' },
    })
    expect(wrapper.findAll('.eb-stack__circle')).toHaveLength(2)
    expect(wrapper.find('.eb-stack__circle img').attributes('src')).toBe('x.png')
    expect(wrapper.findAll('.eb-stack__text')).toHaveLength(1)
  })

  it('顶卡点击 cycle：emit cycle + 动画后重排', async () => {
    const wrapper = mount(EbStack, { props: { items: [1, 2, 3], duration: 30 }, attachTo: document.body })
    await wrapper.findAll('.eb-stack__item')[0].trigger('click')
    const emitted = wrapper.findComponent(EbStack).emitted('cycle')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toBe(1)
    expect(emitted[0][1]).toBe(2)
    // 等 leave(0.6*30=18ms) + enter(0.7*30=21ms)
    await new Promise((r) => setTimeout(r, 80))
    const items = wrapper.vm.items
    expect(items.map((i) => i.data)).toEqual([2, 3, 1])
    wrapper.unmount()
  })

  it('clickMode=remove：emit remove + 移除顶卡', async () => {
    const wrapper = mount(EbStack, { props: { items: [1, 2], clickMode: 'remove', duration: 30 }, attachTo: document.body })
    await wrapper.findAll('.eb-stack__item')[0].trigger('click')
    expect(wrapper.findComponent(EbStack).emitted('remove')).toHaveLength(1)
    await new Promise((r) => setTimeout(r, 60))
    expect(wrapper.vm.items.map((i) => i.data)).toEqual([2])
    wrapper.unmount()
  })

  it('hoverPeel：非顶卡点击提升到顶（promote）', async () => {
    const wrapper = mount(EbStack, { props: { items: [1, 2, 3], hoverPeel: true, duration: 20 }, attachTo: document.body })
    await wrapper.findAll('.eb-stack__item')[2].trigger('click')
    const emitted = wrapper.findComponent(EbStack).emitted('promote')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toBe(3)
    await nextTick()
    expect(wrapper.vm.items.map((i) => i.data)).toEqual([3, 1, 2])
    wrapper.unmount()
  })

  it('expose cycle/remove 直接调用', async () => {
    const wrapper = mount(EbStack, { props: { items: [1, 2], duration: 20 }, attachTo: document.body })
    expect(typeof wrapper.vm.cycle).toBe('function')
    wrapper.vm.remove()
    expect(wrapper.findComponent(EbStack).emitted('remove')).toHaveLength(1)
    await new Promise((r) => setTimeout(r, 60))
    expect(wrapper.vm.items).toHaveLength(1)
    wrapper.unmount()
  })

  it('item 插槽自定义渲染', () => {
    const wrapper = mount(EbStack, {
      props: { items: ['x'] },
      slots: { item: '<template #item="{item}"><b class="custom">{{item}}</b></template>' },
    })
    expect(wrapper.find('.custom').text()).toBe('x')
  })

  it('占位等于可见范围：三张卡 220 × (100 + 2 × 12)，四周没有多余留白', () => {
    const wrapper = mount(EbStack, { props: { items: ['a', 'b', 'c'] } })
    expect(wrapper.element.style.width).toBe('220px')
    expect(wrapper.element.style.height).toBe('124px')
    const items = wrapper.findAll('.eb-stack__item')
    // direction=bottom：顶卡在最下，往上每张退 12px
    expect(items[0].element.style.top).toBe('24px')
    expect(items[0].element.style.left).toBe('0px')
    expect(items[2].element.style.top).toBe('0px')
    expect(items[0].element.style.zIndex).toBe('3')
    wrapper.unmount()
  })

  it('width / height / padding 进入占位；空堆保持一张卡的占位', () => {
    const wrapper = mount(EbStack, {
      props: { items: ['a', 'b', 'c'], width: 300, height: 120, padding: 20, direction: 'right' },
    })
    // 300 + 2 × 12 + 2 × 20 = 364；120 + 2 × 20 = 160
    expect(wrapper.element.style.width).toBe('364px')
    expect(wrapper.element.style.height).toBe('160px')
    expect(wrapper.findAll('.eb-stack__item')[0].element.style.width).toBe('300px')
    expect(wrapper.findAll('.eb-stack__item')[0].element.style.left).toBe('44px')
    expect(wrapper.findAll('.eb-stack__item')[0].element.style.top).toBe('20px')
    wrapper.unmount()

    const empty = mount(EbStack, { props: { items: [] } })
    expect(empty.element.style.width).toBe('220px')
    expect(empty.element.style.height).toBe('100px')
    empty.unmount()
  })

  it('圆形占位：直径 + 层间错开（直径的 0.55 倍），文字随直径放大', () => {
    const wrapper = mount(EbStack, {
      props: { items: ['张', '李', '王'], variant: 'circular', size: 56, direction: 'right' },
    })
    // 56 + 2 × 31 = 118
    expect(wrapper.element.style.width).toBe('118px')
    expect(wrapper.element.style.height).toBe('56px')
    expect(wrapper.find('.eb-stack__circle').element.style.getPropertyValue('--eb-stack-text-size')).toBe('23px')
    wrapper.unmount()
  })

  it('根元素是 group；顶卡可聚焦，压在下面的卡片对键盘与读屏隐藏', () => {
    const wrapper = mount(EbStack, { props: { items: ['a', 'b', 'c'] } })
    expect(wrapper.attributes('role')).toBe('group')
    const items = wrapper.findAll('.eb-stack__item')
    expect(items[0].attributes('role')).toBe('button')
    expect(items[0].attributes('tabindex')).toBe('0')
    expect(items[0].attributes('aria-hidden')).toBeUndefined()
    expect(items[1].attributes('tabindex')).toBe('-1')
    expect(items[1].attributes('aria-hidden')).toBe('true')
    expect(items[0].classes()).toContain('is-actionable')
    expect(items[1].classes()).not.toContain('is-actionable')
    wrapper.unmount()
  })

  it('hover-peel 下每张卡都可聚焦', () => {
    const wrapper = mount(EbStack, { props: { items: ['a', 'b'], hoverPeel: true } })
    const items = wrapper.findAll('.eb-stack__item')
    expect(items[1].attributes('tabindex')).toBe('0')
    expect(items[1].attributes('aria-hidden')).toBeUndefined()
    expect(items.every((item) => item.classes().includes('is-actionable'))).toBe(true)
    wrapper.unmount()
  })

  it('Enter / 空格等同点击：换下一张、移除、提起下层卡片', async () => {
    const wrapper = mount(EbStack, { props: { items: [1, 2, 3], duration: 20 }, attachTo: document.body })
    await wrapper.findAll('.eb-stack__item')[0].trigger('keydown', { key: 'Enter' })
    expect(wrapper.findComponent(EbStack).emitted('cycle')).toHaveLength(1)
    expect(wrapper.findComponent(EbStack).emitted('remove')).toBeUndefined()
    await new Promise((r) => setTimeout(r, 60))
    wrapper.unmount()

    const removing = mount(EbStack, { props: { items: [1, 2], clickMode: 'remove', duration: 20 }, attachTo: document.body })
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    removing.findAll('.eb-stack__item')[0].element.dispatchEvent(space)
    await nextTick()
    expect(space.defaultPrevented).toBe(true)
    expect(removing.findComponent(EbStack).emitted('remove')).toHaveLength(1)
    await new Promise((r) => setTimeout(r, 60))
    removing.unmount()

    const peeling = mount(EbStack, { props: { items: [1, 2, 3], hoverPeel: true, duration: 20 }, attachTo: document.body })
    await peeling.findAll('.eb-stack__item')[2].trigger('keydown', { key: 'Enter' })
    expect(peeling.findComponent(EbStack).emitted('promote')).toHaveLength(1)
    await nextTick()
    expect(peeling.vm.items.map((i) => i.data)).toEqual([3, 1, 2])
    peeling.unmount()
  })

  it('键盘换掉顶卡后，焦点交给新的顶卡', async () => {
    const wrapper = mount(EbStack, { props: { items: [1, 2, 3], duration: 20 }, attachTo: document.body })
    wrapper.findAll('.eb-stack__item')[0].element.focus()
    expect(document.activeElement.textContent.trim()).toBe('1')
    await wrapper.findAll('.eb-stack__item')[0].trigger('keydown', { key: 'Enter' })
    await new Promise((r) => setTimeout(r, 120))
    expect(document.activeElement.classList.contains('is-top')).toBe(true)
    expect(document.activeElement.textContent.trim()).toBe('2')
    wrapper.unmount()
  })

  it('外部整体替换 items 时同步，换回原数组也同步', async () => {
    const first = [1, 2]
    const second = [3]
    const wrapper = mount(EbStack, { props: { items: first } })
    await wrapper.setProps({ items: second })
    expect(wrapper.vm.items.map((i) => i.data)).toEqual([3])
    await wrapper.setProps({ items: first })
    expect(wrapper.vm.items.map((i) => i.data)).toEqual([1, 2])
    wrapper.unmount()
  })
})
