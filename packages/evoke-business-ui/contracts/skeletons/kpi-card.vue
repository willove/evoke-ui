<!--
  骨架 · KPI 指标卡（kpi-card）
  主任务：看一个核心数值 → 看涨跌徽标 → 用迷你趋势确认方向。
  用法：复制到页面或挂件容器里；替换标 @fill 的标题、图标、数值、单位、涨跌口径与走势数据。
  不要：一张卡里塞两个核心数值；在正文重复挂件卡头标题；给迷你趋势加图例与刻度；写死颜色。
-->
<template>
  <!-- recipe: kpi-card -->
  <eb-widget
    class="kpi-card"
    :title="title"
    :icon="icon"
    :state="state"
    loading-text="正在加载指标…"
    empty-text="暂无指标数据"
    error-text="指标加载失败，请稍后重试。"
    @retry="emit('retry')"
  >
    <div class="kpi-card__body">
      <div class="kpi-card__lead">
        <eb-statistic :value="value" :suffix="unit" />
        <span class="kpi-card__delta" :class="{ 'is-down': delta < 0, 'is-flat': delta === 0 }">
          <eb-icon v-if="delta !== 0" :name="delta < 0 ? 'arrow-down' : 'arrow-up'" :size="12" aria-hidden="true" />
          <span>{{ deltaText }}</span>
        </span>
      </div>
      <!-- 迷你趋势本身支持键盘巡历，不要加 aria-hidden 包住可聚焦 canvas -->
      <div v-if="trend.length" class="kpi-card__spark">
        <eb-chart :options="sparkOptions" height="100%" />
      </div>
    </div>
  </eb-widget>
</template>

<script setup>
/**
 * KPI 指标卡骨架。
 * 数值、涨跌与走势分开传入：数值是事实，涨跌徽标按方向着色（0 走中性灰），走势只作方向提示。
 * 三态由外部请求结果通过 state 下发；错误态点击重试通过 retry 事件交回业务层。
 */
import { computed } from 'vue'
import { widgetOptions } from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

const props = defineProps({
  state: { type: String, default: 'default' },
  // @fill 换成真实指标名、图标、核心数值、单位、对比周期、涨跌幅与近期走势
  title: { type: String, default: '新增会员' },
  icon: { type: String, default: 'user-add' },
  value: { type: Number, default: 326 },
  unit: { type: String, default: '人' },
  delta: { type: Number, default: 12.6 },
  period: { type: String, default: '较上周' },
  trend: { type: Array, default: () => [12, 18, 16, 22, 26, 24, 31] },
})

const emit = defineEmits(['retry'])

const deltaText = computed(() => {
  const sign = props.delta > 0 ? '+' : ''
  return `${sign}${props.delta}% ${props.period}`.trim()
})

const sparkOptions = computed(() => widgetOptions({
  type: 'sparkline',
  labels: props.trend.map((_, index) => `${index + 1} 日`),
  series: [{ name: props.title, data: props.trend }],
  ariaLabel: `${props.period}${props.title}走势`,
}))
</script>

<style scoped>
.kpi-card__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.kpi-card__lead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--eb-space-3);
}
.kpi-card__delta {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-1);
  align-self: flex-start;
  padding: var(--eb-space-1) var(--eb-space-2);
  border-radius: var(--eb-radius-small);
  background: var(--eb-color-success-light-9);
  color: var(--eb-color-success-dark-2);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-medium);
  white-space: nowrap;
}
.kpi-card__delta.is-down {
  background: var(--eb-color-danger-light-9);
  color: var(--eb-color-danger-dark-2);
}
.kpi-card__delta.is-flat {
  background: var(--eb-surface-subtle);
  color: var(--eb-text-secondary);
}
.kpi-card__spark {
  position: relative;
  flex: 1;
  min-height: var(--eb-space-12);
}
.kpi-card__spark > .ev-chart {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
