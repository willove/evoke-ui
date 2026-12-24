<template>
  <div class="page dash">
    <div class="page-head">
      <div class="page-head__main">
        <h2 class="page-head__title">{{ t('pages.dashboard') }}</h2>
        <p class="page-head__desc">{{ t('dash.subtitle') }}</p>
      </div>
    </div>

    <!-- 第一行：统一形态 KPI（同一主色图标块 + 数值 + 趋势小标签） -->
    <div class="stat-grid">
      <eb-stat-card
        v-for="item in kpis"
        :key="item.label"
        type="primary"
        :label="item.label"
        :value="item.value"
        :icon="item.icon"
        :trend="item.trend"
      >
        <template #trend="{ trend }">
          <span class="kpi-trend" :class="trend >= 0 ? 'is-up' : 'is-down'">
            {{ trend >= 0 ? '+' : '' }}{{ trend }}%
          </span>
          <span class="kpi-compare">{{ t('dash.vsLastWeek') }}</span>
        </template>
      </eb-stat-card>
    </div>

    <!-- 第二行：主趋势图（约 2/3）+ 渠道占比排行（约 1/3） -->
    <div class="dash-mid">
      <eb-card
        :title="t('dash.trendTitle')"
        :description="t('dash.trendDesc')"
        :hoverable="false"
        class="dash-trend-card"
      >
        <eb-chart :options="chartOptions" :height="272" />
      </eb-card>

      <eb-card
        :title="t('dash.channelTitle')"
        :description="t('dash.channelDesc')"
        :hoverable="false"
        class="dash-channel-card"
      >
        <div class="channel-list">
          <div v-for="(item, idx) in channels" :key="item.name" class="channel-item">
            <div class="channel-item__top">
              <span class="channel-item__name">
                <span class="channel-item__rank">{{ idx + 1 }}</span>
                {{ item.name }}
              </span>
              <span class="channel-item__value">{{ item.percent }}%</span>
            </div>
            <div class="channel-item__track">
              <div
                class="channel-item__bar"
                :style="{ width: `${item.percent}%`, opacity: 1 - idx * 0.15 }"
              />
            </div>
          </div>
        </div>
      </eb-card>
    </div>

    <!-- 第三行：近期订单（真实数据 + 状态标签 + CSV 导出 + 详情弹窗） -->
    <eb-card :hoverable="false" class="dash-recent-card">
      <template #header>
        <div class="card-head-row">
          <div class="card-head-row__main">
            <div class="card-head-row__title">{{ t('dash.recentTitle') }}</div>
            <div class="card-head-row__desc">{{ t('dash.recentDesc') }}</div>
          </div>
          <div class="card-head-row__actions">
            <eb-button size="small" class="dash-export-btn" @click="exportRecent">
              <eb-icon name="download" :size="14" />
              <span>{{ t('list.export') }}</span>
            </eb-button>
            <eb-button size="small" type="primary" text @click="router.push('/list/orders')">
              {{ t('dash.viewAll') }}
            </eb-button>
          </div>
        </div>
      </template>

      <eb-data-table
        :key="`recent-table-${locale}`"
        :data="recentOrders"
        :columns="orderColumns"
        :show-pagination="false"
        :show-total="false"
        :operations-label="t('list.operations')"
        :operations-width="90"
        :operations-fixed="false"
      >
        <template #amount="{ row }">
          <span class="num-cell">¥{{ formatMoney(row.amount) }}</span>
        </template>
        <template #state="{ row }">
          <eb-status-tag :value="row.state" :statuses="orderStatuses" />
        </template>
        <template #operations="{ row }">
          <eb-button text type="primary" size="small" @click="openDetail(row)">
            {{ t('list.detail') }}
          </eb-button>
        </template>
      </eb-data-table>
    </eb-card>

    <!-- 订单详情弹窗 -->
    <eb-dialog v-model="detailOpen" :title="t('dash.detailTitle')" width="480px">
      <div v-if="activeOrder" class="order-detail">
        <div class="order-detail__row">
          <span class="order-detail__label">{{ t('orders.colNo') }}</span>
          <span class="order-detail__value">{{ activeOrder.no }}</span>
        </div>
        <div class="order-detail__row">
          <span class="order-detail__label">{{ t('orders.colBuyer') }}</span>
          <span class="order-detail__value">{{ activeOrder.buyer }}</span>
        </div>
        <div class="order-detail__row">
          <span class="order-detail__label">{{ t('dash.colProduct') }}</span>
          <span class="order-detail__value">{{ activeOrder.plan }}</span>
        </div>
        <div class="order-detail__row">
          <span class="order-detail__label">{{ t('orders.colAmount') }}</span>
          <span class="order-detail__value num-cell">¥{{ formatMoney(activeOrder.amount) }}</span>
        </div>
        <div class="order-detail__row">
          <span class="order-detail__label">{{ t('dash.channelLabel') }}</span>
          <span class="order-detail__value">{{ t('dash.channels')[activeOrder.channelIdx] || '-' }}</span>
        </div>
        <div class="order-detail__row">
          <span class="order-detail__label">{{ t('orders.colTime') }}</span>
          <span class="order-detail__value num-cell">{{ activeOrder.time }}</span>
        </div>
        <div class="order-detail__row">
          <span class="order-detail__label">{{ t('orders.colState') }}</span>
          <eb-status-tag :value="activeOrder.state" :statuses="orderStatuses" />
        </div>
      </div>
      <template #footer>
        <eb-button @click="detailOpen = false">{{ t('list.close') }}</eb-button>
        <eb-button
          v-if="activeOrder && activeOrder.state === 'pending'"
          type="primary"
          @click="markOrderPaid"
        >
          {{ t('dash.markPaid') }}
        </eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSettings } from '../settings'
