<!--
  骨架 · 看板工作台（workspace-board）
  主任务：一屏看状态流转，按列推进卡片 —— 谁在等、谁卡住、接下来推哪一张。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的列定义、卡片字段与请求；嵌入已有应用壳使用。
  不要：在列里放非卡片内容；把拖拽与数据请求写进骨架；窄容器下压扁卡片；用多种列色制造噪音。
-->
<template>
  <!-- recipe: workspace-board -->
  <!-- primary-audit: 页头新建订单与 Inspector 推进动作按面板开合互斥主强调，空态新建仅出现在整库空态；对话框主按钮独立上下文 -->
  <eb-data-workspace
    title="订单推进"
    description="按履约阶段跟踪订单进度、卡点与负责人负载"
    :state="state"
    :framed="false"
    v-model:inspector-open="inspectorOpen"
    :inspector-title="current?.title || ''"
    :inspector-subtitle="current ? `${current.id} · ${current.columnLabel}` : ''"
    @retry="load"
  >
    <template #actions>
      <eb-button @click="exportCards"><eb-icon name="download" :size="14" />导出</eb-button>
      <eb-button v-if="state === 'default'" :type="inspectorOpen ? 'default' : 'primary'" @click="openCreateDialog">
        <eb-icon name="plus" :size="14" />新建订单
      </eb-button>
    </template>

    <!-- 四个等高普通 KPI 全部从当前卡片数据计算，不把宽图塞进挂件栅格 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="在途卡片" icon="route">
        <div class="wb-tile">
          <span class="wb-tile__value">{{ stats.total }}<span class="wb-tile__unit">单</span></span>
          <span class="wb-tile__meta">分布于 {{ columns.length }} 个履约阶段</span>
        </div>
      </eb-widget>
      <eb-widget title="加急订单" icon="warning">
        <div class="wb-tile">
          <span class="wb-tile__value">{{ stats.urgent }}<span class="wb-tile__unit">单</span></span>
          <span class="wb-tile__meta">优先核对库存与交期</span>
        </div>
      </eb-widget>
      <eb-widget title="24 小时内到期" icon="time">
        <div class="wb-tile">
          <span class="wb-tile__value">{{ stats.dueSoon }}<span class="wb-tile__unit">单</span></span>
          <span class="wb-tile__meta">需今日跟进履约节点</span>
        </div>
      </eb-widget>
      <eb-widget title="平均停留" icon="hourglass">
        <div class="wb-tile">
          <span class="wb-tile__value">{{ stats.avgDwell }}<span class="wb-tile__unit">小时</span></span>
          <span class="wb-tile__meta">按当前负责人筛选口径</span>
        </div>
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="view" :options="viewOptions" aria-label="切换看板与表格视图" />
    </template>

    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="ownerFilter" :options="ownerOptions" size="small" aria-label="按负责人筛选" />
      <span class="wb-count">{{ visibleCards.length }} 张卡片</span>
    </template>

    <div v-if="state === 'default'" class="wb-main">
      <eb-card title="各阶段平均停留时长" description="随负责人筛选实时联动 · 单位：小时" title-tag="h2">
        <eb-chart :options="dwellOptions" :height="200" />
      </eb-card>

      <template v-if="view === 'board' && visibleCards.length">
        <eb-board :columns="boardColumns" :column-action="false">
          <template #default="{ column }">
            <eb-board-card
              v-for="card in cardsIn(column.key)"
              :key="card.id"
              :id="card.id"
              :title="card.title"
              :aside="card.amount"
              :priority="card.priority === 'urgent' ? 'urgent' : ''"
              :parent="card.customer"
              :due="card.due"
              :assignees="[card.owner]"
              :selected="card.id === currentId"
              @click="openCard(card)"
            />
            <p v-if="!cardsIn(column.key).length" class="wb-empty-column">暂无{{ column.label }}订单</p>
          </template>
        </eb-board>
      </template>

      <eb-data-table
        v-else-if="view === 'table' && visibleCards.length"
        :data="visibleCards"
        :columns="tableColumns"
        :total="visibleCards.length"
        :page="1"
        :page-size="12"
        :show-total="false"
        :table-attrs="{ highlightCurrentRow: true, stripe: false }"
        @row-click="openCard"
      >
        <template #status="{ row }">
          <eb-tag effect="light" :type="row.priority === 'urgent' ? 'danger' : 'info'">
            {{ row.priority === 'urgent' ? '加急' : row.columnLabel }}
          </eb-tag>
        </template>
        <template #operations="{ row }">
          <eb-button link size="small" @click.stop="openCard(row)">详情</eb-button>
        </template>
      </eb-data-table>

      <eb-empty-state
        v-if="!visibleCards.length"
        icon="inbox"
        title="没有匹配的订单卡片"
        description="当前负责人筛选下没有卡片，切换回全部负责人查看。"
      >
        <template #actions><eb-button @click="ownerFilter = 'all'">查看全部负责人</eb-button></template>
      </eb-empty-state>
    </div>

    <template #empty>
      <eb-empty-state icon="inbox" title="还没有订单" description="创建第一张订单后，卡片会按履约阶段进入看板。">
        <template #actions><eb-button type="primary" @click="openCreateDialog">新建订单</eb-button></template>
      </eb-empty-state>
    </template>

    <template #inspector>
      <eb-inspector-section v-if="current" :title="current.columnLabel" :note="currentNote">
        <div class="wb-lead">
          <eb-tag effect="light" :type="current.priority === 'urgent' ? 'danger' : 'info'">
            {{ current.priority === 'urgent' ? '加急' : '常规' }}
          </eb-tag>
          <span class="wb-amount">{{ current.amount }}</span>
        </div>
        <dl class="wb-meta">
          <dt>客户</dt><dd>{{ current.customer }}</dd>
          <dt>当前列</dt><dd>{{ current.columnLabel }}</dd>
          <dt>本列停留</dt><dd>{{ current.dwell }}</dd>
          <dt>负责人</dt><dd>{{ current.owner }}</dd>
        </dl>
        <p v-if="actionFeedback" class="wb-feedback" role="status">{{ actionFeedback }}</p>
      </eb-inspector-section>
    </template>

    <template #inspector-footer>
      <template v-if="current">
        <eb-button @click="transferCurrent">转交</eb-button>
        <eb-button v-if="nextColumnKey" type="primary" @click="advanceCurrent">推进到下一列</eb-button>
        <span v-else class="wb-final-note">已到最后阶段</span>
      </template>
    </template>
  </eb-data-workspace>

  <eb-dialog v-model="createVisible" title="新建履约订单" width="480px" @closed="orderFormRef?.clearValidate?.()">
    <eb-form ref="orderFormRef" :model="createForm" :rules="createRules" label-width="80px">
      <eb-form-item label="订单名称" prop="title">
        <eb-input v-model="createForm.title" placeholder="例如：华北门店补货" :maxlength="30" />
      </eb-form-item>
      <eb-form-item label="客户名称" prop="customer">
        <eb-input v-model="createForm.customer" placeholder="例如：天津滨江店" :maxlength="30" />
      </eb-form-item>
      <eb-form-item label="负责人" prop="owner">
        <eb-select v-model="createForm.owner" :options="ownerSelectOptions" placeholder="请选择负责人" />
      </eb-form-item>
    </eb-form>
    <template #footer>
      <eb-button @click="createVisible = false">取消</eb-button>
      <eb-button type="primary" @click="createOrder">创建订单</eb-button>
    </template>
  </eb-dialog>
