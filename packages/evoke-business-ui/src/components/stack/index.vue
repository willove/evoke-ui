<template>
  <div
    ref="rootRef"
    class="eb-stack"
    :class="[`eb-stack--${variant}`, `eb-stack--dir-${direction}`]"
    :style="containerStyle"
    role="group"
    @pointerenter="onStackEnter"
    @pointerleave="onStackLeave"
  >
    <div class="eb-stack__inner">
      <div
        v-for="(item, index) in items"
        :key="item._key"
        class="eb-stack__item"
        :class="{
          'is-top': index === 0,
          'is-actionable': isInteractive(index),
          'is-peeled': hoverPeel && peelIndex === index,
          'is-above-peeled': hoverPeel && peelIndex !== null && index < peelIndex,
          'is-leaving': leavingKey === item._key,
          'is-leaving-active': leavingActiveKey === item._key,
          'is-entering': enteringKey === item._key,
        }"
        :style="getItemStyle(index)"
        role="button"
        :tabindex="isInteractive(index) ? 0 : -1"
        :aria-hidden="isInteractive(index) ? undefined : 'true'"
        @click="handleClick(index)"
        @keydown="handleKeydown($event, index)"
        @mouseenter="hoverEnter(index)"
        @mouseleave="hoverLeave(index)"
      >
        <slot name="item" :item="item.data" :index="index">
          <template v-if="variant === 'circular'">
            <div
              class="eb-stack__circle"
              :style="{
                width: `${size}px`,
                height: `${size}px`,
                '--eb-stack-card-scale': getCardScale(index),
                '--eb-stack-text-size': `${Math.max(12, Math.round(size / 2.4))}px`,
              }"
            >
              <img
                v-if="typeof item.data === 'object' && item.data?.src"
                :src="item.data.src"
                :alt="getItemProp(item.data, 'alt', '')"
              />
              <span v-else class="eb-stack__text">{{ item.data }}</span>
            </div>
          </template>
          <template v-else>
            <div class="eb-stack__card" :style="{ '--eb-stack-card-scale': getCardScale(index) }">
              <slot name="card" :item="item.data" :index="index">
                <span>{{ item.data }}</span>
              </slot>
            </div>
          </template>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * EbStack — 堆叠卡片
 * 八方向堆叠 + hover 揭开（peel）+ 顶卡 cycle/remove；
 * emits: cycle/remove/promote；expose: items/cycle/remove/promoteToTop。
 * 占位等于这摞卡片的可见范围；点击后离开的卡片会越出这个范围，外层会裁切时用 padding 留出位置。
 * 顶卡可聚焦，Enter / 空格等同点击。
 */
import { ref, computed, nextTick, onBeforeUnmount, watch } from 'vue'

const DIRECTION_AXIS = {
  top: { mainSignX: 0, mainSignY: -1, flyOutX: 0, flyOutY: -24, enterX: 0, enterY: 12, rotateSign: 1 },
  bottom: { mainSignX: 0, mainSignY: 1, flyOutX: 0, flyOutY: 24, enterX: 0, enterY: -12, rotateSign: -1 },
  left: { mainSignX: -1, mainSignY: 0, flyOutX: -24, flyOutY: 0, enterX: 12, enterY: 0, rotateSign: -1 },
  right: { mainSignX: 1, mainSignY: 0, flyOutX: 24, flyOutY: 0, enterX: -12, enterY: 0, rotateSign: 1 },
  'top-left': { mainSignX: -1, mainSignY: -1, flyOutX: -24, flyOutY: -24, enterX: 12, enterY: 12, rotateSign: 1 },
  'top-right': { mainSignX: 1, mainSignY: -1, flyOutX: 24, flyOutY: -24, enterX: -12, enterY: 12, rotateSign: 1 },
  'bottom-left': { mainSignX: -1, mainSignY: 1, flyOutX: -24, flyOutY: 24, enterX: 12, enterY: -12, rotateSign: -1 },
  'bottom-right': { mainSignX: 1, mainSignY: 1, flyOutX: 24, flyOutY: 24, enterX: -12, enterY: -12, rotateSign: -1 },
}

