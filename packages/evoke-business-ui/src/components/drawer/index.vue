<template>
  <Teleport to="body" :disabled="!appendToBody">
    <Transition
      :name="`eb-drawer-fade-${direction}`"
      @after-enter="emit('opened')"
      @after-leave="emit('closed')"
    >
      <div
        v-if="visible"
        class="eb-overlay eb-overlay--drawer"
        :class="{ 'is-modal-blur': modal && modalBlurEnabled, 'is-no-modal': !modal }"
        :style="overlayStyle"
        @click.self="handleOverlayClick"
      >
        <div
          ref="drawerRef"
          class="eb-drawer"
          :class="[`eb-drawer--${direction}`, { 'is-with-header': withHeader, 'is-bordered': bordered, 'is-glass': glass === true, 'no-glass': glass === false }]"
          :style="[drawerStyle, glassVars]"
          role="dialog"
          aria-modal="true"
          :aria-label="title || 'drawer'"
        >
          <header v-if="withHeader" class="eb-drawer__header">
            <slot name="header">
              <span class="eb-drawer__title">{{ title }}</span>
            </slot>
            <button
              v-if="showClose"
              type="button"
              class="eb-drawer__close-btn"
              aria-label="Close"
              @click="handleClose"
            >
              <eb-icon name="close" />
            </button>
          </header>
          <div class="eb-drawer__body">
            <slot v-if="!destroyOnClose || rendered" />
          </div>
          <footer v-if="$slots.footer" class="eb-drawer__footer">
            <slot name="footer" />
          </footer>
          <div
            v-if="resizable"
            class="eb-drawer__resize-handle"
            aria-hidden="true"
            @mousedown.prevent.stop="startResize"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
/**
 * EbDrawer — 抽屉
 * direction: ltr/rtl/ttb/btt；滑入滑出动画按方向
 */
import { computed, nextTick, ref, watch } from 'vue'
import EbIcon from '../icon/index.vue'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useLockScroll } from '../../composables/useLockScroll'
import { useZIndex } from '../../composables/useZIndex'

defineOptions({ name: 'EbDrawer' })

import { useGlassVars } from '../../composables/useGlassVars'
const props = defineProps({
  /** 磨砂玻璃质感：true 强制开 / false 强制关 / 缺省跟随全局（EbConfigProvider 的 glass） */
  glass: { type: Boolean, default: undefined },
  /** 磨砂模糊半径（px）：内联覆盖 --eb-glass-blur 令牌，仅磨砂生效时应用；缺省跟随令牌（14px） */
  blur: { type: [Number, String], default: undefined },
  /** 磨砂饱和度（倍数），内联覆盖 --eb-glass-saturate；缺省跟随令牌 */
  saturate: { type: [Number, String], default: undefined },
  /** 磨砂底色浓度（%），内联覆盖 --eb-glass-bg；缺省跟随令牌 */
  tint: { type: [Number, String], default: undefined },
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  direction: {
    type: String,
    default: 'rtl',
    validator: (v) => ['ltr', 'rtl', 'ttb', 'btt'].includes(v),
  },
  /** 尺寸：水平方向为宽度，垂直方向为高度 */
  size: { type: [String, Number], default: '30%' },
  withHeader: { type: Boolean, default: true },
  showClose: { type: Boolean, default: true },
  destroyOnClose: { type: Boolean, default: false },
  appendToBody: { type: Boolean, default: true },
  modal: { type: Boolean, default: true },
  /** 遮罩层背景模糊虚化（默认开启）：true 跟随 --eb-mask-blur（2px），false 关闭，传数字/字符串可自定义半径 */
  modalBlur: { type: [Boolean, Number, String], default: true },
  /** 浮层外边框与四周留白圆角框架（false 回退贴边抽屉） */
  bordered: { type: Boolean, default: true },
  closeOnClickModal: { type: Boolean, default: true },
  closeOnPressEscape: { type: Boolean, default: true },
  lockScroll: { type: Boolean, default: true },
  beforeClose: { type: Function, default: undefined },
  /** 可沿内侧边缘拖拽调整尺寸 */
  resizable: { type: Boolean, default: false },
  /** 拖拽下限（数字 px，百分比按视口对应轴） */
  minSize: { type: [Number, String], default: 200 },
  /** 拖拽上限（数字 px，百分比按视口对应轴） */
  maxSize: { type: [Number, String], default: '90%' },
})

const emit = defineEmits([
  'update:modelValue',
  'open',
  'opened',
  'close',
  'closed',
  'resize',
])

