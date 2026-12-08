# Board 分列看板

按阶段或状态分列展示任务流的网格容器：负责列头（图标、名称、计数、更多操作）、列间与卡间节奏，以及按自身容器宽度自动折行。

组件不接管业务数据与拖拽逻辑，列内卡片通过默认作用域插槽交由业务渲染，通常搭配 [BoardCard](/components/board-card) 使用。完整示例见[订单审批全屏示例](/examples/live/approval)。

## 基础看板

传入 `columns` 数组，每列包含 `key`、`label`，可选 `icon`、`tone`（图标语义色：`neutral` / `primary` / `success` / `warning` / `danger`）与 `count`。列体在默认插槽中通过 `{ column }` 拿到当前列信息，再渲染对应卡片；空列可以放一个 `.eb-ng-board__empty` 保持列高稳定。

<DemoBlock>
  <eb-board :columns="basicColumns" @column-action="onColumnAction">
    <template #default="{ column }">
      <eb-board-card
        v-for="item in itemsByStage(column.key)"
        :key="item.id"
        :id="item.id"
        :title="item.customer"
        :aside="item.amount"
        :priority="item.priority"
        :parent="item.project"
        :due="item.due"
        :assignees="item.assignees"
        :comments="item.comments"
        :date="item.updated"
        :selected="selectedId === item.id"
        @click="selectedId = item.id"
      />
      <div v-if="!itemsByStage(column.key).length" class="eb-ng-board__empty">
        暂无{{ column.label }}订单
      </div>
    </template>
  </eb-board>
</DemoBlock>

## 自定义列头与叠纸边

通过 `#column-header` 插槽可以替换默认列头（例如把右上角「更多」按钮换成下拉菜单）；列头末尾元素会自动靠右对齐。给看板加上 `stacked` 会统一开启列内所有卡片的叠纸边，单张卡片仍可通过自己的 `:stacked="false"` 单独关闭；不需要列级操作按钮时，设置 `:column-action="false"` 即可。

<DemoBlock>
  <div style="margin-bottom: 12px; display: flex; align-items: center; gap: 12px">
    <eb-button @click="boardStacked = !boardStacked">
      {{ boardStacked ? '关闭叠纸边' : '开启叠纸边' }}
    </eb-button>
  </div>
  <eb-board :columns="customColumns" :stacked="boardStacked">
    <template #column-header="{ column }">
      <eb-icon
        v-if="column.icon"
        class="eb-ng-board__column-icon"
        :class="`is-${column.tone || 'neutral'}`"
        :name="column.icon"
        :size="16"
      />
      <h2 class="eb-ng-board__column-title">{{ column.label }}</h2>
      <span class="eb-ng-board__column-count">{{ column.count }}</span>
      <eb-dropdown trigger="click" @command="(cmd) => onHeaderCommand(cmd, column)">
        <button class="eb-ng-board__column-more" type="button" :aria-label="`${column.label}列更多操作`">
          <eb-icon name="more" :size="16" />
        </button>
        <template #dropdown>
          <eb-dropdown-menu>
            <eb-dropdown-item command="table" icon="list" label="在表格中查看" />
            <eb-dropdown-item command="urgent" icon="flag" label="只看紧急项" divided />
          </eb-dropdown-menu>
        </template>
      </eb-dropdown>
    </template>
    <template #default="{ column }">
      <eb-board-card
        v-for="item in customItemsOf(column.key)"
        :key="item.id"
        :id="item.id"
        :title="item.customer"
        :aside="item.amount"
        :priority="item.priority"
        :due="item.due"
        :assignees="item.assignees"
        @click="onPickCard(item)"
      />
      <div v-if="!customItemsOf(column.key).length" class="eb-ng-board__empty">
        当前无待处理项
      </div>
    </template>
  </eb-board>
</DemoBlock>

## 容器自适应折行

看板按**自身容器宽度**而非整页视口宽度决定每排列数，超出时自动折行，不需要横向滚动条：

- 容器宽度 `< 460px`：单列纵向排布；
- `460px – 623px`：每排 2 列（4 列看板规整折为 2×2）；
- `624px – 847px`：3 列看板直接 3 列一行，4 列看板保持 2×2 避免留下孤列；
- `≥ 848px`：最多 4 列一行并排。

## 辅助类名

