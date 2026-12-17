<!--
  骨架 · 订单审批工作台（order-approval）
  主任务：进入工作台 → 看挂件掌握全局 → 在审批阶段看板里找到待处理订单 → 看 Inspector 上下文 → 通过或退回。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的订单、阶段与文案，不要重写整页结构。
  不要：把阶段写成无流转含义的列；在页头放第二个强调主操作；卡片里再套卡片。
-->
<template>
  <!-- recipe: order-approval -->
  <eb-app-shell
    title="订单审批"
    :state="state"
    @retry="load"
  >
    <template #menu>
      <div class="oa-nav">
        <span class="oa-nav__label">审批中心</span>
        <div class="oa-nav__item">待我审批</div>
        <div class="oa-nav__item">我已处理</div>
        <div class="oa-nav__item">全部订单</div>
      </div>
    </template>

    <template #topbar-primary>
      <eb-button type="primary" @click="createVisible = true">
        <eb-icon name="plus" :size="14" />新建订单
      </eb-button>
    </template>

    <eb-data-workspace
      title="订单审批"
      description="待我审批 9 单 · 今日已处理 14 单"
      :state="state"
      v-model:inspector-open="inspectorOpen"
      :selection-count="selection.length"
      :inspector-title="current?.title || ''"
      :inspector-subtitle="current ? `${current.id} · ${current.customer}` : ''"
      :framed="true"
      @retry="load"
      @clear-selection="selection = []"
      @inspector-close="currentId = ''"
    >
      <template #aside>
        <span class="oa-members" aria-label="协作成员">
          <eb-avatar v-for="name in members" :key="name" :size="28">{{ name }}</eb-avatar>
        </span>
      </template>

      <!-- 强调主操作在应用壳 topbar-primary，工作区页头只放次操作 -->
      <template #actions>
        <eb-button @click="refresh">
          <eb-icon name="refresh-right" :size="14" />刷新
        </eb-button>
      </template>

      <template v-if="state === 'default'" #widgets>
        <eb-widget title="待我审批" icon="inbox">
          <div class="oa-tile">
            <span class="eb-widget__value">{{ orders.length }}<span class="eb-widget__unit">单</span></span>
            <span class="eb-widget__trend">其中紧急 {{ urgentCount }} 单</span>
          </div>
        </eb-widget>

        <eb-widget class="is-wide" title="近两周提交与通过" icon="line-chart" flush>
          <eb-chart :options="trendOptions" height="100%" />
        </eb-widget>
      </template>

      <template v-if="state === 'default'" #views>
        <eb-segmented v-model="view" :options="viewOptions" aria-label="切换看板与表格视图" />
      </template>

      <template v-if="state === 'default'" #views-actions>
        <span class="oa-count">{{ visibleOrders.length }} 单 · 按提交时间排序</span>
      </template>

      <!-- @fill 阶段列：key 与订单 status 对齐；同屏彩色不超过三种 -->
      <eb-board v-if="state === 'default' && visibleOrders.length" :columns="columns" :column-action="true">
        <template #column-header="{ column }">
          <eb-icon class="eb-board__column-icon" :class="`is-${column.tone}`" :name="column.icon" :size="16" />
          <h2 class="eb-board__column-title">{{ column.label }}</h2>
          <span class="eb-board__column-count">{{ ordersIn(column.key).length }}</span>
        </template>

        <template #default="{ column }">
          <eb-board-card
            v-for="order in ordersIn(column.key)"
            :key="order.id"
            :id="order.id"
            :title="order.title"
            :aside="order.amount"
            :priority="order.priority"
            :parent="order.customer"
            :date="order.due"
            :selected="order.id === currentId"
            @click="selectOrder(order)"
          />
          <div v-if="!ordersIn(column.key).length" class="eb-board__empty">暂无{{ column.label }}订单</div>
        </template>
      </eb-board>

      <eb-empty-state
        v-else-if="state === 'default'"
        icon="inbox"
        title="当前筛选下没有待审批订单"
        description="切换视图或清空筛选，查看其他阶段的订单。"
      >
        <template #actions><eb-button @click="clearFilter">查看全部订单</eb-button></template>
      </eb-empty-state>

      <template #empty>
        <eb-empty-state icon="inbox" title="还没有订单" description="创建第一条订单后，它会按审批阶段进入看板。">
          <template #actions><eb-button @click="createVisible = true">新建订单</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- @fill 审批上下文：判据与风险在前，字段在后，一屏内给出「现在能不能批」 -->
      <template #inspector>
        <eb-inspector-section v-if="current" :note="current.risk">
          <div class="oa-lead">
            <eb-tag effect="light" :type="current.priority === 'urgent' ? 'danger' : 'info'">
              {{ current.priority === 'urgent' ? '紧急' : '常规' }}
            </eb-tag>
            <span class="oa-amount">{{ current.amount }}</span>
          </div>
          <dl class="oa-meta">
            <dt>客户</dt><dd>{{ current.customer }}</dd>
            <dt>当前阶段</dt><dd>{{ current.stageLabel }}</dd>
            <dt>负责人</dt><dd>{{ current.owner }}</dd>
            <dt>期望完成</dt><dd>{{ current.due }}</dd>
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
              :title="`确认通过 ${current.id}？通过后将通知财务归档。`"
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
  </eb-app-shell>

  <!-- @fill 新建订单：字段按实际接入补充，骨架只演示最小创建闭环 -->
  <eb-dialog v-model="createVisible" title="新建订单" width="440px">
    <div class="oa-create">
      <div class="oa-create__field">
        <span class="oa-create__label">客户名称</span>
        <eb-input v-model="createForm.customer" placeholder="例如：云杉科技" />
      </div>
      <div class="oa-create__field">
        <span class="oa-create__label">订单金额</span>
        <eb-input v-model="createForm.amount" placeholder="例如：¥12,000" />
      </div>
    </div>
    <template #footer>
      <eb-button @click="createVisible = false">取消</eb-button>
      <eb-button type="primary" :disabled="!canCreate" @click="createOrder">创建订单</eb-button>
    </template>
  </eb-dialog>
