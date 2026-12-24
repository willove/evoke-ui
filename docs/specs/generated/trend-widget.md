# 迷你趋势卡

配方：`trend-widget` · 版本：1.1.0 · 状态：`reference`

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
| loading | EbWidget 内建骨架占位并设 aria-busy=true，正文（含图表）不挂载 |
| empty | EbWidget 空态文案占位（可用 #empty 插槽覆写），正文不挂载 |
| error | EbWidget 局部错误提示（role=alert）与重试按钮，点击 emit retry；正文不挂载 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab / Shift+Tab` | 聚焦挂件头部按钮或可交互图表画布，画布聚焦后方向键在数据点间巡历 |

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
