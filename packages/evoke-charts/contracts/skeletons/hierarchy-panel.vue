<!--
  骨架 · 层级构成（hierarchy-panel）
  主任务：看层级构成的面积/环层占比 → 识别主要分组 → 悬停读层级路径与数值
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：矩形树图优先看面积与占比，sunburst 适合 2–3 层、每层 3–6 个类目的路径阅读。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；用层级图展示扁平非层级数据。
-->
<template>
  <!-- recipe: hierarchy-panel -->
  <section
    class="hierarchy-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="hierarchy-panel__head">
      <div class="hierarchy-panel__heading">
        <h3 class="hierarchy-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="hierarchy-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="hierarchy-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="hierarchy-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="hierarchy-panel__state" role="status">
      <span class="hierarchy-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="hierarchy-panel__state" role="alert">
      <p class="hierarchy-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="hierarchy-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="hierarchy-panel__state">
      <p class="hierarchy-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '层级构成' },
  subtitle: { type: String, default: '' },
  treeData: { type: Array, default: () => [] },
  chartType: { type: String, default: 'treemap' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.treeData.length > 0)

// @fill 数据接入后确认层级数据叶子带 value；options 不写死颜色，由 EvChart 读主题令牌
const options = computed(() => ({
  type: props.chartType,
  ...(props.chartType === 'sunburst'
    ? { sunburstData: props.treeData }
    : { treemapData: props.treeData }),
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  return `${props.title}，${props.treeData.length} 个顶层分组`
})
</script>

<style scoped>
.hierarchy-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.hierarchy-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.hierarchy-panel__heading {
  min-width: 0;
}

.hierarchy-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.hierarchy-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.hierarchy-panel__chart {
  min-height: 160px;
}

.hierarchy-panel__state {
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

.hierarchy-panel__state-text {
  margin: 0;
}

.hierarchy-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.hierarchy-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
