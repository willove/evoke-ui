<!--
  骨架 · 流向与关系图卡（relation-panel）
  主任务：看多节点流向/连接结构与权重 → 找主要来源去向或关联
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：多级流向守恒用 sankey；节点间互相流动用 chord；有序节点连线用 arc。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；用流向图展示单层无序占比。
-->
<template>
  <!-- recipe: relation-panel -->
  <section
    class="relation-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="relation-panel__head">
      <div class="relation-panel__heading">
        <h3 class="relation-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="relation-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="relation-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="relation-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="relation-panel__state" role="status">
      <span class="relation-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="relation-panel__state" role="alert">
      <p class="relation-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="relation-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="relation-panel__state">
      <p class="relation-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '流向与关系图卡' },
  subtitle: { type: String, default: '' },
  nodes: { type: Array, default: () => [] },
  links: { type: Array, default: () => [] },
  chartType: { type: String, default: 'sankey' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.nodes.length > 0 && props.links.length > 0)

// @fill links 每项 { source, target, value }；不同图型按 type 映射到专属字段
const options = computed(() => {
  const dataKey = props.chartType === 'sankey' ? 'sankeyData' : props.chartType === 'chord' ? 'chordData' : 'arcData'
  return {
    type: props.chartType,
    [dataKey]: { nodes: props.nodes, links: props.links },
    tooltip: { show: true, trigger: 'hover' },
  }
})


const ariaLabel = computed(() => {
  return `${props.title}，${props.nodes.length} 个节点、${props.links.length} 条关系`
})
</script>

<style scoped>
.relation-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.relation-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.relation-panel__heading {
  min-width: 0;
}

.relation-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.relation-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.relation-panel__chart {
  min-height: 160px;
}

.relation-panel__state {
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

.relation-panel__state-text {
  margin: 0;
}

.relation-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.relation-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
