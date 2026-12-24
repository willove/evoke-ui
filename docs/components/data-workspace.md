# DataWorkspace 任务工作区

把中后台数据任务页收拢成一套固定结构：页头（标题、说明、成员/补充区、动作区）→ 挂件区 → 视图切换与筛选工具条 → 主内容区 → 右侧上下文面板，并内建了正常 / 加载 / 空数据 / 加载失败四种页面状态与批量选择条。

组件只管结构、状态切换与面板让位，不接管业务请求。如果页面是标准的「查询表单 + 远程分页表格」，用 [TablePage](/components/table-page) 更省代码；需要同时排布挂件、视图切换（表格 / 看板）与右侧详情面板时，用 `DataWorkspace`。完整装配效果见[订单审批全屏示例](/examples/live/approval)。

## 基础结构与卡片边框

`framed` 会给主内容区包一层白底描边卡片，适合直接放表格（同时隐藏表格自带的第二条已选徽标，统一交给工作区的批量选择条）；如果主内容是本身带卡片的 [Board](/components/board)，保持默认的 `:framed="false"` 即可。

<DemoBlock>
  <eb-data-workspace
    title="订单审批"
    description="今日待处理 3 笔，其中 1 笔待风险核对。"
    framed
  >
    <template #actions>
      <eb-button @click="onExport">导出</eb-button>
      <eb-button type="primary" @click="onCreate">新建订单</eb-button>
    </template>
    <template #views>
      <eb-segmented v-model="basicView" :options="viewOptions" />
    </template>
    <template #filters>
      <eb-input v-model="keyword" placeholder="搜索单号或客户" clearable style="width: 220px" />
      <eb-select v-model="stageFilter" placeholder="全部阶段" clearable style="width: 140px">
        <eb-option label="待审批" value="pending" />
        <eb-option label="风险核对" value="risk" />
        <eb-option label="已通过" value="approved" />
      </eb-select>
    </template>
    <eb-data-table
      :data="filteredBasicRows"
      :columns="[
        { prop: 'id', label: '单号', width: 136 },
        { prop: 'customer', label: '客户' },
        { prop: 'stage', label: '阶段', width: 100 },
        { prop: 'amount', label: '金额', align: 'right', width: 110 },
      ]"
    />
  </eb-data-workspace>
</DemoBlock>

## 挂件区与单列放大

`#widgets` 是可选插槽（没有挂件时整块挂件区不渲染、不占间距）。放进 `#widgets` 的 [Widget](/components/widget) 默认按**容器宽度**排成四列换行栅格：四个普通挂件正好一行，普通挂件 `min-height` 取 `--eb-widget-h`（默认 152px），同行按最高项对齐。宽图或排行可给外层加 `class="is-wide"` 跨 2 列（`min-height: 280px`；宽图建议放在第二行自成一排，或与同样较高的挂件同行）。栅格按容器断点自适应：容器宽 ≤ 959px 折为 2 列（此时 `is-wide` 独占一行），≤ 599px 变为单列，窄屏不出现挂件横向滚动条。

当某个挂件触发放大时，把 `widgets-expanded` 设为 `true`，挂件区会切到单列并增高行高到 360px（`is-wide` 此时也不再跨列）。注意：挂件栅格按工作区**容器宽度**计算，因此 `push` 面板让位后挂件会自动按新容器宽度折行。

