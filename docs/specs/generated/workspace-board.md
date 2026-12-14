# 看板工作台

配方：`workspace-board` · 版本：1.0.0 · 状态：`reference`

一屏看状态流转，按列推进卡片：谁在等、谁卡住、接下来推哪一张。

## 主路径

看列分布 → 找卡点卡片 → 打开右侧上下文 → 推进到下一列

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面骨架与四态 |
| `EbWidget` | 在途总量与卡点时长 |
| `EbBoard` | 按状态分列的主内容 |
| `EbBoardCard` | 列内卡片 |
| `EbSegmented` | 负责人筛选 |
| `EbEmptyState` | 无卡片时的空态 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头只放次操作；强调主操作经应用壳的 topbar-primary 传入 |
| 2 | `widgets` | `EbDataWorkspace` | 是 | 看板已承担分布，挂件只留总量与卡点两块 |
| 3 | `views` | `EbDataWorkspace` | 否 | 看板与表格之间切换 |
| 4 | `filters` | `EbDataWorkspace` | 是 | 一组负责人或状态筛选加可见计数 |
| 5 | `default` | `EbDataWorkspace` | 是 | 看板为主内容，无卡片时替换成空态 |
| 6 | `empty` | `EbDataWorkspace` | 是 | 没有任何卡片时的空态 |
| 7 | `inspector` | `EbDataWorkspace` | 是 | 卡片上下文：金额、卡点原因、停留时长 |
| 8 | `inspector-footer` | `EbDataWorkspace` | 是 | 推进与转交，推进是唯一强调主操作 |
| 9 | `column-header` | `EbBoard` | 是 | 图标加列名加计数，计数是纯文字不加颜色 |
| 10 | `default` | `EbBoard` | 是 | 列内只放卡片，空列给一句说明而不是空盒子 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 按列渲染卡片，可打开详情 |
| loading | 主内容替换为加载态，列结构保留 |
| empty | 一张卡片都没有，给新建出口 |
| error | 显示失败原因与重新加载 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 按列顺序在卡片之间移动 |
| `Enter` | 打开当前卡片的详情 |
| `Esc` | 关闭详情并把焦点还给卡片 |

## 禁止

- 列内放非卡片内容（统计块、表单、说明段落）
- 把拖拽与数据请求写进看板骨架
- 同屏出现超过三种列色
- 窄容器下压扁卡片换取列数
- 看板与挂件重复表达同一组分布

## 验收

1. 列内只有卡片，空列有说明文字
2. 卡片优先级用旗标加文字，不只靠颜色
3. 看板宽度随容器重排列数，不出现半截列
4. 推进动作只出现在详情底部，页头不放主操作
5. 所有间距、字号、圆角都来自 --eb-* 令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/workspace-board.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-dashboard/src/pages/app/DashboardPage.vue`
