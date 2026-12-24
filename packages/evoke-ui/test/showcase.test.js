import { mount, describe, it, expect, vi, EvSearchBox, EvIconGrid, EvFeatureGrid, EvPricingCard, EvFaq, EvCodeBlock, EvStatistic, EvAlert, EvSection, EvCta, nextTick } from './helpers'

describe('EvSearchBox', () => {
  it('输入派发 v-model 与 search', async () => {
    const wrapper = mount(EvSearchBox, { props: { placeholder: 'Search 3229 icons' } })
    const input = wrapper.find('input')
    expect(input.attributes('placeholder')).toBe('Search 3229 icons')
    input.element.value = 'arrow'
    await input.trigger('input')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['arrow'])
    expect(wrapper.emitted('search')?.[0]).toEqual(['arrow'])
  })

  it('分类下拉渲染与切换（remixicon 分类位）', async () => {
    const wrapper = mount(EvSearchBox, {
      props: { categories: ['All', 'Arrows', 'System'], category: 'All' },
    })
    // 未展开时菜单不渲染；点触发器展开后选择
    expect(wrapper.find('.ev-select__menu').exists()).toBe(false)
    await wrapper.find('.ev-search-box__category .ev-select__trigger').trigger('click')
    const opts = wrapper.findAll('.ev-select__option')
    expect(opts).toHaveLength(3)
    await opts[1].trigger('click')
    expect(wrapper.emitted('update:category')?.[0]).toEqual(['Arrows'])
  })

  it('suffix 插槽渲染动作位', () => {
    const wrapper = mount(EvSearchBox, {
      slots: { suffix: '<button class="folder-btn">folder</button>' },
    })
    expect(wrapper.find('.folder-btn').exists()).toBe(true)
  })
})

describe('EvIconGrid', () => {
  it('自定义图标集：分类分节 + 计数胶囊 + 过滤', async () => {
    const icons = [
      { name: 'arrow-left', category: 'Arrows', paths: [{ d: 'M0 0h24v24H0z' }] },
      { name: 'arrow-right', category: 'Arrows', paths: [{ d: 'M0 0h24v24H0z' }] },
      { name: 'search-line', category: 'System', paths: [{ d: 'M0 0h24v24H0z' }] },
    ]
    const wrapper = mount(EvIconGrid, { props: { icons } })
    await nextTick()
    const sections = wrapper.findAll('.ev-icon-grid__section')
    expect(sections).toHaveLength(2)
    expect(sections[0].find('.ev-icon-grid__title').text()).toContain('Arrows')
    expect(sections[0].find('.ev-icon-grid__count').text()).toBe('2')
    expect(wrapper.findAll('.ev-icon-grid__cell')).toHaveLength(3)
  })

  it('关键词过滤与空态', async () => {
    const icons = [
      { name: 'arrow-left', category: 'Arrows', paths: [] },
      { name: 'search-line', category: 'System', paths: [] },
    ]
    const wrapper = mount(EvIconGrid, { props: { icons } })
    await nextTick()
    await wrapper.find('input').setValue('search')
    await nextTick()
    expect(wrapper.findAll('.ev-icon-grid__cell')).toHaveLength(1)
    await wrapper.find('input').setValue('zzz')
    await nextTick()
    expect(wrapper.find('.ev-icon-grid__state').text()).toContain('No icons found')
  })

  it('点击单元格派发 select 并复制图标名', async () => {
    const writeText = vi.fn().mockResolvedValue()
    Object.assign(navigator, { clipboard: { writeText } })
    const icons = [{ name: 'brush-line', category: 'Design', paths: [{ d: 'M0 0' }] }]
    const wrapper = mount(EvIconGrid, { props: { icons } })
    await nextTick()
    await wrapper.find('.ev-icon-grid__cell').trigger('click')
    expect(wrapper.emitted('select')?.[0]).toEqual(['brush-line'])
    expect(writeText).toHaveBeenCalledWith('brush-line')
    expect(wrapper.emitted('copy')?.[0]).toEqual(['brush-line'])
  })

  it('内置展示集动态加载后渲染分类网格', async () => {
    const wrapper = mount(EvIconGrid, { props: {} })
    // 等 onMounted 动态 import 完成
    await vi.waitFor(() => {
      expect(wrapper.findAll('.ev-icon-grid__section').length).toBeGreaterThan(5)
    }, { timeout: 3000 })
    const cells = wrapper.findAll('.ev-icon-grid__cell')
    expect(cells.length).toBeGreaterThan(300)
  })
})

