<!--
  骨架 · 分组分布图卡（distribution-panel）
  主任务：比较多个类目的分布形状、中位数与离群点 → 悬停读统计值
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：比较中位数与离群用 boxplot；比较分布形状/多峰用 violin；单变量分布用 histogram-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；每组样本过少仍画密度。
-->
<template>
  <!-- recipe: distribution-panel -->
  <section
    class="distribution-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="distribution-panel__head">
      <div class="distribution-panel__heading">
        <h3 class="distribution-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="distribution-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="distribution-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="distribution-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="distribution-panel__state" role="status">
      <span class="distribution-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="distribution-panel__state" role="alert">
      <p class="distribution-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="distribution-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="distribution-panel__state">
      <p class="distribution-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '分组分布图卡' },
  subtitle: { type: String, default: '' },
  groups: { type: Array, default: () => [] },
  chartType: { type: String, default: 'boxplot' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

function quantile(sorted, p) {
  const pos = (sorted.length - 1) * p
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

const cleanGroups = computed(() => props.groups
  .map((group) => ({
    label: group.label,
    values: (Array.isArray(group.values) ? group.values : []).filter(Number.isFinite).slice().sort((a, b) => a - b),
  }))
  .filter((group) => group.values.length > 0))

const hasData = computed(() => cleanGroups.value.length > 0)

const boxData = computed(() => cleanGroups.value.map((group) => ({
  label: group.label,
  min: group.values[0],
  q1: quantile(group.values, 0.25),
  median: quantile(group.values, 0.5),
  q3: quantile(group.values, 0.75),
  max: group.values[group.values.length - 1],
})))

// @fill groups 每组 { label, values: number[] }；boxplot 统计量由样本自动计算，violin 自动算密度
const options = computed(() => ({
  type: props.chartType,
  ...(props.chartType === 'violin'
    ? { violinData: cleanGroups.value.map((group) => ({ label: group.label, values: group.values })) }
    : { boxData: boxData.value }),
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  const names = props.groups.map((item) => item.label).filter(Boolean).join('、')
  return `${props.title}，${props.groups.length} 组分布${names ? `：${names}` : ''}`
})
</script>

<style scoped>
.distribution-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.distribution-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.distribution-panel__heading {
  min-width: 0;
}

.distribution-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.distribution-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.distribution-panel__chart {
  min-height: 160px;
}

.distribution-panel__state {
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

.distribution-panel__state-text {
  margin: 0;
}

.distribution-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.distribution-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
