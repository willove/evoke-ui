<template>
  <div
    class="eb-tabs"
    :class="[`eb-tabs--${tabPosition}`, `eb-tabs--${type}`, { 'is-top': tabPosition === 'top' }]"
  >
    <div class="eb-tabs__header" :class="[`is-${tabPosition}`]">
      <div class="eb-tabs__nav-wrap" :class="[`is-${tabPosition}`, { 'is-scrollable': isScrollable }]">
        <div ref="navScrollRef" class="eb-tabs__nav-scroll" @wheel="handleWheel">
          <div
            ref="navRef"
            class="eb-tabs__nav"
            :class="[`is-${tabPosition}`]"
            role="tablist"
            :aria-orientation="isVertical ? 'vertical' : 'horizontal'"
          >
            <div
              class="eb-tabs__active-bar"
              :class="[`is-${tabPosition}`]"
              :style="activeBarStyle"
              role="presentation"
              aria-hidden="true"
            />
            <div
              v-for="pane in panes"
              :key="pane.paneName"
              :id="idsOf(pane).tab"
              class="eb-tabs__item"
              :class="[
                `is-${tabPosition}`,
                {
                  'is-active': pane.paneName === currentName,
                  'is-disabled': pane.disabled,
                  'is-closable': pane.closable,
                },
              ]"
              role="tab"
              :aria-selected="pane.paneName === currentName"
              :aria-controls="idsOf(pane).panel"
              :aria-disabled="pane.disabled || undefined"
              :tabindex="pane.paneName === currentName && !pane.disabled ? 0 : -1"
              @click="handleTabClick(pane)"
              @keydown.enter="handleTabClick(pane)"
              @keydown.space.prevent="handleTabClick(pane)"
              @keydown="handleTabKeydown"
            >
              <span class="eb-tabs__item-text">
                <component :is="pane.slots.label?.()" v-if="pane.slots.label" />
                <template v-else>{{ pane.label }}</template>
              </span>
              <eb-icon
                v-if="pane.closable && editable === false"
                class="eb-tabs__close-icon"
                name="close"
                @click.stop="handleTabRemove(pane)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="eb-tabs__content">
      <slot />
    </div>
  </div>
</template>

<script setup>
/**
 * EbTabs — 标签页
 * type：''（默认线条）/ card / border-card；tabPosition：top/right/bottom/left
 * 子 TabPane 注册模式；v-model 当前激活
 *
 * 选中条几何跟随：nav 是块级 flex，宽度恒等于容器，标签文字变宽不会改变 nav 的盒子，
 * 只观察 nav 的 ResizeObserver 永远不会触发。这里改为逐个观察 .eb-tabs__item，
 * 并在同一帧内合并重算（updateScrollable + updateActiveBar）。
 * 无障碍：APG tabs pattern（tablist / tab / aria-selected / aria-controls / 面板回指）。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRef, useId, watch } from 'vue'
import EbIcon from '../icon/index.vue'
import { provideTabsContext } from './tabs-context'

defineOptions({ name: 'EbTabs' })

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  type: {
    type: String,
    default: '',
    validator: (v) => ['', 'card', 'border-card'].includes(v),
  },
  tabPosition: {
    type: String,
    default: 'top',
    validator: (v) => ['top', 'right', 'bottom', 'left'].includes(v),
  },
  closable: { type: Boolean, default: false },
  editable: { type: Boolean, default: false },
  /** 懒渲染（激活过才渲染） */
  lazy: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'tab-click', 'tab-change', 'tab-remove', 'edit'])

const panes = ref([])
const navRef = ref(null)
const navScrollRef = ref(null)

const currentName = ref(props.modelValue || '')

const isVertical = computed(() => props.tabPosition === 'left' || props.tabPosition === 'right')

// ─── ARIA id 关联：tab 与 panel 共用一套稳定 id ───
// 键用 paneName 而不是 pane 对象：注册表经过 reactive 包装后是 Proxy，
// pane 侧拿的是原始对象，WeakMap 会认成两个键、分配出两套 id
const uid = useId()
const paneIds = new Map()
let paneIdSeed = 0

function idsOf(pane) {
  const key = `${typeof pane.paneName}:${pane.paneName}`
  let ids = paneIds.get(key)
  if (!ids) {
    ids = { tab: `${uid}-tab-${paneIdSeed}`, panel: `${uid}-panel-${paneIdSeed}` }
    paneIdSeed += 1
    paneIds.set(key, ids)
  }
  return ids
}

// ─── TabPane 注册 ───
function registerPane(pane) {
  if (!panes.value.some((p) => p.paneName === pane.paneName)) {
    panes.value.push(pane)
  }
  // 无激活值时默认第一个
  if (!currentName.value && panes.value.length) {
    currentName.value = panes.value[0].paneName
    emit('update:modelValue', currentName.value)
  }
}

function unregisterPane(pane) {
  panes.value = panes.value.filter((p) => p !== pane)
}

provideTabsContext({
  currentName,
  registerPane,
  unregisterPane,
  lazy: toRef(props, 'lazy'),
  panes,
  idsOf,
})

watch(
  () => props.modelValue,
  (val) => {
    if (val !== undefined && val !== '') currentName.value = val
  }
)

watch(currentName, (val) => {
  emit('update:modelValue', val)
  emit('tab-change', val)
  nextTick(() => {
    updateScrollable()
    updateActiveBar()
    scrollActiveIntoView()
  })
})

// ─── 激活指示条 ───
const activeBarStyle = ref({})

