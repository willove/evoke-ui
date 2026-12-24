<script setup>
import MemberLedger from '@example-page/crud-list'
import memberLedgerSource from '@example-page/crud-list?raw'
</script>

# 会员资产台账

云眠数科「会员资产台账」是会员运营与客户成功团队的档案维护页面，页面源码位于 `examples/ebui-example-crud-list/src/pages/app/CrudListPage.vue`。它在同一工作区内完成会员查询、状态与等级筛选、表格与等级看板切换、批量维护以及会员的新建、编辑、删除、导入和导出。

## 在线预览

<a class="bd-live-link" href="/examples/live/crud-list">在全屏实时预览中打开「会员资产台账」</a>

<DocExample :code="memberLedgerSource">
  <MemberLedger />
</DocExample>

## 真实使用场景

适合会员规模数百至数万、需要按账户状态与等级进行日常维护的零售或服务型企业：客服主管按「待审核」筛选集中审核新注册会员，会员运营在「表格 / 等级看板」之间切换查看铂金、黄金、普通三档分布，对高余额会员核对储值资产，并定期按当前筛选口径导出 CSV 归档。

## 交互与组合要点

- **品牌与标题层级**：侧栏品牌统一为「云眠数科」（副标「会员资产中心」），面包屑固定为「云眠数科 / 会员管理」，页面主标题固定为「会员台账」，三者不再重复；账户邮箱统一使用 `@yunmian.cn`。
- **单一状态源、五处一致**：账户状态只有 `statusFilter` 一个状态变量。侧栏「会员状态」菜单项的 `index` 与 `statusFilter` 取值一致，并通过应用壳 `:active-menu="statusFilter"` 受控同步；主区状态 `Segmented` 绑定同一个 `v-model`。因此侧栏高亮、状态 Segmented、表格数据、`hasFilter` 筛选小圆点与「清空筛选」按钮永远一致，不会再出现侧栏停在「已启用」而表格已变回全部的情况。
- **筛选层级清晰**：`#views` 只负责「表格 / 等级看板」真实视图切换（看板按铂金、黄金、普通三列渲染会员卡片）；`#filters` 放状态 Segmented、关键词输入框与「筛选」弹层入口，等级与部门收进筛选弹层，结果计数居右；`hasFilter` 覆盖关键词、状态、等级、部门四项条件。
- **导入与导出各司其职**：页头顶栏只有主按钮「新建会员」和次按钮「导出 CSV」。点击「导出 CSV」**不弹窗**，直接按当前筛选结果生成 CSV Blob 文件下载；「批量导入」只在侧栏辅助区保留一个入口，弹窗列出 3 位待导入会员明细，主按钮「确认导入」点击后真实写入 3 位新会员并刷新列表与 KPI。
- **KPI 与视觉克制**：4 个普通等高 KPI（会员总数、高等级会员、储值余额合计、待审核会员）全部由 `allMembers` 计算，统一数值排版，无装饰柱图和隐藏图例；等级看板列图标统一中性色，卡片不贴紧急红标，等级与状态标签收敛为浅色小标签。
- **表格与档案面板**：表格支持列设置（`#views-actions`）、分页、多选后的批量启用与二次确认批量删除；点击行、看板卡或命令面板结果打开右侧 Inspector，可查看完整档案、审核启用/禁用账户、编辑或删除。筛选为空时表格与看板进入同一个带「清空筛选」按钮的空态分支。
- **唯一明暗入口**：明暗切换仅在侧栏底部账户区，只切换文档根节点 `dark` 类；顶栏与菜单不再重复放置主题或全局排版开关。

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| [AppShell](/components/app-shell) | 应用壳：云眠数科品牌、会员状态导航（与主区 Segmented 共享同一状态）、导入与刷新入口、账户与明暗切换 |
| [DataWorkspace](/components/data-workspace) | 任务工作区：页头、4 KPI 挂件、视图切换、列设置与筛选行、批量条、表格/看板主体、筛选空态与 Inspector |
| [Widget](/components/widget) | 4 个等高指标卡：会员总数、高等级会员、储值余额合计、待审核会员 |
| [Board](/components/board) + [BoardCard](/components/board-card) | 等级看板：铂金 / 黄金 / 普通三列，中性列图标 |
| [DataTable](/components/data-table) | 会员主表：多选、分页、显示列配置、状态与等级插槽、编辑入口；主表格在 `framed` 工作区内保持单层外框 |
| [Segmented](/components/segmented) + [Input](/components/input) + [Select](/components/select) | 表格/看板切换、账户状态筛选、关键词实时过滤、弹层内等级与部门筛选 |
| [Popover](/components/popover) + [Checkbox](/components/checkbox) | 列设置与更多筛选弹层，筛选生效时入口显示主色小圆点 |
| [Dialog](/components/dialog) + [Radio](/components/radio) | 新建/编辑会员共用表单弹窗、批量导入确认弹窗 |
| [CommandPalette](/components/command-palette) | 顶栏搜索打开命令面板，支持全量会员姓名/手机号检索并直达档案 |
| [EmptyState](/components/empty-state) | 筛选无结果与整体空数据两种不同文案的占位 |

## 本地运行

```bash
pnpm example:ebui-crud-list   # 默认 Vite 开发服务，端口 8622
```

启动后打开 `http://localhost:8622/`（默认 `index.html`）就是当前页面，与在线 `/examples/live/crud-list` 相同；访问 `/app.html` 看到的也是同一组件，无需手动改路径。

```text
examples/ebui-example-crud-list/
  index.html                  # 默认入口 → src/main.js → src/App.vue → CrudListPage.vue
  app.html                    # 同样挂载 src/pages/app/CrudListPage.vue
  src/
    App.vue                   # 直接挂载新版 CrudListPage，无额外演示顶栏
    pages/
      app/
        CrudListPage.vue      # 本页预览的源码
      mock.js                 # 会员本地内存库与查询、增删改函数
```

## 数据边界与接入真实业务

- **本地内存状态流转**：页面挂载时调用 `fetchMembers` 从本地内存库读取会员；新建、编辑、导入、删除与状态切换写入当前会话内存库后重新拉取列表，刷新浏览器即恢复初始 44 位会员数据，不落库也不持久化到本地存储。
- **CSV 导出边界**：「导出 CSV」导出的是当前前端筛选条件下的全部会员（含未翻页部分），由浏览器本地生成下载文件。
- **四态骨架预览**：地址后追加 `?state=loading`、`?state=empty`、`?state=error` 可查看对应工作区状态，正常访问不显示状态调试按钮。
- 接入真实服务时，把 `mock.js` 的 `fetchMembers / createMember / updateMember / removeMembers` 替换为接口请求并保持函数签名不变；若改为服务端分页，将关键词、状态、等级、部门作为查询参数传入即可。
