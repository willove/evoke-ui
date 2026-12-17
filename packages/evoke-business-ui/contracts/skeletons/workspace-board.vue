<!--
  骨架 · 看板工作台（workspace-board）
  主任务：一屏看状态流转，按列推进卡片 —— 谁在等、谁卡住、接下来推哪张。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的列定义与卡片字段。
  不要：在列里放非卡片内容；把拖拽与数据逻辑写进骨架；窄容器下压扁卡片。
-->
<template>
  <!-- recipe: workspace-board -->
  <!-- primary-audit: 页头的导出声、空态的新建、Inspector 的推进分属三个上下文，不会同屏 -->
  <eb-data-workspace
    title="订单推进"
    description="本周新增 24 单 · 待处理 9 单"
    :state="state"
    v-model:inspector-open="inspectorOpen"
    :selection-count="selection.length"
    :inspector-title="current?.title || ''"
    :inspector-subtitle="current ? `${current.id} · ${current.columnLabel}` : ''"
    @retry="load"
    @clear-selection="selection = []"
    @inspector-close="currentId = ''"
  >
    <template #aside>
      <span class="sk-members" aria-label="协作成员">
        <eb-avatar v-for="name in members" :key="name" :size="28">{{ name }}</eb-avatar>
      </span>
    </template>

    <!-- 强调主操作经应用壳的 topbar-primary 传入（usePageActions），工作区页头只放次操作 -->
    <template #actions>
      <eb-button><eb-icon name="download" :size="14" />导出</eb-button>
    </template>

    <!-- 看板只需要两块：总量与卡点。看板本身已承担分布，不必再堆三块同构数值 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="在途订单" icon="route">
        <div class="sk-tile">
          <span class="eb-widget__value">24<span class="eb-widget__unit">单</span></span>
          <span class="eb-widget__trend">本周新增 8 单</span>
        </div>
      </eb-widget>

      <eb-widget class="is-wide" title="各列停留时长" icon="hourglass" flush>
        <eb-chart :options="dwellOptions" height="100%" />
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="view" :options="viewOptions" aria-label="切换看板与表格视图" />
    </template>

    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="ownerFilter" :options="ownerOptions" size="small" aria-label="按负责人筛选" />
      <span class="sk-count">{{ visibleCount }} 张卡片</span>
    </template>

    <!-- @fill 列定义：tone 只取 neutral / primary / success / warning / danger，同屏彩色不超过三种 -->
    <eb-board v-if="cards.length" :columns="columns" :column-action="true">
      <template #column-header="{ column }">
        <eb-icon class="eb-board__column-icon" :class="`is-${column.tone}`" :name="column.icon" :size="16" />
        <h2 class="eb-board__column-title">{{ column.label }}</h2>
        <span class="eb-board__column-count">{{ cardsIn(column.key).length }}</span>
      </template>

      <template #default="{ column }">
        <eb-board-card
          v-for="card in cardsIn(column.key)"
          :key="card.id"
          :id="card.id"
          :title="card.title"
          :aside="card.amount"
          :priority="card.priority"
          :parent="card.customer"
          :date="card.due"
          :selected="card.id === currentId"
          @click="openCard(card)"
        />
        <!-- 空列留一句说明，不留空盒子 -->
        <div v-if="!cardsIn(column.key).length" class="eb-board__empty">暂无{{ column.label }}订单</div>
      </template>
    </eb-board>

    <eb-empty-state
      v-else
      icon="inbox"
      title="还没有在途订单"
      description="新建一单，或把暂停的订单恢复回流程。"
    >
      <template #actions><eb-button type="primary">新建订单</eb-button></template>
    </eb-empty-state>

    <template #empty>
      <eb-empty-state icon="inbox" title="还没有订单" description="创建第一条订单后，卡片会按状态分列。">
        <template #actions><eb-button type="primary">新建订单</eb-button></template>
      </eb-empty-state>
    </template>

    <!-- @fill 卡片上下文：判据（为什么卡住）在前，字段在后，一屏内给出「现在能不能推」。
         note 承载判据，不用彩色提示块——面板里再套一个底色块就是框里套框。 -->
    <template #inspector>
      <eb-inspector-section v-if="current" :note="'该单已停留超过 24 小时，建议先确认库存再推进。'">
        <div class="sk-detail__lead">
          <eb-tag effect="light" :type="current.priority === 'urgent' ? 'danger' : 'info'">
            {{ current.priority === 'urgent' ? '紧急' : '常规' }}
          </eb-tag>
          <span class="sk-detail__amount">{{ current.amount }}</span>
        </div>
        <dl class="sk-detail__meta">
          <dt>客户</dt><dd>{{ current.customer }}</dd>
          <dt>当前列</dt><dd>{{ current.columnLabel }}</dd>
          <dt>停留</dt><dd>{{ current.dwell }}</dd>
          <dt>负责人</dt><dd>{{ current.owner }}</dd>
        </dl>
      </eb-inspector-section>
    </template>

    <template #inspector-footer>
      <template v-if="current">
        <eb-button>转交</eb-button>
        <eb-button type="primary">推进到下一列</eb-button>
      </template>
    </template>
  </eb-data-workspace>
