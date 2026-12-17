<!--
  骨架 · 集合重叠图卡（venn-panel）
  主任务：看 2–3 个集合的独有与交集规模 → 悬停读交集值
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的数据接入与文案，不要重写整卡布局。
  选型：2–3 个集合重叠用 venn；节点间有向流动改用 relation-panel。
  不要：在页面里写死图表颜色；空数据时保留空坐标轴；集合超过 3 个仍用韦恩。
-->
<template>
  <!-- recipe: venn-panel -->
  <section
    class="venn-panel"
    :aria-busy="state === 'loading'"
    :style="{ '--panel-chart-height': typeof height === 'number' ? `${height}px` : height }"
  >
    <header class="venn-panel__head">
      <div class="venn-panel__heading">
        <h3 class="venn-panel__title">{{ title }}</h3>
        <p v-if="subtitle" class="venn-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="venn-panel__actions">
        <slot name="actions" />
      </div>
    </header>

    <!-- @fill 图型从 chartSelection.allowedTypes 选择，并在 plan.task.content.chartRationale 写明理由 -->
    <div
      v-if="state === 'default' && hasData"
      class="venn-panel__chart"
      role="img"
      :aria-label="ariaLabel"
    >
      <EvChart :options="options" :height="height" />
    </div>

    <div v-else-if="state === 'loading'" class="venn-panel__state" role="status">
      <span class="venn-panel__pulse" aria-hidden="true" />
      <span>正在加载图表数据…</span>
    </div>

    <div v-else-if="state === 'error'" class="venn-panel__state" role="alert">
      <p class="venn-panel__state-text">图表数据加载失败，请重新加载。</p>
      <button type="button" class="venn-panel__retry" @click="emit('retry')">重新加载</button>
    </div>

    <div v-else class="venn-panel__state">
      <p class="venn-panel__state-text">暂无图表数据</p>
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
  title: { type: String, default: '集合重叠图卡' },
  subtitle: { type: String, default: '' },
  items: { type: Array, default: () => [] },
  chartType: { type: String, default: 'venn' },
  height: { type: [Number, String], default: 280 },
})

const emit = defineEmits(['retry'])

const hasData = computed(() => props.items.length > 0)

// @fill items：单集合 { name, value }，交集 { sets: [a, b], value }
const options = computed(() => ({
  type: props.chartType,
  vennData: props.items,
  tooltip: { show: true, trigger: 'hover' },
}))


const ariaLabel = computed(() => {
  const names = props.items.filter((item) => item.name).map((item) => item.name).slice(0, 3).join('、')
  return `${props.title}，${props.items.length} 条集合与交集记录${names ? `：${names}` : ''}`
})
</script>

<style scoped>
.venn-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 8px;
}

.venn-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.venn-panel__heading {
  min-width: 0;
}

.venn-panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ev-text-color-primary);
}

.venn-panel__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ev-text-color-secondary);
}

.venn-panel__chart {
  min-height: 160px;
}

.venn-panel__state {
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

.venn-panel__state-text {
  margin: 0;
}

.venn-panel__pulse {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ev-color-series-1);
  opacity: 0.35;
}

.venn-panel__retry {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--ev-text-color-primary);
  cursor: pointer;
  background: var(--ev-bg-color);
  border: 1px solid var(--ev-border-color);
  border-radius: 6px;
}
</style>
