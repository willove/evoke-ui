<!--
  骨架 · 排行榜（ranking）
  主任务：看多个类目的数值排序 → 比较条形长度 → 找头部与尾部。
  用法：复制到页面或挂件容器里；替换标 @fill 的类目与数值。
  不要：不按值从大到小排序；给挂件小图开图例；写死图表色值。
-->
<template>
  <!-- recipe: ranking -->
  <eb-widget class="ranking" title="区域销售排行" icon="bar-chart-h" :aria-busy="state === 'loading'">
    <div v-if="state === 'default'" class="ranking__body">
      <eb-chart :options="chartOptions" height="100%" />
    </div>
    <p v-else-if="state === 'loading'" class="ranking__state" role="status">正在加载排行…</p>
    <p v-else-if="state === 'error'" class="ranking__state" role="alert">排行加载失败，请稍后重试。</p>
    <p v-else class="ranking__state">暂无排行数据</p>
  </eb-widget>
</template>

<script setup>
import { computed } from 'vue'
import { widgetOptions } from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

const props = defineProps({
  state: { type: String, default: 'default' },
  // @fill items 按数值从大到小排列，每项 { name, value }
  items: {
    type: Array,
    default: () => [
      { name: '华东', value: 286 },
      { name: '华南', value: 214 },
      { name: '华北', value: 168 },
      { name: '西南', value: 92 },
    ],
  },
})

const chartOptions = computed(() => {
  const sorted = [...props.items].sort((a, b) => b.value - a.value)
  return widgetOptions({
    type: 'horizontal-bar',
    labels: sorted.map((item) => item.name),
    series: [{ name: '销售额（万元）', data: sorted.map((item) => item.value) }],
    ariaLabel: '区域销售排行',
  })
})
</script>

<style scoped>
.ranking__body {
  height: var(--eb-widget-h);
  min-height: 120px;
}
.ranking__state {
  margin: 0;
  padding: var(--eb-space-4) 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>
