<template>
  <Transition name="eb-inspector-mask">
    <button
      v-if="showBackdrop()"
      class="eb-inspector__backdrop"
      :class="{ 'is-modal-blur': blurEnabled }"
      :style="backdropStyle"
      type="button"
      tabindex="-1"
      aria-label="关闭详情"
      @click="close"
    />
  </Transition>
  <Transition name="eb-inspector">
    <aside
      v-show="renderVisible()"
      v-content-sync
      ref="rootRef"
      class="eb-inspector"
      :class="{ 'is-docked': docked }"
      tabindex="-1"
      :role="isModal ? 'dialog' : 'complementary'"
      :aria-modal="isModal ? 'true' : null"
      aria-label="详情面板"
    >
      <header class="eb-inspector__header">
        <slot name="header">
          <div class="eb-inspector__heading">
            <h2 class="eb-inspector__title">{{ title }}</h2>
            <p v-if="subtitle" class="eb-inspector__subtitle">{{ subtitle }}</p>
          </div>
        </slot>
        <button
          ref="closeRef"
          class="eb-inspector__close"
          type="button"
          aria-label="关闭详情"
          @click="close"
        >
          <eb-icon name="close" :size="18" />
        </button>
      </header>
      <div class="eb-inspector__body">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="eb-inspector__footer">
        <slot name="footer" />
      </footer>
    </aside>
  </Transition>
</template>

<script setup>
/**
 * EbInspector — 上下文面板（EbDataWorkspace 的 #inspector 插槽）
 * 桌面端可固定在应用壳右缘（docked，浮起、不挤动主内容）或随文档流同屏；
 * 窄屏一律转为模态抽屉。默认带遮罩（与 Drawer 同义），Esc 统一关闭。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import EbIcon from '../icon/index.vue'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useLockScroll } from '../../composables/useLockScroll'
import { registerOpenPopper, registerOverlayLayer } from '../../composables/usePopperStack'
import { hasSlotContent } from '../../utils/slots'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  /**
   * 桌面端固定在应用壳右缘、浮在内容之上，**不占内容宽度**。
   * 默认就是这种浮层：打开与关闭都不改变页头、挂件与主内容的宽度与位置。
   * 传 false 得到一个嵌在自定义 flex 布局里的 sticky 列（会占位），只在宿主自己管理布局时用。
   */
  docked: { type: Boolean, default: true },
  /**
   * 遮罩：默认开。上下文面板是「只看这一条」的专注态，与 Drawer 同语义——页面压暗、
   * 滚动锁定、点遮罩即关闭。需要「面板开着也能继续点别的行」的对照式浏览时传 false，
   * 面板回到完全不遮挡页面的浮起态。
   */
  modal: { type: Boolean, default: true },
  /**
   * 遮罩形态，写法同 Drawer：false 只要半透明底色；true 走默认强度（--eb-mask-blur，2px）；
   * 数字或 '8px' 指定强度。
   */
  modalBlur: { type: [Boolean, Number, String], default: true },
  /** 打开时锁定页面滚动；只在有遮罩时生效 */
  lockScroll: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'close'])

const slots = useSlots()
/**
 * 两条可见性通道各司其职，避免在非渲染上下文调用 slot 函数（Vue 会报 slot invoked outside render）：
 * 1. renderVisible() / showBackdrop() 是普通函数，只在模板 v-show / v-if（渲染 effect）内直接调用，不走 computed 缓存；
 * 2. contentVisible 只含普通布尔值，由元素指令在补丁完成后从真实 DOM 子节点同步（<aside> 位于 Transition 插槽内，
 *    其内容变化只触发 Transition 的渲染 effect，外层组件 onUpdated 不一定执行，故用指令 updated 钩子兜底）。
 */
function renderVisible() {
  return props.modelValue && hasSlotContent(slots.default)
}
const contentVisible = ref(false)

function syncContentFromDom() {
  const body = rootRef.value?.querySelector(':scope > .eb-inspector__body')
  let has = false
  if (body) {
    has = Array.from(body.childNodes).some((node) => {
      if (node.nodeType === 8) return false // Comment
      if (node.nodeType === 3) return Boolean(node.textContent?.trim())
      return true
    })
  }
  if (contentVisible.value !== has) contentVisible.value = has
}

const vContentSync = {
  mounted: syncContentFromDom,
  updated: syncContentFromDom,
}

/**
 * 有遮罩才谈得上「模态」：同时决定 role/aria-modal、焦点圈禁与滚动锁。
 *
 * 遮罩只属于「浮起形态」（docked 浮在内容之上；窄屏整条贴边）。`docked=false` 的
 * 流内并排面板本身是布局的一列，给它铺一层盖住整页的灰没有意义，所以那种形态不遮罩。
 */