async function updateActiveBar() {
  await nextTick()
  const nav = navRef.value
  if (!nav) return
  const idx = panes.value.findIndex((p) => p.paneName === currentName.value)
  const items = nav.querySelectorAll('.eb-tabs__item')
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

// ─── 尺寸联动：观察每个标签（文字/图标/计数变化、字体加载都会改它的盒子） ───
let navResizeObserver = null
let itemResizeObserver = null
let barSyncFrame = 0

function runBarSync() {
  barSyncFrame = 0
  updateScrollable()
  updateActiveBar()
}

function requestBarSync() {
  if (barSyncFrame) return
  if (typeof requestAnimationFrame === 'function') {
    barSyncFrame = requestAnimationFrame(runBarSync)
  } else {
    barSyncFrame = setTimeout(runBarSync, 16)
  }
}

/** v-for 重排后重新挂观察：item 是渲染结果，不是注册表，换一批就得重挂 */
function observeItems() {
  if (!itemResizeObserver) return
  itemResizeObserver.disconnect()
  const nav = navRef.value
  if (!nav) return
  nav.querySelectorAll('.eb-tabs__item').forEach((el) => itemResizeObserver.observe(el))
}

// ─── 窄容器横向滚动（移动端 / 窄侧栏） ───
// 页签总宽超出容器时进入可滚动态：nav-scroll 放开横向滚动（触控/滚轮皆可），
// 激活页签自动滚入可视区；未溢出时保持原状，滚轮事件放行页面滚动
const isScrollable = ref(false)

function updateScrollable() {
  const wrapEl = navScrollRef.value
  const nav = navRef.value
  if (!wrapEl || !nav) {
    isScrollable.value = false
    return
  }
  isScrollable.value = nav.scrollWidth > wrapEl.clientWidth + 1
}

/** 激活页签滚入可视区 */
function scrollActiveIntoView() {
  const wrapEl = navScrollRef.value
  if (!wrapEl || !isScrollable.value) return
  const idx = panes.value.findIndex((p) => p.paneName === currentName.value)
  const item = wrapEl.querySelectorAll('.eb-tabs__item')[idx]
  if (!item) return
  if (item.offsetLeft < wrapEl.scrollLeft) {
    wrapEl.scrollTo({ left: item.offsetLeft, behavior: 'smooth' })
  } else if (item.offsetLeft + item.offsetWidth > wrapEl.scrollLeft + wrapEl.clientWidth) {
    wrapEl.scrollTo({
      left: item.offsetLeft + item.offsetWidth - wrapEl.clientWidth,
      behavior: 'smooth',
    })
  }
}

function handleWheel(e) {
  if (!isScrollable.value) return
  e.preventDefault()
  navScrollRef.value?.scrollBy({ left: e.deltaY })
}

function handleTabClick(pane) {
  if (pane.disabled) return
  emit('tab-click', pane)
  currentName.value = pane.paneName
}

// 方向键在页签间移动焦点并激活（自动激活，APG tabs 约定）；
// Home/End 跳首末，禁用项跳过；Enter/Space 走 @keydown.enter / @keydown.space
function handleTabKeydown(e) {
  const navKeys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End']
  if (!navKeys.includes(e.key)) return
  const enabled = panes.value.filter((p) => !p.disabled)
  if (!enabled.length) return
  e.preventDefault()
  const curIdx = enabled.findIndex((p) => p.paneName === currentName.value)
  let nextIdx
  if (e.key === 'Home') {
    nextIdx = 0
  } else if (e.key === 'End') {
    nextIdx = enabled.length - 1
  } else {
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown'
    nextIdx = (Math.max(curIdx, 0) + (forward ? 1 : -1) + enabled.length) % enabled.length
  }
  const target = enabled[nextIdx]
  const items = e.currentTarget.parentNode.querySelectorAll('.eb-tabs__item')
  items[panes.value.indexOf(target)]?.focus()
  handleTabClick(target)
}

function handleTabRemove(pane) {
  if (pane.disabled) return
  emit('tab-remove', pane)
  emit('edit', pane.paneName, 'remove')
  unregisterPane(pane)
  if (currentName.value === pane.paneName && panes.value.length) {
    currentName.value = panes.value[0].paneName
  }
}

onMounted(() => {
  updateScrollable()
  updateActiveBar()
  if (typeof ResizeObserver !== 'undefined') {
    // 容器尺寸：窗口缩放 / 侧栏折叠 → 重测溢出与选中条
    navResizeObserver = new ResizeObserver(() => requestBarSync())
    if (navScrollRef.value && navRef.value) {
      navResizeObserver.observe(navScrollRef.value)
      navResizeObserver.observe(navRef.value)
    }
    // 标签尺寸：异步数值、字体加载、i18n 切换 → 选中条跟随
    itemResizeObserver = new ResizeObserver(() => requestBarSync())
    observeItems()
  }
})
watch(
  () => [panes.value.length, props.tabPosition],
  () => nextTick(() => {
    observeItems()
    updateScrollable()
    updateActiveBar()
  })
)

onBeforeUnmount(() => {
  navResizeObserver?.disconnect()
  itemResizeObserver?.disconnect()
  navResizeObserver = null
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
  /** 当前激活 tab */
  activeTab: computed(() => currentName.value),
  /** 手动重算选中条几何（外部数据渲染完成后的应急出口；常规场景已由 item 级 ResizeObserver 自动跟随） */
  updateActiveBar,
})
</script>

<style src="./style.css"></style>
