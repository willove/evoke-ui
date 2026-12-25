<template>
  <div
    ref="regionRef"
    class="eb-context-menu"
    :class="{ 'is-disabled': disabled }"
    @contextmenu="handleRegionContextMenu"
  >
    <slot />

    <Teleport to="body">
      <Transition name="eb-context-fade">
        <ul
          v-if="opened"
          ref="floatingRef"
          class="eb-context-menu__popper"
          :style="popperStyle"
          role="menu"
          aria-orientation="vertical"
          data-eb-context-menu-layer
        >
          <eb-context-menu-item
            v-for="(item, index) in activeItems"
            :key="index"
            :item="item"
            :z-index="zIndex"
            @command="handleItemCommand"
          />
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import EbContextMenuItem from './item.vue'
import { useZIndex } from '../../composables/useZIndex'
import { useSelfOverlayLayer } from '../popper/overlayLayer'
import { on as onEvent } from '../../utils/events'
import { inBrowser } from '../../utils/dom'

defineOptions({ name: 'EbContextMenu' })

const props = defineProps({
  items: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['visible-change', 'command'])

const VIEWPORT_PADDING = 4

const regionRef = ref(null)
const floatingRef = ref(null)
const opened = ref(false)
const activeItems = ref([])
const anchor = ref({ x: 0, y: 0 })
const pos = ref({ x: 0, y: 0 })
const placed = ref(false)
let previouslyFocused = null

const { zIndex, next: nextZIndex } = useZIndex()

const popperStyle = computed(() => ({
  position: 'fixed',
  left: `${pos.value.x}px`,
  top: `${pos.value.y}px`,
  zIndex: zIndex.value,
  visibility: placed.value ? 'visible' : 'hidden',
}))

function resolvePoint(target) {
  if (target && typeof target.clientX === 'number') {
    return { x: target.clientX, y: target.clientY }
  }
  if (target && typeof target.x === 'number') {
    return { x: target.x, y: target.y }
  }
  return { x: 0, y: 0 }
}

async function open(target, itemsOverride) {
  if (props.disabled) return
  previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null
  anchor.value = resolvePoint(target)
  pos.value = { ...anchor.value }
  activeItems.value = itemsOverride || props.items
  placed.value = false
  if (!opened.value) {
    nextZIndex()
    opened.value = true
    emit('visible-change', true)
  }
  await place()
}

async function place() {
  await nextTick()
  const el = floatingRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const vw = window.innerWidth || document.documentElement.clientWidth
  const vh = window.innerHeight || document.documentElement.clientHeight
  let x = anchor.value.x
  let y = anchor.value.y
  if (x + rect.width > vw - VIEWPORT_PADDING) x = anchor.value.x - rect.width
  if (y + rect.height > vh - VIEWPORT_PADDING) y = anchor.value.y - rect.height
  x = Math.min(Math.max(x, VIEWPORT_PADDING), Math.max(vw - rect.width - VIEWPORT_PADDING, VIEWPORT_PADDING))
  y = Math.min(Math.max(y, VIEWPORT_PADDING), Math.max(vh - rect.height - VIEWPORT_PADDING, VIEWPORT_PADDING))
  pos.value = { x, y }
  placed.value = true
}

function close() {
  if (!opened.value) return
  opened.value = false
  placed.value = false
  emit('visible-change', false)
}

const { shouldCloseOnOutsideClick } = useSelfOverlayLayer(opened, {
  isOpen: () => opened.value,
  close: (reason) => {
    close()
    if (reason === 'escape-key' && previouslyFocused instanceof HTMLElement) {
      previouslyFocused.focus?.()
    }
  },
  el: () => floatingRef.value,
  extraEls: [() => regionRef.value],
  zIndex: () => zIndex.value,
})

function handleItemCommand(command) {
  emit('command', command)
  close()
}

function handleRegionContextMenu(e) {
  if (props.disabled) return
  e.preventDefault()
  open(e)
}

const cleanups = []

function insideMenuLayer(target) {
  return target instanceof Node && !!target.closest?.('[data-eb-context-menu-layer]')
}

function bindEvents() {
  if (!inBrowser()) return
  cleanups.push(
    onEvent(
      document,
      'contextmenu',
      (e) => {
        if (!opened.value) return
        if (!insideMenuLayer(e.target)) close()
      },
      { capture: true }
    )
  )
  cleanups.push(
    onEvent(
      document,
      'pointerdown',
      (e) => {
        if (!opened.value) return
        if (!insideMenuLayer(e.target)) {
          if (shouldCloseOnOutsideClick(e)) close()
        }
      },
      { capture: true }
    )
  )
  const onScrollLike = (e) => {
    if (!opened.value) return
    if (insideMenuLayer(e.target)) return
    close()
  }
  cleanups.push(onEvent(document, 'wheel', onScrollLike, { capture: true, passive: true }))
  cleanups.push(onEvent(document, 'scroll', onScrollLike, { capture: true, passive: true }))
  cleanups.push(onEvent(window, 'resize', () => close()))
}

onMounted(bindEvents)

onBeforeUnmount(() => {
  cleanups.splice(0).forEach((off) => off())
})

defineExpose({
  open,
  close,
  visible: opened,
})
</script>

<style src="./style.css"></style>