<DemoBlock>
  <eb-data-workspace
    title="本周汇总"
    :widgets-expanded="expandedKey !== ''"
    :stacked="stackOn"
  >
    <template #actions>
      <eb-button @click="stackOn = !stackOn">{{ stackOn ? '关闭叠纸边' : '开启叠纸边' }}</eb-button>
    </template>
    <template #widgets>
      <eb-widget
        v-if="!expandedKey || expandedKey === 'pending'"
        title="待审批"
        icon="file-list"
        expandable
        :expanded="expandedKey === 'pending'"
        @expand="toggleWidget('pending')"
      >
        <div class="eb-widget__metric">
          <span class="eb-widget__value">12</span><span class="eb-widget__unit">笔</span>
        </div>
        <span class="eb-widget__trend is-bad">其中 2 笔待风险核对</span>
      </eb-widget>
      <eb-widget
        v-if="!expandedKey || expandedKey === 'sla'"
        title="平均耗时"
        caption="近 7 日"
        icon="clock"
        expandable
        :expanded="expandedKey === 'sla'"
        @expand="toggleWidget('sla')"
      >
        <div class="eb-widget__metric">
          <span class="eb-widget__value">2.4</span><span class="eb-widget__unit">小时</span>
        </div>
        <span class="eb-widget__trend is-good">较上周缩短 18%</span>
      </eb-widget>
      <eb-widget
        v-if="!expandedKey || expandedKey === 'done'"
        title="已通过"
        caption="本周"
        icon="check-circle"
        expandable
        :expanded="expandedKey === 'done'"
        @expand="toggleWidget('done')"
      >
        <div class="eb-widget__metric">
          <span class="eb-widget__value">34</span><span class="eb-widget__unit">笔</span>
        </div>
        <span class="eb-widget__trend is-up">通过率 94.4%</span>
      </eb-widget>
      <eb-widget
        v-if="!expandedKey || expandedKey === 'amount'"
        title="审批金额"
        caption="本月累计"
        icon="bar-chart-h"
        expandable
        :expanded="expandedKey === 'amount'"
        @expand="toggleWidget('amount')"
      >
        <div class="eb-widget__metric">
          <span class="eb-widget__value">¥48.6</span><span class="eb-widget__unit">万</span>
        </div>
        <span class="eb-widget__trend is-up">较上月 +14.2%<span class="eb-widget__trend-period"> · 已通过 34 笔</span></span>
      </eb-widget>
    </template>
    <p style="margin: 0; font-size: 13px; color: var(--eb-text-secondary)">点击任一挂件右上角的放大图标可查看单列 360px 放大效果。</p>
  </eb-data-workspace>
</DemoBlock>

## 四种页面状态

通过 `state` 在 `default`、`loading`、`empty`、`error` 之间切换。离开 `default` 时，已经打开的上下文面板会自动收起，避免空页或错误页还挂着旧详情；`error` 态自带「重新加载」按钮，点击触发 `retry` 事件。

<DemoBlock>
  <div style="margin-bottom: 12px">
    <eb-segmented v-model="wsState" :options="stateOptions" />
  </div>
  <eb-data-workspace
    title="客户合同"
    description="切换上方分段器可预览内建的加载、空态与失败占位。"
    :state="wsState"
    framed
    @retry="onRetry"
  >
    <template #empty-actions>
      <eb-button type="primary" @click="wsState = 'default'">恢复演示数据</eb-button>
    </template>
    <eb-data-table
      :data="stateRows"
      :columns="[
        { prop: 'id', label: '合同号', width: 130 },
        { prop: 'customer', label: '签署方' },
        { prop: 'due', label: '到期日', width: 110 },
      ]"
    />
  </eb-data-workspace>
</DemoBlock>

## 批量选择条与上下文面板

传入 `selection-count > 0` 会在主内容顶部展示批量选择条，默认提供「取消选择」按钮（触发 `clear-selection`），也可通过 `#selection-actions` 放入批量操作。提供 `#inspector` 插槽后，通过组件实例的 `openInspector()` / `closeInspector()` 控制右侧详情面板：桌面宽屏（≥ 1221px）面板**浮在内容之上、不占内容宽度**，打开与关闭都不会让表格重排；窄屏（≤ 1220px）面板自动转为带遮罩的模态抽屉。

面板只有**插槽里有内容时才显示**——把详情数据置空即等于关闭面板，不需要额外维护一个开合布尔值。换模块、换视图时调用 `closeAllPoppers()`（或 `closeAllOverlays()`）也能一并收起它。

需要把开合状态放到组件外面时，用 `v-model:inspector-open`：

