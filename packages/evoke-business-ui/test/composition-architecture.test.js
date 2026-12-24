// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import EbDataWorkspace from '../src/components/data-workspace/index.vue'
import EbInspector from '../src/components/inspector/index.vue'
import EbAvatar from '../src/components/avatar/index.vue'
import EbDataTable from '../src/components/data-table/index.vue'
import EbMenu from '../src/components/menu/index.vue'
import EbMenuItem from '../src/components/menu/item.vue'
import EbBreadcrumb from '../src/components/breadcrumb/index.vue'
import EbBreadcrumbItem from '../src/components/breadcrumb/item.vue'

const stylesDir = resolve(__dirname, '../src/styles')

describe('组合架构契约：Inspector 双模式', () => {
  const mountWs = (wsAttrs) =>
    mount(
      {
        props: { wsAttrs: { type: Object, required: true } },
        components: { 'eb-data-workspace': EbDataWorkspace },
        template:
          '<eb-data-workspace v-bind="wsAttrs"><article>列表正文</article><template #inspector><p>当前详情</p></template><template #inspector-footer><button type="button">保存</button></template></eb-data-workspace>',
      },
      { props: { wsAttrs }, attachTo: document.body },
    )

  it('默认 overlay 模式：fixed 停靠浮层、带遮罩，不占主内容宽度', () => {
    const w = mountWs({ title: '测试', inspectorOpen: true })
    const ins = w.findComponent(EbInspector)
    expect(w.classes()).not.toContain('eb-workspace--push-inspector')
    expect(ins.props('docked')).toBe(true)
    expect(ins.props('modal')).toBe(true)
    w.unmount()
  })

  it('push 模式：关闭浮层停靠与遮罩，根容器标记并排布局', () => {
    const w = mountWs({ title: '测试', inspectorOpen: true, inspectorMode: 'push', inspectorModal: true })
    const ins = w.findComponent(EbInspector)
    expect(w.classes()).toContain('eb-workspace--push-inspector')
    expect(ins.props('docked')).toBe(false)
    expect(ins.props('modal')).toBe(false)
    expect(ins.props('modelValue')).toBe(true)
    expect(w.find('.eb-inspector__backdrop').exists()).toBe(false)
    w.unmount()
  })
})

describe('组合架构契约：文字头像可读性', () => {
  it('数字尺寸同步写入 --eb-avatar-size，避免字号按默认 40px 溢出', () => {
    const w = mount(EbAvatar, { props: { size: 28 }, slots: { default: () => '小小' } })
    expect(w.element.style.getPropertyValue('--eb-avatar-size')).toBe('28px')
    w.unmount()
  })
})

describe('组合架构契约：DataTable 工具栏与分页按需显示', () => {
  const rows = [{ id: 1, name: '甲' }, { id: 2, name: '乙' }]
  const cols = [{ prop: 'name', label: '姓名' }]

  it('showTotal=false 且无标题/插槽时不渲染空 toolbar 壳', () => {
    const w = mount(EbDataTable, { props: { data: rows, total: 2, columns: cols, showTotal: false } })
    expect(w.find('.eb-data-table__toolbar').exists()).toBe(false)
    w.unmount()
  })

  it('hideOnSinglePage 默认收起单页分页，可传 false 常显', () => {
    const w = mount(EbDataTable, { props: { data: rows, total: 2, pageSize: 10, columns: cols } })
    expect(w.find('.eb-data-table__pagination').exists()).toBe(false)
    const w2 = mount(EbDataTable, { props: { data: rows, total: 2, pageSize: 10, columns: cols, hideOnSinglePage: false } })
    expect(w2.find('.eb-data-table__pagination').exists()).toBe(true)
    w.unmount()
    w2.unmount()
  })

  it('operationsAlign 支持显式左对齐且通过列校验', async () => {
    const w = mount(EbDataTable, {
      props: { data: rows, columns: cols, showPagination: false, operationsAlign: 'left' },
      slots: { operations: () => h('button', { type: 'button' }, '详情') },
    })
    await nextTick()
    expect(w.html()).toContain('is-left')
    w.unmount()
  })
})

describe('组合架构契约：路由注入兼容 Vue Router Symbol 实例', () => {
  const installRouterPlugin = (pushSpy) => (app) => {
    app.config.globalProperties.$router = { push: pushSpy, replace: vi.fn() }
  }

  it('EbMenu router 模式无字符串注入时仍从 $router 跳转', async () => {
    const push = vi.fn()
    const w = mount(
      {
        components: { 'eb-menu': EbMenu, 'eb-menu-item': EbMenuItem },
        template: '<eb-menu router default-active="/a"><eb-menu-item index="/agents">同事</eb-menu-item></eb-menu>',
      },
      { global: { plugins: [installRouterPlugin(push)] } },
    )
    await nextTick()
    await w.find('.eb-menu-item').trigger('click')
    expect(push).toHaveBeenCalledWith('/agents')
    w.unmount()
  })

  it('EbBreadcrumbItem 无字符串注入时通过 $router.push 跳转', async () => {
    const push = vi.fn()
    const w = mount(
      {
        components: { 'eb-breadcrumb': EbBreadcrumb, 'eb-breadcrumb-item': EbBreadcrumbItem },
        template: '<eb-breadcrumb><eb-breadcrumb-item to="/dashboard">首页</eb-breadcrumb-item></eb-breadcrumb>',
      },
      { global: { plugins: [installRouterPlugin(push)] } },
    )
    await nextTick()
    await w.find('.eb-breadcrumb__inner').trigger('click')
    expect(push).toHaveBeenCalledWith('/dashboard')
    w.unmount()
  })
})

describe('外观令牌契约：action 石墨主按钮、primary 紫用于链接', () => {
  it('appearance.css 是样式入口最后一层，且 link/danger-link 令牌映射正确', () => {
    const indexCss = readFileSync(resolve(stylesDir, 'index.css'), 'utf8')
    const imports = indexCss.match(/@import\s+['"][^'"]+['"]/g) || []
    expect(imports.at(-1)).toContain('appearance.css')

    const appCss = readFileSync(resolve(stylesDir, 'appearance.css'), 'utf8')
    expect(appCss).toContain('html:root .eb-button.eb-button.is-link,')
    const dangerLinkIdx = appCss.indexOf('html:root .eb-button.eb-button.is-link.eb-button--danger,')
    expect(dangerLinkIdx).toBeGreaterThan(0)
    expect(appCss.slice(dangerLinkIdx, dangerLinkIdx + 220)).toContain('--eb-button-text-color: var(--eb-color-danger);')
  })
})
