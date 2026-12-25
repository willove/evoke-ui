<template>
  <DrawerRoot
    :open="isOpen"
    :default-open="props.defaultOpen"
    :modal="rekaDrawerModal"
    :swipe-direction="swipeDirection"
    :snap-points="props.snapPoints"
    :snap-point="props.snapPoint"
    :default-snap-point="props.defaultSnapPoint"
    :snap-to-sequential-points="props.snapToSequentialPoints"
    @update:open="onRootOpenChange"
    @update:snap-point="(v: string | number | null) => emit('update:snapPoint', v)"
  >
    <DrawerPortal :to="portalTo" :disabled="portalDisabled" :force-mount="true">
      <template v-if="isOpen">
      <div
        v-if="resolvedModal === true"
        class="eb-overlay eb-overlay--drawer eb-drawer__overlay"
        :class="{ 'is-modal-blur': modalBlurEnabled }"
        :style="overlayStyle"
        data-state="open"
        @click.self="onOverlayClick"
      />

      <component
        :is="portalDisabled ? 'div' : DrawerContent"
        :ref="setContentRef"
        class="eb-drawer eb-drawer__content"
        :class="[
          `eb-drawer--${resolvedDirection}`,
          `eb-drawer__content--${resolvedPlacement}`,
          {
            'is-with-header': withHeader,
            'is-bordered': bordered,
            'is-glass': glass === true,
            'no-glass': glass === false,
            'is-modal-locked': resolvedModal === true,
            'is-no-modal': resolvedModal !== true,
          },
        ]"
        :style="[drawerStyle, glassVars]"
        role="dialog"
        :aria-modal="resolvedModal === true || undefined"
        v-bind="contentAttrs"
        @escape-key-down="onEscapeKeyDown"
        @pointer-down-outside="onPointerDownOutside"
        @focus-outside="onFocusOutside"
        @interact-outside="onInteractOutside"
        @open-auto-focus="(e: Event) => emit('openAutoFocus', e)"
        @close-auto-focus="(e: Event) => emit('closeAutoFocus', e)"
      >
        <template v-if="$slots.content">
          <slot name="content" :close="requestClose" />
        </template>

        <template v-else>
          <header v-if="withHeader" class="eb-drawer__header">
            <slot name="header" :close="requestClose">
              <div class="eb-drawer__titles">
                <DrawerTitle v-if="title || $slots.title" as="span" class="eb-drawer__title">
                  <slot name="title">{{ title }}</slot>
                </DrawerTitle>
                <DrawerDescription v-if="hasDescription" class="eb-drawer__description">
                  <slot name="description">{{ description }}</slot>
                </DrawerDescription>
              </div>
            </slot>
            <DrawerClose v-if="showClose" as-child>
              <button
                type="button"
                class="eb-drawer__close-btn eb-drawer__close"
                :aria-label="t('common.close')"
              >
                <slot name="close"><eb-icon name="close" /></slot>
              </button>
            </DrawerClose>
          </header>
          <VisuallyHidden v-if="!title && !$slots.title">
            <DrawerTitle>{{ t('drawer.label') }}</DrawerTitle>
          </VisuallyHidden>

          <div class="eb-drawer__body">
            <slot v-if="$slots.body" name="body" :close="requestClose" />
            <slot v-else :close="requestClose" />
          </div>

          <footer v-if="$slots.footer" class="eb-drawer__footer">
            <slot name="footer" :close="requestClose" />
          </footer>
          <div
            v-if="resizable"
            class="eb-drawer__resize-handle"
            aria-hidden="true"
            @mousedown.prevent.stop="startResize"
          />
        </template>
      </component>
      </template>
    </DrawerPortal>
  </DrawerRoot>
</template>

<script setup lang="ts">
/**
 * EbDrawer — 基于 Reka UI Drawer 的抽屉
 * 支持上游 direction（rtl/ltr/ttb/btt）与 next placement（right/left/top/bottom）、
 * v-model / v-model:open / defaultOpen、三态 modal（true / 'trap-focus' / false）、
 * snapPoints 与双协议 beforeClose / closeRequest。
 */
