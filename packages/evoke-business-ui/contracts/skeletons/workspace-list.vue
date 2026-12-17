<!--
  骨架 · 列表工作台（workspace-list）
  主任务：一屏管多条记录 —— 看汇总、筛、批量改、点开看详情。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的字段与数据。
  不要：在骨架里写请求；把列表摊成一堆等大卡片；同一屏出现第二个强调主按钮。
-->
<template>
  <!-- recipe: workspace-list -->
  <!-- primary-audit: 页头的导出声、选择态的批量启用、空态的新建、Inspector 的编辑分属四个上下文，不会同屏 -->
  <eb-data-workspace
    title="会员台账"
    description="共 128 位会员 · 待审核 6 位"
    :state="state"
    :framed="view === 'table'"
    v-model:inspector-open="inspectorOpen"
    :selection-count="selection.length"
    :inspector-title="current?.name || ''"
    :inspector-subtitle="current ? `编号 ${current.id}` : ''"
    @retry="load"
    @clear-selection="selection = []"
    @inspector-close="currentId = ''"
  >
    <!-- 页头右侧：协作成员或状态摘要，不放操作按钮 -->
    <template #aside>
      <span class="sk-members" aria-label="协作成员">
        <eb-avatar v-for="name in members" :key="name" :size="28">{{ name }}</eb-avatar>
      </span>
    </template>

    <!-- 强调主操作经应用壳的 topbar-primary 传入（usePageActions），工作区页头只放次操作 -->
    <template #actions>
      <eb-button><eb-icon name="download" :size="14" />导出</eb-button>
    </template>

    <!-- 挂件行：三块数值等宽，图表挂件加 .is-wide 占两格；版式要有差别，别只换数字 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="会员总数" icon="team">
        <div class="sk-tile">
          <span class="eb-widget__value">128<span class="eb-widget__unit">人</span></span>
          <span class="eb-widget__trend">已启用 96 · 待审核 6</span>
        </div>
      </eb-widget>

      <eb-widget title="储值余额合计" icon="wallet">
        <div class="sk-tile">
          <span class="eb-widget__value">86.4<span class="eb-widget__unit">万</span></span>
          <span class="eb-widget__trend">人均 ¥6,750</span>
        </div>
      </eb-widget>

      <eb-widget title="待审核" icon="time">
        <div class="sk-tile">
          <span class="eb-widget__value">6<span class="eb-widget__unit">人</span></span>
          <span class="eb-widget__trend is-warn">最早提交 2 天前</span>
        </div>
      </eb-widget>

      <!-- @fill 图表挂件：选项交给 EbChart，不要在页面里写 color / gridColor -->
      <eb-widget class="is-wide" title="近 7 天新增" icon="line-chart" flush>
        <eb-chart :options="chartOptions" height="100%" />
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="view" :options="viewOptions" aria-label="切换列表与看板视图" />
    </template>

    <!-- 渐进披露：列设置、筛选这类低频入口收在工具位，不平铺在页面上 -->
    <template v-if="state === 'default'" #views-actions>
      <eb-popover trigger="click" placement="bottom-end" :width="216" title="显示列">
        <button class="sk-action" type="button"><eb-icon name="table" :size="16" /><span>列</span></button>
        <template #content>
          <eb-checkbox-group v-model="visibleColumns" class="sk-choice" aria-label="显示的表格列">
            <eb-checkbox v-for="col in allColumns" :key="col.prop" :label="col.prop">{{ col.label }}</eb-checkbox>
          </eb-checkbox-group>
        </template>
      </eb-popover>
    </template>

    <!-- 当前视图内的高频筛选，最多一组 -->
    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="statusFilter" :options="statusOptions" size="small" aria-label="按状态筛选" />
      <span class="sk-count">共 {{ total }} 条</span>
    </template>

    <!-- 勾选后浮现在视图行下方，不压内容 -->
    <template #selection-actions>
      <eb-button size="small" type="primary">批量启用</eb-button>
      <eb-button size="small" type="danger">批量删除</eb-button>
    </template>

    <!-- @fill 主内容：表格用 EbDataTable 才拿得到键盘与列能力，不写原生 table -->
    <eb-data-table
      v-if="rows.length"
      :data="rows"
      :columns="displayedColumns"
      :total="total"
      :page="page"
      :page-size="pageSize"
      selectable
      :show-total="false"
      :operations-width="68"
      :table-attrs="{ highlightCurrentRow: true, stripe: false }"
      @row-click="openRow"
      @selection-change="selection = $event"
    >
      <template #name="{ row }">
        <span class="sk-name">{{ row.name }}</span>
      </template>
      <template #status="{ row }">
        <eb-tag effect="light" :type="row.status === 'pending' ? 'warning' : 'success'">{{ row.statusLabel }}</eb-tag>
      </template>
      <template #operations="{ row }">
        <eb-button link size="small" @click.stop="openRow(row)">详情</eb-button>
      </template>
    </eb-data-table>

    <!-- 筛选后无结果：和「一条都没有」是两个空态，前者要给清除筛选的出口 -->
    <eb-empty-state
      v-else
      icon="search"
      title="没有匹配的记录"
      description="尝试清空关键词或切换状态筛选。"
    >
      <template #actions><eb-button @click="clearFilter">清除筛选</eb-button></template>
    </eb-empty-state>

    <template #empty>
      <eb-empty-state icon="team" title="还没有会员记录" description="创建第一条，或从已有台账导入。">
        <template #actions>
          <eb-button>导入台账</eb-button>
          <eb-button type="primary">新建会员</eb-button>
        </template>
      </eb-empty-state>
    </template>

    <!-- @fill 右侧浮层详情：一段只用一段，纵向节奏由面板正文给，不自己写 gap -->
    <template #inspector>
      <eb-inspector-section v-if="current">
        <div class="sk-detail__lead">
          <eb-tag effect="light" :type="current.pending ? 'warning' : 'success'">{{ current.statusLabel }}</eb-tag>
          <span class="sk-detail__amount">¥{{ current.balance.toLocaleString('zh-CN') }}</span>
        </div>
        <dl class="sk-detail__meta">
          <dt>手机号</dt><dd>{{ current.phone }}</dd>
          <dt>归属部门</dt><dd>{{ current.dept }}</dd>
          <dt>负责人</dt><dd>{{ current.owner }}</dd>
        </dl>
      </eb-inspector-section>
    </template>

    <template #inspector-footer>
      <template v-if="current">
        <eb-button type="danger">删除</eb-button>
        <eb-button type="primary">编辑档案</eb-button>
      </template>
    </template>
  </eb-data-workspace>
