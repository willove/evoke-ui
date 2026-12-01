# Table 表格

表格组件：列由 `eb-table-column` 声明并注册到父表格（列组件自身不渲染 DOM），内置客户端排序、列筛选、多选 / 单选、展开行、固定列（sticky）、横向滚动、当前行高亮与空态，并支持表尾合计、加载遮罩与服务端排序，选中可经 v-model 受控，暴露排序、筛选、选中、展开等实例方法。

<script setup>
import { ref } from 'vue'

const treeRows = ref([
  { id: 1, name: '研发部', owner: '张三', status: '运行中', children: [
    { id: 11, name: '前端组', owner: '李四', status: '运行中' },
    { id: 12, name: '后端组', owner: '王五', status: '已暂停', children: [
      { id: 121, name: '网关服务', owner: '赵六', status: '运行中' },
    ] },
  ] },
  { id: 2, name: '市场部', owner: '钱七', status: '运行中' },
])

const rows = ref([
  { id: 1, name: '订单 A-1001', owner: '张三', city: '杭州', status: '已支付', amount: 9900, remark: '加急发货，指定顺丰快递' },
  { id: 2, name: '订单 A-1002', owner: '李四', city: '上海', status: '待支付', amount: 12800, remark: '需要开具增值税专用发票' },
  { id: 3, name: '订单 A-1003', owner: '王五', city: '深圳', status: '已支付', amount: 6600, remark: '收货地址已变更' },
])
const tableRef = ref(null)
const selected = ref([])
const radioSelected = ref(null)
const lastSort = ref('amount descending')

const virtualRows = Array.from({ length: 500 }, (_, i) => ({
  id: i + 1,
  name: `资源项 ${String(i + 1).padStart(3, '0')}`,
  value: Math.round(Math.sin(i / 7) * 500) + 500,
}))
const editRows = ref([
  { name: 'SKU-A1001', stock: 62 },
  { name: 'SKU-B2022', stock: 35 },
  { name: 'SKU-C0314', stock: 12 },
])
const spanRows = [
  { region: '华东', name: '设备 A', owner: '张三', amount: 12000 },
  { region: '华东', name: '设备 B', owner: '李四', amount: 8000 },
  { region: '华南', name: '设备 C', owner: '王五', amount: 15000 },
  { region: '合计', name: '', owner: '—', amount: 35000 },
]
function spanMethod({ rowIndex, columnIndex }) {
  // 华东两行合并区域列
  if (columnIndex === 0 && rowIndex === 0) return [2, 1]
  if (columnIndex === 0 && rowIndex === 1) return [0, 0]
  // 合计行把区域 + 项目合成一格
  if (rowIndex === 3 && columnIndex === 0) return [1, 2]
  if (rowIndex === 3 && columnIndex === 1) return [0, 0]
  return undefined
}
const lastDrag = ref('—')
function onHeaderDragend(newWidth, oldWidth, column) {
  lastDrag.value = `${column.label}：${oldWidth} → ${newWidth}px`
}
const lastChange = ref('—')
function onCellChange({ row, prop, value, oldValue }) {
  lastChange.value = `${row.name} 的 ${prop}：${oldValue} → ${value}`
}
function onSortChange(e) { lastSort.value = e.order ? e.prop + ' ' + e.order : '未排序' }
function onSelectionChange(selection) { selected.value = selection }

const tableLoading = ref(false)
const remoteRows = ref([
  { name: '华北仓', amount: 4200 },
  { name: '华南仓', amount: 15800 },
  { name: '华东仓', amount: 8600 },
])
function onRemoteSortChange(e) {
  if (!e.order) return
  const dir = e.order === 'ascending' ? 1 : -1
  remoteRows.value = [...remoteRows.value].sort((a, b) => (a[e.prop] - b[e.prop]) * dir)
}
</script>

## 基础用法

`data` 传入行数组，`eb-table-column` 用 `prop` 绑定字段、`label` 定义表头；`border` 与 `stripe` 开启边框和斑马纹，`sortable` 让金额列出现排序箭头（点击循环升序、降序、取消）。斑马纹加在偶数行（自第 2 行起）；组件始终开启行 hover 高亮，普通行 hover 时整行变浅灰，斑马行因底色规则声明在后、hover 仍保持斑马底色，两层不互相覆盖。数据密集的列表页推荐 `stripe` + `border` 组合，行间辨识度最高。

