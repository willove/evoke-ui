import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import EbTitle from '../src/components/typography/title.vue'
import EbParagraph from '../src/components/typography/paragraph.vue'
import EbText from '../src/components/text/index.vue'
import EbAnchor from '../src/components/anchor/index.vue'
import EbAnchorLink from '../src/components/anchor/link.vue'
import EbFloatButton from '../src/components/float-button/index.vue'
import EbFloatButtonGroup from '../src/components/float-button/group.vue'

/**
 * Typography 家族 / Anchor / FloatButton
 */

describe('EbTitle / EbParagraph', () => {
  it('Title：level 映射类与语义标签', () => {
    const h3 = mount(EbTitle, { props: { level: 3 }, slots: { default: '卡片标题' } })
    expect(h3.element.tagName).toBe('H3')
    expect(h3.classes()).toContain('eb-title--level-3')
    expect(h3.text()).toBe('卡片标题')
    h3.unmount()
    // tag 覆盖
    const div = mount(EbTitle, { props: { level: 1, tag: 'div' } })
    expect(div.element.tagName).toBe('DIV')
    div.unmount()
  })

  it('Paragraph：ellipsis 行数注入 line-clamp', () => {
    const p = mount(EbParagraph, { props: { ellipsis: { rows: 2 } }, slots: { default: '长文本' } })
    expect(p.classes()).toContain('is-ellipsis')
    expect(p.attributes('style')).toContain('-webkit-line-clamp: 2')
    p.unmount()
    const off = mount(EbParagraph, { slots: { default: 'x' } })
    expect(off.classes()).not.toContain('is-ellipsis')
    off.unmount()
  })

  it('Text：copyable 渲染复制按钮，copyText 生效', async () => {
    const t = mount(EbText, {
      props: { copyable: true, copyText: 'EB-1001' },
      slots: { default: '订单号' },
    })
    const btn = t.find('.eb-typography__copy')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')
    // jsdom execCommand 打桩
    const original = document.execCommand
    document.execCommand = () => true
    await btn.trigger('click')
    document.execCommand = original
    expect(t.emitted('copy').length).toBeGreaterThanOrEqual(1)
  })

  it('Text：行内语义标记', () => {
    const mark = mount(EbText, { props: { mark: true }, slots: { default: '标记' } })
    expect(mark.find('mark').exists()).toBe(true)
    mark.unmount()
    const code = mount(EbText, { props: { code: true }, slots: { default: 'const a = 1' } })
    expect(code.find('code').exists()).toBe(true)
    code.unmount()
  })
})

