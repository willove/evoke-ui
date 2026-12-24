<template>
  <!-- recipe: order-approval -->
  <!-- primary-audit: 顶栏新建订单、勾选后批量通过、Inspector 审批通过与整体空态新建分属不同上下文，同屏最多 1–2 个 -->
  <eb-app-shell
    title="云眠数科"
    subtitle="履约审批中心"
    logo-text="云"
    :active-menu="activeMenuIndex"
    active-title="订单审批"
    :breadcrumb-items="[{ label: '履约中心' }, { label: '审批流' }]"
    :collapsed="collapsed"
    :is-dark="isDark"
    :default-openeds="['/orders']"
    search-placeholder="搜索订单号、客户或项目"
    @update:collapsed="collapsed = $event"
    @search="commandVisible = true"
  >
    <template #menu>
      <eb-sub-menu index="/orders">
        <template #title><eb-icon name="inbox" :size="16" /><span>订单审批</span></template>
        <eb-menu-item
          v-for="item in navItems"
          :key="item.key"
          :index="`/orders/${item.key}`"
          @click="selectStage(item.key)"
        >
          <eb-icon :name="item.icon" :size="16" /><span>{{ item.label }}</span>
          <span class="nav-count">{{ navCount(item.key) }}</span>
        </eb-menu-item>
      </eb-sub-menu>
    </template>

    <template #sidebar-utility>
      <eb-button text class="side-action" @click="inviteVisible = true">
        <eb-icon name="user-add" :size="16" /><span>邀请成员</span>
      </eb-button>
      <eb-button text class="side-action" @click="openRules">
        <eb-icon name="setting" :size="16" /><span>审批规则</span>
      </eb-button>
      <eb-button text class="side-action" @click="refresh">
        <eb-icon name="refresh-right" :size="16" /><span>刷新数据</span>
      </eb-button>
    </template>

    <template #sidebar-footer>
      <eb-avatar class="account-avatar" :size="32">蒋</eb-avatar>
      <span class="account-copy">
        <strong class="account-name">蒋宁</strong>
        <small class="account-desc">jiangning@yunmian.cn</small>
      </span>
      <eb-button
        variant="ghost"
        circle
        :aria-label="isDark ? '切换浅色主题' : '切换暗色主题'"
        :title="isDark ? '切换浅色主题' : '切换暗色主题'"
        @click="toggleDark"
      >
        <eb-icon :name="isDark ? 'sunny' : 'moon'" :size="16" />
      </eb-button>
    </template>

    <template #topbar-actions>
      <eb-button text @click="exportView">
        <eb-icon name="download" :size="14" /><span>导出 CSV</span>
      </eb-button>
    </template>

    <template #topbar-primary>
      <eb-button type="primary" @click="openCreateDialog">
        <eb-icon name="plus" :size="14" />新建订单
      </eb-button>
    </template>

    <eb-data-workspace
      ref="workspaceRef"
      v-model:inspector-open="inspectorOpen"
      title="订单审批"
      :description="summary"
      :state="workspaceState"
      :framed="false"
      :selection-count="selection.length"
      :inspector-title="selected?.customer || ''"
      :inspector-subtitle="selected?.id || ''"
      @retry="refresh"
      @clear-selection="clearSelection"
      @inspector-close="onInspectorClose"
    >
      <template #aside>
        <span class="member-avatars" aria-label="协作成员">
          <eb-avatar :size="28">蒋</eb-avatar>
          <eb-avatar :size="28">周</eb-avatar>
          <eb-avatar :size="28">陈</eb-avatar>
        </span>
      </template>

      <!-- 4 个普通等高 KPI：全部由真实筛选后订单计算 -->
      <template v-if="workspaceState === 'default'" #widgets>
        <eb-widget title="待审批" icon="clock" class="kpi-card">
          <div class="kpi-value">{{ pendingCount }}<span class="kpi-unit">笔</span></div>
          <p class="kpi-trend">待审金额 ¥{{ pendingAmountWan }} 万</p>
        </eb-widget>
        <eb-widget title="风险核对" icon="alert" class="kpi-card">
          <div class="kpi-value">{{ riskCount }}<span class="kpi-unit">笔</span></div>
          <p class="kpi-trend">其中紧急订单 {{ riskUrgentCount }} 笔</p>
        </eb-widget>
        <eb-widget title="已通过" icon="check-circle" class="kpi-card">
          <div class="kpi-value">{{ approvedCount }}<span class="kpi-unit">笔</span></div>
          <p class="kpi-trend">已通过金额 ¥{{ approvedAmountWan }} 万</p>
        </eb-widget>
        <eb-widget title="平均处理时长" icon="history" class="kpi-card">
          <div class="kpi-value">{{ avgHours }}<span class="kpi-unit">小时</span></div>
          <p class="kpi-trend">统计 {{ timedCount }} 笔已提交订单</p>
        </eb-widget>
      </template>

      <template v-if="workspaceState === 'default'" #views>
        <eb-segmented v-model="view" :options="viewOptions" aria-label="切换表格与看板视图" />
      </template>

      <template v-if="workspaceState === 'default'" #views-actions>
        <span class="result-count">当前显示 {{ filteredOrders.length }} / {{ orders.length }} 笔</span>
      </template>

      <!-- 统一阶段筛选：与侧栏 activeFilter 同一状态，纳入 hasFilter 与 clearFilter -->
      <template v-if="workspaceState === 'default'" #filters>
        <eb-segmented v-model="activeFilter" :options="statusOptions" size="small" aria-label="按审批阶段筛选" />
        <eb-input
          v-model="keyword"
          size="small"
          class="filter-keyword"
          placeholder="订单号、客户或项目"
          prefix-icon="search"
          aria-label="关键词搜索"
        />
        <eb-select
          v-model="priorityFilter"
          :options="priorityFilterOptions"
          size="small"
          class="filter-priority"
          aria-label="按优先级筛选"
        />
        <span v-if="hasFilter" class="filter-active">
          <i class="filter-dot" aria-hidden="true" />筛选已生效
        </span>
        <eb-button v-if="hasFilter" text size="small" @click="clearFilter">清空筛选</eb-button>
      </template>

      <template #selection-actions>
        <eb-button size="small" type="primary" @click="approveBatch">批量通过</eb-button>
        <eb-button size="small" @click="clearSelection">取消选择</eb-button>
      </template>

      <!-- 主区顶部独立趋势图卡：主色突出「提交」，中性色表现「通过」 -->
      <eb-card
        v-if="view === 'board'"
        title="近两周提交与通过趋势"
        :hoverable="false"
        class="trend-card"
        :body-style="{ padding: 'var(--eb-space-2) var(--eb-space-4)' }"
      >
        <eb-chart :options="trendOptions" height="168px" />
      </eb-card>

      <!-- 表格与看板双分支；筛选为空时两视图进入统一空态 -->
      <eb-data-table
        v-if="view === 'table' && tableRows.length"
        ref="tableRef"
        :data="tableRows"
        :columns="columns"
        :total="0"
        :show-total="false"
        :selectable="true"
        :show-pagination="false"
        :operations-width="64"
        :operations-fixed="false"
        :table-attrs="{ highlightCurrentRow: true, stripe: false }"
        @row-click="openOrder"
        @selection-change="selection = $event"
      >
        <template #customer="{ row }">
          <span class="customer-cell"><span class="customer-mark">{{ row.customer.slice(0, 1) }}</span>{{ row.customer }}</span>
        </template>
        <template #amount="{ row }">
          <span class="money">{{ formatMoney(row.amount) }}</span>
        </template>
        <template #priority="{ row }">
          <eb-tag v-if="row.priority === 'urgent'" type="danger" effect="light">紧急</eb-tag>
          <span v-else class="priority-text">{{ PRIORITIES[row.priority]?.label || row.priority }}</span>
        </template>
        <template #status="{ row }">
          <eb-tag :type="STAGE_MAP[row.status]?.tag || 'info'" effect="light">{{ STAGE_MAP[row.status]?.label }}</eb-tag>
        </template>
        <template #operations="{ row }">
          <eb-button link size="small" @click.stop="openOrder(row)">查看</eb-button>
        </template>
      </eb-data-table>

      <eb-board v-else-if="view === 'board' && filteredOrders.length" ref="boardRef" :columns="boardColumns" :column-action="false">
        <template #default="{ column }">
          <eb-board-card
            v-for="order in ordersOf(column.key)"
            :key="order.id"
            :id="order.id"
            :title="order.customer"
            :aside="cardAmount(order.amount)"
            :priority="order.priority === 'urgent' ? 'urgent' : ''"
            :parent="order.project"
            due-label="截止"
            :due="order.due"
            :assignees="order.assignees"
            :date="order.updated"
            :selected="order.id === selectedId"
            @click="openOrder(order)"
          />
          <div v-if="!ordersOf(column.key).length" class="board-empty">暂无{{ column.label }}订单</div>
        </template>
      </eb-board>

      <eb-empty-state
        v-else
        class="filter-empty"
        icon="search"
        title="没有符合条件的订单"
        description="调整审批阶段、优先级或关键词后再试。"
      >
        <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
      </eb-empty-state>

      <template #empty>
        <eb-empty-state icon="inbox" title="还没有订单" description="创建订单并提交后进入审批流程。">
          <template #actions><eb-button type="primary" @click="openCreateDialog">新建订单</eb-button></template>
        </eb-empty-state>
      </template>

      <template #inspector>
        <template v-if="selected">
          <eb-inspector-section>
            <div class="detail-lead">
              <eb-tag :type="STAGE_MAP[selected.status]?.tag || 'info'" effect="light">{{ STAGE_MAP[selected.status]?.label }}</eb-tag>
              <span class="detail-amount">{{ formatMoney(selected.amount) }}</span>
            </div>
            <dl class="detail-meta">
              <dt>联系人</dt><dd>{{ selected.contact }}</dd>
              <dt>优先级</dt><dd>{{ PRIORITIES[selected.priority]?.label }}</dd>
              <dt>来源渠道</dt><dd>{{ selected.channel }}</dd>
              <dt>负责人</dt><dd>{{ selected.owner }}</dd>
              <dt>所属项目</dt><dd>{{ selected.project }}</dd>
              <dt>提交时间</dt><dd>{{ selected.submittedAt }}</dd>
            </dl>
          </eb-inspector-section>

          <div v-if="selected.risk" class="risk-note" role="status">
            <eb-icon name="alert" :size="15" /><span>{{ selected.risk }}</span>
          </div>

          <eb-inspector-section title="审批进度">
            <template #meta>{{ progressOf(selected) }} / 3</template>
            <ol class="timeline">
              <li v-for="step in timelineOf(selected)" :key="step.title" :class="`is-${step.state}`">
                <strong>{{ step.title }}</strong>
                <small>{{ step.note }}</small>
              </li>
            </ol>
          </eb-inspector-section>
        </template>
      </template>

      <template #inspector-footer>
        <span v-if="actHint" class="detail-foot-note">{{ actHint }}</span>
        <template v-else-if="selected">
          <eb-button @click="rejectVisible = true">退回</eb-button>
          <eb-popconfirm
            :title="`确认通过 ${selected.id}？通过后通知财务归档。`"
            confirm-button-text="通过"
            cancel-button-text="再想想"
            @confirm="approveSelected"
          >
            <eb-button type="primary">{{ selected.status === 'risk' ? '核对并通过' : '通过审批' }}</eb-button>
          </eb-popconfirm>
        </template>
      </template>
    </eb-data-workspace>

    <!-- 新建订单 -->
    <eb-dialog v-model="createVisible" title="新建订单" width="480px">
      <form id="approval-create-form" class="form" @submit.prevent="submitCreate">
        <div class="field">
          <label for="approval-customer">客户名称</label>
          <eb-input id="approval-customer" v-model="createForm.customer" required placeholder="输入客户公司名称" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="approval-amount">订单金额（元）</label>
            <eb-input id="approval-amount" v-model="createForm.amount" type="number" min="1" required placeholder="0" />
          </div>
          <div class="field">
            <label for="approval-priority">优先级</label>
            <eb-select id="approval-priority" v-model="createForm.priority" :options="priorityOptions" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="approval-channel">来源渠道</label>
            <eb-select id="approval-channel" v-model="createForm.channel" :options="channelOptions" />
          </div>
          <div class="field">
            <label for="approval-owner">负责人</label>
            <eb-select id="approval-owner" v-model="createForm.owner" :options="ownerOptions" />
          </div>
        </div>
      </form>
      <template #footer>
        <eb-button @click="createVisible = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="approval-create-form">提交订单</eb-button>
      </template>
    </eb-dialog>

    <!-- 退回订单 -->
    <eb-dialog v-model="rejectVisible" title="退回订单" width="440px">
      <div class="field">
        <label for="approval-reject-reason">退回原因</label>
        <eb-textarea
          id="approval-reject-reason"
          v-model="rejectReason"
          :rows="3"
          maxlength="100"
          show-word-limit
          placeholder="填写需要补充或修正的内容"
        />
      </div>
      <template #footer>
        <eb-button @click="rejectVisible = false">取消</eb-button>
        <eb-button type="danger" :disabled="!rejectReason.trim()" @click="submitReject">确认退回</eb-button>
      </template>
    </eb-dialog>

    <!-- 邀请成员（全页唯一邀请入口） -->
    <eb-dialog v-model="inviteVisible" title="邀请成员" width="420px">
      <form id="approval-invite-form" class="field" @submit.prevent="submitInvite">
        <label for="approval-invite-email">工作邮箱</label>
        <eb-input id="approval-invite-email" v-model="inviteEmail" type="email" required placeholder="name@yunmian.cn" />
      </form>
      <template #footer>
        <eb-button @click="inviteVisible = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="approval-invite-form">发送邀请</eb-button>
      </template>
    </eb-dialog>

    <!-- 审批规则设置 -->
    <eb-dialog v-model="rulesVisible" title="审批规则设置" width="440px">
      <div class="form">
        <div class="field">
          <label for="approval-remind-hours">超时提醒阈值</label>
          <eb-select id="approval-remind-hours" v-model="rulesForm.remindHours" :options="remindHourOptions" />
        </div>
        <div class="field">
          <label for="approval-default-view">默认审批视图</label>
          <eb-select id="approval-default-view" v-model="rulesForm.defaultView" :options="viewOptions" />
        </div>
        <div class="switch-row">
          <label for="approval-risk-notify">风险核对优先提醒</label>
          <eb-switch id="approval-risk-notify" v-model="rulesForm.riskNotify" />
        </div>
      </div>
      <template #footer>
        <eb-button @click="rulesVisible = false">取消</eb-button>
        <eb-button type="primary" @click="saveRules">保存规则</eb-button>
      </template>
    </eb-dialog>

    <eb-command-palette v-model="commandVisible" :commands="commands" placeholder="搜索订单号、客户或执行操作…" />
  </eb-app-shell>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { EbMessage, closeAllPoppers, useDarkMode } from '@wil-works/evoke-business-ui'
