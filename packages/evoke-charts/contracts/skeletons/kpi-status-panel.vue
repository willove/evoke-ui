<!--
  骨架 · KPI 达成状态（kpi-status-panel）
  主任务：看单指标仪表盘或一屏子弹图 → 对比实际与目标 → 识别未达标项
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：单个核心 KPI 带量程用 gauge；多个指标带目标线用 bullet；卡片内趋势提示改用 sparkline。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；未提供目标值时用子弹图。
-->
<template>
  <!-- recipe: kpi-status-panel -->
  <section
    class="kpi-status-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="kpi-status-panel__head">
      <div class="kpi-status-panel__heading">
        <h3 class="kpi-status-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="kpi-status-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="kpi-status-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="kpi-status-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="kpi-status-panel__state" role="status">
      <span class="kpi-status-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="kpi-status-panel__state" role="alert">
      <p class="kpi-status-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="kpi-status-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="kpi-status-panel__state">
      <p class="kpi-status-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: 'KPI 达成状态' },
  subtitle: { type: String, default: '' },
  metrics: { type: Array, default: () => [] },
  chartType: { type: String, default: 'gauge' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.metrics.length > 0)

// @fill gauge 只取首个核心指标（value / max / unit）；bullet 展示多项指标与目标线
const options = computed(() => {
  if (props.chartType === 'bullet') {
    return {
      type: 'bullet',
      bulletData: props.metrics.map((item) => ({
        name: item.name,
        value: item.value,
        ...(item.target !== undefined ? { target: item.target } : {}),
      })),
      tooltip: { show: true, trigger: 'hover' },
    }
  }
  const first = props.metrics[0] || { value: 0, max: 100, unit: '' }
  return {
    type: 'gauge',
    gauge: {
      value: first.value,
      min: 0,
      max: first.max ?? 100,
      unit: first.unit ?? '',
    },
    tooltip: { show: true, trigger: 'hover' },
  }
})


const ariaLabel = computed(() => {
  const names = props.metrics.map((item) => item.name).filter(Boolean).join('、')
  return `${props.title}，${props.metrics.length} 个指标${names ? `：${names}` : ''}`
})
</script>

<style scoped>
.kpi-status-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.kpi-status-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.kpi-status-panel__heading {
  min-width: 0;
}

.kpi-status-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.kpi-status-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.kpi-status-panel__chart {
  min-height: 160px;
}

.kpi-status-panel__state {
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

.kpi-status-panel__state-text {
  margin: 0;
}

.kpi-status-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.kpi-status-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
