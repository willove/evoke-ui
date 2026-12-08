# StatCard 指标卡

单指标数据卡：图标 + 标签 + 数值 + 涨跌趋势，适合看板顶部、列表页头部的关键指标展示。数值默认按位翻动，仅变更的数位上下滚动、未变动的位保持静止，并自动处理千分位与格式化字符串。

## 基础用法

<DemoBlock>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
    <eb-stat-card label="本月销售额" :value="sales" icon="funds" type="primary" :trend="12.4" />
    <eb-stat-card label="新增订单" :value="orders" icon="shopping-cart" type="success" :trend="8.1" />
    <eb-stat-card label="新增用户" :value="942" icon="user" type="warning" :trend="-2.3" />
    <eb-stat-card label="客单价" :value="286" suffix="元" icon="wallet" type="info" :trend="1.8" />
  </div>
  <div style="margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap;">
    <eb-button @click="orders += 1">订单 +1</eb-button>
    <eb-button @click="orders += 120">订单 +120</eb-button>
    <eb-button @click="orders = Math.max(0, orders - 15)">订单 -15</eb-button>
    <eb-button @click="sales += 2650">销售额 +2,650</eb-button>
  </div>
</DemoBlock>

## 后缀与字符串值

`suffix` 适合「万元 / % / 单」这类单位；`value` 传格式化字符串（如 `'8,641'`）时原样展示，且同样支持按位翻动其中的数字位：

<DemoBlock>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
    <eb-stat-card label="月活跃设备" value="3.2" suffix="万台" icon="dashboard" />
    <eb-stat-card label="剩余库存" :value="stockText" icon="inbox" />
  </div>
  <div style="margin-top: 12px;">
    <eb-button @click="bumpStock">库存 +7</eb-button>
  </div>
</DemoBlock>

## 关闭按位翻动

`count-up` 设为 `false` 后数值直接切换、不做滚轮动画与千分位格式化：

<DemoBlock>
  <eb-stat-card label="今日访问（实时）" :value="realtime" icon="line-chart" type="success" :count-up="false" :trend="4.2" />
  <div style="margin-top: 12px">
    <eb-button @click="refresh">模拟刷新数据</eb-button>
  </div>
</DemoBlock>

## 插槽

value / trend 均可自定义；trend 插槽带 `trend` 作用域值：

<DemoBlock>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
    <eb-stat-card label="任务完成率" :value="76" suffix="%" icon="file-list" type="primary">
      <template #value>
        <span style="font-weight:600">76<small style="font-size:14px"> / 100</small></span>
      </template>
    </eb-stat-card>
    <eb-stat-card label="服务可用性" :value="99" suffix="%" icon="sunny" type="success" :trend="0.2">
      <template #trend>
        <span style="font-size:12px">近 30 天保持稳定</span>
      </template>
    </eb-stat-card>
  </div>
</DemoBlock>

<script setup>
import { ref } from 'vue'
const sales = ref(128430)
const orders = ref(3568)
const stock = ref(8641)
const stockText = ref('8,641')
const bumpStock = () => {
  stock.value += 7
  stockText.value = stock.value.toLocaleString()
}
const realtime = ref(1024)
const refresh = () => {
  realtime.value = Math.round(800 + Math.random() * 1200)
}
</script>

<ApiTable title="StatCard Props" :rows="[
  { name: 'label', desc: '指标名称', type: 'string', default: '' },
  { name: 'value', desc: '指标值；数字带千分位与按位翻动，字符串原样展示（含数字位亦可按位翻动）', type: 'string | number', default: '—' },
  { name: 'icon', desc: '图标名', type: 'string', default: '' },
  { name: 'type', desc: '图标底色语义', type: 'primary | success | warning | danger | info', default: 'primary' },
  { name: 'trend', desc: '涨跌百分比：正数涨（上箭头）、负数跌（下箭头）', type: 'number', default: '—' },
  { name: 'countUp', desc: '数值变化时按位翻动', type: 'boolean', default: 'true' },
  { name: 'countDuration', desc: '单次翻动过渡时长（ms）', type: 'number', default: '360' },
  { name: 'suffix', desc: '数值后缀单位', type: 'string', default: '' },
]" />

<ApiTable title="StatCard Slots" :rows="[
  { name: 'icon', desc: '自定义图标区', type: '—', default: '—' },
  { name: 'label', desc: '自定义指标名', type: '—', default: '—' },
  { name: 'value', desc: '自定义数值区（替换数值与后缀）', type: '—', default: '—' },
  { name: 'trend', desc: '自定义趋势区，作用域插槽：{ trend }', type: '—', default: '—' },
]" />