import { widgetOptions } from '@wil-works/evoke-charts'
import { CHANNELS, OWNERS, createOrder, orders, PRIORITIES, STAGES, STAGE_MAP } from './orders.js'

const { isDark, toggleDark } = useDarkMode()
const collapsed = ref(false)
const view = ref('board')
const activeFilter = ref('all')
const priorityFilter = ref('all')
const keyword = ref('')
const selection = ref([])
const selectedId = ref(null)
const inspectorOpen = ref(false)
const workspaceRef = ref(null)
const tableRef = ref(null)
const boardRef = ref(null)
const createVisible = ref(false)
const rejectVisible = ref(false)
const rejectReason = ref('')
const inviteVisible = ref(false)
const inviteEmail = ref('')
const rulesVisible = ref(false)
const commandVisible = ref(false)
const loading = ref(false)
const loadError = ref(false)
const themeTick = ref(0)
const forcedState = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('state') : null
let refreshTimer = null

const rules = reactive({ remindHours: '24', defaultView: 'board', riskNotify: true })
const rulesForm = reactive({ ...rules })

watch(view, () => {
  closeAllPoppers()
  clearSelection()
})

watch([activeFilter, priorityFilter, keyword], () => {
  clearSelection()
})

const viewOptions = [
  { label: '表格', value: 'table' },
  { label: '看板', value: 'board' },
]
const statusOptions = [
  { label: '全部', value: 'all' },
  ...STAGES.map((stage) => ({ label: stage.label, value: stage.key })),
]
const priorityFilterOptions = [
  { label: '全部优先级', value: 'all' },
  ...Object.entries(PRIORITIES).map(([value, meta]) => ({ label: meta.label, value })),
]
const channelOptions = CHANNELS.map((channel) => ({ label: channel, value: channel }))
const ownerOptions = OWNERS.map((owner) => ({ label: owner, value: owner }))
const priorityOptions = Object.entries(PRIORITIES).map(([value, meta]) => ({ label: meta.label, value }))
const remindHourOptions = [
  { label: '12 小时', value: '12' },
  { label: '24 小时', value: '24' },
  { label: '36 小时', value: '36' },
  { label: '48 小时', value: '48' },
]
const columns = [
  { prop: 'id', label: '订单编号', minWidth: 124 },
  { prop: 'customer', label: '客户', minWidth: 136, slot: 'customer' },
  { prop: 'amount', label: '金额', width: 116, slot: 'amount', align: 'right' },
  { prop: 'priority', label: '优先级', width: 80, slot: 'priority' },
  { prop: 'status', label: '状态', width: 96, slot: 'status' },
  { prop: 'submittedAt', label: '提交时间', width: 108 },
]

