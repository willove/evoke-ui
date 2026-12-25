/**
 * 表单契约 — 三层 provide/inject
 * EbForm(formContext) → EbFormItem(formItemContext) → 输入类组件 inject
 * trigger 语义：blur / change
 */
import { inject, computed, unref } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { configProviderContextKey } from './useConfigProvider'
import type { ConfigProviderContext } from './useConfigProvider'

export const formContextKey = Symbol('ebFormContext')
export const formItemContextKey = Symbol('ebFormItemContext')

export type FormValidationMode = 'onBlur' | 'onChange' | 'onSubmit'

export interface FormContext {
  size: Ref<string>
  disabled?: Ref<boolean>
  model?: Ref<Record<string, any>>
  rules?: Ref<Record<string, any>>
  labelWidth?: Ref<string | number>
  labelPosition?: Ref<string>
  inline?: Ref<boolean>
  showMessage?: Ref<boolean>
  inlineMessage?: Ref<boolean>
  statusIcon?: Ref<boolean>
  hideRequiredAsterisk?: Ref<boolean>
  errors?: Ref<Record<string, string | string[]>>
  serverErrors?: Ref<Record<string, string | string[]>>
  submitFailed?: Ref<boolean>
  validationMode?: Ref<FormValidationMode | string>
  focusFirstError?: Ref<boolean>
  addField?: (field: any) => void
  removeField?: (field: any) => void
  validate?: (callback?: (isValid: boolean, invalidFields?: Record<string, unknown>) => void) => Promise<any>
  validateField?: (props: string | string[], callback?: (isValid: boolean, invalidFields?: Record<string, unknown>) => void) => Promise<any>
  resetFields?: () => void
  clearValidate?: (props?: string | string[]) => void
  scrollToField?: (prop: string) => void
  clearServerError?: (prop: string | string[]) => void
  valuesChange?: (changedValues: Record<string, unknown>, allValues: Record<string, unknown>) => void
}

export interface FormItemContext {
  size: Ref<string>
  disabled?: Ref<boolean>
  /** 关联控件 id（label for / aria-labelledby 共用，默认自动生成，非字段路径） */
  inputId?: ComputedRef<string>
  labelId?: string
  /** 当前校验或手动错误文本（无错误为空字符串） */
  error?: ComputedRef<string>
  /** 当前可见错误节点 id 列表（用于 aria-describedby） */
  describedBy?: ComputedRef<string | undefined>
  validate?: (trigger: 'blur' | 'change') => Promise<unknown> | undefined
  /** 字段有效路径（prop 或 name） */
  prop?: string
  validateState?: Ref<string>
  invalid?: ComputedRef<boolean>
  /** 控件输入/变更通知：清除服务端错误并按表单策略触发复验 */
  notifyChange?: (value?: unknown) => void
  /** 仅清除该字段的服务端错误与展示态 */
  clearServerError?: () => void
}

/** 通用 size prop 声明（display 类组件也可消费 useFormItem 继承） */
export const useSizeProp = {
  type: String,
  default: 'default',
  validator: (v: string) => ['', 'default', 'small', 'large'].includes(v),
}

export interface UseFormItemOptions {
  /** 组件自身 size prop */
  size?: Ref<string | undefined> | string
  /** 组件自身 disabled prop */
  disabled?: Ref<boolean | undefined> | boolean
}

/**
 * 输入类组件消费：从 FormItem 继承 size/disabled/校验触发
 */
export function useFormItem(options: UseFormItemOptions = {}): {
  form: FormContext | null
  formItem: FormItemContext | null
  size: ComputedRef<string>
  disabled: ComputedRef<boolean>
} {
  const form = inject<FormContext | null>(formContextKey, null)
  const formItem = inject<FormItemContext | null>(formItemContextKey, null)
  const config = inject<ConfigProviderContext | null>(configProviderContextKey, null)

  const size = computed(() => {
    const own = unref(options.size)
    if (own && own !== '') return own
    if (formItem?.size && formItem.size.value !== '') return formItem.size.value
    if (form?.size && form.size.value !== '') return form.size.value
    if (config?.size?.value) return config.size.value
    return 'default'
  })

  const disabled = computed(() => {
    const own = unref(options.disabled)
    if (own !== undefined && own !== false) return true
    if (formItem?.disabled?.value) return true
    if (form?.disabled?.value) return true
    return false
  })

  return { form, formItem, size, disabled }
}

export interface UseFormFieldOptions {
  /** 自定义控件自身 id（优先于 FormItem inputId） */
  id?: Ref<string | undefined> | string
}

/**
 * useFormField — 自定义输入组件接入 EbFormItem 的无障碍协议
 * 返回 id / labelFor / error 与可直接 v-bind 到原生控件的 ariaAttrs。
 */
export function useFormField(options: UseFormFieldOptions = {}): {
  formItem: FormItemContext | null
  id: ComputedRef<string | undefined>
  labelFor: ComputedRef<string | undefined>
  error: ComputedRef<string>
  ariaAttrs: ComputedRef<Record<string, string | boolean>>
} {
  const formItem = inject<FormItemContext | null>(formItemContextKey, null)
  const id = computed(() => unref(options.id) || formItem?.inputId?.value || undefined)
  const labelFor = computed(() => id.value || formItem?.inputId?.value)
  const error = computed(() => formItem?.error?.value || '')
  const ariaAttrs = computed<Record<string, string | boolean>>(() => {
    const attrs: Record<string, string | boolean> = {}
    if (id.value) attrs.id = id.value
    if (error.value || formItem?.invalid?.value) attrs['aria-invalid'] = 'true'
    if (formItem?.describedBy?.value) attrs['aria-describedby'] = formItem.describedBy.value
    return attrs
  })
  return { formItem, id, labelFor, error, ariaAttrs }
}

/**
 * 输入类组件触发校验（Form 内使用时）
 * 校验失败是预期状态（is-error 渲染），reject 静默处理避免 unhandled rejection
 */
export function triggerFormValidate(
  formItem: FormItemContext | null | undefined,
  trigger: 'blur' | 'change',
): void {
  try {
    formItem?.validate?.(trigger)?.catch?.(() => {})
  } catch {
    /* validate 同步抛错时静默 */
  }
}