<DemoBlock>
<eb-table :data="rows" border stripe>
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="owner" label="负责人" />
  <eb-table-column prop="amount" label="金额" align="right" sortable />
</eb-table>
</DemoBlock>

## 树形表格

数据行带 `children` 数组即自动启用树形渲染：首列显示展开箭头与层级缩进，点击箭头或调用行展开；`default-expand-all` 默认展开全部，`tree-props` 可自定义 children 字段名。

<DemoBlock>
  <eb-table
    :data="treeRows"
    row-key="id"
    default-expand-all
    border
  >
    <eb-table-column prop="name" label="名称" />
    <eb-table-column prop="owner" label="负责人" />
    <eb-table-column prop="status" label="状态" />
  </eb-table>
</DemoBlock>

## 插槽列自定义单元格

在列内写 `#default` 作用域插槽即可完全接管单元格（scope 含 `row`、`$index`、`column`）；`show-overflow-tooltip` 让超宽文本省略并以 title 提示全文。

<DemoBlock>
<eb-table :data="rows" border>
  <eb-table-column prop="name" label="名称" width="180">
    <template #default="{ row, $index }"><span style="font-weight: 600;">{{ $index + 1 }}. {{ row.name }}</span></template>
  </eb-table-column>
  <eb-table-column prop="status" label="状态" width="120" align="center">
    <template #default="{ row }"><span :style="{ color: row.status === '已支付' ? 'var(--eb-color-success)' : 'var(--eb-color-warning)' }">{{ row.status }}</span></template>
  </eb-table-column>
  <eb-table-column prop="remark" label="备注" width="160" show-overflow-tooltip />
</eb-table>
</DemoBlock>

## 排序与格式化

`default-sort` 指定初始排序（立即生效，非仅高亮箭头）；`sort-method` 提供自定义比较函数（返回值自动乘以排序方向），`sort-change` 返回 `{ prop, order, column }` 用于对接后端；`formatter` 把原始值格式化为展示文本。

<DemoBlock>
<eb-table :data="rows" :default-sort="{ prop: 'amount', order: 'descending' }" @sort-change="onSortChange">
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="city" label="城市" sortable :sort-method="(a, b) => a.city.localeCompare(b.city, 'zh-Hans-CN')" />
  <eb-table-column prop="amount" label="金额" align="right" sortable :formatter="(row) => '¥' + row.amount.toLocaleString()" />
</eb-table>
<p style="margin-top: 8px;">当前排序：{{ lastSort }}</p>
</DemoBlock>

## 服务端排序

列设 `sortable="custom"` 后点击箭头不在本地重排，只触发 `sort-change` 携带目标排序，由页面请求或重排数据后再传入；箭头状态仍在本地维护，适合分页与大数据量场景。本例在事件回调里模拟服务端返回。

<DemoBlock>
<eb-table :data="remoteRows" border @sort-change="onRemoteSortChange">
  <eb-table-column prop="name" label="仓库" sortable="custom" />
  <eb-table-column prop="amount" label="金额" align="right" sortable="custom" />
</eb-table>
<p style="margin-top: 8px;">服务端返回顺序：{{ remoteRows.map((r) => r.name).join('、') }}</p>
</DemoBlock>

## 横向滚动

`scroll-x` 声明表格总宽（数字按 px，也可传 `max-content` 由内容撑开）：列宽合计超出容器时表体出现横向滚动条，表头随之同步偏移，`fixed` 列保持吸附；列声明了 `min-width` 时按该宽度保底、不被压缩。未传时列宽自适应容器，行为不变。

<DemoBlock>
<eb-table :data="rows" border :scroll-x="760">
  <eb-table-column prop="name" label="订单名称" width="220" fixed="left" />
  <eb-table-column prop="owner" label="负责人" width="160" />
  <eb-table-column prop="city" label="城市" width="140" />
  <eb-table-column prop="remark" label="备注" width="240" fixed="right" />
</eb-table>
</DemoBlock>

## 多选

`type="selection"` 声明多选列，表头出现全选框（含半选态）；`selectable` 可禁用指定行（本例仅已支付行可选）。选中项通过 `selection-change` 同步，也可用 `v-model:selection` 受控（传行数组回填，翻页后按 rowKey 回显），或用实例方法 `clearSelection` 清空。

