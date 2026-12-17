<!--
  骨架 · 转化漏斗（funnel-panel）
  主任务：看逐级转化 → 定位流失最大的阶段 → 悬停读各阶段数值与占比
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：只用于有明确先后顺序的阶段转化（访问 → 注册 → 付费）；无序占比改用 composition-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；打乱阶段顺序或塞入负值。
-->
<template>
  <!-- recipe: funnel-panel -->
  <section
    class="funnel-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="funnel-panel__head">
      <div class="funnel-panel__heading">
        <h3 class="funnel-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="funnel-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="funnel-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="funnel-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="funnel-panel__state" role="status">
      <span class="funnel-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="funnel-panel__state" role="alert">
      <p class="funnel-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="funnel-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="funnel-panel__state">
      <p class="funnel-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '转化漏斗' },
  subtitle: { type: String, default: '' },
  stages: { type: Array, default: () => [] },
  chartType: { type: String, default: 'funnel' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.stages.length > 0)

// @fill stages 按流程先后排列，每项 { label, value }；options 不写死颜色，由 EvChart 读主题令牌
const options = computed(() => ({
  type: props.chartType,
  funnelData: props.stages,
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  const names = props.stages.map((item) => item.label).filter(Boolean).join(' → ')
  return `${props.title}，${props.stages.length} 个阶段${names ? `：${names}` : ''}`
})
</script>

<style scoped>
.funnel-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.funnel-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.funnel-panel__heading {
  min-width: 0;
}

.funnel-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.funnel-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.funnel-panel__chart {
  min-height: 160px;
}

.funnel-panel__state {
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

.funnel-panel__state-text {
  margin: 0;
}

.funnel-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.funnel-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
