<template>
  <TabsRoot
    :model-value="currentName"
    :orientation="isVertical ? 'vertical' : 'horizontal'"
    :unmount-on-hide="false"
    activation-mode="automatic"
    class="eb-tabs"
    :class="[
      `eb-tabs--${tabPosition}`,
      type ? `eb-tabs--${type}` : '',
      { 'is-top': tabPosition === 'top' },
    ]"
    @update:model-value="onRekaModelUpdate"
  >
    <div class="eb-tabs__header" :class="[`is-${tabPosition}`]">
      <div class="eb-tabs__nav-wrap" :class="[`is-${tabPosition}`, { 'is-scrollable': isScrollable }]">
        <div ref="navScrollRef" class="eb-tabs__nav-scroll" @wheel="handleWheel">
          <TabsList as="div" class="eb-tabs__nav" :class="[`is-${tabPosition}`]" @keydown.capture="handleTabKeydownCapture">
            <div
              class="eb-tabs__active-bar"
              :class="[`is-${tabPosition}`]"
              :style="activeBarStyle"
              role="presentation"
              aria-hidden="true"
            />
            <TabsTrigger
              v-for="pane in panes"
              :key="pane.paneName"
              :value="pane.paneName"
              :disabled="pane.disabled"
              class="eb-tabs__item"
              :class="[
                `is-${tabPosition}`,
                {
                  'is-active': pane.paneName === currentName,
                  'is-disabled': pane.disabled,
                  'is-closable': isPaneClosable(pane),
                },
              ]"
              @click="handleTabClick(pane)"
            >
              <span class="eb-tabs__item-text">
                <component :is="createSlotRenderer(pane)" v-if="pane.slots?.label" />
                <template v-else>{{ pane.label }}</template>
              </span>
              <EbIcon
                v-if="isPaneClosable(pane)"
                class="eb-tabs__close-icon"
                name="close"
                @mousedown.stop
                @pointerdown.stop
                @click.stop="handleTabRemove(pane)"
              />
            </TabsTrigger>
            <button
              v-if="addable || editable"
              type="button"
              class="eb-tabs__add-btn"
              aria-label="添加标签页"
              @click="handleTabAdd"
            >
              <EbIcon name="plus" />
            </button>
          </TabsList>
        </div>
      </div>
    </div>
    <div class="eb-tabs__content">
      <slot />
    </div>
  </TabsRoot>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, ref, toRef, watch } from 'vue'
import { TabsRoot, TabsList, TabsTrigger } from 'reka-ui'
import EbIcon from '../icon/index.vue'
import { provideTabsContext } from './tabs-context'

defineOptions({ name: 'EbTabs' })

interface PaneMeta {
  paneName: string | number
  label: string
  disabled: boolean
  closable?: boolean
  slots?: Record<string, any>
  uid: string
}