import { computed, ref, useSlots, watch, onBeforeUnmount } from 'vue'
import type { CSSProperties } from 'vue'
import {
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerPortal,
  DrawerRoot,
  DrawerTitle,
  VisuallyHidden,
} from 'reka-ui'
import EbIcon from '../icon/index.vue'
import { useZIndex } from '../../composables/useZIndex'
import { useLockScroll } from '../../composables/useLockScroll'
import { useLocale } from '../../composables/useLocale'
import { useGlassVars } from '../../composables/useGlassVars'
import { runCloseGate, type BeforeCloseFn, type CloseRequestPayload } from '../dialog/beforeClose'

defineOptions({ name: 'EbDrawer' })

type DrawerDirection = 'ltr' | 'rtl' | 'ttb' | 'btt'
type DrawerPlacement = 'right' | 'left' | 'top' | 'bottom'
type DrawerModalMode = boolean | 'trap-focus'
type SwipeDirection = 'up' | 'down' | 'left' | 'right'

interface RekaOpenChangeDetails {
  reason?: string
  cancel?: () => void
  readonly isCanceled?: boolean
}

const props = withDefaults(
  defineProps<{
    modelValue?: boolean
    open?: boolean
    defaultOpen?: boolean
    title?: string
    description?: string
    direction?: DrawerDirection
    placement?: DrawerPlacement
    size?: string | number
    withHeader?: boolean
    showClose?: boolean
    destroyOnClose?: boolean
    appendToBody?: boolean
    portal?: boolean | string | HTMLElement
    modal?: DrawerModalMode
    modalBlur?: boolean | number | string
    bordered?: boolean
    closeOnClickModal?: boolean
    closeOnPressEscape?: boolean
    dismissible?: boolean
    lockScroll?: boolean
    beforeClose?: BeforeCloseFn
    resizable?: boolean
    minSize?: number | string
    maxSize?: number | string
    snapPoints?: Array<string | number>
    snapPoint?: string | number | null
    defaultSnapPoint?: string | number | null
    snapToSequentialPoints?: boolean
    initialFocus?: boolean | HTMLElement | null
    finalFocus?: boolean | HTMLElement | null
    glass?: boolean
    blur?: number | string
    saturate?: number | string
    tint?: number | string
  }>(),
  {
    modelValue: undefined,
    open: undefined,
    defaultOpen: undefined,
    title: '',
    description: undefined,
    direction: undefined,
    placement: undefined,
    size: '30%',
    withHeader: true,
    showClose: true,
    destroyOnClose: false,
    appendToBody: true,
    portal: undefined,
    modal: true,
    modalBlur: true,
    bordered: true,
    closeOnClickModal: true,
    closeOnPressEscape: true,
    dismissible: true,
    lockScroll: true,
    beforeClose: undefined,
    resizable: false,
    minSize: 200,
    maxSize: '90%',
    snapPoints: undefined,
    snapPoint: undefined,
    defaultSnapPoint: undefined,
    snapToSequentialPoints: undefined,
    initialFocus: true,
    finalFocus: true,
    glass: undefined,
    blur: undefined,
    saturate: undefined,
    tint: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:open': [value: boolean]
  'update:snapPoint': [value: string | number | null]
  closeRequest: [details: CloseRequestPayload]
  open: []
  opened: []
  close: []
  closed: []
  resize: [size: number]
  escapeKeyDown: [event: KeyboardEvent]
  pointerDownOutside: [event: Event]
  focusOutside: [event: Event]
  interactOutside: [event: Event]
  openAutoFocus: [event: Event]
  closeAutoFocus: [event: Event]
}>()

const slots = useSlots()
const { t } = useLocale()
const { zIndex, next: nextZIndex } = useZIndex()
const glassVars = useGlassVars(props)

const innerOpen = ref(props.open ?? props.modelValue ?? props.defaultOpen ?? false)
const isOpen = computed(() =>
  props.open !== undefined
    ? props.open
    : props.modelValue !== undefined
      ? props.modelValue
      : innerOpen.value,
)

watch([() => props.open, () => props.modelValue], ([o, m]) => {
  const v = o ?? m
  if (v !== undefined) innerOpen.value = v
})

const resolvedModal = computed<DrawerModalMode>(() => props.modal)
// 内联模式（appendToBody=false）下不启用 Reka 全模态 aria-hidden 副作用，避免分离 DOM 告警
const rekaDrawerModal = computed<DrawerModalMode>(() =>
  portalDisabled.value ? false : resolvedModal.value,
)

const DIRECTION_TO_PLACEMENT: Record<DrawerDirection, DrawerPlacement> = {
  rtl: 'right',
  ltr: 'left',
  ttb: 'top',
  btt: 'bottom',
}
const PLACEMENT_TO_DIRECTION: Record<DrawerPlacement, DrawerDirection> = {
  right: 'rtl',
  left: 'ltr',
  top: 'ttb',
  bottom: 'btt',
}
const DIRECTION_TO_SWIPE: Record<DrawerDirection, SwipeDirection> = {
  rtl: 'right',
  ltr: 'left',
  ttb: 'up',
  btt: 'down',
}

const resolvedDirection = computed<DrawerDirection>(() => {
  if (props.direction) return props.direction
  if (props.placement) return PLACEMENT_TO_DIRECTION[props.placement]
  return 'rtl'
})
const resolvedPlacement = computed<DrawerPlacement>(() => {
  if (props.direction) return DIRECTION_TO_PLACEMENT[props.direction]
  return props.placement ?? 'right'
})
const swipeDirection = computed<SwipeDirection>(() => DIRECTION_TO_SWIPE[resolvedDirection.value])

const portalTo = computed<string | HTMLElement | undefined>(() => {
  if (typeof props.portal === 'string') return props.portal
  if (typeof HTMLElement !== 'undefined' && props.portal instanceof HTMLElement) return props.portal
  return undefined
})
const portalDisabled = computed(() => {
  if (props.portal === false) return true
  if (portalTo.value) return false
  if (props.portal === true) return false
  return !props.appendToBody
})

const hasDescription = computed(() => Boolean(props.description || slots.description))
const contentAttrs = computed<Record<string, unknown>>(() => ({
  ...(hasDescription.value ? {} : { 'aria-describedby': undefined }),
  ...(portalDisabled.value
    ? {}
    : { initialFocus: props.initialFocus, finalFocus: props.finalFocus }),
}))

const modalBlurEnabled = computed(
  () =>
    resolvedModal.value === true &&
    props.modalBlur !== false &&
    props.modalBlur !== 0 &&
    props.modalBlur !== '0' &&
    props.modalBlur !== '0px',
)

const overlayStyle = computed(() => {
  const style: Record<string, string | number> = { zIndex: zIndex.value }
  const value = props.modalBlur
  if (typeof value === 'number' && value > 0) {
    style['--eb-drawer-modal-blur'] = `${value}px`
  } else if (typeof value === 'string' && value.trim() && !/^0(px)?$/.test(value.trim())) {
    style['--eb-drawer-modal-blur'] = /^\d+(\.\d+)?$/.test(value.trim())
      ? `${value.trim()}px`
      : value.trim()
  }
  return style as CSSProperties
})

const isVertical = computed(
  () => resolvedDirection.value === 'ttb' || resolvedDirection.value === 'btt',
)

const contentEl = ref<HTMLElement | null>(null)
function toElement(node: unknown): HTMLElement | null {
  if (!node) return null
  if (node instanceof HTMLElement) return node
  try {
    const el = (node as { $el?: unknown }).$el
    return el instanceof HTMLElement ? el : null
  } catch {
    return null
  }
}
function setContentRef(node: unknown) {
  contentEl.value = toElement(node)
}

// ─── 拖拽缩放 ───
const resizedSize = ref<number | null>(null)
let stopResizeListeners: (() => void) | null = null

function toPx(value: number | string, axisBase: number): number {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim().endsWith('%')) {
    return (axisBase * Number.parseFloat(value)) / 100
  }
  return Number.parseFloat(value) || 0
}

