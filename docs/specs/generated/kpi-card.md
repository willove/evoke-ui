# KPI 指标卡

配方：`kpi-card` · 版本：1.3.0 · 状态：`reference`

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
| 3 | `default` | `EbChart` | 否 | 可选迷你趋势：trend 非空时渲染 sparkline（默认示例含 trend，故 runtime 断言 canvasPainted） |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 正常渲染 |
| loading | EbWidget 内建骨架占位并设 aria-busy=true，正文（含图表）不挂载 |
| empty | EbWidget 空态文案占位（可用 #empty 插槽覆写），正文不挂载 |
| error | EbWidget 局部错误提示（role=alert）与重试按钮，点击 emit retry；正文不挂载 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab / Shift+Tab` | 聚焦挂件头部按钮或可交互图表画布，画布聚焦后方向键在数据点间巡历 |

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
