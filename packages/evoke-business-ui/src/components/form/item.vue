<template>
  <div
    ref="rootRef"
    class="eb-form-item"
    :class="[
      formItemSize ? `eb-form-item--${formItemSize}` : '',
      {
        'is-error': validateState === 'error',
        'is-success': validateState === 'success',
        'is-required': isRequired,
        'is-no-asterisk': form?.hideRequiredAsterisk?.value,
        'is-inline': form?.inline?.value,
      },
    ]"
    role="group"
    :aria-labelledby="label || $slots.label ? labelId : undefined"
  >
    <label
      v-if="(label || $slots.label) && nativeLabel !== false"
      :id="labelId"
      :for="inputId"
      class="eb-form-item__label"
      :style="labelStyle"
    >
      <slot name="label">{{ label }}</slot>
    </label>
    <div
      v-else-if="label || $slots.label"
      :id="labelId"
      class="eb-form-item__label"
      :style="labelStyle"
    >
      <slot name="label">{{ label }}</slot>
    </div>
    <div
      class="eb-form-item__content"
      :style="contentStyle"
      @input.capture="handleContentDomEvent"
      @change.capture="handleContentDomEvent"
    >
      <slot />
      <div
        v-if="description || $slots.description"
        :id="descId"
        class="eb-form-item__description"
      >
        <slot name="description">{{ description }}</slot>
      </div>
      <div
        v-if="shouldShowError"
        :id="errorId"
        class="eb-form-item__error"
        :class="{ 'eb-form-item__error--inline': isInlineMessage }"
        aria-live="polite"
      >
        {{ validateMessage }}
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * EbFormItem — 表单项（async-validator 校验，trigger 支持 blur / change）
 * 兼容上游 prop 与 next pilot name；支持 description、服务端 errors、非受控子控件取值兜底
 */
import { computed, inject, onBeforeUnmount, onMounted, provide, ref, useId, useSlots, watch } from 'vue'
import asyncValidator from 'async-validator'
import { formContextKey, formItemContextKey } from '../../composables/useFormItem'

defineOptions({ name: 'EbFormItem' })

const props = defineProps({
  /** 字段路径（model 的 key） */
  prop: { type: String, default: '' },
  /** 字段路径别名（next pilot 兼容） */
  name: { type: String, default: '' },
  label: { type: String, default: '' },
  /** 字段补充说明，关联到内部控件的 aria-describedby */
  description: { type: String, default: '' },
  labelWidth: { type: [String, Number], default: '' },
  labelPosition: {
    type: String,
    default: undefined,
    validator: (v) => ['left', 'right', 'top'].includes(v),
  },
  required: { type: Boolean, default: undefined },
  /** 覆盖 form 的该字段规则 */
  rules: { type: [Object, Array], default: undefined },
  /** 手动错误信息（覆盖校验结果） */
  error: { type: String, default: '' },
  showMessage: { type: Boolean, default: undefined },
  inlineMessage: { type: Boolean, default: undefined },
  size: { type: String, default: '' },
  disabled: { type: Boolean, default: undefined },
  /** 关联原生控件的 id（显式给控件传 id 时请同步指定；缺省自动生成） */
  inputId: { type: String, default: '' },
  nativeLabel: { type: Boolean, default: true },
})

const slots = useSlots()
const form = inject(formContextKey, null)
const rootRef = ref(null)

const validateState = ref('')
const validateMessage = ref('')
let initialValue = undefined
let initialUncontrolledValue = undefined
let initialDomValue = undefined
let validationSeq = 0
let isResetting = false
let serverErrorActive = false
let domRevalidateScheduled = false

const fieldUid = useId()
const labelId = `eb-form-item-${fieldUid}`
const descId = `eb-form-item-desc-${fieldUid}`
const inputId = computed(() => props.inputId || `eb-input-${fieldUid}`)
const errorId = computed(() => `${inputId.value}-error`)

const effectiveProp = computed(() => props.prop || props.name || '')

// ─── label 宽度/位置 ───
const normalizedLabelPosition = computed(() => {
  if (props.labelPosition) return props.labelPosition
  return form?.labelPosition?.value ?? 'right'
})

const resolvedLabelWidth = computed(() => props.labelWidth || form?.labelWidth?.value || '')

