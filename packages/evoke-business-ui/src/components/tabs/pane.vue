<template>
  <TabsContent
    v-if="ctx"
    :value="paneName"
    class="eb-tab-pane"
    :class="{ 'is-active': active }"
    :data-name="String(paneName)"
    :style="active ? undefined : { display: 'none' }"
  >
    <slot v-if="shouldRender" />
  </TabsContent>
  <div v-else class="eb-tab-pane" role="tabpanel">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, useSlots, watch } from 'vue'
import { TabsContent } from 'reka-ui'
import { useTabsContext } from './tabs-context'

defineOptions({ name: 'EbTabPane' })

const props = withDefaults(
  defineProps<{
    label?: string
    name?: string | number
    disabled?: boolean
    closable?: boolean
    lazy?: boolean
  }>(),
  {
    label: '',
    name: '',
    disabled: false,
    closable: undefined,
    lazy: false,
  },
)

const ctx = useTabsContext() as any
const slots = useSlots()
const loaded = ref(false)

const paneName = computed(() => (props.name !== '' ? props.name : props.label))
const active = computed(() =>
  ctx ? ctx.currentName.value === paneName.value : true,
)

const shouldRender = computed(() => {
  if (props.lazy || ctx?.lazy?.value) return loaded.value
  return true
})

if (active.value) loaded.value = true
watch(active, (val) => {
  if (val) loaded.value = true
})

const pane = {
  uid: `eb-tab-pane-${useId()}`,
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
    return props.closable
  },
  get slots() {
    return slots
  },
}

ctx?.registerPane?.(pane)

onBeforeUnmount(() => {
  ctx?.unregisterPane?.(pane)
})
</script>

<style src="./pane.css"></style>
