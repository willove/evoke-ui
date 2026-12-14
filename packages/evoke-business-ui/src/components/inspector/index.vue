<template>
  <Transition name="eb-inspector-mask">
    <button
      v-if="showBackdrop"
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
      v-show="isVisible()"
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
import { registerOpenPopper } from '../../composables/usePopperStack'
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
 * 面板是否真的该显示。
 *
 * 两个条件缺一不可：
 *  - modelValue：业务明确要求打开
 *  - 插槽有实际内容
 *
 * 面板是一块固定的白色卡片（桌面 fixed 浮在内容上），没有内容时它只剩一个
 * 360px 宽的空白壳。切页时业务若只清了数据（inspected = null）、没关开合状态，
 * 页面上就会留下一块白——这正是「切换新页面后浮层变白」的形态。
 */
function isVisible() {
  return props.modelValue && hasSlotContent(slots.default)
}

/**
 * 有遮罩才谈得上「模态」：同时决定 role/aria-modal、焦点圈禁与滚动锁。
 *
 * 遮罩只属于「浮起形态」（docked 浮在内容之上；窄屏整条贴边）。`docked=false` 的
 * 流内并排面板本身是布局的一列，给它铺一层盖住整页的灰没有意义，所以那种形态不遮罩。
 */
const isModal = computed(
  () => props.modal && isVisible() && (props.docked || isMobile.value),
)

/** 遮罩跟着面板走：没有内容时不铺一层挡住页面却没东西看的灰 */
const showBackdrop = computed(() => isModal.value)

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

function onKeydown(event) {
  if (event.key !== 'Escape' || event.defaultPrevented) return
  // 对话框 / 命令面板等上层浮层先消费 Esc，底层 Inspector 不再跟随关闭
  if (document.querySelector('.eb-overlay, .eb-command-palette')) return
  close()
}

function close() {
  if (!props.modelValue) return
  emit('update:modelValue', false)
  emit('close')
}

/** 登记到统一浮起层栈的注销函数（显示时挂上，隐藏/卸载时摘掉） */
let unregisterFromStack = null

watch(
  isVisible,
  async (open) => {
    // 与 popper 同一条栈：页面/视图切换时 closeAllPoppers() 一次收起，
    // 不必依赖业务方同时记得清理「数据」和「开合」两个状态
    if (open) {
      if (!unregisterFromStack) unregisterFromStack = registerOpenPopper(close)
    } else if (unregisterFromStack) {
      unregisterFromStack()
      unregisterFromStack = null
    }
    if (typeof document === 'undefined') return
    if (open) {
      previouslyFocused = document.activeElement
      syncScrollLock()
      await nextTick()
      // 有遮罩就是模态：整页被压暗，键盘焦点也该留在面板里（窄屏一直如此）
      if (isMobile.value || isModal.value) {
        usingTrap.value = true
        activate()
        closeRef.value?.focus({ preventScroll: true })
      } else {
        rootRef.value?.focus({ preventScroll: true })
      }
      document.addEventListener('keydown', onKeydown)
    } else {
      document.removeEventListener('keydown', onKeydown)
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
  { immediate: true },
)

// 打开状态下改 modal / lock-scroll：遮罩与滚动锁要立即跟上，不必等下一次开合
watch([() => props.modal, () => props.lockScroll], syncScrollLock)

onMounted(() => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    mediaQuery = window.matchMedia('(max-width: 1220px)')
    syncMobile()
    mediaQuery.addEventListener?.('change', syncMobile)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') document.removeEventListener('keydown', onKeydown)
  mediaQuery?.removeEventListener?.('change', syncMobile)
  if (usingTrap.value) deactivate()
  if (scrollLocked) {
    scrollLocked = false
    unlock()
  }
  if (unregisterFromStack) {
    unregisterFromStack()
    unregisterFromStack = null
  }
})
</script>

<style src="./style.css"></style>