| 类名 | 用途 |
| --- | --- |
| `eb-ng-board__empty` | 空列占位块，保持与相邻列一致的起步高度 |
| `eb-ng-board__column-icon` | 自定义列头里的列图标，配合 `is-neutral` / `is-primary` / `is-success` / `is-warning` / `is-danger` 着色 |
| `eb-ng-board__column-title` | 自定义列头里的列名称 |
| `eb-ng-board__column-count` | 自定义列头里的计数小胶囊 |
| `eb-ng-board__column-more` | 自定义列头右侧的图标按钮（位于列头最后一项时自动右对齐） |

## API

<ApiTable title="Board Props" :rows="[
  { name: 'columns', desc: '列定义数组（必填），每项为 { key, label, icon?, tone?, count? }', type: 'Array', default: '—' },
  { name: 'column-action', desc: '默认列头是否显示右侧「更多」按钮', type: 'boolean', default: 'true' },
  { name: 'stacked', desc: '统一开启列内所有卡片的叠纸边，单卡可用自身 stacked 覆盖', type: 'boolean', default: 'false' },
]" />

<ApiTable title="Board Slots" :rows="[
  { name: 'default', desc: '每列的卡片内容区，作用域 { column, index }', type: '{ column, index }', default: '—' },
  { name: 'column-header', desc: '替换默认列头，作用域 { column, index }', type: '{ column, index }', default: '—' },
]" />

<ApiTable title="Board Events" :rows="[
  { name: 'column-action', desc: '点击默认列头右侧「更多」按钮触发，回传当前列对象', type: '(column) => void', default: '—' },
]" />

<script setup>
import { ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const selectedId = ref('EB-2026-1206')
const boardItems = [
  { id: 'EB-2026-1206', stage: 'pending', customer: '云杉科技', amount: '¥12,800', priority: 'urgent', project: 'Q4 续约', due: '12月9日', assignees: ['蒋', '陈'], comments: 13, updated: '今天' },
  { id: 'EB-2026-1204', stage: 'pending', customer: '拾光文化', amount: '¥4,200', priority: 'low', project: '品牌焕新', due: '12月21日', assignees: ['周'], comments: 1, updated: '今天' },
  { id: 'EB-2026-1205', stage: 'risk', customer: '山海智能', amount: '¥8,650', priority: 'urgent', project: 'Q4 续约', due: '12月9日', assignees: ['周', '林'], comments: 7, updated: '今天' },
  { id: 'EB-2026-1203', stage: 'approved', customer: '北辰物流', amount: '¥23,600', priority: 'normal', project: '年度采购', due: '12月15日', assignees: ['赵'], comments: 4, updated: '昨天' },
]
const itemsByStage = (key) => boardItems.filter((item) => item.stage === key)
const basicColumns = [
  { key: 'draft', label: '待提交', icon: 'folder', tone: 'neutral', count: itemsByStage('draft').length },
  { key: 'pending', label: '待审批', icon: 'zap', tone: 'warning', count: itemsByStage('pending').length },
  { key: 'risk', label: '风险核对', icon: 'magic', tone: 'danger', count: itemsByStage('risk').length },
  { key: 'approved', label: '已通过', icon: 'check-circle', tone: 'success', count: itemsByStage('approved').length },
]

function onColumnAction(column) {
  EbMessage.info(`点击了「${column.label}」列的更多操作`)
}

const boardStacked = ref(true)
const customItems = [
  { id: 'TK-401', stage: 'todo', customer: '青禾工坊 · 合同归档', amount: '¥6,400', priority: 'normal', due: '12月12日', assignees: ['许'] },
  { id: 'TK-402', stage: 'doing', customer: '松风科技 · 权限复核', amount: '¥15,000', priority: 'urgent', due: '12月10日', assignees: ['蒋', '林'] },
]
const customItemsOf = (key) => customItems.filter((item) => item.stage === key)
const customColumns = [
  { key: 'todo', label: '待接单', icon: 'folder', tone: 'neutral', count: 1 },
  { key: 'doing', label: '处理中', icon: 'clock', tone: 'primary', count: 1 },
  { key: 'done', label: '已完成', icon: 'check-circle', tone: 'success', count: 0 },
]
function onHeaderCommand(cmd, column) {
  EbMessage.info(`列「${column.label}」执行：${cmd}`)
}
function onPickCard(item) {
  EbMessage.info(`选中任务：${item.id}`)
}
</script>