</template>

<script setup>
/**
 * 看板工作台骨架。
 * 列定义与卡片数据分开：列是稳定结构，卡片字段与负责人筛选共同决定可见卡片、KPI 与停留时长图。
 */
import { computed, reactive, ref, watch } from 'vue'

const props = defineProps({
  /** 外部状态入口：default / loading / empty / error */
  initialState: { type: String, default: 'default' },
})

const VALID_STATES = ['default', 'loading', 'empty', 'error']
const state = ref(VALID_STATES.includes(props.initialState) ? props.initialState : 'default')
const view = ref('board')
const ownerFilter = ref('all')
const currentId = ref('')
const inspectorOpen = ref(false)
const actionFeedback = ref('')
const createVisible = ref(false)
const orderFormRef = ref(null)

watch(() => props.initialState, (val) => {
  state.value = VALID_STATES.includes(val) ? val : 'default'
  if (state.value !== 'default') inspectorOpen.value = false
})

// @fill 阶段列：tone 统一 neutral，不靠列色表达状态；key 与卡片 column 对齐
const columns = [
  { key: 'todo', label: '待确认', icon: 'inbox', tone: 'neutral' },
  { key: 'stock', label: '备货中', icon: 'archive', tone: 'neutral' },
  { key: 'ship', label: '已发货', icon: 'truck', tone: 'neutral' },
]
const COLUMN_LABEL = Object.fromEntries(columns.map((col) => [col.key, col.label]))
const NEXT_COLUMN = { todo: 'stock', stock: 'ship' }
const OWNER_POOL = ['周航', '林岚', '陈一']

