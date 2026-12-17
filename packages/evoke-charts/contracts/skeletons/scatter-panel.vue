<!--
  骨架 · 散点相关图卡（scatter-panel）
  主任务：看两个数值变量的相关性、聚类与离群点 → 悬停读点坐标
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：两个连续变量看相关/离群用 scatter；多个变量两两相关改用 scatter-matrix-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；只有几个类目却硬画散点。
-->
<template>
  <!-- recipe: scatter-panel -->
  <section
    class="scatter-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="scatter-panel__head">
      <div class="scatter-panel__heading">
        <h3 class="scatter-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="scatter-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="scatter-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="scatter-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="scatter-panel__state" role="status">
      <span class="scatter-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="scatter-panel__state" role="alert">
      <p class="scatter-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="scatter-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="scatter-panel__state">
      <p class="scatter-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '散点相关图卡' },
  subtitle: { type: String, default: '' },
  points: { type: Array, default: () => [] },
  chartType: { type: String, default: 'scatter' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.points.length > 0)

// @fill points 每项 { x, y, label?, group?, size? }；options 不写死颜色，由 EvChart 读主题令牌
const options = computed(() => ({
  type: props.chartType,
  scatterData: props.points,
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  const names = props.points.map((item) => item.label).filter(Boolean).slice(0, 3).join('、')
  return `${props.title}，${props.points.length} 个数据点${names ? `：${names}` : ''}`
})
</script>

<style scoped>
.scatter-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.scatter-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.scatter-panel__heading {
  min-width: 0;
}

.scatter-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.scatter-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.scatter-panel__chart {
  min-height: 160px;
}

.scatter-panel__state {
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

.scatter-panel__state-text {
  margin: 0;
}

.scatter-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.scatter-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
