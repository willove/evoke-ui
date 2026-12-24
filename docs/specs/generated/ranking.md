# 排行榜

配方：`ranking` · 版本：1.2.0 · 状态：`reference`

看多个类目的数值排序与差距。

## 主路径

看排名 → 比较条形长度 → 找头部与尾部

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbChart` | 横向条形图 |
| `EbWidget` | 卡片壳 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `default` | `EbWidget` | 是 | 卡片壳 |
| 2 | `default` | `EbChart` | 是 | 横向条形图 horizontal-bar |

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

- 排序不按值从大到小
- 写死图表色值
- 类目超过 8 项仍硬塞进单卡排行（应先做 Top N 聚合或“查看全部”入口）

## 验收

1. 类目按值从大到小排列
2. 图表不写 color/gridColor
3. use widgetOptions 包装

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/ranking.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-crud-list/src/pages/app/CrudListPage.vue`
