# 列表工作台

配方：`workspace-list` · 版本：1.3.0 · 状态：`reference`

一屏管多条记录：按状态与关键词筛选、批量启用或删除、切换表格与看板双视图、点开一行在右侧浮层处理详情。

## 主路径

筛状态与关键词 → 批量处理或切换双视图 → 点行打开右侧浮层详情 → 编辑或删除档案

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面工作区骨架与四态（嵌入应用壳，不重复套壳） |
| `EbWidget` | 四个由真实数据计算的汇总指标卡 |
| `EbDataTable` | 表格视图主内容，带选择、列设置与分页 |
| `EbBoard` | 看板视图：按会员状态分列 |
| `EbBoardCard` | 看板视图内的会员卡片 |
| `EbSegmented` | 表格/看板视图切换与状态筛选 |
| `EbInput` | 关键词搜索筛选 |
| `EbEmptyState` | 筛选无结果与整库空态 |
| `EbPopover` | 列显示设置的渐进披露入口 |
| `EbInspectorSection` | 右侧浮层详情的信息分区 |
| `EbDialog` | 新建与编辑会员的表单对话框 |
| `EbForm` | 对话框内会员字段与校验 |
| `EbPopconfirm` | 删除前的二次确认 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头放导出与新建会员；面板打开时新建降级为次按钮，保证同屏仅一个强调主操作 |
| 2 | `widgets` | `EbDataWorkspace` | 否 | 可选汇总指标：四个等高普通 KPI 正好占满四列栅格，不放 is-wide 宽图挖洞 |
| 3 | `views` | `EbDataWorkspace` | 是 | 表格与看板真实切换对应组件分支 |
| 4 | `views-actions` | `EbDataWorkspace` | 否 | 列显示设置收在工具位 |
| 5 | `filters` | `EbDataWorkspace` | 是 | 状态筛选、关键词搜索与实际过滤结果计数同组呈现 |
| 6 | `selection-actions` | `EbDataWorkspace` | 是 | 勾选后浮现批量启用、二次确认批量删除与取消选择 |
| 7 | `default` | `EbDataWorkspace` | 是 | 表格或看板分支按 view 渲染，筛选无果替换成带清空出口的筛选空态 |
| 8 | `empty` | `EbDataWorkspace` | 是 | 整库一条记录都没有时的空态，给出导入台账与新建会员两个真实出口 |
| 9 | `inspector` | `EbDataWorkspace` | 是 | 右侧浮层详情：状态与金额在前，无边无底色 dl 字段在后，不画灰底盒 |
| 10 | `inspector-footer` | `EbDataWorkspace` | 是 | 删除（二次确认）、启用状态切换与编辑档案（打开编辑对话框） |
| 11 | `default` | `EbWidget` | 否 | 一块挂件只放一个核心数值与一句口径说明 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 筛选、表格与可选详情可用；保留挂件时与主内容节奏一致 |
| loading | 主内容替换为加载态，挂件与筛选保留结构 |
| empty | 一条记录都没有，给新建与导入两个出口 |
| error | 显示失败原因与重新加载，筛选条件保留 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 按页头操作 → 筛选 → 表格 → 详情顺序移动 |
| `↑ / ↓` | 表格内逐行移动当前行 |
| `Space` | 勾选当前行 |
| `Enter` | 打开当前行详情 |
| `Esc` | 关闭详情面板并把焦点还给触发行 |

## 禁止

- 把记录摊成等大卡片阵列代替表格
- 页头出现第二个强调主操作
- 用原生 table 重写表格
- 筛选条件平铺在页面上而不是收进工具位
- 空态与筛选无结果共用一套文案

## 验收

1. 页面作为工作区片段嵌入应用壳，不重复套 AppShell；页头主操作只有一个且面板打开时降级为次按钮
2. 挂件区只放四个等高普通 KPI 或整块省略，不留半行空格；筛选、视图切换、分页与批量操作均作用于真实数组
3. 表格无结果时与彻底空态文案不同，各自给出下一步
4. 默认详情以浮层叠加在右侧，打开与关闭都不改变主内容的宽度、位置、挂件与看板列结构（并排常驻对比需求可显式传 EbDataWorkspace 的 inspector-mode="push" 属性）
5. 所有间距、字号、圆角都来自 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/workspace-list.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-crud-list/src/pages/app/CrudListPage.vue`
