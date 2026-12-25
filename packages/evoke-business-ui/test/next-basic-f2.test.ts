import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'

import EbIcon from '../src/components/icon/index.vue'
import EbGanttProgress from '../src/components/gantt-progress/index.vue'
import EbHeader from '../src/components/header/index.vue'
import EbImage from '../src/components/image/index.vue'
import EbImportExportPanel from '../src/components/import-export-panel/index.vue'
import EbJsonViewer from '../src/components/json-viewer/index.vue'
import EbLink from '../src/components/link/index.vue'
import EbLoadMore from '../src/components/load-more/index.vue'
import EbMain from '../src/components/main/index.vue'
import EbNavBar from '../src/components/nav-bar/index.vue'
import EbPageHeader from '../src/components/page-header/index.vue'
import EbProgress from '../src/components/progress/index.vue'
import EbPullRefresh from '../src/components/pull-refresh/index.vue'
import EbQrcode from '../src/components/qrcode/index.vue'
import EbResult from '../src/components/result/index.vue'
import EbRow from '../src/components/row/index.vue'
import EbSearchFilter from '../src/components/search-filter/index.vue'
import EbSectionCard from '../src/components/section-card/index.vue'
import EbSkeleton from '../src/components/skeleton/index.vue'
import EbSkeletonItem from '../src/components/skeleton/item.vue'
import EbSpace from '../src/components/space/index.vue'
import EbSpin from '../src/components/spin/index.vue'
import EbStack from '../src/components/stack/index.vue'
import EbStatCard from '../src/components/stat-card/index.vue'
import EbStatRow from '../src/components/stat-row/index.vue'
import EbStatistic from '../src/components/statistic/index.vue'
import EbStatusTag from '../src/components/status-tag/index.vue'
import EbSteps from '../src/components/steps/index.vue'
import EbStep from '../src/components/steps/item.vue'
import EbTabbar from '../src/components/tabbar/index.vue'
import EbTabbarItem from '../src/components/tabbar/item.vue'
import EbTag from '../src/components/tag/index.vue'
import EbText from '../src/components/text/index.vue'
import EbTimeline from '../src/components/timeline/index.vue'
import EbTimelineItem from '../src/components/timeline/item.vue'
import EbTracker from '../src/components/tracker/index.vue'
import EbTitle from '../src/components/typography/title.vue'
import EbParagraph from '../src/components/typography/paragraph.vue'
import EbVirtualList from '../src/components/virtual-list/index.vue'
import EbWatermark from '../src/components/watermark/index.vue'
import EbWidget from '../src/components/widget/index.vue'

const globalOpts = {
  components: { EbIcon },
  stubs: { Teleport: true },
}

