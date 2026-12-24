import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import EbForm from '../src/components/form/index.vue'
import EbFormItem from '../src/components/form/item.vue'
import EbInput from '../src/components/input/index.vue'
import EbInputNumber from '../src/components/input-number/index.vue'
import EbSelect from '../src/components/select/index.vue'
import EbOption from '../src/components/select/option.vue'
import { useFormField } from '../src/composables/useFormItem'
import { allowExpectedConsoleWarning } from '../../../test/console-warning-guard.js'

// 非法表单用例刻意触发校验失败；async-validator 会在 console.warn 打一行，属预期输出
allowExpectedConsoleWarning({ kind: 'warn', test: /^EbForm/, message: /^async-validator:/ })

/** 表单集成 Harness：model + rules + EbForm/EbFormItem/EbInput */
function createFormHarness(model, rules, props = {}) {
  return defineComponent({
    setup() {
      const data = ref(model)
      const formRef = ref(null)
      return () =>
        h(EbForm, { model: data.value, rules, ref: formRef, ...props }, () => [
          h(EbFormItem, { label: '名称', prop: 'name' }, () =>
            h(EbInput, {
              modelValue: data.value.name,
              'onUpdate:modelValue': (v) => (data.value.name = v),
            })
          ),
        ])
    },
  })
}

describe('EbForm/EbFormItem 渲染契约', () => {
  it('form label 位置修饰类', () => {
    const wrapper = mount(EbForm, { slots: { default: () => null } })
    expect(wrapper.classes()).toContain('eb-form')
    expect(wrapper.classes()).toContain('eb-form--label-right')
    expect(mount(EbForm, { props: { labelPosition: 'top' } }).classes()).toContain('eb-form--label-top')
  })

  it('item label/content 结构', () => {
    const wrapper = mount(EbFormItem, { props: { label: '名称', prop: 'name' } })
    expect(wrapper.classes()).toContain('eb-form-item')
    expect(wrapper.find('.eb-form-item__label').text()).toBe('名称')
    expect(wrapper.find('.eb-form-item__content').exists()).toBe(true)
  })

  it('required 规则渲染必填星号', () => {
    const wrapper = mount(createFormHarness({ name: '' }, { name: [{ required: true, message: '必填' }] }))
    expect(wrapper.findComponent(EbFormItem).classes()).toContain('is-required')
  })

  it('inline 布局类', () => {
    const wrapper = mount(EbForm, { props: { inline: true } })
    expect(wrapper.classes()).toContain('eb-form--inline')
  })

  it('嵌套字段 prop 不作为 label for；label for 与自动生成的控件 id 一致', () => {
    const wrapper = mount(EbFormItem, {
      props: { label: '邮箱', prop: 'user.email' },
      slots: { default: () => h(EbInput) },
    })
    const labelFor = wrapper.find('label').attributes('for')
    const inputId = wrapper.find('input').attributes('id')
    expect(labelFor).toBeTruthy()
    expect(labelFor).not.toBe('user.email')
    expect(inputId).toBe(labelFor)
  })

  it('inputId 显式指定关联 id；手动 error 清空后同步移除 aria-invalid', async () => {
    const wrapper = mount(EbFormItem, {
      props: { label: '姓名', prop: 'name', inputId: 'custom-name', error: '外部错误' },
      slots: { default: () => h(EbInput) },
    })
    const input = () => wrapper.find('input')
    expect(wrapper.find('label').attributes('for')).toBe('custom-name')
    expect(input().attributes('id')).toBe('custom-name')
    expect(input().attributes('aria-invalid')).toBe('true')
    expect(input().attributes('aria-describedby')).toBe('custom-name-error')

    await wrapper.setProps({ error: '' })
    expect(wrapper.classes()).not.toContain('is-error')
    expect(input().attributes('aria-invalid')).toBeUndefined()
    expect(input().attributes('aria-describedby')).toBeUndefined()
  })
})

