<template>
  <div
    class="eb-timeline"
    :class="[`is-mode-${mode}`, { 'is-reverse': reverse }, `is-variant-${variant}`]"
    ref="rootRef"
    role="list"
  >
    <eb-timeline-item
      v-if="hasPending"
      :loading="true"
      :color="variant === 'filled' ? 'blue' : undefined"
      :variant="variant"
      :is-pending="true"
      :index="itemsCount"
    >
      <template v-if="pendingDot" #dot><component :is="pendingDot" /></template>
      <template v-if="typeof pending === 'string'">{{ pending }}</template>
      <template v-else>加载中...</template>
    </eb-timeline-item>
    <slot />
  </div>
</template>

<script setup>
/**
 * EbTimeline — 时间轴容器
 * mode: left/right/alternate；pending 幽灵节点；variant 节点变体。
 * 竖线为容器 ::before 一条贯穿伪元素，dot 浮于线上（不断裂）。
 */
import { computed, provide, ref, onMounted, onUpdated } from 'vue'
import EbTimelineItem from './item.vue'

// 挂载顺序登记：供 item 在未传 index 时推算 alternate 奇偶
const uids = []
provide('evTimelineRegistry', {
  register(uid) {
    uids.push(uid)
    return uids.length - 1
  },
  unregister(uid) {
    const i = uids.indexOf(uid)
    if (i !== -1) uids.splice(i, 1)
  },
})

const props = defineProps({
  mode: {
    type: String,
    default: 'left',
    validator: (v) => ['left', 'right', 'alternate'].includes(v),
  },
  reverse: { type: Boolean, default: false },
  pending: { type: [Boolean, String], default: false },
  pendingDot: { type: [Object, String, Function], default: undefined },
  variant: {
    type: String,
    default: 'outlined',
    validator: (v) => ['outlined', 'filled'].includes(v),
  },
})

const rootRef = ref(null)
const itemsCount = ref(0)

function syncItemsCount() {
  const root = rootRef.value
  if (!root) return
  const total = root.querySelectorAll('.eb-timeline-item').length
  itemsCount.value = Math.max(0, total - (hasPending.value ? 1 : 0))
}

const hasPending = computed(() => !!props.pending)
onMounted(syncItemsCount)
onUpdated(syncItemsCount)

provide('evTimeline', {
  mode: computed(() => props.mode),
  variant: computed(() => props.variant),
  itemsCount,
  hasPending,
})
</script>

<style src="./style.css"></style>