function stopResize() {
  if (stopResizeListeners) {
    stopResizeListeners()
    stopResizeListeners = null
  }
  document.body.classList.remove('eb-drawer-resizing')
}

function startResize(e: MouseEvent) {
  if (!props.resizable || e.button !== 0) return
  const el =
    ((e.currentTarget as HTMLElement | null)?.closest?.('.eb-drawer') as HTMLElement | null) ||
    contentEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const vertical = isVertical.value
  const axisBase = vertical ? window.innerHeight : window.innerWidth
  const min = toPx(props.minSize, axisBase)
  const max = toPx(props.maxSize, axisBase)
  const startX = e.clientX
  const startY = e.clientY
  const startSize = vertical ? rect.height : rect.width
  const dir = resolvedDirection.value

  const onMove = (ev: MouseEvent) => {
    let next: number
    if (dir === 'rtl') next = startSize + (startX - ev.clientX)
    else if (dir === 'ltr') next = startSize + (ev.clientX - startX)
    else if (dir === 'ttb') next = startSize + (ev.clientY - startY)
    else next = startSize + (startY - ev.clientY)
    const clamped = Math.round(Math.min(max, Math.max(min, next)))
    if (clamped !== resizedSize.value) {
      resizedSize.value = clamped
      emit('resize', clamped)
    }
  }
  const onUp = () => {
    stopResize()
    if (resizedSize.value != null) emit('resize', resizedSize.value)
  }
  document.body.classList.add('eb-drawer-resizing')
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
  stopResizeListeners = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }
}

