<!--
  骨架 · 单据详情（workspace-detail）
  主任务：看一条记录做决定 —— 单据正文在左，审批上下文与动作在右。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的字段与流转。
  不要：把正文摊成一堆等大卡片；在正文里加编辑态；让审批动作离开 Inspector 跑到页头。
-->
<template>
  <!-- recipe: workspace-detail -->
  <!-- primary-audit: 页头只有次操作，强调主操作在 Inspector 底部，正文内不再出现主按钮 -->
  <eb-data-workspace
    title="订单审批"
    description="SO-2081 · 华南区域补货"
    :state="state"
    :framed="true"
    v-model:inspector-open="inspectorOpen"
    :inspector-title="'审批上下文'"
    :inspector-subtitle="'提交于 2 天前 · 采购部'"
    @retry="load"
    @inspector-close="inspectorOpen = false"
  >
    <template #aside>
      <span class="sk-members" aria-label="流转参与人">
        <eb-avatar v-for="name in members" :key="name" :size="28">{{ name }}</eb-avatar>
      </span>
    </template>

    <!-- 详情页的页头不放强调主操作：决定权在右侧审批区 -->
    <template #actions>
      <eb-button><eb-icon name="arrow-left" :size="14" />返回列表</eb-button>
      <eb-button :disabled="state !== 'default'" @click="inspectorOpen = true"><eb-icon name="file-list-3" :size="14" />审批上下文</eb-button>
    </template>

    <template v-if="state === 'default'" #widgets>
      <eb-widget title="单据金额" icon="money-cny-circle">
        <div class="sk-tile">
          <span class="eb-widget__value">4.2<span class="eb-widget__unit">万</span></span>
          <span class="eb-widget__trend">含税 · 分 3 期</span>
        </div>
      </eb-widget>

      <eb-widget title="已停留" icon="time">
        <div class="sk-tile">
          <span class="eb-widget__value">2<span class="eb-widget__unit">天</span></span>
          <span class="eb-widget__trend is-warn">超出 SLA 1 天</span>
        </div>
      </eb-widget>
    </template>

    <!-- @fill 正文：一块表面承托，内部靠留白与字重分组，不用分隔线切块 -->
    <article v-if="state === 'default'" class="sk-sheet">
      <header class="sk-sheet__head">
        <h2 class="sk-sheet__title">华南区域补货申请</h2>
        <eb-tag effect="light" type="warning">待审批</eb-tag>
      </header>

      <dl class="sk-sheet__meta">
        <dt>申请部门</dt><dd>采购部</dd>
        <dt>申请人</dt><dd>周航</dd>
        <dt>用途</dt><dd>深圳万象城门店 Q1 补货</dd>
        <dt>期望到货</dt><dd>2026-12-20</dd>
      </dl>

      <h3 class="sk-sheet__subtitle">明细</h3>
      <!-- 正文里的表格同样走 EbDataTable：键盘与列能力、对齐与数值排版都由组件负责 -->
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
    </article>

    <template #empty>
      <eb-empty-state icon="file" title="单据不存在" description="它可能已被撤回，或链接已失效。">
        <template #actions><eb-button>返回列表</eb-button></template>
      </eb-empty-state>
    </template>

    <!-- @fill 审批上下文：判据在前（金额、超时、风险），动作在底部。
         分段用 EbInspectorSection，间距由它给；不要自己写 grid + gap，那是每个面板都会抄错一遍的东西。 -->
    <template #inspector>
      <eb-inspector-section :note="'该单金额超出部门月度预算 12%，需要二级审批。'">
        <div class="sk-detail__lead">
          <eb-tag effect="light" type="warning">待审批</eb-tag>
          <span class="sk-detail__amount">¥42,000</span>
        </div>
      </eb-inspector-section>

      <eb-inspector-section title="流转记录">
        <ol class="sk-flow">
          <li class="sk-flow__item is-done">
            <span class="sk-flow__dot" aria-hidden="true" />
            <div>
              <strong>周航 提交</strong>
              <small>12-12 09:20 · 采购部</small>
            </div>
          </li>
          <li class="sk-flow__item is-done">
            <span class="sk-flow__dot" aria-hidden="true" />
            <div>
              <strong>林岚 一级通过</strong>
              <small>12-12 14:05 · 备注：库存已核对</small>
            </div>
          </li>
          <li class="sk-flow__item">
            <span class="sk-flow__dot" aria-hidden="true" />
            <div>
              <strong>等待你二级审批</strong>
              <small>已等待 2 天</small>
            </div>
          </li>
        </ol>
      </eb-inspector-section>
    </template>

    <template #inspector-footer>
      <span v-if="decision" class="sk-decision">
        {{ decision === 'rejected' ? '已驳回，等待申请人补充材料' : '已通过，等待财务归档' }}
      </span>
      <template v-else>
        <eb-popconfirm
          title="确认驳回该申请？驳回后将退回申请人补充材料。"
          confirm-button-text="确认驳回"
          cancel-button-text="再想想"
          @confirm="decision = 'rejected'"
        >
          <eb-button type="danger">驳回</eb-button>
        </eb-popconfirm>
        <eb-button>转交</eb-button>
        <eb-popconfirm
          title="确认通过该申请？通过后将进入财务归档。"
          confirm-button-text="确认通过"
          cancel-button-text="再想想"
          @confirm="decision = 'approved'"
        >
          <eb-button type="primary">通过</eb-button>
        </eb-popconfirm>
      </template>
    </template>
  </eb-data-workspace>
