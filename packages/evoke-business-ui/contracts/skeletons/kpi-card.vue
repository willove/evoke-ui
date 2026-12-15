<!--
  骨架 · KPI 指标卡（kpi-card）
  主任务：看一个核心数值 → 看涨跌徽标 → 用迷你趋势确认方向。
  用法：复制到页面或挂件容器里；替换标 @fill 的数值、涨跌与走势数据。
  不要：一张卡里塞两个核心数值；给迷你趋势加图例与刻度；写死颜色。
-->
<template>
  <!-- recipe: kpi-card -->
  <eb-widget class="kpi-card" title="新增会员" icon="user-add" :aria-busy="state === 'loading'">
    <div v-if="state === 'default'" class="kpi-card__body">
      <div class="kpi-card__lead">
        <eb-statistic title="新增会员" :value="value" suffix="人" />
        <span class="kpi-card__delta" :class="{ 'is-down': delta < 0 }">
          <eb-icon :name="delta < 0 ? 'arrow-down' : 'arrow-up'" :size="12" />
          {{ delta >= 0 ? '+' : '' }}{{ delta }}% 较上周
        </span>
      </div>
      <div class="kpi-card__spark" aria-hidden="true">
        <eb-chart :options="sparkOptions" height="100%" />
      </div>
    </div>
    <p v-else-if="state === 'loading'" class="kpi-card__state" role="status">正在加载指标…</p>
    <p v-else-if="state === 'error'" class="kpi-card__state" role="alert">指标加载失败，请稍后重试。</p>
    <p v-else class="kpi-card__state">暂无指标数据</p>
  </eb-widget>
</template>

<script setup>
/**
 * KPI 指标卡骨架。
 * 数值、涨跌与走势分开传入：数值是事实，走势只是方向提示。
 */
import { computed, ref } from 'vue'
import { widgetOptions } from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

const props = defineProps({
  state: { type: String, default: 'default' },
  value: { type: Number, default: 326 },
  delta: { type: Number, default: 12.6 },
  // @fill 换成近 7 日真实走势
  trend: { type: Array, default: () => [12, 18, 16, 22, 26, 24, 31] },
})

const sparkOptions = computed(() => widgetOptions({
  type: 'sparkline',
  labels: props.trend.map((_, index) => `${index + 1} 日`),
  series: [{ name: '新增会员', data: props.trend }],
  ariaLabel: '近 7 日新增会员走势',
}))

/** @fill 换成真实请求；三态由请求结果决定 */
async function load() {
  void ref('default')
}
void load
</script>

<style scoped>
.kpi-card__body {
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
  color: var(--eb-success);
  font-size: var(--eb-font-small);
  white-space: nowrap;
}
.kpi-card__delta.is-down {
  color: var(--eb-danger);
}
.kpi-card__spark {
  height: var(--eb-widget-h);
  min-height: 48px;
}
.kpi-card__state {
  margin: 0;
  padding: var(--eb-space-4) 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>
