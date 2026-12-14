import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createCommentVNode, h } from 'vue'
import EbDataWorkspace from '../src/components/data-workspace/index.vue'

/**
 * 工作区插槽占位契约 —— `$slots.x` 只代表「插槽被声明过」。
 *
 * 业务侧普遍写成 <template v-if="cond" #widgets>…</template>：
 * 条件为假时插槽仍在、内容只剩一个注释节点，容器若照常渲染就会吃掉自己的
 * margin-bottom。商品与库存模块没有挂件，却因此空出了一整块高度。
 */

function mountWith(slots = {}, props = {}) {
  return mount(EbDataWorkspace, {
    props: { title: '商品与库存', ...props },
    slots,
    attachTo: document.body,
  })
}

const emptySlot = () => [createCommentVNode('v-if', true)]

describe('数据工作区：空插槽不占位', () => {
  it('条件插槽为空时不渲染挂件容器', () => {
    const w = mountWith({ widgets: emptySlot })
    expect(w.find('.eb-workspace__widgets').exists()).toBe(false)
    w.unmount()
  })

  it('挂件有内容时照常渲染容器', () => {
    const w = mountWith({ widgets: () => [h('div', { class: 'w' }, '挂件')] })
    expect(w.find('.eb-workspace__widgets').exists()).toBe(true)
    w.unmount()
  })

  it('筛选插槽为空时不渲染筛选容器', () => {
    const w = mountWith({ filters: emptySlot })
    expect(w.find('.eb-workspace__filters').exists()).toBe(false)
    w.unmount()
  })

  it('只有右侧动作、视图为空时：toolbar 保留，空的视图区不渲染', () => {
    const w = mountWith({
      views: emptySlot,
      'views-actions': () => [h('button', '筛选')],
    })
    expect(w.find('.eb-workspace__toolbar').exists()).toBe(true)
    expect(w.find('.eb-workspace__views').exists()).toBe(false)
    expect(w.find('.eb-workspace__views-actions').exists()).toBe(true)
    w.unmount()
  })

  it('aside / actions 为空时不撑出页头第二列', () => {
    const w = mountWith({ aside: emptySlot, actions: emptySlot })
    expect(w.find('.eb-workspace__aside').exists()).toBe(false)
    expect(w.find('.eb-workspace__actions').exists()).toBe(false)
    // 标题仍在，页头本身要保留
    expect(w.find('.eb-workspace__header').exists()).toBe(true)
    w.unmount()
  })

  it('纯空白文本不算内容', () => {
    const w = mountWith({ widgets: () => '   ' })
    expect(w.find('.eb-workspace__widgets').exists()).toBe(false)
    w.unmount()
  })
})
