<!--
  骨架 · 直方分布图卡（histogram-panel）
  主任务：看连续数值的分布形态、集中区间与偏态 → 悬停读频数
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：单个连续变量的分布用 bin；多组分布对比改用 distribution-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；把离散类别硬画直方图。
-->
<template>
  <!-- recipe: histogram-panel -->
  <section
    class="histogram-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="histogram-panel__head">
      <div class="histogram-panel__heading">
        <h3 class="histogram-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="histogram-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="histogram-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="histogram-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="histogram-panel__state" role="status">
      <span class="histogram-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="histogram-panel__state" role="alert">
      <p class="histogram-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="histogram-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="histogram-panel__state">
      <p class="histogram-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '直方分布图卡' },
  subtitle: { type: String, default: '' },
  samples: { type: Array, default: () => [] },
  measureLabel: { type: String, default: '样本值' },
  chartType: { type: String, default: 'bin' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.samples.length > 0)

// @fill samples 为原始连续数值数组，分箱由 bin 自动完成；可在 content 指定 binConfig
const options = computed(() => ({
  type: props.chartType,
  labels: [props.measureLabel],
  series: [{ name: props.measureLabel, data: props.samples }],
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  return `${props.title}，${props.samples.length} 个${props.measureLabel}样本`
})
</script>

<style scoped>
.histogram-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.histogram-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.histogram-panel__heading {
  min-width: 0;
}

.histogram-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.histogram-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.histogram-panel__chart {
  min-height: 160px;
}

.histogram-panel__state {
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

.histogram-panel__state-text {
  margin: 0;
}

.histogram-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.histogram-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