```vue
<eb-data-workspace v-model:inspector-open="detailOpen" :inspector-title="detail?.name">…</eb-data-workspace>
```

不传这个 prop 就是非受控（默认），`openInspector()` / `closeInspector()` 照常可用。两者不会打架：**传了值就完全听外部的**，实例方法只负责发出 `update:inspector-open`。这个值表示「要不要打开」，不等于「此刻是否看得见」——面板没有内容时依旧不显示。

### Inspector 布局模式：overlay（默认）与 push

- `inspector-mode="overlay"`（默认）：面板浮在工作区右缘（`docked`），配合 `inspector-modal`（默认 `true`）铺遮罩、锁滚动；设 `inspector-modal=false` 可得到「开着面板继续点表格其它行」的无遮罩对照浏览。两种情况下打开面板都**不改变主内容宽度**。
- `inspector-mode="push"`：桌面（视口 > 1220px）面板流内停靠在右侧（`docked=false`），主内容让出一列宽度给面板并排显示（`modal=false`、无遮罩，方便边对照边勾选）。窄屏（视口 ≤ 1220px）push 自动回落为模态抽屉：恢复 `inspector-modal`（默认 `true`）的遮罩、`role="dialog"`、焦点圈禁与页面滚动锁，不再挤压窄屏表格。注意不要用 `<template v-if="cond" #inspector>` 在 false 分支只留注释当关闭手段，请同时维护 `inspector-open`。

<DemoBlock>
  <div style="margin-bottom: 12px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
    <eb-segmented v-model="inspectorMode" :options="inspectorModeOptions" />
    <span style="font-size: 12px; color: var(--eb-text-muted)">点击表格「查看」打开面板；窄屏（≤1220px）push 自动转模态抽屉</span>
  </div>
  <div style="position: relative; transform: translateZ(0); min-height: 360px; overflow: hidden; --eb-shell-gap: 0px; --eb-header-h: 0px; --eb-content-pad: 12px; --eb-content-pad-x: 12px; --eb-inspector-w: 280px">
    <eb-data-workspace
      ref="inspectWsRef"
      title="待办订单"
      :inspector-mode="inspectorMode"
      framed
      :selection-count="selectedIds.length"
      :inspector-title="activeRow?.customer || ''"
      :inspector-subtitle="activeRow?.id || ''"
      @clear-selection="selectedIds = []"
      @inspector-close="activeRow = null"
    >
      <template #selection-actions>
        <eb-button size="small" type="primary" @click="batchApprove">批量通过</eb-button>
        <eb-button size="small" @click="selectedIds = []">取消选择</eb-button>
      </template>
      <eb-data-table
        :data="inspectRows"
        :columns="[
          { prop: 'id', label: '单号', width: 136 },
          { prop: 'customer', label: '客户' },
          { prop: 'amount', label: '金额', align: 'right', width: 100 },
        ]"
      >
        <template #operations="{ row }">
          <eb-button text type="primary" size="small" @click="inspectOrder(row)">查看</eb-button>
          <eb-button text size="small" @click="togglePick(row.id)">{{ selectedIds.includes(row.id) ? '取消' : '勾选' }}</eb-button>
        </template>
      </eb-data-table>
      <template #inspector>
        <div v-if="activeRow" style="display: flex; flex-direction: column; gap: 10px; font-size: 13px">
          <div><strong>单号：</strong>{{ activeRow.id }}</div>
          <div><strong>客户：</strong>{{ activeRow.customer }}</div>
          <div><strong>金额：</strong>{{ activeRow.amount }}</div>
          <div><strong>负责人：</strong>{{ activeRow.owner }}</div>
        </div>
      </template>
      <template #inspector-footer="{ close }">
        <eb-button @click="close">关闭</eb-button>
        <eb-button type="primary" @click="approveOne(close)">通过</eb-button>
      </template>
    </eb-data-workspace>
  </div>
</DemoBlock>

## API

