# 操作审计日志页

配方：`audit-log` · 版本：1.2.0 · 状态：`reference`

看谁在什么时候改了什么：类型与关键词筛选联动时间线和四个 KPI，展开变更前后值，空态走真实搜索无结果路径。

## 主路径

看审计总览 → 按类型筛选 → 展开变更前后值 → 定位高风险操作

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面工作区骨架与四态（嵌入应用壳，不重复套壳） |
| `EbWidget` | 四个由审计数据计算的等高 KPI |
| `EbSegmented` | #filters 槽内的操作类型筛选（全部/高风险/配置/登录） |
| `EbInput` | #filters 槽内的关键词搜索 |
| `EbAuditTimeline` | 审计时间线与变更前后值展开 |
| `EbEmptyState` | 筛选无结果与整库空态 |
| `EbDialog` | 审计保留策略设置对话框 |
| `EbSelect` | 日志保留天数选择 |
| `EbButton` | 导出、刷新与恢复操作按钮 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头放导出日志与刷新两个次操作 |
| 2 | `widgets` | `EbDataWorkspace` | 是 | 四个等高普通 KPI 占满四列栅格，不留右半空白 |
| 3 | `filters` | `EbDataWorkspace` | 是 | 类型筛选 Segmented、关键词搜索与真实结果计数放在 #filters 槽；不占用 #views 视图槽 |
| 4 | `default` | `EbDataWorkspace` | 是 | EbAuditTimeline 展示可展开 diff；筛选无结果时给一键清空筛选出口 |
| 5 | `empty` | `EbDataWorkspace` | 是 | 整库无审计记录空态，「前往权限设置」打开保留策略设置对话框并通知宿主 |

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

1. 类型筛选放在 #filters 槽与关键词搜索组合使用，不占用 #views，也不设置无数据的假分类
2. 四个 KPI 由真实记录计算并与四列栅格对齐；所有分类（含登录）都有真实 mock 数据
3. 空态通过真实搜索无匹配关键词触发，点击「清空筛选」同时清空关键词与类型筛选恢复全部记录
4. 所有间距、字号、圆角来自 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/audit-log.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`docs/components/audit-timeline.md`
