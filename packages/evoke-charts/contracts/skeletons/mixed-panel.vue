<!--
  骨架 · 双轴混合图卡（mixed-panel）
  主任务：同时看不同量纲指标的走势（柱 + 线）→ 对比规模与比率
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：同一时间轴上量纲不同的指标用 mixed（series[].chartType 与 yAxis 区分左右轴）。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；两个量纲无关的指标硬拼双轴。
-->
<template>
  <!-- recipe: mixed-panel -->
  <section
    class="mixed-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="mixed-panel__head">
      <div class="mixed-panel__heading">
        <h3 class="mixed-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="mixed-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="mixed-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="mixed-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="mixed-panel__state" role="status">
      <span class="mixed-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="mixed-panel__state" role="alert">
      <p class="mixed-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="mixed-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="mixed-panel__state">
      <p class="mixed-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '双轴混合图卡' },
  subtitle: { type: String, default: '' },
  labels: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  chartType: { type: String, default: 'mixed' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.labels.length > 0 && props.series.length > 0)

// @fill series 每项声明 chartType（bar / line）与 yAxis（left / right）
const options = computed(() => ({
  type: props.chartType,
  labels: props.labels,
  series: props.series,
  yAxisRight: { show: true },
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  const names = props.series.map((item) => item.name).filter(Boolean).join('、')
  return `${props.title}，${props.labels.length} 个时间点${names ? `，系列：${names}` : ''}`
})
</script>

<style scoped>
.mixed-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.mixed-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.mixed-panel__heading {
  min-width: 0;
}

.mixed-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.mixed-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.mixed-panel__chart {
  min-height: 160px;
}

.mixed-panel__state {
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

.mixed-panel__state-text {
  margin: 0;
}

.mixed-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.mixed-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
