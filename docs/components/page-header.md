# PageHeader 页头

页面顶部标准头：支持返回入口、面包屑、主标题、状态标签、副标题、右侧动作区与底部附加内容区，用于列表页与详情页的顶部结构。

## 与宿主排版隔离

标题虽然语义上仍是 `h2`，但带 `eb-page-header__title` 类名并做了一次完整重置（`font: inherit` + 外边距、内边距、边框归零）。原因是内容区常见的全局排版——文档站的 `.bd-doc h2`、Markdown 的 `.markdown-body h2`——会给 `h2` 加上 40px 上外边距、下内边距和一条下划线，页头会被撑成「标题 + 一条线 + 老远一个副标题」。

类名带 `eb-` 前缀也是约定的一部分：宿主想避开组件内部元素时，用 `:where(:not([class*='eb-']))` 这类排除即可，不必逐个组件加例外。

## 窄屏适配

宽度 ≤ 720px 时动作区整行落到标题下方并右对齐，标题拿回全宽。否则「年度框架采购合同」这类六字标题在 420px 下只剩 98px，会被挤成两行，而按钮还钉在右边。

## 基础用法

开启 `show-back` 显示返回按钮（监听 `@back`），配合 `title` 与 `subtitle` 组成标准详情页头；仅传 `title` 时为最简列表页头。

<DemoBlock>
  <eb-page-header title="订单详情" subtitle="单号 ORD-20261208-0042" show-back @back="onBack" />
</DemoBlock>

## 副标题、状态标签与动作区

通过 `#tags` 在主标题旁放状态标签，`#actions` 放置页面操作按钮：

<DemoBlock>
  <eb-page-header title="订单管理" subtitle="共 1,284 条待处理">
    <template #tags>
      <eb-tag type="success">正常营业</eb-tag>
    </template>
    <template #actions>
      <eb-button type="primary" @click="created++">新建订单</eb-button>
      <eb-button @click="exported = true">导出</eb-button>
    </template>
  </eb-page-header>
  <eb-text v-if="created" size="small" type="info" style="margin-top:8px;display:block">已创建 {{ created }} 张订单</eb-text>
  <eb-text v-if="exported" size="small" type="success" style="margin-top:8px;display:block">导出任务已提交</eb-text>
</DemoBlock>

## 完整详情页头

结合 `#breadcrumb`、返回按钮、`#tags`、`#actions` 与默认插槽（附加摘要），`border` 开启底部分割线：

<DemoBlock>
  <eb-page-header title="年度框架采购合同" subtitle="华东区采购部 · 更新于 10 分钟前" show-back back-text="返回" border @back="onBack">
    <template #breadcrumb>
      <eb-breadcrumb>
        <eb-breadcrumb-item>采购中心</eb-breadcrumb-item>
        <eb-breadcrumb-item>合同台账</eb-breadcrumb-item>
        <eb-breadcrumb-item>合同详情</eb-breadcrumb-item>
      </eb-breadcrumb>
    </template>
    <template #tags>
      <eb-tag type="primary">审批中</eb-tag>
      <eb-tag>2026 年度</eb-tag>
    </template>
    <template #actions>
      <eb-button>驳回</eb-button>
      <eb-button type="primary">通过审批</eb-button>
    </template>
    <eb-descriptions :column="3" size="small">
      <eb-descriptions-item label="合同编号">CT-2026-0892</eb-descriptions-item>
      <eb-descriptions-item label="签约方">杭州星云供应链</eb-descriptions-item>
      <eb-descriptions-item label="合同金额">¥ 480,000.00</eb-descriptions-item>
    </eb-descriptions>
  </eb-page-header>
</DemoBlock>

<script setup>
import { ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const created = ref(0)
const exported = ref(false)
const onBack = () => EbMessage.info('触发返回事件')
</script>

<ApiTable title="PageHeader Props" :rows="[
  { name: 'title', desc: '主标题', type: 'string', default: '—' },
  { name: 'subtitle', desc: '副标题', type: 'string', default: '' },
  { name: 'showBack', desc: '显示左侧返回按钮', type: 'boolean', default: 'false' },
  { name: 'backText', desc: '返回按钮文字（留空时仅展示返回图标）', type: 'string', default: '' },
  { name: 'border', desc: '显示底部分割线', type: 'boolean', default: 'false' },
]" />

<ApiTable title="PageHeader Events" :rows="[
  { name: 'back', desc: '点击返回按钮时触发', type: '(event: MouseEvent) => void', default: '—' },
]" />

<ApiTable title="PageHeader Slots" :rows="[
  { name: 'breadcrumb', desc: '顶部面包屑区', type: '—', default: '—' },
  { name: 'title', desc: '自定义主标题（默认渲染 h2）', type: '—', default: '—' },
  { name: 'tags', desc: '主标题旁的状态标签区', type: '—', default: '—' },
  { name: 'actions', desc: '右侧动作区', type: '—', default: '—' },
  { name: 'default', desc: '主标题行下方的附加信息区', type: '—', default: '—' },
]" />
