<template>
  <div
    ref="rootRef"
    class="eb-dropdown"
    :class="[sizeClass, { 'is-disabled': disabled }]"
    :tabindex="rootTriggerTabindex"
    :aria-haspopup="rootIsTrigger ? 'menu' : undefined"
    :aria-expanded="rootIsTrigger ? open : undefined"
    @keydown="handleTriggerKeydown"
  >
    <slot v-if="!splitButton" name="default">
      <span
        class="eb-dropdown__trigger-inner"
        aria-haspopup="menu"
        :aria-expanded="open"
        :tabindex="disabled ? -1 : 0"
        :aria-disabled="disabled || undefined"
      >
        <slot name="trigger" />
        <eb-icon name="arrow-down" class="eb-dropdown__caret" :class="{ 'is-reverse': open }" />
      </span>
    </slot>
    <eb-button-group v-else>
      <eb-button :type="type" :size="size" @click="handleMainClick">
        <slot name="trigger">{{ text }}</slot>
      </eb-button>
      <eb-button
        :type="type"
        :size="size"
        class="eb-dropdown__caret-button"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="toggle"
      >
        <eb-icon name="arrow-down" class="eb-dropdown__caret" :class="{ 'is-reverse': open }" />
      </eb-button>
    </eb-button-group>

    <Teleport to="body" :disabled="!teleported">
      <Transition name="eb-dropdown-fade">
        <div
          v-if="open"
          ref="floatingRef"
          class="eb-dropdown__popper eb-popper"
          :style="popperStyle"
          @keydown="handleMenuKeydown"
        >
          <slot name="dropdown">
            <eb-dropdown-menu>
              <slot />
            </eb-dropdown-menu>
          </slot>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue'
import EbIcon from '../icon/index.vue'
import EbButton from '../button/index.vue'
import EbButtonGroup from '../button/group.vue'
import EbDropdownMenu from './menu.vue'
import { useFloating } from '../../composables/useFloating'
import { useZIndex } from '../../composables/useZIndex'
import { useClickOutside } from '../../composables/useClickOutside'
import { provideDropdownContext } from './dropdown-context'
import { useSelfOverlayLayer } from '../popper/overlayLayer'
import { on as onEvent } from '../../utils/events'
import { inBrowser } from '../../utils/dom'

defineOptions({ name: 'EbDropdown' })

const props = defineProps({
  trigger: {
    type: String,
    default: 'hover',
    validator: (v) => ['hover', 'click', 'contextmenu'].includes(v),
  },
  type: { type: String, default: '' },
  size: { type: String, default: '' },
  placement: { type: String, default: 'bottom' },
  disabled: { type: Boolean, default: false },
  splitButton: { type: Boolean, default: false },
  text: { type: String, default: '' },
  showTimeout: { type: Number, default: 250 },
  hideTimeout: { type: Number, default: 150 },
  teleported: { type: Boolean, default: true },
})

const emit = defineEmits(['visible-change', 'command', 'click', 'update:open'])

const rootRef = ref(null)
const floatingRef = ref(null)
const open = ref(false)
let showTimer = null
let hideTimer = null

const { zIndex, next: nextZIndex } = useZIndex()
const { x, y, update, show: activateFloating, hide: deactivateFloating } = useFloating({
  reference: rootRef,
  floating: floatingRef,
  placement: props.placement,
  offset: 8,
  flip: true,
  shift: true,
  autoUpdate: true,
})

const popperStyle = computed(() => ({
  position: 'fixed',
  left: `${x.value}px`,
  top: `${y.value}px`,
  zIndex: zIndex.value,
}))

const sizeClass = computed(() => {
  if (props.size === 'large') return 'eb-dropdown--large'
  if (props.size === 'small') return 'eb-dropdown--small'
  return ''
})

provideDropdownContext({
  open,
  close: () => closeDropdown(),
  handleCommand: (command) => {
    emit('command', command)
    closeDropdown()
  },
})

function clearTimers() {
  if (showTimer) clearTimeout(showTimer)
  if (hideTimer) clearTimeout(hideTimer)
  showTimer = null
  hideTimer = null
}

async function openDropdown() {
  if (props.disabled || open.value) return
  clearTimers()
  nextZIndex()
  open.value = true
  emit('visible-change', true)
  emit('update:open', true)
  await nextTick()
  await activateFloating()
}

function closeDropdown() {
  if (!open.value) return
  clearTimers()
  open.value = false
  deactivateFloating()
  emit('visible-change', false)
  emit('update:open', false)
}

function toggle() {
  open.value ? closeDropdown() : openDropdown()
}

