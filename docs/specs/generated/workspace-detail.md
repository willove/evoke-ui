# 单据详情与审批

配方：`workspace-detail` · 版本：1.0.0 · 状态：`reference`

看一条记录做决定：单据正文在左，判据与审批动作在右，两边不重复。

## 主路径

读正文与明细 → 看流转与风险提示 → 驳回、转交或通过

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面骨架与四态 |
| `EbWidget` | 单据金额与停留时长 |
| `EbDataTable` | 单据明细行 |
| `EbEmptyState` | 单据不存在或已撤回 |
| `EbTag` | 单据状态与优先级 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头只放次操作（返回），强调主操作留给审批区 |
| 2 | `widgets` | `EbDataWorkspace` | 否 | 最多两块：单据金额与停留时长 |
| 3 | `default` | `EbDataWorkspace` | 是 | 一块表面承托正文，内部靠留白分组，不画分隔线 |
| 4 | `empty` | `EbDataWorkspace` | 是 | 单据不存在时给出返回出口 |
| 5 | `inspector` | `EbDataWorkspace` | 是 | 判据在前（金额、超时、风险提示），流转记录在后 |
| 6 | `inspector-footer` | `EbDataWorkspace` | 是 | 驳回、转交、通过；通过是唯一强调主操作 |
| 7 | `default` | `EbWidget` | 否 | 一块挂件只放一个数值 |
| 8 | `toolbar` | `EbDataTable` | 否 | 明细表不需要分页时关掉分页与总数 |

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

1. 强调主操作只在审批区，页头只有次操作
2. 正文每个字段只出现一次，Inspector 不重复
3. 流转记录按时间正序，未完成的那一步没有勾选态
4. 驳回需要二次确认并说明后果
5. 所有间距、字号、圆角都来自 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/workspace-detail.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue`