const createForm = reactive({ customer: '', amount: '', priority: 'normal', channel: CHANNELS[0], owner: OWNERS[0] })

/* ── 单一数据源与派生筛选 ── */
const navItems = [{ key: 'all', label: '全部订单', icon: 'inbox' }, ...STAGES]
const activeMenuIndex = computed(() => `/orders/${activeFilter.value}`)

const globalCountOf = (key) => orders.filter((order) => order.status === key).length
const navCount = (key) => (key === 'all' ? orders.length : globalCountOf(key))

const filteredOrders = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return orders.filter((order) => {
    if (forcedState === 'empty') return false
    const byStage = activeFilter.value === 'all' || order.status === activeFilter.value
    const byPriority = priorityFilter.value === 'all' || order.priority === priorityFilter.value
    const byKeyword = !query || `${order.id} ${order.customer} ${order.contact} ${order.project}`.toLowerCase().includes(query)
    return byStage && byPriority && byKeyword
  })
})

const tableRows = computed(() => filteredOrders.value)
const countFiltered = (key) => filteredOrders.value.filter((order) => order.status === key).length
const ordersOf = (key) => filteredOrders.value.filter((order) => order.status === key)

const boardColumns = computed(() =>
  STAGES.map((stage) => ({
    key: stage.key,
    label: stage.label,
    icon: stage.icon,
    tone: 'neutral',
    count: countFiltered(stage.key),
  })),
)

