<template>
  <div
    v-show="active"
    :id="ids.panel"
    :aria-labelledby="ids.tab"
    class="eb-tab-pane eb-tab-pane"
    role="tabpanel"
    :aria-hidden="!active"
  >
    <slot v-if="shouldRender" />
  </div>
</template>

<script setup>
/**
 * EbTabPane — 标签页项（onMounted 向 EbTabs 注册，）
 */
import { computed, onMounted, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import { useTabsContext } from './tabs-context'

defineOptions({ name: 'EbTabPane' })

const props = defineProps({
  label: { type: String, default: '' },
  name: { type: [String, Number], default: '' },
  disabled: { type: Boolean, default: false },
  closable: { type: Boolean, default: undefined },
  lazy: { type: Boolean, default: false },
})

const ctx = useTabsContext()
const slots = useSlots()
/** lazy 模式：激活过才渲染（保持挂载） */
const loaded = ref(false)

const paneName = computed(() => (props.name !== '' ? props.name : props.label))

const active = computed(() => ctx?.currentName.value === paneName.value)

const shouldRender = computed(() => {
  if (props.lazy || ctx?.lazy?.value) return loaded.value
  return true
})

// active 首次 true 时标记 loaded（lazy 渲染）
if (active.value) loaded.value = true
watch(active, (val) => {
  if (val) loaded.value = true
})

const pane = {
  get paneName() {
    return paneName.value
  },
  get label() {
    return props.label
  },
  get disabled() {
    return props.disabled
  },
  get closable() {
    return props.closable ?? false
  },
  get slots() {
    return slots
  },
}

// tab / panel 的 id 由 EbTabs 统一分配（两侧读同一份缓存，aria-controls 与 aria-labelledby 才能对上）
const ids = computed(() => ctx?.idsOf?.(pane) ?? { tab: undefined, panel: undefined })

onMounted(() => {
  ctx?.registerPane?.(pane)
})

onBeforeUnmount(() => {
  ctx?.unregisterPane?.(pane)
})
</script>

<style src="./pane.css"></style>
