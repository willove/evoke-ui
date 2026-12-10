<template>
  <div class="eb-bar-list">
    <div v-for="(item, i) in items" :key="i" class="eb-bar-list__row">
      <span v-if="showRank" class="eb-bar-list__rank">{{ i + 1 }}</span>
      <span class="eb-bar-list__label" :title="item.label">{{ item.label }}</span>
      <span class="eb-bar-list__track">
        <span class="eb-bar-list__fill" :style="{ width: percentOf(item) + '%' }" />
      </span>
      <span class="eb-bar-list__value">{{ formatOf(item) }}</span>
      <span v-if="item.extra != null" class="eb-bar-list__extra">{{ item.extra }}</span>
    </div>
  </div>
</template>

<script setup>
/**
 * EbBarList — 排名条列表（标签后带占比条的排行形态）
 * items 传入已按值排序的行；条长基准 = 最大值；数值格式化经 format prop。
 */
import { computed } from 'vue'

const props = defineProps({
  /** [{ label, value, extra? }]，需已按 value 降序传入 */
  items: { type: Array, default: () => [] },
  /** 数值格式化（千分位、单位等在传入前完成亦可） */
  format: { type: Function, default: null },
  /** 是否显示排名序号 */
  showRank: { type: Boolean, default: true },
})

const maxValue = computed(() =>
  props.items.reduce((m, it) => Math.max(m, Number(it && it.value) || 0), 0)
)

function percentOf(item) {
  const max = maxValue.value
  if (max <= 0) return 0
  const v = Number(item && item.value) || 0
  return Math.round((Math.max(v, 0) / max) * 1000) / 10
}

function formatOf(item) {
  if (props.format) return props.format(item.value)
  return item.value
}
</script>

<style src="./style.css"></style>
