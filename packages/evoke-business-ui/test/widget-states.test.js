import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createCommentVNode, h, nextTick } from 'vue'
import { EvChart as EbChart } from '@wil-works/evoke-charts'
import EvokeBusinessUI from '../src/index'
import EbWidget from '../src/components/widget/index.vue'
import EbConfigProvider from '../src/components/config-provider/index.vue'
import EbDataWorkspace from '../src/components/data-workspace/index.vue'
import EbInspector from '../src/components/inspector/index.vue'
import { en } from '../src/locale'
import KpiCard from '../contracts/skeletons/kpi-card.vue'
import ProgressRing from '../contracts/skeletons/progress-ring.vue'
import Ranking from '../contracts/skeletons/ranking.vue'
import TrendWidget from '../contracts/skeletons/trend-widget.vue'
import widgetContract from '../contracts/recipes/kpi-card.json'
import componentsJson from '../contracts/components.json'
import selectionJson from '../contracts/selection.json'

const skeletonEntries = [
  { id: 'kpi-card', component: KpiCard },
  { id: 'progress-ring', component: ProgressRing },
  { id: 'ranking', component: Ranking },
  { id: 'trend-widget', component: TrendWidget },
]

const mountSkeleton = (component, props = {}) => mount(component, {
  props,
  attachTo: document.body,
  global: {
    plugins: [EvokeBusinessUI],
  },
})

const readJsonContract = async (id) =>
  (await import(`../contracts/recipes/${id}.json`, { with: { type: 'json' } })).default

const mountedCleanups = []
const track = (wrapper) => {
  mountedCleanups.push(() => wrapper.unmount())
  return wrapper
}