const hasFilter = computed(() =>
  activeFilter.value !== 'all' ||
  priorityFilter.value !== 'all' ||
  keyword.value.trim() !== '',
)

/* KPI 全部由 filteredOrders 真实计算 */
const pendingCount = computed(() => countFiltered('pending'))
const riskCount = computed(() => countFiltered('risk'))
const approvedCount = computed(() => countFiltered('approved'))
const riskUrgentCount = computed(() => ordersOf('risk').filter((order) => order.priority === 'urgent').length)
const sumAmountOf = (status) => ordersOf(status).reduce((sum, order) => sum + Number(order.amount || 0), 0)
const pendingAmountWan = computed(() => (sumAmountOf('pending') / 10000).toFixed(1))
const approvedAmountWan = computed(() => (sumAmountOf('approved') / 10000).toFixed(1))
const timedOrders = computed(() => filteredOrders.value.filter((order) => order.status !== 'draft'))
const timedCount = computed(() => timedOrders.value.length)
const avgHours = computed(() => {
  if (!timedOrders.value.length) return '0.0'
  const total = timedOrders.value.reduce((sum, order) => sum + Number(order.durationHours || 0), 0)
  return (total / timedOrders.value.length).toFixed(1)
})

const selected = computed(() => orders.find((order) => order.id === selectedId.value) || null)
const canAct = computed(() => Boolean(selected.value) && ['pending', 'risk'].includes(selected.value.status))
const actHint = computed(() => {
  if (!selected.value || canAct.value) return ''
  return selected.value.status === 'approved' ? '该订单已通过审批并归档。' : '订单尚未提交，提交后可进行审批。'
})