const labelStyle = computed(() => {
  if (normalizedLabelPosition.value === 'top') return {}
  const w = resolvedLabelWidth.value
  if (!w) return {}
  const width = typeof w === 'number' ? `${w}px` : w
  return { width, flexBasis: width, justifyContent: normalizedLabelPosition.value === 'right' ? 'flex-end' : 'flex-start' }
})

const contentStyle = computed(() => {
  if (normalizedLabelPosition.value === 'top') return {}
  if (props.label || slots.label) return {}
  const w = props.labelWidth || form?.labelWidth?.value || ''
  if (!w) return {}
  return { marginLeft: typeof w === 'number' ? `${w}px` : w }
})

// ─── 尺寸/禁用 向下注入 ───
const formItemSize = computed(() => props.size || form?.size?.value || '')

const shouldShowError = computed(() => {
  const showMessage = props.showMessage ?? form?.showMessage?.value ?? true
  return showMessage && validateState.value === 'error' && !!validateMessage.value
})

const isInlineMessage = computed(
  () => props.inlineMessage ?? form?.inlineMessage?.value ?? false
)

function handleContextValidate(trigger) {
  if (trigger === 'change') {
    clearServerErrorForField()
    reportValuesChange()
    const mode = form?.validationMode?.value ?? 'onBlur'
    if (mode === 'onSubmit' && !form?.submitFailed?.value) {
      return Promise.resolve(true)
    }
    return validate('change')
  }
  const mode = form?.validationMode?.value ?? 'onBlur'
  if (mode === 'onSubmit') return Promise.resolve(true)
  return validate('blur')
}

provide(
  formItemContextKey,
  {
    size: computed(() => formItemSize.value),
    disabled: computed(() => !!(props.disabled || form?.disabled?.value)),
    inputId,
    labelId,
    get prop() {
      return effectiveProp.value
    },
    error: computed(() => (validateState.value === 'error' ? validateMessage.value : '')),
    invalid: computed(() => validateState.value === 'error'),
    validateState,
    describedBy: computed(() => {
      const ids = []
      if (props.description || slots.description) ids.push(descId)
      if (shouldShowError.value) ids.push(errorId.value)
      const unique = [...new Set(ids.filter(Boolean))]
      return unique.length ? unique.join(' ') : undefined
    }),
    validate: handleContextValidate,
    notifyChange(value) {
      if (value !== undefined && modelFieldValue.value === undefined) {
        uncontrolledValue.value = value
      }
      handleContextValidate('change')
    },
    clearServerError: clearServerErrorForField,
  }
)

/** 上报值变化（form 收口后 emit values-change） */
function reportValuesChange() {
  const model = form?.model?.value
  const path = effectiveProp.value
  if (!path || !model || typeof model !== 'object') return
  form?.valuesChange?.({ [path]: currentFieldValue() }, { ...model })
}

// ─── 规则收集 ───
const normalizedRules = computed(() => {
  const fieldRules = form?.rules?.value
  const path = effectiveProp.value
  let raw = props.rules
  if (raw === undefined && fieldRules && typeof fieldRules === 'object') {
    if (path) raw = fieldRules[path]
    if (raw === undefined && props.prop) raw = fieldRules[props.prop]
    if (raw === undefined && props.name) raw = fieldRules[props.name]
  }
  if (raw) return Array.isArray(raw) ? raw : [raw]
  if (props.required === true) {
    return [{ required: true, message: `${props.label || path || '该字段'}为必填项` }]
  }
  return []
})

const isRequired = computed(() => {
  if (props.required !== undefined) return props.required
  return normalizedRules.value.some((rule) => rule && rule.required)
})

// ─── 值读写（form.model[prop] + 非受控 DOM 兜底） ───
function readModelFieldValue() {
  const path = effectiveProp.value
  if (!path) return undefined
  const model = form?.model?.value
  if (!model || typeof model !== 'object') return undefined
  return path.split('.').reduce((obj, key) => obj?.[key], model)
}

const modelFieldValue = computed(() => readModelFieldValue())

const uncontrolledValue = ref(undefined)

const fieldValue = computed(() =>
  modelFieldValue.value !== undefined ? modelFieldValue.value : uncontrolledValue.value
)

