<!--
  骨架 · 单据详情与审批（workspace-detail）
  主任务：看一条记录做决定 —— 单据正文在左，审批上下文与非模态对照面板在右。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的单据字段与审批接口；嵌入已有应用壳使用。
  不要：把正文套进双框卡片；在 Inspector 分区里画灰底圆角盒；让审批动作离开 Inspector 跑到页头。
-->
<template>
  <!-- recipe: workspace-detail -->
  <!-- primary-audit: 审批唯一强调主操作「通过」位于 Inspector 底部；页头仅返回与面板开关两个次操作 -->
  <eb-data-workspace
    title="订单审批"
    description="采购补货申请单 · 按金额权限执行二级审批"
    :state="state"
    :framed="false"
    inspector-mode="push"
    :inspector-modal="false"
    v-model:inspector-open="inspectorOpen"
    inspector-title="审批上下文"
    inspector-subtitle="提交于 2 天前 · 采购部"
    @retry="load"
  >
    <template #actions>
      <eb-button v-if="state !== 'empty'" @click="goBack">
        <eb-icon name="arrow-left" :size="14" />返回列表
      </eb-button>
      <eb-button :disabled="state !== 'default'" :aria-pressed="inspectorOpen" @click="inspectorOpen = true">
        <eb-icon name="file-list" :size="14" />审批上下文
      </eb-button>
    </template>

    <!-- 四个等高普通 KPI：金额、件数、停留与预算偏差，正好一行 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="单据含税金额" icon="money-cny">
        <div class="sk-tile">
          <span class="sk-tile__value">¥{{ (totalAmount / 10000).toFixed(1) }}<span class="sk-tile__unit">万</span></span>
          <span class="sk-tile__meta">含税 · 分 3 期支付</span>
        </div>
      </eb-widget>
      <eb-widget title="采购件数" icon="archive">
        <div class="sk-tile">
          <span class="sk-tile__value">{{ totalQty }}<span class="sk-tile__unit">件</span></span>
          <span class="sk-tile__meta">共 {{ lines.length }} 个 SKU</span>
        </div>
      </eb-widget>
      <eb-widget title="审批停留" icon="time">
        <div class="sk-tile">
          <span class="sk-tile__value">2<span class="sk-tile__unit">天</span></span>
          <span class="sk-tile__meta">超出部门 SLA 1 天</span>
        </div>
      </eb-widget>
      <eb-widget title="预算偏差" icon="donut-chart">
        <div class="sk-tile">
          <span class="sk-tile__value">+12<span class="sk-tile__unit">%</span></span>
          <span class="sk-tile__meta">超月度额度需二级复核</span>
        </div>
      </eb-widget>
    </template>

    <!-- @fill 正文：无外层描边与底色的文档流，内部靠留白与字重分组；详情态状态 Tag 与 Inspector 同步 -->
    <article class="sk-sheet">
      <header class="sk-sheet__head">
        <h2 class="sk-sheet__title">华南区域补货申请</h2>
        <eb-tag effect="light" :type="statusMeta.type">{{ statusMeta.label }}</eb-tag>
      </header>

      <p v-if="feedback" class="sk-feedback" role="status">{{ feedback }}</p>

      <dl class="sk-sheet__meta">
        <dt>申请部门</dt><dd>采购部</dd>
        <dt>申请人</dt><dd>周航</dd>
        <dt>用途</dt><dd>深圳万象城门店 Q1 补货</dd>
        <dt>期望到货</dt><dd>2026-12-20</dd>
      </dl>

      <h3 class="sk-sheet__subtitle">采购明细</h3>
      <eb-data-table
        :data="lines"
        :columns="lineColumns"
        :show-pagination="false"
        :show-total="false"
        :table-attrs="{ stripe: false }"
      >
        <template #amount="{ row }">
          <span class="sk-num">¥{{ row.amount.toLocaleString('zh-CN') }}</span>
        </template>
      </eb-data-table>
      <div class="sk-total">合计含税 ¥{{ totalAmount.toLocaleString('zh-CN') }}</div>
    </article>

    <template #empty>
      <eb-empty-state icon="file" title="单据不存在" description="它可能已被撤回，或链接已失效。">
        <template #actions><eb-button @click="goBack">返回列表</eb-button></template>
      </eb-empty-state>
    </template>

    <template #inspector>
      <eb-inspector-section :note="decision ? statusHint : '该单金额超出部门月度预算 12%，需要二级审批确认预算来源。'">
        <div class="sk-detail__lead">
          <eb-tag effect="light" :type="statusMeta.type">{{ statusMeta.label }}</eb-tag>
          <span class="sk-detail__amount">¥{{ totalAmount.toLocaleString('zh-CN') }}</span>
        </div>
        <dl class="sk-meta">
          <dt>单据编号</dt><dd>SO-2081</dd>
          <dt>当前节点</dt><dd>{{ currentNodeLabel }}</dd>
        </dl>
      </eb-inspector-section>

      <eb-inspector-section title="流转记录">
        <ol class="sk-flow">
          <li v-for="(step, index) in flowSteps" :key="index" class="sk-flow__item" :class="{ 'is-done': step.done }">
            <span class="sk-flow__dot" aria-hidden="true" />
            <div>
              <strong>{{ step.title }}</strong>
              <small>{{ step.sub }}</small>
            </div>
          </li>
        </ol>
      </eb-inspector-section>
    </template>

    <template #inspector-footer>
      <template v-if="decision">
        <span class="sk-decision">
          {{ decision === 'rejected' ? '已驳回，等待申请人补充材料' : '已通过，等待财务归档' }}
        </span>
        <eb-button link size="small" @click="resetDecision">撤销</eb-button>
      </template>
      <template v-else>
        <eb-popconfirm
          title="确认驳回该申请？驳回后将退回申请人补充材料。"
          confirm-button-text="确认驳回"
          cancel-button-text="再想想"
          @confirm="applyDecision('rejected')"
        >
          <eb-button type="danger">驳回</eb-button>
        </eb-popconfirm>
        <eb-button @click="transferVisible = true">转交</eb-button>
        <eb-popconfirm
          title="确认通过该申请？通过后将进入财务归档。"
          confirm-button-text="确认通过"
          cancel-button-text="再想想"
          @confirm="applyDecision('approved')"
        >
          <eb-button type="primary">通过</eb-button>
        </eb-popconfirm>
      </template>
    </template>
  </eb-data-workspace>

  <eb-dialog v-model="transferVisible" title="转交二级审批" width="440px">
    <eb-form label-width="80px">
      <eb-form-item label="转交人">
        <eb-select v-model="transferTarget" :options="transferOptions" placeholder="请选择转交人" />
      </eb-form-item>
    </eb-form>
    <template #footer>
      <eb-button @click="transferVisible = false">取消</eb-button>
      <eb-button type="primary" @click="confirmTransfer">确认转交</eb-button>
    </template>
  </eb-dialog>
