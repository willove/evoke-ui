<!--
  骨架 · 趋势分析图卡（trend-panel）
  主任务：看指标随时间的变化 —— 识别拐点、峰谷与系列差异。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  不要：用饼图表达趋势；在页面里写死图表颜色；空数据时保留空坐标轴。
-->
<template>
  <!-- recipe: trend-panel -->
  <section
    class="trend-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="trend-panel__head">
      <div class="trend-panel__heading">
        <h3 class="trend-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="trend-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="trend-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图表类型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="trend-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="trend-panel__state" role="status">
      <span class="trend-panel__pulse" aria-hidden="true" />
      <span>正在加载趋势数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="trend-panel__state" role="alert">
      <p class="trend-panel__state-text">趋势数据加载失败，请重新加载。</p>
      <button type="button" class="trend-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="trend-panel__state">
      <p class="trend-panel__state-text">暂无趋势数据</p>
      <slot name="empty-action" />
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { EvChart } from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

const props = defineProps({
  state: { type: String, default: 'default' },
  title: { type: String, default: '指标趋势' },
  subtitle: { type: String, default: '' },
  labels: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  chartType: { type: String, default: 'line' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.labels.length > 0 && props.series.length > 0)

// @fill 数据接入后确认 chartType 仍是数据形态最适合的图型；options 不写死颜色，由 EvChart 读主题令牌
const options = computed(() => ({
  type: props.chartType,
  labels: props.labels,
  series: props.series,
  legend: { show: props.series.length > 1, position: 'top' },
  tooltip: { show: true, trigger: 'hover' },
}))

const ariaLabel = computed(() => {
  const names = props.series.map((item) => item.name).filter(Boolean).join('、')
  return `${props.title}，${props.labels.length} 个时间点${names ? `，系列：${names}` : ''}`
})
</script>

<style scoped>
.trend-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.trend-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.trend-panel__heading {
  min-width: 0;
}

.trend-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.trend-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.trend-panel__chart {
  min-height: 160px;
}

.trend-panel__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: var(--panel-chart-height, 160px);
  padding: 16px;
  font-size: 13px;
  color: var(--ev-text-color-secondary);
  background: var(--ev-fill-color-light);
  border-radius: 6px;
}

.trend-panel__state-text {
  margin: 0;
}

.trend-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.trend-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
