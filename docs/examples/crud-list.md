<script setup>
import LegacyMemberList from '../../examples/ebui-example-crud-list/src/pages/MemberListPage.vue'
import memberLegacySource from '../../examples/ebui-example-crud-list/src/pages/MemberListPage.vue?raw'
</script>

# 标准 CRUD 列表（旧版存档页）

> 本文件为保留在仓库中的旧版介绍稿，已由主站路由排除（`srcExclude`）。当前默认场景模板为 [会员资产台账](/examples/crud-list)，本地 `pnpm example:ebui-crud-list` 默认入口与在线全屏预览渲染的也都是新版页面。

本页对应的旧版页面源码是 `examples/ebui-example-crud-list/src/pages/MemberListPage.vue`（页面文件名 `MemberListPage.vue`）。它以 `PageHeader`、`SearchFilter`、`SectionCard` 与 `DataTable` 组合实现传统的上方搜索筛选、下方分页表格的会员 CRUD 页，数据源为同工程 `src/pages/mock.js` 的内存会员库。

<DocExample :code="memberLegacySource">
  <LegacyMemberList />
</DocExample>

## 当前状态说明

- `MemberListPage.vue` 仍保留在工程源码中供历史对照，但不再作为 `src/App.vue` 的默认挂载组件。
- 新版会员资产台账统一使用云眠数科品牌、`AppShell` + `DataWorkspace` 结构，并理顺了侧栏状态筛选与主区筛选的单一数据源，详细说明见 `/examples/crud-list`。
- 旧版页面的增删改同样只修改当前会话的内存数组，刷新浏览器后恢复初始数据，不写入后端或持久化存储。
