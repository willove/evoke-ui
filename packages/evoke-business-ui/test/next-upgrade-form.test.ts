import { describe, expect, it, vi, afterEach } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive, ref, watch } from 'vue'
import EbForm from '../src/components/form/index.vue'
import EbFormItem from '../src/components/form/item.vue'
import EbInput from '../src/components/input/index.vue'
import EbTextarea from '../src/components/textarea/index.vue'
import EbInputNumber from '../src/components/input-number/index.vue'
import EbOtpInput from '../src/components/otp-input/index.vue'
import EbCheckbox from '../src/components/checkbox/index.vue'
import EbCheckboxGroup from '../src/components/checkbox/group.vue'
import EbCheckboxButton from '../src/components/checkbox/button.vue'
import EbRadio from '../src/components/radio/index.vue'
import EbRadioGroup from '../src/components/radio/group.vue'
import EbRadioButton from '../src/components/radio/button.vue'
import EbSwitch from '../src/components/switch-comp/index.vue'
import EbSlider from '../src/components/slider/index.vue'
import EbRate from '../src/components/rate/index.vue'
import {
  formContextKey,
  formItemContextKey,
  triggerFormValidate,
  useFormField,
  useFormItem,
  type FormItemContext,
} from '../src/composables/useFormItem'

let wrappers: VueWrapper[] = []
function track<T extends VueWrapper>(w: T): T {
  wrappers.push(w)
  return w
}

afterEach(async () => {
  for (const w of wrappers) {
    if (w.exists()) w.unmount()
  }
  wrappers = []
  document.body.replaceChildren()
  await nextTick()
})

async function flush(ms = 0) {
  await nextTick()
  await new Promise((r) => setTimeout(r, ms))
  await nextTick()
}

describe('D5 Form 非受控兜底、name/prop 双兼容与无障碍关联', () => {
  it('非受控 EbInput + name + required：label/description 关联、提交报错聚焦、输入后清除', async () => {
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem, EbInput },
          template: `
            <EbForm>
              <EbFormItem name="projectName" label="项目名称" description="将展示给团队成员" required>
                <EbInput />
              </EbFormItem>
              <button type="submit">创建</button>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await nextTick()

    const label = wrapper.find('label')
    const input = wrapper.find('input')
    expect(label.attributes('for')).toBeTruthy()
    expect(label.attributes('for')).toBe(input.attributes('id'))
    const desc = wrapper.find('.eb-form-item__description')
    expect(desc.exists()).toBe(true)
    expect(desc.text()).toBe('将展示给团队成员')
    const descId = desc.attributes('id')!
    expect(input.attributes('aria-describedby')).toContain(descId)

    await wrapper.find('form').trigger('submit')
    await flush(30)

    expect(wrapper.find('.eb-form-item__error').exists()).toBe(true)
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toContain(descId)
    expect(document.activeElement).toBe(input.element)

    ;(input.element as HTMLInputElement).value = 'Atlas 平台'
    input.element.dispatchEvent(new Event('input', { bubbles: true }))
    await flush(20)

    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('aria-describedby')).toContain(descId)
  })

  it('prop 与 rules 优先于 name 别名；form-item/index.vue 兼容重导出同一实现', async () => {
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem, EbInput },
          template: `
            <EbForm :model="{ user: { name: '' } }" :rules="{ 'user.name': [{ required: true, message: '不能为空' }] }">
              <EbFormItem name="ignored" prop="user.name" label="姓名">
                <EbInput />
              </EbFormItem>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await wrapper.find('form').trigger('submit')
    await flush(10)
    expect(wrapper.find('.eb-form-item__error').text()).toBe('不能为空')
  })

  it('原生 submit 成功 emit submit / finish / formSubmit，失败 emit finish-failed 且不 emit formSubmit', async () => {
    const model = reactive({ name: '' })
    const wrapper = track(
      mount(EbForm, {
        props: {
          model,
          rules: { name: [{ required: true, message: '请输入名称' }] },
        },
        slots: {
          default: () => [
            h(EbFormItem, { prop: 'name', label: '名称' }, {
              default: () => h(EbInput, {
                modelValue: model.name,
                'onUpdate:modelValue': (v: string | number) => {
                  model.name = String(v)
                },
              }),
            }),
            h('button', { type: 'submit' }, '提交'),
          ],
        },
        attachTo: document.body,
      }),
    )

    await wrapper.find('form').trigger('submit')
    await flush(20)
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('finish')).toBeUndefined()
    expect(wrapper.emitted('formSubmit')).toBeUndefined()
    expect(wrapper.emitted('finish-failed')).toHaveLength(1)

    model.name = 'Nova'
    await flush(20)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)

    await wrapper.find('form').trigger('submit')
    await flush(20)
    expect(wrapper.emitted('finish')).toHaveLength(1)
    expect(wrapper.emitted('formSubmit')).toHaveLength(1)
    const formSubmitArgs = wrapper.emitted('formSubmit')![0]
    expect(formSubmitArgs[0]).toBe(model)
    expect(formSubmitArgs[1]).toBeInstanceOf(Event)
  })
})

