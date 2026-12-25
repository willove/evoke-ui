<template>
  <div class="od-page">
    <!-- recipe: workspace-list -->
    <!-- primary-audit: 工具栏新建为唯一强调主操作；抽屉门控与对话框主按钮分属各自浮层上下文 -->
    <!-- deviation: data-table | 订单沿用 EbTablePage 一体封装（内部为 DataTable） -->
    <!-- deviation: board | 订单流转在处理抽屉 NEXT STEP 前后对照面板推进，不在列表页并排铺看板 -->
    <!-- deviation: data-workspace | 页面已嵌入 AdminLayout 应用壳，EbTablePage 与右侧抽屉直接组合避免重复套壳 -->
    <!-- deviation: board-card | 看板双视图非订单跟进主路径，改为状态筛选胶囊计数与详情抽屉状态对照 -->

    <div class="od-filter-bar">
      <eb-button
        v-for="opt in filterOptions"
        :key="opt.value"
        size="small"
        :type="activeState === opt.value ? 'primary' : 'default'"
        plain
        class="od-filter-chip"
        :class="{ 'is-active': activeState === opt.value }"
        :data-testid="'od-filter-' + opt.value"
        @click="setFilter(opt.value)"
      >
        {{ opt.label }} {{ opt.count }}
      </eb-button>
    </div>

    <eb-table-page
      :key="`orders-table-${locale}`"
      ref="tablePageRef"
      :title="t('pages.orders')"
      :description="t('orders.desc')"
      :request="request"
      :fields="fields"
      :columns="columns"
      :fit="false"
      :page-sizes="[10, 20, 50]"
      :operations-label="t('list.operations')"
      :operations-width="188"
      :operations-fixed="false"
      @row-click="onRowClick"
    >
      <template #toolbar>
        <eb-button type="primary" size="small" class="orders-create-btn" data-testid="od-create-btn" @click="openCreate">
          <eb-icon name="plus" :size="14" />
          <span>{{ t('orders.create') }}</span>
        </eb-button>
        <eb-dropdown trigger="click" class="od-more-dropdown" @command="onMoreCommand">
          <eb-button size="small" class="od-more-btn">
            <span>{{ t('orders.moreActions') }}</span>
          </eb-button>
          <template #dropdown>
            <eb-dropdown-menu>
              <eb-dropdown-item command="export" icon="download">{{ t('list.export') }}</eb-dropdown-item>
              <eb-dropdown-item command="refresh" icon="refresh">{{ t('orders.refreshData') }}</eb-dropdown-item>
            </eb-dropdown-menu>
          </template>
        </eb-dropdown>
      </template>
      <template #amount="{ row }">
        <span class="num-cell">¥{{ formatAmount(row.amount) }}</span>
      </template>
      <template #state="{ row }">
        <eb-status-tag :value="row.state" :statuses="orderStates" />
      </template>
      <template #operations="{ row }">
        <eb-button
          text
          type="primary"
          size="small"
          class="od-open-btn"
          :data-testid="'od-open-' + row.id"
          @click.stop="openProcessDrawer(row)"
        >
          {{ t('orders.openDrawer') }}
        </eb-button>
        <eb-button text size="small" class="od-edit-btn" @click.stop="openEdit(row)">{{ t('list.edit') }}</eb-button>
        <eb-popconfirm :title="t('list.deleteConfirm')" @confirm="removeRow(row)">
          <eb-button text type="danger" size="small" class="od-del-btn" @click.stop>{{ t('list.delete') }}</eb-button>
        </eb-popconfirm>
      </template>
    </eb-table-page>

    <!-- 订单处理抽屉：当前态 / 目标态 NEXT STEP 对照与发货门控 -->
    <eb-drawer
      v-model="processOpen"
      :title="t('orders.drawerTitle') + ' · ' + (activeOrder ? activeOrder.no : '')"
      :size="500"
      class="od-process-drawer"
      @close="onProcessClose"
    >
      <div v-if="activeOrder" class="od-process-body" data-testid="od-process-drawer">
        <eb-descriptions :column="2" size="small" colon>
          <eb-descriptions-item :label="t('orders.colNo')">{{ activeOrder.no }}</eb-descriptions-item>
          <eb-descriptions-item :label="t('orders.colState')">
            <eb-status-tag :value="activeOrder.state" :statuses="orderStates" />
          </eb-descriptions-item>
          <eb-descriptions-item :label="t('orders.colBuyer')">{{ activeOrder.buyer }}</eb-descriptions-item>
          <eb-descriptions-item :label="t('orders.colAmount')" align="right">
            <span class="od-amount">¥{{ formatAmount(activeOrder.amount) }}</span>
          </eb-descriptions-item>
        </eb-descriptions>

        <div class="od-next-step">
          <div class="od-next-panel od-next-cur">
            <div class="od-panel-label">{{ t('orders.curState') }}</div>
            <div class="od-panel-title">{{ stateLabel(activeOrder.state) }}</div>
            <div v-if="activeOrder.state === 'pending'" class="od-panel-sub">{{ t('orders.curPendingTip') }}</div>
            <p class="od-panel-line" data-testid="od-remind-evidence">
              {{ activeOrder.remindedAt ? t('orders.reminderSentAt') + ' ' + activeOrder.remindedAt : t('orders.noReminderYet') }}
            </p>
            <p class="od-panel-line od-next-hint">{{ curNextText }}</p>
          </div>
          <div class="od-next-panel od-next-target">
            <div class="od-panel-label">{{ t('orders.nextLabel') }}</div>
            <div class="od-panel-title">{{ targetTitle }}</div>
            <p class="od-panel-line">{{ targetSubText }}</p>
          </div>
        </div>

        <div class="od-secondary-actions">
          <eb-button
            size="small"
            class="od-remind-btn"
            data-testid="od-remind-btn"
            :disabled="activeOrder.state === 'shipped'"
            @click="openRemindDialog"
          >
            {{ t('orders.remindAction') }}
          </eb-button>
          <eb-button
            size="small"
            class="od-pay-btn"
            data-testid="od-pay-btn"
            :disabled="activeOrder.state !== 'pending'"
            @click="openPayPreview"
          >
            {{ t('orders.recordPay') }}
          </eb-button>
        </div>
      </div>
      <template #footer>
        <div v-if="activeOrder" class="od-drawer-footer">
          <eb-gate-action
            variant="primary"
            :disabled="activeOrder.state !== 'paid'"
            :disabled-reason="activeOrder.state === 'pending' ? t('orders.gateReason') : undefined"
            class="od-gate-action"
            data-testid="od-gate-action"
            @click="shipOrder"
          >
            {{ activeOrder.state === 'shipped' ? t('orders.shipDone') : t('orders.shipAction') }}
          </eb-gate-action>
        </div>
      </template>
    </eb-drawer>

    <!-- 催款提醒副作用预览弹窗 -->
    <eb-dialog v-model="remindOpen" :title="t('orders.remindTitle')" width="480px">
      <div v-if="activeOrder">
        <eb-segmented v-model="remindChannel" :options="channelOptions" />
        <div class="od-preview-count" data-testid="od-preview-count" role="status">
          {{ remindChannel === 'both' ? t('orders.previewTwo') : t('orders.previewOne') }}
        </div>
        <div v-if="remindChannel !== 'sms'" class="od-msg-preview">
          <div class="od-msg-label">{{ t('orders.emailLabel') }}</div>
          <div class="od-msg-subject">{{ t('orders.emailSubject') + ' ' + activeOrder.no }}</div>
          <p class="od-msg-body">{{ emailBody }}</p>
        </div>
        <div v-if="remindChannel !== 'email'" class="od-msg-preview">
          <div class="od-msg-label">{{ t('orders.smsLabel') }}</div>
          <p class="od-msg-body">{{ smsBody }}</p>
        </div>
        <div class="od-recipient">{{ t('orders.recipientLabel') }}：billing@acme.example</div>
      </div>
      <template #footer>
        <eb-button @click="remindOpen = false">{{ t('list.cancel') }}</eb-button>
        <eb-button type="primary" class="od-send-btn" data-testid="od-send-btn" @click="sendReminder">
          {{ t('orders.sendConfirm') }}
        </eb-button>
      </template>
    </eb-dialog>

    <!-- 回款结果预演弹窗 -->
    <eb-dialog v-model="payOpen" :title="t('orders.payPreviewTitle')" width="480px">
      <div v-if="activeOrder">
        <div class="od-pay-label">{{ t('orders.payAmountNow') }}</div>
        <eb-input-number v-model="payAmount" :min="1" :precision="0" class="od-pay-input" style="width: 100%" />
        <div class="od-pay-proj" data-testid="od-pay-proj">
          <div class="od-proj-row">
            <span>{{ t('orders.payAmountNow') }}</span>
            <span>+ ¥{{ formatAmount(payAmount || 0) }}</span>
          </div>
          <div class="od-proj-row od-proj-total">
            <span>{{ t('orders.projLabel') }}</span>
            <span class="od-proj-num">¥{{ formatAmount(projectedTotal) }}</span>
          </div>
        </div>
        <p class="od-pay-reason">{{ t('orders.payReason') }}</p>
      </div>
      <template #footer>
        <eb-button @click="payOpen = false">{{ t('list.cancel') }}</eb-button>
        <eb-button type="primary" class="od-confirm-pay-btn" data-testid="od-confirm-pay-btn" @click="confirmPay">
          {{ t('orders.confirmPay') }}
        </eb-button>
      </template>
    </eb-dialog>

    <!-- 新建 / 编辑订单表单弹窗 -->
    <eb-dialog v-model="dialogOpen" :title="editingId ? t('orders.editTitle') : t('orders.newTitle')" width="480px">
      <eb-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <eb-form-item :label="t('orders.colBuyer')" prop="buyer">
          <eb-input v-model="form.buyer" class="order-buyer-input" :placeholder="t('orders.buyerPlaceholder')" />
        </eb-form-item>
        <eb-form-item :label="t('orders.amountLabel')" prop="amount">
          <eb-input-number
            v-model="form.amount"
            class="order-amount-input"
            :min="0"
            :precision="0"
            :controls="false"
            :placeholder="t('orders.amountPlaceholder')"
            style="width: 100%"
          />
        </eb-form-item>
        <eb-form-item :label="t('orders.state')" prop="state">
          <eb-select v-model="form.state" :placeholder="t('orders.state')" style="width: 100%">
            <eb-option :label="t('orders.statePending')" value="pending" />
            <eb-option :label="t('orders.statePaid')" value="paid" />
            <eb-option :label="t('orders.stateShipped')" value="shipped" />
          </eb-select>
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="dialogOpen = false">{{ t('list.cancel') }}</eb-button>
        <eb-button type="primary" class="order-submit-btn" @click="submitForm">{{ t('list.save') }}</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSettings } from '../settings'
