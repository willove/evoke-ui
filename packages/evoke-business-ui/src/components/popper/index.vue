<template>
  <div
    v-if="!virtualTriggering"
    ref="referenceRef"
    class="eb-popper-trigger"
    style="display: inline-flex"
    :data-state="show ? 'open' : 'closed'"
    v-bind="triggerAttrs"
  >
    <TriggerAria
      :aria-haspopup="ariaHaspopup || undefined"
      :aria-expanded="ariaHaspopup ? String(show) : undefined"
      :aria-describedby="describedBy && show && contentId ? contentId : undefined"
    >
      <slot name="trigger" />
    </TriggerAria>
  </div>
  <Teleport to="body">
    <Transition name="eb-popper-mask">
      <div
        v-if="show && modalActive"
        class="eb-popper-mask"
        :class="{ 'is-modal-blur': modalBlurEnabled }"
        :style="maskStyle"
        aria-hidden="true"
      />
    </Transition>
    <Transition :name="transitionName" @after-leave="onAfterLeave">
      <div
        v-if="show"
        ref="floatingRef"
        class="eb-popper"
        :class="[popperClass, { 'is-modal': modalActive }]"
        :style="{ zIndex }"
        :role="contentRole || undefined"
        :id="contentId || undefined"
        :aria-label="contentAriaLabel || undefined"
        :aria-modal="modalActive ? 'true' : undefined"
      >
        <slot />
        <span v-if="showArrow" ref="arrowRef" class="eb-popper__arrow" />
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
/**
 * EbPopper — 浮层基座（内部核心组件，Tooltip/Popover/Dropdown/Select 弹层共用）
 * useFloating 驱动定位；trigger 语义：hover/click/focus/contextmenu；
 * virtual-triggering 模式下外部传 virtual-ref
 */
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch, nextTick, cloneVNode, defineComponent, Fragment } from 'vue'
import { useFloating } from '../../composables/useFloating'
import { useZIndex } from '../../composables/useZIndex'
import { useLockScroll } from '../../composables/useLockScroll'
import { registerOpenPopper } from '../../composables/usePopperStack'
import { useSelfOverlayLayer } from './overlayLayer'
import { on as onEvent } from '../../utils/events'
import { contains, inBrowser } from '../../utils/dom'

defineOptions({ name: 'EbPopper', inheritAttrs: false })

const props = defineProps({
  /** 挂载方向（floating-ui placement） */
  placement: { type: String, default: 'bottom' },
  /** 触发方式 */
  trigger: {
    type: String,
    default: 'hover',
    validator: (v) => ['hover', 'click', 'focus', 'contextmenu', 'manual'].includes(v),
  },
  /** 浮层显隐（manual 模式） */
  visible: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  showAfter: { type: Number, default: 0 },
  hideAfter: { type: Number, default: 200 },
  /** 延迟隐藏期间 hover 浮层本体可取消关闭 */
  hideOnBlur: { type: Boolean, default: true },
  showArrow: { type: Boolean, default: false },
  /**
   * 遮罩：开启后浮层外的页面被隔断（滚动锁定、点遮罩关闭），与 Drawer / Dialog 的 modal 同一语义。
   * hover 型浮层（Tooltip）不生效——鼠标移开就关，遮罩只会让画面闪。
   */
  modal: { type: Boolean, default: false },
  /**
   * 遮罩形态，与 Drawer 的 modal-blur 同一套写法，强度按浮层调轻：
   *   false       只要半透明底色
   *   true        默认强度的高斯模糊（--eb-mask-blur，2px）
   *   8 / '8px'   指定强度
   */
  modalBlur: { type: [Boolean, Number, String], default: true },
  popperClass: { type: [String, Array, Object], default: '' },
  transitionName: { type: String, default: 'eb-popper-fade' },
  /** 虚拟触发：外部传入元素 ref */
  virtualTriggering: { type: Boolean, default: false },
  virtualRef: { type: Object, default: null },
  /** 主轴偏移 */
  offset: { type: Number, default: 8 },
  /** 浮层最小宽度跟随参考元素（Select/Dropdown） */
  matchWidth: { type: Boolean, default: false },
  /** 浮层内容语义角色；传空串则不设 role，由内部内容自带语义 */
  contentRole: { type: String, default: 'tooltip' },
  /** 浮层内容 id，供 aria-describedby 指向 */
  contentId: { type: String, default: '' },
  /** 浮层内容无障碍名称（alertdialog / dialog 用） */
  contentAriaLabel: { type: String, default: '' },
  /** 触发元素 aria-haspopup，设置后自动维护 aria-expanded */
  ariaHaspopup: { type: String, default: '' },
  /** 打开时给触发元素挂 aria-describedby（Tooltip） */
  describedBy: { type: Boolean, default: false },
})

const emit = defineEmits(['show', 'hide'])

/**
 * 触发元素 aria 透传：把 aria-* 合并到槽里的真实元素（button/input），
 * 而不是留在 .eb-popper-trigger 包装层——读屏聚焦的是内部元素。
 * 多根/文本槽无法合并时原样返回，不阻断渲染。
 */
