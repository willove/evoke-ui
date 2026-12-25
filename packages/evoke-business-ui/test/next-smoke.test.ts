import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import * as lib from '../src'
import EvokeBusinessNext from '../src'

/**
 * 全量导出组件挂载冒烟测试：
 * 遍历 src/index.ts 导出的全部 Eb* 组件（含 SFC），在默认/最小安全 props 下挂载并立即卸载，
 * 确保全量升级后没有任何导出组件在首屏渲染阶段抛异常。
 */
const propsOverrides: Record<string, Record<string, unknown>> = {
  EbTable: { data: [] },
  EbTableColumn: {},
  EbDataTable: { columns: [], data: [] },
  EbTree: { data: [] },
  EbTransfer: { data: [], modelValue: [] },
  EbSelect: {},
  EbCascader: { options: [] },
  EbTreeSelect: { data: [] },
  EbTabs: {},
  EbTabPane: { label: 'Tab A', name: 'a' },
  EbBreadcrumb: { items: [] },
  EbSteps: { active: 0 },
  EbStep: { title: '步骤一' },
  EbTimeline: {},
  EbTimelineItem: { timestamp: '10:00' },
  EbDropdown: {},
  EbDropdownMenu: {},
  EbDropdownItem: {},
  EbMenu: {},
  EbMenuItem: { index: '1' },
  EbSubMenu: { index: 'sub' },
  EbMenuItemGroup: {},
  EbCarousel: {},
  EbCarouselItem: {},
  EbCollapse: {},
  EbCollapseItem: { title: '面板', name: '1' },
  EbDescriptions: {},
  EbDescriptionsItem: { label: '名称' },
  EbRadioGroup: {},
  EbRadio: { label: 'a' },
  EbRadioButton: { label: 'a' },
  EbCheckboxGroup: {},
  EbCheckbox: { label: 'a' },
  EbCheckboxButton: { label: 'a' },
  EbButtonGroup: {},
  EbInputNumber: {},
  EbFormItem: { label: '字段' },
  EbForm: { model: {} },
  EbProgress: { percentage: 30 },
  EbSlider: {},
  EbAvatar: { alt: '测试' },
  EbSkeleton: {},
  EbImage: { src: '' },
  EbAvatarGroup: {},
  EbFloatButtonGroup: {},
  EbQrcode: { value: 'https://example.com' },
  EbJsonViewer: { data: {} },
  EbVirtualList: { items: [], itemSize: 32 },
  EbStatRow: { items: [] },
  EbBarList: { items: [] },
  EbTracker: { rows: [] },
  EbAuditTimeline: { items: [] },
  EbStatusTag: { value: 'ok' },
  EbColumnSettings: { columns: [], modelValue: [] },
  EbBoard: { columns: [] },
  EbGanttProgress: { stages: [] },
  EbDetailDescriptions: { data: {}, items: [] },
  EbSplitter: {},
  EbSplitterPanel: {},
  EbProvenance: { value: '68%', label: '覆盖率' },
  EbOption: { label: '选项 A', value: 'a' },
  EbWidget: { title: '挂件标题' },
  EbBoardCard: { title: '卡片标题' },
  EbPageHeader: { title: '页面标题' },
  EbTablePage: { request: () => Promise.resolve({ list: [], total: 0 }) },
  EbAnchorLink: { href: '#demo-anchor', title: '锚点' },
}

describe('all exported Eb* components smoke mount', () => {
  const entries = Object.entries(lib).filter(
    ([name, comp]) =>
      name.startsWith('Eb') && name !== 'EbChart' &&
      comp !== null &&
      (typeof comp === 'object' || typeof comp === 'function') &&
      // 排除命令式服务（EbMessage / EbNotify / EbMsgbox / EbLoading 普通对象）与非组件
      (typeof (comp as { setup?: unknown }).setup === 'function' ||
        typeof (comp as { render?: unknown }).render === 'function' ||
        Boolean((comp as { __name?: unknown }).__name)),
  )

  it('has the full upstream component surface (>= 150 exported components)', () => {
    expect(entries.length).toBeGreaterThanOrEqual(150)
  })

  for (const [name, comp] of entries) {
    it(`mounts ${name} without throwing`, () => {
      const props = propsOverrides[name] ?? {}
      const wrapper: any = (mount as any)(comp, {
        props,
        slots: { default: '示例文本', reference: '<button type="button">触发器</button>' },
        global: {
          plugins: [EvokeBusinessNext],
          stubs: { Teleport: true },
        },
        attachTo: document.body,
      })
      expect(wrapper.exists()).toBe(true)
      wrapper.unmount()
      document.body.querySelectorAll('.eb-overlay, .eb-select-dropdown, .eb-message, .eb-notify').forEach((n) => n.remove())
    })
  }
})
