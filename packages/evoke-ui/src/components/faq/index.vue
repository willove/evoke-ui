<template>
  <div ref="rootRef" class="ev-faq">
    <div
      v-for="(item, i) in items"
      :key="i"
      class="ev-faq__item"
      :class="{ 'is-open': isOpen(i) }"
    >
      <button
        :id="triggerId(i)"
        type="button"
        class="ev-faq__question"
        :aria-expanded="isOpen(i)"
        :aria-controls="panelId(i)"
        @click="toggle(i)"
        @keydown.down.prevent="focusQuestion(i + 1)"
        @keydown.up.prevent="focusQuestion(i - 1)"
        @keydown.home.prevent="focusQuestion(0)"
        @keydown.end.prevent="focusQuestion(items.length - 1)"
      >
        <span class="ev-faq__question-text">{{ item.question }}</span>
        <span class="ev-faq__indicator" aria-hidden="true">{{ isOpen(i) ? '−' : '+' }}</span>
      </button>
      <div
        :id="panelId(i)"
        class="ev-faq__answer-wrap"
        role="region"
        :aria-labelledby="triggerId(i)"
        :aria-hidden="!isOpen(i)"
        :inert="!isOpen(i) ? '' : undefined"
      >
        <div class="ev-faq__answer">
          <slot name="answer" :item="item" :index="i">{{ item.answer }}</slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * EvFaq — 常见问题手风琴（launchos FAQ 语言：+/− 指示器 + 平滑展开）
 * items [{ question, answer }]；accordion 单开模式，multiple 允许多开
 * 无障碍：button aria-expanded/aria-controls + region aria-labelledby，收起面板 inert；
 * 方向键循环切换触发器，Home/End 跳首末项（遵循 WAI-ARIA Accordion 键盘交互模式）。
 */
import { ref, useId } from 'vue'

const props = defineProps({
  /** [{ question, answer }] */
  items: { type: Array, default: () => [] },
  /** 允许多项同时展开 */
  multiple: { type: Boolean, default: false },
  /** 默认展开的下标 */
  defaultOpen: { type: Number, default: -1 },
})

const uid = useId()
const rootRef = ref(null)
const openSet = ref(new Set(props.defaultOpen >= 0 ? [props.defaultOpen] : []))

const triggerId = (i) => `ev-faq-${uid}-trigger-${i}`
const panelId = (i) => `ev-faq-${uid}-panel-${i}`

function isOpen(i) {
  return openSet.value.has(i)
}

function toggle(i) {
  const next = new Set(openSet.value)
  if (next.has(i)) {
    next.delete(i)
  } else {
    if (!props.multiple) next.clear()
    next.add(i)
  }
  openSet.value = next
}

function focusQuestion(index) {
  const count = props.items.length
  if (!count) return
  const target = ((index % count) + count) % count
  rootRef.value?.querySelectorAll('.ev-faq__question')[target]?.focus()
}
</script>

<style src="./style.css"></style>
