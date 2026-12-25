<template>
  <form
    ref="formRef"
    class="eb-form"
    :class="[`eb-form--label-${labelPosition}`, { 'eb-form--inline': inline, 'eb-form--ripple-off': ripple === false }]"
    @submit.prevent="handleSubmit"
  >
    <slot />
  </form>
</template>

<script setup>
/**
 * EbForm — 表单（async-validator 校验集成 + D5 协议）
 * FormInstance 兼容：validate / validateField / resetFields / clearValidate / scrollToField
 * 事件：finish / finish-failed / values-change / submit / formSubmit
 */
import { computed, nextTick, provide, ref, toRef, watch } from 'vue'
import { formContextKey } from '../../composables/useFormItem'

defineOptions({ name: 'EbForm' })

const emit = defineEmits(['finish', 'finish-failed', 'values-change', 'submit', 'formSubmit'])

const props = defineProps({
  /** 表单数据对象 */
  model: { type: Object, default: () => ({}) },
  /** 校验规则（async-validator 格式） */
  rules: { type: Object, default: () => ({}) },
  labelPosition: {
    type: String,
    default: 'right',
    validator: (v) => ['left', 'right', 'top'].includes(v),
  },
  labelWidth: { type: [String, Number], default: '' },
  inline: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: '' },
  showMessage: { type: Boolean, default: true },
  inlineMessage: { type: Boolean, default: false },
  statusIcon: { type: Boolean, default: false },
  scrollToError: { type: Boolean, default: false },
  hideRequiredAsterisk: { type: Boolean, default: false },
  validateOnRuleChange: { type: Boolean, default: true },
  /** 服务端校验错误映射（key 对应 FormItem 的 prop 或 name） */
  errors: { type: Object, default: undefined },
  /** 校验触发模式：默认 onBlur（上游行为，提交失败后变更复验） */
  validationMode: {
    type: String,
    default: 'onBlur',
    validator: (v) => ['onBlur', 'onChange', 'onSubmit'].includes(v),
  },
  /** 提交/校验失败时自动聚焦第一个无效 FormItem 内首个可聚焦控件 */
  focusFirstError: { type: Boolean, default: true },
  /** 批量关闭表单内所有输入类组件的激活涟漪动效（全局开关见 setRipple） */
  ripple: { type: Boolean, default: true },
})

// 注册的字段（EbFormItem onMounted 注册）
const fields = ref([])
const formRef = ref(null)
const submitFailed = ref(false)

const serverErrors = ref({ ...(props.errors || {}) })

function snapshotErrors(map) {
  const snap = {}
  for (const key of Object.keys(map || {})) {
    try {
      snap[key] = JSON.stringify(map[key])
    } catch {
      snap[key] = String(map[key])
    }
  }
  return snap
}

let lastErrorsSnapshot = snapshotErrors(props.errors)

// errors prop 变化同步：按 key 内容差异合并，避免内联字面量每次渲染重置已被用户清除的错误
watch(
  () => props.errors,
  (next) => {
    const nextMap = next || {}
    const nextSnap = snapshotErrors(nextMap)
    const updated = { ...serverErrors.value }
    for (const key of Object.keys(nextMap)) {
      if (nextSnap[key] !== lastErrorsSnapshot[key]) {
        updated[key] = nextMap[key]
      }
    }
    for (const key of Object.keys(lastErrorsSnapshot)) {
      if (!(key in nextMap)) delete updated[key]
    }
    lastErrorsSnapshot = nextSnap
    serverErrors.value = updated
  },
  { deep: true }
)

function clearServerError(propOrKeys) {
  const keys = Array.isArray(propOrKeys) ? propOrKeys : [propOrKeys]
  const updated = { ...serverErrors.value }
  let changed = false
  for (const key of keys) {
    if (key && Object.prototype.hasOwnProperty.call(updated, key)) {
      delete updated[key]
      changed = true
    }
  }
  if (changed) serverErrors.value = updated
}

function addField(field) {
  if (field && field.prop && !fields.value.includes(field)) {
    fields.value.push(field)
  }
}

function removeField(field) {
  if (field) {
    fields.value = fields.value.filter((f) => f !== field)
  }
}

/**
 * 聚焦并滚动到首个无效 FormItem（按 DOM 顺序）
 */
function focusFirstInvalidField(invalidFields) {
  const failedKeys = new Set(Object.keys(invalidFields || {}))
  const candidates = fields.value.filter((field) => {
    const state = field.validateState?.value ?? field.validateState
    return state === 'error' || (field.prop && failedKeys.has(field.prop))
  })
  if (!candidates.length) return

  const root = formRef.value
  let ordered = candidates
  if (root && typeof root.querySelectorAll === 'function') {
    const domOrdered = []
    const itemEls = Array.from(root.querySelectorAll('.eb-form-item'))
    for (const el of itemEls) {
      const match = candidates.find((f) => f.rootEl === el)
      if (match && !domOrdered.includes(match)) domOrdered.push(match)
    }
    for (const f of candidates) {
      if (!domOrdered.includes(f)) domOrdered.push(f)
    }
    ordered = domOrdered
  }
  ordered[0]?.focusErrorControl?.()
}