const drawerStyle = computed<CSSProperties>(() => {
  const sizeVal = resizedSize.value != null ? resizedSize.value : props.size
  const raw =
    typeof sizeVal === 'number' ||
    (typeof sizeVal === 'string' && /^\d+(\.\d+)?$/.test(sizeVal.trim()))
      ? `${sizeVal}px`
      : String(sizeVal)
  const style: Record<string, string | number> = {
    '--eb-drawer-size': raw,
    zIndex: zIndex.value + 1,
  }
  if (isVertical.value) style.height = raw
  else style.width = raw
  return style as CSSProperties
})

// ─── modal=false 非模态：阻断 Reka FocusScope loop 回绕，让 Tab 正常移出 ───
let offNonModalTab: (() => void) | null = null
function syncNonModalTabGuard() {
  const need = isOpen.value && resolvedModal.value === false
  if (need && !offNonModalTab) {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.defaultPrevented) return
      const el = contentEl.value
      if (!el || !(e.target instanceof Node) || !el.contains(e.target)) return
      e.stopPropagation()
    }
    document.addEventListener('keydown', handler, true)
    offNonModalTab = () => document.removeEventListener('keydown', handler, true)
  } else if (!need && offNonModalTab) {
    offNonModalTab()
    offNonModalTab = null
  }
}
watch([isOpen, resolvedModal], syncNonModalTabGuard, { immediate: true })

// ─── 开关与关闭拦截 ───
let lastPointerOutsideAt = 0

// Reka DismissableLayer 在 window 监听冒泡 Esc；直接派发到 document 的 Esc（含非冒泡合成事件）由此补齐
function onDocumentEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || event.target !== document) return
  if (!props.dismissible || !props.closeOnPressEscape) {
    event.preventDefault()
    return
  }
  event.preventDefault()
  event.stopPropagation()
  requestClose('escape-key')
}
let escapeListenerAttached = false
function syncEscapeListener(open: boolean) {
  if (typeof document === 'undefined') return
  if (open && !escapeListenerAttached) {
    document.addEventListener('keydown', onDocumentEscape)
    escapeListenerAttached = true
  } else if (!open && escapeListenerAttached) {
    document.removeEventListener('keydown', onDocumentEscape)
    escapeListenerAttached = false
  }
}
watch(isOpen, (val) => syncEscapeListener(val), { immediate: true })

