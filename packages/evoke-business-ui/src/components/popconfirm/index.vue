<template>
  <PopoverRoot :open="currentOpen" :modal="false" @update:open="onRekaOpenChange">
    <PopoverTrigger as="div" as-child :disabled="disabled">
      <span ref="triggerSpanText" class="eb-popper-trigger" style="display: inline-flex" tabindex="-1">
        <slot v-if="$slots.reference" name="reference" />
        <slot v-else />
      </span>
    </PopoverTrigger>

    <PopoverPortal :disabled="!teleported">
      <PopoverContent
        :side="side"
        :align="align"
        :side-offset="12"
        class="eb-popper eb-popconfirm-popper"
        :style="{ zIndex }"
        @keydown="handleContentKeydown"
        @escape-key-down="handleEscapeKeyDown"
      >
        <div class="eb-popconfirm" role="alertdialog" :aria-label="title || undefined">
          <div class="eb-popconfirm__main">
            <EbIcon :name="iconName" class="eb-popconfirm__icon" :class="`is-${resolvedIconType}`" />
            <span class="eb-popconfirm__title">{{ title }}</span>
          </div>
          <div v-if="description" class="eb-popconfirm__description">{{ description }}</div>
          <div v-if="$slots.content" class="eb-popconfirm__content">
            <slot name="content" />
          </div>
          <div class="eb-popconfirm__action">
            <EbButton size="small" text type="default" @click="handleCancel">
              {{ cancelButtonText }}
            </EbButton>
            <EbButton
              ref="confirmBtnRef"
              size="small"
              :type="(confirmButtonType as any) || 'primary'"
              @click="handleConfirm"
            >
              {{ confirmButtonText }}
            </EbButton>
          </div>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { PopoverRoot, PopoverTrigger, PopoverPortal, PopoverContent } from 'reka-ui'
import EbButton from '../button/index.vue'
import EbIcon from '../icon/index.vue'
import { useLocale } from '../../composables/useLocale'
import { useZIndex } from '../../composables/useZIndex'

defineOptions({ name: 'EbPopconfirm' })

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    confirmButtonText?: string
    cancelButtonText?: string
    confirmButtonType?: string
    icon?: string
    iconType?: string
    type?: string
    placement?: string
    disabled?: boolean
    teleported?: boolean
    open?: boolean
    defaultOpen?: boolean
  }>(),
  {
    title: '',
    description: '',
    confirmButtonText: undefined,
    cancelButtonText: undefined,
    confirmButtonType: 'primary',
    icon: 'warning',
    iconType: 'warning',
    type: undefined,
    placement: 'top',
    disabled: false,
    teleported: true,
    open: undefined,
    defaultOpen: false,
  },
)

const emit = defineEmits<{
  confirm: []
  cancel: []
  'update:open': [value: boolean]
  'visible-change': [value: boolean]
}>()

const { t } = useLocale()
const { zIndex, next: nextZIndex } = useZIndex()

const innerOpen = ref(props.defaultOpen)
const currentOpen = computed(() => (props.open !== undefined ? props.open : innerOpen.value))

const confirmBtnRef = ref<any>(null)
const triggerSpanText = ref<HTMLElement | null>(null)

const iconName = computed(() => props.icon || 'warning')
const resolvedIconType = computed(() => props.type || props.iconType || 'warning')
const confirmButtonText = computed(() => props.confirmButtonText ?? t('popconfirm.confirmButtonText'))
const cancelButtonText = computed(() => props.cancelButtonText ?? t('popconfirm.cancelButtonText'))

const side = computed<'top' | 'right' | 'bottom' | 'left'>(() => {
  const s = (props.placement || 'top').split('-')[0]
  return (['top', 'right', 'bottom', 'left'].includes(s) ? s : 'top') as 'top' | 'right' | 'bottom' | 'left'
})
const align = computed<'start' | 'center' | 'end'>(() => {
  const a = (props.placement || 'top').split('-')[1]
  return (a === 'start' || a === 'end' ? a : 'center') as 'start' | 'center' | 'end'
})

function setOpen(value: boolean) {
  if (value && props.disabled) return
  const prev = currentOpen.value
  innerOpen.value = value
  if (prev !== value) {
    emit('update:open', value)
    emit('visible-change', value)
  }
}

function onRekaOpenChange(value: boolean) {
  setOpen(value)
}

function close() {
  setOpen(false)
}

function show() {
  if (props.disabled) return
  nextZIndex()
  setOpen(true)
}

function handleConfirm() {
  emit('confirm')
  close()
}

function handleCancel() {
  emit('cancel')
  close()
}

let focusTimer: ReturnType<typeof setTimeout> | null = null
function focusConfirmButton() {
  confirmBtnRef.value?.focus?.()
}

watch(currentOpen, (val) => {
  if (focusTimer) {
    clearTimeout(focusTimer)
    focusTimer = null
  }
  if (val) {
    nextZIndex()
    nextTick(() => nextTick(focusConfirmButton))
    focusTimer = setTimeout(focusConfirmButton, 30)
  } else {
    nextTick(() => {
      const active = document.activeElement
      if (!active || active === document.body) {
        const span = triggerSpanText.value
        span?.querySelector<HTMLElement>('button, [href], [tabindex]')?.focus?.()
      }
    })
  }
})

function handleContentKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  e.preventDefault()
  e.stopPropagation()
  close()
}

function handleEscapeKeyDown(e: KeyboardEvent) {
  e.preventDefault()
  e.stopPropagation()
  if (currentOpen.value) close()
}

onBeforeUnmount(() => {
  if (focusTimer) clearTimeout(focusTimer)
})

defineExpose({ close, hide: close, show, open: show })
</script>

<style src="./style.css"></style>
