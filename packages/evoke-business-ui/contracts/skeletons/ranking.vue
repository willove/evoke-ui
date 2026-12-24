<!--
  骨架 · 排行榜（ranking）
  主任务：看多个类目的数值排序 → 比较条形长度 → 需要时展开查看完整榜单。
  用法：复制到页面或挂件容器里；替换标 @fill 的标题、指标名、单位与类目数值。
  不要：不按值从大到小排序；给挂件小图开图例；写死图表色值。
-->
<template>
  <!-- recipe: ranking -->
  <eb-widget
    class="ranking"
    :title="title"
    icon="bar-chart-h"
    :state="state"
    loading-text="正在加载排行…"
    empty-text="暂无排行数据"
    error-text="排行加载失败，请稍后重试。"
    @retry="emit('retry')"
  >
    <div class="ranking__body">
      <eb-chart :options="chartOptions" height="100%" />
    </div>
    <template v-if="sortedItems.length > limit" #footer>
      <eb-button link size="small" @click="expanded = !expanded">
        {{ expanded ? '收起榜单' : `查看全部 ${sortedItems.length} 项` }}
      </eb-button>
    </template>
  </eb-widget>
</template>

<script setup>
import { computed, ref } from 'vue'
import { widgetOptions } from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

const props = defineProps({
  state: { type: String, default: 'default' },
  // @fill 换成业务标题、指标名、单位与类目数组；默认展示前 limit 条，超出部分由底部「查看全部」展开
  title: { type: String, default: '区域销售排行' },
  metricName: { type: String, default: '销售额' },
  unit: { type: String, default: '万元' },
  limit: { type: Number, default: 5 },
  items: {
    type: Array,
    default: () => [
      { name: '华东', value: 286 },
      { name: '华南', value: 214 },
      { name: '华北', value: 168 },
      { name: '西南', value: 128 },
      { name: '华中', value: 104 },
      { name: '西北', value: 76 },
    ],
  },
})

defineEmits(['retry'])

const expanded = ref(false)
const sortedItems = computed(() => [...props.items].sort((a, b) => b.value - a.value))
const visibleItems = computed(() => {
  const max = Math.max(1, props.limit)
  return expanded.value ? sortedItems.value : sortedItems.value.slice(0, max)
})

const chartOptions = computed(() => {
  const seriesName = props.unit ? `${props.metricName}（${props.unit}）` : props.metricName
  return widgetOptions({
    type: 'horizontal-bar',
    labels: visibleItems.value.map((item) => item.name),
    padding: { top: 8, right: 40, bottom: 28, left: 64 },
    series: [{ name: seriesName, data: visibleItems.value.map((item) => item.value) }],
    ariaLabel: props.title,
  })
})
</script>

<style scoped>
.ranking__body {
  position: relative;
  flex: 1;
  min-height: calc(var(--eb-space-10) * 5);
}
/* flex:1 的 wrapper 高度由伸缩布局决定（非定值），height:100% 会回退 auto 导致画布 0 高；改为绝对填充 */
.ranking__body > .ev-chart {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