import { orders, addOrder, updateOrder, removeOrder } from '../data/orders'
import { downloadCsv } from '../utils/csv'

const { t, notify, locale, isZh } = useSettings()
const route = useRoute()
const router = useRouter()
const tablePageRef = ref(null)

const VALID_STATES = ['pending', 'paid', 'shipped']
const initialRouteState = typeof route.query.state === 'string' ? route.query.state : ''
const activeState = ref(VALID_STATES.includes(initialRouteState) ? initialRouteState : 'all')

const fields = computed(() => [
  { prop: 'keyword', label: t('orders.keyword'), placeholder: t('orders.keywordPlaceholder') },
])

const filterOptions = computed(() => [
  { value: 'all', label: t('orders.filterAll'), count: orders.length },
  { value: 'pending', label: t('orders.statePending'), count: orders.filter((o) => o.state === 'pending').length },
  { value: 'paid', label: t('orders.statePaid'), count: orders.filter((o) => o.state === 'paid').length },
  { value: 'shipped', label: t('orders.stateShipped'), count: orders.filter((o) => o.state === 'shipped').length },
])

const columns = computed(() => [
  { prop: 'no', label: t('orders.colNo'), width: 150 },
  { prop: 'buyer', label: t('orders.colBuyer') },
  { prop: 'amount', label: t('orders.colAmount'), align: 'right', sortable: true, slot: 'amount' },
  { prop: 'state', label: t('orders.colState'), slot: 'state', width: 100 },
  { prop: 'time', label: t('orders.colTime'), width: 130 },
])