describe('EvFeatureGrid', () => {
  const items = [
    { icon: 'check', title: 'Pixel Perfect', description: '手工对齐网格' },
    { icon: 'star', title: 'Vector' },
  ]

  it('bullets 行内特性条（remixicon hero）', () => {
    const wrapper = mount(EvFeatureGrid, { props: { items, variant: 'bullets' } })
    expect(wrapper.classes()).toContain('is-bullets')
    expect(wrapper.findAll('.ev-feature')).toHaveLength(2)
  })

  it('cards 特性卡与列数', () => {
    const wrapper = mount(EvFeatureGrid, { props: { items, variant: 'cards', columns: 2 } })
    expect(wrapper.classes()).toContain('is-columns-2')
    expect(wrapper.find('.ev-feature__description').exists()).toBe(true)
  })

  it('动态更换 items 后新节点同样获得入场动效（flush post）', async () => {
    const wrapper = mount(EvFeatureGrid, {
      props: { items: [{ title: 'A' }], variant: 'cards' },
    })
    expect(wrapper.findAll('.ev-feature')[0].classes()).toContain('ev-reveal')
    await wrapper.setProps({ items: [{ title: 'A' }, { title: 'B' }] })
    const nodes = wrapper.findAll('.ev-feature')
    expect(nodes).toHaveLength(2)
    expect(nodes[1].classes()).toContain('ev-reveal')
    expect(nodes[1].attributes('data-ev-reveal')).toBe('up')
  })
})

describe('EvPricingCard', () => {
  it('完整定价要素（launchos 语言）', () => {
    const wrapper = mount(EvPricingCard, {
      props: {
        title: '5 Devices',
        price: '¥115.0',
        originalPrice: '¥241.41',
        offerNote: 'macOS 27 Public Beta Offer',
        badge: 'SAVE 50%',
        features: ['5 Mac Licenses', 'Lifetime Updates'],
        actionText: 'Lifetime License',
        featured: true,
      },
    })
    expect(wrapper.find('.ev-pricing-card__badge').text()).toBe('SAVE 50%')
    expect(wrapper.find('.ev-pricing-card__original').text()).toBe('¥241.41')
    expect(wrapper.find('.ev-pricing-card__note').text()).toContain('Beta Offer')
    expect(wrapper.findAll('.ev-pricing-card__feature')).toHaveLength(2)
    expect(wrapper.classes()).toContain('is-featured')
    expect(wrapper.find('.ev-pricing-card__footer button').text()).toContain('Lifetime License')
  })

  it('点击动作按钮派发 action', async () => {
    const wrapper = mount(EvPricingCard, { props: { actionText: 'Buy' } })
    await wrapper.find('.ev-pricing-card__footer button').trigger('click')
    expect(wrapper.emitted('action')).toHaveLength(1)
  })
})

