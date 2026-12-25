<template>
  <RadioGroupRoot
    as="div"
    class="eb-radio-group"
    :class="sizeClass"
    role="radiogroup"
    :model-value="props.modelValue"
    :disabled="isDisabled"
    :aria-disabled="isDisabled"
    @update:model-value="handleRootUpdate"
  >
    <slot />
  </RadioGroupRoot>
</template>

<script setup>
/**
 * EbRadioGroup — 单选组（Reka RadioGroupRoot + 上游 provide/inject 契约）
 */
import { computed, provide, toRef } from 'vue'
import { RadioGroupRoot } from 'reka-ui'
import { radioGroupContextKey } from './group-context'
import { useFormItem, triggerFormValidate } from '../../composables/useFormItem'

defineOptions({ name: 'EbRadioGroup' })

const props = defineProps({
  modelValue: { type: [String, Number, Boolean], default: '' },
  size: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  name: { type: String, default: undefined },
  /** 文字颜色（border 模式激活态）：白字压主色底，明暗两态通用 */
  textColor: { type: String, default: 'var(--eb-color-white, #ffffff)' },
  /** 填充色（border/button 模式激活态）：默认跟随主题主色 */
  fill: { type: String, default: 'var(--eb-color-primary, #175DFF)' },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
})

const sizeClass = computed(() => {
  const s = props.size || formSize.value
  if (s === 'large') return 'eb-radio-group--large'
  if (s === 'small') return 'eb-radio-group--small'
  return ''
})

const isDisabled = computed(() => props.disabled || formDisabled.value)

function emitChange(value) {
  emit('update:modelValue', value)
  emit('change', value)
  triggerFormValidate(formItem, 'change')
}

function handleRootUpdate(value) {
  if (value === undefined || value === props.modelValue) return
  emitChange(value)
}

provide(
  radioGroupContextKey,
  {
    modelValue: toRef(props, 'modelValue'),
    size: toRef(props, 'size'),
    disabled: toRef(props, 'disabled'),
    name: toRef(props, 'name'),
    textColor: toRef(props, 'textColor'),
    fill: toRef(props, 'fill'),
    change: emitChange,
  }
)

defineExpose({})
</script>

<style src="./group.css"></style>
