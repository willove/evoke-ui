<template>
  <div
    class="eb-collapse-item"
    :class="{ 'is-active': isActive, 'is-disabled': disabled }"
    :data-state="isActive ? 'open' : 'closed'"
  >
    <button
      :id="headerId"
      type="button"
      class="eb-collapse-item__header"
      :class="{ 'is-active': isActive, 'is-disabled': disabled }"
      :aria-expanded="isActive"
      :aria-controls="contentId"
      :disabled="disabled || undefined"
      @click="handleClick"
    >
      <slot name="title">{{ title }}</slot>
      <span class="eb-collapse-item__arrow" aria-hidden="true">
        <eb-icon name="arrow-right" :size="14" />
      </span>
    </button>
    <transition
      name="eb-collapse-item"
      @enter="onEnter"
      @after-enter="onAfterEnter"
      @enter-cancelled="onAfterEnter"
      @leave="onLeave"
      @after-leave="onAfterLeave"
      @leave-cancelled="onAfterLeave"
    >
      <div
        v-show="isActive"
        :id="contentId"
        class="eb-collapse-item__wrap"
        role="region"
        :aria-labelledby="headerId"
        :data-state="isActive ? 'open' : 'closed'"
      >
        <div class="eb-collapse-item__content">
          <slot />
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
/**
 * EbCollapseItem — 折叠面板项
 * name 缺省时回退组件 uid；展开收起为高度过渡
 */
import { inject, computed, getCurrentInstance, useId } from 'vue'
import EbIcon from '../icon/index.vue'

const props = defineProps({
  title: { type: String, default: '' },
  name: { type: [String, Number], default: undefined },
  disabled: { type: Boolean, default: false },
})

const ctx = inject('collapseContext', null)
const instance = getCurrentInstance()

// name 缺省时回退组件 uid
const itemKey = computed(() => props.name ?? instance.uid)
const isActive = computed(() => ctx?.activeNames?.value?.includes(itemKey.value) ?? false)

// useId 保证 SSR / 水合一致，避免随机 id 两端不匹配
const uid = useId()
const contentId = `eb-collapse-item-${uid}`
const headerId = `eb-collapse-item-header-${uid}`

function handleClick() {
  if (props.disabled) return
  ctx?.toggle?.(itemKey.value)
}

const nextFrame = (fn) => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fn)
  else setTimeout(fn, 16)
}

// 高度过渡（v-show + JS hook 量测）
function onEnter(el) {
  el.style.height = '0'
  nextFrame(() => {
    if (isActive.value) el.style.height = `${el.scrollHeight}px`
  })
}
function onAfterEnter(el) {
  el.style.height = ''
}
function onLeave(el) {
  el.style.height = `${el.scrollHeight}px`
  nextFrame(() => {
    if (!isActive.value) el.style.height = '0'
  })
}
function onAfterLeave(el) {
  el.style.height = ''
}
</script>

<style src="./style.css"></style>