const drawerRef = ref(null)
const rendered = ref(false)
const { zIndex, next: nextZIndex } = useZIndex()
const { lock, unlock } = useLockScroll()

const visible = computed(() => props.modelValue)

const glassVars = useGlassVars(props)

const modalBlurEnabled = computed(() => props.modalBlur !== false && props.modalBlur !== 0 && props.modalBlur !== '0' && props.modalBlur !== '0px')

const overlayStyle = computed(() => {
  const style = { zIndex: zIndex.value }
  if (typeof props.modalBlur === 'number' && props.modalBlur > 0) {
    style['--eb-drawer-modal-blur'] = `${props.modalBlur}px`
  } else if (typeof props.modalBlur === 'string' && props.modalBlur.trim() && props.modalBlur !== '0' && props.modalBlur !== '0px') {
    style['--eb-drawer-modal-blur'] = /^\d+(\.\d+)?$/.test(props.modalBlur.trim())
      ? `${props.modalBlur.trim()}px`
      : props.modalBlur.trim()
  }
  return style
})

const isVertical = computed(() => props.direction === 'ttb' || props.direction === 'btt')

// ─── 拖拽缩放 ───
/** 拖拽后的尺寸（px）；null 表示沿用 size */
const resizedSize = ref(null)
const resizing = ref(false)

const drawerStyle = computed(() => {
  const raw = resizedSize.value != null
    ? `${resizedSize.value}px`
    : (typeof props.size === 'number' ? `${props.size}px` : props.size)
  if (isVertical.value) {
    return { height: raw }
  }
  return { width: raw }
})

/** 数字按 px，百分比按视口对应轴换算 */
function toPx(value, axisBase) {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim().endsWith('%')) {
    return (axisBase * Number.parseFloat(value)) / 100
  }
  return Number.parseFloat(value) || 0
}

function startResize(e) {
  if (!props.resizable || e.button !== 0) return
  const el = drawerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const vertical = isVertical.value
  const axisBase = vertical ? window.innerHeight : window.innerWidth
  const min = toPx(props.minSize, axisBase)
  const max = toPx(props.maxSize, axisBase)
  // 记录按下时指针与当前边缘的距离，拖拽按位移换算，避免跳变
  const startX = e.clientX
  const startY = e.clientY
  const startSize = vertical ? rect.height : rect.width
  const dir = props.direction

  resizing.value = true
  const onMove = (ev) => {
    let next
    if (dir === 'rtl') next = startSize + (startX - ev.clientX)
    else if (dir === 'ltr') next = startSize + (ev.clientX - startX)
    // ttb 从上滑入、把手在下缘：下拖变高；btt 反之
    else if (dir === 'ttb') next = startSize + (ev.clientY - startY)
    else next = startSize + (startY - ev.clientY)
    const clamped = Math.round(Math.min(max, Math.max(min, next)))
    if (clamped !== resizedSize.value) {
      resizedSize.value = clamped
      emit('resize', clamped)
    }
  }
  const onUp = () => {
    resizing.value = false
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    document.body.classList.remove('eb-drawer-resizing')
    if (resizedSize.value != null) emit('resize', resizedSize.value)
  }
  document.body.classList.add('eb-drawer-resizing')
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

const { activate, deactivate } = useFocusTrap(drawerRef, {
  escapeDeactivates: true,
  onEscape: () => {
    if (props.closeOnPressEscape) handleClose()
  },
})

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      // 每次打开从全局队列取号：后打开的浮层必须压住此前打开的一切（抽屉/对话框/动作面板
      // 此前只在 setup 取一次号，挂载早、打开晚就会被后来的浮层盖住）
      nextZIndex()
      emit('open')
      rendered.value = true
      // 每次打开回到 size 声明的尺寸，避免上次拖拽结果带到新会话
      resizedSize.value = null
      if (props.lockScroll) lock()
      nextTick(() => activate())
    } else {
      if (props.lockScroll) unlock()
      deactivate()
      if (props.destroyOnClose) {
        rendered.value = false
      }
    }
  },
  { immediate: true }
)

function handleOverlayClick(e) {
  if (!props.modal || !props.closeOnClickModal) return
  if (e.target === e.currentTarget) handleClose()
}

function handleClose() {
  if (props.beforeClose) {
    props.beforeClose(() => {
      emit('update:modelValue', false)
      emit('close')
    })
    return
  }
  emit('update:modelValue', false)
  emit('close')
}

defineExpose({
  visible,
  handleClose,
  ref: drawerRef,
})
</script>

<style src="./style.css"></style>
