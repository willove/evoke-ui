<template>
  <DialogRoot
    :open="isOpen"
    :default-open="props.defaultOpen"
    :modal="rekaRootModal"
    :unmount-on-hide="rekaUnmountOnHide"
    @update:open="onRootOpenChange"
  >
    <DialogPortal :to="portalTo" :disabled="portalDisabled" :force-mount="true">
      <div
        v-if="isOpen"
        class="eb-overlay eb-dialog__overlay"
        :class="{ 'is-modal-blur': modalBlurEnabled, 'is-no-modal': resolvedModal !== true }"
        :style="overlayStyle"
        data-state="open"
        @click.self="onOverlayClick"
      >
        <div class="eb-overlay-dialog eb-dialog__positioner">
          <component
            :is="portalDisabled ? 'div' : DialogContent"
            :ref="setContentRef"
            class="eb-dialog eb-dialog__content"
            :class="[
              sizeClass,
              {
                'is-fullscreen': fullscreen,
                'is-align-center': alignCenter,
                'is-draggable': draggable,
                'is-glass': glass === true,
                'no-glass': glass === false,
                'is-non-modal': resolvedModal !== true,
              },
            ]"
            :style="[contentZIndexStyle, dialogStyle, glassVars]"
            role="dialog"
            :aria-modal="resolvedModal === true || undefined"
            :aria-labelledby="!$slots.content && hasHeader ? headerId : undefined"
            v-bind="hasDescription ? {} : { 'aria-describedby': undefined }"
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
              <header
                v-if="hasHeader"
                :id="headerId"
                class="eb-dialog__header"
                @mousedown="startDrag"
              >
                <slot name="header" :close="requestClose">
                  <div class="eb-dialog__titles">
                    <DialogTitle v-if="title || $slots.title" as="span" class="eb-dialog__title">
                      <slot name="title">{{ title }}</slot>
                    </DialogTitle>
                    <DialogDescription v-if="hasDescription" class="eb-dialog__description">
                      <slot name="description">{{ description }}</slot>
                    </DialogDescription>
                  </div>
                </slot>
                <DialogClose v-if="showClose" as-child>
                  <button
                    type="button"
                    class="eb-dialog__headerbtn eb-dialog__close"
                    :aria-label="t('common.close')"
                  >
                    <slot name="close"><eb-icon name="close" /></slot>
                  </button>
                </DialogClose>
              </header>
              <VisuallyHidden v-if="!title && !$slots.title">
                <DialogTitle>{{ t('common.dialog') }}</DialogTitle>
              </VisuallyHidden>

              <div class="eb-dialog__body">
                <slot v-if="$slots.body" name="body" :close="requestClose" />
                <slot v-else :close="requestClose" />
              </div>

              <footer v-if="$slots.footer" class="eb-dialog__footer">
                <slot name="footer" :close="requestClose" />
              </footer>
            </template>
          </component>
        </div>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
/**
 * EbDialog — 基于 Reka UI Dialog 的对话框
 * 双兼容上游 v-model/modelValue + 默认正文插槽 与 next pilot v-model:open / defaultOpen + #body 插槽。
 */
import { computed, reactive, ref, useId, useSlots, watch, watchEffect, onBeforeUnmount } from 'vue'
import type { CSSProperties } from 'vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  VisuallyHidden,
} from 'reka-ui'
import EbIcon from '../icon/index.vue'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useLockScroll } from '../../composables/useLockScroll'
import { useZIndex } from '../../composables/useZIndex'
import { useLocale } from '../../composables/useLocale'
import { useGlassVars } from '../../composables/useGlassVars'
import { runCloseGate, type BeforeCloseFn, type CloseRequestPayload } from './beforeClose'

defineOptions({ name: 'EbDialog' })

type DialogModalMode = boolean | 'trap-focus'

const props = withDefaults(
  defineProps<{
    modelValue?: boolean
    open?: boolean
    defaultOpen?: boolean
    title?: string
    description?: string
    width?: string | number
    size?: string | number
    fullscreen?: boolean
    top?: string
    modal?: DialogModalMode
    modalBlur?: boolean | number | string
    closeOnClickModal?: boolean
    closeOnPressEscape?: boolean
    showClose?: boolean
    destroyOnClose?: boolean
    unmountOnHide?: boolean
    appendToBody?: boolean
    portal?: boolean | string | HTMLElement
    lockScroll?: boolean
    center?: boolean
    alignCenter?: boolean
    beforeClose?: BeforeCloseFn
    draggable?: boolean
    overflow?: boolean
    dismissible?: boolean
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
    width: undefined,
    size: undefined,
    fullscreen: false,
    top: '15vh',
    modal: true,
    modalBlur: true,
    closeOnClickModal: true,
    closeOnPressEscape: true,
    showClose: true,
    destroyOnClose: false,
    unmountOnHide: undefined,
    appendToBody: true,
    portal: undefined,
    lockScroll: true,
    center: false,
    alignCenter: false,
    beforeClose: undefined,
    draggable: false,
    overflow: false,
    dismissible: true,
    glass: undefined,
    blur: undefined,
    saturate: undefined,
    tint: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:open': [value: boolean]
  closeRequest: [details: CloseRequestPayload]
  open: []
  opened: []
  close: []
  closed: []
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

const resolvedModal = computed<DialogModalMode>(() =>
  props.modal === 'trap-focus' ? 'trap-focus' : props.modal !== false,
)
const rekaRootModal = computed(() => resolvedModal.value === true && !portalDisabled.value)
const headerId = useId()
const rekaUnmountOnHide = computed(() =>
  props.unmountOnHide !== undefined ? props.unmountOnHide : true,
)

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
const hasHeader = computed(() =>
  Boolean(
    props.title ||
      hasDescription.value ||
      slots.header ||
      slots.title ||
      props.showClose,
  ),
)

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
    style['--eb-dialog-modal-blur'] = `${value}px`
  } else if (typeof value === 'string' && value.trim() && !/^0(px)?$/.test(value.trim())) {
    style['--eb-dialog-modal-blur'] = /^\d+(\.\d+)?$/.test(value.trim())
      ? `${value.trim()}px`
      : value.trim()
  }
  return style as CSSProperties
})