const TriggerAria = defineComponent({
  name: 'EbPopperTriggerAria',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    /** 槽首节点可能是 Fragment（多根/模板包裹），向下找到第一个真实元素 vnode */
    function firstElement(nodes) {
      for (const node of nodes ?? []) {
        if (!node || typeof node === 'string' || typeof node === 'number') continue
        if (node.type === Fragment) {
          const found = firstElement(node.children)
          if (found) return found
          continue
        }
        return node
      }
      return null
    }
    return () => {
      const nodes = slots.default?.() ?? []
      const target = firstElement(nodes)
      if (!target) return nodes
      return cloneVNode(target, attrs, true)
    }
  },
})

const attrs = useAttrs()
// trigger 容器透传 attrs（class 等），浮层不透传
const triggerAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))

const referenceRef = ref(null)
const floatingRef = ref(null)
const arrowRef = ref(null)
const show = ref(false)

const { zIndex, next: nextZIndex } = useZIndex()
const { lock, unlock } = useLockScroll()

/**
 * 遮罩只在非 hover 触发的浮层上生效。
 * hover 型（Tooltip）鼠标移开就关，遮罩会让画面频繁闪，判为不适用而不是报错。
 */
const modalActive = computed(() => props.modal && props.trigger !== 'hover')

const modalBlurEnabled = computed(
  () =>
    modalActive.value &&
    props.modalBlur !== false &&
    props.modalBlur !== 0 &&
    props.modalBlur !== '0' &&
    props.modalBlur !== '0px',
)

/** 遮罩紧跟浮层：zIndex - 1；强度可被实例覆盖，未传时落到令牌 --eb-mask-blur */
const maskStyle = computed(() => {
  const style = { zIndex: zIndex.value - 1 }
  const value = props.modalBlur
  if (typeof value === 'number' && value > 0) {
    style['--eb-popper-modal-blur'] = `${value}px`
  } else if (typeof value === 'string' && value.trim() && !/^0(px)?$/.test(value.trim())) {
    style['--eb-popper-modal-blur'] = /^\d+(\.\d+)?$/.test(value.trim())
      ? `${value.trim()}px`
      : value.trim()
  }
  return style
})

/** 滚动锁是计数式的，自己记住是否已锁，避免重复 lock 让计数悬空 */
let maskLocked = false

function syncMaskScroll() {
  const need = show.value && modalActive.value
  if (need === maskLocked) return
  maskLocked = need
  need ? lock() : unlock()
}

watch(modalActive, syncMaskScroll)

// virtual-triggering：参考元素来自外部（.value 解包，供事件绑定/定位消费）
const effectiveReference = computed(() =>
  props.virtualTriggering ? props.virtualRef : referenceRef.value
)

const {
  update: updatePosition,
  show: activateFloating,
  hide: deactivateFloating,
} = useFloating({
  reference: effectiveReference,
  floating: floatingRef,
  arrow: arrowRef,
  placement: props.placement,
  offset: props.offset,
  autoUpdate: true,
  // 触发器随滚动越出视口：浮层自动收起（触发器不可见后浮层不应悬空/叠在站点顶栏上）
  onReferenceEscape: () => deactivateFloating(),
})

let showTimer = null
let hideTimer = null
/** 登记到全局浮层栈的注销函数（打开时挂上，关闭/卸载时摘掉） */
let unregisterPopper = null