describe('EbForm 无障碍字段协议（useFormField）', () => {
  it('校验失败后 input 关联 aria-invalid 与错误节点，clearValidate 后同步移除', async () => {
    const wrapper = mount(createFormHarness({ name: '' }, { name: [{ required: true, message: '名称必填' }] }), {
      attachTo: document.body,
    })
    await wrapper.findComponent(EbForm).vm.validate().catch(() => {})
    await new Promise((r) => setTimeout(r))

    const input = wrapper.find('input')
    const error = wrapper.find('.eb-form-item__error')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(error.attributes('id'))
    expect(error.attributes('aria-live')).toBe('polite')

    wrapper.findComponent(EbForm).vm.clearValidate()
    await new Promise((r) => setTimeout(r))
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('Input 本地 error / help 与 FormItem describedBy 合并，不丢失调用方 attrs', () => {
    const wrapper = mount(EbFormItem, {
      props: { label: '备注', prop: 'note', error: '字段错误' },
      slots: {
        default: () => h(EbInput, { help: '辅助说明', error: '控件错误', 'aria-describedby': 'external-id' }),
      },
      attachTo: document.body,
    })
    const ids = wrapper.find('input').attributes('aria-describedby').split(' ')
    expect(ids).toHaveLength(3)
    expect(ids).toContain('external-id')
    expect(document.getElementById(ids.find((id) => id.includes('hint'))).textContent).toContain('控件错误')
  })

  it('公开 useFormField 让自定义输入组件自动接入 label 关联与错误 ARIA', async () => {
    const CustomControl = defineComponent({
      setup() {
        const field = useFormField()
        return () => h('input', { class: 'custom-control', ...field.ariaAttrs.value })
      },
    })
    const wrapper = mount(EbFormItem, {
      props: { label: '自定义', prop: 'custom', error: '自定义错误' },
      slots: { default: () => h(CustomControl) },
    })
    const control = wrapper.find('.custom-control')
    expect(control.attributes('id')).toBe(wrapper.find('label').attributes('for'))
    expect(control.attributes('aria-invalid')).toBe('true')
    await wrapper.setProps({ error: '' })
    expect(control.attributes('aria-invalid')).toBeUndefined()
  })
})

describe('EbForm 校验（async-validator 集成）', () => {
  it('required 校验失败：item is-error + 错误消息 + validate reject', async () => {
    const wrapper = mount(
      createFormHarness({ name: '' }, { name: [{ required: true, message: '名称必填' }] })
    )
    const form = wrapper.findComponent(EbForm)
    await form.vm.validate().catch(() => {})
    await new Promise((r) => setTimeout(r))
    const item = wrapper.findComponent(EbFormItem)
    expect(item.classes()).toContain('is-error')
    expect(wrapper.find('.eb-form-item__error').text()).toBe('名称必填')
  })

  it('校验通过：validate resolve(true)，无错误提示', async () => {
    const wrapper = mount(
      createFormHarness({ name: 'ok' }, { name: [{ required: true, message: '名称必填' }] })
    )
    const form = wrapper.findComponent(EbForm)
    await expect(form.vm.validate()).resolves.toBe(true)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('trigger 语义：blur 触发 blur 规则，change 触发 change 规则', async () => {
    const wrapper = mount(
      createFormHarness(
        { name: 'abc' },
        { name: [{ min: 5, message: '至少5位', trigger: 'blur' }] }
      )
    )
    const input = wrapper.findComponent(EbInput)
    // change 触发不应校验（规则 trigger 为 blur）
    await input.find('input').setValue('abc')
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent(EbFormItem).classes()).not.toContain('is-error')
    // blur 触发校验失败
    await input.find('input').trigger('blur')
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent(EbFormItem).classes()).toContain('is-error')
  })

  it('输入组件 change 自动触发校验并清除错误', async () => {
    const wrapper = mount(
      createFormHarness({ name: '' }, { name: [{ required: true, message: '必填', trigger: 'change' }] })
    )
    const form = wrapper.findComponent(EbForm)
    await form.vm.validate().catch(() => {})
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent(EbFormItem).classes()).toContain('is-error')
    // 用户输入 → change 校验通过 → 错误清除
    const input = wrapper.find('input')
    await input.setValue('新值')
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent(EbFormItem).classes()).not.toContain('is-error')
  })

  it('resetFields 恢复初始值并清除校验', async () => {
    const wrapper = mount(
      createFormHarness({ name: '初始' }, { name: [{ required: true, message: '必填', trigger: 'change' }] })
    )
    await wrapper.find('input').setValue('')
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent(EbFormItem).classes()).toContain('is-error')
    await wrapper.findComponent(EbForm).vm.resetFields()
    await new Promise((r) => setTimeout(r))
    expect(wrapper.find('input').element.value).toBe('初始')
    expect(wrapper.findComponent(EbFormItem).classes()).not.toContain('is-error')
  })

  it('clearValidate 清除校验状态', async () => {
    const wrapper = mount(
      createFormHarness({ name: '' }, { name: [{ required: true, message: '必填' }] })
    )
    const form = wrapper.findComponent(EbForm)
    await form.vm.validate().catch(() => {})
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent(EbFormItem).classes()).toContain('is-error')
    form.vm.clearValidate()
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent(EbFormItem).classes()).not.toContain('is-error')
  })

  it('validateField 校验指定字段', async () => {
    const wrapper = mount(
      createFormHarness({ name: '' }, { name: [{ required: true, message: '必填' }] })
    )
    const form = wrapper.findComponent(EbForm)
    await expect(form.vm.validateField('name')).rejects.toEqual({ name: '必填' })
  })

  it('FormInstance 方法齐全（validate/validateField/resetFields/clearValidate/scrollToField）', () => {
    const wrapper = mount(createFormHarness({ name: '' }, {}))
    const vm = wrapper.findComponent(EbForm).vm
    expect(typeof vm.validate).toBe('function')
    expect(typeof vm.validateField).toBe('function')
    expect(typeof vm.resetFields).toBe('function')
    expect(typeof vm.clearValidate).toBe('function')
    expect(typeof vm.scrollToField).toBe('function')
  })

  it('pattern / validator 规则格式兼容', async () => {
    const wrapper = mount(
      createFormHarness(
        { name: 'abc' },
        {
          name: [
            { pattern: /^\d+$/, message: '仅数字', trigger: 'blur' },
          ],
        }
      )
    )
    await wrapper.find('input').trigger('blur')
    await new Promise((r) => setTimeout(r))
    expect(wrapper.find('.eb-form-item__error').text()).toBe('仅数字')
  })
})