function currentFieldValue() {
  const mv = readModelFieldValue()
  return mv !== undefined ? mv : uncontrolledValue.value
}

function setFieldValue(value) {
  const path = effectiveProp.value
  if (!path || !form?.model?.value) return
  const keys = path.split('.')
  let obj = form.model.value
  for (let i = 0; i < keys.length - 1; i++) {
    if (obj[keys[i]] === undefined || obj[keys[i]] === null) obj[keys[i]] = {}
    obj = obj[keys[i]]
  }
  obj[keys[keys.length - 1]] = value
}

// ─── 服务端 errors ───
const serverErrorText = computed(() => {
  const map = form?.serverErrors?.value
  if (!map) return ''
  const key = effectiveProp.value
  const raw =
    (key ? map[key] : undefined) ??
    (props.prop ? map[props.prop] : undefined) ??
    (props.name ? map[props.name] : undefined)
  if (raw === undefined || raw === null) return ''
  const list = Array.isArray(raw) ? raw : [raw]
  return list
    .filter((m) => m !== undefined && m !== null && m !== '')
    .map((m) => String(m))
    .join(', ')
})

function clearServerErrorForField() {
  const path = effectiveProp.value
  if (path) form?.clearServerError?.(path)
  if (serverErrorActive) {
    serverErrorActive = false
    if (!props.error) {
      validateState.value = ''
      validateMessage.value = ''
    }
  }
}

watch(
  serverErrorText,
  (msg) => {
    if (msg) {
      serverErrorActive = true
      validateState.value = 'error'
      validateMessage.value = msg
    } else if (serverErrorActive) {
      clearServerErrorForField()
    }
  },
  { immediate: true, flush: 'sync' }
)

// ─── 校验 ───
/**
 * @param {string} trigger 'blur' | 'change' | ''（空为不过滤）
 * @returns {Promise<boolean>} 成功 resolve(true)；失败 reject({ [prop]: message })
 */
function validate(trigger) {
  const path = effectiveProp.value
  if (!path) return Promise.resolve(true)
  const failedRevalidate = trigger === 'change' && !!form?.submitFailed?.value
  const rules = filterRules(failedRevalidate ? '' : trigger)
  if (!rules.length) {
    if (!serverErrorActive && serverErrorText.value) {
      serverErrorActive = true
      validateState.value = 'error'
      validateMessage.value = serverErrorText.value
    } else if (!serverErrorActive) {
      validateState.value = ''
      validateMessage.value = ''
    }
    return Promise.resolve(true)
  }
  const seq = ++validationSeq
  validateState.value = 'validating'
  const descriptor = { [path]: rules }
  const validator = new asyncValidator(descriptor)
  const source = { [path]: currentFieldValue() }
  return new Promise((resolve, reject) => {
    validator
      .validate(source, { firstFields: true, suppressWarning: true }, (errors) => {
        if (errors && errors.length) {
          const message = errors[0]?.message ?? ''
          if (seq === validationSeq) {
            validateState.value = 'error'
            validateMessage.value = message
            serverErrorActive = false
          }
          reject({ [path]: message })
        } else {
          if (seq === validationSeq) {
            if (serverErrorText.value) {
              serverErrorActive = true
              validateState.value = 'error'
              validateMessage.value = serverErrorText.value
            } else {
              validateState.value = 'success'
              validateMessage.value = ''
              serverErrorActive = false
            }
          }
          resolve(true)
        }
      })
      .catch(() => {
        /* 回调风格已处理，这里吞掉未捕获 promise */
      })
  })
}

function filterRules(trigger) {
  const rules = normalizedRules.value
  if (trigger === '' || !trigger) return rules
  return rules.filter((rule) => {
    if (!rule.trigger) return true
    const t = Array.isArray(rule.trigger) ? rule.trigger : [rule.trigger]
    return t.includes(trigger)
  })
}