const props = defineProps({
  items: { type: Array, default: () => [] },
  variant: {
    type: String,
    default: 'card',
    validator: (v) => ['card', 'circular'].includes(v),
  },
  direction: {
    type: String,
    default: 'bottom',
    validator: (v) =>
      [
        'top', 'bottom', 'left', 'right',
        'top-left', 'top-right', 'bottom-left', 'bottom-right',
      ].includes(v),
  },
  clickMode: {
    type: String,
    default: 'cycle',
    validator: (v) => ['cycle', 'remove'].includes(v),
  },
  hoverPeel: { type: Boolean, default: false },
  scaleStep: { type: Number, default: 0.06 },
  offset: { type: Number, default: undefined },
  /** circular 的直径（px） */
  size: { type: Number, default: 40 },
  /** card 的宽、高（px）；插槽内容铺满这个尺寸 */
  width: { type: Number, default: 220 },
  height: { type: Number, default: 100 },
  /** 这摞卡片四周的留白（px）：外层会裁切时，给离开的卡片留出路径 */
  padding: { type: Number, default: 0 },
  /** 离开与进入的卡片旋转的度数，0 表示不旋转 */
  rotate: { type: Number, default: 0 },
  duration: { type: Number, default: 450 },
})

const emit = defineEmits(['cycle', 'remove', 'promote'])

const rootRef = ref(null)

const items = ref(
  props.items.map((data, index) => ({
    _key: `stack-${index}-${Math.random().toString(36).slice(2, 8)}`,
    data,
    originalIndex: index,
  })),
)

watch(
  () => props.items,
  (val) => {
    // 外部整体替换 items 时同步（引用变化才同步，避免打断动画）
    if (val && val !== propsRefValue) {
      propsRefValue = val
      items.value = val.map((data, index) => ({
        _key: `stack-${index}-${Math.random().toString(36).slice(2, 8)}`,
        data,
        originalIndex: index,
      }))
    }
  },
)
let propsRefValue = props.items

const leavingKey = ref(null)
const leavingActiveKey = ref(null)
const enteringKey = ref(null)
const peelIndex = ref(null)
const peelLocked = ref(false)
const reentryAllowed = ref(false)
let hoverRafId = null
let cycleTimer = null

const effectiveOffset = computed(() => {
  if (props.offset != null) return props.offset
  return props.variant === 'circular' ? Math.round(props.size * 0.55) : 12
})

const totalItems = computed(() => items.value.length)
const axis = computed(() => DIRECTION_AXIS[props.direction] || DIRECTION_AXIS.bottom)

/** 这摞卡片沿堆叠方向摊开的距离：顶卡在最前，其余每张退后一个 offset */
const stackSpan = computed(() => Math.max(0, totalItems.value - 1) * effectiveOffset.value)

const containerSize = computed(() => {
  const a = axis.value
  const pad = props.padding * 2
  const w = (props.variant === 'circular' ? props.size : props.width) + pad
  const h = (props.variant === 'circular' ? props.size : props.height) + pad
  return {
    w: w + (a.mainSignX !== 0 ? stackSpan.value : 0),
    h: h + (a.mainSignY !== 0 ? stackSpan.value : 0),
  }
})

const containerStyle = computed(() => {
  const moveDur = `${props.duration}ms`
  const leaveDur = `${Math.round(props.duration * 0.6)}ms`
  const enterDur = `${Math.round(props.duration * 0.7)}ms`
  const a = axis.value
  return {
    width: `${containerSize.value.w}px`,
    height: `${containerSize.value.h}px`,
    '--eb-stack-duration': moveDur,
    '--eb-stack-duration-leave': leaveDur,
    '--eb-stack-duration-enter': enterDur,
    '--eb-stack-fly-x': `${a.flyOutX}px`,
    '--eb-stack-fly-y': `${a.flyOutY}px`,
    '--eb-stack-enter-x': `${a.enterX}px`,
    '--eb-stack-enter-y': `${a.enterY}px`,
    '--eb-stack-rotate': `${a.rotateSign * props.rotate}deg`,
    '--eb-stack-peel-x': `${a.mainSignX * 24}px`,
    '--eb-stack-peel-y': `${a.mainSignY * 24}px`,
  }
})

function getCardScale(index) {
  return 1 - index * props.scaleStep
}

function getItemProp(item, prop, fallback) {
  if (item && typeof item === 'object' && prop in item) return item[prop]
  return fallback ?? item
}

/** 顶卡始终可操作；开了 hover 揭开时，压在下面的卡片也能被提上来 */
function isInteractive(index) {
  return index === 0 || props.hoverPeel
}

function getItemStyle(index) {
  const offset = effectiveOffset.value
  const a = axis.value
  const span = stackSpan.value

  // 顶卡落在堆叠方向的最前（朝右、朝下时即最右、最下），其余卡片依次退后
  const baseTop = a.mainSignY === 1 ? span : 0
  const baseLeft = a.mainSignX === 1 ? span : 0

  const peeled = props.hoverPeel && peelIndex.value === index

  return {
    position: 'absolute',
    top: `${props.padding + baseTop - index * offset * a.mainSignY}px`,
    left: `${props.padding + baseLeft - index * offset * a.mainSignX}px`,
    width: `${props.variant === 'circular' ? props.size : props.width}px`,
    height: `${props.variant === 'circular' ? props.size : props.height}px`,
    zIndex: peeled ? totalItems.value + 1 : totalItems.value - index,
    '--eb-stack-item-shadow': index === 0 ? 'var(--eb-shadow-2)' : 'var(--eb-shadow-1)',
  }
}