const FOCUSABLE_SEL = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
const slotFocusable = ref(false)
function updateTriggerFocusable() {
  if (props.splitButton) {
    slotFocusable.value = true
    return
  }
  slotFocusable.value = !!rootRef.value?.querySelector(FOCUSABLE_SEL)
}
onMounted(updateTriggerFocusable)
onUpdated(updateTriggerFocusable)

const rootIsTrigger = computed(() => !props.splitButton && !slotFocusable.value)
const rootTriggerTabindex = computed(() => (rootIsTrigger.value && !props.disabled ? 0 : undefined))

function getEnabledItems() {
  if (!floatingRef.value) return []
  return Array.from(floatingRef.value.querySelectorAll('.eb-dropdown-menu__item:not(.is-disabled)'))
}

function focusTrigger() {
  const el = rootRef.value?.querySelector(FOCUSABLE_SEL)
  if (el) el.focus()
  else rootRef.value?.focus()
}

const { shouldCloseOnOutsideClick } = useSelfOverlayLayer(open, {
  isOpen: () => open.value,
  close: (reason) => {
    closeDropdown()
    if (reason === 'escape-key') focusTrigger()
  },
  el: () => floatingRef.value,
  extraEls: [() => rootRef.value],
  zIndex: () => zIndex.value,
})

function handleTriggerKeydown(e) {
  if (props.splitButton || props.disabled) return
  if (!open.value) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault()
      openDropdown()
    }
    return
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const items = getEnabledItems()
    const target = e.key === 'ArrowDown' ? items[0] : items[items.length - 1]
    target?.focus()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    closeDropdown()
    focusTrigger()
  }
}

function handleMenuKeydown(e) {
  const items = getEnabledItems()
  const idx = items.indexOf(document.activeElement)
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (items.length === 0) return
    const next = e.key === 'ArrowDown' ? (idx + 1) % items.length : (idx <= 0 ? items.length - 1 : idx - 1)
    items[next].focus()
  } else if ((e.key === 'Enter' || e.key === ' ') && idx >= 0) {
    e.preventDefault()
    document.activeElement.click()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    closeDropdown()
    focusTrigger()
  }
}

function handleMainClick(e) {
  emit('click', e)
}

const cleanups = []

function bindEvents() {
  if (!inBrowser()) return
  const el = rootRef.value
  if (!el) return

  if (props.trigger === 'hover') {
    cleanups.push(
      onEvent(el, 'mouseenter', () => {
        if (props.disabled) return
        clearTimers()
        showTimer = setTimeout(openDropdown, props.showTimeout)
      })
    )
    cleanups.push(
      onEvent(el, 'mouseleave', () => {
        clearTimers()
        hideTimer = setTimeout(closeDropdown, props.hideTimeout)
      })
    )
  } else if (props.trigger === 'click') {
    cleanups.push(
      onEvent(el, 'click', (e) => {
        if (props.disabled) return
        if (!props.splitButton || e.target.closest?.('.eb-dropdown__caret-button')) toggle()
      })
    )
  } else if (props.trigger === 'contextmenu') {
    cleanups.push(
      onEvent(el, 'contextmenu', (e) => {
        e.preventDefault()
        if (!props.disabled) openDropdown()
      })
    )
  }
  bindFloatingHover()
}

let floatingHoverCleanup = []
function bindFloatingHover() {
  floatingHoverCleanup.splice(0).forEach((off) => off())
  const el = floatingRef.value
  if (!el) return
  floatingHoverCleanup.push(onEvent(el, 'mouseenter', clearTimers))
  floatingHoverCleanup.push(
    onEvent(el, 'mouseleave', () => {
      if (props.trigger === 'hover') hideTimer = setTimeout(closeDropdown, props.hideTimeout)
    })
  )
}

watch(floatingRef, (el) => {
  if (el) bindFloatingHover()
  else floatingHoverCleanup.splice(0).forEach((off) => off())
})

onMounted(bindEvents)

const { stop: stopClickOutside } = useClickOutside(
  [rootRef, floatingRef],
  (e) => {
    if (shouldCloseOnOutsideClick(e)) closeDropdown()
  },
  true
)

onBeforeUnmount(() => {
  clearTimers()
  floatingHoverCleanup.splice(0).forEach((off) => off())
  cleanups.splice(0).forEach((off) => off())
  stopClickOutside()
})

defineExpose({
  open: openDropdown,
  close: closeDropdown,
  visible: open,
  handleOpen: openDropdown,
  handleClose: closeDropdown,
  toggle,
})
</script>

<style src="./style.css"></style>