describe('EvFaq', () => {
  const items = [
    { question: 'Q1?', answer: 'A1' },
    { question: 'Q2?', answer: 'A2' },
  ]

  it('默认收起，点击展开（单开模式）', async () => {
    const wrapper = mount(EvFaq, { props: { items } })
    expect(wrapper.findAll('.ev-faq__item.is-open')).toHaveLength(0)
    await wrapper.findAll('.ev-faq__question')[0].trigger('click')
    expect(wrapper.findAll('.ev-faq__item.is-open')).toHaveLength(1)
    await wrapper.findAll('.ev-faq__question')[1].trigger('click')
    expect(wrapper.findAll('.ev-faq__item.is-open')).toHaveLength(1)
    expect(wrapper.findAll('.ev-faq__item.is-open')[0].find('.ev-faq__question-text').text()).toBe('Q2?')
  })

  it('multiple 允许多开，再点收起', async () => {
    const wrapper = mount(EvFaq, { props: { items, multiple: true, defaultOpen: 0 } })
    await wrapper.findAll('.ev-faq__question')[1].trigger('click')
    expect(wrapper.findAll('.ev-faq__item.is-open')).toHaveLength(2)
    await wrapper.findAll('.ev-faq__question')[0].trigger('click')
    expect(wrapper.findAll('.ev-faq__item.is-open')).toHaveLength(1)
  })
})

describe('EvCodeBlock', () => {
  it('渲染命令与提示符', () => {
    const wrapper = mount(EvCodeBlock, { props: { code: 'brew install --cask launchos', prefix: '$' } })
    expect(wrapper.find('.ev-code-block__prefix').text()).toBe('$')
    expect(wrapper.find('.ev-code-block__code').text()).toBe('brew install --cask launchos')
    expect(wrapper.find('.ev-code-block__copy').exists()).toBe(true)
  })

  it('点击复制并反馈', async () => {
    const writeText = vi.fn().mockResolvedValue()
    Object.assign(navigator, { clipboard: { writeText } })
    const wrapper = mount(EvCodeBlock, { props: { code: 'npm i ev-ui', showCopyText: true } })
    await wrapper.find('.ev-code-block__copy').trigger('click')
    expect(writeText).toHaveBeenCalledWith('npm i ev-ui')
    await nextTick()
    expect(wrapper.emitted('copy')?.[0]?.[0]).toBe('npm i ev-ui')
  })
})

describe('EvStatistic', () => {
  it('数值 + 标签', () => {
    const wrapper = mount(EvStatistic, { props: { value: '7.7K', label: 'GitHub Stars' }, })
    expect(wrapper.find('.ev-statistic__value').text()).toBe('7.7K')
    expect(wrapper.find('.ev-statistic__label').text()).toBe('GitHub Stars')
  })
})

describe('EvAlert', () => {
  it('pill 公告横幅形态 + 动作位', () => {
    const wrapper = mount(EvAlert, {
      props: { pill: true },
      slots: { default: 'Access 300,000 More Icons', action: '<a class="demo-link">→</a>' },
    })
    expect(wrapper.classes()).toContain('is-pill')
    expect(wrapper.find('.demo-link').exists()).toBe(true)
  })

  it('closable 关闭后隐藏', async () => {
    const wrapper = mount(EvAlert, { props: { closable: true }, slots: { default: 'hi' } })
    await wrapper.find('.ev-alert__close').trigger('click')
    expect(wrapper.classes()).toContain('is-hidden')
  })
})

