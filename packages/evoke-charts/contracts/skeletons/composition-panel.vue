<!--
  骨架 · 构成占比（composition-panel）
  主任务：看整体由哪些部分组成、各占多少
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：2–5 项且只需粗略占比用 pie / doughnut / rose，需要跨组对比构成用 stacked-bar。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；用占比图表达时间趋势。
-->
<template>
  <!-- recipe: composition-panel -->
  <section
    class="composition-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="composition-panel__head">
      <div class="composition-panel__heading">
        <h3 class="composition-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="composition-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="composition-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="composition-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="composition-panel__state" role="status">
      <span class="composition-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="composition-panel__state" role="alert">
      <p class="composition-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="composition-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="composition-panel__state">
      <p class="composition-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '构成占比' },
  subtitle: { type: String, default: '' },
  labels: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  chartType: { type: String, default: 'doughnut' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const PIE_TYPES = ['pie', 'doughnut', 'rose']
const isPie = computed(() => PIE_TYPES.includes(props.chartType))
const hasData = computed(() => props.labels.length > 0 && props.series.length > 0)

// @fill 数据接入后确认 chartType 仍是数据形态最适合的图型；options 不写死颜色，由 EvChart 读主题令牌
const options = computed(() => {
  const base = { type: props.chartType, tooltip: { show: true, trigger: 'hover' } }
  if (isPie.value) {
    // 饼族数据走 pieData：labels 为组成项名称，首条 series 的 data 为对应数值，0 / 负值不进占比图
    const values = props.series[0]?.data || []
    return {
      ...base,
      pieData: props.labels.map((label, index) => ({ name: String(label), value: Number(values[index]) || 0 })),
      legend: { show: props.labels.length > 1, position: 'top' },
    }
  }
  return {
    ...base,
    labels: props.labels,
    series: props.series,
    legend: { show: props.series.length > 1, position: 'top' },
  }
})

const ariaLabel = computed(() => {
  if (isPie.value) {
    const names = props.labels.filter(Boolean).join('、')
    return `${props.title}，${props.labels.length} 个扇区${names ? `：${names}` : ''}`
  }
  const names = props.series.map((item) => item.name).filter(Boolean).join('、')
  return `${props.title}，${props.labels.length} 个类目${names ? `：${names}` : ''}`
})
</script>

<style scoped>
.composition-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.composition-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.composition-panel__heading {
  min-width: 0;
}

.composition-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.composition-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.composition-panel__chart {
  min-height: 160px;
}

.composition-panel__state {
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

.composition-panel__state-text {
  margin: 0;
}

.composition-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.composition-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