</template>

<script setup>
/**
 * 单据详情骨架。
 * 正文负责「这单是什么」，Inspector 负责「该不该批」；两侧状态标签同源同步。
 * 默认展开非模态对照 Inspector（不铺毛玻璃遮罩、不锁页面滚动），支持外部 initialState 驱动四态。
 */
import { computed, getCurrentInstance, ref, watch } from 'vue'

const props = defineProps({
  /** 外部状态入口：default / loading / empty / error */
  initialState: { type: String, default: 'default' },
})
const emit = defineEmits(['back', 'approve', 'reject', 'transfer'])
const instance = getCurrentInstance()

const VALID_STATES = ['default', 'loading', 'empty', 'error']
const state = ref(VALID_STATES.includes(props.initialState) ? props.initialState : 'default')
const inspectorOpen = ref(props.initialState === 'default')
const decision = ref('')
const feedback = ref('')
const transferVisible = ref(false)
const transferTarget = ref('陈静')
const currentApprover = ref('你')
const transferOptions = [
  { label: '陈静（采购总监）', value: '陈静' },
  { label: '沈知远（财务经理）', value: '沈知远' },
  { label: '林岚（供应链负责人）', value: '林岚' },
]

watch(() => props.initialState, (val) => {
  const next = VALID_STATES.includes(val) ? val : 'default'
  state.value = next
  inspectorOpen.value = next === 'default'
})

const lineColumns = [
  { prop: 'sku', label: 'SKU', width: 110 },
  { prop: 'name', label: '品名', minWidth: 160 },
  { prop: 'qty', label: '数量', align: 'right', width: 100 },
  { prop: 'amount', label: '金额', align: 'right', width: 130 },
]
// @fill 换成真实单据行与单据主信息
const lines = ref([
  { sku: 'SKU-1182', name: '冬季主推款 A', qty: 120, amount: 21600 },
  { sku: 'SKU-1190', name: '配件套装 B', qty: 200, amount: 20400 },
])

const totalAmount = computed(() => lines.value.reduce((sum, line) => sum + line.amount, 0))
const totalQty = computed(() => lines.value.reduce((sum, line) => sum + line.qty, 0))

