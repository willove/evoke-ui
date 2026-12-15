# 操作审计日志页

配方：`audit-log` · 版本：1.0.0 · 状态：`reference`

查看谁在什么时候改了什么，按操作类型筛选并展开变更前后值，复核高风险操作。

## 主路径

看审计总览 → 按类型筛选 → 展开变更前后值 → 定位高风险操作

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面结构、四态与筛选区 |
| `EbWidget` | 审计事件与高风险操作计数 |
| `EbSegmented` | 按操作类型筛选 |
| `EbAuditTimeline` | 按时间倒序的操作记录与字段级 diff |
| `EbEmptyState` | 筛选无结果与整体无记录 |
| `EbButton` | 刷新与空态下一步 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头只放刷新等次操作 |
| 2 | `widgets` | `EbDataWorkspace` | 是 | 审计事件总数与高风险操作数两块挂件 |
| 3 | `views` | `EbDataWorkspace` | 是 | 操作类型筛选用一组 Segmented |
| 4 | `filters` | `EbDataWorkspace` | 是 | 只放结果计数或范围说明，不再叠加第二组筛选 |
| 5 | `default` | `EbDataWorkspace` | 是 | 审计记录用 EbAuditTimeline 按时间倒序；有 diff 时允许展开 |
| 6 | `empty` | `EbDataWorkspace` | 是 | 整体无记录时给前往权限设置的下一步 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 渲染挂件、筛选与审计时间线；筛选无结果显示工作区内空态 |
| loading | 标题保留，记录区替换为加载提示并标记 aria-busy |
| empty | 无任何记录时显示说明与前往权限设置的出口 |
| error | 加载失败显示说明与重试入口，保留当前筛选值 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 按筛选 → 展开变更 → 刷新顺序移动 |
| `Enter / Space` | 切换筛选或展开/收起变更前后值 |
| `Esc` | 关闭浮层并还原焦点 |

## 禁止

- 把审计记录做成纯文本列表丢掉变更前后值
- operator / action / createdAt 缺失仍展示为空记录
- 用原生 table 重写时间线
- 写死颜色或页面级 max-width 像素

## 验收

1. 每条记录至少包含操作者、动作与时间；无操作者显示「系统」
2. 仅当存在 diff 时允许展开，before 为空时显示（空）而非 undefined
3. 高风险操作数量可一眼看到，筛选后计数与列表一致
4. 筛选无结果与整体无记录文案不同，各有下一步
5. 颜色与间距只用 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/audit-log.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`docs/components/audit-timeline.md`
