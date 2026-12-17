<!--
  骨架 · 矩阵热力图卡（heatmap-panel）
  主任务：看行 × 列交叉的数值强弱与模式 → 悬停读格子值
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：行列交叉的强度矩阵用 heatmap；按日期看全年日频节律用 calendar-heatmap-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；行列过多导致格子无法阅读。
-->
<template>
  <!-- recipe: heatmap-panel -->
  <section
    class="heatmap-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="heatmap-panel__head">
      <div class="heatmap-panel__heading">
        <h3 class="heatmap-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="heatmap-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="heatmap-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="heatmap-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="heatmap-panel__state" role="status">
      <span class="heatmap-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="heatmap-panel__state" role="alert">
      <p class="heatmap-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="heatmap-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="heatmap-panel__state">
      <p class="heatmap-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '矩阵热力图卡' },
  subtitle: { type: String, default: '' },
  points: { type: Array, default: () => [] },
  chartType: { type: String, default: 'heatmap' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.points.length > 0)

// @fill points 每项 { x, y, value }；色阶与主题走 EvChart，不在页面里写死颜色
const options = computed(() => ({
  type: props.chartType,
  heatmapData: props.points,
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  return `${props.title}，${props.points.length} 个单元格`
})
</script>

<style scoped>
.heatmap-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.heatmap-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.heatmap-panel__heading {
  min-width: 0;
}

.heatmap-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.heatmap-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.heatmap-panel__chart {
  min-height: 160px;
}

.heatmap-panel__state {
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

.heatmap-panel__state-text {
  margin: 0;
}

.heatmap-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.heatmap-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