describe('Showcase 组件无障碍与 Nuxt UI 对齐', () => {
  const faqItems = [
    { question: 'Q1', answer: 'A1' },
    { question: 'Q2', answer: 'A2' },
    { question: 'Q3', answer: 'A3' },
  ]

  it('EvFaq：trigger 与 region 双向关联，收起面板 inert，方向键/Home/End 移动焦点', async () => {
    const wrapper = mount(EvFaq, { props: { items: faqItems }, attachTo: document.body })
    const buttons = wrapper.findAll('.ev-faq__question')
    expect(buttons[0].attributes('aria-expanded')).toBe('false')
    expect(buttons[0].attributes('aria-controls')).toBe(wrapper.findAll('.ev-faq__answer-wrap')[0].attributes('id'))
    expect(wrapper.findAll('.ev-faq__answer-wrap')[0].attributes('aria-hidden')).toBe('true')
    expect(wrapper.findAll('.ev-faq__answer-wrap')[0].attributes('inert')).toBeDefined()

    await buttons[0].trigger('click')
    expect(buttons[0].attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('.ev-faq__answer-wrap')[0].attributes('inert')).toBeUndefined()

    buttons[0].element.focus()
    buttons[0].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement).toBe(buttons[1].element)
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    expect(document.activeElement).toBe(buttons[0].element)
    buttons[0].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    expect(document.activeElement).toBe(buttons[2].element)
    buttons[2].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    expect(document.activeElement).toBe(buttons[0].element)
    wrapper.unmount()
  })

  it('EvSearchBox：远程 combobox 用 activedescendant 且 option 不嵌 button', async () => {
    vi.useFakeTimers()
    try {
      const remote = vi.fn(async () => [{ title: '杭州', description: '华东' }, { title: '湖州' }])
      const wrapper = mount(EvSearchBox, { props: { remote, debounce: 50 }, attachTo: document.body })
      const input = wrapper.find('input')
      input.element.focus()
      await input.trigger('focus')
      await input.setValue('杭')
      vi.advanceTimersByTime(60)
      await vi.runAllTimersAsync()
      await nextTick()

      const options = wrapper.findAll('[role="option"]')
      expect(options).toHaveLength(2)
      expect(options[0].find('button').exists()).toBe(false)
      expect(input.attributes('aria-controls')).toBe(wrapper.find('[role="listbox"]').attributes('id'))
      expect(input.attributes('aria-activedescendant')).toBe(options[0].attributes('id'))

      await input.trigger('keydown', { key: 'ArrowDown' })
      expect(input.attributes('aria-activedescendant')).toBe(options[1].attributes('id'))
      expect(document.activeElement).toBe(input.element)
      await input.trigger('keydown', { key: 'Escape' })
      expect(input.attributes('aria-expanded')).toBe('false')
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })

  it('EvSearchBox：空结果保持面板并展示空态，清空词收起面板', async () => {
    vi.useFakeTimers()
    try {
      const remote = vi.fn(async () => [])
      const wrapper = mount(EvSearchBox, { props: { remote, debounce: 50 }, attachTo: document.body })
      const input = wrapper.find('input')
      await input.trigger('focus')
      await input.setValue('不存在的城市')
      vi.advanceTimersByTime(60)
      await vi.runAllTimersAsync()
      await nextTick()
      expect(wrapper.find('.ev-search-box__dropdown').exists()).toBe(true)
      expect(wrapper.find('.ev-search-box__dropdown').text()).toContain('无匹配结果')

      await input.setValue('')
      expect(wrapper.find('.ev-search-box__dropdown').exists()).toBe(false)
      expect(input.attributes('aria-expanded')).toBe('false')
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })

  it('EvPricingCard actionHref 复用链接按钮并补 rel；标题层级可配', async () => {
    const wrapper = mount(EvPricingCard, {
      props: { title: 'Pro', actionText: '立即购买', actionHref: 'https://example.com/pay', actionTarget: '_blank' },
    })
    const link = wrapper.find('.ev-pricing-card__footer a')
    expect(link.attributes('href')).toBe('https://example.com/pay')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    await link.trigger('click')
    expect(wrapper.emitted('action')).toHaveLength(1)
    expect(wrapper.find('.ev-pricing-card__title').element.tagName).toBe('H3')
  })

  it('EvSection / EvFeatureGrid / EvCta 标题层级语义可调，特性标题默认 h3', () => {
    expect(mount(EvSection, { props: { title: '主区块', titleTag: 'h3' } }).find('.ev-section__title').element.tagName).toBe('H3')
    expect(mount(EvFeatureGrid, { props: { items: [{ title: 'A' }] } }).find('.ev-feature__title').element.tagName).toBe('H3')
    expect(mount(EvCta, { props: { title: '行动' } }).find('.ev-cta__title').element.tagName).toBe('H2')
  })
})
