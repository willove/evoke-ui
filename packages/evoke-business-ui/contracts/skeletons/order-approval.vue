<!--
  骨架 · 订单审批工作台（order-approval）
  主任务：进入工作区 → 看 KPI 与审批效率趋势 → 在看板或表格中找到待审批订单 → 看右侧上下文 → 通过或退回。
  用法：由 evoke scaffold 从计划生成，作为工作区片段嵌入应用壳（自身不再套 AppShell）；只替换标 @fill 的数据与请求。
  不要：把阶段写成无流转含义的列；在页头放第二个强调主操作；用静态假菜单占位。
-->
<template>
  <!-- recipe: order-approval -->
  <!-- primary-audit: 审批唯一强调主操作「通过」位于 Inspector 底部；页头新建订单在面板打开时降级为次按钮，其余页头按钮均为次操作 -->
  <eb-data-workspace
    title="订单审批"
    description="采购与门店订单按提交时间先后流转 · 支持看板与表格双视图处理"
    :state="state"
    v-model:inspector-open="inspectorOpen"
    :inspector-title="current?.title || ''"
    :inspector-subtitle="current ? `${current.id} · ${current.customer}` : ''"
    :framed="false"
    @retry="load"
    @inspector-close="inspectorOpen = false"
  >
    <template #actions>
      <eb-button @click="exportOrders"><eb-icon name="download" :size="14" />导出</eb-button>
      <eb-button v-if="state === 'default'" :type="inspectorOpen ? 'default' : 'primary'" @click="openCreateDialog">
        <eb-icon name="plus" :size="14" />新建订单
      </eb-button>
    </template>

    <!-- 四个等高普通 KPI，全部由订单数据实时统计 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="待我审批" icon="inbox">
        <div class="oa-tile">
          <span class="oa-tile__value">{{ kpis.todo }}<span class="oa-tile__unit">单</span></span>
          <span class="oa-tile__meta">其中加急 {{ kpis.urgent }} 单</span>
        </div>
      </eb-widget>
      <eb-widget title="复核中" icon="view">
        <div class="oa-tile">
          <span class="oa-tile__value">{{ kpis.review }}<span class="oa-tile__unit">单</span></span>
          <span class="oa-tile__meta">待复核人确认交期</span>
        </div>
      </eb-widget>
      <eb-widget title="已通过" icon="check">
        <div class="oa-tile">
          <span class="oa-tile__value">{{ kpis.done }}<span class="oa-tile__unit">单</span></span>
          <span class="oa-tile__meta">累计通过率 {{ kpis.passRate }}%</span>
        </div>
      </eb-widget>
      <eb-widget title="在途金额" icon="money-cny">
        <div class="oa-tile">
          <span class="oa-tile__value">{{ kpis.amountWan }}<span class="oa-tile__unit">万</span></span>
          <span class="oa-tile__meta">待审批与复核订单合计</span>
        </div>
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="view" :options="viewOptions" aria-label="切换看板与表格视图" />
    </template>

    <template v-if="state === 'default'" #views-actions>
      <span class="oa-sort-note">{{ visibleOrders.length }} 单 · 按提交时间先后排序</span>
    </template>

    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="priorityFilter" :options="priorityOptions" size="small" aria-label="按优先级筛选" />
    </template>

    <div class="oa-main">
      <eb-card title="近 5 日提交与通过" description="审批流转效率 · 单位：单" title-tag="h2">
        <eb-chart :options="trendOptions" :height="200" />
      </eb-card>

      <eb-board v-if="view === 'board' && visibleOrders.length" :columns="boardColumns" :column-action="false">
        <template #default="{ column }">
          <eb-board-card
            v-for="order in ordersIn(column.key)"
            :key="order.id"
            :id="order.id"
            :title="order.title"
            :aside="order.amount"
            :priority="order.priority === 'urgent' ? 'urgent' : ''"
            :parent="order.customer"
            :due="order.due"
            :assignees="[order.owner]"
            :selected="order.id === currentId"
            @click="selectOrder(order)"
          />
          <p v-if="!ordersIn(column.key).length" class="oa-column-empty">暂无{{ column.label }}订单</p>
        </template>
      </eb-board>

      <eb-data-table
        v-else-if="view === 'table' && visibleOrders.length"
        :data="visibleOrders"
        :columns="tableColumns"
        :total="visibleOrders.length"
        :page="1"
        :page-size="20"
        :show-total="false"
        :table-attrs="{ highlightCurrentRow: true, stripe: false }"
        @row-click="selectOrder"
      >
        <template #stageLabel="{ row }">
          <eb-tag effect="light" :type="row.status === 'done' ? 'success' : row.status === 'review' ? 'primary' : 'info'">
            {{ row.stageLabel }}
          </eb-tag>
        </template>
        <template #operations="{ row }">
          <eb-button link size="small" @click.stop="selectOrder(row)">审批详情</eb-button>
        </template>
      </eb-data-table>

      <eb-empty-state
        v-else
        icon="inbox"
        title="当前筛选下没有待处理订单"
        description="当前优先级筛选没有匹配的订单，可查看全部阶段订单。"
      >
        <template #actions><eb-button :disabled="!hasFilter" @click="clearFilter">查看全部订单</eb-button></template>
      </eb-empty-state>
    </div>

    <template #empty>
      <eb-empty-state icon="inbox" title="还没有订单" description="创建第一笔订单后，它会按审批阶段进入看板。">
        <template #actions><eb-button type="primary" @click="openCreateDialog">新建订单</eb-button></template>
      </eb-empty-state>
    </template>

    <template #inspector>
      <eb-inspector-section v-if="current" :title="current.stageLabel" :note="current.risk">
        <div class="oa-lead">
          <eb-tag effect="light" :type="current.priority === 'urgent' ? 'danger' : 'info'">
            {{ current.priority === 'urgent' ? '加急' : '常规' }}
          </eb-tag>
          <span class="oa-amount">{{ current.amount }}</span>
        </div>
        <dl class="oa-meta">
          <dt>客户</dt><dd>{{ current.customer }}</dd>
          <dt>负责人</dt><dd>{{ current.owner }}</dd>
          <dt>期望完成</dt><dd>{{ current.due }}</dd>
          <dt>提交时间</dt><dd>{{ current.submittedAtLabel }}</dd>
        </dl>
      </eb-inspector-section>
    </template>

    <template #inspector-footer>
      <template v-if="current">
        <span v-if="current.status === 'done'" class="oa-note">该订单已通过审批，无需再次操作。</span>
        <template v-else>
          <eb-popconfirm
            :title="`确认退回 ${current.id}？退回后将通知负责人补充材料。`"
            confirm-button-text="确认退回"
            cancel-button-text="再想想"
            @confirm="rejectOrder(current)"
          >
            <eb-button>退回</eb-button>
          </eb-popconfirm>
          <eb-popconfirm
            :title="`确认通过 ${current.id}？通过后流转至下一阶段。`"
            confirm-button-text="确认通过"
            cancel-button-text="再想想"
            @confirm="approveOrder(current)"
          >
            <eb-button type="primary">通过</eb-button>
          </eb-popconfirm>
        </template>
      </template>
    </template>
  </eb-data-workspace>

  <eb-dialog v-model="createVisible" title="新建订单" width="480px" @closed="createFormRef?.clearValidate?.()">
    <eb-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="80px">
      <eb-form-item label="客户名称" prop="customer">
        <eb-input v-model="createForm.customer" placeholder="例如：云杉科技" />
      </eb-form-item>
      <eb-form-item label="订单金额" prop="amount">
        <eb-input v-model="createForm.amount" placeholder="例如：¥12,000" />
      </eb-form-item>
    </eb-form>
    <template #footer>
      <eb-button @click="createVisible = false">取消</eb-button>
      <eb-button type="primary" :disabled="!canCreate" @click="createOrder">创建订单</eb-button>
    </template>
  </eb-dialog>
