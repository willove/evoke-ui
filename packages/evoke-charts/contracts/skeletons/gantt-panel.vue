<!--
  骨架 · 任务排期甘特图卡（gantt-panel）
  主任务：看任务起止排期与进度 → 找关键路径/延期 → 悬停读详情
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：有起止日期的项目排期用 gantt；无时间的分类对比用 comparison-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；日期格式不可解析。
-->
<template>
  <!-- recipe: gantt-panel -->
  <section
    class="gantt-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="gantt-panel__head">
      <div class="gantt-panel__heading">
        <h3 class="gantt-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="gantt-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="gantt-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="gantt-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="gantt-panel__state" role="status">
      <span class="gantt-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="gantt-panel__state" role="alert">
      <p class="gantt-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="gantt-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="gantt-panel__state">
      <p class="gantt-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '任务排期甘特图卡' },
  subtitle: { type: String, default: '' },
  tasks: { type: Array, default: () => [] },
  today: { type: String, default: '' },
  chartType: { type: String, default: 'gantt' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.tasks.length > 0)

// @fill tasks 每项 { name, start, end, progress?, milestone?, dependsOn? }
const options = computed(() => ({
  type: props.chartType,
  ganttData: props.tasks,
  ...(props.today ? { ganttToday: props.today } : {}),
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  return `${props.title}，${props.tasks.length} 个任务`
})
</script>

<style scoped>
.gantt-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.gantt-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.gantt-panel__heading {
  min-width: 0;
}

.gantt-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.gantt-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.gantt-panel__chart {
  min-height: 160px;
}

.gantt-panel__state {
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

.gantt-panel__state-text {
  margin: 0;
}

.gantt-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.gantt-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
