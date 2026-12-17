<!--
  骨架 · 散点矩阵图卡（scatter-matrix-panel）
  主任务：一次看多个连续变量的两两相关性 → 找线性带与离群样本
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：多个连续数值维度两两关系用 scatter-matrix；只有两个变量用 scatter-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；字段超过 5 个导致格子过密。
-->
<template>
  <!-- recipe: scatter-matrix-panel -->
  <section
    class="scatter-matrix-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="scatter-matrix-panel__head">
      <div class="scatter-matrix-panel__heading">
        <h3 class="scatter-matrix-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="scatter-matrix-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="scatter-matrix-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="scatter-matrix-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="scatter-matrix-panel__state" role="status">
      <span class="scatter-matrix-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="scatter-matrix-panel__state" role="alert">
      <p class="scatter-matrix-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="scatter-matrix-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="scatter-matrix-panel__state">
      <p class="scatter-matrix-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '散点矩阵图卡' },
  subtitle: { type: String, default: '' },
  fields: { type: Array, default: () => [] },
  rows: { type: Array, default: () => [] },
  chartType: { type: String, default: 'scatter-matrix' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.fields.length >= 2 && props.rows.length > 0)

// @fill fields 为数值字段名数组，rows 每项包含这些字段与可选 label；options 不写死颜色
const options = computed(() => ({
  type: props.chartType,
  matrixFields: props.fields,
  matrixData: props.rows,
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  return `${props.title}，${props.fields.length} 个字段、${props.rows.length} 条样本`
})
</script>

<style scoped>
.scatter-matrix-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.scatter-matrix-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.scatter-matrix-panel__heading {
  min-width: 0;
}

.scatter-matrix-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.scatter-matrix-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.scatter-matrix-panel__chart {
  min-height: 160px;
}

.scatter-matrix-panel__state {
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

.scatter-matrix-panel__state-text {
  margin: 0;
}

.scatter-matrix-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.scatter-matrix-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