function clearTimers() {
  if (showTimer) {
    clearTimeout(showTimer)
    showTimer = null
  }
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

async function open() {
  if (props.disabled || show.value) return
  clearTimers()
  if (props.showAfter > 0) {
    showTimer = setTimeout(doOpen, props.showAfter)
  } else {
    doOpen()
  }
}

async function doOpen() {
  // 走全局队列取号，与抽屉/对话框/下拉/级联同一条带子：浮层打开时高于此前的一切，
  // 之后在浮层里打开的控件（例如弹层内嵌 Select 的下拉）再取到更高的号，不会压在浮层下面。
  // 此前这里是 2000 + random(0..99)，落在同一条带子里却和计数器没有先后关系，浮层里的
  // 下拉有约八成概率被浮层本身盖住（收件箱「更多操作 → 选择成员」即此症状）。
  nextZIndex()
  show.value = true
  syncMaskScroll()
  emit('show')
  // 登记到全局浮层栈：页面/视图切换时可由 closeAllPoppers() 一次收起，
  // 不必依赖「父组件正好是 v-if 卸载」这一条路径
  if (!unregisterPopper) {
    unregisterPopper = registerOpenPopper(() => {
      clearTimers()
      doClose()
      unregisterPopper = null
    })
  }
  await nextTick()
  // activateFloating 内部 update + 启动 autoUpdate（滚动跟随的关键）
  await activateFloating()
  // matchWidth：浮层最小宽度 = 参考元素宽度（Select 下拉）
  if (props.matchWidth) {
    const ref = effectiveReference.value
    const el = floatingRef.value
    if (ref && el) {
      el.style.minWidth = `${ref.offsetWidth || ref.getBoundingClientRect?.()?.width || 0}px`
    }
  }
}

function close() {
  if (!show.value) return
  clearTimers()
  if (props.hideAfter > 0) {
    hideTimer = setTimeout(doClose, props.hideAfter)
  } else {
    doClose()
  }
}

function doClose() {
  if (!show.value) return
  show.value = false
  syncMaskScroll()
  deactivateFloating()
  emit('hide')
  if (unregisterPopper) {
    unregisterPopper()
    unregisterPopper = null
  }
}

// Esc 由全局自绘弹层栈统一仲裁（capture 阶段只关栈顶并阻断冒泡，不误关底层 Reka Dialog）
const { shouldCloseOnOutsideClick } = useSelfOverlayLayer(show, {
  isOpen: () => show.value,
  close: () => doClose(),
  el: () => floatingRef.value,
  zIndex: () => zIndex.value,
})

function toggle() {
  show.value ? close() : open()
}

function onAfterLeave() {
  /* 预留 */
}

// ─── 事件绑定（trigger 语义） ───
const cleanups = []

function bindEvents() {
  if (!inBrowser()) return
  const ref = effectiveReference.value
  if (!ref) return

  if (props.trigger === 'hover') {
    cleanups.push(onEvent(ref, 'mouseenter', open))
    cleanups.push(onEvent(ref, 'mouseleave', () => close()))
    bindFloatingHover()
  } else if (props.trigger === 'click') {
    cleanups.push(
      onEvent(ref, 'click', (e) => {
        e.stopPropagation()
        toggle()
      })
    )
  } else if (props.trigger === 'focus') {
    cleanups.push(onEvent(ref, 'focusin', open))
    cleanups.push(onEvent(ref, 'focusout', close))
  } else if (props.trigger === 'contextmenu') {
    cleanups.push(
      onEvent(ref, 'contextmenu', (e) => {
        e.preventDefault()
        open()
      })
    )
  }
}

// 浮层 hover 保活：floating 元素 v-if 惰性渲染，须在 DOM 就绪后绑定
// （onEvent 只接受真实 EventTarget，传 Vue ref 会静默失败）
let floatingHoverCleanup = []
function bindFloatingHover() {
  floatingHoverCleanup.splice(0).forEach((off) => off())
  if (props.trigger !== 'hover' || !props.hideOnBlur) return
  const el = floatingRef.value
  if (!el) return
  floatingHoverCleanup.push(onEvent(el, 'mouseenter', clearTimers))
  floatingHoverCleanup.push(
    onEvent(el, 'mouseleave', () => {
      if (props.trigger === 'hover') close()
    })
  )
}

watch(floatingRef, (el) => {
  if (el) bindFloatingHover()
  else floatingHoverCleanup.splice(0).forEach((off) => off())
})

// 全局点击关闭（click/contextmenu trigger）；Esc 由 registerOverlayLayer 层栈统一处理
function onGlobalPointerDown(e) {
  if (!show.value) return
  const ref = effectiveReference.value
  if (contains(ref, e.target) || contains(floatingRef.value, e.target)) return
  if (!shouldCloseOnOutsideClick(e)) return
  doClose()
}

function bindGlobal() {
  if (!inBrowser()) return
  cleanups.push(onEvent(document, 'pointerdown', onGlobalPointerDown, { capture: true }))
}

// 挂载后同步绑定（referenceRef 此时已填充，事件立即可用）
onMounted(() => {
  if (props.trigger !== 'manual') {
    bindEvents()
  }
  bindGlobal()
})

// trigger/参考元素变化时重绑（virtual-ref 动态场景：换参考元素即换绑定目标，
// 与 onMounted 同条件——虚拟模式此前被排除在此门外，换 ref 后旧监听被解绑却不再重绑）
watch(
  () => [props.trigger, effectiveReference.value],
  () => {
    unbindAll()
    if (props.trigger !== 'manual') {
      bindEvents()
    }
    bindGlobal()
  }
)

// manual 模式：外部 visible 控制
watch(
  () => props.visible,
  (val) => {
    if (props.trigger !== 'manual') return
    val ? open() : doClose()
  },
  { immediate: true }
)

watch(
  () => props.disabled,
  (val) => {
    if (val) doClose()
  }
)

function unbindAll() {
  cleanups.splice(0).forEach((off) => off())
}

onBeforeUnmount(() => {
  clearTimers()
  floatingHoverCleanup.splice(0).forEach((off) => off())
  unbindAll()
  if (maskLocked) {
    maskLocked = false
    unlock()
  }
  // 组件已不存在，从全局栈摘掉，避免 closeAllPoppers() 命中失效实例
  if (unregisterPopper) {
    unregisterPopper()
    unregisterPopper = null
  }
  // Transition 的 leave 与父组件卸载同帧时，leave 可能挂起，容器会以空壳留在
  // body 上（切换页面后看到的那块白）。这里直接摘掉节点，Vue 随后的移除会因
  // 父节点已空而跳过，不会重复删除。
  const el = floatingRef.value
  if (el && el.parentNode) el.parentNode.removeChild(el)
})

defineExpose({
  show,
  open,
  close,
  update: updatePosition,
  referenceRef,
  floatingRef,
})
</script>

<style src="./style.css"></style>