import { orders, updateOrder } from '../data/orders'
import { downloadCsv } from '../utils/csv'
import { readTokenColor } from '../utils/themeColor'

const router = useRouter()
const { t, locale, isDark, primary, notify } = useSettings()

const kpis = computed(() => [
  { label: t('dash.kpiGmv'), value: '¥1,284,650', icon: 'money-cny', trend: 16.8 },
  { label: t('dash.kpiOrders'), value: 8617, icon: 'file-list', trend: 8.1 },
  { label: t('dash.kpiVisitors'), value: 48920, icon: 'team', trend: 12.4 },
  { label: t('dash.kpiSla'), value: '99.97%', icon: 'line-chart', trend: 0.4 },
])

// 图表颜色读取真实计算后的主色令牌，换主色 / 明暗切换后在 nextTick 重新取色
const chartColors = ref({
  primary: readTokenColor('--eb-color-primary'),
  secondary: readTokenColor('--eb-color-primary-light-5'),
})

function syncChartColors() {
  chartColors.value = {
    primary: readTokenColor('--eb-color-primary'),
    secondary: readTokenColor('--eb-color-primary-light-5'),
  }
}

watch([primary, isDark], () => {
  nextTick(syncChartColors)
})

const chartOptions = computed(() => ({
  type: 'line',
  theme: { backgroundColor: 'transparent' },
  labels: [...t('dash.weekdays')],
  series: [
    {
      name: t('dash.seriesPv'),
      data: [420, 568, 512, 690, 648, 785, 836],
      color: chartColors.value.primary,
      area: true,
      areaOpacity: 0.14,
      smooth: true,
      lineWidth: 2.5,
    },
    {
      name: t('dash.seriesUv'),
      data: [286, 392, 355, 470, 438, 526, 580],
      color: chartColors.value.secondary,
      area: false,
      smooth: true,
      lineWidth: 2,
    },
  ],
  legend: { show: true, position: 'top' },
  yAxis: { min: 0, grid: { style: 'dashed' } },
}))

const channels = computed(() => {
  const percents = [38.4, 26.2, 18.6, 10.4, 6.4]
  return t('dash.channels').map((name, idx) => ({ name, percent: percents[idx] }))
})

const orderStatuses = computed(() => [
  { value: 'paid', label: t('orders.statePaid'), type: 'success' },
  { value: 'pending', label: t('orders.statePending'), type: 'warning' },
  { value: 'shipped', label: t('orders.stateShipped'), type: 'primary' },
])