afterEach(() => {
  while (mountedCleanups.length) mountedCleanups.pop()()
  document.body.querySelectorAll('.eb-dropdown__popper').forEach((el) => el.remove())
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('EbWidget 状态编排与头部契约', () => {
  it('section 以 aria-labelledby 关联标题 id，titleTag 可调', () => {
    const w = mount(EbWidget, { props: { title: '营收趋势', titleTag: 'h2' } })
    const title = w.find('h2.eb-widget__title')
    expect(title.text()).toBe('营收趋势')
    expect(title.attributes('id')).toBeTruthy()
    expect(w.attributes('aria-labelledby')).toBe(title.attributes('id'))
  })

  it('loading 用骨架占位并卸载正文；empty/error 文案互斥；retry 事件透传', async () => {
    const w = mount(EbWidget, {
      props: { title: '指标', state: 'loading' },
      slots: { default: '<div class="real-content">真实内容</div>' },
    })
    expect(w.attributes('aria-busy')).toBe('true')
    expect(w.find('.eb-skeleton').exists()).toBe(true)
    expect(w.find('.real-content').exists()).toBe(false)
    expect(w.find('.eb-widget__state').text()).toBe('加载中…')

    await w.setProps({ state: 'empty', refreshing: true })
    expect(w.attributes('aria-busy')).toBeUndefined()
    expect(w.find('.eb-widget__refresh-bar').exists()).toBe(false)
    expect(w.find('.eb-widget__state').text()).toBe('暂无数据')

    await w.setProps({ state: 'error' })
    expect(w.find('[role="alert"]').text()).toBe('加载失败，请稍后重试。')
    await w.find('.eb-widget__state-box button').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)

    await w.setProps({ retryable: false })
    expect(w.find('.eb-widget__state-box button').exists()).toBe(false)
  })

  it('refreshing 后台刷新保留旧正文，仅显示顶部细进度条与 aria-busy', async () => {
    const w = mount(EbWidget, {
      props: { title: '订单', refreshing: true },
      slots: { default: '<div class="real-content">128</div>' },
    })
    expect(w.find('.real-content').text()).toBe('128')
    expect(w.find('.eb-widget__refresh-bar').exists()).toBe(true)
    expect(w.attributes('aria-busy')).toBe('true')

    await w.setProps({ refreshing: false })
    expect(w.find('.eb-widget__refresh-bar').exists()).toBe(false)
    expect(w.attributes('aria-busy')).toBeUndefined()
  })

  it('条件为空的 actions 插槽不误隐藏默认工具位；有内容 actions 才整体替换', () => {
    const emptyActions = mount(EbWidget, {
      props: { title: '挂件', expandable: true },
      slots: { actions: () => [createCommentVNode('v-if', true)], default: 'x' },
    })
    expect(emptyActions.find('.eb-widget__tools').exists()).toBe(true)
    expect(emptyActions.find('.eb-widget__actions').exists()).toBe(false)

    const customActions = mount(EbWidget, {
      props: { title: '挂件', expandable: true },
      slots: { actions: '<button class="my-action">筛选</button>', default: 'x' },
    })
    expect(customActions.find('.my-action').exists()).toBe(true)
    expect(customActions.find('.eb-widget__tools').exists()).toBe(false)
  })

  it('溢出菜单按钮 aria-haspopup/aria-expanded 跟随真实开合，点击菜单项派发 command；footer 空插槽不占位', async () => {
    const w = track(mount(EbWidget, {
      props: { title: '挂件', menu: [{ command: 'export', label: '导出' }] },
      slots: { footer: () => [createCommentVNode('v-if', true)] },
      attachTo: document.body,
    }))
    expect(w.find('.eb-widget__footer').exists()).toBe(false)
    const trigger = w.find('button[aria-haspopup="menu"]')
    expect(trigger.exists()).toBe(true)
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('true')
    const item = document.querySelector('.eb-dropdown-menu__item')
    expect(item).toBeTruthy()
    item.click()
    await nextTick()
    expect(w.emitted('menu-command')?.[0]).toEqual(['export'])
  })

  it('默认状态文案与按钮 aria-label 支持 locale 与显式 text 覆盖', () => {
    const w = mount(EbConfigProvider, {
      props: { locale: en },
      slots: {
        default: () => [
          h(EbWidget, { title: 'Metric', state: 'loading' }, { default: () => 'x' }),
          h(EbWidget, { title: 'Metric', state: 'loading', loadingText: 'Fetching KPI' }),
        ],
      },
    })
    const widgets = w.findAllComponents(EbWidget)
    expect(widgets[0].find('.eb-widget__state').text()).toBe('Loading…')
    expect(widgets[1].find('.eb-widget__state').text()).toBe('Fetching KPI')
  })
})

describe('DataWorkspace push 窄屏回落模态抽屉', () => {
  function mockCompact(match) {
    vi.stubGlobal('matchMedia', vi.fn((query) => ({
      matches: query.includes('1220px') ? match : false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })))
  }

  it('≤1220px push 自动恢复 modal=true、backdrop 与 role=dialog', async () => {
    mockCompact(true)
    const w = track(mount(EbDataWorkspace, {
      props: { title: '工作区', inspectorMode: 'push', inspectorOpen: true },
      slots: { default: '<p>主表</p>', inspector: '<button>详情操作</button>' },
      attachTo: document.body,
    }))
    await nextTick()
    const inspector = w.findComponent(EbInspector)
    expect(inspector.props('modal')).toBe(true)
    expect(w.find('.eb-inspector').attributes('role')).toBe('dialog')
    expect(w.find('.eb-inspector').attributes('aria-modal')).toBe('true')
    expect(w.find('.eb-inspector__backdrop').exists()).toBe(true)
  })

  it('>1220px push 保持流内无遮罩并排（modal=false / complementary）', async () => {
    mockCompact(false)
    const w = track(mount(EbDataWorkspace, {
      props: { title: '工作区', inspectorMode: 'push', inspectorOpen: true },
      slots: { default: '<p>主表</p>', inspector: '<button>详情操作</button>' },
      attachTo: document.body,
    }))
    await nextTick()
    expect(w.find('.eb-inspector').attributes('role')).toBe('complementary')
    expect(w.find('.eb-inspector__backdrop').exists()).toBe(false)
  })
})

describe('4 个挂件骨架与配方 runtime 契约同源', () => {
  for (const { id, component } of skeletonEntries) {
    it(`${id}：dataShape 键均有对应 prop、@fill 完整、四态断言在真实挂载 DOM 中成立`, async () => {
      const recipe = await readJsonContract(id)
      const declaredProps = Object.keys(component.props || {})
      for (const field of Object.keys(recipe.dataShape)) {
        expect(declaredProps, `${id} dataShape.${field} 未在骨架 props 声明`).toContain(field)
      }

      const states = {
        default: {},
        loading: { state: 'loading' },
        empty: { state: 'empty' },
        error: { state: 'error' },
      }
      for (const [state, props] of Object.entries(states)) {
        const w = track(mountSkeleton(component, props))
        await nextTick()
        const root = w.element
        for (const assertion of recipe.verification.runtime.stateAssertions[state]) {
          if (['canvasPainted', 'noHorizontalOverflow', 'noPageError', 'noConsoleError'].includes(assertion.type)) continue
          const nodes = [...root.querySelectorAll(assertion.target)]
          expect(nodes.length, `${id}.${state} 断言目标不存在: ${assertion.target}`).toBeGreaterThan(0)
          const first = nodes[0]
          if (assertion.type === 'text') {
            const text = first.textContent.replace(/\s+/g, ' ').trim()
            if (assertion.equals !== undefined) expect(text).toBe(assertion.equals)
            if (assertion.contains !== undefined) expect(text).toContain(assertion.contains)
          } else if (assertion.type === 'attribute') {
            expect(first.getAttribute(assertion.name)).toBe(assertion.value)
          } else if (assertion.type === 'count') {
            expect(nodes.length).toBe(assertion.equals)
          }
        }
        expect(w.emitted('error')).toBeUndefined()
        w.unmount()
        mountedCleanups.pop()
      }
    })
  }

  it('kpi-card 支持 unit/title/trend，迷你趋势 canvas 不再被 aria-hidden 包裹', () => {
    const w = mountSkeleton(KpiCard, { title: '订单量', value: 88, unit: '单', delta: -2.5, trend: [3, 5] })
    expect(w.find('.kpi-card').text()).toContain('订单量')
    expect(w.find('.eb-statistic__suffix').text()).toBe('单')
    expect(w.find('.kpi-card__delta').classes()).toContain('is-down')
    expect(w.find('.kpi-card__spark').attributes('aria-hidden')).toBeUndefined()
    expect(w.findComponent(EbChart).props('options').ariaLabel).toContain('订单量')
  })

  it('progress-ring 对超界 percent 统一 clamp，role=img 不吞 progressbar，中心文字唯一', () => {
    const over = mountSkeleton(ProgressRing, { percent: 142 })
    const meter = over.find('.eb-progress')
    expect(meter.attributes('aria-valuenow')).toBe('100')
    expect(over.find('.progress-ring__value').text()).toBe('100%')
    expect(over.find('.eb-progress__text').text()).toBe('100%已完成')
    expect(meter.element.closest('[role="img"]')).toBeNull()

    const under = mountSkeleton(ProgressRing, { percent: -10 })
    expect(under.find('.eb-progress').attributes('aria-valuenow')).toBe('0')
    expect(under.find('.progress-ring__value').text()).toBe('0%')
  })

  it('ranking 降序排列与 trend-widget 预设 legend/animation 契约真实生效', () => {
    const rank = mountSkeleton(Ranking, { items: [{ name: 'B', value: 2 }, { name: 'A', value: 9 }] })
    const rankOptions = rank.findComponent(EbChart).props('options')
    expect(rankOptions.labels).toEqual(['A', 'B'])
    expect(rankOptions.series[0].data).toEqual([9, 2])

    const trend = mountSkeleton(TrendWidget)
    const trendOptions = trend.findComponent(EbChart).props('options')
    expect(trend.find('.eb-widget').classes()).toContain('is-flush')
    expect(trendOptions.legend.show).toBe(false)
    expect(trendOptions.animation.enabled).toBe(false)
  })
})

describe('Widget 契约、令牌与选型同步守卫', () => {
  it('EbWidget 契约 tokens 与 widget/style.css 实际 var() 引用完全一致', async () => {
    const { readFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const css = readFileSync(resolve(process.cwd(), 'packages/evoke-business-ui/src/components/widget/style.css'), 'utf8')
    const used = [...new Set([...css.matchAll(/var\(\s*(--eb-[a-z0-9-]+)/g)].map((m) => m[1]))].sort()
    const declared = componentsJson.components.find((item) => item.name === 'EbWidget').tokens
    expect([...declared].sort()).toEqual(used)
    expect(widgetContract.id).toBe('kpi-card')
  })

  it('selection.json 提供 Widget 选型组且文档不再写 24px 旧字号', async () => {
    const { readFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    expect(selectionJson.groups.some((group) => group.id === 'pick-metric-widget')).toBe(true)
    const doc = readFileSync(resolve(process.cwd(), 'docs/components/widget.md'), 'utf8')
    expect(doc).not.toContain('`eb-widget__value` 为 24px')
  })
})
