/**
 * 服务端渲染兼容：服务端输出要与客户端水合的首帧一致，否则页面会报水合不一致
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h, defineComponent, onBeforeMount } from 'vue'
import { renderToString } from 'vue/server-renderer'
import EbTable from '../src/components/table/index.vue'
import EbTableColumn from '../src/components/table/column.vue'
import { useTable } from '../src/composables/useTable'

const rows = [{ id: 1, name: '苹果' }]

describe('EbTableColumn 服务端渲染', () => {
  it('每列在服务端输出一个注释占位，与客户端水合首帧一致', async () => {
    const html = await renderToString(
      h(EbTable, { data: rows }, () => [
        h(EbTableColumn, { prop: 'name', label: '名称' }),
        h(EbTableColumn, { prop: 'id', label: '编号' }),
      ])
    )
    const slot = html.match(/<div class="eb-table__column-slot"[^>]*>([\s\S]*?)<\/div>/)
    expect(slot).not.toBeNull()
    expect(slot[1]).toBe('<!--[--><!----><!----><!--]-->')
  })

  it('客户端列组件同样不产出元素节点', () => {
    const wrapper = mount(EbTable, {
      props: { data: rows },
      slots: { default: () => [h(EbTableColumn, { prop: 'name', label: '名称' })] },
    })
    const slot = wrapper.find('.eb-table__column-slot').element
    expect([...slot.children].length).toBe(0)
    expect(slot.textContent).toBe('')
  })
})

describe('useTable 首查时机', () => {
  it('组件内首帧就是加载态，请求推迟到挂载后：服务端渲染不请求，输出同一个状态', async () => {
    const fetchFn = vi.fn(() => Promise.resolve({ list: [], total: 0 }))
    const seen = {}
    const Probe = defineComponent({
      setup() {
        const table = useTable(fetchFn)
        onBeforeMount(() => {
          seen.loading = table.loading.value
          seen.calls = fetchFn.mock.calls.length
        })
        return () => h('span', table.loading.value ? '加载中' : '空闲')
      },
    })

    const html = await renderToString(h(Probe))
    expect(html).toContain('加载中')
    expect(fetchFn).not.toHaveBeenCalled()

    mount(Probe)
    expect(seen).toEqual({ loading: true, calls: 0 })
    expect(fetchFn).toHaveBeenCalledTimes(1)
    await flushPromises()
  })

  it('关掉 immediate 或没有请求函数时不进入加载态，也不请求', async () => {
    const fetchFn = vi.fn(() => Promise.resolve([]))
    const lazy = useTable(fetchFn, { immediate: false })
    expect(lazy.loading.value).toBe(false)
    const bare = useTable(undefined)
    expect(bare.loading.value).toBe(false)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('组件外调用仍立即首查', async () => {
    const fetchFn = vi.fn(() => Promise.resolve([]))
    const table = useTable(fetchFn)
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(table.loading.value).toBe(true)
    await flushPromises()
    expect(table.loading.value).toBe(false)
  })
})
