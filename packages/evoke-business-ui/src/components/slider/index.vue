<template>
  <SliderRoot
    ref="sliderRootRef"
    as="div"
    class="eb-slider"
    :class="{ 'is-vertical': vertical, 'is-dragging': draggingIndex !== -1, 'eb-slider--with-input': showInput && !range && !vertical }"
    :model-value="rekaModelValue"
    :min="min"
    :max="max"
    :step="step"
    :disabled="isDisabled"
    :orientation="vertical ? 'vertical' : 'horizontal'"
    thumb-alignment="overflow"
    :aria-label="label || ariaLabel || undefined"
    @update:model-value="handleRekaUpdate"
    @value-commit="handleRekaCommit"
  >
    <!-- 数值输入（仅水平单值模式） -->
    <eb-input-number
      v-if="showInput && !range && !vertical"
      class="eb-slider__input"
      :model-value="firstValue"
      :step="step"
      :min="min"
      :max="max"
      :disabled="isDisabled"
      :controls="showInputControls"
      :size="inputSize === 'default' ? 'default' : inputSize"
      @pointerdown.stop
      @change="commitSingle"
    />

    <SliderTrack
      ref="runwayRef"
      as="div"
      class="eb-slider__runway"
      :class="{ 'show-input': showInput && !range && !vertical, 'is-disabled': isDisabled }"
      :style="runwayStyle"
      @pointerdown.stop
      @mousedown="handleRunwayMousedown"
    >
      <SliderRange as="div" class="eb-slider__bar" :style="barCssVars" />
      <!-- 步进挡点 -->
      <template v-if="showStops">
        <div
          v-for="stop in stops"
          :key="stop"
          class="eb-slider__stop"
          :style="stopStyle(stop)"
        />
      </template>
      <!-- marks -->
      <div v-if="hasMarks" class="eb-slider__marks">
        <div
          v-for="(mk, key) in marksList"
          :key="key"
          class="eb-slider__mark"
          :style="markPositionStyle(mk.value)"
        >
          <span class="eb-slider__mark-text" :style="mk.style">{{ mk.label }}</span>
        </div>
      </div>
      <!-- 拖拽手柄（Reka SliderThumb） -->
      <SliderThumb
        v-for="(btn, bi) in thumbValues"
        :key="bi"
        as="div"
        class="eb-slider__button-wrapper"
        :class="{ 'is-dragging': draggingIndex === bi, hovering: hoveringIndex === bi }"
        :style="thumbCssVars(bi)"
        v-thumb-position="{ pct: percentOf(thumbValues[bi]) }"
        :aria-valuenow="btn"
        :aria-valuemin="min"
        :aria-valuemax="max"
        :aria-orientation="vertical ? 'vertical' : 'horizontal'"
        :tabindex="isDisabled ? -1 : 0"
        @pointerdown.stop
        @mousedown="startDrag(bi, $event)"
        @mouseenter="hoveringIndex = bi"
        @mouseleave="hoveringIndex = -1"
        @focus="activeIndex = bi"
        @blur="handleThumbBlur"
        @keydown.stop="handleKeydown(bi, $event)"
      >
        <div v-if="tooltipVisibleFor(bi)" class="eb-slider__tooltip">
          <span class="eb-slider__tooltip-text">{{ formatTooltipValue(btn) }}</span>
        </div>
        <div class="eb-slider__button" />
      </SliderThumb>
    </SliderTrack>
  </SliderRoot>
</template>

<script setup>
/**
 * EbSlider — 滑块（Reka SliderRoot/SliderTrack/SliderRange/SliderThumb + 上游外观与交互）
 * 单值/区间双手柄、垂直模式、步进吸附、marks/show-stops、format-tooltip、show-input
 * 拖拽用 window 级 pointer 监听（mousedown/mousemove/mouseup，兼容 jsdom 与 Electron）
 */
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { SliderRoot, SliderTrack, SliderRange, SliderThumb } from 'reka-ui'
import EbInputNumber from '../input-number/index.vue'
import { useFormItem, triggerFormValidate } from '../../composables/useFormItem'

defineOptions({ name: 'EbSlider' })

const props = defineProps({
  modelValue: { type: [Number, Array], default: 0 },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  range: { type: Boolean, default: false },
  vertical: { type: Boolean, default: false },
  height: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: '' },
  showTooltip: { type: Boolean, default: true },
  formatTooltip: { type: Function, default: undefined },
  showInput: { type: Boolean, default: false },
  showInputControls: { type: Boolean, default: true },
  inputSize: { type: String, default: 'small' },
  showStops: { type: Boolean, default: false },
  marks: { type: Object, default: null },
  label: { type: String, default: '' },
  ariaLabel: { type: String, default: '' },
  debounce: { type: Number, default: 300 },
  validateEvent: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'input', 'change'])

