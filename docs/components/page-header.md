# PageHeader 页头

页面顶部标准头：支持返回入口、面包屑、主标题、状态标签、副标题、右侧动作区与底部附加内容区，用于列表页与详情页的顶部结构。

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
