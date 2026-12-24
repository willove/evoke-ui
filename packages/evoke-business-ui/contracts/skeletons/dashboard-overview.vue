<!--
  骨架 · 经营总览看板（dashboard-overview）
  主任务：一屏看核心经营指标、趋势与渠道构成，并跟进重点客户。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的接口字段与数据；嵌入已有应用壳使用。
  不要：在骨架里发真实网络请求；把宽图塞进四列挂件栅格挖洞；让筛选控件只改样式不改数据。
-->
<template>
  <!-- recipe: dashboard-overview -->
  <eb-data-workspace
    title="经营总览"
    :description="`统计口径：${rangeLabel} · 成交金额、订单转化与重点客户跟进`"
    :state="state"
    :framed="false"
    @retry="load"
  >
    <!-- 页头右侧只放次操作：导出当前筛选口径报表 -->
    <template #actions>
      <eb-button @click="exportReport"><eb-icon name="download" :size="14" />导出报表</eb-button>
    </template>

    <!-- 第一行四个等高 KPI 挂件，数值随时间范围与渠道筛选联动 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="成交总额" icon="money-cny">
        <div class="db-tile">
          <span class="db-tile__value">{{ kpiStats.revenue }}<span class="db-tile__unit">万</span></span>
          <span class="db-tile__meta">{{ channelGrowthText }} {{ kpiStats.growth }}%</span>
        </div>
      </eb-widget>
      <eb-widget title="支付订单" icon="file-list">
        <div class="db-tile">
          <span class="db-tile__value">{{ kpiStats.orders.toLocaleString('zh-CN') }}<span class="db-tile__unit">单</span></span>
          <span class="db-tile__meta">客单价 ¥{{ kpiStats.avgOrder.toLocaleString('zh-CN') }}</span>
        </div>
      </eb-widget>
      <eb-widget title="新增会员" icon="user-add">
        <div class="db-tile">
          <span class="db-tile__value">{{ kpiStats.newMembers.toLocaleString('zh-CN') }}<span class="db-tile__unit">人</span></span>
          <span class="db-tile__meta">{{ rangeLabel }}新增去重会员</span>
        </div>
      </eb-widget>
      <eb-widget title="退款率" icon="refund">
        <div class="db-tile">
          <span class="db-tile__value">{{ kpiStats.refundRate }}<span class="db-tile__unit">%</span></span>
          <span class="db-tile__meta">{{ channel === 'all' ? '全部渠道加权口径' : `${channelLabel}渠道口径` }}</span>
        </div>
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="range" :options="rangeOptions" aria-label="切换统计时间范围" />
    </template>

    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="channel" :options="channelFilterOptions" size="small" aria-label="按渠道筛选" />
      <eb-input v-model="keyword" size="small" clearable placeholder="搜索客户名称或负责人" class="db-search" aria-label="搜索重点客户" />
      <span class="db-count">共 {{ filteredRows.length }} 条重点客户</span>
      <span v-if="notice" class="db-notice" role="status">{{ notice }}</span>
    </template>

    <div class="db-main">
      <!-- 顶部两栏图表：左趋势（单色主线），右渠道构成（主色同色相梯度） -->
      <div class="db-charts">
        <eb-card :title="`${rangeLabel}成交趋势`" :description="trendDescription" title-tag="h2">
          <eb-chart :options="trendOptions" :height="240" />
        </eb-card>
        <eb-card title="渠道构成" description="成交金额占比 · 随时间范围联动" title-tag="h2">
          <eb-chart :options="channelPieOptions" :height="240" />
        </eb-card>
      </div>

      <!-- 主内容：重点客户跟进表（含金额列），渠道与关键词筛选真实过滤 -->
      <eb-section-card title="重点客户跟进" :padding="false">
        <eb-data-table
          v-if="filteredRows.length"
          :data="filteredRows"
          :columns="columns"
          :total="filteredRows.length"
          :page="1"
          :page-size="10"
          :show-total="false"
          :table-attrs="{ highlightCurrentRow: true, stripe: false }"
        >
          <template #name="{ row }">
            <span class="db-name">{{ row.name }}</span>
          </template>
          <template #amount="{ row }">
            <span class="db-num">¥{{ row.amount.toLocaleString('zh-CN') }}</span>
          </template>
          <template #level="{ row }">
            <eb-tag effect="light" :type="row.level === '重点' ? 'primary' : 'info'">{{ row.level }}</eb-tag>
          </template>
          <template #operations="{ row }">
            <eb-button link size="small" @click="openFollow(row)">跟进</eb-button>
          </template>
        </eb-data-table>
        <div v-else class="db-filter-empty">
          <eb-empty-state
            icon="search"
            title="没有匹配的重点客户"
            description="尝试切换渠道或清空关键词筛选条件。"
          >
            <template #actions><eb-button :disabled="!hasFilter" @click="clearFilter">清空筛选</eb-button></template>
          </eb-empty-state>
        </div>
      </eb-section-card>
    </div>

    <template #empty>
      <eb-empty-state icon="line-chart" title="暂无经营数据" description="尚未接入数据源，或所选时间范围内还没有成交记录。">
        <template #actions><eb-button type="primary" @click="connectSource">接入数据源</eb-button></template>
      </eb-empty-state>
    </template>
  </eb-data-workspace>

  <eb-dialog v-model="followVisible" :title="`跟进客户 · ${followForm.name}`" width="480px">
    <eb-form label-width="80px" class="db-follow-form">
      <eb-form-item label="跟进阶段">
        <eb-select v-model="followForm.stage" :options="stageOptions" placeholder="请选择跟进阶段" />
      </eb-form-item>
      <eb-form-item label="跟进备注">
        <eb-input v-model="followForm.note" placeholder="记录本次沟通结论（选填）" :maxlength="80" />
      </eb-form-item>
    </eb-form>
    <template #footer>
      <eb-button @click="followVisible = false">取消</eb-button>
      <eb-button type="primary" @click="saveFollow">保存跟进</eb-button>
    </template>
  </eb-dialog>