// @fill 换成真实订单卡片数据（amountValue / dwellHours / hoursLeft 供 KPI 与图表计算）
const cards = ref([
  { id: 'SO-2081', title: '华南区域补货', amount: '¥42,000', amountValue: 42000, priority: 'urgent', customer: '深圳万象城', due: '今天 18:00', column: 'stock', columnLabel: '备货中', dwell: '30 小时', dwellHours: 30, owner: '周航', hoursLeft: 18 },
  { id: 'SO-2082', title: '门店陈列物料', amount: '¥8,600', amountValue: 8600, priority: 'normal', customer: '广州天河店', due: '明天 12:00', column: 'todo', columnLabel: '待确认', dwell: '3 小时', dwellHours: 3, owner: '林岚', hoursLeft: 28 },
  { id: 'SO-2083', title: '冬季主推款补货', amount: '¥21,500', amountValue: 21500, priority: 'normal', customer: '南宁朝阳店', due: '明天 18:00', column: 'ship', columnLabel: '已发货', dwell: '4 小时', dwellHours: 4, owner: '陈一', hoursLeft: 40 },
  { id: 'SO-2084', title: '会员礼盒追加单', amount: '¥16,800', amountValue: 16800, priority: 'urgent', customer: '杭州湖滨店', due: '今天 20:00', column: 'todo', columnLabel: '待确认', dwell: '5 小时', dwellHours: 5, owner: '周航', hoursLeft: 12 },
  { id: 'SO-2085', title: '春季橱窗道具', amount: '¥12,400', amountValue: 12400, priority: 'normal', customer: '成都太古里店', due: '12-26 12:00', column: 'stock', columnLabel: '备货中', dwell: '14 小时', dwellHours: 14, owner: '林岚', hoursLeft: 52 },
  { id: 'SO-2086', title: '门店开业物料包', amount: '¥32,000', amountValue: 32000, priority: 'normal', customer: '苏州中心店', due: '12-27 10:00', column: 'ship', columnLabel: '已发货', dwell: '8 小时', dwellHours: 8, owner: '周航', hoursLeft: 60 },
  { id: 'SO-2087', title: '防静电包装耗材', amount: '¥6,300', amountValue: 6300, priority: 'low', customer: '宁波天一店', due: '12-28 16:00', column: 'stock', columnLabel: '备货中', dwell: '22 小时', dwellHours: 22, owner: '陈一', hoursLeft: 70 },
  { id: 'SO-2088', title: '年终积分兑换礼', amount: '¥27,600', amountValue: 27600, priority: 'normal', customer: '武汉光谷店', due: '今天 21:00', column: 'todo', columnLabel: '待确认', dwell: '2 小时', dwellHours: 2, owner: '林岚', hoursLeft: 15 },
  { id: 'SO-2089', title: '巡店检查终端', amount: '¥54,000', amountValue: 54000, priority: 'normal', customer: '北京朝阳合生汇', due: '12-29 12:00', column: 'ship', columnLabel: '已发货', dwell: '6 小时', dwellHours: 6, owner: '陈一', hoursLeft: 80 },
])

const viewOptions = [
  { label: '看板', value: 'board' },
  { label: '表格', value: 'table' },
]
const ownerOptions = [
  { label: '全部负责人', value: 'all' },
  { label: '周航', value: '周航' },
  { label: '林岚', value: '林岚' },
  { label: '陈一', value: '陈一' },
]
const ownerSelectOptions = OWNER_POOL.map((name) => ({ label: name, value: name }))

const tableColumns = [
  { prop: 'id', label: '编号', width: 96 },
  { prop: 'title', label: '订单', minWidth: 150 },
  { prop: 'customer', label: '客户', minWidth: 120 },
  { prop: 'amount', label: '金额', align: 'right', width: 110 },
  { prop: 'owner', label: '负责人', width: 88 },
  { prop: 'due', label: '交期', width: 120 },
  { prop: 'status', label: '阶段', width: 96 },
]

const visibleCards = computed(() => (
  ownerFilter.value === 'all' ? cards.value : cards.value.filter((card) => card.owner === ownerFilter.value)
))
const boardColumns = computed(() => columns.map((col) => ({
  ...col,
  count: cardsIn(col.key).length,
})))
const dwellOptions = computed(() => {
  const source = ownerFilter.value === 'all' ? cards.value : cards.value.filter((c) => c.owner === ownerFilter.value)
  const data = columns.map((col) => {
    const inCol = source.filter((card) => card.column === col.key)
    if (!inCol.length) return 0
    return Math.round(inCol.reduce((sum, card) => sum + card.dwellHours, 0) / inCol.length)
  })
  return {
    type: 'bar',
    labels: columns.map((col) => col.label),
    series: [{ name: '平均停留（小时）', data, barWidth: 0.28 }],
    legend: { show: false },
    tooltip: { show: true, trigger: 'hover' },
    theme: { backgroundColor: 'transparent' },
  }
})