<DemoBlock>
<eb-table ref="tableRef" :data="rows" border @selection-change="onSelectionChange">
  <eb-table-column type="selection" width="44" :selectable="(row) => row.status === '已支付'" />
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="owner" label="负责人" />
</eb-table>
<p style="margin: 8px 0;">已选 {{ selected.length }} 项：{{ selected.map((r) => r.name).join('、') || '—' }}</p>
<eb-button @click="tableRef.clearSelection()">清空选择</eb-button>
</DemoBlock>

## 单选

`selection-type="radio"` 把选择列换成单选框：选中即唯一值，重复点击不变更，表头不再渲染全选框。此时受控值 `v-model:selection` 为单个 key（需配合 `row-key`，未选中为 null；传行对象或单元素数组也可回显），`selection-change` 仍发单元素数组。

<DemoBlock>
<eb-table
  v-model:selection="radioSelected"
  :data="rows"
  border
  row-key="id"
  selection-type="radio"
>
  <eb-table-column type="selection" width="48" />
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="owner" label="负责人" />
</eb-table>
<p style="margin: 8px 0;">当前选中 key：{{ radioSelected ?? '—' }}</p>
</DemoBlock>

## 展开行

`type="expand"` 声明展开列，默认插槽渲染在展开的附加行中（scope 为 `{ row, $index }`）；配合 `default-expand-all` 或 `expand-row-keys`（需 rowKey）可默认展开。展开态变化统一经 `expand-change` 上报 `(expandedKeys, row, expanded)`：expandedKeys 为当前全部展开 key（设 rowKey 时为业务 key），平铺展开列与树形行共用同一签名。

<DemoBlock>
<eb-table :data="rows" border row-key="id">
  <eb-table-column type="expand">
    <template #default="{ row }"><div style="padding: 4px 12px; color: var(--eb-text-color-regular);">备注：{{ row.remark }}（下单人：{{ row.owner }}）</div></template>
  </eb-table-column>
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="amount" label="金额" align="right" />
</eb-table>
</DemoBlock>

## 空态

数据为空时渲染空态区域，默认文案为内置国际化「暂无数据」，可用 `empty-text` 修改，或用 `#empty` 插槽整体替换（可搭配 eb-empty）。

<DemoBlock>
<eb-table :data="[]" border>
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="owner" label="负责人" />
  <template #empty>
    <eb-empty description="没有匹配的订单" :image-size="64" />
  </template>
</eb-table>
</DemoBlock>

## 加载中

`loading` 为真时表体覆盖半透明遮罩并显示旋转指示，阻断数据区交互；适合远程拉取数据期间开启、结束后关闭。遮罩只盖住表体（含表尾合计），表头保持可见。

<DemoBlock>
<eb-table :data="rows" border :loading="tableLoading">
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="owner" label="负责人" />
  <eb-table-column prop="amount" label="金额" align="right" />
</eb-table>
<div style="margin-top: 8px;">
  <eb-button @click="tableLoading = !tableLoading">切换加载状态</eb-button>
</div>
</DemoBlock>

## 虚拟滚动

`virtual` 开启后万级行只渲染可视窗口，表头 / 列宽 / 固定列 / 多选 / 键盘导航全量保留。需配合 `height` 或 `maxHeight` 形成滚动视口；`row-height` 需与实际行高一致（受 size 与内容换行影响时显式对齐）。展开行与树形层级不参与虚拟模式。

<DemoBlock>
<div style="margin-bottom:8px;color:var(--eb-text-color-secondary);font-size:13px">500 行数据，滚动手感与全量渲染一致</div>
<eb-table :data="virtualRows" virtual :row-height="40" height="280" border>
  <eb-table-column prop="id" label="ID" width="80" />
  <eb-table-column prop="name" label="名称" />
  <eb-table-column prop="value" label="数值" width="120" />
</eb-table>
</DemoBlock>

## 行内编辑

列设置 `editable` 后，单元格点击进入编辑：Enter 或失焦提交、Esc 取消；提交时更新行数据并触发 `cell-change`（携带 row / prop / value / oldValue / $index），在其中做校验或落库。需要复杂编辑器（选择器、日期等）时用 default 插槽自行承载，插槽列不受 editable 影响。