describe('EbForm 提交事件闭环', () => {
  it('原生 submit：校验失败 emit finish-failed（values + errors），不真提交', async () => {
    const wrapper = mount(
      createFormHarness({ name: '' }, { name: [{ required: true, message: '名称必填' }] })
    )
    await wrapper.find('form').trigger('submit')
    await new Promise((r) => setTimeout(r))
    const form = wrapper.findComponent(EbForm)
    expect(form.emitted('finish')).toBeUndefined()
    const payload = form.emitted('finish-failed')[0][0]
    expect(payload.values).toEqual({ name: '' })
    expect(payload.errors).toEqual({ name: '名称必填' })
    // 失败后内联错误已渲染
    expect(wrapper.find('.eb-form-item__error').text()).toBe('名称必填')
  })

  it('原生 submit：校验通过 emit finish（model 副本）', async () => {
    const wrapper = mount(
      createFormHarness({ name: 'ok' }, { name: [{ required: true, message: '名称必填' }] })
    )
    await wrapper.find('form').trigger('submit')
    await new Promise((r) => setTimeout(r))
    const form = wrapper.findComponent(EbForm)
    expect(form.emitted('finish-failed')).toBeUndefined()
    expect(form.emitted('finish')[0][0]).toEqual({ name: 'ok' })
  })

  it('values-change：字段值变化上报最小 changedValues 与 allValues', async () => {
    const wrapper = mount(
      createFormHarness({ name: '' }, { name: [{ required: true, message: '必填', trigger: 'change' }] })
    )
    await wrapper.find('input').setValue('新值')
    await new Promise((r) => setTimeout(r))
    const events = wrapper.findComponent(EbForm).emitted('values-change')
    expect(events.length).toBeGreaterThan(0)
    const [changed, all] = events[0]
    expect(changed).toEqual({ name: '新值' })
    expect(all).toEqual({ name: '新值' })
  })
})

