<template>
  <Teleport v-if="appendToBody" to="body" :disabled="!ready">
    <Transition
      name="eb-dialog-fade"
      @after-enter="emit('opened')"
      @after-leave="emit('closed')"
    >
      <div
        v-if="visible"
        class="eb-overlay"
        :class="{ 'is-modal-blur': modalBlurEnabled }"
        :style="overlayStyle"
        @click.self="handleOverlayClick"
      >
        <div
          ref="dialogRef"
          class="eb-overlay-dialog"
          @click.self="handleOverlayClick"
        >
          <div
            class="eb-dialog"
            :class="[
              sizeClass,
              {
                'is-fullscreen': fullscreen,
                'is-align-center': alignCenter,
                'is-draggable': draggable,
                'is-glass': glass === true,
                'no-glass': glass === false,
              },
            ]"
            :style="[dialogStyle, glassVars]"
            role="dialog"
            aria-modal="true"
            :aria-labelledby="(title || $slots.header) ? titleId : undefined"
            :aria-label="(title || $slots.header) ? undefined : t('common.dialog')"
          >
            <header class="eb-dialog__header" :id="titleId" @mousedown="startDrag">
              <slot name="header">
                <span class="eb-dialog__title">{{ title }}</span>
              </slot>
              <button
                v-if="showClose"
                type="button"
                class="eb-dialog__headerbtn"
                :aria-label="t('common.close')"
                @click="handleClose"
              >
                <eb-icon name="close" />
              </button>
            </header>
            <div class="eb-dialog__body">
              <slot v-if="!destroyOnClose || rendered" />
            </div>
            <footer v-if="$slots.footer" class="eb-dialog__footer">
              <slot name="footer" />
            </footer>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 内联模式（appendToBody=false） -->
  <Transition
    v-else
    name="eb-dialog-fade"
    @after-enter="emit('opened')"
    @after-leave="emit('closed')"
  >
    <div
      v-if="visible"
      class="eb-overlay"
      :class="{ 'is-modal-blur': modalBlurEnabled }"
      :style="overlayStyle"
      @click.self="handleOverlayClick"
    >
      <div ref="dialogRef" class="eb-overlay-dialog" @click.self="handleOverlayClick">
        <div
          class="eb-dialog"
          :class="[{ 'is-fullscreen': fullscreen, 'is-align-center': alignCenter, 'is-draggable': draggable, 'is-glass': glass === true, 'no-glass': glass === false }]"
          :style="dialogStyle"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="(title || $slots.header) ? titleId : undefined"
          :aria-label="(title || $slots.header) ? undefined : t('common.dialog')"
        >
          <header class="eb-dialog__header" :id="titleId" @mousedown="startDrag">
            <slot name="header">
              <span class="eb-dialog__title">{{ title }}</span>
            </slot>
            <button
              v-if="showClose"
              type="button"
              class="eb-dialog__headerbtn"
              :aria-label="t('common.close')"
              @click="handleClose"
            >
              <eb-icon name="close" />
            </button>
          </header>
          <div class="eb-dialog__body">
            <slot v-if="!destroyOnClose || rendered" />
          </div>
          <footer v-if="$slots.footer" class="eb-dialog__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
/**
 * EbDialog — 对话框
 * Teleport + 焦点圈禁（useFocusTrap）+ ESC/遮罩点击语义 + lock-scroll 计数式
 */
import { computed, reactive, ref, watch, nextTick, onMounted, useId } from 'vue'
import EbIcon from '../icon/index.vue'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useLockScroll } from '../../composables/useLockScroll'
import { useZIndex } from '../../composables/useZIndex'
import { useLocale } from '../../composables/useLocale'

defineOptions({ name: 'EbDialog' })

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
  width: { type: [String, Number], default: '520px' },
  fullscreen: { type: Boolean, default: false },
  top: { type: String, default: '15vh' },
  modal: { type: Boolean, default: true },
  /**
   * 遮罩高斯模糊，与 Drawer 的 modal-blur 同一套语义：
   *   false       只要半透明底色（旧观感）
   *   true        默认较少强度（令牌 --eb-mask-blur，4px）
   *   8 / '8px'   指定强度
   */
  modalBlur: { type: [Boolean, Number, String], default: true },
  closeOnClickModal: { type: Boolean, default: true },
  closeOnPressEscape: { type: Boolean, default: true },
  showClose: { type: Boolean, default: true },
  destroyOnClose: { type: Boolean, default: false },
  appendToBody: { type: Boolean, default: true },
  lockScroll: { type: Boolean, default: true },
  center: { type: Boolean, default: false },
  alignCenter: { type: Boolean, default: false },
  /** 关闭前钩子：(done) => void；不调用 done 则阻止关闭 */
  beforeClose: { type: Function, default: undefined },
  /** 可拖动：按住 header 移动对话框 */
  draggable: { type: Boolean, default: false },
  /** 拖动是否允许移出视口；false 时至少保留 8px 可见 */
  overflow: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:modelValue',
  'open',
  'opened',
  'close',
  'closed',
])