const stats = computed(() => {
  const list = visibleCards.value
  const urgent = list.filter((card) => card.priority === 'urgent').length
  const dueSoon = list.filter((card) => card.hoursLeft <= 24).length
  const avgDwell = list.length ? Math.round(list.reduce((sum, card) => sum + card.dwellHours, 0) / list.length) : 0
  return { total: list.length, urgent, dueSoon, avgDwell }
})

const current = computed(() => cards.value.find((card) => card.id === currentId.value) || null)
const nextColumnKey = computed(() => (current.value ? NEXT_COLUMN[current.value.column] || '' : ''))
const currentNote = computed(() => {
  if (!current.value) return ''
  if (current.value.priority === 'urgent') return '加急订单且交期较近，建议先电话确认门店库存后推进。'
  if (current.value.hoursLeft <= 24) return '该单将在 24 小时内到期，请优先核对履约节点。'
  return '库存与排期正常，可按计划推进到下一履约阶段。'
})

const createForm = reactive({ title: '', customer: '', owner: '周航' })
const createRules = {
  title: [{ required: true, message: '请输入订单名称', trigger: 'blur' }],
  customer: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  owner: [{ required: true, message: '请选择负责人', trigger: 'change' }],
}

function cardsIn(key) {
  return visibleCards.value.filter((card) => card.column === key)
}

function openCard(card) {
  if (!card || !card.id) return
  currentId.value = card.id
  actionFeedback.value = ''
  inspectorOpen.value = true
}

function advanceCurrent() {
  if (!current.value || !nextColumnKey.value) return
  const targetKey = nextColumnKey.value
  current.value.column = targetKey
  current.value.columnLabel = COLUMN_LABEL[targetKey]
  current.value.dwellHours = 0
  current.value.dwell = '刚刚进入'
  actionFeedback.value = `已推进到「${COLUMN_LABEL[targetKey]}」列`
}

function transferCurrent() {
  if (!current.value) return
  const index = OWNER_POOL.indexOf(current.value.owner)
  const nextOwner = OWNER_POOL[(index + 1) % OWNER_POOL.length]
  current.value.owner = nextOwner
  actionFeedback.value = `已转交给负责人 ${nextOwner}`
}

function openCreateDialog() {
  Object.assign(createForm, { title: '', customer: '', owner: '周航' })
  createVisible.value = true
}

let createSeq = 2090
async function createOrder() {
  try {
    await orderFormRef.value?.validate?.()
  } catch {
    return
  }
  const created = {
    id: `SO-${createSeq++}`,
    title: createForm.title.trim(),
    amount: '¥0',
    amountValue: 0,
    priority: 'normal',
    customer: createForm.customer.trim(),
    due: '明天 18:00',
    column: 'todo',
    columnLabel: COLUMN_LABEL.todo,
    dwell: '刚刚进入',
    dwellHours: 0,
    owner: createForm.owner,
    hoursLeft: 32,
  }
  cards.value = [created, ...cards.value]
  createVisible.value = false
  state.value = 'default'
  openCard(created)
}

function exportCards() {
  const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    ['订单编号', '订单名称', '客户', '金额', '负责人', '当前阶段', '交期'].map(escapeCell).join(','),
    ...visibleCards.value.map((card) => [card.id, card.title, card.customer, card.amount, card.owner, card.columnLabel, card.due].map(escapeCell).join(',')),
  ]
  if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = '订单推进看板.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }
}

/** @fill 换成真实请求；本地立即恢复默认视图，保证重试断言稳定 */
async function load() {
  await Promise.resolve()
  state.value = 'default'
}
</script>

<style scoped>
.wb-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.wb-tile__value {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.wb-tile__unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-regular);
}
.wb-tile__meta {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.wb-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.wb-main {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-6);
}
.wb-empty-column {
  margin: 0;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.wb-lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
}
.wb-amount {
  color: var(--eb-text);
  font-size: var(--eb-font-title);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.wb-meta {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  font-size: var(--eb-font-small);
}
.wb-meta dt {
  color: var(--eb-text-muted);
}
.wb-meta dd {
  margin: 0;
  color: var(--eb-text);
}
.wb-feedback {
  margin: var(--eb-space-3) 0 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.wb-final-note {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>