</template>

<script setup>
/**
 * 订单审批工作台骨架。
 * 阶段列是结构（稳定），订单是数据（随时变）；Inspector 负责单笔审批判据。
 */
import { computed, reactive, ref } from 'vue'

const props = defineProps({
  /**
   * 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变。
   * selected 表示默认选中首单并展开 Inspector。
   */
  initialState: { type: String, default: 'default' },
})

const state = ref(props.initialState === 'selected' ? 'default' : props.initialState)
const view = ref('board')
const selection = ref([])
const currentId = ref('')
const inspectorOpen = ref(false)
const createVisible = ref(false)
const createForm = reactive({ customer: '', amount: '' })
const members = ref(['林', '周', '陈'])

const trendOptions = ref({
  type: 'line',
  labels: ['周一', '周二', '周三', '周四', '周五'],
  series: [
    { name: '提交', data: [18, 22, 19, 26, 24] },
    { name: '通过', data: [15, 19, 20, 22, 23] },
  ],
  legend: { show: true, position: 'top' },
  tooltip: { show: true, trigger: 'hover' },
})

// @fill 阶段列；key 与订单 status 对齐
const columns = [
  { key: 'todo', label: '待审批', icon: 'inbox', tone: 'neutral' },
  { key: 'review', label: '复核中', icon: 'eye', tone: 'primary' },
  { key: 'done', label: '已通过', icon: 'check', tone: 'success' },
]

// @fill 换成真实数据源；不要在这个文件里发请求
const orders = ref([
  { id: 'SO-2081', title: '华南区域补货', customer: '深圳万象城', amount: '¥42,000', priority: 'urgent', status: 'todo', stageLabel: '待审批', owner: '周航', due: '今天 18:00', risk: '该单金额超出部门月度预算 12%，需要二级审批。' },
  { id: 'SO-2082', title: '门店陈列物料', customer: '广州天河店', amount: '¥8,600', priority: 'normal', status: 'review', stageLabel: '复核中', owner: '林岚', due: '明天 12:00', risk: '库存已核对，等待复核人确认交期。' },
  { id: 'SO-2083', title: '冬季主推款补货', customer: '南宁朝阳店', amount: '¥21,500', priority: 'normal', status: 'done', stageLabel: '已通过', owner: '陈一', due: '已通过', risk: '已通过审批，等待仓库发货。' },
])