describe('EbForm scrollToError', () => {
  function withScrollIntoViewStub(run) {
    const original = HTMLElement.prototype.scrollIntoView
    const spy = vi.fn()
    HTMLElement.prototype.scrollIntoView = spy
    return run(spy).finally(() => {
      HTMLElement.prototype.scrollIntoView = original
    })
  }

  it('校验失败时第一个错误项滚入视野（nearest + smooth）', async () => {
    await withScrollIntoViewStub(async (spy) => {
      const wrapper = mount(
        createFormHarness({ name: '' }, { name: [{ required: true, message: '名称必填' }] }, { scrollToError: true })
      )
      await wrapper.findComponent(EbForm).vm.validate().catch(() => {})
      await new Promise((r) => setTimeout(r))
      expect(spy).toHaveBeenCalledTimes(1)
      expect(spy.mock.calls[0][0]).toEqual({ block: 'nearest', behavior: 'smooth' })
    })
  })

  it('scrollToError 关闭时不触发滚动', async () => {
    await withScrollIntoViewStub(async (spy) => {
      const wrapper = mount(
        createFormHarness({ name: '' }, { name: [{ required: true, message: '名称必填' }] })
      )
      await wrapper.findComponent(EbForm).vm.validate().catch(() => {})
      await new Promise((r) => setTimeout(r))
      expect(spy).not.toHaveBeenCalled()
    })
  })
})

describe('FormField ARIA 扩面：InputNumber 与 Select', () => {
  it('InputNumber 原生 input 获得 id 与错误描述，根容器不重复 id；自定义 id 唯一且清除错误同步恢复', async () => {
    const wrapper = mount(EbFormItem, {
      props: { label: '年龄', prop: 'age', inputId: 'custom-age', error: '不能超过 100' },
      slots: { default: () => h(EbInputNumber, { modelValue: 120, id: 'custom-age' }) },
      attachTo: document.body,
    })
    const root = wrapper.find('.eb-input-number')
    const input = wrapper.find('input')
    expect(root.attributes('id')).toBeUndefined()
    expect(input.attributes('id')).toBe('custom-age')
    expect(wrapper.find('label').attributes('for')).toBe('custom-age')
    expect(document.querySelectorAll('#custom-age')).toHaveLength(1)
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(wrapper.find('.eb-form-item__error').attributes('id'))

    await wrapper.setProps({ error: '' })
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('Select combobox 触发器承接 label for 与错误 ARIA，根容器不占用 id', async () => {
    const wrapper = mount(EbFormItem, {
      props: { label: '城市', prop: 'city', inputId: 'custom-city', error: '请选择城市' },
      slots: {
        default: () => h(EbSelect, { modelValue: '', id: 'custom-city' }, () => [
          h(EbOption, { label: '杭州', value: 'hz' }),
        ]),
      },
      attachTo: document.body,
    })
    expect(wrapper.find('.eb-select').attributes('id')).toBeUndefined()
    const combo = wrapper.find('.eb-select__wrapper')
    expect(combo.attributes('role')).toBe('combobox')
    expect(combo.attributes('id')).toBe('custom-city')
    expect(wrapper.find('label').attributes('for')).toBe('custom-city')
    expect(combo.attributes('aria-invalid')).toBe('true')
    expect(combo.attributes('aria-describedby')).toBe(wrapper.find('.eb-form-item__error').attributes('id'))

    await wrapper.setProps({ error: '' })
    expect(combo.attributes('aria-invalid')).toBeUndefined()
    expect(combo.attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })
})
