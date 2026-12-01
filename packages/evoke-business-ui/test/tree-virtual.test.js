import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EbTree from '../src/components/tree/index.vue'

const rows = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, label: `节点 ${i + 1}` }))

const flatData = [
  { id: 'a', label: 'A', children: [{ id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }] },
  { id: 'b', label: 'B' },
]

let OriginalRO

beforeEach(() => {
  OriginalRO = globalThis.ResizeObserver
  // jsdom 无布局：接管 ResizeObserver，在 observe 时给出 104px 视口（4 行）
  globalThis.ResizeObserver = class {
    constructor(cb) {
      this.cb = cb
    }

    observe(el) {
      Object.defineProperty(el, 'clientHeight', { value: 104, configurable: true })
      this.cb()
    }

    disconnect() {}
  }
})

afterEach(() => {
  globalThis.ResizeObserver = OriginalRO
})

async function mountVirtual(props = {}) {
  const wrapper = mount(EbTree, {
    props: { data: rows, nodeKey: 'id', virtual: true, itemHeight: 26, height: 104, ...props },
    attachTo: document.body,
  })
  await nextTick()
  await nextTick()
  return wrapper
}

const labelsOf = (wrapper) =>
  wrapper.findAll('.eb-tree-node__label').map((n) => n.text())

describe('EbTree 虚拟滚动', () => {
  it('只渲染窗口内节点，phantom 撑出总高', async () => {
    const wrapper = await mountVirtual()
    // 视口 4 行 + 上下各 4 行缓冲
    expect(labelsOf(wrapper).length).toBe(8)
    expect(labelsOf(wrapper)[0]).toBe('节点 1')

    const phantom = wrapper.find('.eb-tree__virtual-phantom')
    expect(phantom.attributes('style')).toContain('height: 5200px')
    expect(wrapper.findAll('.eb-tree-node').length).toBe(8)
  })

  it('滚动后窗口切片跟随', async () => {
    const wrapper = await mountVirtual()
    const scroll = wrapper.find('.eb-tree__virtual')
    scroll.element.scrollTop = 1040
    await scroll.trigger('scroll')
    await nextTick()

    // floor(1040 / 26) - 4 = 36 → 第 37 个节点起
    const labels = labelsOf(wrapper)
    expect(labels[0]).toBe('节点 37')
    expect(labels.length).toBeLessThanOrEqual(13)
  })

  it('展开后可见总数与总高同步', async () => {
    const wrapper = await mountVirtual({ data: flatData, defaultExpandAll: false })
    const phantom = wrapper.find('.eb-tree__virtual-phantom')
    expect(phantom.attributes('style')).toContain('height: 52px')
    expect(labelsOf(wrapper)).toEqual(['A', 'B'])

    await wrapper.find('.eb-tree-node__content').trigger('click')
    await nextTick()
    expect(labelsOf(wrapper)).toEqual(['A', 'A1', 'A2', 'B'])
    expect(phantom.attributes('style')).toContain('height: 104px')
  })

  it('非虚拟模式保持嵌套 DOM，节点全量渲染', async () => {
    const wrapper = mount(EbTree, {
      props: { data: flatData, nodeKey: 'id', defaultExpandAll: true },
    })
    await nextTick()
    expect(wrapper.find('.eb-tree__virtual').exists()).toBe(false)
    expect(wrapper.find('.eb-tree-node__children').exists()).toBe(true)
    expect(labelsOf(wrapper)).toEqual(['A', 'A1', 'A2', 'B'])
  })

  it('虚拟模式行绝对定位，按 index*itemHeight 落位', async () => {
    const wrapper = await mountVirtual()
    const nodes = wrapper.findAll('.eb-tree__virtual-phantom > .eb-tree-node')
    expect(nodes[0].attributes('style')).toContain('top: 0px')
    expect(nodes[5].attributes('style')).toContain('top: 130px')
  })
})
