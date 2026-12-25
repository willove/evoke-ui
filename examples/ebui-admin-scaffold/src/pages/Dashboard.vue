<template>
  <div class="ov-page">
    <!-- recipe: dashboard-overview -->
    <!-- deviation: widget | Precept 可信口径 hero 替代四个等大 KPI 挂件 -->
    <!-- deviation: data-workspace | 脚手架已嵌入 AdminLayout 应用壳，直接组合面板避免重复套壳 -->
    <!-- deviation: section-card | 首屏以自定义口径面板、注意力队列与归因面板组合，细分隔线替代卡片容器 -->
    <!-- deviation: data-table | 注意力队列按 Glide 案例改为带唯一动作的清单行，订单明细在订单页处理 -->
    <!-- deviation: input | 首屏聚焦处理队列与口径构成，不放置搜索过滤框 -->

    <div v-if="viewState === 'loading'" class="ov-state-panel" :aria-busy="true">
      <p role="status" class="ov-state-text">{{ t('dash.loadingText') }}</p>
    </div>

    <div v-else-if="viewState === 'empty'" class="ov-state-panel" data-testid="ov-empty-panel">
      <eb-empty-state
        icon="inbox"
        :title="t('dash.emptyTitle')"
        :description="t('dash.emptyDesc')"
      >
        <template #actions>
          <eb-button type="primary" data-testid="ov-empty-action" @click="router.push('/list/orders')">
            {{ t('dash.openOrdersAll') }}
          </eb-button>
        </template>
      </eb-empty-state>
    </div>

    <div v-else-if="viewState === 'error'" class="ov-state-panel" data-testid="ov-error-panel">
      <eb-empty-state
        icon="warning"
        :title="t('dash.errorTitle')"
        :description="t('dash.errorDesc')"
      >
        <template #actions>
          <eb-button type="primary" data-testid="ov-retry-btn" @click="router.replace({ query: {} })">
            {{ t('dash.retry') }}
          </eb-button>
        </template>
      </eb-empty-state>
    </div>

    <template v-else>
      <!-- 顶部问候行 -->
      <header class="ov-head">
        <div class="ov-head-main">
          <h2 class="ov-title">{{ t('dash.greeting') }}</h2>
          <p class="ov-subtitle">{{ t('dash.subtitle') }}</p>
        </div>
        <div class="ov-head-actions">
          <eb-segmented v-model="range" :options="rangeOptions" size="small" />
          <eb-button class="ov-ledger-btn" @click="router.push('/list/orders')">
            {{ t('dash.ledgerCta') }}
          </eb-button>
        </div>
      </header>

      <!-- Precept 风可信口径面板 -->
      <section class="ov-provenance-panel">
        <div class="ov-prov-top">
          <eb-provenance
            :label="t('dash.provLabel')"
            :value="provValue"
            :denominator="provDenom"
            :delta="t('dash.provDeltaDown')"
            delta-tone="down"
            :as-of="t('dash.provAsOf')"
          />
          <eb-button type="primary" class="ov-prov-cta" @click="router.push('/list/orders')">
            {{ t('dash.ledgerCta') }}
          </eb-button>
        </div>
        <div class="ov-prov-bar">
          <eb-composition-bar :segments="compSegments" height="16px" />
        </div>
        <div class="ov-caveat" role="note">
          <eb-icon name="warning" :size="13" />
          <span>{{ t('dash.caveat') }}</span>
        </div>
      </section>

      <!-- 次要紧凑 KPI 窄条 -->
      <section class="ov-kpi-strip">
        <div v-for="item in kpiItems" :key="item.label" class="ov-kpi-item">
          <div class="ov-kpi-label">{{ item.label }}</div>
          <div class="ov-kpi-value">{{ item.value }}</div>
          <div class="ov-kpi-delta">{{ item.delta }} · {{ t('dash.vsLastWeek') }}</div>
        </div>
      </section>

      <!-- 主体两栏非等宽网格 -->
      <div class="ov-main-grid">
        <section class="ov-attention" data-testid="ov-attention">
          <div class="ov-panel-head">
            <h3 class="ov-panel-title">{{ t('dash.attentionTitle') }}</h3>
            <span class="ov-panel-meta">
              {{ openCount }} {{ t('dash.attentionOpenUnit') }} · {{ t('dash.attentionSort') }}
            </span>
          </div>
          <div
            v-for="(item, idx) in attentionItems"
            :key="item.key"
            class="ov-attention-row"
            :data-testid="'ov-attention-row-' + idx"
          >
            <span class="ov-row-index">{{ idx + 1 }}</span>
            <eb-icon :name="attentionIcon(item)" :size="16" class="ov-row-icon" />
            <div class="ov-attention-body">
              <div class="ov-attention-line">
                <span class="ov-attention-title">{{ item.title }}</span>
                <eb-tag size="small" :type="item.tagType">{{ item.tag }}</eb-tag>
              </div>
              <div class="ov-attention-meta">{{ item.meta }}</div>
            </div>
            <eb-button
              :type="idx === 0 ? 'primary' : 'default'"
              size="small"
              class="ov-attention-action"
              :data-testid="'ov-attention-action-' + idx"
              @click="runAttention(item)"
            >
              {{ item.action }}
            </eb-button>
          </div>
        </section>

        <aside class="ov-pipeline">
          <div class="ov-panel-head">
            <h3 class="ov-panel-title">{{ t('dash.pipelineTitle') }}</h3>
          </div>
          <div v-for="group in pipelineGroups" :key="group.title" class="ov-pipeline-group">
            <div class="ov-pipeline-group-title">{{ group.title }}</div>
            <div
              v-for="item in group.items"
              :key="item.label"
              class="ov-pipeline-row"
              role="button"
              tabindex="0"
              @click="openState(item.state)"
              @keydown.enter="openState(item.state)"
            >
              <span class="ov-pipeline-label">{{ item.label }}</span>
              <span class="ov-pipeline-side">
                <span class="ov-dot" :class="'ov-dot--' + item.dot" />
                <strong class="ov-pipeline-count">{{ item.count }}</strong>
              </span>
            </div>
          </div>
          <div class="ov-pipeline-legend">
            <span class="ov-legend-item">
              <span class="ov-dot ov-dot--danger" />
              {{ t('dash.legendAct') }}
            </span>
            <span class="ov-legend-item">
              <span class="ov-dot ov-dot--watch" />
              {{ t('dash.legendWatch') }}
            </span>
          </div>
        </aside>
      </div>

      <!-- Shortfalls 缺口与归因区 -->
      <section class="ov-shortfalls">
        <h3 class="ov-panel-title ov-shortfalls-title">{{ t('dash.shortfallTitle') }}</h3>
        <div class="ov-shortfall-grid">
          <div v-for="(item, idx) in shortfallItems" :key="item.key" class="ov-shortfall-item">
            <div class="ov-shortfall-top">
              <span class="ov-shortfall-badge" :class="idx === 0 ? 'is-danger' : 'is-warning'">
                {{ item.count }}
              </span>
              <span class="ov-shortfall-item-title">{{ item.title }}</span>
            </div>
            <p class="ov-shortfall-reason">{{ item.reason }}</p>
            <span class="ov-shortfall-due">{{ item.due }}</span>
            <eb-button size="small" class="ov-shortfall-fix" @click="openState(item.state)">
              {{ t('dash.shortfallFix') }}
            </eb-button>
          </div>
        </div>
      </section>

      <!-- 次级趋势图 -->
      <eb-card :title="t('dash.trendTitle')" :hoverable="false" class="ov-trend-card">
        <eb-chart :options="chartOptions" :height="220" />
      </eb-card>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSettings } from '../settings'