<DemoBlock>
<div style="margin-bottom:8px;color:var(--eb-text-color-secondary);font-size:13px">点击「库存」单元格直接改数</div>
<eb-table :data="editRows" border @cell-change="onCellChange">
  <eb-table-column prop="name" label="SKU" />
  <eb-table-column prop="stock" label="库存" editable width="140" />
  <eb-table-column prop="status" label="状态" width="140">
    <template #default="{ row }">
      <eb-tag :type="row.stock > 40 ? 'success' : 'warning'" size="small">{{ row.stock > 40 ? '充足' : '偏低' }}</eb-tag>
    </template>
  </eb-table-column>
</eb-table>
<div style="margin-top:8px;color:var(--eb-text-color-secondary);font-size:13px">最近一次提交：{{ lastChange }}</div>
</DemoBlock>

## 合并单元格

`span-method` 接收 `({ row, column, rowIndex, columnIndex })`，返回 `[rowspan, colspan]` 或 `{ rowspan, colspan }`；返回 0 的单元格不渲染（由相邻单元格跨过来）。虚拟滚动下不生效——行窗口切片会切断跨行合并，控制台会提示一次。

<DemoBlock>
<eb-table :data="spanRows" :span-method="spanMethod" border>
  <eb-table-column prop="region" label="区域" width="120" />
  <eb-table-column prop="name" label="项目" />
  <eb-table-column prop="owner" label="负责人" width="120" />
  <eb-table-column prop="amount" label="金额" align="right" width="140" />
</eb-table>
</DemoBlock>

## 列宽拖拽

表格开启 `resizable` 后，表头右缘可拖动改宽；拖动结束触发 `header-dragend(newWidth, oldWidth, column, event)`。列宽只在当前会话生效，需要持久化时由消费方写入 `column-settings` 或 localStorage。

<DemoBlock>
<eb-table :data="rows" resizable border @header-dragend="onHeaderDragend">
  <eb-table-column prop="name" label="订单" width="180" />
  <eb-table-column prop="owner" label="负责人" width="120" />
  <eb-table-column prop="city" label="城市" width="100" />
  <eb-table-column prop="amount" label="金额" width="120" align="right" />
</eb-table>
<div style="margin-top:8px;color:var(--eb-text-color-secondary);font-size:13px">最近一次拖拽：{{ lastDrag }}</div>
</DemoBlock>

## API

<ApiTable title="Table Props" :rows="[
  { name: 'data', desc: '表格数据', type: 'array', default: '[]' },
  { name: 'height', desc: '固定高度，表体区域内滚动', type: 'string | number', default: '—' },
  { name: 'maxHeight', desc: '最大高度，超出后表体滚动', type: 'string | number', default: '—' },
  { name: 'scrollX', desc: '横向滚动总宽，数字按 px，也可传 max-content 由内容撑开；列宽合计超出容器时表体横向滚动、表头同步偏移，fixed 列照常吸附，minWidth 列按声明保底', type: 'number | string', default: '—' },
  { name: 'border', desc: '边框模式', type: 'boolean', default: 'false' },
  { name: 'resizable', desc: '列宽拖拽：表头右缘拖动改宽，结束触发 header-dragend', type: 'boolean', default: 'false' },
  { name: 'stripe', desc: '斑马纹', type: 'boolean', default: 'false' },
  { name: 'loading', desc: '表体加载遮罩，远程取数期间开启并阻断数据区交互', type: 'boolean', default: 'false' },
  { name: 'size', desc: '尺寸，缺省继承表单上下文', type: 'large | default | small', default: '' },
  { name: 'fit', desc: '列宽自适应容器（minWidth 列参与拉伸）', type: 'boolean', default: 'true' },
  { name: 'showHeader', desc: '是否渲染表头（当前版本始终渲染表头）', type: 'boolean', default: 'true' },
  { name: 'highlightCurrentRow', desc: '点击行时高亮并触发 current-change', type: 'boolean', default: 'false' },
  { name: 'rowKey', desc: '行键，字段名或 (row) => key', type: 'string | function', default: '—' },
  { name: 'rowClassName', desc: '行附加类名，函数按行数据返回，也可直接传字符串', type: '(row, index) => string | string', default: '' },
  { name: 'defaultExpandAll / expandRowKeys', desc: '默认展开全部 expand 行 / 指定默认展开行的 key 数组（需设置 rowKey）；expandRowKeys 仅初始化生效，动态展开用实例方法 toggleRowExpansion', type: 'boolean / array', default: 'false / []' },
  { name: 'defaultSort', desc: '初始排序 { prop, order }，order 为 ascending / descending', type: 'object', default: '{ prop: \'\', order: \'\' }' },
  { name: 'selectOnIndeterminate', desc: '预留参数（当前未参与全选逻辑）', type: 'boolean', default: 'true' },
  { name: 'selection (v-model:selection)', desc: '选中受控：checkbox 模式为行数组（回填元素可为 key，需 rowKey），radio 模式为单个 key（未选中为 null，兼容行对象或单元素数组回显）；内部变更同步 emit update:selection，不传则组件内部自持', type: 'array / key', default: '—' },
  { name: 'selectionType', desc: '选择模式：checkbox 多选（表头全选）/ radio 单选（选中即唯一值，表头无全选框）', type: 'checkbox | radio', default: 'checkbox' },
  { name: 'emptyText', desc: '空数据文案，优先级低于 empty 插槽', type: 'string', default: '' },
  { name: 'showSummary / summaryMethod', desc: '表尾合计行；summaryMethod 缺省对全数字列求和、其余列为空，传入时接收当前（排序/筛选后）数据数组并返回以列 prop 为键的文本映射', type: 'boolean / function', default: 'false' },
  { name: 'spanMethod', desc: '合并单元格：({ row, column, rowIndex, columnIndex }) 返回 [rowspan, colspan] 或 { rowspan, colspan }；返回 0 的格不渲染；virtual 下不生效', type: 'function', default: '—' },
  { name: 'virtual', desc: '虚拟滚动，万级行只渲染可视窗口（需配合 height / maxHeight；展开行与树形层级不参与）', type: 'boolean', default: 'false' },
  { name: 'rowHeight', desc: '虚拟模式行高，需与实际行高一致', type: 'number', default: '48' },
]" />

