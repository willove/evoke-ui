<!--
  骨架 · 经营总览看板（dashboard-overview）
  主任务：一屏看核心经营指标、趋势与渠道构成，并跟进重点客户。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的字段与数据。
  不要：在骨架里发请求；把看板堆成等大卡片阵列；同一屏出现第二个强调主按钮。
-->
<template>
  <!-- recipe: dashboard-overview -->
  <eb-data-workspace
    title="经营总览"
    description="今日实时 · 更新于 10:30"
    :state="state"
    :framed="false"
    @retry="load"
  >
    <template #aside>
      <span class="db-members" aria-label="协作成员">
        <eb-avatar v-for="name in members" :key="name" :size="28">{{ name }}</eb-avatar>
      </span>
    </template>

    <!-- 页头右侧只放次操作；强调主操作经应用壳 topbar-primary 传入 -->
    <template #actions>
      <eb-button><eb-icon name="download" :size="14" />导出报表</eb-button>
    </template>

    <!-- 第一行四个核心指标，第二行两块宽图表：趋势占两格，渠道构成占两格 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="成交总额" icon="money-cny-circle">
        <div class="db-tile">
          <span class="eb-widget__value">86.4<span class="eb-widget__unit">万</span></span>
          <span class="eb-widget__trend is-good"><eb-icon name="arrow-up" :size="12" />较上周 +12.6%</span>
        </div>
      </eb-widget>

      <eb-widget title="支付订单" icon="file-list-3">
        <div class="db-tile">
          <span class="eb-widget__value">1,842<span class="eb-widget__unit">单</span></span>
          <span class="eb-widget__trend">支付转化 4.7%</span>
        </div>
      </eb-widget>

      <eb-widget title="新增会员" icon="user-add">
        <div class="db-tile">
          <span class="eb-widget__value">326<span class="eb-widget__unit">人</span></span>
          <span class="eb-widget__trend is-good">近 7 日 +3.1%</span>
        </div>
      </eb-widget>

      <eb-widget title="退款率" icon="arrow-go-back">
        <div class="db-tile">
          <span class="eb-widget__value">2.1<span class="eb-widget__unit">%</span></span>
          <span class="eb-widget__trend">较昨日 -0.4%</span>
        </div>
      </eb-widget>

      <!-- @fill 图表挂件：选项交给 EbChart，颜色走主题令牌，不写死 color -->
      <eb-widget class="is-wide" title="近 30 天成交趋势" icon="line-chart" flush>
        <eb-chart :options="trendOptions" height="100%" />
      </eb-widget>

      <eb-widget class="is-wide" title="渠道构成" icon="pie-chart" flush>
        <eb-chart :options="channelOptions" height="100%" />
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="range" :options="rangeOptions" aria-label="切换统计时间范围" />
    </template>

    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="channel" :options="channelOptionsFilter" size="small" aria-label="按渠道筛选" />
      <span class="db-count">共 {{ filteredRows.length }} 条重点客户</span>
    </template>

    <!-- @fill 主内容：重点客户跟进表；筛选无结果给清空出口，整体无数据交给工作区空态 -->
    <eb-data-table
      v-if="filteredRows.length"
      :data="filteredRows"
      :columns="columns"
      :total="filteredRows.length"
      :page="1"
      :page-size="10"
      :show-total="false"
      :operations-width="68"
      :table-attrs="{ highlightCurrentRow: true, stripe: false }"
    >
      <template #name="{ row }">
        <span class="db-name">{{ row.name }}</span>
      </template>
      <template #level="{ row }">
        <eb-tag effect="light" :type="row.level === '重点' ? 'warning' : 'success'">{{ row.level }}</eb-tag>
      </template>
      <template #operations>
        <eb-button link size="small">跟进</eb-button>
      </template>
    </eb-data-table>

    <eb-empty-state
      v-else
      icon="search"
      title="没有匹配的重点客户"
      description="尝试切换渠道或清空筛选条件。"
    >
      <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
    </eb-empty-state>

    <template #empty>
      <eb-empty-state icon="line-chart" title="暂无经营数据" description="接入数据来源，或切换统计时间范围查看历史数据。">
        <template #actions><eb-button type="primary">接入数据源</eb-button></template>
      </eb-empty-state>
    </template>
  </eb-data-workspace>
</template>

<script setup>
/**
 * 经营总览看板骨架。
 * 状态只有三种来源：请求中（loading）、没有数据（empty）、请求失败（error）。
 * 下面的 load 只演示数据流转，真实项目里应由接口结果驱动。
 */
import { computed, ref } from 'vue'

const props = defineProps({
  /** 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变 */
  initialState: { type: String, default: 'default' },
})

const state = ref(props.initialState)
const range = ref('30d')
const channel = ref('all')
const members = ref(['林', '周', '陈'])

const rangeOptions = [
  { label: '今日', value: 'today' },
  { label: '近 7 天', value: '7d' },
  { label: '近 30 天', value: '30d' },
]
const channelOptionsFilter = [
  { label: '全部渠道', value: 'all' },
  { label: '线上', value: 'online' },
  { label: '门店', value: 'store' },
  { label: '分销', value: 'reseller' },
]

// @fill 换成真实数据源；不要在骨架里发请求
const rows = ref([
  { id: 'C-2041', name: '星海科技', level: '重点', owner: '周航', amount: 128000, stage: '复购洽谈', channel: 'online' },
  { id: 'C-2042', name: '云岭商贸', level: '跟进', owner: '林岚', amount: 64000, stage: '方案确认', channel: 'store' },
  { id: 'C-2043', name: '北辰零售', level: '重点', owner: '陈一', amount: 86000, stage: '合同审批', channel: 'online' },
])
const filteredRows = computed(() => (
  channel.value === 'all' ? rows.value : rows.value.filter((row) => row.channel === channel.value)
))
const columns = [
  { prop: 'name', label: '客户' },
  { prop: 'level', label: '等级' },
  { prop: 'owner', label: '负责人' },
  { prop: 'stage', label: '当前阶段' },
  { prop: 'operations', label: '操作' },
]

const trendOptions = ref({
  type: 'line',
  labels: ['1 日', '5 日', '10 日', '15 日', '20 日', '25 日', '30 日'],
  series: [
    { name: '成交额（万元）', data: [18, 22, 21, 26, 29, 28, 34] },
    { name: '目标（万元）', data: [20, 21, 23, 25, 27, 29, 31] },
  ],
  legend: { show: true, position: 'top' },
  tooltip: { show: true, trigger: 'hover' },
})
const channelOptions = ref({
  type: 'doughnut',
  labels: ['线上', '门店', '分销'],
  series: [{ name: '成交额', data: [52, 28, 20] }],
  legend: { show: true, position: 'bottom' },
  tooltip: { show: true, trigger: 'hover' },
})

function clearFilter() {
  channel.value = 'all'
}

/**
 * @fill 换成真实请求。骨架只示范状态怎么流转，不在这里发请求。
 */
async function load() {
  state.value = 'loading'
  // const data = await fetchDashboard() → state.value = data ? 'default' : 'empty'
  state.value = 'default'
  // catch 分支 → state.value = 'error'
}
</script>

<style scoped>
.db-members {
  display: inline-flex;
  gap: var(--eb-space-1);
}
.db-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}
.db-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.db-name {
  color: var(--eb-text);
  font-weight: 500;
}
</style>