import { orders } from '../data/orders'
import { readTokenColor } from '../utils/themeColor'

const route = useRoute()
const router = useRouter()
const { t, isDark, primary } = useSettings()

const viewState = computed(() => String(route.query.state || 'default'))
const range = ref('week')

const rangeOptions = computed(() => [
  { label: t('dash.rangeWeek'), value: 'week' },
  { label: t('dash.rangeMonth'), value: 'month' },
])

const provValue = computed(() => (range.value === 'week' ? '82%' : '84%'))
const provDenom = computed(() => {
  const confirmed = range.value === 'week' ? 41 : 42
  return `${t('dash.provConfirmed')} ${confirmed} / 50 ${t('dash.provOrdersUnit')}`
})

const compSegments = computed(() => {
  const done = range.value === 'week' ? 82 : 84
  const short = range.value === 'week' ? 8 : 6
  return [
    { key: 'done', label: t('dash.compDone'), value: done, tone: 'positive' },
    { key: 'short', label: t('dash.compShort'), value: short, tone: 'warning' },
    { key: 'unknown', label: t('dash.compUnknown'), value: 10, tone: 'unknown' },
  ]
})

const kpiItems = computed(() => {
  const month = range.value === 'month'
  return [
    { label: t('dash.kpiQuote'), value: month ? '2h 54m' : '3h 10m', delta: month ? '-1h 26m' : '-1h 10m' },
    { label: t('dash.kpiActive'), value: month ? 112 : 28, delta: month ? '+18' : '+4' },
    { label: t('dash.kpiStock'), value: month ? '92%' : '94%', delta: month ? '+1%' : '+2%' },
    { label: t('dash.kpiCrew'), value: month ? '89%' : '86%', delta: month ? '+5%' : '+3%' },
  ]
})

