<template>
  <i
    class="eb-icon"
    :style="iconStyle"
    aria-hidden="true"
    v-bind="$attrs"
  >
    <component :is="resolvedIcon || asyncIcon" v-if="resolvedIcon || asyncIcon" />
    <slot v-else />
  </i>
</template>

<script setup>
defineOptions({ inheritAttrs: false })
/**
 * EbIcon — 图标组件
 * 根节点挂 eb-icon class
 */
import { computed, ref, watch } from 'vue'
import { inBrowser } from '../../utils/dom'
import { getIconByNameSync, getIconByName } from './iconRegistry'

const props = defineProps({
  /** 图标组件或图标名称（kebab-case，如 'search', 'arrow-down'） */
  name: { type: [Object, String], default: undefined },
  /** 图标大小 */
  size: { type: [String, Number], default: 16 },
  /** 图标颜色 */
  color: { type: String, default: undefined },
})

// 统一解析：custom → 内置 SVG → 完整图标库（custom: 前缀亦可）
const resolvedIcon = computed(() => {
  const source = props.name
  if (!source) return undefined
  if (typeof source !== 'string') return source
  return getIconByNameSync(source)
})

// 异步自愈：同步未命中（可能是未加载的全量库图标）时异步重试一次，命中后补渲染
const asyncIcon = ref()
let asyncTriedFor = undefined
// 服务端渲染等不到异步结果，自愈没有意义，还会把全量库留在这个进程里影响之后渲染的页面
const canSelfHeal = inBrowser()

watch(
  [resolvedIcon, () => props.name],
  ([resolved, source]) => {
    if (!canSelfHeal) return
    if (resolved || typeof source !== 'string' || source.startsWith('custom:')) {
      asyncIcon.value = undefined
      return
    }
    if (asyncTriedFor === source) return
    asyncTriedFor = source
    getIconByName(source)
      .then((comp) => {
        if (comp && props.name === source) asyncIcon.value = comp
      })
      .catch(() => {})
  },
  { immediate: true }
)

const iconStyle = computed(() => {
  const size = typeof props.size === 'number' ? `${props.size}px` : props.size
  const style = { fontSize: size }
  if (props.color) style.color = props.color
  return style
})
</script>

<style src="./style.css"></style>
