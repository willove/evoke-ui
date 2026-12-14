import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
import EbAppShell from '../src/components/app-shell/index.vue'
import EbAppLayout from '../src/components/app-layout/index.vue'
import EbBoard from '../src/components/board/index.vue'
import EbBoardCard from '../src/components/board-card/index.vue'
import EbDataWorkspace from '../src/components/data-workspace/index.vue'
import EbDropdown from '../src/components/dropdown/index.vue'
import EbInspector from '../src/components/inspector/index.vue'
import EbInspectorSection from '../src/components/inspector-section/index.vue'
import EbWidget from '../src/components/widget/index.vue'
import { isStacked, setStacked } from '../src/utils/theme'

describe('EbAppShell — 默认外观应用壳', () => {
  it('透传侧栏与顶栏槽位，并提供默认品牌与面包屑', () => {
    const wrapper = mount(EbAppShell, {
      props: { title: 'Evoke Business', subtitle: '积云数合', logoText: 'E', activeTitle: '订单审批' },
      slots: {
        menu: () => h('button', { class: 'ng-menu' }, '订单审批'),
        'sidebar-utility': ({ collapsed }) => h('button', { class: 'ng-utility' }, String(collapsed)),
        'sidebar-footer': () => h('button', { class: 'ng-user' }, '蒋老师'),
        'topbar-actions': () => h('button', { class: 'ng-action' }, '视图'),
        'topbar-primary': () => h('button', { class: 'ng-primary' }, '新建订单'),
        default: () => h('main', { class: 'demo-page' }, '页面内容'),
      },
    })

    expect(wrapper.find('.eb-app-shell__mark').text()).toBe('E')
    expect(wrapper.find('.eb-app-shell__brand-name').text()).toBe('Evoke Business')
    expect(wrapper.find('.eb-app-shell__brand-sub').text()).toBe('积云数合')
    expect(wrapper.find('.ng-menu').exists()).toBe(true)
    expect(wrapper.find('.ng-utility').text()).toBe('false')
    expect(wrapper.find('.ng-user').text()).toBe('蒋老师')
    expect(wrapper.find('.ng-action').exists()).toBe(true)
    expect(wrapper.find('.ng-primary').text()).toBe('新建订单')
    expect(wrapper.find('.demo-page').text()).toBe('页面内容')
    expect(wrapper.find('.eb-layout__theme-btn').exists()).toBe(false)
  })

  it('面包屑按配置渲染，不配置时回落到「工作台 / 当前页」', () => {
    const configured = mount(EbAppShell, {
      props: { activeTitle: '订单审批', breadcrumbItems: [{ label: '订单' }, { label: '订单审批' }] },
    })
    expect(configured.findAll('.eb-breadcrumb__inner').map((item) => item.text())).toEqual(['订单', '订单审批'])

    const fallback = mount(EbAppShell, { props: { activeTitle: '订单审批' } })
    expect(fallback.findAll('.eb-breadcrumb__inner').map((item) => item.text())).toEqual(['工作台', '订单审批'])
  })

  it('返回、搜索、折叠与主题事件向宿主透传', async () => {
    const wrapper = mount(EbAppShell, { props: { showBack: true } })

    await wrapper.find('button[aria-label="返回"]').trigger('click')
    expect(wrapper.emitted('back')).toHaveLength(1)

    await wrapper.find('.eb-app-shell__search').trigger('click')
    expect(wrapper.emitted('search')).toHaveLength(1)

    await wrapper.find('.eb-app-shell__collapse').trigger('click')
    expect(wrapper.emitted('update:collapsed')?.[0]).toEqual([true])

    wrapper.findComponent(EbAppLayout).vm.$emit('toggle')
    await flushPromises()
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })

  it('未传辅助入口或账户插槽时，侧栏底部不回落到底层布局的默认收起按钮', () => {
    const bare = mount(EbAppShell, { props: { collapsible: false } })
    expect(bare.find('.eb-layout__collapse-btn').exists()).toBe(false)
    expect(bare.find('.eb-app-shell__collapse').exists()).toBe(false)
    expect(bare.find('.eb-app-shell__utility').exists()).toBe(false)
    expect(bare.find('.eb-app-shell__account').exists()).toBe(false)

    const onlyAccount = mount(EbAppShell, {
      slots: { 'sidebar-footer': () => h('span', { class: 'ng-user' }, '蒋老师') },
    })
    expect(onlyAccount.find('.eb-layout__collapse-btn').exists()).toBe(false)
    expect(onlyAccount.find('.eb-app-shell__utility').exists()).toBe(false)
    expect(onlyAccount.find('.eb-app-shell__account .ng-user').text()).toBe('蒋老师')

    const onlyUtility = mount(EbAppShell, {
      slots: { 'sidebar-utility': () => h('button', { class: 'ng-utility' }, '设置') },
    })
    expect(onlyUtility.find('.eb-layout__collapse-btn').exists()).toBe(false)
    expect(onlyUtility.find('.eb-app-shell__account').exists()).toBe(false)
    expect(onlyUtility.find('.eb-app-shell__utility .ng-utility').text()).toBe('设置')
  })
})

