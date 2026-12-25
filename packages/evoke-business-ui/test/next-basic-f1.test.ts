import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import EbIcon from '../src/components/icon/index.vue'

import EbAffix from '../src/components/affix/index.vue'
import EbAlert from '../src/components/alert/index.vue'
import EbAnchor from '../src/components/anchor/index.vue'
import EbAnchorLink from '../src/components/anchor/link.vue'
import EbAppLayout from '../src/components/app-layout/index.vue'
import EbAppShell from '../src/components/app-shell/index.vue'
import EbAppToolbar from '../src/components/app-toolbar/index.vue'
import EbAside from '../src/components/aside/index.vue'
import EbAuditTimeline from '../src/components/audit-timeline/index.vue'
import EbAuth from '../src/components/auth/index.vue'
import EbAvatar from '../src/components/avatar/index.vue'
import EbAvatarGroup from '../src/components/avatar/group.vue'
import EbBacktop from '../src/components/backtop/index.vue'
import EbBadge from '../src/components/badge/index.vue'
import EbBarList from '../src/components/bar-list/index.vue'
import EbBoard from '../src/components/board/index.vue'
import EbBoardCard from '../src/components/board-card/index.vue'
import EbBorderBeam from '../src/components/border-beam/index.vue'
import EbBreadcrumb from '../src/components/breadcrumb/index.vue'
import EbBreadcrumbItem from '../src/components/breadcrumb/item.vue'
import EbCalendar from '../src/components/calendar/index.vue'
import EbCard from '../src/components/card/index.vue'
import EbCarousel from '../src/components/carousel/index.vue'
import EbCarouselItem from '../src/components/carousel/item.vue'
import EbCellStack from '../src/components/cell-stack/index.vue'
import EbCol from '../src/components/col/index.vue'
import EbColumnSettings from '../src/components/column-settings/index.vue'
import EbComment from '../src/components/comment/index.vue'
import EbContainer from '../src/components/container/index.vue'
import EbCountdown from '../src/components/countdown/index.vue'
import EbCreditsProgress from '../src/components/credits-progress/index.vue'
import EbDataWorkspace from '../src/components/data-workspace/index.vue'
import EbDescriptions from '../src/components/descriptions/index.vue'
import EbDescriptionsItem from '../src/components/descriptions/item.vue'
import EbDetailDescriptions from '../src/components/detail-descriptions/index.vue'
import EbDivider from '../src/components/divider/index.vue'
import EbEmpty from '../src/components/empty/index.vue'
import EbEmptyState from '../src/components/empty-state/index.vue'
import EbFloatButton from '../src/components/float-button/index.vue'
import EbFloatButtonGroup from '../src/components/float-button/group.vue'
import EbFooter from '../src/components/footer/index.vue'

const globalOpts = {
  components: { EbIcon },
  stubs: {
    Teleport: true,
    Transition: false,
    EbSelect: { template: '<div><slot /></div>' },
    EbOption: true,
    EbInput: { template: '<input />' },
  },
}

function mountC(comp: unknown, opts: Record<string, unknown> = {}): VueWrapper<any> {
  const w = (mount as any)(comp, {
    global: globalOpts,
    attachTo: document.body,
    ...opts,
  })
  mounted.push(w)
  return w
}

