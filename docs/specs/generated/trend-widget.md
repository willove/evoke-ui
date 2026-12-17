# 迷你趋势卡

配方：`trend-widget` · 版本：1.0.1 · 状态：`reference`

看一条折线或柱状的近期走势。

## 主路径

看走势方向 → 可选悬浮看数值

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbChart` | 迷你趋势图 |
| `EbWidget` | 卡片壳 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `default` | `EbWidget` | 是 | 卡片壳 flush 贴底 |
| 2 | `default` | `EbChart` | 是 | line 或 bar widgetOptions 包装 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 正常渲染 |
| loading | 骨架占位 |
| empty | 空态占位 |
| error | 显示错误占位，图表不渲染 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 聚焦图表容器 |

## 禁止

- 图表带图例
- 写死图表色值
- 带精确数值轴刻度

## 验收

1. 图表通过 widgetOptions 包装
2. 图例不显示
3. 进场动画关闭

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/trend-widget.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue`