</template>

<script setup>
/**
 * 列表工作台骨架。
 * 状态只有三种来源：请求中（loading）、没有记录（empty）、请求失败（error）。
 * 下面的 setState 只用来演示四态怎么切，真实项目里应由请求结果驱动。
 */
import { computed, ref } from 'vue'

const props = defineProps({
  /** 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变 */
  initialState: { type: String, default: 'default' },
})

const state = ref(props.initialState)
const view = ref('table')
const statusFilter = ref('all')
const page = ref(1)
const pageSize = ref(10)
const total = ref(128)
const selection = ref([])
const currentId = ref('')
const inspectorOpen = ref(false)
const members = ref(['林', '周', '陈'])
const chartOptions = ref({
  type: 'line',
  labels: ['一', '二', '三', '四', '五', '六', '日'],
  series: [{ name: '新增会员', data: [8, 12, 9, 15, 11, 6, 4] }],
  tooltip: { show: true, trigger: 'hover' },
})

// @fill 换成真实数据源；不要在这个文件里发请求
const rows = ref([
  { id: 'M-1041', name: '林小满', phone: '138****2041', dept: '华东', owner: '周航', balance: 12800, status: 'pending', statusLabel: '待审核', pending: true },
  { id: 'M-1042', name: '陈亦然', phone: '139****7788', dept: '华南', owner: '林岚', balance: 6400, status: 'active', statusLabel: '已启用', pending: false },
])

const allColumns = [
  { prop: 'name', label: '会员' },
  { prop: 'status', label: '状态' },
  { prop: 'operations', label: '操作' },
]
const visibleColumns = ref(['name', 'status', 'operations'])
const displayedColumns = computed(() => allColumns.filter((col) => visibleColumns.value.includes(col.prop)))

const viewOptions = [
  { label: '表格', value: 'table' },
  { label: '看板', value: 'board' },
]
const statusOptions = [
  { label: '全部', value: 'all' },
  { label: '待审核', value: 'pending' },
  { label: '已启用', value: 'active' },
]

const current = computed(() => rows.value.find((row) => row.id === currentId.value) || null)

function openRow(row) {
  currentId.value = row.id
  inspectorOpen.value = true
}
function clearFilter() {
  statusFilter.value = 'all'
}
/**
 * @fill 换成真实请求。骨架只示范状态怎么流转，不在这里发请求。
 * 三个非默认态各自对应一种事实：请求中、确实没有记录、请求失败。
 */
async function load() {
  state.value = 'loading'
  // const rows = await fetchRows()   → state.value = rows.length ? 'default' : 'empty'
  state.value = 'default'
  // catch 分支 → state.value = 'error'
}
</script>

<style scoped>
.sk-members {
  display: inline-flex;
  gap: var(--eb-space-1);
}
.sk-action {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  padding: 0 var(--eb-space-2);
  border: 0;
  background: none;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  cursor: pointer;
}
.sk-action:hover {
  color: var(--eb-text);
}
.sk-choice {
  display: grid;
  gap: var(--eb-space-2);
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
.sk-name {
  color: var(--eb-text);
  font-weight: 500;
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
