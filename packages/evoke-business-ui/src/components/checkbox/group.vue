<template>
  <CheckboxGroupRoot
    as="div"
    class="eb-checkbox-group"
    :class="sizeClass"
    role="group"
    :model-value="props.modelValue"
    :disabled="isDisabled"
    :max="props.max ?? null"
    :aria-disabled="isDisabled"
    @update:model-value="handleGroupChange"
  >
    <slot />
  </CheckboxGroupRoot>
</template>

<script setup>
/**
 * EbCheckboxGroup — 多选组（Reka CheckboxGroupRoot + 上游 provide/inject 契约）
 */
import { computed, provide, toRef } from 'vue'
import { CheckboxGroupRoot } from 'reka-ui'
import { checkboxGroupContextKey } from '../radio/group-context'
import { useFormItem, triggerFormValidate } from '../../composables/useFormItem'

defineOptions({ name: 'EbCheckboxGroup' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  size: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  fill: { type: String, default: undefined },
  textColor: { type: String, default: undefined },
  /** 可选数量上限 */
  max: { type: Number, default: undefined },
  /** 可选数量下限 */
  min: { type: Number, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
})

const isDisabled = computed(() => props.disabled || formDisabled.value)

const sizeClass = computed(() => {
  const s = props.size || formSize.value
  if (s === 'large') return 'eb-checkbox-group--large'
  if (s === 'small') return 'eb-checkbox-group--small'
  return ''
})

function handleGroupChange(value) {
  emit('update:modelValue', value)
  emit('change', value)
  triggerFormValidate(formItem, 'change')
}

provide(
  checkboxGroupContextKey,
  {
    modelValue: toRef(props, 'modelValue'),
    size: toRef(props, 'size'),
    disabled: toRef(props, 'disabled'),
    fill: toRef(props, 'fill'),
    textColor: toRef(props, 'textColor'),
    max: toRef(props, 'max'),
    min: toRef(props, 'min'),
    change: handleGroupChange,
  }
)
</script>

<style src="./group.css"></style>