const contentZIndexStyle = computed<CSSProperties>(() => ({ zIndex: zIndex.value + 1 }))
const sizeClass = computed(() => (props.center ? 'is-center' : ''))

const dragOffset = reactive({ x: 0, y: 0 })

const dialogStyle = computed<CSSProperties>(() => {
  if (props.fullscreen) return {}
  const rawWidth = props.width ?? props.size ?? '520px'
  const width =
    typeof rawWidth === 'number' ||
    (typeof rawWidth === 'string' && /^\d+(\.\d+)?$/.test(rawWidth.trim()))
      ? `${rawWidth}px`
      : String(rawWidth)
  const style: Record<string, string> = {
    width,
    '--eb-dialog-width': width,
    maxWidth: 'calc(100% - 32px)',
    '--eb-dialog-margin-top': props.top,
  }
  if (!props.alignCenter) style.marginTop = props.top
  if (dragOffset.x || dragOffset.y) {
    style.transform = `translate(${dragOffset.x}px, ${dragOffset.y}px)`
  }
  return style as CSSProperties
})

const contentRef = ref<unknown>(null)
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
  contentRef.value = node
  contentEl.value = toElement(node)
}

// ─── 拖动 ───
let stopDragListeners: (() => void) | null = null
const MIN_VISIBLE = 40

function resetDrag() {
  dragOffset.x = 0
  dragOffset.y = 0
}

function stopDrag() {
  if (stopDragListeners) {
    stopDragListeners()
    stopDragListeners = null
  }
  document.body.classList.remove('eb-dialog-dragging')
}

function startDrag(e: MouseEvent) {
  if (!props.draggable || props.fullscreen || e.button !== 0) return
  const target = e.target as HTMLElement | null
  if (target?.closest?.('button, input, textarea, select, a, [data-no-drag]')) return
  const el = contentEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const startX = e.clientX
  const startY = e.clientY
  const baseX = dragOffset.x
  const baseY = dragOffset.y

  const onMove = (ev: MouseEvent) => {
    let nx = baseX + ev.clientX - startX
    let ny = baseY + ev.clientY - startY
    if (!props.overflow) {
      const top = rect.top + ny
      const left = rect.left + nx
      const right = rect.right + nx
      if (top < 8) ny = 8 - rect.top
      if (top > window.innerHeight - MIN_VISIBLE) ny = window.innerHeight - MIN_VISIBLE - rect.top
      if (left > window.innerWidth - MIN_VISIBLE) nx = window.innerWidth - MIN_VISIBLE - rect.left
      if (right < MIN_VISIBLE) nx = MIN_VISIBLE - rect.right
    }
    dragOffset.x = nx
    dragOffset.y = ny
  }
  document.body.classList.add('eb-dialog-dragging')
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', stopDrag)
  stopDragListeners = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', stopDrag)
  }
}

// ─── Dialog modal="trap-focus"：仅圈焦点（不声明 aria-modal、不遮罩），由 useFocusTrap 圈 Tab ───
const trapContainer = ref<HTMLElement | null>(null)
watchEffect(() => {
  trapContainer.value = isOpen.value && resolvedModal.value === 'trap-focus' ? contentEl.value : null
})
const trap = useFocusTrap(trapContainer, { escapeDeactivates: false, initialFocus: false })
watch(trapContainer, (el) => {
  if (el) trap.activate()
  else trap.deactivate()
})

// ─── modal=false：阻断 Reka FocusScope loop 回绕（capture 阶段 stopPropagation，不 preventDefault） ───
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
let pendingReason = ''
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

function onRootOpenChange(value: boolean) {
  if (value === isOpen.value) return
  if (value) {
    commitSetOpen(true)
    return
  }
  const reason = pendingReason || 'close-press'
  pendingReason = ''
  requestClose(reason)
}

function onEscapeKeyDown(event: KeyboardEvent) {
  emit('escapeKeyDown', event)
  if (!props.dismissible || !props.closeOnPressEscape) {
    event.preventDefault()
    return
  }
  if (!event.defaultPrevented) pendingReason = 'escape-key'
}

function onPointerDownOutside(event: Event) {
  emit('pointerDownOutside', event)
  if (!props.dismissible || !props.closeOnClickModal) {
    event.preventDefault()
    return
  }
  if (!event.defaultPrevented) {
    pendingReason = 'outside-press'
    lastPointerOutsideAt = Date.now()
  }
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
      resetDrag()
      emit('open')
      openedTimer = setTimeout(() => {
        openedTimer = null
        emit('opened')
      }, 50)
    } else if (oldVal !== undefined) {
      stopDrag()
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
  stopDrag()
  offNonModalTab?.()
  offNonModalTab = null
  trap.deactivate()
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