const workspaceState = computed(() => {
  if (forcedState) return forcedState
  if (loading.value) return 'loading'
  if (loadError.value) return 'error'
  return orders.length ? 'default' : 'empty'
})

const summary = computed(() => {
  if (workspaceState.value !== 'default') return '按阶段跟踪订单审批进度，集中处理待办与风险核对。'
  const pending = globalCountOf('pending')
  const risk = globalCountOf('risk')
  return `待处理 ${pending + risk} 笔（待审批 ${pending} 笔、风险核对 ${risk} 笔），超时提醒阈值 ${rules.remindHours} 小时。`
})

/* ── 趋势图：主色强调提交，中性灰对比通过，主题切换后重取令牌 ── */
function readCssToken(name) {
  if (typeof window === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

const trendOptions = computed(() => {
  void isDark.value
  void themeTick.value
  const primary = readCssToken('--eb-color-primary') || readCssToken('--eb-primary')
  const muted = readCssToken('--eb-text-muted')
  return widgetOptions({
    type: 'line',
    title: '',
    smooth: true,
    labels: ['12-01', '12-02', '12-03', '12-04', '12-05', '12-06', '12-07', '12-08', '12-09', '12-10', '12-11', '12-12', '12-13', '12-14'],
    legend: { show: true, position: 'bottom' },
    series: [
      { name: '提交', data: [6, 9, 7, 11, 8, 5, 4, 10, 12, 9, 7, 13, 11, 8], color: primary, lineWidth: 2, showSymbol: false, area: true },
      { name: '通过', data: [5, 7, 8, 9, 10, 6, 4, 8, 11, 10, 8, 12, 12, 9], color: muted, lineWidth: 1.5, showSymbol: false },
    ],
    yAxis: { min: 0 },
    ariaLabel: '近两周每日提交与通过订单数走势',
  })
})

function refreshThemeTokens() {
  themeTick.value += 1
}

watch(isDark, () => {
  setTimeout(refreshThemeTokens, 0)
})

/* ── 审批进度 ── */
function timelineOf(order) {
  const submitted = { title: '订单已提交', note: `${order.submittedAt} · ${order.owner}`, state: 'done' }
  if (order.status === 'draft') {
    return [
      { title: '填写订单信息', note: '草稿已保存', state: 'done' },
      { title: '提交审批', note: '等待负责人提交', state: 'current' },
      { title: '运营初审与财务复核', note: '提交后依次进行', state: 'wait' },
    ]
  }
  if (order.status === 'pending') {
    return [submitted, { title: '运营初审', note: '等待处理', state: 'current' }, { title: '财务复核', note: `承诺 ${rules.remindHours} 小时内完成`, state: 'wait' }]
  }
  if (order.status === 'risk') {
    return [
      submitted,
      { title: '风险核对中', note: '核对无误后可通过', state: 'current' },
      { title: '财务复核', note: '核对完成后进入', state: 'wait' },
    ]
  }
  return [submitted, { title: '运营初审通过', note: '系统已记录', state: 'done' }, { title: '财务复核通过', note: '已归档', state: 'done' }]
}

function progressOf(order) {
  return { draft: 1, pending: 1, risk: 1, approved: 3 }[order.status] ?? 0
}

/* ── 基础动作 ── */
function formatMoney(value) {
  return '¥' + Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function selectStage(key) {
  activeFilter.value = key
}

function clearFilter() {
  activeFilter.value = 'all'
  priorityFilter.value = 'all'
  keyword.value = ''
}

function cardAmount(value) {
  return value >= 10000 ? `¥${(value / 10000).toFixed(1)} 万` : `¥${value.toLocaleString('zh-CN')}`
}

function openOrder(order) {
  selectedId.value = order.id
  inspectorOpen.value = true
}

function onInspectorClose() {
  inspectorOpen.value = false
  selectedId.value = null
}

function clearSelection() {
  tableRef.value?.clearSelection?.()
  selection.value = []
}

function openCreateDialog() {
  createVisible.value = true
}

function openRules() {
  Object.assign(rulesForm, rules)
  rulesVisible.value = true
}

function saveRules() {
  Object.assign(rules, rulesForm)
  view.value = rulesForm.defaultView
  rulesVisible.value = false
  EbMessage.success('审批规则已保存')
}

function exportView() {
  const header = ['订单', '客户', '金额', '阶段', '优先级', '提交时间']
  const rows = filteredOrders.value.map((order) => [
    order.id,
    order.customer,
    order.amount,
    STAGE_MAP[order.status]?.label,
    PRIORITIES[order.priority]?.label,
    order.submittedAt,
  ])
  const csv = [header, ...rows].map((row) => row.join(',')).join('\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'yunmian-approval-orders.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  EbMessage.success(`已导出 ${rows.length} 笔订单`)
}

/* ── 审批闭环 ── */
function approveSelected() {
  if (!selected.value || !canAct.value) return
  selected.value.status = 'approved'
  selected.value.risk = ''
  selected.value.updated = '刚刚'
  clearSelection()
  EbMessage.success(`${selected.value.id} 已通过审批`)
}

function approveBatch() {
  const targets = orders.filter((order) => selection.value.includes(order) && ['pending', 'risk'].includes(order.status))
  targets.forEach((order) => {
    order.status = 'approved'
    order.risk = ''
    order.updated = '刚刚'
  })
  EbMessage.success(`已通过 ${targets.length} 笔订单`)
  clearSelection()
}

function submitReject() {
  const reason = rejectReason.value.trim()
  if (!reason || !selected.value) return
  selected.value.status = 'draft'
  selected.value.risk = `已退回：${reason}`
  selected.value.updated = '刚刚'
  EbMessage.warning(`${selected.value.id} 已退回`)
  rejectReason.value = ''
  rejectVisible.value = false
}

function submitCreate() {
  if (!createForm.customer.trim() || !(Number(createForm.amount) > 0)) {
    EbMessage.warning('请填写客户名称与有效订单金额')
    return
  }
  const order = createOrder(createForm)
  clearFilter()
  createVisible.value = false
  createForm.customer = ''
  createForm.amount = ''
  openOrder(order)
  EbMessage.success(`${order.id} 已创建并提交审批`)
}

function submitInvite() {
  const email = inviteEmail.value.trim()
  if (!email || !email.includes('@')) {
    EbMessage.warning('请输入有效的邮箱地址')
    return
  }
  EbMessage.success(`邀请已发送至 ${email}`)
  inviteEmail.value = ''
  inviteVisible.value = false
}

function refresh() {
  loading.value = true
  loadError.value = false
  onInspectorClose()
  clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => {
    loading.value = false
    EbMessage.success('订单数据已刷新')
  }, 360)
}

const commands = computed(() => [
  { id: 'create', label: '新建订单', group: '常用操作', icon: 'plus', hotkey: 'N', action: openCreateDialog },
  { id: 'approve', label: '查看待审批订单', group: '阶段筛选', icon: 'clock', action: () => selectStage('pending') },
  { id: 'risk', label: '查看风险核对订单', group: '阶段筛选', icon: 'alert', action: () => selectStage('risk') },
  { id: 'approved', label: '查看已通过订单', group: '阶段筛选', icon: 'check-circle', action: () => selectStage('approved') },
  { id: 'board', label: '切换到看板视图', group: '视图切换', icon: 'layout-grid', action: () => { view.value = 'board' } },
  { id: 'table', label: '切换到表格视图', group: '视图切换', icon: 'table', action: () => { view.value = 'table' } },
  { id: 'refresh', label: '刷新订单数据', group: '常用操作', icon: 'refresh-right', action: refresh },
  { id: 'export', label: '导出当前筛选 CSV', group: '常用操作', icon: 'download', action: exportView },
  { id: 'rules', label: '审批规则设置', group: '常用操作', icon: 'setting', action: openRules },
  ...orders.map((order) => ({
    id: `order-${order.id}`,
    label: `${order.id} · ${order.customer}（¥${order.amount.toLocaleString('zh-CN')}）`,
    group: '订单直达',
    icon: 'bill',
    action: () => {
      clearFilter()
      openOrder(order)
    },
  })),
])

onMounted(refreshThemeTokens)
onBeforeUnmount(() => clearTimeout(refreshTimer))
</script>

<style scoped>
.nav-count {
  margin-left: auto;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
  font-variant-numeric: tabular-nums;
}

.side-action {
  width: 100%;
  justify-content: flex-start;
  color: var(--eb-text-secondary);
  font-weight: 500;
}

.account-avatar {
  flex: 0 0 auto;
  color: var(--eb-color-primary);
  background: var(--eb-primary-soft);
  font-weight: 600;
}

.account-copy {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.account-name {
  overflow: hidden;
  color: var(--eb-text);
  font-size: var(--eb-font-body);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-desc {
  margin-top: var(--eb-space-1);
  overflow: hidden;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-avatars {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-1);
}

.result-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.kpi-value {
  color: var(--eb-text);
  font-size: var(--eb-font-metric);
  font-weight: 600;
  line-height: var(--eb-font-metric-line);
  letter-spacing: var(--eb-font-metric-track);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.kpi-unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
  font-weight: 400;
}

.kpi-trend {
  margin-top: var(--eb-space-3);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.filter-keyword {
  width: 196px;
}

.filter-priority {
  width: 132px;
}

.filter-active {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-1);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  white-space: nowrap;
}

.filter-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--eb-color-primary);
}

.trend-card {
  margin-bottom: var(--eb-space-4);
}

.customer-cell {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  color: var(--eb-text);
}

.customer-mark {
  width: var(--eb-space-6);
  height: var(--eb-space-6);
  display: inline-grid;
  place-items: center;
  color: var(--eb-text-secondary);
  background: var(--eb-surface-hover);
  border-radius: var(--eb-radius-small);
  font-size: var(--eb-font-small);
  font-weight: 600;
}

.money {
  color: var(--eb-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.priority-text {
  color: var(--eb-text-secondary);
}

.filter-empty {
  min-height: 240px;
  padding: var(--eb-space-8) var(--eb-space-4);
}

.board-empty {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
  padding: var(--eb-space-3) 0;
}

.detail-lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
}

.detail-amount {
  color: var(--eb-text);
  font-size: var(--eb-font-metric);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.detail-meta {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  font-size: var(--eb-font-small);
}

.detail-meta dt {
  color: var(--eb-text-muted);
}

.detail-meta dd {
  margin: 0;
  color: var(--eb-text);
  overflow-wrap: anywhere;
}

.detail-foot-note {
  margin-right: auto;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  line-height: 1.5;
}

.risk-note {
  display: flex;
  align-items: flex-start;
  gap: var(--eb-space-2);
  padding: var(--eb-space-2) var(--eb-space-3);
  color: var(--eb-warning);
  background: var(--eb-warning-soft);
  border-radius: var(--eb-radius-control);
  font-size: var(--eb-font-small);
  line-height: 1.5;
}

.timeline {
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline li {
  position: relative;
  padding: 0 0 var(--eb-space-3) var(--eb-space-5);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}

.timeline li:last-child {
  padding-bottom: 0;
}

.timeline li::before {
  content: '';
  position: absolute;
  top: var(--eb-space-1);
  left: 0;
  width: var(--eb-space-2);
  height: var(--eb-space-2);
  box-sizing: border-box;
  background: var(--eb-surface);
  border: 2px solid var(--eb-border-strong);
  border-radius: 50%;
}

.timeline li.is-done::before {
  background: var(--eb-color-primary);
  border-color: var(--eb-color-primary);
}

.timeline li.is-current::before {
  border-color: var(--eb-color-primary);
  box-shadow: 0 0 0 3px var(--eb-primary-soft);
}

.timeline strong {
  display: block;
  color: var(--eb-text);
  font-weight: 600;
}

.timeline small {
  display: block;
  margin-top: var(--eb-space-1);
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}

.field label,
.switch-row label {
  color: var(--eb-text);
  font-size: var(--eb-font-body);
  font-weight: 500;
}

.field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--eb-space-3);
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
}

@media (max-width: 640px) {
  .field-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .filter-keyword {
    width: 100%;
  }
}
</style>