const sliderRootRef = ref(null)
const runwayRef = ref(null)
const draggingIndex = ref(-1)
const hoveringIndex = ref(-1)
const activeIndex = ref(0)

const { formItem, disabled: formDisabled } = useFormItem({
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
})
const isDisabled = computed(() => props.disabled || formDisabled.value)

function resolveEl(r) {
  if (!r) return null
  if (r instanceof Element) return r
  if (r.$el instanceof Element) return r.$el
  return null
}

// 内部受控值（range 时 [first, second]）
const firstValue = ref(props.range ? (props.modelValue?.[0] ?? props.min) : (props.modelValue ?? props.min))
const secondValue = ref(props.range ? (props.modelValue?.[1] ?? props.max) : props.max)

watch(
  () => props.modelValue,
  (val) => {
    if (draggingIndex.value !== -1) return
    if (props.range) {
      firstValue.value = val?.[0] ?? props.min
      secondValue.value = val?.[1] ?? props.max
    } else {
      firstValue.value = typeof val === 'number' ? val : props.min
    }
  },
)

const thumbValues = computed(() => (props.range ? [firstValue.value, secondValue.value] : [firstValue.value]))
const rekaModelValue = computed(() => [firstValue.value, ...(props.range ? [secondValue.value] : [])])

// ─── 位置计算 ───
function percentOf(value) {
  const span = props.max - props.min
  if (span <= 0) return 0
  return ((value - props.min) / span) * 100
}

const barCssVars = computed(() => {
  const start = props.range ? percentOf(firstValue.value) : 0
  const end = props.range ? percentOf(secondValue.value) : percentOf(firstValue.value)
  const size = Math.max(0, end - start)
  return props.vertical
    ? { bottom: `${start}%`, height: `${size}%`, '--eb-slider-bar-start': `${start}%`, '--eb-slider-bar-size': `${size}%` }
    : { left: `${start}%`, width: `${size}%`, '--eb-slider-bar-start': `${start}%`, '--eb-slider-bar-size': `${size}%` }
})

function thumbCssVars(index) {
  return { '--eb-slider-thumb-pct': `${percentOf(thumbValues.value[index])}%` }
}

// Reka 会写入 bottom: calc(...) 内联定位；在 patch 后覆写为百分比以保持上游 style 契约
function applyThumbPosition(el, styleObj) {
  if (props.vertical) el.style.bottom = `${styleObj.pct}%`
  else el.style.left = `${styleObj.pct}%`
}
const vThumbPosition = {
  mounted(el, binding) { applyThumbPosition(el, binding.value) },
  updated(el, binding) { applyThumbPosition(el, binding.value) },
}

const runwayStyle = computed(() => (props.vertical && props.height ? { height: props.height } : {}))

function stopStyle(stop) {
  const p = percentOf(stop)
  return props.vertical ? { bottom: `${p}%` } : { left: `${p}%` }
}

const stops = computed(() => {
  if (props.step <= 0) return []
  const list = []
  for (let v = props.min + props.step; v < props.max; v += props.step) list.push(v)
  return list
})

const hasMarks = computed(() => !!props.marks && Object.keys(props.marks).length > 0)
const marksList = computed(() =>
  Object.entries(props.marks ?? {}).map(([key, val]) => ({
    value: Number(key),
    label: typeof val === 'object' ? (val.label ?? key) : val,
    style: typeof val === 'object' ? val.style : undefined,
  })),
)
function markPositionStyle(value) {
  const p = percentOf(value)
  return props.vertical ? { bottom: `${p}%` } : { left: `${p}%` }
}

// ─── 值换算与提交 ───
function snap(value) {
  const snapped = Math.round((value - props.min) / props.step) * props.step + props.min
  const fixed = Number(snapped.toFixed(6))
  return Math.min(props.max, Math.max(props.min, fixed))
}

function eventToValue(e) {
  const rect = resolveEl(runwayRef.value)?.getBoundingClientRect()
  if (!rect) return null
  let percent
  if (props.vertical) {
    percent = (rect.bottom - e.clientY) / (rect.height || 1)
  } else {
    percent = (e.clientX - rect.left) / (rect.width || 1)
  }
  return snap(props.min + Math.min(1, Math.max(0, percent)) * (props.max - props.min))
}