describe('EbAnchor', () => {
  function mountAnchor() {
    // 挂载目标区块
    for (const id of ['sec-a', 'sec-b']) {
      if (!document.getElementById(id)) {
        const el = document.createElement('div')
        el.id = id
        el.style.height = '100px'
        document.body.appendChild(el)
      }
    }
    return mount(
      defineComponent({
        components: { EbAnchor, EbAnchorLink },
        template: `
          <eb-anchor>
            <eb-anchor-link href="#sec-a" title="区块A" />
            <eb-anchor-link href="#sec-b" title="区块B" />
          </eb-anchor>
        `,
      }),
      { attachTo: document.body },
    )
  }

  it('渲染链接并注册到容器', async () => {
    const wrapper = mountAnchor()
    await nextTick()
    const links = wrapper.findAll('.eb-anchor-link')
    expect(links.length).toBe(2)
    expect(links[0].attributes('href')).toBe('#sec-a')
    wrapper.unmount()
    document.getElementById('sec-a')?.remove()
    document.getElementById('sec-b')?.remove()
  })

  it('点击链接触发 change 与 click', async () => {
    const wrapper = mountAnchor()
    await nextTick()
    await wrapper.findAll('.eb-anchor-link')[0].trigger('click')
    const clicks = wrapper.findComponent(EbAnchor).emitted('click')
    expect(clicks).toBeTruthy()
    wrapper.unmount()
    document.getElementById('sec-a')?.remove()
    document.getElementById('sec-b')?.remove()
  })

  it('target 内部容器滚动时按视口相对位置更新当前高亮', async () => {
    const scroller = document.createElement('div')
    scroller.id = 'anchor-box'
    scroller.scrollTo = ({ top }) => { scroller.scrollTop = top }
    let scrollY = 0
    Object.defineProperty(scroller, 'scrollTop', { get: () => scrollY, set: (v) => { scrollY = v }, configurable: true })
    Object.defineProperty(scroller, 'clientHeight', { value: 200, configurable: true })
    Object.defineProperty(scroller, 'scrollHeight', { value: 600, configurable: true })
    scroller.getBoundingClientRect = () => ({ top: 100, bottom: 300, left: 0, right: 300, width: 300, height: 200 })

    const secA = document.createElement('div')
    secA.id = 'box-a'
    secA.getBoundingClientRect = () => ({ top: 100 - scrollY, bottom: 300 - scrollY, left: 0, right: 300, width: 300, height: 200 })
    const secB = document.createElement('div')
    secB.id = 'box-b'
    secB.getBoundingClientRect = () => ({ top: 300 - scrollY, bottom: 500 - scrollY, left: 0, right: 300, width: 300, height: 200 })
    scroller.appendChild(secA)
    scroller.appendChild(secB)
    document.body.appendChild(scroller)

    const wrapper = mount(
      defineComponent({
        components: { EbAnchor, EbAnchorLink },
        template: `
          <eb-anchor target="#anchor-box" :offset-top="10">
            <eb-anchor-link href="#box-a" title="A" />
            <eb-anchor-link href="#box-b" title="B" />
          </eb-anchor>
        `,
      }),
      { attachTo: document.body },
    )
    await nextTick()
    expect(wrapper.findAll('.eb-anchor-link')[0].classes()).toContain('is-active')

    scrollY = 200
    scroller.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(wrapper.findAll('.eb-anchor-link')[1].classes()).toContain('is-active')

    wrapper.unmount()
    scroller.remove()
  })
})

describe('FloatButton Group', () => {
  it('Group：trigger 模式点击展开/收起', async () => {
    const wrapper = mount(EbFloatButtonGroup, {
      props: { trigger: 'plus' },
      slots: { default: '<eb-float-button icon="edit" />' },
      global: { components: { EbFloatButton } },
    })
    // 未展开：列表不存在
    expect(wrapper.find('.eb-float-button-group__list').exists()).toBe(false)
    await wrapper.find('.eb-float-button-group__trigger .eb-button').trigger('click')
    expect(wrapper.find('.eb-float-button-group__list').exists()).toBe(true)
    expect(wrapper.classes()).toContain('is-open')
    await wrapper.find('.eb-float-button-group__trigger .eb-button').trigger('click')
    expect(wrapper.find('.eb-float-button-group__list').exists()).toBe(false)
    wrapper.unmount()
  })

  it('Group：position-type absolute 应用定位样式与主按钮尺寸令牌', () => {
    const wrapper = mount(EbFloatButtonGroup, {
      props: { position: { right: 24, bottom: 24 }, positionType: 'absolute', size: 48, trigger: 'plus' },
    })
    expect(wrapper.attributes('style')).toContain('position: absolute')
    expect(wrapper.attributes('style')).toContain('right: 24px')
    expect(wrapper.attributes('style')).toContain('--eb-float-btn-size: 48px')
    wrapper.unmount()
  })

  it('Button：badge 与 tooltip 渲染', () => {
    const btn = mount(EbFloatButton, { props: { icon: 'notification', badgeValue: 8, tooltip: '消息' } })
    expect(btn.find('.eb-badge').exists()).toBe(true)
    expect(btn.find('.eb-float-button__tooltip').text()).toBe('消息')
    btn.unmount()
  })
})
