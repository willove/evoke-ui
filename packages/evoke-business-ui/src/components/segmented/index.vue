<template>
  <ToggleGroupRoot
    ref="rootRef"
    type="single"
    class="eb-segmented"
    :class="[
      `eb-segmented--${size}`,
      `eb-segmented--shape-${shape}`,
      {
        'is-vertical': vertical,
        'is-block': block,
        'is-disabled': disabled,
        'is-label-vertical': labelPlacement === 'vertical',
      },
    ]"
    :model-value="rekaModelValue"
    :disabled="disabled"
    :orientation="vertical ? 'vertical' : 'horizontal'"
    :aria-orientation="vertical ? 'vertical' : 'horizontal'"
    @update:model-value="onToggleGroupUpdate"
    @keydown.capture="handleKeydown"
  >
    <div
      v-if="thumbVisible"
      class="eb-segmented__thumb"
      :class="{ 'is-animating': animating }"
      :style="thumbStyle"
      aria-hidden="true"
    />
    <div class="eb-segmented__items">
      <ToggleGroupItem
        v-for="(item, i) in normalized"
        :key="item.value ?? i"
        :value="item.value"
        :disabled="item.disabled || disabled"
        class="eb-segmented__item"
        :class="{ 'is-selected': isSelected(item), 'is-disabled': item.disabled || disabled }"
        :aria-pressed="isSelected(item)"
      >
        <EbIcon v-if="resolveIcon(item)" :name="resolveIcon(item)" :size="iconSize" />
        <span v-if="item.label !== undefined" class="eb-segmented__label">{{ item.label }}</span>
      </ToggleGroupItem>
    </div>
  </ToggleGroupRoot>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ToggleGroupRoot, ToggleGroupItem } from 'reka-ui'
import EbIcon from '../icon/index.vue'

defineOptions({ name: 'EbSegmented' })

interface NormalizedOption {
  label?: string
  value: string | number
  icon?: string | Record<string, unknown> | (() => unknown)
  disabled?: boolean
}

const EMPTY_TOGGLE_VALUE = '__eb_segmented_empty__'

const props = withDefaults(
  defineProps<{
    modelValue?: string | number
    options?: Array<string | number | Record<string, any>>
    size?: 'large' | 'middle' | 'small'
    shape?: 'default' | 'round'
    vertical?: boolean
    labelPlacement?: 'horizontal' | 'vertical'
    disabled?: boolean
    block?: boolean
  }>(),
  {
    modelValue: undefined,
    options: () => [],
    size: 'middle',
    shape: 'default',
    vertical: false,
    labelPlacement: 'horizontal',
    disabled: false,
    block: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
  change: [value: string | number]
}>()

const innerValue = ref<string | number | undefined>(props.modelValue)
const currentValue = computed(() =>
  props.modelValue !== undefined ? props.modelValue : innerValue.value,
)
const rekaModelValue = computed(() => currentValue.value ?? EMPTY_TOGGLE_VALUE)

const rootRef = ref<HTMLElement | null>(null)
const thumbLeft = ref(0)
const thumbWidth = ref(0)
const thumbTop = ref(0)
const thumbHeight = ref(0)
const animating = ref(false)

const thumbVisible = computed(() =>
  props.vertical ? thumbHeight.value > 0 : thumbWidth.value > 0,
)

const thumbStyle = computed(() => {
  if (props.vertical) {
    return { top: `${thumbTop.value}px`, height: `${thumbHeight.value}px` }
  }
  return { left: `${thumbLeft.value}px`, width: `${thumbWidth.value}px` }
})

const iconSize = computed(() => (props.size === 'large' ? 18 : props.size === 'small' ? 12 : 14))

const normalized = computed<NormalizedOption[]>(() =>
  props.options.map((opt) => {
    if (typeof opt === 'string' || typeof opt === 'number') {
      return { label: String(opt), value: opt }
    }
    return {
      label: opt.label,
      value: opt.value,
      icon: opt.icon,
      disabled: opt.disabled,
    }
  }),
)

function isSelected(item: NormalizedOption) {
  return currentValue.value !== undefined && item.value === currentValue.value
}

function resolveIcon(item: NormalizedOption) {
  const icon = item.icon
  if (!icon) return ''
  return typeof icon === 'string' ? icon : ''
}

function commitValue(value: string | number) {
  if (props.disabled || value === undefined) return
  if (value === currentValue.value) return
  innerValue.value = value
  emit('update:modelValue', value)
  emit('change', value)
}

function onToggleGroupUpdate(value: unknown) {
  if (value === undefined || value === null || value === EMPTY_TOGGLE_VALUE || Array.isArray(value)) return
  if (typeof value === 'string' || typeof value === 'number') commitValue(value)
}

function getItemElements(): HTMLElement[] {
  const rootEl = (rootRef.value as unknown as { $el?: HTMLElement })?.$el ?? (rootRef.value as unknown as HTMLElement)
  if (!rootEl?.querySelectorAll) return []
  return Array.from(rootEl.querySelectorAll<HTMLElement>('.eb-segmented__item'))
}

function handleKeydown(e: KeyboardEvent) {
  if (props.disabled) return
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(e.key)) return
  const enabled = normalized.value.filter((it) => !it.disabled)
  if (!enabled.length) return
  e.preventDefault()
  e.stopPropagation()

  const curIdx = enabled.findIndex((it) => it.value === currentValue.value)
  let nextIdx = Math.max(curIdx, 0)
  if (e.key === 'Home') nextIdx = 0
  else if (e.key === 'End') nextIdx = enabled.length - 1
  else {
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown'
    nextIdx = (Math.max(curIdx, 0) + (forward ? 1 : -1) + enabled.length) % enabled.length
  }
  const target = enabled[nextIdx]
  commitValue(target.value)
  const allItems = getItemElements()
  const domIdx = normalized.value.findIndex((it) => it.value === target.value)
  allItems[domIdx]?.focus?.()
}

function updateThumb() {
  const items = getItemElements()
  const idx = normalized.value.findIndex((it) => isSelected(it))
  const el = idx >= 0 ? items[idx] : null
  animating.value = false
  if (!el) {
    thumbWidth.value = 0
    thumbHeight.value = 0
    return
  }
  if (props.vertical) {
    thumbTop.value = el.offsetTop
    thumbHeight.value = el.offsetHeight
  } else {
    thumbLeft.value = el.offsetLeft
    thumbWidth.value = el.offsetWidth
  }
}

watch(
  () => currentValue.value,
  () => {
    const items = getItemElements()
    const idx = normalized.value.findIndex((it) => isSelected(it))
    const el = idx >= 0 ? items[idx] : null
    if (!el) {
      updateThumb()
      return
    }
    animating.value = true
    if (props.vertical) {
      thumbTop.value = el.offsetTop
      thumbHeight.value = el.offsetHeight
    } else {
      thumbLeft.value = el.offsetLeft
      thumbWidth.value = el.offsetWidth
    }
  },
)

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  nextTick(updateThumb)
  const rootEl = (rootRef.value as unknown as { $el?: HTMLElement })?.$el ?? (rootRef.value as unknown as HTMLElement)
  if (rootEl && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => updateThumb())
    resizeObserver.observe(rootEl)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})

defineExpose({ updateThumb })
</script>

<style src="./style.css"></style>
