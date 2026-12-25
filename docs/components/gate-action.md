# GateAction 门控按钮

带行动前提与解锁条件的门控按钮。当操作因权限、前置确认或证据未齐备而暂不可执行时，除了禁用按钮本身，还在同排展示具体解锁原因，让使用者和 AI Agent 都能理解当前为何不可点击。底层基于 `Button` 渲染。

## 基础用法

普通无门控场景直接使用 `Button`；需要解释禁用原因时使用 `GateAction`，并传入 `disabled` 与 `disabled-reason`。

<DemoBlock>
  <div style="display: flex; flex-wrap: wrap; gap: 24px; align-items: center;">
    <eb-gate-action disabled disabled-reason="需先完成双人复核">提交发布</eb-gate-action>
    <eb-gate-action>确认执行</eb-gate-action>
  </div>
</DemoBlock>

## 外观与尺寸

`variant` 支持 `primary`（默认）、`default`、`soft`、`danger`、`link`，`size` 支持 `small`、`default`、`large`（不传时跟随全局配置），也可开启 `pill` 胶囊形态与 `loading` 加载态。

<DemoBlock>
  <div style="display: grid; gap: 16px;">
    <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: center;">
      <eb-gate-action variant="primary">主要操作</eb-gate-action>
      <eb-gate-action variant="default">默认按钮</eb-gate-action>
      <eb-gate-action variant="soft">柔和按钮</eb-gate-action>
      <eb-gate-action variant="danger" disabled disabled-reason="存在未处理的高风险告警">强制下线</eb-gate-action>
      <eb-gate-action variant="link">查看详情</eb-gate-action>
    </div>
    <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: center;">
      <eb-gate-action size="small" pill>小尺寸胶囊</eb-gate-action>
      <eb-gate-action size="large" :loading="true">处理中</eb-gate-action>
      <eb-gate-action native-type="submit" variant="default">提交表单</eb-gate-action>
    </div>
  </div>
</DemoBlock>

## 解锁原因与自定义插槽

`disabled` 为 `true` 且 `disabled-reason` 非空时，原因文本会以 `role="note"` 展示在按钮旁，并通过 `aria-describedby` 与按钮关联，同时在容器上输出 `data-disabled-reason`。可用 `#reason` 插槽自定义原因内容，`#icon` 插槽自定义按钮图标，默认插槽为按钮文字。

<DemoBlock>
  <div style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start;">
    <eb-gate-action variant="danger" disabled disabled-reason="需安全负责人审批">
      删除生产环境数据
      <template #reason>
        需安全负责人审批 · <strong>工单 #SEC-2048</strong>
      </template>
    </eb-gate-action>
    <eb-gate-action variant="primary" @click="clicked = true">可执行操作</eb-gate-action>
    <span v-if="clicked" style="font-size: 13px; color: var(--eb-text-color-secondary);">已触发 click 事件</span>
  </div>
</DemoBlock>

<script setup>
import { ref } from 'vue'

const clicked = ref(false)
</script>

## API

<ApiTable title="GateAction Props" :rows="[
  { name: 'variant', desc: '按钮视觉变体', type: 'primary | default | soft | danger | link', default: 'primary' },
  { name: 'size', desc: '尺寸档位，不传时跟随 ConfigProvider', type: 'small | default | large', default: 'undefined' },
  { name: 'nativeType', desc: '原生 button 的 type 属性', type: 'button | submit | reset', default: 'button' },
  { name: 'disabled', desc: '是否禁用按钮', type: 'boolean', default: 'false' },
  { name: 'loading', desc: '是否处于加载态', type: 'boolean', default: 'false' },
  { name: 'pill', desc: '是否使用胶囊圆角', type: 'boolean', default: 'false' },
  { name: 'disabledReason', desc: '禁用/门控时的解锁条件说明，仅 disabled 为 true 且非空时显示', type: 'string', default: 'undefined' },
]" />

<ApiTable title="Slots" :rows="[
  { name: 'default', desc: '按钮文字内容', type: '—', default: '—' },
  { name: 'icon', desc: '自定义按钮图标', type: '—', default: '—' },
  { name: 'reason', desc: '自定义禁用原因内容，优先于 disabledReason 文本', type: '—', default: '—' },
]" />

<ApiTable title="Events" :rows="[
  { name: 'click', desc: '点击可用按钮时触发，禁用态下不会触发', type: '(event: MouseEvent) => void', default: '—' },
]" />