const orderStates = computed(() => [
  { value: 'paid', label: t('orders.statePaid'), type: 'success' },
  { value: 'pending', label: t('orders.statePending'), type: 'warning' },
  { value: 'shipped', label: t('orders.stateShipped'), type: 'primary' },
])

function formatAmount(value) {
  return Number(value || 0).toLocaleString('en-US')
}

function stateLabel(state) {
  return orderStates.value.find((item) => item.value === state)?.label || state
}

async function request(params) {
  const { page = 1, pageSize = 10, keyword } = params
  const state = (activeState.value !== 'all' ? activeState.value : '') || params.state || ''
  let list = orders
  if (keyword) list = list.filter((o) => o.no.includes(keyword) || o.buyer.includes(keyword))
  if (state) list = list.filter((o) => o.state === state)
  await new Promise((r) => setTimeout(r, 100))
  const start = (page - 1) * pageSize
  return { list: list.slice(start, start + pageSize), total: list.length }
}

function syncStateQuery(value) {
  const nextQuery = { ...route.query }
  if (value && value !== 'all') nextQuery.state = value
  else delete nextQuery.state
  if (String(nextQuery.state ?? '') !== String(route.query.state ?? '')) {
    router.replace({ query: nextQuery })
  }
}

function setFilter(value) {
  activeState.value = value
  syncStateQuery(value)
  tablePageRef.value?.search?.()
}

