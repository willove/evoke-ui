<!--
  骨架 · 排名变化图卡（bump-panel）
  主任务：看对象在多期之间的名次升降 → 找逆袭/下滑对象
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：多期排名变化用 bump；只关心绝对数值走势用 trend-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；只有两期数据仍用排名变化图。
-->
<template>
  <!-- recipe: bump-panel -->
  <section
    class="bump-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="bump-panel__head">
      <div class="bump-panel__heading">
        <h3 class="bump-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="bump-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="bump-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="bump-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="bump-panel__state" role="status">
      <span class="bump-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="bump-panel__state" role="alert">
      <p class="bump-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="bump-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="bump-panel__state">
      <p class="bump-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '排名变化图卡' },
  subtitle: { type: String, default: '' },
  labels: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  chartType: { type: String, default: 'bump' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.labels.length > 0 && props.series.length > 0)

// @fill labels 为时期，series 每项一条对象的多期数值（按每期大小自动排位）
const options = computed(() => ({
  type: props.chartType,
  labels: props.labels,
  series: props.series,
  legend: { show: props.series.length > 1, position: 'top' },
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  const names = props.series.map((item) => item.name).filter(Boolean).slice(0, 4).join('、')
  return `${props.title}，${props.labels.length} 期${names ? `，对象：${names}` : ''}`
})
</script>

<style scoped>
.bump-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.bump-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.bump-panel__heading {
  min-width: 0;
}

.bump-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.bump-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.bump-panel__chart {
  min-height: 160px;
}

.bump-panel__state {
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

.bump-panel__state-text {
  margin: 0;
}

.bump-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.bump-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