</template>

<script setup>
/**
 * 经营总览看板骨架。
 * range 与 channel 两个维度共同决定 KPI、趋势序列与渠道构成；客户表再叠加关键词过滤。
 * 四态由 initialState 下发并响应外部变更；load() 恢复 default。
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'

const props = defineProps({
  /** 外部状态入口：default / loading / empty / error */
  initialState: { type: String, default: 'default' },
})

const VALID_STATES = ['default', 'loading', 'empty', 'error']
const state = ref(VALID_STATES.includes(props.initialState) ? props.initialState : 'default')
const range = ref('30d')
const channel = ref('all')
const keyword = ref('')
const notice = ref('')
const followVisible = ref(false)
const followForm = reactive({ id: '', name: '', stage: '', note: '' })

watch(() => props.initialState, (val) => {
  state.value = VALID_STATES.includes(val) ? val : 'default'
})

const themeTick = ref(0)
function cssColor(name) {
  if (typeof document === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
onMounted(() => {
  themeTick.value += 1
})

const rangeOptions = [
  { label: '今日', value: 'today' },
  { label: '近 7 天', value: '7d' },
  { label: '近 30 天', value: '30d' },
]
const channelFilterOptions = [
  { label: '全部渠道', value: 'all' },
  { label: '线上', value: 'online' },
  { label: '门店', value: 'store' },
  { label: '分销', value: 'reseller' },
]
const CHANNEL_META = {
  all: { label: '全部渠道', factor: 1, growth: 12.6, refund: 2.1, orderDiv: 468 },
  online: { label: '线上', factor: 0.54, growth: 16.8, refund: 2.6, orderDiv: 392 },
  store: { label: '门店', factor: 0.3, growth: 9.4, refund: 1.3, orderDiv: 568 },
  reseller: { label: '分销', factor: 0.16, growth: 6.2, refund: 1.9, orderDiv: 760 },
}
const RANGE_LABEL = { today: '今日', '7d': '近 7 天', '30d': '近 30 天' }

// 各时间范围的基准成交额序列（单位：万元）；标签数与数据点数严格一一对应
const TREND_PRESETS = {
  today: {
    labels: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
    data: [1.2, 0.8, 0.6, 1.1, 2.8, 5.4, 7.2, 6.9, 8.1, 11.4, 13.6, 12.3],
  },
  '7d': {
    labels: ['12-18', '12-19', '12-20', '12-21', '12-22', '12-23', '12-24'],
    data: [11.8, 13.4, 15.2, 14.6, 16.1, 18.9, 20.3],
  },
  '30d': {
    labels: Array.from({ length: 30 }, (_, i) => `${i + 1} 日`),
    data: [
      18.2, 19.6, 21.4, 20.1, 23.5, 22.8, 24.2, 26.1, 25.4, 27.8,
      26.5, 28.2, 29.6, 31.2, 30.4, 32.8, 34.1, 33.5, 35.2, 36.8,
      38.4, 37.9, 39.5, 41.2, 40.6, 42.8, 44.1, 43.6, 45.2, 46.8,
    ],
  },
}

// @fill 换成真实客户数据；9 条覆盖全部渠道且「线上」4 条、「门店」3 条、「分销」2 条
const INITIAL_CUSTOMERS = [
  { id: 'C-2041', name: '星海科技', level: '重点', owner: '周航', amount: 128000, stage: '复购洽谈', channel: 'online', channelLabel: '线上' },
  { id: 'C-2042', name: '云岭商贸', level: '跟进', owner: '林岚', amount: 64000, stage: '方案确认', channel: 'store', channelLabel: '门店' },
  { id: 'C-2043', name: '北辰零售', level: '重点', owner: '陈一', amount: 86000, stage: '合同审批', channel: 'online', channelLabel: '线上' },
  { id: 'C-2044', name: '栖木生活馆', level: '跟进', owner: '林岚', amount: 45200, stage: '需求沟通', channel: 'store', channelLabel: '门店' },
  { id: 'C-2045', name: '远山连锁', level: '重点', owner: '周航', amount: 156000, stage: '回款跟进', channel: 'reseller', channelLabel: '分销' },
  { id: 'C-2046', name: '青禾电商', level: '跟进', owner: '陈一', amount: 38800, stage: '方案确认', channel: 'online', channelLabel: '线上' },
  { id: 'C-2047', name: '南屿百货', level: '跟进', owner: '林岚', amount: 52300, stage: '复购洽谈', channel: 'reseller', channelLabel: '分销' },
  { id: 'C-2048', name: '江枫优选', level: '重点', owner: '沈知远', amount: 94000, stage: '合同审批', channel: 'online', channelLabel: '线上' },
  { id: 'C-2049', name: '禾木终端', level: '跟进', owner: '陈一', amount: 41600, stage: '需求确认', channel: 'store', channelLabel: '门店' },
]
const rows = ref(INITIAL_CUSTOMERS.map((row) => ({ ...row })))

const filteredRows = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return rows.value.filter((row) => {
    if (channel.value !== 'all' && row.channel !== channel.value) return false
    if (!kw) return true
    return row.name.toLowerCase().includes(kw) || row.owner.toLowerCase().includes(kw)
  })
})
const hasFilter = computed(() => channel.value !== 'all' || Boolean(keyword.value.trim()))
const columns = [
  { prop: 'name', label: '客户', minWidth: 120 },
  { prop: 'level', label: '等级', width: 88 },
  { prop: 'channelLabel', label: '渠道', width: 88 },
  { prop: 'stage', label: '当前阶段', minWidth: 110 },
  { prop: 'amount', label: '成交金额', align: 'right', minWidth: 120 },
  { prop: 'owner', label: '负责人', width: 96 },
]