<ApiTable title="DataWorkspace Props" :rows="[
  { name: 'title', desc: '页头主标题', type: 'string', default: '空字符串' },
  { name: 'description', desc: '页头标题下方的辅助说明', type: 'string', default: '空字符串' },
  { name: 'state', desc: '页面状态：default / loading / empty / error', type: 'string', default: 'default' },
  { name: 'framed', desc: '主内容区是否包一层白底卡片边框（表格建议开启，看板保持关闭）', type: 'boolean', default: 'false' },
  { name: 'widgets-expanded', desc: '挂件区是否切为单列放大态（行高变为 360px）', type: 'boolean', default: 'false' },
  { name: 'stacked', desc: '统一开启挂件区与看板卡片的叠纸边，单卡可通过自身 stacked 覆盖', type: 'boolean', default: 'false' },
  { name: 'inspector-title', desc: '内置上下文面板标题', type: 'string', default: '空字符串' },
  { name: 'inspector-subtitle', desc: '内置上下文面板副标题', type: 'string', default: '空字符串' },
  { name: 'inspector-open', desc: '上下文面板开合，支持 v-model:inspector-open；不传为受控与否的分界——不传即非受控，由实例方法控制', type: 'boolean | undefined', default: 'undefined' },
  { name: 'inspector-mode', desc: '上下文面板布局模式：overlay 浮层覆盖（默认）；push 桌面（>1220px）流内并排让位、窄屏（≤1220px）回落模态抽屉', type: 'string', default: 'overlay' },
  { name: 'inspector-modal', desc: '内置上下文面板是否带遮罩，默认开（面板压在页面上，与抽屉同义）；overlay 下可设 false 保持对照浏览，push 窄屏抽屉建议保持 true', type: 'boolean', default: 'true' },
  { name: 'inspector-modal-blur', desc: '内置上下文面板的遮罩形态：false 纯色；true 默认 2px 模糊；数字或字符串指定强度（桌面 push 无遮罩时忽略）', type: 'boolean | number | string', default: 'true' },
  { name: 'selection-count', desc: '当前勾选数量，大于 0 时在主内容顶部展示批量选择条', type: 'number', default: '0' },
]" />

<ApiTable title="DataWorkspace Slots" :rows="[
  { name: 'default', desc: '主内容区（state 为 default 时渲染）', type: '—', default: '—' },
  { name: 'aside', desc: '页头标题右侧、动作区左侧的补充区（如成员头像组）', type: '—', default: '—' },
  { name: 'actions', desc: '页头最右侧操作按钮区', type: '—', default: '—' },
  { name: 'widgets', desc: '可选的指标与图表挂件区（四列换行栅格），子项加 is-wide 类名可跨两格', type: '—', default: '—' },
  { name: 'views', desc: '工具条左侧的视图切换控件（如 Segmented）', type: '—', default: '—' },
  { name: 'views-actions', desc: '工具条右侧的辅助图标按钮', type: '—', default: '—' },
  { name: 'filters', desc: '视图工具条下方的筛选控件行，自动折行', type: '—', default: '—' },
  { name: 'filters-actions', desc: '筛选行右侧的动作（筛选开关、列设置），与筛选控件同行，不另起一行', type: '—', default: '—' },
  { name: 'selection-actions', desc: '批量选择条右侧按钮，不传时默认显示「取消选择」', type: '—', default: '—' },
  { name: 'loading / empty / error', desc: '分别覆盖加载中、空数据与加载失败的默认占位', type: '—', default: '—' },
  { name: 'empty-actions', desc: '默认空数据占位下方的操作按钮区', type: '—', default: '—' },
  { name: 'inspector-header / inspector / inspector-footer', desc: '内置上下文面板的头部、正文与底栏，作用域 { close }', type: '{ close: () => void }', default: '—' },
]" />