const dialogRef = ref(null)
const ready = ref(false)
const rendered = ref(false)
const titleId = useId()
const { t } = useLocale()
const { zIndex, next: nextZIndex } = useZIndex()
const { lock, unlock } = useLockScroll()

const visible = computed(() => props.modelValue)

const glassVars = useGlassVars(props)

/** 遮罩是否走模糊形态；底色与强度最终由 CSS 与令牌决定，这里只给实例级覆盖 */
const modalBlurEnabled = computed(
  () =>
    props.modal &&
    props.modalBlur !== false &&
    props.modalBlur !== 0 &&
    props.modalBlur !== '0' &&
    props.modalBlur !== '0px',
)

const overlayStyle = computed(() => {
  const style = { zIndex: zIndex.value }
  const value = props.modalBlur
  if (typeof value === 'number' && value > 0) {
    style['--eb-dialog-modal-blur'] = `${value}px`
  } else if (typeof value === 'string' && value.trim() && !/^0(px)?$/.test(value.trim())) {
    style['--eb-dialog-modal-blur'] = /^\d+(\.\d+)?$/.test(value.trim())
      ? `${value.trim()}px`
      : value.trim()
  }
  return style
})

const sizeClass = computed(() => (props.center ? 'is-center' : ''))

const dialogStyle = computed(() => {
  if (props.fullscreen) return {}
  const width = typeof props.width === 'number' ? `${props.width}px` : props.width
  // --eb-dialog-margin-top 同时供 margin 与 max-height 的扣减使用，
  // 否则 top 传 5vh 时按 15vh 算高度，长内容会白白少一截
  const style = { width, maxWidth: 'calc(100% - 32px)', '--eb-dialog-margin-top': props.top }
  if (!props.alignCenter) {
    style.marginTop = props.top
  }
  if (dragOffset.x || dragOffset.y) {
    style.transform = `translate(${dragOffset.x}px, ${dragOffset.y}px)`
  }
  return style
})

// ─── 拖动 ───
const dragOffset = reactive({ x: 0, y: 0 })
const dragging = ref(false)
/** 允许拖到贴边，但 header 与左右至少各留这么多像素，防止彻底丢出视口 */
const MIN_VISIBLE = 40

function resetDrag() {
  dragOffset.x = 0
  dragOffset.y = 0
}

function startDrag(e) {
  if (!props.draggable || props.fullscreen || e.button !== 0) return
  // 交互控件上不启动拖动（关闭按钮、header 内的输入框等）
  if (e.target.closest?.('button, input, textarea, select, a, [data-no-drag]')) return
  // dialogRef 是外层定位容器（铺满视口），边界要以对话框本体为准
  const el = dialogRef.value?.querySelector?.('.eb-dialog') || dialogRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const startX = e.clientX
  const startY = e.clientY
  const baseX = dragOffset.x
  const baseY = dragOffset.y
  dragging.value = true

  const onMove = (ev) => {
    let nx = baseX + ev.clientX - startX
    let ny = baseY + ev.clientY - startY
    if (!props.overflow) {
      // 以按下时的矩形为基准做钳制，避免每帧累积误差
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
  const onUp = () => {
    dragging.value = false
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    document.body.classList.remove('eb-dialog-dragging')
  }
  document.body.classList.add('eb-dialog-dragging')
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

// 每次打开回到初始位置，避免上次的偏移带到新会话
watch(
  () => props.modelValue,
  (v) => {
    if (v) resetDrag()
  }
)

const { activate, deactivate } = useFocusTrap(dialogRef, {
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

onMounted(() => {
  ready.value = true
})

function handleOverlayClick(e) {
  if (!props.modal || !props.closeOnClickModal) return
  // 仅当点击目标为遮罩自身（.self 已过滤子元素）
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
  ref: dialogRef,
})
</script>

<style src="./style.css"></style>