const viewOptions = [
  { label: '看板', value: 'board' },
  { label: '表格', value: 'table' },
]

const visibleOrders = computed(() => orders.value)
const urgentCount = computed(() => orders.value.filter((order) => order.priority === 'urgent').length)
const current = computed(() => orders.value.find((order) => order.id === currentId.value) || null)
const ordersIn = (key) => orders.value.filter((order) => order.status === key)
const canCreate = computed(() => createForm.customer.trim().length > 0 && createForm.amount.trim().length > 0)

// selected 初始态：默认选中首单并展开审批上下文
if (props.initialState === 'selected' && orders.value.length) {
  currentId.value = orders.value[0].id
  inspectorOpen.value = true
}

function selectOrder(order) {
  currentId.value = order.id
  inspectorOpen.value = true
}

const STAGE_FLOW = { todo: 'review', review: 'done' }
const STAGE_LABEL = { todo: '待审批', review: '复核中', done: '已通过' }
const STAGE_RISK = {
  todo: '待审批：请核对金额与库存后再推进。',
  review: '库存已核对，等待复核人确认交期。',
  done: '已通过审批，等待仓库发货。',
}

/** @fill 换成真实审批请求；成功后同步卡片所在列与列计数 */
function approveOrder(order) {
  if (!order || order.status === 'done') return
  order.status = STAGE_FLOW[order.status] || 'done'
  order.stageLabel = STAGE_LABEL[order.status]
  order.risk = STAGE_RISK[order.status]
}

/** @fill 换成真实退回请求；退回后回到待审批列并写明原因 */
function rejectOrder(order) {
  if (!order) return
  order.status = 'todo'
  order.stageLabel = STAGE_LABEL.todo
  order.risk = '已退回，等待负责人补充材料。'
}

let nextOrderNumber = 2084
/** @fill 换成真实创建请求；创建成功进入待审批列并打开 Inspector */
function createOrder() {
  if (!canCreate.value) return
  const order = {
    id: `SO-${nextOrderNumber++}`,
    title: `${createForm.customer.trim()} 新订单`,
    customer: createForm.customer.trim(),
    amount: createForm.amount.trim(),
    priority: 'normal',
    status: 'todo',
    stageLabel: STAGE_LABEL.todo,
    owner: '周航',
    due: '今天 18:00',
    risk: STAGE_RISK.todo,
  }
  orders.value = [order, ...orders.value]
  state.value = 'default'
  createVisible.value = false
  createForm.customer = ''
  createForm.amount = ''
  selectOrder(order)
}

function clearFilter() {
  view.value = 'board'
}

function refresh() {
  load()
}

/** @fill 换成真实请求；三态由请求结果决定 */
async function load() {
  state.value = 'loading'
  state.value = 'default'
  // catch 分支 → state.value = 'error'；没有任何订单 → state.value = 'empty'
}
</script>

<style scoped>
.oa-nav {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
  padding: var(--eb-space-3);
}
.oa-nav__label {
  padding: var(--eb-space-1) var(--eb-space-2);
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.oa-nav__item {
  padding: var(--eb-space-2) var(--eb-space-3);
  color: var(--eb-text);
  font-size: var(--eb-font-small);
  border-radius: var(--eb-radius-control);
}
.oa-members {
  display: inline-flex;
  gap: var(--eb-space-1);
}
.oa-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}
.oa-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.oa-lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
}
.oa-amount {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-variant-numeric: tabular-nums;
}
.oa-meta {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  padding: var(--eb-space-3);
  border-radius: var(--eb-radius-control);
  background: var(--eb-surface-subtle);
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
  margin-right: auto;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.oa-create {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
}
.oa-create__field {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}
.oa-create__label {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>
