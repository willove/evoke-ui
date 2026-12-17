<!--
  骨架 · 类别对比（comparison-panel）
  主任务：比较类目大小、排名或画像差异
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：少量短标签用 bar，多类目或长标签用 horizontal-bar，多维画像用 radar，跨组构成对比用 stacked-bar。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；用占比图比较类目大小。
-->
<template>
  <!-- recipe: comparison-panel -->
  <section
    class="comparison-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="comparison-panel__head">
      <div class="comparison-panel__heading">
        <h3 class="comparison-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="comparison-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="comparison-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="comparison-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="comparison-panel__state" role="status">
      <span class="comparison-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="comparison-panel__state" role="alert">
      <p class="comparison-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="comparison-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="comparison-panel__state">
      <p class="comparison-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '类别对比' },
  subtitle: { type: String, default: '' },
  categories: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  chartType: { type: String, default: 'bar' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.categories.length > 0 && props.series.length > 0)

// @fill 数据接入后确认 chartType 仍是数据形态最适合的图型；options 不写死颜色，由 EvChart 读主题令牌
const options = computed(() => {
  const base = { type: props.chartType, tooltip: { show: true, trigger: 'hover' } }
  if (props.chartType === 'radar') {
    // 雷达图复用同一组类目作指标轴：量程取各系列最大绝对值并向上取整到 10，保证各轴可比
    const maxValue = props.series.reduce(
      (max, item) => Math.max(max, ...item.data.filter(Number.isFinite).map(Math.abs)),
      0,
    )
    const scale = maxValue > 0 ? Math.ceil(maxValue / 10) * 10 : 100
    return {
      ...base,
      radarIndicators: props.categories.map((name) => ({ name, max: scale })),
      radarSeries: props.series,
      legend: { show: props.series.length > 1, position: 'top' },
    }
  }
  return {
    ...base,
    labels: props.categories,
    series: props.series,
    legend: { show: props.series.length > 1, position: 'top' },
  }
})

const ariaLabel = computed(() => {
  const names = props.series.map((item) => item.name).filter(Boolean).join('、')
  return `${props.title}，${props.categories.length} 个类目${names ? `，系列：${names}` : ''}`
})
</script>

<style scoped>
.comparison-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.comparison-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.comparison-panel__heading {
  min-width: 0;
}

.comparison-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.comparison-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.comparison-panel__chart {
  min-height: 160px;
}

.comparison-panel__state {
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

.comparison-panel__state-text {
  margin: 0;
}

.comparison-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.comparison-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
