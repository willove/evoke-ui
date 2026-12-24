# 订单审批工作台

配方：`order-approval` · 版本：0.6.0 · 状态：`reference`

订单审批工作区片段：四个等高 KPI 与效率趋势、看板/表格双视图按提交时间排序，Inspector 一键通过或退回；不重复套 AppShell。

## 主路径

看 KPI 与效率趋势 → 在看板/表格中找到目标订单 → 右侧上下文核对风险 → 通过或退回

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面工作区骨架与四态（纯工作区片段，嵌入应用壳不再套壳） |
| `EbWidget` | 四个由订单实时统计的等高 KPI 挂件 |
| `EbCard` | 审批效率趋势图表卡 |
| `EbChart` | 提交与通过双系列趋势图（主色 + 中性灰并带图例） |
| `EbBoard` | 按审批阶段分列的看板视图 |
| `EbBoardCard` | 列内审批订单卡片 |
| `EbDataTable` | 表格视图分支 |
| `EbSegmented` | 看板/表格切换与优先级筛选 |
| `EbInspectorSection` | 订单风险判据与字段分区 |
| `EbTag` | 优先级与阶段标签 |
| `EbPopconfirm` | 通过与退回二次确认 |
| `EbEmptyState` | 筛选空态与整库空态 |
| `EbDialog` | 新建订单对话框 |
| `EbForm` | 新建订单字段与校验 |
| `EbFormItem` | 客户与金额字段项 |
| `EbInput` | 客户名称与金额输入 |
| `EbButton` | 页头、行内与面板动作按钮 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头放导出与新建订单；面板打开时新建降级为次按钮，页头不堆放多个主操作 |
| 2 | `widgets` | `EbDataWorkspace` | 是 | 四个等高普通 KPI 占满一行四列，不混放 is-wide 宽图 |
| 3 | `views` | `EbDataWorkspace` | 是 | 看板与表格切换真实渲染对应分支 |
| 4 | `views-actions` | `EbDataWorkspace` | 是 | 展示可见单数与真实生效的排序口径说明 |
| 5 | `filters` | `EbDataWorkspace` | 是 | 优先级筛选真实过滤可见订单 |
| 6 | `default` | `EbDataWorkspace` | 是 | 顶部效率趋势卡 + 下方看板/表格/筛选空态；看板卡片列头由 EbBoard 默认列头统一渲染 |
| 7 | `empty` | `EbDataWorkspace` | 是 | 整库空态的唯一新建按钮打开真实创建对话框，创建后回到 default 并定位新单 |
| 8 | `inspector` | `EbDataWorkspace` | 是 | 风险判据 note 在前，无边无底色 dl 字段在后 |
| 9 | `inspector-footer` | `EbDataWorkspace` | 是 | 待处理订单恰好两个动作（退回、通过唯一主按钮），已通过与已退回展示结果说明 |
| 10 | `default` | `EbBoard` | 是 | 列内只放卡片，空列给一句说明 |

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

1. 根节点为 EbDataWorkspace，不套 AppShell，复制进已有应用壳不会产生双壳双侧栏
2. 页头只有一个 h1「订单审批」，品牌与标题不重复；同屏强调主操作最多一个
3. 看板/表格切换真实渲染对应组件；visibleOrders 按提交时间真实排序；优先级筛选真实过滤；「查看全部订单」清空筛选
4. 通过/退回二次确认后同步更新卡片列归属与 Inspector 风险说明；新建订单校验后真实写入数组
5. 效率趋势多系列显示图例，主色与中性灰取自计算样式解析后的 hex 值，不向 canvas 传 var() 字符串

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/order-approval.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue`
