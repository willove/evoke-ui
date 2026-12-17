<!--
  骨架 · 日历热力图卡（calendar-heatmap-panel）
  主任务：看按日指标的年度分布、周期性与连续空档 → 悬停读日期与数值
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：按日年度节律用 calendar-heatmap；一般行列矩阵改用 heatmap-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；用小时级数据强塞日历格。
-->
<template>
  <!-- recipe: calendar-heatmap-panel -->
  <section
    class="calendar-heatmap-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="calendar-heatmap-panel__head">
      <div class="calendar-heatmap-panel__heading">
        <h3 class="calendar-heatmap-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="calendar-heatmap-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="calendar-heatmap-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="calendar-heatmap-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="calendar-heatmap-panel__state" role="status">
      <span class="calendar-heatmap-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="calendar-heatmap-panel__state" role="alert">
      <p class="calendar-heatmap-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="calendar-heatmap-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="calendar-heatmap-panel__state">
      <p class="calendar-heatmap-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '日历热力图卡' },
  subtitle: { type: String, default: '' },
  days: { type: Array, default: () => [] },
  granularity: { type: String, default: 'day' },
  chartType: { type: String, default: 'calendar-heatmap' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.days.length > 0)

// @fill days 每项 { date: 'YYYY-MM-DD', value }；calendar 缺省按数据极值对齐周边界
const options = computed(() => ({
  type: props.chartType,
  calendarData: props.days,
  calendar: { granularity: props.granularity },
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  return `${props.title}，${props.days.length} 天记录`
})
</script>

<style scoped>
.calendar-heatmap-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.calendar-heatmap-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.calendar-heatmap-panel__heading {
  min-width: 0;
}

.calendar-heatmap-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.calendar-heatmap-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.calendar-heatmap-panel__chart {
  min-height: 160px;
}

.calendar-heatmap-panel__state {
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

.calendar-heatmap-panel__state-text {
  margin: 0;
}

.calendar-heatmap-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.calendar-heatmap-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
