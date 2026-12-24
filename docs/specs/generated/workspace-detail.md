# 单据详情与审批

配方：`workspace-detail` · 版本：1.2.0 · 状态：`reference`

看一条单据做决定：无框文档正文在左，非模态对照 Inspector（无遮罩不锁滚动）在右，审批后双侧状态同步。

## 主路径

读正文与明细 → 看流转与风险提示 → 驳回、转交或通过

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面工作区骨架、四态与非模态 Inspector 容器 |
| `EbWidget` | 单据金额、件数、停留与预算偏差四个等高 KPI |
| `EbDataTable` | 单据明细行表格 |
| `EbEmptyState` | 单据不存在或已撤回的空态 |
| `EbTag` | 单据状态标签（正文与 Inspector 同步） |
| `EbInspectorSection` | 审批判据与流转记录分区 |
| `EbPopconfirm` | 通过与驳回的二次确认 |
| `EbDialog` | 转交审批人对话框 |
| `EbSelect` | 转交人选择 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头只放次操作（返回列表、打开审批上下文），强调主操作留给 Inspector |
| 2 | `widgets` | `EbDataWorkspace` | 否 | 四个等高普通 KPI 正好占满四列栅格，不留右半空白 |
| 3 | `default` | `EbDataWorkspace` | 是 | 无外层描边与底色的文档正文（.sk-sheet 只保留纵向间距），内部靠留白分组 |
| 4 | `empty` | `EbDataWorkspace` | 是 | 单据不存在时给出返回出口（页头返回此时隐藏，避免同名双按钮） |
| 5 | `inspector` | `EbDataWorkspace` | 是 | 判据在前（状态、金额、节点），流转记录在后；dl 无边无底色 |
| 6 | `inspector-footer` | `EbDataWorkspace` | 是 | 驳回（二次确认）、转交（对话框选人）、通过（二次确认唯一主按钮）；处理后显示结果与撤销入口 |
| 7 | `default` | `EbWidget` | 否 | 一块挂件只放一个核心数值与口径说明 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 正文、明细与审批区同时可用 |
| loading | 正文替换为加载态，Inspector 结构保留 |
| empty | 单据不存在或已撤回，给返回出口 |
| error | 显示失败原因与重新加载，审批动作禁用 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 正文 → 明细 → 审批动作顺序移动 |
| `Enter` | 触发当前审批动作并弹出二次确认 |
| `Esc` | 关闭二次确认，不改变单据状态 |

## 禁止

- 正文里出现编辑态或第二次提交入口
- 审批主操作跑到页头
- 用分隔线把正文切成条块
- Inspector 与正文重复同一组字段
- 把风险提示写成没有任何动作指向的说明段

## 验收

1. 强调主操作只在 Inspector 底部审批区，页头只有次操作
2. 正文状态 Tag 与 Inspector 状态 Tag 同源联动（待审批 / 已通过 / 已驳回）
3. 默认 Inspector 为非模态对照面板（:inspector-modal="false"），不铺遮罩不锁滚动，关闭与 Esc 焦点归还正常
4. 驳回需要二次确认并说明后果，转交通过对话框真实更新当前审批人
5. 正文 .sk-sheet 不叠加外层卡片框；所有间距、字号、圆角来自 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/workspace-detail.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue`
