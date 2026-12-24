<template>
  <div class="page">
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
      :operations-width="136"
      :operations-fixed="false"
    >
      <template #toolbar>
        <eb-button type="primary" size="small" class="orders-create-btn" @click="openCreate">
          <eb-icon name="plus" :size="14" />
          <span>{{ t('orders.create') }}</span>
        </eb-button>
        <eb-button size="small" class="orders-export-btn" @click="exportOrders">
          <eb-icon name="download" :size="14" />
          <span>{{ t('list.export') }}</span>
        </eb-button>
      </template>
      <template #amount="{ row }">
        <span class="num-cell">¥{{ Number(row.amount).toLocaleString('en-US') }}</span>
      </template>
      <template #state="{ row }">
        <eb-status-tag :value="row.state" :statuses="orderStates" />
      </template>
      <template #operations="{ row }">
        <eb-button text type="primary" size="small" @click="openEdit(row)">{{ t('list.edit') }}</eb-button>
        <eb-popconfirm :title="t('list.deleteConfirm')" @confirm="removeRow(row)">
          <eb-button text type="danger" size="small">{{ t('list.delete') }}</eb-button>
        </eb-popconfirm>
      </template>
    </eb-table-page>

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
import { computed, reactive, ref } from 'vue'
import { useSettings } from '../settings'
import { orders, addOrder, updateOrder, removeOrder } from '../data/orders'
import { downloadCsv } from '../utils/csv'

const { t, notify, locale } = useSettings()
const tablePageRef = ref(null)

const fields = computed(() => [
  { prop: 'keyword', label: t('orders.keyword'), placeholder: t('orders.keywordPlaceholder') },
  {
    prop: 'state',
    label: t('orders.state'),
    type: 'select',
    options: [
      { label: t('orders.statePaid'), value: 'paid' },
      { label: t('orders.statePending'), value: 'pending' },
      { label: t('orders.stateShipped'), value: 'shipped' },
    ],
  },
])

const columns = computed(() => [
  { prop: 'no', label: t('orders.colNo'), width: 150 },
  { prop: 'buyer', label: t('orders.colBuyer') },
  { prop: 'amount', label: t('orders.colAmount'), align: 'right', sortable: true, slot: 'amount' },
  { prop: 'state', label: t('orders.colState'), slot: 'state' },
  { prop: 'time', label: t('orders.colTime'), width: 140 },
])

const orderStates = computed(() => [
  { value: 'paid', label: t('orders.statePaid'), type: 'success' },
  { value: 'pending', label: t('orders.statePending'), type: 'warning' },
  { value: 'shipped', label: t('orders.stateShipped'), type: 'primary' },
])

async function request(params) {
  const { page = 1, pageSize = 10, keyword, state } = params
  let list = orders
  if (keyword) list = list.filter((o) => o.no.includes(keyword) || o.buyer.includes(keyword))
  if (state) list = list.filter((o) => o.state === state)
  await new Promise((r) => setTimeout(r, 100))
  const start = (page - 1) * pageSize
  return { list: list.slice(start, start + pageSize), total: list.length }
}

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
</script>

<style scoped>
.num-cell {
  font-variant-numeric: tabular-nums;
}
</style>