const attentionItems = computed(() => t('dash.attentionItems'))
const openCount = computed(() => attentionItems.value.length)
const pipelineGroups = computed(() => t('dash.pipelineGroups'))
const shortfallItems = computed(() => t('dash.shortfallItems'))

const ATTENTION_ICON_MAP = {
  pay: 'warning',
  ship: 'time',
  create: 'file-add',
  expiry: 'check',
}

function attentionIcon(item) {
  return ATTENTION_ICON_MAP[item.key] || 'file-list'
}

function openState(state) {
  router.push({ path: '/list/orders', query: { state } })
}

function runAttention(item) {
  if (item.actionType === 'create') {
    router.push({ path: '/list/orders', query: { create: '1' } })
    return
  }
  const stateMap = {
    'open-pending': 'pending',
    'open-paid': 'paid',
    'open-shipped': 'shipped',
  }
  const state = stateMap[item.actionType] || 'pending'
  const target = orders.find((o) => o.state === state)
  if (target) {
    router.push({ path: '/list/orders', query: { openId: String(target.id) } })
  } else {
    router.push({ path: '/list/orders', query: { state } })
  }
}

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
      name: t('dash.provLabel'),
      data: range.value === 'week' ? [84, 86, 83, 85, 82, 84, 82] : [79, 81, 83, 82, 85, 84, 84],
      color: chartColors.value.primary,
      area: true,
      areaOpacity: 0.12,
      smooth: true,
      lineWidth: 2,
    },
  ],
  legend: { show: false },
  yAxis: { min: 60, max: 100, grid: { style: 'dashed' } },
}))
</script>

<style scoped>
.ov-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
  color: var(--eb-text);
}

.ov-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--eb-space-4);
}
.ov-title {
  margin: 0;
  font-size: var(--eb-font-title);
  font-weight: 600;
  line-height: 1.3;
  color: var(--eb-text);
}
.ov-subtitle {
  margin: var(--eb-space-1) 0 0;
  font-size: var(--eb-font-small);
  line-height: 1.5;
  color: var(--eb-text-secondary);
}
.ov-head-actions {
  display: flex;
  align-items: center;
  gap: var(--eb-space-3);
}

.ov-provenance-panel,
.ov-attention,
.ov-pipeline,
.ov-shortfalls,
.ov-state-panel {
  background-color: var(--eb-surface);
  border: 1px solid var(--eb-border-container);
  border-radius: var(--eb-radius-panel);
  padding: var(--eb-space-5);
}
.ov-prov-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--eb-space-4);
}
.ov-prov-bar {
  margin-top: var(--eb-space-4);
}
.ov-caveat {
  margin-top: var(--eb-space-3);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--eb-space-1);
  font-size: var(--eb-font-small);
  line-height: 1.5;
  color: var(--eb-text-secondary);
}

.ov-kpi-strip {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr 1fr;
  background-color: var(--eb-surface);
  border: 1px solid var(--eb-border-container);
  border-radius: var(--eb-radius-panel);
  padding: var(--eb-space-4) var(--eb-space-5);
}
.ov-kpi-item {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
  padding-right: var(--eb-space-4);
}
.ov-kpi-item + .ov-kpi-item {
  border-left: 1px solid var(--eb-border);
  padding-left: var(--eb-space-4);
}
.ov-kpi-label {
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
  line-height: 1.4;
}
.ov-kpi-value {
  font-size: var(--eb-font-number);
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--eb-text);
}
.ov-kpi-delta {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
  line-height: 1.4;
}

