<script setup>
import LegacyDashboard from '../../examples/ebui-example-dashboard/src/pages/DashboardConsole.vue'
import dashboardLegacySource from '../../examples/ebui-example-dashboard/src/pages/DashboardConsole.vue?raw'
</script>

# 运营工作台（旧版存档页）

> 本文件为保留在仓库中的旧版介绍稿，已由主站路由排除（`srcExclude`）。当前默认场景模板为 [运营中台](/examples/dashboard)，本地 `pnpm example:ebui-dashboard` 默认入口与在线全屏预览渲染的也都是新版页面。

本页对应的旧版页面源码是 `examples/ebui-example-dashboard/src/pages/DashboardConsole.vue`（页面文件名 `DashboardConsole.vue`）。它基于早期应用布局组合，侧栏使用「云眠家居 · 运营中台」品牌，承载运营工作台、订单管理、商品列表、商品分类与营销活动等视图，模块拆分在 `src/pages/modules/` 目录下。

<DocExample :code="dashboardLegacySource">
  <LegacyDashboard />
</DocExample>

## 当前状态说明

- `DashboardConsole.vue` 仍保留在工程源码中供历史对照，但不再作为默认入口挂载。
- 新版页面统一采用云眠数科品牌、`AppShell` + `DataWorkspace` 结构与单层卡片栅格，交互与组件说明请以 `/examples/dashboard` 为准。
- 旧版页面同样读取 `src/pages/mock.js` 的本地内存数据，页面内操作只影响当前会话，刷新后不持久化。
