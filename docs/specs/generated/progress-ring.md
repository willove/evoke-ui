# 进度环

配方：`progress-ring` · 版本：1.0.1 · 状态：`reference`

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
| loading | 骨架占位 |
| empty | 空态占位 |
| error | 显示错误占位，图表不渲染 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 聚焦图表容器 |

## 禁止

- 进度环旁再放进度条重复表达
- 写死进度条颜色

## 验收

1. 百分比 0 到 100 之间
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