const props = withDefaults(
  defineProps<{
    modelValue?: string | number
    type?: '' | 'card' | 'border-card'
    tabPosition?: 'top' | 'right' | 'bottom' | 'left'
    position?: 'top' | 'right' | 'bottom' | 'left'
    closable?: boolean
    addable?: boolean
    editable?: boolean
    lazy?: boolean
    beforeLeave?: (
      newName: string | number,
      oldName: string | number,
    ) => boolean | void | Promise<boolean | void>
  }>(),
  {
    modelValue: '',
    type: '',
    tabPosition: 'top',
    position: undefined,
    closable: false,
    addable: false,
    editable: false,
    lazy: false,
    beforeLeave: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [name: string | number]
  'tab-click': [pane: any]
  'tab-change': [name: string | number]
  'tab-remove': [name: string | number]
  'tab-add': []
  edit: [name: string | number | undefined, action: string]
}>()

const resolvedTabPosition = computed(() => props.position || props.tabPosition)
const isVertical = computed(
  () => resolvedTabPosition.value === 'left' || resolvedTabPosition.value === 'right',
)
const tabPosition = computed(() => resolvedTabPosition.value)

const panes = ref<PaneMeta[]>([])
const navScrollRef = ref<HTMLElement | null>(null)
const currentName = ref<string | number>(
  props.modelValue !== undefined && props.modelValue !== '' ? props.modelValue : '',
)

function isPaneClosable(pane: PaneMeta): boolean {
  return Boolean(pane.closable || props.closable || props.editable)
}

function registerPane(pane: PaneMeta) {
  if (!panes.value.some((p) => p === pane || p.paneName === pane.paneName)) {
    panes.value.push(pane)
  }
  if ((currentName.value === '' || currentName.value === undefined) && panes.value.length) {
    const first = panes.value.find((p) => !p.disabled) || panes.value[0]
    currentName.value = first.paneName
    emit('update:modelValue', first.paneName)
  }
}

function unregisterPane(pane: PaneMeta) {
  panes.value = panes.value.filter((p) => p !== pane)
}

provideTabsContext({
  currentName,
  registerPane,
  unregisterPane,
  lazy: toRef(props, 'lazy'),
  panes,
})

watch(
  () => props.modelValue,
  (val) => {
    if (val !== undefined && val !== currentName.value) currentName.value = val
  },
)

let changeToken = 0
function applyActive(name: string | number) {
  if (name === currentName.value) return
  currentName.value = name
  emit('update:modelValue', name)
  emit('tab-change', name)
  nextTick(() => {
    updateScrollable()
    updateActiveBar()
    scrollActiveIntoView()
  })
}

function changeActive(name: string | number) {
  if (name === currentName.value) return
  const token = ++changeToken
  if (props.beforeLeave) {
    let result: boolean | void | Promise<boolean | void>
    try {
      result = props.beforeLeave(name, currentName.value)
    } catch {
      return
    }
    if (result && typeof (result as Promise<boolean | void>).then === 'function') {
      ;(result as Promise<boolean | void>)
        .then((ok) => {
          if (ok !== false && token === changeToken) applyActive(name)
        })
        .catch(() => {})
      return
    }
    if (result === false) return
  }
  applyActive(name)
}

function onRekaModelUpdate(val: unknown) {
  if (typeof val === 'string' || typeof val === 'number') changeActive(val)
}

function createSlotRenderer(pane: PaneMeta) {
  return () => pane.slots?.label?.()
}

function handleTabClick(pane: PaneMeta) {
  if (pane.disabled) return
  emit('tab-click', pane)
  changeActive(pane.paneName)
}

function handleTabRemove(pane: PaneMeta) {
  if (pane.disabled) return
  const name = pane.paneName
  emit('tab-remove', name)
  emit('edit', name, 'remove')
  unregisterPane(pane)
  if (currentName.value === name && panes.value.length) {
    const next = panes.value.find((p) => !p.disabled) || panes.value[0]
    changeActive(next.paneName)
  }
}

function handleTabAdd() {
  emit('tab-add')
  emit('edit', undefined, 'add')
}

function handleTabKeydownCapture(e: KeyboardEvent) {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
  const enabled = panes.value.filter((p) => !p.disabled)
  if (!enabled.length) return
  const activeIdx = enabled.findIndex((p) => p.paneName === currentName.value)
  let nextIdx = 0
  if (e.key === 'Home') nextIdx = 0
  else if (e.key === 'End') nextIdx = enabled.length - 1
  else if (e.key === 'ArrowRight') nextIdx = (activeIdx + 1 + enabled.length) % enabled.length
  else nextIdx = (activeIdx <= 0 ? enabled.length : activeIdx) - 1

  e.preventDefault()
  e.stopPropagation()
  const target = enabled[nextIdx]
  if (!target) return
  changeActive(target.paneName)
  const nav = getNavEl()
  const allItems = nav ? nav.querySelectorAll<HTMLElement>('.eb-tabs__item') : []
  const domIdx = panes.value.findIndex((p) => p.paneName === target.paneName)
  allItems[domIdx]?.focus?.()
  nextTick(() => syncItemA11y())
}

function syncItemA11y() {
  const nav = getNavEl()
  if (!nav) return
  const items = nav.querySelectorAll<HTMLElement>('.eb-tabs__item')
  panes.value.forEach((pane, idx) => {
    const el = items[idx]
    if (!el) return
    const tabIndex = pane.paneName === currentName.value && !pane.disabled ? '0' : '-1'
    if (el.getAttribute('tabindex') !== tabIndex) el.setAttribute('tabindex', tabIndex)
    if (pane.disabled) el.setAttribute('aria-disabled', 'true')
    else el.removeAttribute('aria-disabled')
  })
}

const activeBarStyle = ref<Record<string, string>>({})

function getNavEl(): HTMLElement | null {
  return navScrollRef.value?.querySelector('.eb-tabs__nav') ?? null
}

async function updateActiveBar() {
  await nextTick()
  const nav = getNavEl()
  if (!nav) return
  const idx = panes.value.findIndex((p) => p.paneName === currentName.value)
  const items = nav.querySelectorAll<HTMLElement>('.eb-tabs__item')
  const active = items[idx]
  if (!active) {
    activeBarStyle.value = { display: 'none' }
    return
  }
  if (isVertical.value) {
    activeBarStyle.value = {
      width: '2px',
      height: `${active.offsetHeight}px`,
      transform: `translateY(${active.offsetTop}px)`,
    }
  } else {
    activeBarStyle.value = {
      width: `${active.offsetWidth}px`,
      transform: `translateX(${active.offsetLeft}px)`,
    }
  }
}

let navResizeObserver: ResizeObserver | null = null
let itemResizeObserver: ResizeObserver | null = null
let barSyncFrame = 0

function syncItemObservation() {
  if (!itemResizeObserver) return
  itemResizeObserver.disconnect()
  const nav = getNavEl()
  if (!nav) return
  nav.querySelectorAll<HTMLElement>('.eb-tabs__item').forEach((el) => itemResizeObserver?.observe(el))
}
const isScrollable = ref(false)

function requestBarSync() {
  if (barSyncFrame) return
  if (typeof requestAnimationFrame === 'function') {
    barSyncFrame = requestAnimationFrame(runBarSync)
  } else {
    barSyncFrame = setTimeout(runBarSync, 16) as unknown as number
  }
}

function runBarSync() {
  barSyncFrame = 0
  updateScrollable()
  updateActiveBar()
}

function updateScrollable() {
  const wrapEl = navScrollRef.value
  const nav = getNavEl()
  if (!wrapEl || !nav) {
    isScrollable.value = false
    return
  }
  isScrollable.value = nav.scrollWidth > wrapEl.clientWidth + 1
}

function scrollActiveIntoView() {
  const wrapEl = navScrollRef.value
  if (!wrapEl || !isScrollable.value) return
  const idx = panes.value.findIndex((p) => p.paneName === currentName.value)
  const item = wrapEl.querySelectorAll<HTMLElement>('.eb-tabs__item')[idx]
  if (!item) return
  if (item.offsetLeft < wrapEl.scrollLeft) {
    wrapEl.scrollTo?.({ left: item.offsetLeft, behavior: 'smooth' })
  } else if (item.offsetLeft + item.offsetWidth > wrapEl.scrollLeft + wrapEl.clientWidth) {
    wrapEl.scrollTo?.({
      left: item.offsetLeft + item.offsetWidth - wrapEl.clientWidth,
      behavior: 'smooth',
    })
  }
}

function handleWheel(e: WheelEvent) {
  if (!isScrollable.value) return
  e.preventDefault()
  navScrollRef.value?.scrollBy?.({ left: e.deltaY })
}

onMounted(() => {
  updateScrollable()
  updateActiveBar()
  if (typeof ResizeObserver !== 'undefined' && navScrollRef.value) {
    navResizeObserver = new ResizeObserver(() => requestBarSync())
    navResizeObserver.observe(navScrollRef.value)
    const nav = getNavEl()
    if (nav) navResizeObserver.observe(nav)
    itemResizeObserver = new ResizeObserver(() => requestBarSync())
    syncItemObservation()
  }
  nextTick(() => syncItemA11y())
})

onUpdated(() => {
  syncItemA11y()
})

watch(
  () => [panes.value.length, panes.value.map((p) => p.paneName).join(','), resolvedTabPosition.value, props.type],
  () =>
    nextTick(() => {
      updateScrollable()
      updateActiveBar()
      syncItemA11y()
      syncItemObservation()
    }),
)

onBeforeUnmount(() => {
  navResizeObserver?.disconnect()
  navResizeObserver = null
  itemResizeObserver?.disconnect()
  itemResizeObserver = null
  if (barSyncFrame) {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(barSyncFrame)
    else clearTimeout(barSyncFrame)
    barSyncFrame = 0
  }
  panes.value = []
})

defineExpose({
  currentName,
  updateActiveBar,
})
</script>

<style src="./style.css"></style>