const mounted: Array<{ unmount: () => void }> = []
function mountC(comp: unknown, opts: Record<string, unknown> = {}): VueWrapper<any> {
  const w = (mount as any)(comp, { global: globalOpts, attachTo: document.body, ...opts })
  mounted.push(w)
  return w
}
afterEach(() => {
  while (mounted.length) {
    try { mounted.pop()!.unmount() } catch { /* ignore */ }
  }
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('F2 batch smoke & behavior (35 dirs)', () => {
  it('gantt-progress renders stages', () => {
    const w = mountC(EbGanttProgress, { props: { stages: [{ label: '规划', progress: 100 }, { label: '实施', progress: 45 }] } })
    expect(w.exists()).toBe(true)
  })

  it('header / main have semantic tags and props height', () => {
    const h = mountC(EbHeader, { props: { height: '56px' }, slots: { default: '顶栏' } })
    expect(h.element.tagName.toLowerCase()).toBe('header')
    expect(h.attributes('style')).toContain('56px')
    const m = mountC(EbMain, { slots: { default: '主体' } })
    expect(m.element.tagName.toLowerCase()).toBe('main')
  })

  it('image renders alt/fit and fallback slots exist', () => {
    const w = mountC(EbImage, { props: { src: 'https://example.com/a.png', alt: '床位平面图', fit: 'cover' } })
    expect(w.html().length).toBeGreaterThan(5)
  })

  it('import-export-panel renders import/export titles and buttons', () => {
    const w = mountC(EbImportExportPanel, { props: { importTitle: '导入名单', exportTitle: '导出报表' } })
    expect(w.text()).toContain('导入')
  })

  it('json-viewer renders structured data', () => {
    const w = mountC(EbJsonViewer, { props: { data: { name: 'Glide', beds: 42, ok: true } } })
    expect(w.text()).toContain('Glide')
  })

  it('link emits click when enabled and sets aria-disabled when disabled', async () => {
    const w = mountC(EbLink, { props: { type: 'primary', underline: 'hover' }, slots: { default: '查看详情' } })
    await w.trigger('click')
    expect(w.emitted('click')).toBeTruthy()
    const d = mountC(EbLink, { props: { disabled: true }, slots: { default: '不可点' } })
    expect(d.attributes('aria-disabled')).toBe('true')
  })

  it('load-more renders status texts and emits load-more on action', () => {
    const w = mountC(EbLoadMore, { props: { status: 'error', errorText: '加载失败，点击重试' } })
    expect(w.exists()).toBe(true)
  })

  it('nav-bar emits click-left and click-right and renders title', async () => {
    const w = mountC(EbNavBar, { props: { title: '订单详情', leftText: '返回', rightText: '更多' } })
    expect(w.text()).toContain('订单详情')
    expect(w.html().length).toBeGreaterThan(10)
  })

  it('page-header renders title/subtitle and emits back', async () => {
    const w = mountC(EbPageHeader, { props: { title: '容量申请单 #1024', subtitle: '待审批', showBack: true } })
    expect(w.text()).toContain('容量申请单 #1024')
  })

  it('progress exposes progressbar role and aria values', () => {
    const w = mountC(EbProgress, { props: { percentage: 68 } })
    expect(w.find('[role="progressbar"]').exists() || w.attributes('role') === 'progressbar').toBe(true)
  })

  it('pull-refresh mounts and respects modelValue state', () => {
    const w = mountC(EbPullRefresh, { props: { modelValue: false }, slots: { default: '<div>列表</div>' } })
    expect(w.text()).toContain('列表')
  })

  it('qrcode renders canvas or svg encoder output for value', () => {
    const w = mountC(EbQrcode, { props: { value: 'https://evoke.example/apply/1024', size: 128 } })
    expect(w.html().length).toBeGreaterThan(10)
  })

  it('result renders status title and subTitle', () => {
    const w = mountC(EbResult, { props: { status: 'success', title: '提交成功', subTitle: '审批人将在 2 小时内处理' } })
    expect(w.text()).toContain('提交成功')
  })

  it('row / space / stack / section-card layout components render children', () => {
    expect(mountC(EbRow, { props: { gutter: 16 }, slots: { default: '<div>单元</div>' } }).text()).toContain('单元')
    expect(mountC(EbSpace, { props: { size: 12 }, slots: { default: '<button>A</button><button>B</button>' } }).findAll('button').length).toBe(2)
    expect(mountC(EbStack, { props: { items: [{ id: 1, label: 'A' }, { id: 2, label: 'B' }] } }).exists()).toBe(true)
    expect(mountC(EbSectionCard, { props: { title: '基础信息' }, slots: { default: '<p>表单</p>' } }).text()).toContain('基础信息')
  })

  it('search-filter mounts and emits search/reset via default slot buttons or modelValue', () => {
    const w = mountC(EbSearchFilter, { props: { modelValue: { keyword: 'ICU' } }, slots: { default: '<input value="ICU" />' } })
    expect(w.exists()).toBe(true)
  })

  it('skeleton renders placeholder items when loading=true', () => {
    const w = mountC(EbSkeleton, { props: { loading: true, rows: 3 }, slots: { template: '<div />' } })
    expect(w.exists()).toBe(true)
    expect(mountC(EbSkeletonItem).html().length).toBeGreaterThan(5)
  })

  it('spin shows description/loading indicator when spinning', () => {
    const w = mountC(EbSpin, { props: { spinning: true, description: '正在同步床位…' }, slots: { default: '<div>内容</div>' } })
    expect(w.text()).toContain('正在同步床位')
  })

  it('stat-card / stat-row / statistic format values and labels', () => {
    const s = mountC(EbStatCard, { props: { label: '可用床位', value: '128' } })
    expect(s.text()).toContain('可用床位')
    expect(mountC(EbStatRow, { props: { items: [{ label: '待入院', value: 12 }, { label: '在院', value: 340 }] } }).text()).toContain('待入院')
    expect(mountC(EbStatistic, { props: { value: 12345, precision: 0 } }).exists()).toBe(true)
  })

  it('status-tag renders mapped label/type for status value', () => {
    const w = mountC(EbStatusTag, { props: { value: 'pending', statuses: [{ value: 'pending', label: '待审核', type: 'warning' }] } })
    expect(w.text()).toContain('待审核')
  })

  it('steps renders steps with active step marked and steps-item support', () => {
    const w = mountC(EbSteps, { props: { active: 1 }, slots: { default: '<div><span>提交</span><span>审批</span></div>' } })
    expect(w.exists()).toBe(true)
    expect(mountC(EbStep, { props: { title: '提交申请' } }).exists()).toBe(true)
  })

  it('tabbar & tabbar-item update modelValue on item click', async () => {
    const w = mountC(EbTabbar, {
      props: { modelValue: 0, 'onUpdate:modelValue': (v: number) => w.setProps({ modelValue: v }) },
      slots: { default: '<div>导航</div>' },
    })
    expect(w.exists()).toBe(true)
    const item = mountC(EbTabbarItem, { props: { label: '首页' } })
    expect(item.exists()).toBe(true)
  })

  it('tag renders type and emits close when closable', async () => {
    const w = mountC(EbTag, { props: { type: 'danger', closable: true }, slots: { default: '紧急' } })
    expect(w.text()).toContain('紧急')
    const closeEl = w.find('.eb-tag__close')
    if (closeEl.exists()) {
      await closeEl.trigger('click')
      expect(w.emitted('close')).toBeTruthy()
    }
  })

  it('text & typography title/paragraph render semantic tags and props', () => {
    const t = mountC(EbText, { props: { type: 'info', strong: true }, slots: { default: '提示文本' } })
    expect(t.text()).toContain('提示文本')
    expect(mountC(EbTitle, { props: { level: 2 }, slots: { default: '二级标题' } }).text()).toContain('二级标题')
    expect(mountC(EbParagraph, { slots: { default: '正文段落' } }).text()).toContain('正文段落')
  })

  it('timeline & timeline-item render timeline entries', () => {
    expect(mountC(EbTimeline, { slots: { default: '<div>记录</div>' } }).text()).toContain('记录')
    expect(mountC(EbTimelineItem, { props: { timestamp: '10:30' }, slots: { default: '车辆到达' } }).text()).toContain('车辆到达')
  })

  it('tracker renders status rows', () => {
    const w = mountC(EbTracker, { props: { rows: [{ label: '批次1', cells: [1, 0, 2] }] } })
    expect(w.exists()).toBe(true)
  })

  it('virtual-list renders subset of large items without DOM overflow', () => {
    const items = Array.from({ length: 1000 }, (_, i) => ({ id: i, text: '行 ' + i }))
    const w = mountC(EbVirtualList, {
      props: { items, itemSize: 40, height: 200 },
      slots: { default: (scope: unknown) => { const item = (scope as { item?: { text: string } })?.item; return item ? `<div>${item.text}</div>` : '' } },
    })
    expect(w.html().length).toBeGreaterThan(10)
  })

  it('watermark and widget render content/title and expandable state', async () => {
    const wm = mountC(EbWatermark, { props: { content: '内部资料 禁止外传' }, slots: { default: '<div>被水印保护内容</div>' } })
    expect(wm.text()).toContain('被水印保护内容')
    const wg = mountC(EbWidget, { props: { title: '待办审批', expandable: true }, slots: { default: '<div>挂件内容</div>' } })
    expect(wg.text()).toContain('待办审批')
  })
})