</template>

<script setup>
/**
 * 订单审批工作台骨架（纯工作区片段，可嵌入已有 AppShell，不产生双壳双侧栏）。
 * 阶段列是稳定结构；view 切换真实渲染看板或表格；审批与退回真实迁移订单阶段并同步 Inspector。
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'

const props = defineProps({
  /**
   * 外部状态入口：default / loading / empty / error，以及演示展开态 selected。
   */
  initialState: { type: String, default: 'default' },
})

const VALID_STATES = ['default', 'loading', 'empty', 'error']
const normalizeState = (val) => (VALID_STATES.includes(val) ? val : 'default')
const state = ref(normalizeState(props.initialState))
const view = ref('board')
const priorityFilter = ref('all')
const currentId = ref('')
const inspectorOpen = ref(props.initialState === 'selected')
const createVisible = ref(false)
const createFormRef = ref(null)
const createForm = reactive({ customer: '', amount: '' })

const themeTick = ref(0)
function cssColor(name) {
  if (typeof document === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
onMounted(() => {
  themeTick.value += 1
})

// @fill 阶段列：tone 统一 neutral，阶段名称与计数由默认列头呈现
const columns = [
  { key: 'todo', label: '待审批', icon: 'inbox', tone: 'neutral' },
  { key: 'review', label: '复核中', icon: 'view', tone: 'neutral' },
  { key: 'done', label: '已通过', icon: 'check', tone: 'neutral' },
]

// @fill 换成真实订单数据；submittedAt 为可排序时间戳，保证列表与看板按提交时间先后排序
const INITIAL_ORDERS = [
  { id: 'SO-2081', title: '华南区域补货', customer: '深圳万象城', amount: '¥42,000', amountValue: 42000, priority: 'urgent', status: 'todo', stageLabel: '待审批', owner: '周航', due: '今天 18:00', submittedAt: 1, submittedAtLabel: '12-22 09:20', risk: '该单金额超出部门月度预算 12%，需要二级审批。' },
  { id: 'SO-2082', title: '门店陈列物料', customer: '广州天河店', amount: '¥8,600', amountValue: 8600, priority: 'normal', status: 'review', stageLabel: '复核中', owner: '林岚', due: '明天 12:00', submittedAt: 2, submittedAtLabel: '12-22 14:30', risk: '库存已核对，等待复核人确认交期。' },
  { id: 'SO-2083', title: '冬季主推款补货', customer: '南宁朝阳店', amount: '¥21,500', amountValue: 21500, priority: 'normal', status: 'done', stageLabel: '已通过', owner: '陈一', due: '12-23 已交付', submittedAt: 3, submittedAtLabel: '12-23 10:15', risk: '已通过审批，等待仓库发货。' },
]
const orders = ref(INITIAL_ORDERS.map((order) => ({ ...order })))

const viewOptions = [
  { label: '看板', value: 'board' },
  { label: '表格', value: 'table' },
]
const priorityOptions = [
  { label: '全部优先级', value: 'all' },
  { label: '仅加急', value: 'urgent' },
]
const STAGE_FLOW = { todo: 'review', review: 'done' }
const STAGE_LABEL = { todo: '待审批', review: '复核中', done: '已通过' }
const STAGE_RISK = {
  todo: '待审批：请核对金额与库存后再推进。',
  review: '库存已核对，等待复核人确认交期。',
  done: '已通过审批，等待仓库发货。',
}

const visibleOrders = computed(() => orders.value
  .filter((order) => priorityFilter.value === 'all' || order.priority === priorityFilter.value)
  .slice()
  .sort((a, b) => a.submittedAt - b.submittedAt))
const hasFilter = computed(() => priorityFilter.value !== 'all')
const boardColumns = computed(() => columns.map((col) => ({
  ...col,
  count: ordersIn(col.key).length,
})))
const tableColumns = [
  { prop: 'id', label: '编号', width: 96 },
  { prop: 'title', label: '订单内容', minWidth: 150 },
  { prop: 'customer', label: '客户', minWidth: 120 },
  { prop: 'amount', label: '金额', align: 'right', width: 110 },
  { prop: 'owner', label: '负责人', width: 88 },
  { prop: 'stageLabel', label: '当前阶段', width: 100 },
  { prop: 'due', label: '期望完成', width: 110 },
]
const kpis = computed(() => {
  const list = orders.value
  const todo = list.filter((order) => order.status === 'todo').length
  const review = list.filter((order) => order.status === 'review').length
  const done = list.filter((order) => order.status === 'done').length
  const urgent = list.filter((order) => order.priority === 'urgent' && order.status !== 'done').length
  const activeAmount = list.filter((order) => order.status !== 'done').reduce((sum, order) => sum + order.amountValue, 0)
  return {
    todo,
    review,
    done,
    urgent,
    passRate: list.length ? Math.round((done / list.length) * 100) : 0,
    amountWan: (activeAmount / 10000).toFixed(1),
  }
})
const trendOptions = computed(() => {
  themeTick.value
  const primary = cssColor('--eb-color-primary')
  const muted = cssColor('--eb-text-muted')
  return {
    type: 'line',
    labels: ['12-20', '12-21', '12-22', '12-23', '12-24'],
    series: [
      { name: '提交单量', data: [6, 8, 5, 9, 7], ...(primary ? { color: primary } : {}) },
      { name: '通过单量', data: [4, 7, 6, 7, 6], ...(muted ? { color: muted } : {}) },
    ],
    legend: { show: true, position: 'top' },
    tooltip: { show: true, trigger: 'hover' },
    theme: { backgroundColor: 'transparent' },
    ariaLabel: '近 5 日订单提交与通过单量趋势',
  }
})

const current = computed(() => orders.value.find((order) => order.id === currentId.value) || null)
const canCreate = computed(() => createForm.customer.trim().length > 0 && createForm.amount.trim().length > 0)
const createRules = {
  customer: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  amount: [{ required: true, message: '请输入订单金额', trigger: 'blur' }],
}

watch(() => props.initialState, (val) => {
  if (val === 'selected') {
    state.value = 'default'
    currentId.value = 'SO-2081'
    inspectorOpen.value = true
    return
  }
  state.value = normalizeState(val)
  if (state.value !== 'default') inspectorOpen.value = false
})

if (props.initialState === 'selected') {
  currentId.value = 'SO-2081'
}

function ordersIn(key) {
  return visibleOrders.value.filter((order) => order.status === key)
}

function selectOrder(order) {
  if (!order || !order.id) return
  currentId.value = order.id
  inspectorOpen.value = true
}

function approveOrder(order) {
  if (!order || order.status === 'done') return
  order.status = STAGE_FLOW[order.status] || 'done'
  order.stageLabel = STAGE_LABEL[order.status]
  order.risk = STAGE_RISK[order.status]
}

function rejectOrder(order) {
  if (!order || order.status === 'done') return
  order.status = 'todo'
  order.stageLabel = STAGE_LABEL.todo
  order.risk = '已退回，等待负责人补充材料。'
}

function openCreateDialog() {
  createForm.customer = ''
  createForm.amount = ''
  createVisible.value = true
}

let nextOrderNumber = 2084
function createOrder() {
  if (!canCreate.value) return
  const rawAmount = createForm.amount.trim()
  const digits = Number(rawAmount.replace(/[¥,\s]/g, '')) || 0
  const order = {
    id: `SO-${nextOrderNumber++}`,
    title: `${createForm.customer.trim()} 新订单`,
    customer: createForm.customer.trim(),
    amount: rawAmount.startsWith('¥') ? rawAmount : `¥${rawAmount}`,
    amountValue: digits,
    priority: 'normal',
    status: 'todo',
    stageLabel: STAGE_LABEL.todo,
    owner: '周航',
    due: '今天 18:00',
    submittedAt: Date.now(),
    submittedAtLabel: '刚刚',
    risk: STAGE_RISK.todo,
  }
  orders.value = [...orders.value, order]
  priorityFilter.value = 'all'
  view.value = 'board'
  state.value = 'default'
  createVisible.value = false
  selectOrder(order)
}

function clearFilter() {
  priorityFilter.value = 'all'
}

function exportOrders() {
  const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    ['订单编号', '订单内容', '客户', '金额', '阶段', '负责人', '提交时间'].map(escapeCell).join(','),
    ...visibleOrders.value.map((order) => [order.id, order.title, order.customer, order.amount, order.stageLabel, order.owner, order.submittedAtLabel].map(escapeCell).join(',')),
  ]
  if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = '订单审批列表.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }
}

/** @fill 换成真实请求；本地立即恢复 default 保证重试断言稳定 */
async function load() {
  await Promise.resolve()
  if (!orders.value.length) orders.value = INITIAL_ORDERS.map((order) => ({ ...order }))
  view.value = 'board'
  state.value = 'default'
}
</script>

<style scoped>
.oa-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.oa-tile__value {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.oa-tile__unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-regular);
}
.oa-tile__meta {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.oa-sort-note {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.oa-main {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-6);
}
.oa-column-empty {
  margin: 0;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.oa-lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
}
.oa-amount {
  color: var(--eb-text);
  font-size: var(--eb-font-title);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.oa-meta {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  font-size: var(--eb-font-small);
}
.oa-meta dt {
  color: var(--eb-text-muted);
}
.oa-meta dd {
  margin: 0;
  color: var(--eb-text);
}
.oa-note {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>
