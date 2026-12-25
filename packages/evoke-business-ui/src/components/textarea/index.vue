<template>
  <div
    class="eb-textarea"
    :class="[{ 'is-disabled': isDisabled, 'is-exceed': isExceed, 'is-focus': isFocused, 'is-error': isError, 'eb-ripple-off': ripple === false }, sizeClass, attrs.class]"
    :style="attrs.style"
  >
    <div class="eb-textarea__wrapper" :class="{ 'is-focus': isFocused }">
      <textarea
        ref="textareaRef"
        class="eb-textarea__inner"
        v-bind="inputAttrs"
        :value="innerValue"
        :placeholder="placeholder"
        :disabled="isDisabled"
        :readonly="readonly"
        :maxlength="maxlength"
        :rows="rows"
        :name="name"
        :autocomplete="autocomplete"
        :aria-invalid="isError ? 'true' : undefined"
        @input="handleInput"
        @blur="handleBlur"
        @focus="handleFocus"
        @change="handleChange"
        @keyup="handleKeyup"
      />
    </div>
    <span
      v-if="wordLimitVisible"
      class="eb-input__count"
      :class="{ 'is-exceed': isExceed }"
    >{{ textLength }} / {{ maxlength }}</span>
    <div v-if="error || help" :id="localHintId" class="eb-input-hint" :class="{ 'is-error': !!error }">
      <span v-if="error" class="hint-error">{{ error }}</span>
      <span v-else class="hint-help">{{ help }}</span>
    </div>
  </div>
</template>

<script setup>
/**
 * EbTextarea — 多行文本框
 * 支持 autosize（boolean | { minRows, maxRows }）、error/help 提示
 */
import { ref, computed, useAttrs, useId, watch, nextTick } from 'vue'
import { useFormItem, useFormField, triggerFormValidate } from '../../composables/useFormItem'

defineOptions({ inheritAttrs: false, name: 'EbTextarea' })

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  size: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  maxlength: { type: Number, default: undefined },
  showWordLimit: { type: Boolean, default: false },
  rows: { type: Number, default: 3 },
  autosize: { type: [Boolean, Object], default: false },
  error: { type: String, default: '' },
  help: { type: String, default: '' },
  name: { type: String, default: undefined },
  autocomplete: { type: String, default: 'off' },
  validateEvent: { type: Boolean, default: true },
  /** 激活涟漪动效开关（聚焦时实体色影向内收拢消散）；Form 上可批量关闭，全局见 setRipple */
  ripple: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'blur', 'focus', 'change', 'input', 'clear', 'keyup'])

const attrs = useAttrs()
const textareaRef = ref(null)
const isFocused = ref(false)
const localHintId = `eb-textarea-hint-${useId()}`

const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
})
const field = useFormField({
  id: computed(() => (attrs.id ? String(attrs.id) : undefined)),
})

const inputAttrs = computed(() => {
  const { class: _c, style: _s, ...rest } = attrs
  const describedBy = [
    rest['aria-describedby'],
    field.ariaAttrs.value['aria-describedby'],
    props.error || props.help ? localHintId : '',
  ].filter(Boolean)
  const result = { ...rest, ...field.ariaAttrs.value }
  if (describedBy.length) {
    result['aria-describedby'] = [...new Set(describedBy.join(' ').split(/\s+/).filter(Boolean))].join(' ')
  }
  return result
})

const isError = computed(() => !!props.error || !!field.error.value || !!formItem?.invalid?.value)

const sizeClass = computed(() => {
  const s = formSize.value
  if (s === 'large') return 'eb-textarea--large'
  if (s === 'small') return 'eb-textarea--small'
  return ''
})

const innerValue = computed(() =>
  props.modelValue === null || props.modelValue === undefined ? '' : props.modelValue
)
const textLength = computed(() => String(innerValue.value).length)
const wordLimitVisible = computed(() => !!(props.showWordLimit && props.maxlength))
const isExceed = computed(() => (props.maxlength ? textLength.value > props.maxlength : false))
const isDisabled = computed(() => formDisabled.value || props.disabled)

function handleInput(e) {
  emit('input', e.target.value)
  emit('update:modelValue', e.target.value)
  if (props.validateEvent) triggerFormValidate(formItem, 'change')
}

function handleBlur(e) {
  isFocused.value = false
  emit('blur', e)
  if (props.validateEvent) triggerFormValidate(formItem, 'blur')
}

function handleFocus(e) {
  isFocused.value = true
  emit('focus', e)
}

function handleChange(e) {
  emit('change', e.target.value)
}

function handleKeyup(e) {
  emit('keyup', e)
}

// autosize 高度自适应
async function resizeTextarea() {
  const el = textareaRef.value
  if (!el || !props.autosize) return
  await nextTick()
  el.style.height = 'auto'
  let height = el.scrollHeight
  if (typeof props.autosize === 'object') {
    const { minRows, maxRows } = props.autosize
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 22
    const minH = minRows ? minRows * lineHeight : 0
    const maxH = maxRows ? maxRows * lineHeight : Infinity
    height = Math.min(Math.max(height, minH), maxH)
  }
  el.style.height = `${height}px`
}

watch(() => props.modelValue, resizeTextarea)

defineExpose({
  focus: (...args) => textareaRef.value?.focus?.(...args),
  blur: (...args) => textareaRef.value?.blur?.(...args),
  select: (...args) => textareaRef.value?.select?.(...args),
  ref: textareaRef,
})
</script>

<style src="../input/style.css"></style>