</template>

<script setup>
/**
 * 单据详情骨架。
 * 正文负责「这单是什么」，Inspector 负责「该不该批」，两边不重复。
 */
import { ref } from 'vue'

const props = defineProps({
  /** 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变 */
  initialState: { type: String, default: 'default' },
})

const state = ref(props.initialState)
// 只有默认态展开审批上下文；加载/空/错误态不打开 Inspector
const inspectorOpen = ref(props.initialState === 'default')
const decision = ref('')
const members = ref(['周', '林', '陈'])

const lineColumns = [
  { prop: 'sku', label: 'SKU' },
  { prop: 'name', label: '品名' },
  { prop: 'qty', label: '数量' },
  { prop: 'amount', label: '金额' },
]
// @fill 换成真实单据行
const lines = ref([
  { sku: 'SKU-1182', name: '冬季主推款 A', qty: 120, amount: 21600 },
  { sku: 'SKU-1190', name: '配件套装 B', qty: 200, amount: 20400 },
])

/** @fill 换成真实请求；三态由请求结果决定 */
async function load() {
  state.value = 'loading'
  state.value = 'default'
  // catch 分支 → state.value = 'error'；单据不存在或已撤回 → state.value = 'empty'
}
</script>

<style scoped>
.sk-members {
  display: inline-flex;
  gap: var(--eb-space-1);
}
.sk-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}
.sk-sheet {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-6);
  padding: var(--eb-space-6);
  border: 1px solid var(--eb-border);
  border-radius: var(--eb-radius-panel);
  background: var(--eb-surface);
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
  font-weight: 500;
}
.sk-sheet__subtitle {
  margin: 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
  font-weight: 500;
}
.sk-sheet__meta {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr) 88px minmax(0, 1fr);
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
.sk-num {
  font-variant-numeric: tabular-nums;
}
.sk-detail__lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
}
.sk-detail__amount {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-variant-numeric: tabular-nums;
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
  border-radius: 50%;
  background: var(--eb-border-hover);
}
.sk-flow__item.is-done .sk-flow__dot {
  background: var(--eb-success);
}
.sk-flow__item strong {
  display: block;
  color: var(--eb-text);
  font-weight: 500;
}
.sk-flow__item small {
  color: var(--eb-text-muted);
}
</style>
