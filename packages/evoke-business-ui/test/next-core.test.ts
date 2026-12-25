import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import {
  EbButton,
  EbCompositionBar,
  EbConfigProvider,
  EbGateAction,
  EbProvenance,
  enUS,
  mergeMessages,
  useConfig,
} from '../src'

describe('locale 键级继承', () => {
  it('mergeMessages 局部覆盖保留外层未传键', () => {
    const parent = { common: { close: 'Close', cancel: 'Cancel' }, tag: { ok: 'OK' } }
    const merged = mergeMessages(parent, { common: { close: 'Schließen' } })
    expect(merged).toEqual({
      common: { close: 'Schließen', cancel: 'Cancel' },
      tag: { ok: 'OK' },
    })
  })

  it('嵌套 ConfigProvider 局部 messages 合并外层语言包而非回退中文', () => {
    const Probe = defineComponent({
      setup() {
        const { t } = useConfig()
        return () => h('div', { class: 'probe' }, [t('common.close'), t('common.cancel'), t('common.confirm')].join('|'))
      },
    })
    const wrapper = mount(EbConfigProvider, {
      props: { messages: enUS },
      slots: {
        default: () => h(EbConfigProvider, { messages: { common: { close: 'Schließen' } } }, { default: () => h(Probe) }),
      },
    })
    expect(wrapper.find('.probe').text()).toBe('Schließen|Cancel|Confirm')
  })
})

describe('EbButton', () => {
  it('默认 type=button，避免表单内误提交', () => {
    const wrapper = mount(EbButton, { slots: { default: '保存' } })
    expect(wrapper.find('button').attributes('type')).toBe('button')
  })

  it('单根 button 渲染，as-child 属性直接落在原生 button 上', () => {
    const wrapper = mount(EbButton, {
      attrs: { 'aria-haspopup': 'dialog', id: 'trigger-1' },
      slots: { default: '触发器' },
    })
    expect(wrapper.findAll('button').length).toBe(1)
    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.attributes('id')).toBe('trigger-1')
  })

  it('loading 时设置 aria-busy 并禁用点击', () => {
    const wrapper = mount(EbButton, { props: { loading: true }, slots: { default: '提交中' } })
    const btn = wrapper.find('button')
    expect(btn.attributes('aria-busy')).toBe('true')
    expect(btn.attributes('disabled')).toBeDefined()
  })
})

describe('EbProvenance（口径与可信下界）', () => {
  it('同屏渲染数值、分母、更新时间与风险 caveat', () => {
    const wrapper = mount(EbProvenance, {
      props: {
        label: 'Confirmed coverage',
        value: '68%',
        denominator: '412 of 606 rotation-weeks',
        delta: '↓ 2 pts since last week',
        deltaTone: 'down',
        asOf: '08:40 AM',
        caveat: 'ADN 8 Block 2 尚未导入，真实覆盖率可能更低',
      },
    })
    expect(wrapper.text()).toContain('68%')
    expect(wrapper.text()).toContain('412 of 606 rotation-weeks')
    expect(wrapper.text()).toContain('08:40 AM')
    expect(wrapper.find('.eb-provenance__caveat').attributes('role')).toBe('note')
  })

  it('反向指标在缺口下降时显示正向色调', () => {
    const wrapper = mount(EbProvenance, {
      props: { value: 12, delta: '-3', deltaTone: 'down', invertDelta: true },
    })
    expect(wrapper.find('.eb-provenance__delta').attributes('data-tone')).toBe('good')
  })

  it('暂估值展示 provisional 标记', () => {
    const wrapper = mount(EbProvenance, { props: { value: '68%', provisional: true } })
    expect(wrapper.attributes('data-provisional')).toBe('true')
    expect(wrapper.text()).toContain('暂估值')
  })
})

describe('EbCompositionBar（未知独立成态 + 无 CSS 渐变斜纹）', () => {
  it('分段比例、图例与 SVG pattern 斜纹渲染正确', () => {
    const wrapper = mount(EbCompositionBar, {
      props: {
        segments: [
          { key: 'covered', label: 'Covered', value: 412, tone: 'positive' },
          { key: 'short', label: 'Short', value: 134, tone: 'warning' },
          { key: 'unknown', label: 'Unknown', value: 60, tone: 'unknown' },
        ],
      },
    })
    expect(wrapper.find('.eb-composition__track').attributes('role')).toBe('img')
    const unknown = wrapper.find('[data-segment-tone="unknown"]')
    expect(unknown.exists()).toBe(true)
    expect(unknown.find('svg rect').attributes('fill')).toContain('url(#eb-hatch-')
    expect(wrapper.findAll('.eb-composition__legend-item').length).toBe(3)
    expect(wrapper.text()).toContain('Unknown')
    expect(wrapper.text()).toContain('10%')
  })
})

describe('EbGateAction（行动门控组件）', () => {
  it('禁用时给出可见解锁条件并通过 aria-describedby 关联，解锁后隐藏原因', async () => {
    const wrapper = mount(EbGateAction, {
      props: { disabled: true, disabledReason: '收款后才能转为订单' },
      slots: { default: '转为订单' },
    })
    const btn = wrapper.find('button')
    expect(btn.attributes('disabled')).toBeDefined()
    const reasonId = btn.attributes('aria-describedby')
    expect(reasonId).toBeTruthy()
    const reason = wrapper.find(`#${reasonId}`)
    expect(reason.exists()).toBe(true)
    expect(reason.text()).toContain('收款后才能转为订单')
    expect(reason.attributes('role')).toBe('note')
    expect(wrapper.attributes('data-disabled-reason')).toBe('收款后才能转为订单')

    await wrapper.setProps({ disabled: false })
    expect(wrapper.find('.eb-gate-action__reason').exists()).toBe(false)
    expect(wrapper.find('button').attributes('aria-describedby')).toBeUndefined()
  })
})