describe('服务端 errors 与 D5 校验模式', () => {
  it('服务端 errors 按 name 展示字符串，编辑后自动清除；prop 匹配与数组 join、watch 更新生效', async () => {
    const serverErrors = ref<Record<string, string | string[]>>({ email: '该邮箱已被注册' })
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem, EbInput },
          setup() {
            return { serverErrors }
          },
          template: `
            <EbForm :errors="serverErrors">
              <EbFormItem name="email" label="邮箱">
                <EbInput />
              </EbFormItem>
              <EbFormItem prop="code" label="验证码">
                <EbInput />
              </EbFormItem>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await nextTick()
    expect(wrapper.find('.eb-form-item__error').text()).toBe('该邮箱已被注册')

    const emailInput = wrapper.findAll('input')[0].element as HTMLInputElement
    emailInput.value = 'new@example.com'
    emailInput.dispatchEvent(new Event('input', { bubbles: true }))
    await flush(20)
    expect(wrapper.text()).not.toContain('该邮箱已被注册')

    serverErrors.value = { code: ['验证码错误', '请重新输入'] }
    await flush(10)
    const errors = wrapper.findAll('.eb-form-item__error')
    expect(errors).toHaveLength(1)
    expect(errors[0].text()).toContain('验证码错误')
    expect(errors[0].text()).toContain('请重新输入')

    const codeInput = wrapper.findAll('input')[1].element as HTMLInputElement
    codeInput.value = '123456'
    codeInput.dispatchEvent(new Event('input', { bubbles: true }))
    await flush(20)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)

    serverErrors.value = {}
    serverErrors.value = { email: '新服务端错误' }
    await flush(10)
    expect(wrapper.find('.eb-form-item__error').text()).toBe('新服务端错误')
  })

  it('内联 errors 字面量配合 v-model 输入：清除后不会因父组件重渲染而复现', async () => {
    const text = ref('')
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem, EbInput },
          setup() {
            return { text }
          },
          template: `
            <EbForm :errors="{ title: '服务端标题错误' }">
              <EbFormItem name="title" label="标题">
                <EbInput v-model="text" />
              </EbFormItem>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await nextTick()
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(true)

    await wrapper.find('input').setValue('新标题')
    await flush(20)
    expect(text.value).toBe('新标题')
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('model + rules + prop：validate() resolve/reject 与 callback、validateField、resetFields、clearValidate', async () => {
    const model = ref({ name: '', age: 20 })
    const rules = {
      name: [{ required: true, message: '姓名必填', trigger: ['blur', 'change'] }],
      age: [{ type: 'number', min: 18, message: '需满 18 岁' }],
    }
    interface FormApi {
      validate: (cb?: (ok: boolean, errs?: Record<string, unknown>) => void) => Promise<unknown>
      validateField: (p: string | string[], cb?: (ok: boolean, errs?: Record<string, unknown>) => void) => Promise<unknown>
      resetFields: () => void
      clearValidate: (p?: string | string[]) => void
    }
    let formApi: FormApi | null = null
    const wrapper = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbInput, EbInputNumber },
          setup() {
            const formRef = ref<unknown>(null)
            watch(formRef, (v) => {
              if (v) formApi = v as unknown as FormApi
            }, { immediate: true })
            return { model, rules, formRef }
          },
          template: `
            <EbForm ref="formRef" :model="model" :rules="rules">
              <EbFormItem prop="name" label="姓名">
                <EbInput v-model="model.name" />
              </EbFormItem>
              <EbFormItem prop="age" label="年龄">
                <EbInputNumber v-model="model.age" />
              </EbFormItem>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    await nextTick()

    await expect(formApi!.validate()).rejects.toMatchObject({ name: '姓名必填' })
    await nextTick()
    expect(wrapper.text()).toContain('姓名必填')

    const cbSpy = vi.fn()
    await formApi!.validateField('name', cbSpy).catch(() => {})
    expect(cbSpy).toHaveBeenCalledWith(false, expect.objectContaining({ name: '姓名必填' }))

    model.value.name = '小林'
    await expect(formApi!.validate()).resolves.toBe(true)
    await nextTick()
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)

    model.value.age = 10
    await formApi!.validate().catch(() => {})
    await nextTick()
    expect(wrapper.text()).toContain('需满 18 岁')
    formApi!.resetFields()
    await flush(20)
    expect(model.value.age).toBe(20)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)

    model.value.name = ''
    await formApi!.validate().catch(() => {})
    await nextTick()
    formApi!.clearValidate()
    await nextTick()
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('validationMode 默认 onBlur（提交失败后变更复验）与 onChange（输入即校验）', async () => {
    const rules = { code: [{ required: true, message: '代码必填', trigger: 'blur' }] }

    const wrapper1 = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbInput },
          setup() {
            const m = ref({ code: '' })
            return { m, rules }
          },
          template: `
            <EbForm :model="m" :rules="rules">
              <EbFormItem prop="code" label="代码"><EbInput v-model="m.code" /></EbFormItem>
              <button type="submit">提交</button>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    await wrapper1.find('input').trigger('input')
    await flush(10)
    expect(wrapper1.find('.eb-form-item__error').exists()).toBe(false)
    await wrapper1.find('input').trigger('blur')
    await flush(10)
    expect(wrapper1.find('.eb-form-item__error').exists()).toBe(true)

    await wrapper1.find('form').trigger('submit')
    await flush(10)
    await wrapper1.find('input').setValue('OK-1')
    await flush(20)
    expect(wrapper1.find('.eb-form-item__error').exists()).toBe(false)

    const wrapper2 = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbInput },
          setup() {
            const m = ref({ code: 'x' })
            return { m }
          },
          template: `
            <EbForm :model="m" validation-mode="onChange" :rules="{ code: [{ min: 3, message: '至少 3 个字符' }] }">
              <EbFormItem prop="code" label="代码"><EbInput v-model="m.code" /></EbFormItem>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    await wrapper2.find('input').setValue('ab')
    await flush(20)
    expect(wrapper2.find('.eb-form-item__error').text()).toBe('至少 3 个字符')
    await wrapper2.find('input').setValue('abcd')
    await flush(20)
    expect(wrapper2.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('validationMode onSubmit：提交前 blur/change 不校验，提交失败后变更复验', async () => {
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem, EbInput },
          template: `
            <EbForm validation-mode="onSubmit" :rules="{ v: [{ required: true, message: '请填写' }] }">
              <EbFormItem prop="v" label="值"><EbInput /></EbFormItem>
              <button type="submit">提交</button>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await wrapper.find('input').trigger('blur')
    await flush(20)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
    await wrapper.find('form').trigger('submit')
    await flush(20)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(true)
    await wrapper.find('input').setValue('filled')
    await flush(20)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('focusFirstError=false 关闭自动聚焦；scrollToError 安全滚动', async () => {
    const model = { a: '' }
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView')
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem, EbInput },
          setup() {
            return { model }
          },
          template: `
            <EbForm :model="model" :rules="{ a: [{ required: true, message: '必填' }] }" :focus-first-error="false" scroll-to-error>
              <EbFormItem prop="a" label="A"><EbInput /></EbFormItem>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await nextTick()
    await wrapper.find('form').trigger('submit')
    await flush(30)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(true)
    expect(document.activeElement).not.toBe(wrapper.find('input').element)
    expect(scrollSpy).toHaveBeenCalled()
    scrollSpy.mockRestore()
  })
})

describe('useFormItem 契约向后兼容', () => {
  it('保留 provide 字段与 useFormItem/useFormField/triggerFormValidate 签名', async () => {
    const seen: Record<string, unknown> = {}
    const Probe = defineComponent({
      setup() {
        const { form, formItem, size, disabled } = useFormItem()
        seen.hasModel = !!form?.model
        seen.hasRules = !!form?.rules
        seen.hasAddField = typeof form?.addField === 'function'
        seen.hasRemoveField = typeof form?.removeField === 'function'
        seen.labelPosition = form?.labelPosition?.value
        seen.inline = form?.inline?.value
        seen.formItemSize = formItem?.size?.value
        seen.size = size.value
        seen.disabled = disabled.value
        const field = useFormField()
        seen.fieldId = field.id.value
        return () => h('input', { class: 'probe-input' })
      },
    })
    track(
      mount(
        {
          components: { EbForm, EbFormItem, Probe },
          template: `
            <EbForm :model="{ f: '1' }" size="large" label-position="top">
              <EbFormItem prop="f"><Probe /></EbFormItem>
            </EbForm>
          `,
        },
      ),
    )
    await nextTick()
    expect(seen).toMatchObject({
      hasModel: true,
      hasRules: true,
      hasAddField: true,
      hasRemoveField: true,
      labelPosition: 'top',
      formItemSize: 'large',
      size: 'large',
      disabled: false,
    })
    expect(seen.fieldId).toBeTruthy()
    expect(typeof triggerFormValidate).toBe('function')
    expect(typeof formContextKey).toBe('symbol')
    expect(typeof formItemContextKey).toBe('symbol')
  })
})

describe('基于 Reka 的基础表单控件与 Form 集成', () => {
  it('Checkbox：独立 v-model/change 单次触发、trueValue/falseValue、group 数组与按钮变体', async () => {
    const single = ref(false)
    const wrapper = track(
      mount(
        {
          components: { EbCheckbox },
          setup() {
            return { single }
          },
          template: `<EbCheckbox v-model="single" label="订阅" />`,
        },
        { attachTo: document.body },
      ),
    )
    await wrapper.find('.eb-checkbox').trigger('click')
    await nextTick()
    expect(single.value).toBe(true)
    expect(wrapper.findComponent(EbCheckbox).emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.findComponent(EbCheckbox).emitted('change')).toHaveLength(1)
    expect(wrapper.find('.eb-checkbox').classes()).toContain('is-checked')

    await wrapper.find('input[type="checkbox"]').setValue(false)
    await nextTick()
    expect(single.value).toBe(false)

    const tv = ref('no')
    const w2 = track(
      mount(EbCheckbox, {
        props: {
          modelValue: tv.value,
          trueValue: 'yes',
          falseValue: 'no',
          label: '开关',
          'onUpdate:modelValue': (v: unknown) => {
            tv.value = String(v)
            w2.setProps({ modelValue: v as string })
          },
        },
        attachTo: document.body,
      }),
    )
    await w2.find('.eb-checkbox').trigger('click')
    expect(tv.value).toBe('yes')

    const list = ref<string[]>(['a'])
    const group = track(
      mount(
        {
          components: { EbCheckboxGroup, EbCheckbox, EbCheckboxButton },
          setup() {
            return { list }
          },
          template: `
            <EbCheckboxGroup v-model="list">
              <EbCheckbox label="a" />
              <EbCheckbox label="b" />
              <EbCheckboxButton label="c" />
            </EbCheckboxGroup>
          `,
        },
        { attachTo: document.body },
      ),
    )
    expect(group.find('.eb-checkbox-group').exists()).toBe(true)
    await group.findAll('.eb-checkbox')[1].trigger('click')
    await nextTick()
    expect(list.value).toEqual(['a', 'b'])
    expect(group.findComponent(EbCheckboxGroup).emitted('change')).toBeTruthy()

    await group.find('.eb-checkbox-button').trigger('click')
    await nextTick()
    expect(list.value).toEqual(['a', 'b', 'c'])
    expect(group.find('.eb-checkbox-button').classes()).toContain('is-checked')
  })

  it('Checkbox 在 Form 下触发 change 与 blur 校验并清除服务端错误', async () => {
    const model = ref({ agree: false })
    const wrapper = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbCheckbox },
          setup() {
            return { model }
          },
          template: `
            <EbForm :model="model" :rules="{ agree: [{ validator: (r, v, cb) => cb(v ? undefined : new Error('请同意协议')), trigger: 'change' }] }">
              <EbFormItem prop="agree" label="协议">
                <EbCheckbox v-model="model.agree" label="同意" />
              </EbFormItem>
              <button type="submit">提交</button>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    await wrapper.find('form').trigger('submit')
    await flush(20)
    expect(wrapper.text()).toContain('请同意协议')

    await wrapper.find('.eb-checkbox').trigger('click')
    await flush(20)
    expect(model.value.agree).toBe(true)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('RadioGroup / Radio / RadioButton：v-model 与 change 触发校验', async () => {
    const val = ref('a')
    const wrapper = track(
      mount(
        {
          components: { EbRadioGroup, EbRadio, EbRadioButton },
          setup() {
            return { val }
          },
          template: `
            <EbRadioGroup v-model="val">
              <EbRadio label="a">选项A</EbRadio>
              <EbRadio label="b">选项B</EbRadio>
              <EbRadioButton label="c">选项C</EbRadioButton>
            </EbRadioGroup>
          `,
        },
        { attachTo: document.body },
      ),
    )
    expect(wrapper.find('.eb-radio-group').attributes('role')).toBe('radiogroup')

    await wrapper.findAll('.eb-radio')[1].trigger('click')
    await nextTick()
    expect(val.value).toBe('b')
    expect(wrapper.findComponent(EbRadioGroup).emitted('change')).toHaveLength(1)
    expect(wrapper.findAll('.eb-radio')[1].classes()).toContain('is-checked')

    await wrapper.findAll('input[type="radio"]')[0].setValue(true)
    await nextTick()
    expect(val.value).toBe('a')

    await wrapper.find('.eb-radio-button').trigger('click')
    await nextTick()
    expect(val.value).toBe('c')
    expect(wrapper.find('.eb-radio-button').classes()).toContain('is-active')

    const model = ref({ choice: '' })
    const formW = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbRadioGroup, EbRadio },
          setup() {
            return { model }
          },
          template: `
            <EbForm :model="model" :rules="{ choice: [{ required: true, message: '请选择', trigger: 'change' }] }">
              <EbFormItem prop="choice" label="选择">
                <EbRadioGroup v-model="model.choice">
                  <EbRadio label="x">X</EbRadio>
                  <EbRadio label="y">Y</EbRadio>
                </EbRadioGroup>
              </EbFormItem>
              <button type="submit">提交</button>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    await formW.find('form').trigger('submit')
    await flush(20)
    expect(formW.text()).toContain('请选择')
    await formW.findAll('.eb-radio')[1].trigger('click')
    await flush(20)
    expect(model.value.choice).toBe('y')
    expect(formW.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('Switch：role=switch、v-model/change 单次触发、自定义 active/inactive 值与 Form 校验', async () => {
    const model = ref({ enabled: false })
    const wrapper = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbSwitch },
          setup() {
            return { model }
          },
          template: `
            <EbForm :model="model">
              <EbFormItem prop="enabled" label="启用">
                <EbSwitch v-model="model.enabled" active-text="开" inactive-text="关" />
              </EbFormItem>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    const root = wrapper.find('.eb-switch')
    expect(root.attributes('role')).toBe('switch')
    expect(root.classes()).not.toContain('is-checked')

    await root.trigger('click')
    await nextTick()
    expect(model.value.enabled).toBe(true)
    expect(root.classes()).toContain('is-checked')
    expect(root.attributes('aria-checked')).toBe('true')
    expect(wrapper.findComponent(EbSwitch).emitted('change')).toHaveLength(1)

    await wrapper.find('input.eb-switch__input').setValue(false)
    await nextTick()
    expect(model.value.enabled).toBe(false)
    expect(wrapper.findComponent(EbSwitch).emitted('change')).toHaveLength(2)

    const custom = ref('off')
    const w2 = track(
      mount(EbSwitch, {
        props: {
          modelValue: 'off',
          activeValue: 'on',
          inactiveValue: 'off',
          'onUpdate:modelValue': (v: unknown) => {
            custom.value = String(v)
            w2.setProps({ modelValue: String(v) })
          },
        },
      }),
    )
    expect(w2.classes()).toContain('eb-switch')
    await w2.trigger('click')
    expect(custom.value).toBe('on')
  })

  it('Slider：Reka 结构类名保留、键盘与 change 事件、Form change 校验', async () => {
    const model = ref({ score: 0 })
    const wrapper = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbSlider },
          setup() {
            return { model }
          },
          template: `
            <EbForm :model="model" :rules="{ score: [{ validator: (r, v, cb) => cb(v >= 10 ? undefined : new Error('至少 10 分')), trigger: 'change' }] }">
              <EbFormItem prop="score" label="评分">
                <EbSlider v-model="model.score" :min="0" :max="100" :step="10" />
              </EbFormItem>
              <button type="submit">提交</button>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    expect(wrapper.find('.eb-slider').exists()).toBe(true)
    expect(wrapper.find('.eb-slider__runway').exists()).toBe(true)
    expect(wrapper.find('.eb-slider__bar').exists()).toBe(true)
    await nextTick()
    const thumb = wrapper.find('.eb-slider__button-wrapper')
    expect(thumb.attributes('role')).toBe('slider')
    expect(thumb.attributes('aria-valuenow')).toBe('0')

    await wrapper.find('form').trigger('submit')
    await flush(20)
    expect(wrapper.text()).toContain('至少 10 分')

    await thumb.trigger('keydown', { key: 'ArrowRight' })
    await flush(20)
    expect(model.value.score).toBe(10)
    expect(wrapper.findComponent(EbSlider).emitted('change')).toBeTruthy()
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
    await nextTick()
    expect(thumb.attributes('aria-valuenow')).toBe('10')

    const rangeVal = ref<number[]>([20, 60])
    const rw = track(
      mount(EbSlider, {
        props: {
          modelValue: rangeVal.value,
          range: true,
          'onUpdate:modelValue': (v: number | number[]) => {
            rangeVal.value = v as number[]
            rw.setProps({ modelValue: v })
          },
        },
        attachTo: document.body,
      }),
    )
    await nextTick()
    expect(rw.findAll('.eb-slider__button-wrapper')).toHaveLength(2)
    await rw.findAll('.eb-slider__button-wrapper')[0].trigger('keydown', { key: 'ArrowRight' })
    expect(rangeVal.value[0]).toBe(21)
  })

  it('Textarea / InputNumber / OtpInput / Rate 保持上游 API 并接入 Form change 校验', async () => {
    const model = ref({ bio: '', count: 1, otp: '', score: 0 })
    const wrapper = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, EbTextarea, EbInputNumber, EbOtpInput, EbRate },
          setup() {
            return { model }
          },
          template: `
            <EbForm :model="model">
              <EbFormItem prop="bio" label="简介" description="多行说明">
                <EbTextarea v-model="model.bio" />
              </EbFormItem>
              <EbFormItem prop="count" label="数量"><EbInputNumber v-model="model.count" /></EbFormItem>
              <EbFormItem prop="otp" label="验证码"><EbOtpInput v-model="model.otp" :length="4" type="number" /></EbFormItem>
              <EbFormItem prop="score" label="评分"><EbRate v-model="model.score" /></EbFormItem>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    await wrapper.find('textarea').setValue('hello')
    expect(model.value.bio).toBe('hello')

    const items = wrapper.findAll('.eb-rate__item')
    expect(items).toHaveLength(5)
    await items[2].trigger('mousemove')
    await items[2].trigger('click')
    expect(model.value.score).toBe(3)
    expect(wrapper.findComponent(EbRate).emitted('change')).toBeTruthy()

    await wrapper.find('.eb-input-number__increase').trigger('click')
    expect(model.value.count).toBe(2)
  })
})