function onRowClick(row) {
  if (row && row.id != null) openProcessDrawer(row)
}

function onMoreCommand(command) {
  if (command === 'export') exportOrders()
  else if (command === 'refresh') tablePageRef.value?.refresh()
}

// ─── 处理抽屉与状态推进 ───
const processOpen = ref(false)
const activeOrderId = ref(null)
const activeOrder = computed(() => orders.find((item) => item.id === activeOrderId.value) || null)

const curNextText = computed(() => {
  if (!activeOrder.value) return ''
  if (activeOrder.value.state === 'pending') return t('orders.nextWaitPay')
  if (activeOrder.value.state === 'paid') return t('orders.nextReadyShip')
  return t('orders.nextDone')
})

const targetTitle = computed(() => {
  if (!activeOrder.value) return ''
  if (activeOrder.value.state === 'pending') return t('orders.targetReadyTitle')
  if (activeOrder.value.state === 'paid') return t('orders.shipAction')
  return t('orders.targetShippedTip')
})

const targetSubText = computed(() => {
  if (!activeOrder.value) return ''
  if (activeOrder.value.state === 'pending') return t('orders.targetReadyNext')
  if (activeOrder.value.state === 'paid') return `¥${formatAmount(activeOrder.value.amount)} · ${activeOrder.value.plan}`
  return t('orders.nextDone')
})

function openProcessDrawer(row) {
  if (!row) return
  activeOrderId.value = row.id
  processOpen.value = true
}

function clearQueryKeys(keys) {
  const nextQuery = { ...route.query }
  let changed = false
  for (const key of keys) {
    if (key in nextQuery) {
      delete nextQuery[key]
      changed = true
    }
  }
  if (changed) router.replace({ query: nextQuery })
}

function onProcessClose() {
  clearQueryKeys(['openId'])
}

function shipOrder() {
  if (!activeOrder.value || activeOrder.value.state !== 'paid') return
  updateOrder(activeOrder.value.id, { state: 'shipped' })
  notify({ type: 'success', title: t('orders.shipDone') })
  tablePageRef.value?.refresh()
}

// ─── 催款提醒预览与发送 ───
const remindOpen = ref(false)
const remindChannel = ref('both')
const channelOptions = computed(() => [
  { label: t('orders.channelEmail'), value: 'email' },
  { label: t('orders.channelSms'), value: 'sms' },
  { label: t('orders.channelBoth'), value: 'both' },
])