<ApiTable title="Table Events" :rows="[
  { name: 'select', desc: '手动勾选某一行', type: '(selection, row) => void', default: '—' },
  { name: 'select-all', desc: '点击表头全选框', type: '(selection) => void', default: '—' },
  { name: 'selection-change', desc: '选中项变化（radio 单选模式同样发单元素数组或空数组；受控时同时 emit update:selection，checkbox 发数组、radio 发单 key 或 null）', type: '(selection) => void', default: '—' },
  { name: 'cell-click', desc: '单元格点击', type: '(row, prop, value, event) => void', default: '—' },
  { name: 'row-click', desc: '行点击（开启 highlightCurrentRow 时同时更新当前行）', type: '(row, index, event) => void', default: '—' },
  { name: 'row-dblclick / row-contextmenu', desc: '行双击 / 行右键', type: '(row, index, event) => void', default: '—' },
  { name: 'sort-change', desc: '排序变化（含 custom 服务端排序），order 为 ascending / descending / null', type: '({ prop, order, column }) => void', default: '—' },
  { name: 'filter-change', desc: '筛选应用或重置，参数为以列 id 为键的选中值映射', type: '(activeFilters) => void', default: '—' },
  { name: 'expand-change', desc: '展开态变化（平铺展开列与树形行统一载荷；expandedKeys 为当前全部展开 key，设 rowKey 时为业务 key，树形未命中保留路径 key，未设 rowKey 时为行引用）', type: '(expandedKeys, row, expanded) => void', default: '—' },
  { name: 'current-change', desc: '当前行变化', type: '(currentRow, prevRow) => void', default: '—' },
  { name: 'header-click', desc: '表头单元格点击', type: '(column, event) => void', default: '—' },
  { name: 'header-dragend', desc: '列宽拖拽结束（resizable 开启时）', type: '(newWidth, oldWidth, column, event) => void', default: '—' },
  { name: 'cell-change', desc: '行内编辑提交（值有变化时触发，行数据已同步更新）', type: '({ row, prop, value, oldValue, $index }) => void', default: '—' },
]" />

<ApiTable title="Table Slots" :rows="[
  { name: 'default', desc: 'eb-table-column 列定义', type: '—', default: '—' },
  { name: 'empty', desc: '空数据区域（替换 emptyText）', type: '—', default: '—' },
]" />

