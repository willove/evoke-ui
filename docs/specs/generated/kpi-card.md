# KPI 指标卡

配方：`kpi-card` · 版本：1.1.1 · 状态：`reference`

看一个核心数值及其同比或环比变化，可选迷你趋势。

## 主路径

看数值 → 看涨跌徽标 → 确认趋势

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbStatistic` | 大数字 |
| `EbWidget` | 卡片壳 |
| `EbChart` | 迷你趋势（sparkline / line） |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `default` | `EbWidget` | 是 | 卡片壳 |
| 2 | `default` | `EbStatistic` | 是 | 大数字+单位 |
| 3 | `default` | `EbChart` | 否 | 迷你趋势（sparkline 或 line），可选 |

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

- 一个卡片放两个以上核心数值
- 迷你趋势图比大数字抢眼
- 写死图表色值

## 验收

1. 卡片内只有一个核心数值
2. 图表不写 color/gridColor
3. 涨跌用 delta 徽标

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/kpi-card.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-dashboard/src/pages/app/DashboardPage.vue`
