<!--
  骨架 · 增减拆解瀑布图卡（waterfall-panel）
  主任务：看期初到期末的增减构成 → 找主要贡献项 → 悬停读变化值
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：从期初经正负变化到期末的桥接用 waterfall；组成项无顺序的占比用 composition-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；把无序分类硬塞成瀑布。
-->
<template>
  <!-- recipe: waterfall-panel -->
  <section
    class="waterfall-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="waterfall-panel__head">
      <div class="waterfall-panel__heading">
        <h3 class="waterfall-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="waterfall-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="waterfall-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="waterfall-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="waterfall-panel__state" role="status">
      <span class="waterfall-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="waterfall-panel__state" role="alert">
      <p class="waterfall-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="waterfall-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="waterfall-panel__state">
      <p class="waterfall-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '增减拆解瀑布图卡' },
  subtitle: { type: String, default: '' },
  labels: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  chartType: { type: String, default: 'waterfall' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.labels.length > 0 && props.series.length > 0)

// @fill labels 按流程顺序排列，series 为一条增减序列；options 不写死颜色
const options = computed(() => ({
  type: props.chartType,
  labels: props.labels,
  series: props.series,
  // 口径：labels 末项是期末合计列（从 0 起画全高），中间项按正负增量累计
  ...(props.labels.length > 1 ? { waterfall: { totalIndices: [props.labels.length - 1] } } : {}),
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  const names = props.labels.map((item, i) => `${item}`).slice(0, 3).join(' → ')
  return `${props.title}，${props.labels.length} 个阶段${names ? `：${names}…` : ''}`
})
</script>

<style scoped>
.waterfall-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.waterfall-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.waterfall-panel__heading {
  min-width: 0;
}

.waterfall-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.waterfall-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.waterfall-panel__chart {
  min-height: 160px;
}

.waterfall-panel__state {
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

.waterfall-panel__state-text {
  margin: 0;
}

.waterfall-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.waterfall-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
