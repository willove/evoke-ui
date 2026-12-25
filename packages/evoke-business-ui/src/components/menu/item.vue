<template>
  <li
    ref="rootRef"
    class="eb-menu-item"
    :class="{ 'is-active': isActive, 'is-disabled': disabled }"
    role="menuitem"
    :tabindex="disabled ? -1 : 0"
    :aria-disabled="disabled || undefined"
    :aria-current="isActive ? 'page' : undefined"
    @click="handleClick"
  >
    <MenuLabel :nodes="labelNodes()" />
  </li>
</template>

<script setup>
/**
 * EbMenuItem — 菜单项
 * 点击 → 菜单根 select（含 indexPath）；router 模式由根负责跳转
 */
import { inject, computed, watch, useSlots, ref } from 'vue'
import { normalizeMenuLabel, MenuLabel } from './label'
import { useIconSize } from './iconSize'

const slots = useSlots()
/** 插槽文本统一包 span（折叠态文字收缩规则依赖 `> span`） */
const labelNodes = () => normalizeMenuLabel(slots.default?.())

// 折叠态图标居中要用图标实测宽度（写死尺寸会偏轴）
const rootRef = ref(null)
useIconSize(rootRef)

const props = defineProps({
  index: { type: [String, Number], required: true },
  route: { type: [String, Object], default: undefined },
  disabled: { type: Boolean, default: false },
})

const ctx = inject('menuContext', null)
const parentPath = inject('menuPath', [])

const indexPath = computed(() => [...parentPath, props.index])
const isActive = computed(() => ctx?.activeIndex?.value === props.index)

// 向最近 submenu 上报激活态（嵌套时逐级向上）
const probe = inject('menuActiveProbe', null)
watch(
  isActive,
  (v) => probe?.(v),
  { immediate: true },
)

function handleClick() {
  if (props.disabled || !ctx) return
  ctx.select(props.index, indexPath.value, props.route)
}
</script>
