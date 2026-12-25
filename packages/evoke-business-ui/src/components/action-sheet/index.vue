<template>
  <Teleport to="body" :disabled="!appendToBody">
    <Transition name="eb-action-sheet-fade" @after-enter="emit('opened')" @after-leave="emit('closed')">
      <div
        v-if="visible"
        class="eb-action-sheet__overlay eb-mask-blurred"
        :style="{ zIndex }"
        @click.self="onOverlayClick"
      >
        <div
          ref="panelRef"
          :class="['eb-action-sheet', { 'is-round': round }]"
          role="dialog"
          aria-modal="true"
          :aria-label="title || 'action sheet'"
        >
          <div v-if="title || $slots.title" class="eb-action-sheet__title">
            <slot name="title">{{ title }}</slot>
          </div>
          <div class="eb-action-sheet__list">
            <slot>
              <button
                v-for="(action, index) in actions"
                :key="index"
                type="button"
                :class="['eb-action-sheet__item', { 'is-disabled': action.disabled }]"
                :style="{ color: action.color }"
                :disabled="action.disabled"
                @click="onAction(action, index)"
              >
                <span class="eb-action-sheet__name">{{ action.name }}</span>
                <span v-if="action.subname" class="eb-action-sheet__subname">{{ action.subname }}</span>
              </button>
            </slot>
          </div>
          <button v-if="cancelText" type="button" class="eb-action-sheet__cancel" @click="onCancel">
            {{ cancelText }}
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
/**
 * EbActionSheet — 底部动作面板
 * 移动端「更多操作」的标准形态：底部滑入的纵向动作列表 + 取消栏，
 * 替代桌面上依赖 hover 的 Dropdown / Popconfirm。
 * 动作项 { name, subname, color, disabled }；破坏性动作用 color 标红并排在最末。
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useLockScroll } from '../../composables/useLockScroll'
import { useZIndex } from '../../composables/useZIndex'
import { registerOverlayLayer } from '../../composables/usePopperStack'
import { runCloseGate } from '../dialog/beforeClose'

defineOptions({ name: 'EbActionSheet' })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  /** 动作列表：{ name, subname?, color?, disabled? } */
  actions: { type: Array, default: () => [] },
  title: { type: String, default: '' },
  /** 取消栏文案，空串隐藏取消栏 */
  cancelText: { type: String, default: '取消' },
  /** 顶部大圆角 */
  round: { type: Boolean, default: true },
  closeOnClickAction: { type: Boolean, default: true },
  closeOnClickModal: { type: Boolean, default: true },
  closeOnPressEscape: { type: Boolean, default: true },
  appendToBody: { type: Boolean, default: true },
  lockScroll: { type: Boolean, default: true },
  /** 关闭前拦截：不调用入参 done 则阻止本次关闭 */
  beforeClose: { type: Function, default: undefined },
})

const emit = defineEmits([
  'update:modelValue',
  'select',
  'cancel',
  'open',
  'opened',
  'close',
  'closed',
])

const panelRef = ref(null)
const rendered = ref(false)
const { zIndex, next: nextZIndex } = useZIndex()
const { lock, unlock } = useLockScroll()

const visible = computed(() => props.modelValue)

// Tab 圈禁由 useFocusTrap 负责；Esc 统一由 usePopperStack 仲裁（D2）
const { activate, deactivate } = useFocusTrap(panelRef, {
  escapeDeactivates: false,
})

let unregisterLayer = null
function unregisterFromStack() {
  if (unregisterLayer) {
    unregisterLayer()
    unregisterLayer = null
  }
}

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      nextZIndex()
      emit('open')
      rendered.value = true
      if (props.lockScroll) lock()
      nextTick(() => activate())
      if (!unregisterLayer) {
        unregisterLayer = registerOverlayLayer({
          close: () => {
            if (visible.value && props.closeOnPressEscape) handleClose()
          },
          isOpen: () => visible.value,
          get closeOnEscape() {
            return props.closeOnPressEscape
          },
        })
      }
    } else {
      if (props.lockScroll) unlock()
      deactivate()
      unregisterFromStack()
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  unregisterFromStack()
  deactivate()
  if (props.lockScroll) unlock()
})

function hide() {
  if (!visible.value) return
  emit('close')
  emit('update:modelValue', false)
}

function handleClose() {
  if (!visible.value) return
  runCloseGate({
    beforeClose: props.beforeClose,
    reason: 'programmatic',
    commit: hide,
  })
}

function onOverlayClick(e) {
  if (!props.closeOnClickModal) return
  if (e.target === e.currentTarget) handleClose()
}

function onAction(action, index) {
  if (action.disabled) return
  emit('select', action, index)
  if (props.closeOnClickAction) handleClose()
}

function onCancel() {
  emit('cancel')
  handleClose()
}
</script>

<style src="./style.css"></style>