const rangeLabel = computed(() => RANGE_LABEL[range.value] || '近 30 天')
const channelLabel = computed(() => CHANNEL_META[channel.value]?.label || '全部渠道')
const channelMeta = computed(() => CHANNEL_META[channel.value] || CHANNEL_META.all)
const channelGrowthText = computed(() => (range.value === 'today' ? '较昨日' : '较上一周期'))
const scaledTrend = computed(() => {
  const preset = TREND_PRESETS[range.value] || TREND_PRESETS['30d']
  return preset.data.map((v) => Math.round(v * channelMeta.value.factor * 10) / 10)
})
const kpiStats = computed(() => {
  const sumWan = scaledTrend.value.reduce((sum, v) => sum + v, 0)
  const meta = channelMeta.value
  const orders = Math.round((sumWan * 10000) / meta.orderDiv)
  return {
    revenue: sumWan.toFixed(1),
    orders,
    avgOrder: meta.orderDiv,
    newMembers: Math.round(orders * 0.177),
    refundRate: meta.refund,
    growth: meta.growth,
  }
})

const trendDescription = computed(() => (
  channel.value === 'all' ? `${rangeLabel.value}全部渠道成交走势 · 单位：万元` : `当前渠道：${channelLabel.value} · 单位：万元`
))
const trendOptions = computed(() => ({
  type: 'line',
  labels: TREND_PRESETS[range.value]?.labels || TREND_PRESETS['30d'].labels,
  series: [{ name: `${rangeLabel.value}成交额（万元）`, data: scaledTrend.value }],
  legend: { show: false },
  tooltip: { show: true, trigger: 'hover' },
  theme: { backgroundColor: 'transparent' },
  ariaLabel: `${rangeLabel.value}${channelLabel.value}成交趋势`,
}))
const channelPieOptions = computed(() => {
  themeTick.value
  const baseByChannel = [
    { label: '线上', ratio: 0.54, token: '--eb-color-primary' },
    { label: '门店', ratio: 0.3, token: '--eb-color-primary-light-5' },
    { label: '分销', ratio: 0.16, token: '--eb-color-primary-light-7' },
  ]
  const preset = TREND_PRESETS[range.value] || TREND_PRESETS['30d']
  const totalWan = preset.data.reduce((sum, v) => sum + v, 0)
  const pieData = baseByChannel.map((item) => {
    const color = cssColor(item.token)
    return {
      label: item.label,
      value: Math.round(totalWan * item.ratio * 10) / 10,
      ...(color ? { color } : {}),
    }
  })
  return {
    type: 'doughnut',
    pieData,
    legend: { show: true, position: 'bottom' },
    tooltip: { show: true, trigger: 'hover' },
    theme: { backgroundColor: 'transparent' },
    ariaLabel: `${rangeLabel.value}各渠道成交额构成`,
  }
})

