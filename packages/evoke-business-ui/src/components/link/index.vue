<template>
  <a
    class="eb-link"
    :class="[
      `eb-link--${type}`,
      { 'is-disabled': disabled, 'is-underline': underline === 'always', 'is-underline-hover': underline === 'hover' },
    ]"
    :href="disabled || !href ? undefined : href"
    :target="disabled || !href ? undefined : target"
    :rel="!disabled && href && target === '_blank' ? 'noopener noreferrer' : undefined"
    :aria-disabled="disabled || undefined"
    @click="handleClick"
  >
    <eb-icon v-if="icon" :name="icon" :size="14" style="margin-right: 4px;" />
    <span class="eb-link__inner"><slot /></span>
  </a>
</template>

<script setup>
/**
 * EbLink — 文字链接
 * underline 支持 always / hover / never 三种下划线策略
 */
import EbIcon from '../icon/index.vue'

const props = defineProps({
  type: {
    type: String,
    default: 'default',
    validator: (v) => ['primary', 'success', 'warning', 'info', 'danger', 'default'].includes(v),
  },
  underline: {
    type: String,
    default: 'always',
    validator: (v) => ['always', 'hover', 'never'].includes(v),
  },
  disabled: { type: Boolean, default: false },
  href: { type: String, default: '' },
  target: { type: String, default: '' },
  icon: { type: String, default: '' },
})

const emit = defineEmits(['click'])

function handleClick(e) {
  if (props.disabled) {
    e.preventDefault()
    return
  }
  emit('click', e)
}
</script>

<style src="./style.css"></style>
