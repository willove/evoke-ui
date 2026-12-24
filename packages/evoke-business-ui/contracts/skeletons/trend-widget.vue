<!--
  骨架 · 迷你趋势卡（trend-widget）
  主任务：看折线或柱状的近期走势 → 单系列纯净呈现，多系列自动给出同色系紧凑图例。
  用法：复制到页面或挂件容器里；替换标 @fill 的标题、图型、时间点与系列数据。
  不要：单系列强行开图例或精确刻度；多系列隐藏图例让彩线无法辨认；写死图表色值。
-->
<template>
  <!-- recipe: trend-widget -->
  <eb-widget
    class="trend-widget"
    :title="title"
    icon="line-chart"
    flush
    :state="state"
    loading-text="正在加载走势…"
    empty-text="暂无走势数据"
    error-text="走势加载失败，请稍后重试。"
    @retry="emit('retry')"
  >
    <div class="trend-widget__body">
      <eb-chart :options="chartOptions" height="100%" />
    </div>
  </eb-widget>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { widgetOptions } from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

const props = defineProps({
  state: { type: String, default: 'default' },
  // @fill 换成卡片标题、图型（line / bar）、时间点与一条或多条走势系列
  title: { type: String, default: '近 7 日成交趋势' },
  type: { type: String, default: 'line', validator: (value) => ['line', 'bar'].includes(value) },
  labels: { type: Array, default: () => ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] },
  series: { type: Array, default: () => [{ name: '成交额（万元）', data: [18, 22, 21, 26, 29, 28, 34] }] },
})

defineEmits(['retry'])

const themeTick = ref(0)
const SERIES_TOKENS = [
  '--eb-color-primary',
  '--eb-color-primary-light-5',
  '--eb-color-primary-light-7',
  '--eb-color-primary-dark-2',
]

function cssColor(name) {
  if (typeof document === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

onMounted(() => {
  themeTick.value += 1
})

const chartOptions = computed(() => {
  themeTick.value
  const multi = props.series.length > 1
  const series = props.series.map((item, index) => {
    if (!multi) return item
    const color = cssColor(SERIES_TOKENS[index % SERIES_TOKENS.length])
    return color ? { ...item, color } : item
  })
  return widgetOptions({
    type: props.type,
    labels: props.labels,
    series,
    legend: multi ? { show: true, position: 'bottom' } : { show: false },
    ariaLabel: `${props.title}${multi ? `（${series.map((s) => s.name).join('、')}）` : ''}`,
  })
})
</script>

<style scoped>
.trend-widget__body {
  position: relative;
  flex: 1;
  min-height: calc(var(--eb-space-10) * 4);
}
.trend-widget__body > .ev-chart {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