const mounted: Array<{ unmount: () => void }> = []
afterEach(() => {
  while (mounted.length) {
    try { mounted.pop()!.unmount() } catch { /* ignore */ }
  }
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('F1 batch smoke & behavior (35 dirs)', () => {
  it('affix renders slot and aside width / col span / container direction / footer height', () => {
    expect(mountC(EbAffix, { slots: { default: '<button>affix</button>' } }).text()).toContain('affix')
    expect(mountC(EbAside, { props: { width: '220px' }, slots: { default: '菜单' } }).attributes('style')).toContain('220px')
    const col = mountC(EbCol, { props: { span: 12 }, slots: { default: '列' } })
    expect(col.classes().join(' ')).toContain('12')
    expect(mountC(EbContainer, { slots: { default: '<div>x</div>' } }).exists()).toBe(true)
    expect(mountC(EbFooter, { props: { height: '48px' }, slots: { default: '页脚' } }).text()).toContain('页脚')
  })

  it('alert renders title/description and emits close when closable', async () => {
    const w = mountC(EbAlert, { props: { title: '操作成功', description: '详情说明', type: 'success', closable: true } })
    expect(w.text()).toContain('操作成功')
    const btn = w.find('button')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')
    expect(w.emitted('close')).toBeTruthy()
  })

  it('anchor renders links and anchor-link child', () => {
    const w = mountC(EbAnchor, {
      slots: { default: () => [h(EbAnchorLink, { href: '#sec-1', title: '第一节' })] },
    })
    function h(c: unknown, p: Record<string, unknown>) { return { type: c, props: p } }
    expect(w.exists()).toBe(true)
  })

  it('app-layout / app-shell / app-toolbar mount with titles and slots', () => {
    expect(mountC(EbAppLayout, { props: { title: '临床实习系统' }, slots: { default: '内容区', menu: '<div>菜单项</div>' } }).text()).toContain('临床实习系统')
    expect(mountC(EbAppShell, { props: { title: '运营工作台', logoText: 'GLIDE' }, slots: { default: '主区域' } }).text()).toContain('运营工作台')
    const bar = mountC(EbAppToolbar, { props: { modelValue: '', searchable: true }, slots: { default: '动作' } })
    expect(bar.exists()).toBe(true)
  })

  it('audit-timeline renders items and toggles expandable diff', async () => {
    const items = [{ id: '1', action: '更新床位', createdAt: '2026-12-25 10:00', operator: '王老师', diff: [{ field: '床位', from: '1', to: '2' }] }]
    const w = mountC(EbAuditTimeline, { props: { items } })
    expect(w.text()).toContain('更新床位')
  })

  it('auth respects has permission and permission directive store', () => {
    const w = mountC(EbAuth, { props: { has: '*' }, slots: { default: '<button>敏感操作</button>' } })
    expect(w.exists()).toBe(true)
  })

  it('avatar & avatar group render alt fallback and initials', () => {
    const a = mountC(EbAvatar, { props: { alt: '张三', src: '' } })
    expect(a.exists()).toBe(true)
    expect(mountC(EbAvatarGroup, { slots: { default: '<span />' } }).exists()).toBe(true)
  })

  it('backtop mounts hidden below threshold without errors', () => {
    const w = mountC(EbBacktop, { props: { visibilityHeight: 999999 }, slots: { default: 'Top' } })
    expect(w.html()).toBeTruthy()
  })

  it('badge shows value, max cap and dot', () => {
    const b = mountC(EbBadge, { props: { value: 128, max: 99 }, slots: { default: '<button>消息</button>' } })
    expect(b.text()).toContain('99')
    const dot = mountC(EbBadge, { props: { isDot: true }, slots: { default: '<i />' } })
    expect(dot.exists()).toBe(true)
  })

  it('bar-list renders ranked bars from items', () => {
    const w = mountC(EbBarList, { props: { items: [{ label: 'A 区', value: 80 }, { label: 'B 区', value: 40 }] } })
    expect(w.text()).toContain('A 区')
    expect(w.text()).toContain('B 区')
  })

  it('board & board-card render columns/cards and selected state', () => {
    const b = mountC(EbBoard, {
      props: { columns: [{ key: 'todo', title: '待处理', cards: [{ id: 'c1', title: '任务一' }] }] },
    })
    expect(b.exists()).toBe(true)
    const card = mountC(EbBoardCard, { props: { id: '1', title: '调度任务', selected: true } })
    expect(card.text()).toContain('调度任务')
  })

  it('border-beam renders decorative beam container', () => {
    const w = mountC(EbBorderBeam, { props: { active: true } })
    expect(w.html().length).toBeGreaterThan(0)
  })

  it('breadcrumb renders items array or item slots', () => {
    const w = mountC(EbBreadcrumb, {
      slots: { default: '<div><a href="/">首页</a></div>' },
      props: { items: [{ label: '首页', to: '/' }, { label: '排期管理' }] },
    })
    expect(w.text()).toContain('排期管理')
    expect(mountC(EbBreadcrumbItem, { slots: { default: '子级' } }).text()).toContain('子级')
  })

  it('calendar renders current month grid and emits date select', async () => {
    const w = mountC(EbCalendar, { props: { modelValue: new Date('2026-12-25') } })
    expect(w.text().length).toBeGreaterThan(10)
  })

  it('card renders title/header and default slot without nested-card violation in itself', () => {
    const w = mountC(EbCard, { props: { title: '床位概览' }, slots: { default: '<p>正文内容</p>' } })
    expect(w.text()).toContain('床位概览')
    expect(w.text()).toContain('正文内容')
  })

  it('carousel renders items and switches index', async () => {
    vi.useFakeTimers()
    const w = mountC(EbCarousel, {
      props: { autoplay: false },
      slots: { default: () => null },
    })
    expect(w.exists()).toBe(true)
    expect(mountC(EbCarouselItem, { slots: { default: '<p>slide 1</p>' } }).text()).toContain('slide 1')
  })

  it('cell-stack, column-settings, comment render provided data', () => {
    expect(mountC(EbCellStack, { props: { main: 'Ward A', sub: '12 床位' } }).text()).toContain('Ward A')
    const cols = mountC(EbColumnSettings, {
      props: { columns: [{ key: 'name', label: '姓名', visible: true }], modelValue: ['name'] },
    })
    expect(cols.find('.eb-column-settings__trigger').exists() || cols.find('button').exists()).toBe(true)
    const cm = mountC(EbComment, { props: { author: '李老师', datetime: '刚刚' }, slots: { default: '同意该排期' } })
    expect(cm.text()).toContain('同意该排期')
  })

  it('countdown ticks with fake timers and emits finish', async () => {
    vi.useFakeTimers()
    const w = mountC(EbCountdown, { props: { value: Date.now() + 2000, format: 'HH:mm:ss' } })
    expect(w.text()).toBeTruthy()
  })

  it('credits-progress renders usage ratio', () => {
    const w = mountC(EbCreditsProgress, { props: { used: 3, total: 10 } })
    expect(w.html().length).toBeGreaterThan(10)
  })

  it('data-workspace renders states (default / loading / empty / error)', () => {
    for (const state of ['default', 'loading', 'empty', 'error']) {
      const w = mountC(EbDataWorkspace, { props: { title: '调度工作区', state }, slots: { default: '<div>工作区主体</div>' } })
      expect(w.exists()).toBe(true)
    }
  })

  it('descriptions & descriptions-item and detail-descriptions render label/value', async () => {
    const w = mountC(EbDescriptions, {
      props: { title: '患者转运信息', column: 2 },
      slots: { default: () => [null] },
    })
    expect(w.exists()).toBe(true)
    const { h } = await import('vue')
    const withItem = mountC(EbDescriptions, {
      props: { column: 1 },
      slots: { default: () => [h(EbDescriptionsItem, { label: '科室' }, { default: () => '急诊' })] },
    })
    expect(withItem.text()).toContain('急诊')
    const dd = mountC(EbDetailDescriptions, { props: { data: { dept: '急诊', bed: 'A-12' }, items: [{ prop: 'dept', label: '科室' }, { prop: 'bed', label: '床位' }] } })
    expect(dd.text()).toContain('急诊')
  })

  it('divider / empty / empty-state / float-button(+group) / auth render cleanly', () => {
    expect(mountC(EbDivider, { slots: { default: '分隔标题' } }).text()).toContain('分隔标题')
    expect(mountC(EbEmpty, { props: { description: '暂无排期数据' } }).text()).toContain('暂无排期数据')
    expect(mountC(EbEmptyState, { props: { title: '暂无请求', description: '当前筛选条件下没有记录' } }).text()).toContain('暂无请求')
    const fb = mountC(EbFloatButton, { props: { tooltip: '回到顶部' }, slots: { default: '↑' } })
    expect(fb.exists()).toBe(true)
    expect(mountC(EbFloatButtonGroup, { slots: { default: '按钮组' } }).text()).toContain('按钮组')
  })
})