describe('单根 DOM 契约与补充边界场景', () => {
  it('各选择类控件直接 mount 时根元素即为自身组件元素（非外层容器 div）', () => {
    const checks: Array<[Parameters<typeof mount>[0], string]> = [
      [EbCheckbox, 'label.eb-checkbox'],
      [EbCheckboxGroup, '.eb-checkbox-group'],
      [EbCheckboxButton, 'label.eb-checkbox-button'],
      [EbRadio, 'label.eb-radio'],
      [EbRadioGroup, '.eb-radio-group'],
      [EbRadioButton, 'label.eb-radio-button'],
      [EbSwitch, 'div.eb-switch'],
      [EbSlider, '.eb-slider'],
      [EbRate, '.eb-rate'],
    ]
    for (const [comp, selector] of checks) {
      const w = track(mount(comp))
      expect(w.element.matches(selector), selector).toBe(true)
    }
  })

  it('原生 input 直接放入 FormItem 的非受控兜底：提交报错、聚焦、输入清除', async () => {
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem },
          template: `
            <EbForm>
              <EbFormItem name="rawField" label="原生字段" required>
                <input type="text" class="native-raw" />
              </EbFormItem>
              <button type="submit">提交</button>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await wrapper.find('form').trigger('submit')
    await flush(20)
    const raw = wrapper.find('.native-raw')
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(true)
    expect(document.activeElement).toBe(raw.element)

    ;(raw.element as HTMLInputElement).value = 'hello raw'
    raw.element.dispatchEvent(new Event('input', { bubbles: true }))
    await flush(20)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)
  })

  it('多个无效 FormItem 按 DOM 顺序聚焦第一个（即使 rules key 顺序相反）', async () => {
    const model = { first: '', second: '' }
    const wrapper = track(
      mount(
        {
          components: { EbForm, EbFormItem, EbInput },
          setup() {
            return {
              model,
              rules: {
                second: [{ required: true, message: '第二必填' }],
                first: [{ required: true, message: '第一必填' }],
              },
            }
          },
          template: `
            <EbForm :model="model" :rules="rules">
              <EbFormItem prop="first" label="第一"><EbInput /></EbFormItem>
              <EbFormItem prop="second" label="第二"><EbInput /></EbFormItem>
            </EbForm>
          `,
        },
        { attachTo: document.body },
      ),
    )
    await wrapper.find('form').trigger('submit')
    await flush(20)
    expect(wrapper.findAll('input')[0].element).toBe(document.activeElement)
    expect(wrapper.findAll('.eb-form-item__error')).toHaveLength(2)
  })

  it('triggerFormValidate change 回调清除服务端错误；validate(callback) 双支持', async () => {
    const model = { nick: '' }
    let customFormItem: FormItemContext | null = null
    const CustomInput = defineComponent({
      setup() {
        const { formItem } = useFormItem()
        customFormItem = formItem
        return () => h('button', { type: 'button', class: 'trigger-btn' }, '改')
      },
    })
    interface FormApi {
      validate: (cb?: (ok: boolean, errs?: Record<string, unknown>) => void) => Promise<unknown>
    }
    let formVm: FormApi | null = null
    const wrapper = track(
      mount(
        defineComponent({
          components: { EbForm, EbFormItem, CustomInput },
          setup() {
            const formRef = ref<unknown>(null)
            watch(formRef, (v) => {
              if (v) formVm = v as unknown as FormApi
            }, { immediate: true })
            return { model, formRef }
          },
          template: `
            <EbForm ref="formRef" :model="model" :errors="{ nick: '昵称被占用' }">
              <EbFormItem name="nick" label="昵称"><CustomInput /></EbFormItem>
            </EbForm>
          `,
        }),
        { attachTo: document.body },
      ),
    )
    await nextTick()
    expect(wrapper.find('.eb-form-item__error').text()).toBe('昵称被占用')

    triggerFormValidate(customFormItem, 'change')
    await flush(10)
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(false)

    const cb = vi.fn()
    await formVm!.validate(cb).catch(() => {})
    expect(cb).toHaveBeenCalledWith(true)
  })

  it('EbInput 富交互保留：clearable、show-password、maxlength/show-word-limit、type=textarea 与 focus/blur/select 暴露', async () => {
    const w = track(
      mount(EbInput, {
        props: { modelValue: 'abcd', showPassword: true, maxlength: 10, showWordLimit: true },
        attachTo: document.body,
      }),
    )
    await nextTick()
    expect(w.classes()).toContain('eb-input')
    expect(w.find('input').attributes('type')).toBe('password')
    expect(w.find('.eb-input__count').text()).toContain('4')
    await w.find('.eb-input__password').trigger('click')
    expect(w.find('input').attributes('type')).toBe('text')
    await w.find('.eb-input__clear').trigger('click')
    expect(w.emitted('clear')).toBeTruthy()
    expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toBe('')
    const vm = w.vm as unknown as { focus: () => void; blur: () => void; select: () => void }
    expect(typeof vm.focus).toBe('function')
    expect(typeof vm.select).toBe('function')
    expect(typeof vm.blur).toBe('function')
    vm.focus()
    expect(document.activeElement).toBe(w.find('input').element)
    vm.blur()

    const wt = track(mount(EbInput, { props: { type: 'textarea', rows: 4 } }))
    expect(wt.find('textarea').exists()).toBe(true)
    expect(wt.find('textarea').attributes('rows')).toBe('4')
  })

  it('Slider 鼠标点击轨道与垂直/marks/showInput 变体正常工作', async () => {
    const mv = ref(0)
    const w = track(
      mount(EbSlider, {
        props: {
          modelValue: 0,
          'onUpdate:modelValue': (v: number | number[]) => {
            mv.value = v as number
            w.setProps({ modelValue: v })
          },
        },
        attachTo: document.body,
      }),
    )
    await nextTick()
    const runway = w.find('.eb-slider__runway').element as HTMLElement
    runway.getBoundingClientRect = () =>
      ({ left: 0, right: 200, width: 200, top: 0, bottom: 6, height: 6, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect
    await w.find('.eb-slider__runway').trigger('mousedown', { clientX: 100, button: 0 })
    await flush(10)
    expect(mv.value).toBe(50)

    const wv = track(mount(EbSlider, { props: { modelValue: 30, vertical: true, marks: { 0: '低', 100: '高' }, showStops: true } }))
    expect(wv.classes()).toContain('is-vertical')
    expect(wv.find('.eb-slider__marks').exists()).toBe(true)
    expect(wv.findAll('.eb-slider__stop').length).toBeGreaterThan(0)
  })

  it('Radio 独立使用与 Checkbox indeterminate 状态类保留', async () => {
    const singleVal = ref('x')
    const w = track(
      mount(EbRadio, {
        props: {
          modelValue: 'x',
          label: 'y',
          'onUpdate:modelValue': (v: string | number | boolean) => {
            singleVal.value = String(v)
            w.setProps({ modelValue: v })
          },
        },
        attachTo: document.body,
      }),
    )
    expect(w.classes()).toContain('eb-radio')
    await w.trigger('click')
    expect(singleVal.value).toBe('y')

    const wi = track(mount(EbCheckbox, { props: { indeterminate: true } }))
    expect(wi.classes()).toContain('is-indeterminate')
    expect(wi.attributes('aria-checked')).toBe('mixed')
  })
})