.ov-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr);
  gap: var(--eb-space-4);
}
.ov-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--eb-space-2);
  margin-bottom: var(--eb-space-3);
}
.ov-panel-title {
  margin: 0;
  font-size: var(--eb-font-body);
  font-weight: 600;
  line-height: 1.4;
  color: var(--eb-text);
}
.ov-panel-meta {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}

.ov-attention-row {
  display: flex;
  align-items: center;
  gap: var(--eb-space-3);
  padding: var(--eb-space-4) 0;
  border-bottom: 1px solid var(--eb-border);
}
.ov-attention-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.ov-row-index {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
  font-variant-numeric: tabular-nums;
  width: var(--eb-space-4);
  flex-shrink: 0;
}
.ov-row-icon {
  color: var(--eb-text-secondary);
  flex-shrink: 0;
}
.ov-attention-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}
.ov-attention-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--eb-space-2);
}
.ov-attention-title {
  font-size: var(--eb-font-body);
  font-weight: 500;
  line-height: 1.4;
  color: var(--eb-text);
}
.ov-attention-meta {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
  line-height: 1.4;
}
.ov-attention-action {
  flex-shrink: 0;
}

.ov-pipeline-group + .ov-pipeline-group {
  margin-top: var(--eb-space-3);
}
.ov-pipeline-group-title {
  font-size: var(--eb-font-micro);
  font-weight: 500;
  color: var(--eb-text-muted);
  line-height: 1.4;
  margin-bottom: var(--eb-space-1);
}
.ov-pipeline-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--eb-space-2) 0;
  border-bottom: 1px solid var(--eb-border);
  cursor: pointer;
}
.ov-pipeline-row:last-child {
  border-bottom: none;
}
.ov-pipeline-label {
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
  line-height: 1.4;
}
.ov-pipeline-side {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
}
.ov-pipeline-count {
  font-size: var(--eb-font-body);
  font-weight: 600;
  color: var(--eb-text);
  font-variant-numeric: tabular-nums;
}
.ov-dot {
  display: inline-block;
  width: var(--eb-space-2);
  height: var(--eb-space-2);
  border-radius: 50%;
  flex-shrink: 0;
}
.ov-dot--danger {
  background-color: var(--eb-danger);
}
.ov-dot--watch {
  background-color: var(--eb-warning);
}
.ov-dot--ok {
  background-color: var(--eb-success);
}
.ov-pipeline-legend {
  margin-top: var(--eb-space-4);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--eb-space-4);
  font-size: var(--eb-font-micro);
  color: var(--eb-text-muted);
}
.ov-legend-item {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
}

.ov-shortfalls-title {
  margin-bottom: var(--eb-space-4);
}
.ov-shortfall-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr;
  gap: var(--eb-space-4);
}
.ov-shortfall-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--eb-space-2);
}
.ov-shortfall-item + .ov-shortfall-item {
  border-left: 1px solid var(--eb-border);
  padding-left: var(--eb-space-4);
}
.ov-shortfall-top {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
}
.ov-shortfall-badge {
  display: inline-block;
  padding: var(--eb-space-1) var(--eb-space-2);
  border-radius: var(--eb-radius-small);
  font-size: var(--eb-font-small);
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.ov-shortfall-badge.is-danger {
  background-color: var(--eb-danger-soft);
  color: var(--eb-danger);
}
.ov-shortfall-badge.is-warning {
  background-color: var(--eb-warning-soft);
  color: var(--eb-warning);
}
.ov-shortfall-item-title {
  font-size: var(--eb-font-body);
  font-weight: 600;
  line-height: 1.4;
  color: var(--eb-text);
}
.ov-shortfall-reason {
  margin: 0;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
  line-height: 1.5;
}
.ov-shortfall-due {
  font-size: var(--eb-font-micro);
  color: var(--eb-text-muted);
  line-height: 1.4;
}

.ov-trend-card {
  width: 100%;
}
.ov-state-panel {
  min-height: var(--eb-space-8);
}
.ov-state-text {
  margin: 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
  text-align: center;
  line-height: 1.5;
}
</style>