const stageOptions = [
  { label: '需求沟通', value: '需求沟通' },
  { label: '需求确认', value: '需求确认' },
  { label: '方案确认', value: '方案确认' },
  { label: '复购洽谈', value: '复购洽谈' },
  { label: '合同审批', value: '合同审批' },
  { label: '回款跟进', value: '回款跟进' },
]

let noticeTimer = null
function showNotice(text) {
  notice.value = text
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.value = '' }, 2400)
}

function clearFilter() {
  channel.value = 'all'
  keyword.value = ''
}

function openFollow(row) {
  Object.assign(followForm, { id: row.id, name: row.name, stage: row.stage, note: '' })
  followVisible.value = true
}

function saveFollow() {
  const target = rows.value.find((row) => row.id === followForm.id)
  if (target) target.stage = followForm.stage
  followVisible.value = false
  showNotice(`已更新「${followForm.name}」的跟进阶段为 ${followForm.stage}`)
}

function connectSource() {
  rows.value = INITIAL_CUSTOMERS.map((row) => ({ ...row }))
  clearFilter()
  range.value = '30d'
  state.value = 'default'
}

function exportReport() {
  const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    ['客户名称', '等级', '渠道', '当前阶段', '成交金额', '负责人'].map(escapeCell).join(','),
    ...filteredRows.value.map((row) => [row.name, row.level, row.channelLabel, row.stage, row.amount, row.owner].map(escapeCell).join(',')),
  ]
  if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${rangeLabel.value}经营报表.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }
  showNotice(`已导出 ${filteredRows.value.length} 条重点客户`)
}

/** @fill 换成真实请求；本地立即恢复 default 保证重试断言稳定 */
async function load() {
  await Promise.resolve()
  state.value = 'default'
}
</script>

<style scoped>
.db-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.db-tile__value {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.db-tile__unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-regular);
}
.db-tile__meta {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.db-search {
  width: 220px;
}
.db-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.db-notice {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.db-main {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-6);
}
.db-charts {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--eb-space-4);
}
.db-charts > * {
  min-width: 0;
}
.db-filter-empty {
  padding: var(--eb-space-6);
}
.db-name {
  color: var(--eb-text);
  font-weight: var(--eb-font-weight-medium);
}
.db-num {
  font-variant-numeric: tabular-nums;
}
.db-follow-form {
  display: flex;
  flex-direction: column;
}
</style>
