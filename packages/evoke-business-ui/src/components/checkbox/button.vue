<template>
  <label
    class="eb-checkbox-button"
    :class="[sizeClass, { 'is-checked': isChecked, 'is-disabled': isDisabled }]"
    role="checkbox"
    :aria-checked="isChecked"
    :aria-disabled="isDisabled"
    @click="handleLabelClick"
  >
    <input
      ref="checkboxRef"
      type="checkbox"
      class="eb-checkbox-button__original-checkbox"
      :value="label"
      :name="name"
      :checked="isChecked"
      :disabled="isDisabled"
      tabindex="-1"
      @click.stop.prevent="applyNextValue"
      @change="handleNativeChange"
      @blur="handleBlur"
    />
    <CheckboxRoot
      as-child
      :model-value="isChecked"
      :value="label"
      :disabled="isDisabled"
      @update:model-value="handleRootUpdate"
    >
      <span
        class="eb-checkbox-button__inner"
        @click.stop
        @keydown.space.prevent="handleSpaceToggle"
      >
        <slot>{{ label }}</slot>
      </span>
    </CheckboxRoot>
  </label>
</template>

<script setup>
/**
 * EbCheckboxButton — 按钮风格多选（Reka CheckboxRoot + 上游类名与 group 协议）
 */
import { computed, ref } from 'vue'
import { CheckboxRoot } from 'reka-ui'
import { useCheckboxGroup } from '../radio/group-context'
import { useFormItem, triggerFormValidate } from '../../composables/useFormItem'

defineOptions({ name: 'EbCheckboxButton' })

const props = defineProps({
  modelValue: { type: [Boolean, Array], default: undefined },
  label: { type: [String, Number, Boolean], default: undefined },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: '' },
  checked: { type: Boolean, default: undefined },
  name: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change'])

const checkboxRef = ref(null)
const group = useCheckboxGroup()
const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
})

const groupValue = computed(() => group?.modelValue?.value ?? [])

const isDisabled = computed(
  () => group?.disabled?.value || formDisabled.value || props.disabled
)

const isChecked = computed(() => {
  if (group) return groupValue.value.includes(props.label)
  if (Array.isArray(props.modelValue)) return props.modelValue.includes(props.label)
  if (props.modelValue === undefined) return !!props.checked
  return !!props.modelValue
})

const sizeClass = computed(() => {
  const s = props.size || group?.size?.value || formSize.value
  if (s === 'large') return 'eb-checkbox-button--large'
  if (s === 'small') return 'eb-checkbox-button--small'
  return ''
})

function applyNextValue() {
  if (isDisabled.value) return
  let next
  if (group) {
    const list = [...groupValue.value]
    const idx = list.indexOf(props.label)
    if (idx >= 0) {
      list.splice(idx, 1)
    } else {
      list.push(props.label)
    }
    next = list
    group.change(next)
    triggerFormValidate(formItem, 'change')
    return
  }
  if (Array.isArray(props.modelValue)) {
    const list = [...props.modelValue]
    const idx = list.indexOf(props.label)
    if (idx >= 0) {
      list.splice(idx, 1)
    } else {
      list.push(props.label)
    }
    next = list
  } else {
    next = !isChecked.value
  }
  emit('update:modelValue', next)
  emit('change', next)
  triggerFormValidate(formItem, 'change')
}

function handleRootUpdate() {
  if (group) return
  applyNextValue()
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

<style src="./button.css"></style>