function handleClick(index) {
  if (props.hoverPeel && index > 0 && !leavingKey.value) {
    promoteToTop(index)
    return
  }
  if (index === 0) {
    if (props.clickMode === 'remove') remove()
    else cycle()
  }
}

function handleKeydown(event, index) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  handleClick(index)
  // 顶卡被换掉或移除后，焦点交给新的顶卡，不至于掉回页面
  refocusTop(Math.round(props.duration * 0.6) + 40)
}

function refocusTop(delay) {
  setTimeout(() => {
    // 焦点还在堆里，或已经落到页面别处，都不接管
    const active = document.activeElement
    const root = rootRef.value
    if (!root || root.contains(active) || (active !== document.body && active?.isConnected)) return
    const top = root.querySelector('.eb-stack__item.is-top')
    if (top) top.focus({ preventScroll: true })
  }, delay)
}

function schedulePeel(index) {
  if (hoverRafId !== null) cancelAnimationFrame(hoverRafId)
  hoverRafId = requestAnimationFrame(() => {
    hoverRafId = null
    peelIndex.value = index
  })
}

function hoverEnter(index) {
  if (!props.hoverPeel) return
  if (peelLocked.value) return
  if (!reentryAllowed.value) return
  if (index === 0) {
    schedulePeel(null)
    return
  }
  schedulePeel(index)
}

function hoverLeave(index) {
  if (!props.hoverPeel) return
  if (peelLocked.value) return
  if (peelIndex.value === index) {
    schedulePeel(null)
  }
}

function onStackEnter() {
  reentryAllowed.value = true
}

function onStackLeave() {
  reentryAllowed.value = false
  schedulePeel(null)
}

function promoteToTop(index) {
  if (index <= 0 || index >= items.value.length) return
  const target = items.value[index]
  const oldTop = items.value[0]
  emit('promote', target.data, oldTop.data, target.originalIndex)

  peelLocked.value = true
  reentryAllowed.value = false

  const arr = [...items.value]
  arr.splice(index, 1)
  arr.unshift(target)
  items.value = arr
  if (hoverRafId !== null) cancelAnimationFrame(hoverRafId)
  peelIndex.value = null

  setTimeout(() => {
    peelLocked.value = false
  }, Math.round(props.duration))
}

function cycle() {
  if (items.value.length <= 1 || leavingKey.value) return
  const top = items.value[0]
  emit('cycle', top.data, items.value[1].data, top.originalIndex)

  peelLocked.value = true
  reentryAllowed.value = false
  leavingKey.value = top._key
  nextTick(() => {
    leavingActiveKey.value = top._key
  })
  const leaveDur = Math.round(props.duration * 0.6)
  if (cycleTimer) clearTimeout(cycleTimer)
  cycleTimer = setTimeout(() => {
    if (items.value[0]?._key === top._key) {
      items.value = [
        ...items.value.slice(1),
        { ...top, _key: `stack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ]
      enteringKey.value = items.value[items.value.length - 1]._key
      const enterDur = Math.round(props.duration * 0.7)
      setTimeout(() => {
        if (enteringKey.value === items.value[items.value.length - 1]?._key) {
          enteringKey.value = null
        }
        leavingKey.value = null
        leavingActiveKey.value = null
        peelLocked.value = false
      }, enterDur)
    }
  }, leaveDur)
}

function remove() {
  if (items.value.length <= 0 || leavingKey.value) return
  const top = items.value[0]
  emit('remove', top.data, top.originalIndex)

  peelLocked.value = true
  reentryAllowed.value = false

  leavingKey.value = top._key
  nextTick(() => {
    leavingActiveKey.value = top._key
  })
  const leaveDur = Math.round(props.duration * 0.6)
  if (cycleTimer) clearTimeout(cycleTimer)
  cycleTimer = setTimeout(() => {
    items.value = items.value.filter((it) => it._key !== top._key)
    leavingKey.value = null
    leavingActiveKey.value = null
    peelLocked.value = false
  }, leaveDur)
}

onBeforeUnmount(() => {
  if (cycleTimer) clearTimeout(cycleTimer)
  if (hoverRafId !== null) cancelAnimationFrame(hoverRafId)
})

defineExpose({ items, cycle, remove, promoteToTop })
</script>

<style src="./style.css"></style>