const { lock: lockBody, unlock: unlockBody } = useLockScroll()
watch(
  [isOpen, () => props.lockScroll, resolvedModal],
  ([open, lockScroll, modal]) => {
    if (open && lockScroll && modal === true) lockBody()
    else unlockBody()
  },
  { immediate: true },
)

function commitSetOpen(value: boolean) {
  innerOpen.value = value
  emit('update:modelValue', value)
  emit('update:open', value)
}

function requestClose(reason = 'programmatic') {
  if (!isOpen.value) return
  runCloseGate({
    beforeClose: props.beforeClose,
    reason,
    commit: () => commitSetOpen(false),
    onRequest: (payload) => emit('closeRequest', payload),
  })
}

function handleClose() {
  requestClose('close-press')
}

function onRootOpenChange(value: boolean, details?: RekaOpenChangeDetails) {
  if (value === isOpen.value) return
  if (value) {
    commitSetOpen(true)
    return
  }
  const reason = details?.reason || 'programmatic'
  if (!props.dismissible) {
    emit('closeRequest', { reason, cancel: () => {} })
    details?.cancel?.()
    return
  }
  runCloseGate({
    beforeClose: props.beforeClose,
    reason,
    commit: () => commitSetOpen(false),
    onCancel: () => details?.cancel?.(),
    onRequest: (payload) => emit('closeRequest', payload),
  })
}

function onEscapeKeyDown(event: KeyboardEvent) {
  emit('escapeKeyDown', event)
  if (!props.dismissible || !props.closeOnPressEscape) {
    event.preventDefault()
    emit('closeRequest', { reason: 'escape-key', cancel: () => {} })
  }
}

function onPointerDownOutside(event: Event) {
  emit('pointerDownOutside', event)
  if (!props.dismissible || !props.closeOnClickModal) {
    event.preventDefault()
    return
  }
  if (!event.defaultPrevented) lastPointerOutsideAt = Date.now()
}

function onFocusOutside(event: Event) {
  emit('focusOutside', event)
  if (!props.dismissible || !props.closeOnClickModal) event.preventDefault()
}

function onInteractOutside(event: Event) {
  emit('interactOutside', event)
  if (!props.dismissible || !props.closeOnClickModal) event.preventDefault()
}

function onOverlayClick(e: MouseEvent) {
  if (Date.now() - lastPointerOutsideAt < 50) return
  if (resolvedModal.value !== true || !props.closeOnClickModal || !props.dismissible) return
  requestClose('outside-press')
}

// ─── 生命周期事件（open / opened / close / closed） ───
let openedTimer: ReturnType<typeof setTimeout> | null = null
let closedTimer: ReturnType<typeof setTimeout> | null = null

watch(
  isOpen,
  (val, oldVal) => {
    if (oldVal !== undefined && val === oldVal) return
    if (openedTimer) clearTimeout(openedTimer)
    if (closedTimer) clearTimeout(closedTimer)
    if (val) {
      nextZIndex()
      resizedSize.value = null
      emit('open')
      openedTimer = setTimeout(() => {
        openedTimer = null
        emit('opened')
      }, 50)
    } else if (oldVal !== undefined) {
      stopResize()
      emit('close')
      closedTimer = setTimeout(() => {
        closedTimer = null
        emit('closed')
      }, 60)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (openedTimer) clearTimeout(openedTimer)
  if (closedTimer) clearTimeout(closedTimer)
  syncEscapeListener(false)
  stopResize()
  offNonModalTab?.()
  offNonModalTab = null
})

defineExpose({
  visible: isOpen,
  handleClose,
  open: () => commitSetOpen(true),
  close: handleClose,
  ref: contentEl,
})
</script>

<style src="./style.css"></style>
