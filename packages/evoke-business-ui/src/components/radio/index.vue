<template>
  <label
    class="eb-radio"
    :class="[
      sizeClass,
      {
        'is-checked': isChecked,
        'is-disabled': isDisabled,
        'is-bordered': border,
      },
    ]"
    role="radio"
    :aria-checked="isChecked"
    :aria-disabled="isDisabled"
    @click="handleLabelClick"
  >
    <RadioGroupItem
      v-if="group"
      as="span"
      role="presentation"
      class="eb-radio__input"
      :class="{ 'is-checked': isChecked, 'is-disabled': isDisabled }"
      :value="label"
      :disabled="isDisabled"
      @click.stop
    >
      <span class="eb-radio__inner" :style="checkedStyle" />
      <input
        ref="radioRef"
        type="radio"
        class="eb-radio__original"
        :value="label"
        :name="radioName"
        :checked="isChecked"
        :disabled="isDisabled"
        tabindex="-1"
        @click.stop.prevent="handleNativeInputClick"
        @change="handleNativeChange"
        @blur="handleBlur"
      />
    </RadioGroupItem>

    <span
      v-else
      class="eb-radio__input"
      :class="{ 'is-checked': isChecked, 'is-disabled': isDisabled }"
    >
      <span class="eb-radio__inner" :style="checkedStyle" />
      <input
        ref="radioRef"
        type="radio"
        class="eb-radio__original"
        :value="label"
        :name="radioName"
        :checked="isChecked"
        :disabled="isDisabled"
        tabindex="-1"
        @click.stop.prevent="handleNativeInputClick"
        @change="handleNativeChange"
        @blur="handleBlur"
      />
    </span>

    <span class="eb-radio__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<script setup>
/**
 * EbRadio — 单选框（group 内基于 Reka RadioGroupItem，保留上游 label 与 BEM 类名、label 值语义）
 */
import { computed, ref } from 'vue'
import { RadioGroupItem } from 'reka-ui'
import { useRadioGroup } from './group-context'
import { useFormItem, triggerFormValidate } from '../../composables/useFormItem'

defineOptions({ name: 'EbRadio' })

const props = defineProps({
  modelValue: { type: [String, Number, Boolean], default: '' },
  /** 选项值；无插槽内容时兼作文本显示 */
  label: { type: [String, Number, Boolean], default: '' },
  disabled: { type: Boolean, default: false },
  border: { type: Boolean, default: false },
  size: { type: String, default: '' },
  name: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change'])

const radioRef = ref(null)
const group = useRadioGroup()
const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
})

const isGroup = computed(() => !!group)
const groupValue = computed(() => group?.modelValue?.value)

const actualValue = computed(() =>
  isGroup.value ? groupValue.value : props.modelValue
)
const isChecked = computed(() => actualValue.value === props.label)

const isDisabled = computed(
  () => !!(group?.disabled?.value || formDisabled.value || props.disabled)
)

const radioName = computed(() => props.name ?? group?.name?.value)

const sizeClass = computed(() => {
  const s = props.size || group?.size?.value || formSize.value
  if (s === 'large') return 'eb-radio--large'
  if (s === 'small') return 'eb-radio--small'
  return ''
})

const checkedStyle = computed(() => {
  if (!isChecked.value || !props.border) return undefined
  return { borderColor: group?.fill?.value ?? 'var(--eb-color-primary)' }
})

function selectCurrent() {
  if (isDisabled.value) return
  if (isGroup.value) {
    if (groupValue.value !== props.label) group.change(props.label)
  } else if (props.modelValue !== props.label) {
    emit('update:modelValue', props.label)
    emit('change', props.label)
    triggerFormValidate(formItem, 'change')
  }
}

function handleNativeInputClick() {
  selectCurrent()
}

function handleLabelClick(e) {
  e.preventDefault()
  selectCurrent()
}

function handleNativeChange() {
  selectCurrent()
}

function handleBlur() {
  triggerFormValidate(formItem, 'blur')
}

defineExpose({
  focus: () => radioRef.value?.focus?.(),
  blur: () => radioRef.value?.blur?.(),
  ref: radioRef,
})
</script>

<style src="./style.css"></style>
