# 订单审批工作台

配方：`order-approval` · 版本：0.4.0 · 状态：`reference`

让业务操作员在同一个视野内识别待处理订单、查看上下文并完成审批。

## 主路径

进入工作台 → 看挂件掌握全局 → 在看板里找到待处理订单 → 点开查看上下文 → 通过或退回 → 看到结果

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbAppShell` | 应用壳、菜单与顶栏主操作 |
| `EbDataWorkspace` | 任务页结构、四态与 Inspector 上下文 |
| `EbWidget` | 待审批数量与近两周走势挂件 |
| `EbBoard` | 按审批阶段分列的订单看板 |
| `EbBoardCard` | 订单卡片 |
| `EbInspector` | 单笔订单审批上下文 |
| `EbInspectorSection` | 审批判据与字段分段 |
| `EbChart` | 近两周提交与通过走势图 |
| `EbSegmented` | 看板与表格视图切换 |
| `EbTag` | 优先级与状态标记 |
| `EbEmptyState` | 筛选无结果与整体空态 |
| `EbButton` | 页头次操作与 Inspector 审批动作 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `menu` | `EbAppShell` | 是 | 审批中心导航，只放与审批相关的分组 |
| 2 | `topbar-primary` | `EbAppShell` | 是 | 强调主操作「新建订单」放应用壳顶栏，页头不再重复 |
| 3 | `widgets` | `EbDataWorkspace` | 是 | 待审批数量挂件 + 近两周走势挂件，两块即可 |
| 4 | `views` | `EbDataWorkspace` | 是 | 看板与表格视图切换 |
| 5 | `views-actions` | `EbDataWorkspace` | 是 | 只放结果计数或排序说明，不放第二个主操作 |
| 6 | `default` | `EbDataWorkspace` | 是 | 按审批阶段分列的订单看板；筛选无结果改为工作区内空态 |
| 7 | `inspector` | `EbDataWorkspace` | 是 | 选中订单的判据与风险在前、字段在后 |
| 8 | `inspector-footer` | `EbDataWorkspace` | 是 | 退回 / 通过动作，仅在选中订单时出现 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 渲染挂件、阶段看板与当前选中订单的 Inspector |
| loading | 标题保留，主内容替换为加载提示并标记 aria-busy |
| empty | 无订单时显示空态与新建入口，不绘制空阶段列 |
| error | 显示失败说明与重新加载，触发 retry 事件 |
| selected | 选中订单时 Inspector 展示判据与审批动作 |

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

可直接复制：`packages/evoke-business-ui/contracts/skeletons/order-approval.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue`