<ApiTable title="DataWorkspace Events" :rows="[
  { name: 'retry', desc: '点击默认加载失败占位中的「重新加载」触发', type: '() => void', default: '—' },
  { name: 'clear-selection', desc: '点击默认批量选择条中的「取消选择」触发', type: '() => void', default: '—' },
  { name: 'inspector-close', desc: '内置上下文面板关闭时触发', type: '() => void', default: '—' },
  { name: 'update:inspector-open', desc: '面板开合变化，配合 inspector-open 做双向绑定', type: '(open: boolean) => void', default: '—' },
]" />

<ApiTable title="DataWorkspace Expose" :rows="[
  { name: 'openInspector', desc: '打开内置上下文面板（仅 state 为 default 时生效）', type: '() => void', default: '—' },
  { name: 'closeInspector', desc: '关闭内置上下文面板', type: '() => void', default: '—' },
  { name: 'inspectorOpen', desc: '面板当前开合（只读；受控时等于传入的 inspector-open，非受控时是内部状态）', type: 'Readonly<Ref<boolean>>', default: '—' },
]" />

<script setup>
import { computed, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const basicView = ref('table')
const viewOptions = [
  { label: '表格', value: 'table' },
  { label: '看板', value: 'board' },
]
const keyword = ref('')
const stageFilter = ref('')
const basicRows = [
  { id: 'EB-2026-1206', customer: '云杉科技', stage: '待审批', stageKey: 'pending', amount: '¥12,800' },
  { id: 'EB-2026-1205', customer: '山海智能', stage: '风险核对', stageKey: 'risk', amount: '¥8,650' },
  { id: 'EB-2026-1204', customer: '拾光文化', stage: '待审批', stageKey: 'pending', amount: '¥4,200' },
  { id: 'EB-2026-1203', customer: '北辰物流', stage: '已通过', stageKey: 'approved', amount: '¥23,600' },
]
const filteredBasicRows = computed(() =>
  basicRows.filter((r) => {
    const kw = keyword.value.trim()
    if (kw && !r.id.includes(kw) && !r.customer.includes(kw)) return false
    if (stageFilter.value && r.stageKey !== stageFilter.value) return false
    return true
  }),
)

const expandedKey = ref('')
const stackOn = ref(false)
function toggleWidget(key) {
  expandedKey.value = expandedKey.value === key ? '' : key
}

const wsState = ref('default')
const stateOptions = [
  { label: '正常', value: 'default' },
  { label: '加载中', value: 'loading' },
  { label: '空数据', value: 'empty' },
  { label: '加载失败', value: 'error' },
]
const stateRows = [
  { id: 'HT-2026-081', customer: '云杉科技', due: '2026-12-31' },
  { id: 'HT-2026-082', customer: '北辰物流', due: '2027-03-15' },
]
function onRetry() {
  wsState.value = 'default'
  EbMessage.success('已重新加载数据')
}

const inspectWsRef = ref(null)
const inspectorMode = ref('overlay')
const inspectorModeOptions = [
  { label: '浮层覆盖 overlay', value: 'overlay' },
  { label: '并排让位 push', value: 'push' },
]
const selectedIds = ref([])
const activeRow = ref(null)
const inspectRows = [
  { id: 'EB-2026-1206', customer: '云杉科技', owner: '蒋老师', amount: '¥12,800' },
  { id: 'EB-2026-1205', customer: '山海智能', owner: '周宁', amount: '¥8,650' },
  { id: 'EB-2026-1204', customer: '拾光文化', owner: '周宁', amount: '¥4,200' },
]
function inspectOrder(row) {
  activeRow.value = row
  inspectWsRef.value?.openInspector()
}
function togglePick(id) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id]
}
function batchApprove() {
  EbMessage.success(`已批量通过 ${selectedIds.value.length} 笔订单`)
  selectedIds.value = []
}
function approveOne(close) {
  EbMessage.success(`订单 ${activeRow.value?.id} 已通过`)
  close()
}
function onExport() {
  EbMessage.info('已导出当前筛选结果')
}
function onCreate() {
  EbMessage.success('点击了「新建订单」')
}
</script>