const isOpen = computed(() => props.modelValue && contentVisible.value)
const isModal = computed(
  () => props.modal && isOpen.value && (props.docked || isMobile.value),
)

/** 遮罩只在模板渲染中调用，无内容时当帧撤掉，不留挡住页面的灰 */
function showBackdrop() {
  return props.modal && renderVisible() && (props.docked || isMobile.value)
}

const blurEnabled = computed(() => {
  const value = props.modalBlur
  return value !== false && value !== 0 && value !== '0' && value !== '0px'
})

/** 强度可被实例覆盖；未传时落到 --eb-inspector-modal-blur → --eb-mask-blur（2px） */
const backdropStyle = computed(() => {
  const value = props.modalBlur
  if (typeof value === 'number' && value > 0) {
    return { '--eb-inspector-modal-blur': `${value}px` }
  }
  if (typeof value === 'string' && value.trim() && !/^0(px)?$/.test(value.trim())) {
    const trimmed = value.trim()
    return {
      '--eb-inspector-modal-blur': /^\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed,
    }
  }
  return undefined
})

const rootRef = ref(null)
const closeRef = ref(null)
const isMobile = ref(false)
const usingTrap = ref(false)
let previouslyFocused = null
let mediaQuery = null

const { activate, deactivate } = useFocusTrap(rootRef, {
  initialFocus: false,
  escapeDeactivates: false,
  onEscape: close,
})

const { lock, unlock } = useLockScroll()
/** 滚动锁是计数式的，自己记住持锁状态，避免重复 lock 让计数悬空 */
let scrollLocked = false

function syncScrollLock() {
  const need = isModal.value && props.lockScroll
  if (need === scrollLocked) return
  scrollLocked = need
  need ? lock() : unlock()
}

function syncMobile() {
  isMobile.value = Boolean(mediaQuery?.matches)
}

let closeEmittedForCycle = false

function close() {
  if (!props.modelValue || closeEmittedForCycle) return
  closeEmittedForCycle = true
  emit('update:modelValue', false)
  emit('close')
}

/** 统一浮起层栈的 Esc 仲裁入口（不再在 document 上自挂 Escape 监听） */
function handleLayerClose(reason) {
  if (
    reason === 'escape-key' &&
    typeof document !== 'undefined' &&
    document.querySelector('.eb-overlay, .eb-command-palette')
  ) return
  close()
}

/** 登记到统一浮起层栈的注销函数（显示时挂上，隐藏/卸载时摘掉） */
let unregisterFromStack = null
let unregisterOverlayLayer = null

function unregisterAllStacks() {
  if (unregisterFromStack) {
    unregisterFromStack()
    unregisterFromStack = null
  }
  if (unregisterOverlayLayer) {
    unregisterOverlayLayer()
    unregisterOverlayLayer = null
  }
}

let openCycle = 0
watch(
  isOpen,
  async (open) => {
    const cycle = ++openCycle
    if (open) {
      closeEmittedForCycle = false
      if (!unregisterFromStack) unregisterFromStack = registerOpenPopper(close)
      if (!unregisterOverlayLayer) {
        unregisterOverlayLayer = registerOverlayLayer({
          close: handleLayerClose,
          isOpen: () => isOpen.value,
          closeOnEscape: true,
        })
      }
    } else {
      closeEmittedForCycle = false
      unregisterAllStacks()
    }
    if (typeof document === 'undefined') return
    if (open) {
      previouslyFocused = document.activeElement
      syncScrollLock()
      await nextTick()
      // 快速 开→关 时，过期的打开回调不得在关闭后重新激活焦点圈禁
      if (cycle !== openCycle || !contentVisible.value || !props.modelValue) return
      if (isMobile.value || isModal.value) {
        usingTrap.value = true
        activate()
        closeRef.value?.focus({ preventScroll: true })
      } else {
        rootRef.value?.focus({ preventScroll: true })
      }
    } else {
      syncScrollLock()
      if (usingTrap.value) {
        usingTrap.value = false
        deactivate()
      } else {
        previouslyFocused?.focus?.({ preventScroll: true })
      }
      previouslyFocused = null
    }
  },
  { immediate: true, flush: 'sync' },
)

// 打开状态下改 modal / lock-scroll 或窄屏切换：滚动锁要立即跟上，不必等下一次开合
watch([isModal, () => props.lockScroll], syncScrollLock)

onMounted(() => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    mediaQuery = window.matchMedia('(max-width: 1220px)')
    syncMobile()
    mediaQuery.addEventListener?.('change', syncMobile)
  }
})

onBeforeUnmount(() => {
  openCycle += 1
  mediaQuery?.removeEventListener?.('change', syncMobile)
  if (usingTrap.value) deactivate()
  if (scrollLocked) {
    scrollLocked = false
    unlock()
  }
  unregisterAllStacks()
})
</script>

<style src="./style.css"></style>
