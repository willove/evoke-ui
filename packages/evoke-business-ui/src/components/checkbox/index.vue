<template>
  <label
    class="eb-checkbox"
    :class="[
      sizeClass,
      {
        'is-checked': isChecked,
        'is-disabled': isDisabled,
        'is-indeterminate': indeterminate,
        'is-bordered': border,
      },
    ]"
    role="checkbox"
    :aria-checked="indeterminate ? 'mixed' : isChecked"
    :aria-disabled="isDisabled"
    @click="handleLabelClick"
  >
    <CheckboxRoot
      as="span"
      class="eb-checkbox__input"
      :class="{
        'is-checked': isChecked,
        'is-disabled': isDisabled,
        'is-indeterminate': indeterminate,
      }"
      :model-value="rootModelValue"
      :true-value="rootTrueValue"
      :false-value="rootFalseValue"
      :value="label"
      :disabled="isDisabled"
      tabindex="-1"
      @click.stop
      @keydown.space.prevent="handleSpaceToggle"
      @update:model-value="handleRootUpdate"
    >
      <span class="eb-checkbox__inner" />
      <input
        ref="checkboxRef"
        type="checkbox"
        class="eb-checkbox__original"
        :value="label"
        :name="name"
        :checked="isChecked"
        :indeterminate="indeterminate"
        :disabled="isDisabled"
        tabindex="-1"
        @click.stop.prevent="applyNextValue"
        @change="handleNativeChange"
        @blur="handleBlur"
      />
    </CheckboxRoot>
    <span v-if="hasLabel" class="eb-checkbox__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<script setup>
/**
 * EbCheckbox — 多选框（Reka CheckboxRoot 驱动方框交互 + 上游 label/BEM 外观与 group 协议）
 * 值语义：group 内操作数组；独立支持 boolean / true-value / false-value / array
 */
import { computed, ref, useSlots } from 'vue'
import { CheckboxRoot } from 'reka-ui'
import { useCheckboxGroup } from '../radio/group-context'
import { useFormItem, triggerFormValidate } from '../../composables/useFormItem'

defineOptions({ name: 'EbCheckbox' })

const props = defineProps({
  modelValue: { type: [Boolean, Array, String, Number], default: undefined },
  /** 选项值（group 内）；无插槽时兼作文本 */
  label: { type: [String, Number, Boolean], default: undefined },
  disabled: { type: Boolean, default: false },
  border: { type: Boolean, default: false },
  size: { type: String, default: '' },
  indeterminate: { type: Boolean, default: false },
  /** 选中时写入的值 */
  trueValue: { type: [String, Number], default: undefined },
  /** 未选中时写入的值 */
  falseValue: { type: [String, Number], default: undefined },
  checked: { type: Boolean, default: undefined },
  name: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change'])

const slots = useSlots()
const checkboxRef = ref(null)
const group = useCheckboxGroup()
const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
})

const hasLabel = computed(() => props.label !== undefined || !!slots.default)

const isGroup = computed(() => !!group)
const groupValue = computed(() => group?.modelValue?.value ?? [])

const isLimitDisabled = computed(() => {
  if (!group) return false
  const len = groupValue.value.length
  if (group.max?.value !== undefined && len >= group.max.value && !isChecked.value) return true
  if (group.min?.value !== undefined && len <= group.min.value && isChecked.value) return true
  return false
})

const isDisabled = computed(
  () =>
    group?.disabled?.value ||
    formDisabled.value ||
    props.disabled ||
    isLimitDisabled.value
)

const isChecked = computed(() => {
  if (isGroup.value) {
    return groupValue.value.includes(props.label)
  }
  if (props.trueValue !== undefined) {
    return props.modelValue === props.trueValue
  }
  if (Array.isArray(props.modelValue)) {
    return props.modelValue.includes(props.label)
  }
  if (props.modelValue === undefined) return !!props.checked
  return !!props.modelValue
})

const rootTrueValue = computed(() => (props.trueValue !== undefined ? props.trueValue : true))
const rootFalseValue = computed(() => (props.falseValue !== undefined ? props.falseValue : false))
const rootModelValue = computed(() => (isChecked.value ? rootTrueValue.value : rootFalseValue.value))

const sizeClass = computed(() => {
  const s = props.size || group?.size?.value || formSize.value
  if (s === 'large') return 'eb-checkbox--large'
  if (s === 'small') return 'eb-checkbox--small'
  return ''
})

function computeNextValue() {
  if (isGroup.value) {
    const list = [...groupValue.value]
    const idx = list.indexOf(props.label)
    if (idx >= 0) {
      list.splice(idx, 1)
    } else {
      list.push(props.label)
    }
    return list
  }
  if (props.trueValue !== undefined) {
    return isChecked.value ? props.falseValue : props.trueValue
  }
  if (Array.isArray(props.modelValue)) {
    const list = [...props.modelValue]
    const idx = list.indexOf(props.label)
    if (idx >= 0) {
      list.splice(idx, 1)
    } else {
      list.push(props.label)
    }
    return list
  }
  if (props.modelValue === undefined) return !props.checked
  return !props.modelValue
}

function applyNextValue() {
  if (isDisabled.value) return
  if (isGroup.value) {
    group.change(computeNextValue())
  } else {
    const next = computeNextValue()
    emit('update:modelValue', next)
    emit('change', next)
    triggerFormValidate(formItem, 'change')
  }
}

function handleRootUpdate() {
  if (isGroup.value || isDisabled.value) return
  const next = computeNextValue()
  emit('update:modelValue', next)
  emit('change', next)
  triggerFormValidate(formItem, 'change')
}

function handleNativeChange() {
  applyNextValue()
}

function handleSpaceToggle() {
  applyNextValue()
}

function handleLabelClick(e) {
  e.preventDefault()
  applyNextValue()
}

function handleBlur() {
  triggerFormValidate(formItem, 'blur')
}

defineExpose({
  focus: () => checkboxRef.value?.focus?.(),
  blur: () => checkboxRef.value?.blur?.(),
  ref: checkboxRef,
})
</script>

<style src="./style.css"></style>
