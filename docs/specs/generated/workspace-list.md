# 列表工作台

配方：`workspace-list` · 版本：1.1.0 · 状态：`reference`

一屏管多条记录：看汇总、按状态筛选、批量修改、点开一行看详情。

## 主路径

看汇总挂件 → 切状态筛选 → 勾选批量处理 → 点行打开右侧详情

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面骨架与四态 |
| `EbWidget` | 汇总挂件，三数值加一块图表 |
| `EbDataTable` | 主内容表格，带选择与分页 |
| `EbSegmented` | 视图切换与状态筛选 |
| `EbEmptyState` | 空态与筛选无结果 |
| `EbPopover` | 列设置的渐进披露入口 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `aside` | `EbDataWorkspace` | 否 | 页头右侧放协作成员或状态摘要，不放操作按钮 |
| 2 | `actions` | `EbDataWorkspace` | 是 | 页头只放次操作；强调主操作经应用壳的 topbar-primary 传入 |
| 3 | `widgets` | `EbDataWorkspace` | 是 | 一行定高挂件，图表挂件加 .is-wide 占两格 |
| 4 | `views` | `EbDataWorkspace` | 是 | 表格与看板之间切换 |
| 5 | `views-actions` | `EbDataWorkspace` | 否 | 列设置这类低频入口收进工具位 |
| 6 | `filters` | `EbDataWorkspace` | 是 | 当前视图内的一组高频筛选加结果计数 |
| 7 | `selection-actions` | `EbDataWorkspace` | 是 | 勾选后浮现，不压内容 |
| 8 | `default` | `EbDataWorkspace` | 是 | 表格为主内容，筛选无果时替换成空态 |
| 9 | `empty` | `EbDataWorkspace` | 是 | 一条记录都没有时的空态，要给出下一步 |
| 10 | `inspector` | `EbDataWorkspace` | 是 | 点行后停靠的详情，一层淡底承托，内部不画分隔线 |
| 11 | `inspector-footer` | `EbDataWorkspace` | 是 | 详情侧的编辑与删除，主操作不超过一个 |
| 12 | `default` | `EbWidget` | 是 | 一个挂件只放一个核心数值加一句趋势 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 挂件、筛选、表格与详情同时可用 |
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

1. 强调主操作在应用壳顶栏，工作区页头只有次操作
2. 挂件行四块版式不同，图表挂件占两格
3. 表格无结果时与彻底空态文案不同，各自给出下一步
4. 详情以浮层叠加在右侧，打开与关闭都不改变主内容的宽度、位置、挂件与看板列结构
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
