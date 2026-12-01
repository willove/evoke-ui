# Transfer 穿梭框

双栏数据搬运：勾选左侧候选后点击按钮移入右侧（`modelValue` 为右侧 `key` 数组），支持搜索过滤。

## 基础用法

<DemoBlock>
  <eb-transfer
    v-model="targetKeys"
    :data="transferData"
    :titles="['候选成员', '项目成员']"
    filterable
    filter-placeholder="搜索成员"
    @change="onChange"
  />
  <p style="margin-top: 8px; font-size: 12px; color: var(--eb-text-color-secondary);">已选：{{ targetKeys.join('、') || '—' }}</p>
</DemoBlock>

<script setup>
import { ref } from 'vue'

const transferData = [
  { key: 'zhang', label: '张三' },
  { key: 'li', label: '李四' },
  { key: 'wang', label: '王五' },
  { key: 'zhao', label: '赵六' },
  { key: 'sun', label: '孙七' },
]
const targetKeys = ref(['zhang', 'zhao'])

// ─── 字段映射与顺序 ───
const bizData = [
  { id: 'u1', name: '陈一', locked: false },
  { id: 'u2', name: '周二', locked: false },
  { id: 'u3', name: '吴三', locked: true },
  { id: 'u4', name: '郑四', locked: false },
]
const bizKeys = ref(['u2'])
function onBizCheck(checked) {
  console.log('left checked', checked)
}
function onChange(keys) {
  // keys 即更新后的 modelValue
}

const slotData = [
  { key: 'css', label: '样式重构', count: 12 },
  { key: 'perf', label: '性能优化', count: 5 },
  { key: 'a11y', label: '无障碍适配', count: 8 },
]
const slotKeys = ref(['a11y'])

const oneWayKeys = ref([])
</script>

## 单向模式

`one-way` 开启后隐藏右到左的回移按钮，并收起已选区的勾选入口（行内与表头），数据只从左向右移动——适合「确认即生效」的分配场景。

<DemoBlock>
  <eb-transfer v-model="oneWayKeys" :data="transferData" one-way filterable />
</DemoBlock>

## 字段映射与顺序

业务数据字段不必改名，`props` 支持 `{ key, label, disabled }` 映射；`modelValue` 里存的仍是映射后的 key。`target-order` 控制右侧顺序：`original` 按原数据顺序，`push` / `unshift` 按移入顺序（追加到末尾 / 插到最前）。`left-default-checked` / `right-default-checked` 可预设初始勾选，勾选变化触发 `left-check-change` / `right-check-change`。

<DemoBlock>
  <eb-transfer
    v-model="bizKeys"
    :data="bizData"
    :props="{ key: 'id', label: 'name', disabled: 'locked' }"
    target-order="unshift"
    :titles="['全部用户', '已选用户']"
    @left-check-change="onBizCheck"
  />
  <p style="margin-top: 8px; font-size: 12px; color: var(--eb-text-color-secondary);">已选：{{ bizKeys.join('、') || '—' }}</p>
</DemoBlock>

## 自定义行内容

`item` 作用域插槽两栏共用，暴露 `item`（规范化行数据，含 key/label/disabled）、`raw`（原始数据）与 `direction`（left / right，来源面板）；未提供插槽时回退渲染 `label` 纯文本。

<DemoBlock>
  <eb-transfer v-model="slotKeys" :data="slotData" :titles="['待规划', '进行中']">
    <template #item="{ item, direction }">
      <span :style="{ fontWeight: direction === 'right' ? 600 : 400 }">{{ item.label }}（{{ item.count }}）</span>
    </template>
  </eb-transfer>
</DemoBlock>

## Transfer API

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | Array | `[]` | 右侧已选项的 key 数组（v-model） |
| data | Array | `[]` | 全量数据，缺省项为 `{ key, label, disabled }`，字段名可用 props 映射 |
| props | Object | `{}` | 字段映射 `{ key, label, disabled }` |
| titles | Array | `['列表 1', '列表 2']` | 左右栏标题，缺省取当前语言包 |
| filterable | Boolean | `false` | 开启搜索 |
| filter-placeholder | String | 取语言包（中文为 请输入搜索内容） | 搜索占位 |
| disabled | Boolean | `false` | 整体禁用：移动按钮、勾选框与搜索框联动 |
| one-way | Boolean | `false` | 单向模式：隐藏回移按钮与已选区勾选入口，数据只从左向右移动 |
| target-order | String | `original` | 右侧顺序：`original` 按 data 原序，`push` / `unshift` 按移入顺序 |
| left-default-checked | Array | `[]` | 左侧初始勾选的 key |
| right-default-checked | Array | `[]` | 右侧初始勾选的 key |

事件：`update:modelValue`、`change(keys, direction, movedKeys)`、`left-check-change(checkedKeys, changedKeys)`、`right-check-change(checkedKeys, changedKeys)`。

<ApiTable title="Transfer Slots" :rows="[
  { name: 'item', desc: '行内容作用域插槽，参数 item（规范化行数据）、raw（原始数据）与 direction（left / right），两栏共用，缺省渲染 label', type: '—', default: '—' },
]" />