/**
 * 校验全部字段
 * @returns {Promise<boolean>} 全部通过 resolve(true)；有失败 reject(invalidFields)
 */
function validate(callback) {
  const invalidFields = {}
  const tasks = fields.value.map((field) =>
    Promise.resolve()
      .then(() => field.validate(''))
      .catch((err) => {
        Object.assign(invalidFields, err || {})
      })
  )
  return Promise.all(tasks).then(async () => {
    if (Object.keys(invalidFields).length === 0) {
      submitFailed.value = false
      callback?.(true)
      return true
    }
    submitFailed.value = true
    if (props.scrollToError) {
      const firstProp = Object.keys(invalidFields)[0]
      fields.value.find((f) => f.prop === firstProp)?.scrollErrorIntoView?.()
    }
    if (props.focusFirstError) {
      await nextTick()
      focusFirstInvalidField(invalidFields)
    }
    callback?.(false, invalidFields)
    return Promise.reject(invalidFields)
  })
}

/**
 * 校验指定字段
 * @param {string|string[]} propsList 字段 prop（或 FormItem name）
 */
function validateField(propsList, callback) {
  const list = Array.isArray(propsList) ? propsList : [propsList]
  const target = fields.value.filter((f) => list.includes(f.prop))
  const invalidFields = {}
  return Promise.all(
    target.map((field) =>
      Promise.resolve()
        .then(() => field.validate(''))
        .catch((err) => {
          Object.assign(invalidFields, err || {})
        })
    )
  ).then(() => {
    if (Object.keys(invalidFields).length === 0) {
      callback?.(true)
      return true
    }
    callback?.(false, invalidFields)
    return Promise.reject(invalidFields)
  })
}

/** 重置全部字段为初始值并清除校验 */
function resetFields() {
  submitFailed.value = false
  fields.value.forEach((field) => field.resetField())
}

/** 清除全部校验状态 */
function clearValidate(propsList) {
  submitFailed.value = false
  if (propsList === undefined) {
    fields.value.forEach((field) => field.clearValidate())
    return
  }
  const list = Array.isArray(propsList) ? propsList : [propsList]
  fields.value
    .filter((f) => list.includes(f.prop))
    .forEach((field) => field.clearValidate())
}

/** 滚动到指定字段（scrollIntoView 守卫式） */
function scrollToField(prop) {
  const field = fields.value.find((f) => f.prop === prop)
  field?.scrollToField?.()
}

/**
 * 原生 submit 收口：回车 / type=submit 按钮统一先跑 validate
 * 通过 emit finish / formSubmit，失败 emit finish-failed 并聚焦首个错误字段
 */
async function handleSubmit(event) {
  if (event && typeof event.preventDefault === 'function' && !event.defaultPrevented) {
    event.preventDefault()
  }
  emit('submit', event)
  let invalidFields = null
  const ok = await validate().catch((errors) => {
    invalidFields = errors
    return false
  })
  if (ok) {
    emit('finish', { ...props.model })
    emit('formSubmit', props.model, event)
  } else {
    emit('finish-failed', { values: { ...props.model }, errors: invalidFields ?? {} })
  }
}

/** 值变化上报收口（FormItem 的 change 校验链路调用） */
function handleValuesChange(changedValues, allValues) {
  emit('values-change', changedValues, allValues)
}

provide(
  formContextKey,
  {
    model: toRef(props, 'model'),
    rules: toRef(props, 'rules'),
    labelWidth: toRef(props, 'labelWidth'),
    labelPosition: toRef(props, 'labelPosition'),
    inline: toRef(props, 'inline'),
    size: toRef(props, 'size'),
    disabled: toRef(props, 'disabled'),
    showMessage: toRef(props, 'showMessage'),
    inlineMessage: toRef(props, 'inlineMessage'),
    statusIcon: toRef(props, 'statusIcon'),
    hideRequiredAsterisk: toRef(props, 'hideRequiredAsterisk'),
    errors: computed(() => serverErrors.value),
    serverErrors,
    submitFailed,
    validationMode: toRef(props, 'validationMode'),
    focusFirstError: toRef(props, 'focusFirstError'),
    clearServerError,
    addField,
    removeField,
    validate,
    validateField,
    resetFields,
    clearValidate,
    scrollToField,
    valuesChange: handleValuesChange,
  }
)

// rules 变化时重新校验
watch(
  () => props.rules,
  () => {
    if (props.validateOnRuleChange) {
      validate().catch(() => {})
    }
  },
  { deep: true }
)

defineExpose({
  validate,
  validateField,
  resetFields,
  clearValidate,
  scrollToField,
  fields,
})
</script>

<style src="./style.css"></style>
