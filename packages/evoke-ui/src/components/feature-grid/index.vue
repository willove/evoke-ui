<template>
  <div ref="rootRef" :class="['ev-feature-grid', `is-${variant}`, `is-columns-${columns}`]">
    <div
      v-for="(item, i) in items"
      :key="item.title"
      :class="['ev-feature', `is-${variant}`]"
      :style="{ '--feature-delay': `${i * stagger}ms` }"
    >
      <span v-if="item.icon" class="ev-feature__icon">
        <EvIcon :name="item.icon" :size="variant === 'bullets' ? 20 : 22" />
      </span>
      <div class="ev-feature__text">
        <component :is="titleTag" class="ev-feature__title">{{ item.title }}</component>
        <p v-if="item.description" class="ev-feature__description">{{ item.description }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * EvFeatureGrid — 特性展示
 * variant：bullets 行内特性条 / cards 特性卡片
 * cards 形态默认带交错滚动入场（reveal 控制开关，stagger 控制步长）
 */
import { onMounted, ref, watch } from 'vue'
import EvIcon from '../icon/index.vue'
import { revealElement } from '../../directives/reveal'

const props = defineProps({
  /** [{ icon, title, description }] */
  items: { type: Array, default: () => [] },
  /** 特性标题标签（默认 h3，紧接页面 h2 区块标题，避免标题层级跳到 h4） */
  titleTag: { type: String, default: 'h3', validator: (v) => ['h2', 'h3', 'h4'].includes(v) },
  variant: {
    type: String,
    default: 'cards',
    validator: (v) => ['bullets', 'cards'].includes(v),
  },
  /** cards 形态的列数 */
  columns: {
    type: [String, Number],
    default: 3,
    validator: (v) => ['1', '2', '3', '4', 1, 2, 3, 4].includes(v),
  },
  /** 交错入场延迟步长 ms */
  stagger: { type: Number, default: 60 },
  /** 关闭滚动入场动效 */
  reveal: { type: Boolean, default: true },
})

const rootRef = ref(null)
let cleanups = []

function applyReveal() {
  cleanups.forEach((fn) => fn())
  cleanups = []
  if (!props.reveal || !rootRef.value) return
  rootRef.value.querySelectorAll('.ev-feature').forEach((el, i) => {
    cleanups.push(revealElement(el, { type: 'up', delay: i * props.stagger }))
  })
}

onMounted(applyReveal)
// flush: post 等新节点渲染进 DOM 后再收集，动态换 items 时不丢入场动效
watch(() => [props.items, props.variant], applyReveal, { flush: 'post' })
</script>

<style src="./style.css"></style>