const emailBody = computed(() => {
  const order = activeOrder.value
  if (!order) return ''
  const amount = `¥${formatAmount(order.amount)}`
  return isZh.value
    ? `${order.buyer} 您好，订单 ${order.no}（${amount}）尚未回款，请及时安排付款。`
    : `Hi ${order.buyer}, payment of ${amount} for order ${order.no} is still pending. Please arrange payment soon.`
})

const smsBody = computed(() => {
  const order = activeOrder.value
  if (!order) return ''
  const amount = `¥${formatAmount(order.amount)}`
  return isZh.value
    ? `${order.buyer} 您好：订单 ${order.no} 待回款 ${amount}，请及时处理。`
    : `Order ${order.no} of ${amount} awaits payment. Please complete payment soon.`
})

function openRemindDialog() {
  remindChannel.value = 'both'
  remindOpen.value = true
}

function sendReminder() {
  if (!activeOrder.value) return
  const now = new Date()
  const timeText = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  updateOrder(activeOrder.value.id, { remindedAt: timeText })
  notify({ type: 'success', title: t('orders.remindSent') })
  remindOpen.value = false
}

// ─── 回款结果预演与确认 ───
const payOpen = ref(false)
const payAmount = ref(undefined)
const projectedTotal = computed(() => Number(payAmount.value) || 0)

function openPayPreview() {
  if (!activeOrder.value) return
  payAmount.value = Number(activeOrder.value.amount) || 1
  payOpen.value = true
}

function confirmPay() {
  if (!activeOrder.value || !payAmount.value || payAmount.value < 1) return
  updateOrder(activeOrder.value.id, { state: 'paid' })
  notify({ type: 'success', title: t('orders.recordPayDone') })
  payOpen.value = false
  tablePageRef.value?.refresh()
}

// ─── 新建 / 编辑弹窗 ───
const dialogOpen = ref(false)
const editingId = ref(null)
const formRef = ref(null)
const form = reactive({ buyer: '', amount: undefined, state: 'pending' })

const rules = computed(() => ({
  buyer: [{ required: true, message: t('orders.buyerRequired'), trigger: 'blur' }],
  amount: [
    {
      required: true,
      validator: (rule, value, callback) => {
        if (Number(value) > 0) callback()
        else callback(new Error(t('orders.amountRequired')))
      },
      trigger: 'blur',
    },
  ],
}))

function openCreate() {
  editingId.value = null
  form.buyer = ''
  form.amount = undefined
  form.state = 'pending'
  dialogOpen.value = true
  formRef.value?.clearValidate?.()
}

function openEdit(row) {
  editingId.value = row.id
  form.buyer = row.buyer
  form.amount = row.amount
  form.state = row.state
  dialogOpen.value = true
  formRef.value?.clearValidate?.()
}

watch(dialogOpen, (open) => {
  if (!open) clearQueryKeys(['create'])
})

async function submitForm() {
  try {
    const ok = await formRef.value?.validate()
    if (!ok) return
  } catch {
    return
  }
  if (editingId.value != null) {
    updateOrder(editingId.value, {
      buyer: form.buyer.trim(),
      amount: Number(form.amount),
      state: form.state,
    })
    notify({ type: 'success', title: t('orders.updated') })
  } else {
    addOrder(form)
    notify({ type: 'success', title: t('orders.created') })
  }
  dialogOpen.value = false
  await tablePageRef.value?.search()
}

function removeRow(row) {
  removeOrder(row.id)
  if (activeOrderId.value === row.id) processOpen.value = false
  notify({ type: 'success', title: t('list.deleted') })
  tablePageRef.value?.refresh()
}

function exportOrders() {
  const list = tablePageRef.value?.data || orders
  downloadCsv(
    'orders.csv',
    [t('orders.colNo'), t('orders.colBuyer'), t('orders.colAmount'), t('orders.colState'), t('orders.colTime')],
    list.map((row) => [
      row.no,
      row.buyer,
      row.amount,
      orderStates.value.find((s) => s.value === row.state)?.label || row.state,
      row.time,
    ]),
  )
  notify({ type: 'success', title: t('list.exported') })
}

