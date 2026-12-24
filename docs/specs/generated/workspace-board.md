# 看板工作台

配方：`workspace-board` · 版本：1.2.0 · 状态：`reference`

一屏看状态流转并推进卡片：四个等高 KPI 与停留时长图看全局，看板/表格双视图与负责人筛选实时过滤，右侧浮层推进与转交。

## 主路径

看列分布 → 找卡点卡片 → 打开右侧上下文 → 推进到下一列

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面工作区骨架与四态（嵌入应用壳，不重复套壳） |
| `EbWidget` | 四个由卡片数据计算的等高 KPI 挂件 |
| `EbCard` | 各阶段平均停留时长图表卡（主内容顶部） |
| `EbChart` | 单系列主色柱状图 |
| `EbBoard` | 按状态分列的看板主视图 |
| `EbBoardCard` | 列内订单卡片 |
| `EbDataTable` | 表格视图分支，与看板共用筛选结果 |
| `EbSegmented` | 看板/表格视图切换与负责人筛选 |
| `EbInspectorSection` | 右侧浮层上下文分区 |
| `EbDialog` | 新建履约订单对话框 |
| `EbEmptyState` | 筛选无结果与整库空态 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头放导出与新建订单；面板打开时新建降级为次按钮 |
| 2 | `widgets` | `EbDataWorkspace` | 是 | 四个等高普通 KPI 占满四列栅格，绝不把 is-wide 宽图放进挂件栅格 |
| 3 | `views` | `EbDataWorkspace` | 是 | 看板与表格切换真实渲染对应组件分支 |
| 4 | `filters` | `EbDataWorkspace` | 是 | 负责人筛选真实过滤卡片并同步更新计数与图表 |
| 5 | `default` | `EbDataWorkspace` | 是 | 顶部时效图表卡 + 下方看板或表格，筛选无果给清空筛选空态 |
| 6 | `empty` | `EbDataWorkspace` | 是 | 整库无卡片时的空态，新建订单打开真实创建对话框 |
| 7 | `inspector` | `EbDataWorkspace` | 是 | 卡片上下文：卡点判据、优先级与无边无底色 dl 字段 |
| 8 | `inspector-footer` | `EbDataWorkspace` | 是 | 转交真实轮换负责人，推进到下一列真实迁移卡片列归属 |
| 9 | `default` | `EbBoard` | 是 | 列内只放订单卡片，空列给一句说明而不是空盒子 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 按列渲染卡片，可打开详情 |
| loading | 主内容替换为加载态，列结构保留 |
| empty | 一张卡片都没有，给新建出口 |
| error | 显示失败原因与重新加载 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 按列顺序在卡片之间移动 |
| `Enter` | 打开当前卡片的详情 |
| `Esc` | 关闭详情并把焦点还给卡片 |

## 禁止

- 列内放非卡片内容（统计块、表单、说明段落）
- 把拖拽与数据请求写进看板骨架
- 同屏出现超过三种列色
- 窄容器下压扁卡片换取列数
- 看板与挂件重复表达同一组分布

## 验收

1. 页面作为工作区片段嵌入应用壳，不重复套 AppShell；同屏强调主操作不超过一个
2. 挂件区只放四个等高普通 KPI，无挖洞；时效图表放在主内容区独立卡片中且使用单色主色
3. 看板与表格视图切换渲染对应组件，负责人筛选同时过滤卡片、表格与 KPI
4. 推进动作真实改变卡片所在列，转交真实改变负责人；页头在面板打开时不与 Inspector 并列两个主按钮
5. 所有间距、字号、圆角都来自 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/workspace-board.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-dashboard/src/pages/app/DashboardPage.vue`
