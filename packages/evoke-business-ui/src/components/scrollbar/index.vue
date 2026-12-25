<template>
  <div class="eb-scrollbar" :data-state="native ? 'native' : 'default'">
    <div
      ref="wrapRef"
      class="eb-scrollbar__wrap"
      :class="[{ 'eb-scrollbar__wrap--hidden-default': native }, wrapClass]"
      :style="wrapStyleComputed"
      tabindex="0"
      @scroll="handleScroll"
    >
      <component :is="tag" class="eb-scrollbar__view" :class="viewClass" :style="viewStyle">
        <slot />
      </component>
    </div>
    <!-- 自绘滚动条（native 时隐藏，走系统滚动条样式；对应轴向无溢出时不显示，避免 hover 出现"假滚动条"） -->
    <template v-if="!native">
      <div v-show="hasHorizontalScroll" class="eb-scrollbar__bar is-horizontal" :class="{ 'is-always': always }" aria-hidden="true">
        <div
          class="eb-scrollbar__thumb"
          :style="thumbStyleX"
          @mousedown="startThumbDrag('horizontal', $event)"
        />
      </div>
      <div v-show="hasVerticalScroll" class="eb-scrollbar__bar is-vertical" :class="{ 'is-always': always }" aria-hidden="true">
        <div
          class="eb-scrollbar__thumb"
          :style="thumbStyleY"
          @mousedown="startThumbDrag('vertical', $event)"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
/**
 * EbScrollbar — 滚动条
 * 自绘双向 thumb（滚动比例换算 + 拖拽）；native 时走系统滚动条
 */
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'

const props = defineProps({
  height: { type: [String, Number], default: undefined },
  maxHeight: { type: [String, Number], default: undefined },
  native: { type: Boolean, default: false },
  wrapClass: { type: [String, Array, Object], default: '' },
  wrapStyle: { type: [String, Object], default: undefined },
  viewClass: { type: [String, Array, Object], default: '' },
  viewStyle: { type: [String, Object], default: undefined },
  tag: { type: String, default: 'div' },
  always: { type: Boolean, default: false },
  minSize: { type: Number, default: 20 },
})

const emit = defineEmits(['scroll'])

const wrapRef = ref(null)
const scrollTop = ref(0)
const scrollLeft = ref(0)
const scrollHeight = ref(0)
const scrollWidth = ref(0)
const clientHeight = ref(0)
const clientWidth = ref(0)

const px = (v) => (typeof v === 'number' ? `${v}px` : v)

const wrapStyleComputed = computed(() => {
  const style = { ...(typeof props.wrapStyle === 'object' && props.wrapStyle ? props.wrapStyle : {}) }
  if (props.height) style.height = px(props.height)
  if (props.maxHeight) style.maxHeight = px(props.maxHeight)
  return typeof props.wrapStyle === 'string' && props.wrapStyle ? [props.wrapStyle, style] : style
})

// ─── 滚动状态采集 ───
function updateMetrics() {
  const el = wrapRef.value
  if (!el) return
  scrollTop.value = el.scrollTop
  scrollLeft.value = el.scrollLeft
  clientHeight.value = el.clientHeight
  clientWidth.value = el.clientWidth
  scrollHeight.value = el.scrollHeight
  scrollWidth.value = el.scrollWidth
}

function handleScroll() {
  const el = wrapRef.value
  if (!el) return
  updateMetrics()
  emit('scroll', {
    scrollTop: el.scrollTop,
    scrollLeft: el.scrollLeft,
  })
}

// ─── 溢出判定（无溢出的轴向不渲染自绘滚动条） ───
const hasVerticalScroll = computed(() => scrollHeight.value > clientHeight.value)
const hasHorizontalScroll = computed(() => scrollWidth.value > clientWidth.value)

// ─── thumb 几何 ───
const thumbStyleY = computed(() => {
  const track = clientHeight.value || 1
  const content = scrollHeight.value || track
  const h = Math.max((track / content) * track, props.minSize)
  const maxScroll = content - track
  const y = maxScroll > 0 ? (scrollTop.value / maxScroll) * (track - h) : 0
  return { height: `${h}px`, transform: `translateY(${y}px)` }
})
const thumbStyleX = computed(() => {
  const track = clientWidth.value || 1
  const content = scrollWidth.value || track
  const w = Math.max((track / content) * track, props.minSize)
  const maxScroll = content - track
  const x = maxScroll > 0 ? (scrollLeft.value / maxScroll) * (track - w) : 0
  return { width: `${w}px`, transform: `translateX(${x}px)` }
})

function update() {
  updateMetrics()
}

// ─── 自绘 thumb 拖拽 ───
let stopThumbDrag = null

function startThumbDrag(axis, e) {
  const el = wrapRef.value
  if (!el || e.button !== 0) return
  e.preventDefault()
  e.stopPropagation()
  stopThumbDrag?.()

  const startPos = axis === 'vertical' ? e.clientY : e.clientX
  const startScroll = axis === 'vertical' ? el.scrollTop : el.scrollLeft
  const track = axis === 'vertical' ? el.clientHeight : el.clientWidth
  const content = axis === 'vertical' ? el.scrollHeight : el.scrollWidth
  const thumbSize = Math.max((track / (content || 1)) * track, props.minSize)
  const trackRange = Math.max(1, track - thumbSize)
  const maxScroll = Math.max(0, content - track)

  const onMove = (ev) => {
    const pos = axis === 'vertical' ? ev.clientY : ev.clientX
    const nextScroll = startScroll + ((pos - startPos) / trackRange) * maxScroll
    if (axis === 'vertical') el.scrollTop = nextScroll
    else el.scrollLeft = nextScroll
    updateMetrics()
  }
  const cleanup = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    stopThumbDrag = null
  }
  const onUp = () => cleanup()

  stopThumbDrag = cleanup
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

// ─── 实例方法 ───
function scrollTo(options) {
  wrapRef.value?.scrollTo?.(options)
}
function setScrollTop(value) {
  if (!wrapRef.value) return
  wrapRef.value.scrollTop = value
  updateMetrics()
}
function setScrollLeft(value) {
  if (!wrapRef.value) return
  wrapRef.value.scrollLeft = value
  updateMetrics()
}

// resize 后重算 thumb（原生 resize 事件即可覆盖绝大多数场景）
let resizeObserver = null
onMounted(() => {
  nextTick(update)
  const el = wrapRef.value
  if (el && !props.native && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(update)
    resizeObserver.observe(el)
  }
})
watch(
  () => [props.native, props.height, props.maxHeight],
  () => nextTick(update),
)
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  stopThumbDrag?.()
})

defineExpose({ scrollTo, setScrollTop, setScrollLeft, update, wrapRef })
</script>

<style src="./style.css"></style>
