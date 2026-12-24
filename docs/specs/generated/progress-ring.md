# 进度环

配方：`progress-ring` · 版本：1.2.0 · 状态：`reference`

看单个指标的完成百分比。

## 主路径

看百分比 → 看标签确认指标名

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbProgress` | 进度环 |
| `EbWidget` | 卡片壳 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `default` | `EbWidget` | 是 | 卡片壳 |
| 2 | `default` | `EbProgress` | 是 | circle 形态 |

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
| `Tab / Shift+Tab` | 移动到挂件内重试等操作按钮；进度环本体以 role=progressbar 与 aria-valuenow 朗读 |

## 禁止

- 进度环旁再放进度条重复表达
- 写死进度条颜色

## 验收

1. percent 先归一到 0–100，progressbar 的 aria-valuenow、视觉比例与中心文字一致
2. 进度色走主题色
3. 标签不遮环

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/progress-ring.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`docs/components/progress.md`