function setThumb(index, value) {
  if (props.range) {
    if (index === 0) firstValue.value = Math.min(value, secondValue.value)
    else secondValue.value = Math.max(value, firstValue.value)
  } else {
    firstValue.value = value
  }
}

function commit() {
  const next = props.range
    ? [firstValue.value, secondValue.value]
    : firstValue.value
  emit('update:modelValue', next)
  emit('change', next)
  if (props.validateEvent) triggerFormValidate(formItem, 'change')
}

function emitInput() {
  emit('input', props.range ? [firstValue.value, secondValue.value] : firstValue.value)
}

// ─── Reka 原语主动更新（如外部键盘/指针回调）收口 ───
function handleRekaUpdate(arr) {
  if (!Array.isArray(arr) || !arr.length || arr.some((v) => typeof v !== 'number' || Number.isNaN(v))) return
  if (props.range) {
    firstValue.value = arr[0] ?? props.min
    secondValue.value = arr[1] ?? props.max
  } else {
    firstValue.value = arr[0]
  }
  const next = props.range ? [firstValue.value, secondValue.value] : firstValue.value
  emit('update:modelValue', next)
  emit('input', next)
}

function handleRekaCommit(arr) {
  if (!Array.isArray(arr) || !arr.length || arr.some((v) => typeof v !== 'number' || Number.isNaN(v))) return
  const next = props.range ? [arr[0], arr[1]] : arr[0]
  emit('change', next)
  if (props.validateEvent) triggerFormValidate(formItem, 'change')
}

// ─── 交互 ───
function handleRunwayMousedown(e) {
  if (isDisabled.value || e.button !== 0) return
  const value = eventToValue(e)
  if (value === null) return
  let index = 0
  if (props.range) {
    const d0 = Math.abs(value - firstValue.value)
    const d1 = Math.abs(value - secondValue.value)
    index = d0 <= d1 ? 0 : 1
  }
  setThumb(index, value)
  activeIndex.value = index
  commit()
  emitInput()
  startDrag(index, e)
}

let onMove = null
let onUp = null

function startDrag(index, e) {
  if (isDisabled.value) return
  e.stopPropagation()
  draggingIndex.value = index
  activeIndex.value = index
  e.preventDefault()

  onMove = (ev) => {
    const value = eventToValue(ev)
    if (value === null) return
    setThumb(draggingIndex.value, value)
    emitInput()
  }
  onUp = () => {
    commit()
    draggingIndex.value = -1
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
    onMove = onUp = null
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}
onBeforeUnmount(() => {
  onMove && window.removeEventListener('mousemove', onMove)
  onUp && window.removeEventListener('mouseup', onUp)
})

function handleKeydown(index, e) {
  if (isDisabled.value) return
  let delta = 0
  const big = (props.max - props.min) / 10
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      delta = props.step
      break
    case 'ArrowLeft':
    case 'ArrowDown':
      delta = -props.step
      break
    case 'PageUp':
      delta = big
      break
    case 'PageDown':
      delta = -big
      break
    case 'Home':
      setThumb(index, props.min)
      commit()
      emitInput()
      e.preventDefault()
      return
    case 'End':
      setThumb(index, props.max)
      commit()
      emitInput()
      e.preventDefault()
      return
    default:
      return
  }
  e.preventDefault()
  setThumb(index, snap(thumbValues.value[index] + delta))
  commit()
  emitInput()
}

function commitSingle(val) {
  const num = typeof val === 'object' && val !== null && 'value' in val ? Number(val.value) : Number(val)
  if (num === undefined || Number.isNaN(num)) return
  setThumb(0, snap(num))
  commit()
  emitInput()
}

function handleThumbBlur() {
  if (props.validateEvent) triggerFormValidate(formItem, 'blur')
}

function tooltipVisibleFor(index) {
  if (!props.showTooltip) return false
  return draggingIndex.value === index || hoveringIndex.value === index
}
function formatTooltipValue(value) {
  return props.formatTooltip ? props.formatTooltip(value) : String(value)
}

function focus() {
  resolveEl(sliderRootRef.value)
    ?.querySelectorAll('.eb-slider__button-wrapper')
    ?.[activeIndex.value]?.focus?.()
}
function blur() {
  resolveEl(sliderRootRef.value)
    ?.querySelectorAll('.eb-slider__button-wrapper')
    ?.[activeIndex.value]?.blur?.()
}

defineExpose({ focus, blur })
</script>

<style src="./style.css"></style>
