import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EbTree from '../src/components/tree/index.vue'

const treeData = [
  {
    id: 1,
    label: '一级 1',
    children: [
      { id: 11, label: '二级 1-1', children: [{ id: 111, label: '三级 1-1-1' }] },
      { id: 12, label: '二级 1-2' },
    ],
  },
  {
    id: 2,
    label: '一级 2',
    children: [{ id: 21, label: '二级 2-1' }],
  },
]

const mountTree = (props = {}) =>
  mount(EbTree, { props: { data: treeData, nodeKey: 'id', defaultExpandAll: true, ...props } })

const nodeOf = (wrapper, label) =>
  wrapper.findAll('.eb-tree-node').find((n) => n.find('.eb-tree-node__label').text() === label)

const rowOf = (wrapper, label) => nodeOf(wrapper, label).find('.eb-tree-node__content')

/** jsdom 没有布局，行高手动给定，落点比例才可算 */
function mockRect(el, { top = 0, height = 32 } = {}) {
  el.getBoundingClientRect = () => ({
    top, height, bottom: top + height, left: 0, right: 240, width: 240, x: 0, y: top,
  })
}

/** jsdom 无 DragEvent，手工构造并补 clientY / dataTransfer */
function fireDrag(el, type, { clientY = 0, relatedTarget = null } = {}) {
  const e = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(e, 'clientY', { value: clientY })
  if (relatedTarget) Object.defineProperty(e, 'relatedTarget', { value: relatedTarget })
  e.dataTransfer = { effectAllowed: '', dropEffect: '', setData() {}, getData: () => '' }
  el.dispatchEvent(e)
  return e
}

async function startDrag(wrapper, label) {
  const row = rowOf(wrapper, label)
  mockRect(row.element)
  fireDrag(row.element, 'dragstart', { clientY: 16 })
  await nextTick()
  return row
}

async function hoverRow(row, clientY) {
  mockRect(row.element)
  fireDrag(row.element, 'dragover', { clientY })
  await nextTick()
}

describe('EbTree 拖拽', () => {
  it('draggable 关闭时行不带 draggable，dragstart 不产生事件', async () => {
    const wrapper = mountTree()
    expect(rowOf(wrapper, '一级 1').attributes('draggable')).toBeUndefined()

    const row = rowOf(wrapper, '一级 1')
    mockRect(row.element)
    fireDrag(row.element, 'dragstart', { clientY: 16 })
    await nextTick()
    expect(wrapper.emitted('node-drag-start')).toBeUndefined()
  })

  it('开启后可拖，dragstart 发出模型节点', async () => {
    const wrapper = mountTree({ draggable: true })
    const row = rowOf(wrapper, '一级 1')
    expect(row.attributes('draggable')).toBe('true')

    await startDrag(wrapper, '一级 1')
    const [node] = wrapper.emitted('node-drag-start')[0]
    expect(node.key).toBe(1)
    expect(wrapper.find('.eb-tree').classes()).toContain('eb-tree--dragging')
  })

  it('拖到节点中部：inner 落点，drop 后成为其子节点', async () => {
    const wrapper = mountTree({ draggable: true })
    await startDrag(wrapper, '二级 1-2')

    const target = rowOf(wrapper, '一级 2')
    await hoverRow(target, 16)
    expect(target.classes()).toContain('is-drop-inner')

    fireDrag(target.element, 'drop', { clientY: 16 })
    await nextTick()

    const group = nodeOf(wrapper, '一级 2').find('.eb-tree-node__children')
    expect(group.text()).toContain('二级 1-2')
    const [dragged, dropped, type] = wrapper.emitted('node-drop')[0]
    expect(dragged.key).toBe(12)
    expect(dropped.key).toBe(2)
    expect(type).toBe('inner')
  })

  it('拖到节点下缘：next 落点，drop 后成其后一个兄弟', async () => {
    const wrapper = mountTree({ draggable: true })
    await startDrag(wrapper, '二级 1-1')

    const target = rowOf(wrapper, '二级 1-2')
    await hoverRow(target, 30)
    expect(target.classes()).toContain('is-drop-next')

    fireDrag(target.element, 'drop', { clientY: 30 })
    await nextTick()

    const group = nodeOf(wrapper, '一级 1').find('.eb-tree-node__children')
    const labels = [...group.element.children].map((el) =>
      el.querySelector(':scope > .eb-tree-node__content .eb-tree-node__label').textContent.trim()
    )
    expect(labels).toEqual(['二级 1-2', '二级 1-1'])
  })

  it('拖到节点上缘：prev 落点，drop 后成其前一个兄弟', async () => {
    const wrapper = mountTree({ draggable: true })
    await startDrag(wrapper, '二级 1-2')

    const target = rowOf(wrapper, '二级 1-1')
    await hoverRow(target, 2)
    expect(target.classes()).toContain('is-drop-prev')

    fireDrag(target.element, 'drop', { clientY: 2 })
    await nextTick()

    const group = nodeOf(wrapper, '一级 1').find('.eb-tree-node__children')
    const labels = [...group.element.children].map((el) =>
      el.querySelector(':scope > .eb-tree-node__content .eb-tree-node__label').textContent.trim()
    )
    expect(labels).toEqual(['二级 1-2', '二级 1-1'])
  })

  it('不能拖进自身后代：不出现落点，drop 不改结构', async () => {
    const wrapper = mountTree({ draggable: true })
    await startDrag(wrapper, '一级 1')

    const descendant = rowOf(wrapper, '二级 1-1')
    await hoverRow(descendant, 16)
    expect(descendant.classes()).not.toContain('is-drop-inner')

    fireDrag(descendant.element, 'drop', { clientY: 16 })
    await nextTick()
    expect(wrapper.emitted('node-drop')).toBeUndefined()
    // 一级 1 仍在根级
    const roots = [...wrapper.find('.eb-tree').element.children].filter((el) =>
      el.classList.contains('eb-tree-node')
    )
    expect(roots.map((el) => el.getAttribute('data-key'))).toEqual(['1', '2'])
  })

  it('allow-drag 返回 false 时取消拖动', async () => {
    const wrapper = mountTree({ draggable: true, allowDrag: (node) => node.key !== 1 })
    await startDrag(wrapper, '一级 1')
    expect(wrapper.emitted('node-drag-start')).toBeUndefined()
  })

  it('allow-drop 返回 false 时不出现落点、drop 不移动', async () => {
    const wrapper = mountTree({
      draggable: true,
      allowDrop: (_d, dropNode, type) => !(dropNode.key === 2 && type === 'inner'),
    })
    await startDrag(wrapper, '二级 1-2')

    const target = rowOf(wrapper, '一级 2')
    await hoverRow(target, 16)
    expect(target.classes()).not.toContain('is-drop-inner')

    fireDrag(target.element, 'drop', { clientY: 16 })
    await nextTick()
    expect(wrapper.emitted('node-drop')).toBeUndefined()
  })

  it('dragend 汇总最后落点', async () => {
    const wrapper = mountTree({ draggable: true })
    await startDrag(wrapper, '二级 1-2')
    const target = rowOf(wrapper, '一级 2')
    await hoverRow(target, 30)

    fireDrag(rowOf(wrapper, '二级 1-2').element, 'dragend')
    await nextTick()
    const [node, dropNode, type] = wrapper.emitted('node-drag-end')[0]
    expect(node.key).toBe(12)
    expect(dropNode.key).toBe(2)
    expect(type).toBe('next')
    expect(wrapper.find('.eb-tree').classes()).not.toContain('eb-tree--dragging')
  })
})