const statusMeta = computed(() => {
  if (decision.value === 'approved') return { label: '已通过', type: 'success' }
  if (decision.value === 'rejected') return { label: '已驳回', type: 'danger' }
  return { label: '待审批', type: 'warning' }
})
const statusHint = computed(() => (
  decision.value === 'rejected' ? '单据已驳回并通知申请人补充材料，可撤销后重新处理。' : '审批已通过并流转至财务归档，可撤销后重新处理。'
))
const currentNodeLabel = computed(() => {
  if (decision.value === 'approved') return '财务归档'
  if (decision.value === 'rejected') return '退回申请人'
  return currentApprover.value
})

const flowSteps = computed(() => {
  const steps = [
    { title: '周航 提交', sub: '12-12 09:20 · 采购部', done: true },
    { title: '林岚 一级通过', sub: '12-12 14:05 · 库存已核对', done: true },
  ]
  if (transferTarget.value && currentApprover.value !== '你') {
    steps.push({ title: `二级审批已转交给 ${currentApprover.value}`, sub: '刚刚 · 权限同步移交', done: true })
  }
  if (decision.value === 'approved') {
    steps.push({ title: `${currentApprover.value} 二级通过`, sub: '刚刚 · 进入财务归档', done: true })
  } else if (decision.value === 'rejected') {
    steps.push({ title: `${currentApprover.value} 驳回`, sub: '刚刚 · 退回申请人补充材料', done: true })
  } else {
    steps.push({ title: `等待 ${currentApprover.value} 二级审批`, sub: '已等待 2 天', done: false })
  }
  return steps
})

function applyDecision(next) {
  decision.value = next
  emit(next === 'approved' ? 'approve' : 'reject', { id: 'SO-2081' })
}

function resetDecision() {
  decision.value = ''
}

function confirmTransfer() {
  currentApprover.value = transferTarget.value
  transferVisible.value = false
  feedback.value = `已转交给 ${transferTarget.value}`
}

function goBack() {
  emit('back')
  if (!instance?.vnode.props?.onBack) {
    feedback.value = '已记录返回请求；接入应用路由后由宿主接管跳转'
  }
}

/** @fill 换成真实单据请求；本地立即恢复 default 并重新展开对照 Inspector */
async function load() {
  await Promise.resolve()
  decision.value = ''
  state.value = 'default'
  inspectorOpen.value = true
}
</script>

<style scoped>
.sk-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.sk-tile__value {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.sk-tile__unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-regular);
}
.sk-tile__meta {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.sk-sheet {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-6);
}
.sk-sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
}
.sk-sheet__title {
  margin: 0;
  color: var(--eb-text);
  font-size: var(--eb-font-title);
  font-weight: var(--eb-font-weight-semibold);
}
.sk-sheet__subtitle {
  margin: 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
  font-weight: var(--eb-font-weight-semibold);
}
.sk-sheet__meta {
  display: grid;
  grid-template-columns: 80px minmax(0, 1fr) 80px minmax(0, 1fr);
  gap: var(--eb-space-3) var(--eb-space-4);
  margin: 0;
  font-size: var(--eb-font-small);
}
.sk-sheet__meta dt {
  color: var(--eb-text-muted);
}
.sk-sheet__meta dd {
  margin: 0;
  color: var(--eb-text);
}
.sk-feedback {
  margin: 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.sk-num {
  font-variant-numeric: tabular-nums;
}
.sk-total {
  text-align: right;
  color: var(--eb-text);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.sk-detail__lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
}
.sk-detail__amount {
  color: var(--eb-text);
  font-size: var(--eb-font-title);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.sk-meta {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  font-size: var(--eb-font-small);
}
.sk-meta dt {
  color: var(--eb-text-muted);
}
.sk-meta dd {
  margin: 0;
  color: var(--eb-text);
}
.sk-decision {
  margin-right: auto;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.sk-flow {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.sk-flow__item {
  display: flex;
  align-items: flex-start;
  gap: var(--eb-space-2);
  font-size: var(--eb-font-small);
}
.sk-flow__dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  margin-top: var(--eb-space-1);
  border-radius: var(--eb-radius-circle);
  background: var(--eb-border-hover);
}
.sk-flow__item.is-done .sk-flow__dot {
  background: var(--eb-color-primary);
}
.sk-flow__item strong {
  display: block;
  color: var(--eb-text);
  font-weight: var(--eb-font-weight-medium);
}
.sk-flow__item small {
  color: var(--eb-text-muted);
}
</style>