<ApiTable title="Table Methods（defineExpose）" :rows="[
  { name: 'sort / clearSort', desc: '程序化排序 / 清空排序状态', type: '(prop, order) => void / () => void', default: '—' },
  { name: 'toggleRowSelection', desc: '勾选 / 取消某行，selected 缺省时取反', type: '(row, selected?) => void', default: '—' },
  { name: 'toggleAllSelection', desc: '切换全选', type: '() => void', default: '—' },
  { name: 'clearSelection / clearFilter', desc: '清空所有选中 / 清空筛选（缺省清全部，可传列 key 数组）', type: '() => void / (columnKeys?) => void', default: '—' },
  { name: 'toggleRowExpansion', desc: '展开 / 收起行，expanded 缺省时取反', type: '(row, expanded?) => void', default: '—' },
  { name: 'setCurrentRow', desc: '设置当前行（配合 highlightCurrentRow）', type: '(row) => void', default: '—' },
  { name: 'doLayout', desc: '重新布局（sticky 布局自适应，保留兼容）', type: '() => Promise', default: '—' },
  { name: 'getSelection', desc: '获取当前选中行数组', type: '() => array', default: '—' },
  { name: 'ref', desc: '根 DOM 元素', type: 'HTMLElement', default: '—' },
]" />

<ApiTable title="TableColumn Props" :rows="[
  { name: 'type', desc: '特殊列类型：selection 多选 / expand 展开 / index 序号', type: 'selection | expand | index', default: '—' },
  { name: 'prop', desc: '字段名（同时作为列 id 与筛选、排序默认依据）', type: 'string', default: '' },
  { name: 'label', desc: '列标题', type: 'string', default: '' },
  { name: 'width / minWidth', desc: '固定列宽 / 最小列宽（fit 模式下 minWidth 参与拉伸）', type: 'string | number', default: '—' },
  { name: 'fixed', desc: '固定列（position: sticky 实现）', type: 'boolean | left | right', default: 'false' },
  { name: 'sortable', desc: '开启排序；设为 custom 时不做本地排序，仅触发 sort-change 由服务端排序', type: 'boolean | string', default: 'false' },
  { name: 'sortMethod', desc: '自定义比较函数，返回值自动乘以排序方向', type: '(a, b) => number', default: 'null' },
  { name: 'sortBy', desc: '排序取值来源，字段名、字段数组或取值函数', type: 'string | array | (row) => any', default: '—' },
  { name: 'sortOrders', desc: '点击循环的排序序列', type: 'array', default: '[\'ascending\', \'descending\', null]' },
  { name: 'filters', desc: '列筛选项 [{ text, value }]，配置后表头出现筛选图标', type: 'array', default: '[]' },
  { name: 'filterMethod', desc: '筛选方法（必须提供才会参与过滤）', type: '(value, row, column) => boolean', default: 'null' },
  { name: 'filterMultiple', desc: '筛选项是否可多选', type: 'boolean', default: 'true' },
  { name: 'columnKey', desc: '列唯一键，同 prop 多列或 clearFilter 定位时使用', type: 'string', default: '—' },
  { name: 'align', desc: '内容对齐', type: 'left | center | right', default: 'left' },
  { name: 'headerAlign', desc: '表头对齐，缺省跟随 align', type: 'left | center | right', default: '—' },
  { name: 'showOverflowTooltip', desc: '单元格超宽省略并以 title 提示全文', type: 'boolean | object', default: 'false' },
  { name: 'formatter', desc: '展示文本格式化', type: '(row, column, value, index) => string', default: 'null' },
  { name: 'className / labelClassName', desc: '单元格 / 表头单元格类名', type: 'string', default: '' },
  { name: 'selectable', desc: 'selection 列的行可选判断，返回 false 禁用该行', type: '(row, index) => boolean', default: 'null' },
  { name: 'index', desc: 'index 列序号，数字为起始号，函数自定义', type: 'number | (index) => number', default: '—' },
  { name: 'editable', desc: '行内编辑：点击单元格进入编辑，Enter / 失焦提交、Esc 取消（default 插槽列不受影响）', type: 'boolean', default: 'false' },
]" />

<ApiTable title="TableColumn Slots" :rows="[
  { name: 'default', desc: '自定义单元格；type=expand 时为展开行内容', type: 'scope: { row, $index, column }', default: '—' },
  { name: 'header', desc: '自定义表头', type: 'scope: { column, $index }', default: '—' },
]" />
