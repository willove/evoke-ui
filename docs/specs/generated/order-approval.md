# 订单审批工作台

配方：`order-approval` · 版本：0.3.0 · 状态：`reference`

让业务操作员在同一个视野内识别待处理订单、查看上下文并完成审批。

## 主路径

进入工作台 → 看挂件掌握全局 → 在看板里找到待处理订单 → 点开查看上下文 → 通过或退回 → 看到结果

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbAppShell` | 应用壳、分组导航与顶栏主操作 |
| `EbDataWorkspace` | 任务页结构与状态容器 |
| `EbWidget` | 待审批、待审金额、平均用时与近两周走势挂件 |
| `EbBoard` | 四阶段看板 |
| `EbBoardCard` | 订单卡片 |
| `EbInspector` | 订单上下文与审批操作 |
| `EbCommandPalette` | 全局命令 |
| `EbDataTable` | 表格视图的订单列表 |
| `EbChart` | 近两周每日提交与通过走势图 |
| `EbSegmented` | 视图切换与状态筛选 |
| `EbDropdown` | 视图菜单、列菜单与挂件菜单 |
| `EbPopover` | 挂件显隐与筛选 |
| `EbButton` | 操作入口 |
| `EbDialog` | 新建、退回与邀请 |
| `EbPopconfirm` | 审批二次确认 |
| `EbEmptyState` | 空态与异常 |
| `EbMessage` | 操作结果反馈 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `menu` | `EbAppShell` | 是 | 按职能分组，当前分组的子项带各级计数，点子项进入对应筛选 |
| 2 | `topbar-actions` | `EbAppShell` | 否 | 视图、分享等弱化操作，更多命令收进下拉 |
| 3 | `topbar-primary` | `EbAppShell` | 是 | 页面唯一的强调主操作：新建 |
| 4 | `aside` | `EbDataWorkspace` | 否 | 页头右侧放参与成员，每个头像的字都要读得全，末尾是邀请入口 |
| 5 | `widgets` | `EbDataWorkspace` | 是 | 一行定高挂件：三块数值挂件各配一个微图形，图表挂件占两格；行高不随内容变 |
| 6 | `views` | `EbDataWorkspace` | 是 | 表格与看板两个已实现视图，未实现的置灰 |
| 7 | `views-actions` | `EbDataWorkspace` | 是 | 挂件显隐与筛选收进气泡，筛选生效时按钮带标记 |
| 8 | `default` | `EbDataWorkspace` | 是 | 看板视图用 board 加 board-card，一排放得下的列数由宽度决定，多出的列整列滚动；表格视图用 data-table，行内只保留查看入口 |
| 9 | `inspector` | `EbDataWorkspace` | 是 | 订单上下文：状态与金额、关键字段、风险说明、审批进度 |
| 10 | `inspector-footer` | `EbDataWorkspace` | 是 | 退回 + 通过，通过需确认且文案带订单号 |
| 11 | `selection-actions` | `EbDataWorkspace` | 否 | 表格视图选择后出现批量通过与取消选择 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 看板四列与挂件区同屏，Inspector 关闭，强调主操作只有顶栏新建 |
| loading | 主区显示加载状态，Inspector 不打开 |
| empty | 一句说明 + 新建入口，Inspector 不打开 |
| error | 说明失败原因 + 重新加载，保留筛选条件 |
| selected | 卡片标出选中，Inspector 停靠右侧；页头、挂件与看板在面板左侧重新排开，视野里只有完整的内容；窄屏面板是抽屉，内容不动 |
| batch-selected | 表格视图显示已选数量与批量通过，允许取消选择 |
| approved | 卡片移入已通过列，列计数、侧栏计数与按钮状态同步 |
| rejected | 退回原因必填，卡片移回待提交列，原因写入风险说明 |
| widget-expanded | 被放大的挂件独占整行，其余挂件隐藏，还原后恢复 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Meta/Control + K` | 打开命令面板 |
| `Arrow Up / Arrow Down` | 命令面板选择 |
| `Enter / Space` | 激活聚焦的看板卡片并打开 Inspector |
| `Escape` | 关闭命令面板、气泡或 Inspector，并恢复焦点 |
| `Tab / Shift + Tab` | 窄屏 Inspector 内循环焦点 |

## 禁止

- 一屏出现两个以上强调主操作
- 把待处理数量拆成四个等大指标卡
- 挂件行整行同构，版式相同只换数值
- 看板卡片的优先级用底色胶囊，与截止胶囊抢视觉
- 靠加深分隔线来区分内容，而不是表面色差、留白与字重
- 面板停靠时盖住主内容，或让视野里出现半截列
- 默认工具栏平铺导出、打印、列设置
- 空态或异常态仍打开 Inspector
- 用 :deep 或私有 DOM 选择器修改组件内部布局
- 硬编码十六进制颜色或页面私有 max-width

## 验收

1. 首屏 5 秒内能说出当前待处理数量与下一步
2. 任意一屏同时可见的强调主操作不超过 2 个，默认态只有 1 个
3. 页头、挂件区、视图切换与看板左边缘在同一条容器边上
4. 挂件行高固定，数值挂件与图表挂件在 1440 宽下一行放完
5. 点开卡片再关闭，视图与筛选状态不丢失，焦点回到卡片
6. 面板停靠后页头、挂件与看板都排在面板左侧，视野里没有被盖住或截断的内容
7. 任意宽度下看板只显示完整的列，放不下的列整列滚动
8. 叠纸边是可选样式：默认不带，打开后挂件与看板卡片带纸边，布局不随之改动
9. 明暗主题下描边都只是提示：深色主题里卡片描边比填充至多亮 6 级
10. 新建后列计数、侧栏计数与 Inspector 同步更新
11. 审批后卡片所在列、列计数、详情状态与按钮状态同步
12. 空态与异常态有明确下一步，且不打开 Inspector
13. 明暗主题与紧凑密度下挂件内容不被裁切
14. 1281 到 390 宽度无页面横向溢出，看板在窄容器内横向滚动
15. 键盘可打开命令面板并关闭回原焦点

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/workspace-detail.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue`
