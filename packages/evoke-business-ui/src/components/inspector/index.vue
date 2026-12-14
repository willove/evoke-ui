<template>
  <button
    v-show="modelValue"
    class="eb-inspector__backdrop"
    type="button"
    aria-label="关闭详情"
    @click="close"
  />
  <Transition name="eb-inspector">
    <aside
      v-show="modelValue"
      ref="rootRef"
      class="eb-inspector"
      :class="{ 'is-docked': docked }"
      tabindex="-1"
      :role="isMobile ? 'dialog' : 'complementary'"
      :aria-modal="isMobile ? 'true' : null"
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
 * EbInspector — NG 上下文面板
 * 桌面端可停靠在 NG 应用壳右侧（docked，不挤动主内容）或随文档流同屏；
 * 窄屏一律转为模态抽屉。移动端圈禁焦点，Esc 统一关闭。
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import EbIcon from '../icon/index.vue'
import { useFocusTrap } from '../../composables/useFocusTrap'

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
})

const emit = defineEmits(['update:modelValue', 'close'])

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

watch(
  () => props.modelValue,
  async (open) => {
    if (typeof document === 'undefined') return
    if (open) {
      previouslyFocused = document.activeElement
      await nextTick()
      if (isMobile.value) {
        usingTrap.value = true
        activate()
        closeRef.value?.focus({ preventScroll: true })
      } else {
        rootRef.value?.focus({ preventScroll: true })
      }
      document.addEventListener('keydown', onKeydown)
    } else {
      document.removeEventListener('keydown', onKeydown)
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
})
</script>

<style src="./style.css"></style>
