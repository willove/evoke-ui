<!--
  骨架 · 迷你趋势卡（trend-widget）
  主任务：看一条折线或柱状的近期走势 → 可选悬浮看数值。
  用法：复制到页面或挂件容器里；替换标 @fill 的时间点与系列。
  不要：给挂件小图开图例、精确刻度或进场动画；写死图表色值。
-->
<template>
  <!-- recipe: trend-widget -->
  <eb-widget class="trend-widget" title="近 7 日成交趋势" icon="line-chart" flush :aria-busy="state === 'loading'">
    <div v-if="state === 'default'" class="trend-widget__body">
      <eb-chart :options="chartOptions" height="100%" />
    </div>
    <p v-else-if="state === 'loading'" class="trend-widget__state" role="status">正在加载走势…</p>
    <p v-else-if="state === 'error'" class="trend-widget__state" role="alert">走势加载失败，请稍后重试。</p>
    <p v-else class="trend-widget__state">暂无走势数据</p>
  </eb-widget>
</template>

<script setup>
import { computed } from 'vue'
import { widgetOptions } from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

const props = defineProps({
  state: { type: String, default: 'default' },
  // @fill 时间点与一条或多条走势
  labels: { type: Array, default: () => ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] },
  series: { type: Array, default: () => [{ name: '成交额（万元）', data: [18, 22, 21, 26, 29, 28, 34] }] },
})

const chartOptions = computed(() => widgetOptions({
  type: 'line',
  labels: props.labels,
  series: props.series,
  ariaLabel: '近 7 日成交走势',
}))
</script>

<style scoped>
.trend-widget__body {
  height: var(--eb-widget-h);
  min-height: 120px;
}
.trend-widget__state {
  margin: 0;
  padding: var(--eb-space-4);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>
