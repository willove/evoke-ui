<script setup>
import LegacyApprovalConsole from '../../examples/ebui-example-approval/src/pages/ApprovalConsole.vue'
import approvalLegacySource from '../../examples/ebui-example-approval/src/pages/ApprovalConsole.vue?raw'
</script>

# 报销审批（旧版存档页）

> 本文件为保留在仓库中的旧版介绍稿，已由主站路由排除（`srcExclude`）。当前默认场景模板为 [订单审批](/examples/approval)，本地 `pnpm example:ebui-approval` 默认入口与在线全屏预览渲染的也都是新版页面。

本页对应的旧版页面源码是 `examples/ebui-example-approval/src/pages/ApprovalConsole.vue`（页面文件名 `ApprovalConsole.vue`）。它是早期面向行政报销场景的审批页面，侧栏品牌为「云眠研发 · 报销与审批」，包含「我的申请」与「审批中心」等视图，业务数据来自同目录 `mock.js` 而非新版订单审批数据。

<DocExample :code="approvalLegacySource">
  <LegacyApprovalConsole />
</DocExample>

## 当前状态说明

- `ApprovalConsole.vue` 仍保留在工程源码中供历史对照，但不再作为默认入口渲染。
- 新版订单审批统一为云眠数科品牌，围绕订单「待提交、待审批、风险核对、已通过」四阶段流转，详细交互与运行说明见 `/examples/approval`。
- 旧版页面的审批操作只修改当前会话的本地内存状态，刷新浏览器即重置，不具备持久化能力。