const orderColumns = computed(() => [
  { prop: 'no', label: t('orders.colNo'), width: 140 },
  { prop: 'buyer', label: t('orders.colBuyer'), minWidth: 140 },
  { prop: 'amount', label: t('orders.colAmount'), align: 'right', slot: 'amount', width: 120 },
  { prop: 'state', label: t('orders.colState'), slot: 'state', width: 110 },
  { prop: 'time', label: t('orders.colTime'), width: 140 },
])

const recentOrders = computed(() => orders.slice(0, 7))

function formatMoney(value) {
  return Number(value).toLocaleString('en-US')
}

const detailOpen = ref(false)
const activeOrder = ref(null)

function openDetail(row) {
  activeOrder.value = row
  detailOpen.value = true
}

function markOrderPaid() {
  if (!activeOrder.value) return
  updateOrder(activeOrder.value.id, { state: 'paid' })
  notify({ type: 'success', title: t('dash.paidDone') })
}

function exportRecent() {
  downloadCsv(
    'recent-orders.csv',
    [
      t('orders.colNo'),
      t('orders.colBuyer'),
      t('dash.colProduct'),
      t('orders.colAmount'),
      t('orders.colState'),
      t('dash.channelLabel'),
      t('orders.colTime'),
    ],
    orders.slice(0, 7).map((row) => [
      row.no,
      row.buyer,
      row.plan,
      row.amount,
      orderStatuses.value.find((s) => s.value === row.state)?.label || row.state,
      t('dash.channels')[row.channelIdx] || '',
      row.time,
    ]),
  )
  notify({ type: 'success', title: t('list.exported') })
}
</script>

<style scoped>
.page-head {
  margin-bottom: var(--eb-space-4);
}
.page-head__title {
  margin: 0;
  font-size: var(--eb-font-size-lg);
  font-weight: var(--eb-font-weight-semibold);
  color: var(--eb-text-color-primary);
}
.page-head__desc {
  margin: var(--eb-space-1) 0 0;
  font-size: var(--eb-font-size-sm);
  color: var(--eb-text-color-secondary);
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--eb-column-gap);
  margin-bottom: var(--eb-space-4);
}
.kpi-trend {
  font-weight: var(--eb-font-weight-medium);
  font-variant-numeric: tabular-nums;
}
.kpi-trend.is-up {
  color: var(--eb-color-success);
}
.kpi-trend.is-down {
  color: var(--eb-color-danger);
}
.kpi-compare {
  margin-left: var(--eb-space-2);
  color: var(--eb-text-color-secondary);
  font-weight: normal;
}

.dash-mid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--eb-column-gap);
  margin-bottom: var(--eb-space-4);
}
.channel-list {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
  padding-top: var(--eb-space-1);
}
.channel-item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--eb-space-2);
  font-size: var(--eb-font-size-sm);
}
.channel-item__name {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  color: var(--eb-text-color-primary);
}
.channel-item__rank {
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--eb-radius-control);
  background-color: var(--eb-surface-subtle);
  color: var(--eb-text-color-secondary);
  font-size: var(--eb-font-size-xs);
  font-variant-numeric: tabular-nums;
}
.channel-item__value {
  color: var(--eb-text-color-primary);
  font-weight: var(--eb-font-weight-medium);
  font-variant-numeric: tabular-nums;
}
.channel-item__track {
  height: 6px;
  border-radius: var(--eb-radius-control);
  background-color: var(--eb-surface-subtle);
  overflow: hidden;
}
.channel-item__bar {
  height: 100%;
  border-radius: var(--eb-radius-control);
  background-color: var(--eb-color-primary);
  transition: width 0.3s ease;
}

.card-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  flex-wrap: wrap;
}
.card-head-row__title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--eb-text-color-primary);
}
.card-head-row__desc {
  margin-top: var(--eb-space-1);
  font-size: var(--eb-font-size-xs);
  font-weight: normal;
  color: var(--eb-text-color-secondary);
}
.card-head-row__actions {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
}

.num-cell {
  font-variant-numeric: tabular-nums;
}
.order-detail {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
}
.order-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-4);
  font-size: var(--eb-font-size-sm);
}
.order-detail__label {
  color: var(--eb-text-color-secondary);
}
.order-detail__value {
  color: var(--eb-text-color-primary);
}

@media (max-width: 1180px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dash-mid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 520px) {
  .stat-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