</template>

<script setup>
/**
 * 看板工作台骨架。
 * 列定义与卡片数据分开：列是结构（稳定），卡片是数据（随时变）。
 */
import { computed, ref } from 'vue'

const props = defineProps({
  /** 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变 */
  initialState: { type: String, default: 'default' },
})

const state = ref(props.initialState)
const view = ref('board')
const ownerFilter = ref('all')
const selection = ref([])
const currentId = ref('')
const inspectorOpen = ref(false)
const members = ref(['林', '周', '陈'])
const dwellOptions = ref({
  type: 'bar',
  labels: ['待确认', '备货', '发货', '签收'],
  series: [{ name: '平均停留（小时）', data: [6, 18, 9, 3] }],
  tooltip: { show: true, trigger: 'hover' },
})

// @fill 列定义；key 与卡片 status 对齐
const columns = ref([
  { key: 'todo', label: '待确认', icon: 'checkbox-blank-circle', tone: 'neutral' },
  { key: 'stock', label: '备货中', icon: 'archive', tone: 'primary' },
  { key: 'ship', label: '已发货', icon: 'truck', tone: 'success' },
])

// @fill 换成真实数据源；不要在这个文件里发请求
const cards = ref([
  { id: 'SO-2081', title: '华南区域补货', amount: '¥42,000', priority: 'urgent', customer: '深圳万象城', due: '今天 18:00', column: 'stock', columnLabel: '备货中', dwell: '1 天 6 小时', owner: '周航' },
  { id: 'SO-2082', title: '门店陈列物料', amount: '¥8,600', priority: 'normal', customer: '广州天河店', due: '明天', column: 'todo', columnLabel: '待确认', dwell: '3 小时', owner: '林岚' },
])

const viewOptions = [
  { label: '看板', value: 'board' },
  { label: '表格', value: 'table' },
]
const ownerOptions = [
  { label: '全部', value: 'all' },
  { label: '我的', value: 'mine' },
]

const cardsIn = (key) => cards.value.filter((card) => card.column === key)
const visibleCount = computed(() => cards.value.length)
const current = computed(() => cards.value.find((card) => card.id === currentId.value) || null)

function openCard(card) {
  currentId.value = card.id
  inspectorOpen.value = true
}

/** @fill 换成真实请求；三态由请求结果决定 */
async function load() {
  state.value = 'loading'
  state.value = 'default'
  // catch 分支 → state.value = 'error'；没有任何卡片 → state.value = 'empty'
}
</script>

<style scoped>
.sk-members {
  display: inline-flex;
  gap: var(--eb-space-1);
}
.sk-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.sk-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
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
.sk-detail__meta {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  padding: var(--eb-space-3);
  border-radius: var(--eb-radius-control);
  background: var(--eb-surface-subtle);
  font-size: var(--eb-font-small);
}
.sk-detail__meta dt {
  color: var(--eb-text-muted);
}
.sk-detail__meta dd {
  margin: 0;
  color: var(--eb-text);
}
</style>
