import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EvokeBusinessUI from '../src/index'
import EbDataWorkspace from '../src/components/data-workspace/index.vue'
import EbDataTable from '../src/components/data-table/index.vue'
import EbBoardCard from '../src/components/board-card/index.vue'
import WorkspaceList from '../contracts/skeletons/workspace-list.vue'
import WorkspaceBoard from '../contracts/skeletons/workspace-board.vue'
import WorkspaceDetail from '../contracts/skeletons/workspace-detail.vue'

const mountSkeleton = (component) => mount(component, {
  attachTo: document.body,
  global: {
    plugins: [EvokeBusinessUI],
    stubs: { EbChart: true },
  },
})

describe('配方骨架运行时：工作区 Inspector 可打开', () => {
  it('workspace-list 点击行后右侧 Inspector 展开', async () => {
    const wrapper = mountSkeleton(WorkspaceList)
    await nextTick()
    const workspace = wrapper.findComponent(EbDataWorkspace)
    expect(workspace.props('inspectorOpen')).toBe(false)

    wrapper.findComponent(EbDataTable).vm.$emit('row-click', { id: 'M-1041' })
    await nextTick()
    await nextTick()
    expect(workspace.props('inspectorOpen')).toBe(true)
    expect(wrapper.find('.eb-inspector').element.style.display).not.toBe('none')
    wrapper.unmount()
  })

  it('workspace-board 点击卡片后右侧 Inspector 展开', async () => {
    const wrapper = mountSkeleton(WorkspaceBoard)
    await nextTick()
    const workspace = wrapper.findComponent(EbDataWorkspace)
    expect(workspace.props('inspectorOpen')).toBe(false)

    await wrapper.findComponent(EbBoardCard).trigger('click')
    await nextTick()
    await nextTick()
    expect(workspace.props('inspectorOpen')).toBe(true)
    expect(wrapper.find('.eb-inspector').element.style.display).not.toBe('none')
    wrapper.unmount()
  })

  it('workspace-detail 默认展开 Inspector，关闭后收起', async () => {
    const wrapper = mountSkeleton(WorkspaceDetail)
    await nextTick()
    await nextTick()
    const workspace = wrapper.findComponent(EbDataWorkspace)
    expect(workspace.props('inspectorOpen')).toBe(true)
    expect(wrapper.find('.eb-inspector').element.style.display).not.toBe('none')

    await wrapper.find('.eb-inspector__close').trigger('click')
    await nextTick()
    expect(workspace.props('inspectorOpen')).toBe(false)
    wrapper.unmount()
  })
})
