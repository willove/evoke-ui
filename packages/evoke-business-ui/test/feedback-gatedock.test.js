/**
 * GateDock 反馈回归（plans/feedback-from-gatedock.md）
 *
 * 覆盖：
 * 1. tabs 选中条跟随——jsdom 无布局，这里锁「每个 item 都被 ResizeObserver 观察」这一机制前提
 * 2. v-permission 不再从 DOM 移除（兄弟 v-if 不崩）+ ConfigProvider 权限生效 + 动态 binding 重算
 * 3. dialog 三段式结构（body 可滚、footer 不参与滚动）——几何在浏览器里验，这里锁结构
 * 4. formatRelativeTime 将来时间与日历日差边界
 * 5. tabs ARIA tab pattern
 * 6. select 单向绑定不内部漂移
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, withDirectives } from 'vue'
import EbTabs from '../src/components/tabs/index.vue'
import EbTabPane from '../src/components/tabs/pane.vue'
import EbButton from '../src/components/button/index.vue'
import EbDialog from '../src/components/dialog/index.vue'
import EbSelect from '../src/components/select/index.vue'
import EbOption from '../src/components/select/option.vue'
import EbConfigProvider from '../src/components/config-provider/index.vue'
import { createPermissionDirective } from '../src/directives/permission'
import { setPermissions } from '../src/composables/usePermission'
import { formatRelativeTime } from '../src/utils/format'

const tick = async (n = 4) => {
  for (let i = 0; i < n; i += 1) await nextTick()
}

const permission = createPermissionDirective()

function mountTabs() {
  return mount(
    defineComponent({
      render: () =>
        h(EbTabs, { modelValue: 'a' }, {
          default: () => [
            h(EbTabPane, { name: 'a', label: '甲' }, { default: () => 'A' }),
            h(EbTabPane, { name: 'b', label: '乙' }, { default: () => 'B' }),
            h(EbTabPane, { name: 'c', label: '丙', disabled: true }, { default: () => 'C' }),
          ],
        }),
    }),
    { attachTo: document.body }
  )
}

describe('tabs：选中条跟随的机制前提', () => {
  const Original = globalThis.ResizeObserver
  const instances = []

  beforeAll(() => {
    class ROStub {
      constructor(cb) {
        this.cb = cb
        this.targets = []
        instances.push(this)
      }
      observe(el) {
        this.targets.push(el)
      }
      disconnect() {
        this.targets = []
      }
    }
    globalThis.ResizeObserver = ROStub
  })

  afterAll(() => {
    globalThis.ResizeObserver = Original
  })

  it('每个 .eb-tabs__item 都被单独观察（不是只观察 nav）', async () => {
    instances.length = 0
    const wrapper = mountTabs()
    await tick(6)
    const observed = instances.flatMap((ro) => ro.targets)
    const items = [...document.querySelectorAll('.eb-tabs__item')]
    expect(items).toHaveLength(3)
    items.forEach((el) => expect(observed).toContain(el))
    // 一个 item 尺寸变化 → 至少一个观察器会回调
    expect(instances.some((ro) => ro.targets.includes(items[1]))).toBe(true)
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('暴露 updateActiveBar 供外部手动对齐', () => {
    const wrapper = mountTabs()
    expect(typeof wrapper.findComponent(EbTabs).vm.updateActiveBar).toBe('function')
    wrapper.unmount()
    document.body.innerHTML = ''
  })
})

describe('tabs：APG tab pattern', () => {
  it('tablist / tab / tabpanel 三件套与 id 关联', async () => {
    const wrapper = mountTabs()
    await tick(4)
    const nav = wrapper.find('.eb-tabs__nav')
    expect(nav.attributes('role')).toBe('tablist')
    expect(nav.attributes('aria-orientation')).toBe('horizontal')

    const items = wrapper.findAll('.eb-tabs__item')
    const panels = wrapper.findAll('.eb-tab-pane')
    expect(items[0].attributes('role')).toBe('tab')
    expect(items[0].attributes('aria-selected')).toBe('true')
    expect(items[0].attributes('id')).toBeTruthy()
    expect(items[0].attributes('aria-controls')).toBe(panels[0].attributes('id'))
    expect(panels[0].attributes('aria-labelledby')).toBe(items[0].attributes('id'))
    expect(items[0].attributes('aria-controls')).not.toBe(items[1].attributes('aria-controls'))
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('roving tabindex：只有激活项是 0，禁用项另有 aria-disabled', async () => {
    const wrapper = mountTabs()
    await tick(4)
    const items = wrapper.findAll('.eb-tabs__item')
    expect(items.map((i) => i.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    expect(items[2].attributes('aria-disabled')).toBe('true')
    expect(items[0].attributes('aria-disabled')).toBeUndefined()
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('Space 键激活页签', async () => {
    const wrapper = mountTabs()
    await tick(4)
    const items = wrapper.findAll('.eb-tabs__item')
    await items[1].trigger('keydown', { key: ' ' })
    await tick(3)
    expect(wrapper.findAll('.eb-tabs__item')[1].attributes('aria-selected')).toBe('true')
    wrapper.unmount()
    document.body.innerHTML = ''
  })
})

describe('v-permission：隐藏而非移除', () => {
  it('相邻 v-if 兄弟切换不再抛 NotFoundError', async () => {
    setPermissions(['other'])
    const App = defineComponent({
      setup() {
        const show = ref(false)
        return { show }
      },
      render() {
        return h('div', [
          this.show ? h('i', { id: 'before' }, 'B') : null,
          withDirectives(h('button', { id: 'guarded' }, 'G'), [[permission, 'sys:delete']]),
          this.show ? h('b', { id: 'after' }, 'A') : null,
        ])
      },
    })
    const wrapper = mount(App, { attachTo: document.body })
    await tick()
    expect(document.querySelector('#guarded')).toBeTruthy()
    expect(() => (wrapper.vm.show = true)).not.toThrow()
    await tick()
    expect(document.querySelector('#after')).toBeTruthy()
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('ConfigProvider 的 permissions 对指令生效', async () => {
    setPermissions([])
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(EbConfigProvider, { permissions: ['sys:deliver'] }, {
            default: () => h('div', { id: 'host' }, [
              withDirectives(h('button', { id: 'ok' }, 'G'), [[permission, 'sys:deliver']]),
            ]),
          }),
      }),
      { attachTo: document.body }
    )
    await tick()
    const btn = document.querySelector('#ok')
    expect(btn).toBeTruthy()
    expect(btn.style.display).not.toBe('none')
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('动态权限码变化会重算（挂载后改 binding 值）', async () => {
    setPermissions(['a'])
    const App = defineComponent({
      setup() {
        const code = ref('a')
        return { code }
      },
      render() {
        return h('div', [withDirectives(h('button', { id: 'dyn' }, 'D'), [[permission, this.code]])])
      },
    })
    const wrapper = mount(App, { attachTo: document.body })
    await tick()
    expect(document.querySelector('#dyn').style.display).not.toBe('none')
    wrapper.vm.code = 'b'
    await tick()
    expect(document.querySelector('#dyn').style.display).toBe('none')
    wrapper.vm.code = 'a'
    await tick()
    expect(document.querySelector('#dyn').style.display).not.toBe('none')
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('授权回来后元素可恢复（隐藏模式相较移除的额外收益）', async () => {
    setPermissions([])
    const wrapper = mount(
      defineComponent({
        render: () =>
          h('div', [withDirectives(h(EbButton, { id: 'b' }, { default: () => '恢复我' }), [[permission, 'x:y']])]),
      }),
      { attachTo: document.body }
    )
    await tick()
    const btn = document.querySelector('.eb-button')
    expect(btn.style.display).toBe('none')
    setPermissions(['x:y'])
    await tick()
    expect(document.querySelector('.eb-button').style.display).not.toBe('none')
    wrapper.unmount()
    document.body.innerHTML = ''
  })
})

describe('dialog：三段式结构', () => {
  it('header / body / footer 同时存在，footer 在 body 之外', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(EbDialog, { modelValue: true, title: 'T' }, {
            default: () => Array.from({ length: 30 }, (_, i) => h('p', `row ${i}`)),
            footer: () => h('button', { id: 'ok' }, '确定'),
          }),
      }),
      { attachTo: document.body }
    )
    await tick(6)
    const dialog = document.querySelector('.eb-dialog')
    const body = dialog.querySelector('.eb-dialog__body')
    const footer = dialog.querySelector('.eb-dialog__footer')
    expect(body).toBeTruthy()
    expect(footer).toBeTruthy()
    expect(body.contains(document.querySelector('#ok'))).toBe(false)
    wrapper.unmount()
    document.body.innerHTML = ''
  })
})

describe('formatRelativeTime：方向与日历边界', () => {
  const now = new Date('2026-11-28T12:00:00')

  it('过去时间保持原文案', () => {
    expect(formatRelativeTime(new Date('2026-11-28T11:59:50'), now)).toBe('刚刚')
    expect(formatRelativeTime(new Date('2026-11-28T11:57:00'), now)).toBe('3 分钟前')
    expect(formatRelativeTime(new Date('2026-11-28T07:00:00'), now)).toBe('5 小时前')
  })

  it('将来时间用「后」', () => {
    expect(formatRelativeTime(new Date('2026-11-28T12:03:00'), now)).toBe('3 分钟后')
    expect(formatRelativeTime(new Date('2026-11-28T14:00:00'), now)).toBe('2 小时后')
    expect(formatRelativeTime(new Date('2026-11-28T12:00:05'), now)).toBe('刚刚')
  })

  it('跨天按日历日差，不用「不足 48 小时」', () => {
    // 24 小时内一律按小时（与过去侧对称）：明天 09:00 说的是 21 小时后
    expect(formatRelativeTime(new Date('2026-11-29T09:00:00'), now)).toBe('21 小时后')
    expect(formatRelativeTime(new Date('2026-11-29T13:00:00'), now)).toBe('明天 13:00')
    expect(formatRelativeTime(new Date('2026-11-27T08:30:00'), now)).toBe('昨天 08:30')
    // 47 小时前是前天，不能写昨天
    expect(formatRelativeTime(new Date('2026-11-26T13:00:00'), now)).toBe('11 月 26 日')
    expect(formatRelativeTime(new Date('2026-12-03T12:00:00'), now)).toBe('12 月 3 日')
    expect(formatRelativeTime(new Date('2027-01-05T12:00:00'), now)).toBe('2027-01-05')
  })
})

describe('select：单向绑定契约', () => {
  it('忽略 update:modelValue 时，触发器显示值不跟随点击', async () => {
    const App = defineComponent({
      setup() {
        const value = ref('a')
        return { value }
      },
      render() {
        return h(
          EbSelect,
          { modelValue: this.value, 'onUpdate:modelValue': () => {} },
          {
            default: () => [
              h(EbOption, { value: 'a', label: '甲' }),
              h(EbOption, { value: 'b', label: '乙' }),
            ],
          }
        )
      },
    })
    const wrapper = mount(App, { attachTo: document.body })
    await tick()
    expect(wrapper.find('.eb-select__selected-item-text').text()).toBe('甲')
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await tick(6)
    const items = [...document.querySelectorAll('.eb-select-dropdown__item')]
    items[1].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await tick(6)
    expect(wrapper.find('.eb-select__selected-item-text').text()).toBe('甲')
    expect(wrapper.findComponent(EbSelect).emitted('update:modelValue')[0]).toEqual(['b'])
    wrapper.unmount()
    document.body.innerHTML = ''
  })
})