/** 非受控兜底与 DOM 事件清除服务端错误（捕获阶段先于子控件 change 校验执行） */
function handleContentDomEvent(e) {
  const target = e?.target
  if (target && typeof target === 'object' && 'value' in target) {
    const val = target.value
    if (val !== undefined) uncontrolledValue.value = val
  }
  clearServerErrorForField()

  const mode = form?.validationMode?.value ?? 'onBlur'
  if (!form?.submitFailed?.value && mode !== 'onChange') return
  if (domRevalidateScheduled) return
  domRevalidateScheduled = true
  Promise.resolve().then(() => {
    domRevalidateScheduled = false
    validate('change').catch(() => {})
  })
}

// model 对应值变化：清除服务端错误；提交失败后自动复验
watch(modelFieldValue, (val, oldVal) => {
  if (val === oldVal || isResetting) return
  clearServerErrorForField()
  if (form?.submitFailed?.value) {
    validate('change').catch(() => {})
  }
})

/** 重置为初始值并清除校验 */
function resetField() {
  isResetting = true
  validationSeq++
  validateState.value = ''
  validateMessage.value = ''
  serverErrorActive = false
  const path = effectiveProp.value
  if (path) form?.clearServerError?.(path)
  if (form?.model?.value && path) {
    setFieldValue(initialValue)
  }
  uncontrolledValue.value = initialUncontrolledValue
  const root = rootRef.value
  if (root && modelFieldValue.value === undefined) {
    root.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea').forEach((el) => {
      el.value = initialDomValue ?? ''
    })
  }
  setTimeout(() => {
    isResetting = false
  }, 0)
}

/** 清除校验状态 */
function clearValidate() {
  validationSeq++
  validateState.value = ''
  validateMessage.value = ''
  serverErrorActive = false
  const path = effectiveProp.value
  if (path) form?.clearServerError?.(path)
}

function scrollToField() {
  const el = rootRef.value
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

/** scrollToError 用：失败项滚入视野 */
function scrollErrorIntoView() {
  const el = rootRef.value
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
}

/** 聚焦该 FormItem 内第一个可聚焦控件（滚动由 scrollToError 单独控制） */
function focusErrorControl(scroll = false) {
  const root = rootRef.value
  if (!root) return false
  const selector =
    'input:not([type=hidden]):not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
  const target = root.querySelector(selector)
  if (target && typeof target.focus === 'function') {
    target.focus({ preventScroll: true })
  }
  if (scroll && typeof root.scrollIntoView === 'function') {
    root.scrollIntoView({ block: 'nearest' })
  }
  return !!target
}

// ─── 手动 error prop ───
watch(
  () => props.error,
  (val, oldVal) => {
    if (val) {
      validateState.value = 'error'
      validateMessage.value = val
    } else if (oldVal && validateMessage.value === oldVal) {
      validateState.value = ''
      validateMessage.value = ''
      if (serverErrorText.value) {
        serverErrorActive = true
        validateState.value = 'error'
        validateMessage.value = serverErrorText.value
      }
    }
  },
  { immediate: true }
)

// prop/name 动态变化时重新注册
watch(effectiveProp, (next, prev) => {
  if (next === prev) return
  form?.removeField?.(exposed)
  initialValue = modelFieldValue.value
  serverErrorActive = false
  if (next) form?.addField?.(exposed)
})

onMounted(() => {
  if (effectiveProp.value) {
    initialValue = modelFieldValue.value
    form?.addField?.(exposed)
  }
  const root = rootRef.value
  if (modelFieldValue.value === undefined && root) {
    const firstNative = root.querySelector(
      'input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea'
    )
    if (firstNative) {
      initialDomValue = firstNative.value
      initialUncontrolledValue = firstNative.value
      if (firstNative.value !== '' && uncontrolledValue.value === undefined) {
        uncontrolledValue.value = firstNative.value
      }
    }
  }
})

onBeforeUnmount(() => {
  form?.removeField?.(exposed)
})

const exposed = {
  get prop() {
    return effectiveProp.value
  },
  get name() {
    return props.name || props.prop || ''
  },
  get rootEl() {
    return rootRef.value
  },
  validate,
  resetField,
  clearValidate,
  scrollToField,
  scrollErrorIntoView,
  focusErrorControl,
  validateState,
  validateMessage,
}

defineExpose({
  validate,
  resetField,
  clearValidate,
  scrollToField,
  scrollErrorIntoView,
  focusErrorControl,
  validateState,
  validateMessage,
})
</script>

<style src="./item.css"></style>