// ─── 外部路由 query 联动（Dashboard 跳入 openId / create / state） ───
function applyRouteQuery(query) {
  const rawState = typeof query.state === 'string' ? query.state : ''
  const nextState = VALID_STATES.includes(rawState) ? rawState : 'all'
  if (nextState !== activeState.value) {
    activeState.value = nextState
    nextTick(() => tablePageRef.value?.search?.())
  }
  if (query.openId != null && query.openId !== '') {
    const target = orders.find((item) => String(item.id) === String(query.openId))
    if (target && (!processOpen.value || activeOrderId.value !== target.id)) {
      openProcessDrawer(target)
    }
  }
  if (query.create === '1' && !dialogOpen.value) {
    openCreate()
  }
}

onMounted(() => {
  applyRouteQuery(route.query)
})

watch(() => route.query, (query) => {
  applyRouteQuery(query)
})
</script>

<style scoped>
.od-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--eb-space-2);
  margin-bottom: var(--eb-space-3);
}

.od-filter-chip.is-active {
  font-weight: var(--eb-font-weight-semibold);
}

.num-cell {
  font-variant-numeric: tabular-nums;
}

.od-amount {
  font-size: var(--eb-font-title);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  color: var(--eb-text);
}

.od-next-step {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--eb-space-3);
  margin-top: var(--eb-space-4);
}

.od-next-panel {
  padding: var(--eb-space-3);
  border-radius: var(--eb-radius-panel);
}

.od-next-cur {
  background: var(--eb-warning-soft);
}

.od-next-target {
  background: var(--eb-success-soft);
}

.od-panel-label {
  font-size: var(--eb-font-micro);
  color: var(--eb-text-secondary);
}

.od-panel-title {
  margin-top: var(--eb-space-1);
  font-size: var(--eb-font-body);
  font-weight: var(--eb-font-weight-semibold);
  color: var(--eb-text);
}

.od-panel-sub {
  margin-top: var(--eb-space-1);
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}

.od-panel-line {
  margin-top: var(--eb-space-2);
  font-size: var(--eb-font-small);
  line-height: 1.5;
  color: var(--eb-text-secondary);
}

.od-next-hint {
  color: var(--eb-text);
  font-weight: var(--eb-font-weight-medium);
}

.od-secondary-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--eb-space-2);
  margin-top: var(--eb-space-4);
}

.od-drawer-footer {
  display: flex;
  justify-content: flex-end;
  width: 100%;
}

.od-preview-count {
  margin-top: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
  padding: var(--eb-space-2) var(--eb-space-3);
  border-radius: var(--eb-radius-control);
  background: var(--eb-surface-subtle);
  font-size: var(--eb-font-small);
  color: var(--eb-text);
}

.od-msg-preview {
  margin-bottom: var(--eb-space-3);
  padding: var(--eb-space-3);
  border: 1px solid var(--eb-border);
  border-radius: var(--eb-radius-panel);
}

.od-msg-label {
  margin-bottom: var(--eb-space-2);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-semibold);
  color: var(--eb-text-secondary);
}

.od-msg-subject {
  margin-bottom: var(--eb-space-1);
  font-size: var(--eb-font-body);
  font-weight: var(--eb-font-weight-medium);
  color: var(--eb-text);
}

.od-msg-body {
  font-size: var(--eb-font-body);
  line-height: 1.5;
  color: var(--eb-text-secondary);
}

.od-recipient {
  margin-top: var(--eb-space-2);
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}

.od-pay-label {
  margin-bottom: var(--eb-space-2);
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}

.od-pay-proj {
  margin-top: var(--eb-space-3);
  padding: var(--eb-space-3);
  border-radius: var(--eb-radius-panel);
  background: var(--eb-surface-subtle);
}

.od-proj-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-2);
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}

.od-proj-total {
  margin-top: var(--eb-space-2);
  color: var(--eb-text);
  font-weight: var(--eb-font-weight-medium);
}

.od-proj-num {
  font-size: var(--eb-font-number);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  color: var(--eb-text);
}

.od-pay-reason {
  margin-top: var(--eb-space-2);
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
</style>