describe('EbDataWorkspace — 任务工作区', () => {
  it('渲染页头、挂件区、视图切换与主内容', () => {
    const wrapper = mount(EbDataWorkspace, {
      props: { title: '订单审批', description: '今天 11:20 更新' },
      slots: {
        aside: () => h('div', { class: 'ng-aside' }, '成员'),
        widgets: () => h('div', { class: 'app-widget' }, '订单状态'),
        views: () => h('div', { class: 'ng-views' }, '看板'),
        'views-actions': () => h('button', { class: 'ng-filter' }, '筛选'),
        default: () => h('div', { class: 'ng-content' }, '看板列'),
      },
    })

    expect(wrapper.find('.eb-workspace__title').text()).toBe('订单审批')
    expect(wrapper.find('.eb-workspace__description').text()).toBe('今天 11:20 更新')
    expect(wrapper.find('.ng-aside').text()).toBe('成员')
    expect(wrapper.find('.app-widget').text()).toBe('订单状态')
    expect(wrapper.find('.ng-views').text()).toBe('看板')
    expect(wrapper.find('.ng-filter').text()).toBe('筛选')
    expect(wrapper.find('.ng-content').text()).toBe('看板列')
  })

  it('widgetsExpanded 切到单列放大态，framed 给主内容包卡片边框', async () => {
    const wrapper = mount(EbDataWorkspace, {
      slots: { widgets: () => h('div', '挂件'), default: () => h('div', '列表') },
    })

    expect(wrapper.find('.eb-workspace__widgets').classes()).not.toContain('is-expanded')
    expect(wrapper.find('.eb-workspace__main').classes()).not.toContain('is-framed')

    await wrapper.setProps({ widgetsExpanded: true, framed: true })
    expect(wrapper.find('.eb-workspace__widgets').classes()).toContain('is-expanded')
    expect(wrapper.find('.eb-workspace__main').classes()).toContain('is-framed')
  })

  it('通过 expose 打开停靠的 Inspector，槽位的 close 作用域与面板关闭都会同步', async () => {
    const wrapper = mount(EbDataWorkspace, {
      props: { inspectorTitle: '云杉科技', inspectorSubtitle: 'EB-2026-1206' },
      slots: {
        default: () => h('div', '列表'),
        inspector: ({ close }) => h('button', { class: 'ng-close', onClick: close }, '关闭'),
        'inspector-footer': () => h('button', { class: 'ng-approve' }, '通过审批'),
      },
    })

    const panel = () => wrapper.findComponent(EbInspector)
    expect(panel().props('modelValue')).toBe(false)
    expect(panel().props('docked')).toBe(true)
    // 面板打开时给主体挂状态钩子；是否给停靠的面板让位由样式按断点决定，窄屏面板是抽屉、内容不动
    expect(wrapper.find('.eb-workspace__body').classes()).not.toContain('is-inspected')

    wrapper.vm.openInspector()
    await flushPromises()
    expect(panel().props('modelValue')).toBe(true)
    expect(wrapper.find('.eb-workspace__body').classes()).toContain('is-inspected')
    expect(panel().props('title')).toBe('云杉科技')
    expect(panel().props('subtitle')).toBe('EB-2026-1206')
    expect(wrapper.find('.ng-approve').exists()).toBe(true)

    await wrapper.find('.ng-close').trigger('click')
    expect(wrapper.vm.inspectorOpen).toBe(false)

    wrapper.vm.openInspector()
    await flushPromises()
    // 走面板自己的关闭按钮：它同时更新 modelValue 并通知宿主
    await wrapper.find('.eb-inspector__close').trigger('click')
    await flushPromises()
    expect(wrapper.vm.inspectorOpen).toBe(false)
    expect(wrapper.find('.eb-workspace__body').classes()).not.toContain('is-inspected')
    expect(wrapper.emitted('inspector-close')).toHaveLength(1)
  })

  it('选择后显示上下文操作栏，并可清空选择', async () => {
    const wrapper = mount(EbDataWorkspace, {
      props: { selectionCount: 2 },
      slots: { default: () => h('div', '列表') },
    })

    expect(wrapper.find('.eb-workspace__selection').text()).toContain('已选择 2 项')
    wrapper.find('.eb-workspace__selection button').trigger('click')
    expect(wrapper.emitted('clear-selection')).toHaveLength(1)
  })

  it('loading / empty / error 状态互斥，error 可重试', async () => {
    const wrapper = mount(EbDataWorkspace, {
      props: { state: 'loading' },
      slots: { default: () => h('div', { class: 'ng-content' }, '列表') },
    })

    expect(wrapper.find('.ng-content').exists()).toBe(false)
    expect(wrapper.find('[role="status"]').text()).toContain('正在加载')

    await wrapper.setProps({ state: 'empty' })
    expect(wrapper.text()).toContain('暂无数据')

    await wrapper.setProps({ state: 'error' })
    expect(wrapper.text()).toContain('加载失败')
    wrapper.find('.eb-workspace__state button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('进入非默认状态时自动关闭 Inspector，且禁止在非默认状态打开', async () => {
    const wrapper = mount(EbDataWorkspace, {
      props: { state: 'default' },
      slots: {
        default: () => h('div', '列表'),
        inspector: () => h('div', '详情'),
      },
    })
    wrapper.vm.openInspector()
    await flushPromises()
    expect(wrapper.vm.inspectorOpen).toBe(true)

    await wrapper.setProps({ state: 'loading' })
    expect(wrapper.vm.inspectorOpen).toBe(false)
    wrapper.vm.openInspector()
    expect(wrapper.vm.inspectorOpen).toBe(false)
  })
})

describe('EbInspectorSection — 面板正文分区', () => {
  it('标题、说明、正文、动作按读屏顺序排列', () => {
    const wrapper = mount(EbInspectorSection, {
      props: { title: '流转记录', note: '该单金额超出部门月度预算 12%。\n需要二级审批。' },
      slots: {
        meta: () => h('span', { class: 'ng-count' }, '2 / 3'),
        default: () => h('ol', { class: 'ng-flow' }, '记录'),
        actions: () => h('button', { class: 'ng-claim' }, '领取'),
      },
    })

    expect(wrapper.find('.eb-inspector-section__title').text()).toBe('流转记录')
    // 说明保留原有断行，不压成一行
    expect(wrapper.find('.eb-inspector-section__note').text()).toContain('\n需要二级审批。')
    expect(wrapper.find('.eb-inspector-section__meta').text()).toBe('2 / 3')
    expect(wrapper.find('.ng-flow').exists()).toBe(true)
    expect(wrapper.find('.eb-inspector-section__actions .ng-claim').exists()).toBe(true)

    // 段内顺序：标题 → 说明 → 正文 → 动作
    const order = ['__header', '__note', '__body', '__actions'].map((part) =>
      wrapper.find(`.eb-inspector-section${part}`).element,
    )
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  })

  it('没标题也没插槽时不渲染空标题行，只有说明时也能单独成段', () => {
    const wrapper = mount(EbInspectorSection, {
      props: { note: '建议先确认库存再推进。' },
      slots: { default: () => h('p', '字段') },
    })

    expect(wrapper.find('.eb-inspector-section__header').exists()).toBe(false)
    expect(wrapper.find('.eb-inspector-section__title').exists()).toBe(false)
    expect(wrapper.find('.eb-inspector-section__note').text()).toBe('建议先确认库存再推进。')
    expect(wrapper.find('.eb-inspector-section__actions').exists()).toBe(false)
  })

  it('面板正文把分区当直接子元素，纵向节奏由正文给', () => {
    const wrapper = mount(EbInspector, {
      props: { modelValue: true, title: 'EB-2026-1206' },
      slots: {
        default: () => [
          h(EbInspectorSection, { title: '判据' }, { default: () => h('p', '金额') }),
          h(EbInspectorSection, { title: '流转记录' }, { default: () => h('ol', '记录') }),
        ],
      },
      attachTo: document.body,
    })

    const body = wrapper.find('.eb-inspector__body')
    // 分区直接挂在正文档下面：业务方不需要再包一层 flex 列来补 gap
    expect([...body.element.children].every((child) => child.classList.contains('eb-inspector-section'))).toBe(true)
    expect(body.element.children).toHaveLength(2)
    wrapper.unmount()
  })
})

describe('EbInspector — 上下文面板', () => {
  it('受控打开/关闭，标题与操作槽位完整', async () => {
    const wrapper = mount(EbInspector, {
      props: { modelValue: true, title: 'EB-2026-1206', subtitle: '今天 09:28' },
      slots: {
        default: () => h('div', { class: 'ng-detail' }, '订单详情'),
        footer: () => h('button', { class: 'ng-approve' }, '通过审批'),
      },
      attachTo: document.body,
    })
    await flushPromises()

    expect(wrapper.find('.eb-inspector__title').text()).toBe('EB-2026-1206')
    expect(wrapper.find('.ng-detail').exists()).toBe(true)
    expect(wrapper.find('.ng-approve').exists()).toBe(true)

    wrapper.find('.eb-inspector__close').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
  })

  it('Esc 只关闭最上层：存在对话框/命令面板时不关闭 Inspector', async () => {
    const wrapper = mount(EbInspector, {
      props: { modelValue: true, title: 'EB-2026-1206' },
      // 面板要求有内容才显示（无内容的空白壳不该出现在页面上），所以这里按真实用法给内容
      slots: { default: () => h('div', '订单详情') },
      attachTo: document.body,
    })
    await flushPromises()

    const overlay = document.createElement('div')
    overlay.className = 'eb-overlay'
    document.body.appendChild(overlay)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(wrapper.emitted('close')).toBeUndefined()

    overlay.remove()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('EbWidget — 挂件卡', () => {
  it('渲染图标、标题与说明，正文由使用方填充', () => {
    const wrapper = mount(EbWidget, {
      props: { title: '订单状态', icon: 'briefcase', caption: '近 7 天' },
      slots: { default: () => h('div', { class: 'ng-body' }, '正文') },
    })

    expect(wrapper.find('.eb-widget__icon').exists()).toBe(true)
    expect(wrapper.find('.eb-widget__title').text()).toBe('订单状态')
    expect(wrapper.find('.eb-widget__caption').text()).toBe('近 7 天')
    expect(wrapper.find('.ng-body').text()).toBe('正文')
    expect(wrapper.find('.eb-widget__tools').exists()).toBe(false)
  })

  it('expandable 提供带名称的放大按钮，放大态用 aria-pressed 表达', async () => {
    const wrapper = mount(EbWidget, {
      props: { title: '评论', expandable: true },
      slots: { default: () => h('div', '正文') },
    })

    await wrapper.find('button[aria-label="放大挂件"]').trigger('click')
    expect(wrapper.emitted('expand')).toHaveLength(1)

    await wrapper.setProps({ expanded: true })
    expect(wrapper.find('button[aria-label="还原挂件"]').attributes('aria-pressed')).toBe('true')
  })

  it('menu 经下拉触发 menu-command，actions 槽位整体替换工具位', async () => {
    const wrapper = mount(EbWidget, {
      props: { title: '燃尽图', menu: [{ command: 'hide', label: '隐藏挂件', icon: 'hide' }] },
      slots: { default: () => h('div', '正文') },
    })

    expect(wrapper.find('button[aria-label="更多挂件操作"]').exists()).toBe(true)
    wrapper.findComponent(EbDropdown).vm.$emit('command', 'hide')
    await flushPromises()
    expect(wrapper.emitted('menu-command')?.[0]).toEqual(['hide'])

    const custom = mount(EbWidget, {
      props: { title: '燃尽图', expandable: true, menu: [{ command: 'hide', label: '隐藏挂件' }] },
      slots: { actions: () => h('button', { class: 'ng-custom' }, '自定义'), default: () => h('div', '正文') },
    })
    expect(custom.find('.ng-custom').exists()).toBe(true)
    expect(custom.find('.eb-widget__tools').exists()).toBe(false)
  })
})

describe('EbBoard — 看板', () => {
  const columns = [
    { key: 'draft', label: '待提交', icon: 'folder', tone: 'neutral', count: 3 },
    { key: 'pending', label: '待审批', icon: 'zap', tone: 'warning', count: 5 },
  ]

  it('按列渲染列头与列体，并带 list 语义', () => {
    const wrapper = mount(EbBoard, {
      props: { columns },
      slots: { default: ({ column }) => h('div', { class: 'ng-card' }, column.label) },
    })

    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(2)
    expect(wrapper.findAll('.eb-board__column-title').map((item) => item.text())).toEqual(['待提交', '待审批'])
    expect(wrapper.findAll('.eb-board__column-count').map((item) => item.text())).toEqual(['3', '5'])
    expect(wrapper.findAll('.eb-board__column-icon')[1].classes()).toContain('is-warning')
    expect(wrapper.findAll('.ng-card').map((item) => item.text())).toEqual(['待提交', '待审批'])
  })

  it('列级更多按钮带列名，点击触发 column-action', async () => {
    const wrapper = mount(EbBoard, { props: { columns } })

    expect(wrapper.find('button[aria-label="待提交列更多操作"]').exists()).toBe(true)
    await wrapper.findAll('.eb-board__column-more')[0].trigger('click')
    expect(wrapper.emitted('column-action')?.[0][0].key).toBe('draft')
  })

  it('column-header 槽位可替换列头并拿到列与序号', () => {
    const wrapper = mount(EbBoard, {
      props: { columns },
      slots: {
        'column-header': ({ column, index }) => h('span', { class: 'ng-head' }, `${index}:${column.label}`),
      },
    })

    expect(wrapper.findAll('.ng-head').map((item) => item.text())).toEqual(['0:待提交', '1:待审批'])
    expect(wrapper.find('.eb-board__column-more').exists()).toBe(false)
  })
})

describe('EbBoardCard — 看板卡片', () => {
  const order = {
    id: 'EB-2026-1206',
    title: '云杉科技',
    priority: 'urgent',
    parent: 'Q4 续约',
    dueLabel: '截止',
    due: '12月9日',
    assignees: ['蒋', '陈'],
    extra: 1,
    comments: 13,
    date: '今天',
  }

  it('根节点是按钮，一张卡讲清编号、优先级、标题、上级、截止与页脚', () => {
    const wrapper = mount(EbBoardCard, { props: order })

    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.findAll('button')).toHaveLength(1)
    expect(wrapper.find('.eb-board-card__id').text()).toBe('EB-2026-1206')
    expect(wrapper.find('.eb-board-card__priority').classes()).toContain('is-danger')
    expect(wrapper.find('.eb-board-card__priority').text()).toBe('紧急')
    expect(wrapper.find('.eb-board-card__title').text()).toBe('云杉科技')
    expect(wrapper.find('.eb-board-card__sub').text()).toBe('Q4 续约')
    expect(wrapper.find('.eb-board-card__chip').text()).toBe('截止12月9日')
    expect(wrapper.findAll('.eb-board-card__avatar').map((item) => item.text())).toEqual(['蒋', '陈'])
    expect(wrapper.find('.eb-board-card__extra').text()).toBe('+1')
    expect(wrapper.find('.eb-board-card__meta-item').text()).toBe('13')
    expect(wrapper.find('.eb-board-card__date').text()).toBe('今天')
    // 负责人姓名对读屏可见
    expect(wrapper.find('.eb-board-card__sr-only').text()).toBe('负责人：蒋、陈')
  })

  it('负责人最多显示三个，未知优先级按中性样式显示原值，选中态带 is-selected', () => {
    const wrapper = mount(EbBoardCard, {
      props: { title: '远山咖啡', priority: 'custom', assignees: ['蒋', '唐', '周', '林'], selected: true },
    })

    expect(wrapper.findAll('.eb-board-card__avatar')).toHaveLength(3)
    expect(wrapper.find('.eb-board-card__extra').exists()).toBe(false)
    expect(wrapper.find('.eb-board-card__priority').classes()).toContain('is-neutral')
    expect(wrapper.find('.eb-board-card__priority').text()).toBe('custom')
    expect(wrapper.classes()).toContain('is-selected')
    // 选中不只是颜色：读屏能读到「当前项」
    expect(wrapper.attributes('aria-current')).toBe('true')
    // 没有上级与截止时不留空行
    expect(wrapper.find('.eb-board-card__sub').exists()).toBe(false)
    expect(wrapper.find('.eb-board-card__chips').exists()).toBe(false)
  })

  it('标题行右侧的补充信息：传 aside 或用同名插槽，都没有时不占位', () => {
    const withProp = mount(EbBoardCard, { props: { ...order, aside: '¥1.3 万' } })
    expect(withProp.find('.eb-board-card__aside').text()).toBe('¥1.3 万')

    const withSlot = mount(EbBoardCard, {
      props: { ...order, aside: '¥1.3 万' },
      slots: { aside: () => h('b', { class: 'ng-aside' }, '自定义') },
    })
    expect(withSlot.find('.eb-board-card__aside .ng-aside').text()).toBe('自定义')

    const plain = mount(EbBoardCard, { props: order })
    expect(plain.find('.eb-board-card__aside').exists()).toBe(false)
    expect(plain.attributes('aria-current')).toBeUndefined()
  })

  it('六个区域都可以经插槽替换', () => {
    const wrapper = mount(EbBoardCard, {
      props: { ...order },
      slots: {
        meta: () => h('span', { class: 'ng-meta' }, '编号'),
        title: () => h('span', { class: 'ng-title' }, '标题'),
        aside: () => h('span', { class: 'ng-aside' }, '补充信息'),
        sub: () => h('span', { class: 'ng-sub' }, '上级'),
        chips: () => h('span', { class: 'ng-chips' }, '胶囊'),
        footer: () => h('span', { class: 'ng-footer' }, '页脚'),
      },
    })

    for (const part of ['meta', 'title', 'aside', 'sub', 'chips', 'footer']) {
      expect(wrapper.find(`.ng-${part}`).exists()).toBe(true)
    }
    expect(wrapper.find('.eb-board-card__priority').exists()).toBe(false)
  })
})

describe('叠纸边开关 — 全局属性 + 组件三态', () => {
  const COLUMN = [{ key: 'draft', label: '待提交', count: 1 }]

  it('setStacked / isStacked 切换 html[data-eb-stack]', () => {
    expect(isStacked()).toBe(false)
    expect(setStacked(true)).toBe(true)
    expect(isStacked()).toBe(true)
    expect(document.documentElement.getAttribute('data-eb-stack')).toBe('on')
    expect(setStacked(false)).toBe(true)
    expect(isStacked()).toBe(false)
    expect(document.documentElement.getAttribute('data-eb-stack')).toBeNull()
  })

  it('挂件与卡片的 stacked 是三态：不传跟随全局，true 强制开，false 强制关', () => {
    const states = (wrapper) => [wrapper.classes().includes('is-stacked'), wrapper.classes().includes('no-stacked')]
    const cases = [
      ['挂件', (props) => mount(EbWidget, { props: { title: 'x', ...props }, slots: { default: () => h('div') } })],
      ['卡片', (props) => mount(EbBoardCard, { props: { title: 'x', ...props } })],
    ]
    for (const [, mountOne] of cases) {
      expect(states(mountOne({}))).toEqual([false, false])
      expect(states(mountOne({ stacked: true }))).toEqual([true, false])
      expect(states(mountOne({ stacked: false }))).toEqual([false, true])
      // 模板里写作 <eb-widget stacked> 时，Vue 的 Boolean 转换把空串变成 true
      expect(states(mountOne({ stacked: '' }))).toEqual([true, false])
    }
  })

  it('看板与工作区的 stacked 给自己的根节点带开关属性，列内卡片据此生效', () => {
    expect(mount(EbBoard, { props: { columns: COLUMN } }).attributes('data-eb-stack')).toBeUndefined()
    expect(mount(EbBoard, { props: { columns: COLUMN, stacked: true } }).attributes('data-eb-stack')).toBe('on')

    expect(mount(EbDataWorkspace, { slots: { default: () => h('div', '列表') } }).attributes('data-eb-stack')).toBeUndefined()
    expect(mount(EbDataWorkspace, { props: { stacked: true }, slots: { default: () => h('div', '列表') } }).attributes('data-eb-stack')).toBe('on')
  })
})
