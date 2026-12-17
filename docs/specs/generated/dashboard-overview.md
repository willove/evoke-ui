# 经营总览看板

配方：`dashboard-overview` · 版本：1.1.0 · 状态：`reference`

一屏看核心经营指标、趋势与渠道构成，并跟进重点客户。

## 主路径

看顶部 KPI → 看趋势 / 渠道图 → 切时间范围与渠道 → 跟进重点客户

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面骨架与四态 |
| `EbWidget` | 核心指标与图表挂件 |
| `EbChart` | 趋势与渠道构成图 |
| `EbSegmented` | 时间范围与渠道筛选 |
| `EbDataTable` | 重点客户跟进表 |
| `EbEmptyState` | 筛选无结果与整体空态 |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `aside` | `EbDataWorkspace` | 否 | 页头右侧放协作成员或状态摘要，不放操作按钮 |
| 2 | `actions` | `EbDataWorkspace` | 是 | 页头只放次操作；强调主操作经应用壳 topbar-primary 传入 |
| 3 | `widgets` | `EbDataWorkspace` | 是 | 四个 KPI 挂件 + 两块 is-wide 图表挂件（趋势、渠道构成） |
| 4 | `views` | `EbDataWorkspace` | 是 | 时间范围切换放在视图行 |
| 5 | `filters` | `EbDataWorkspace` | 是 | 渠道筛选与结果计数，最多一组 |
| 6 | `default` | `EbDataWorkspace` | 是 | 重点客户跟进表，筛选无果时替换成空态 |
| 7 | `empty` | `EbDataWorkspace` | 是 | 整体无数据时给接入数据源或切换时间范围的下一步 |
| 8 | `default` | `EbWidget` | 是 | KPI 挂件只放核心数值与一句趋势，不塞操作按钮 |
| 9 | `default` | `EbChart` | 是 | 趋势图用 line / area，渠道构成用 pie / doughnut；选项不写死颜色 |

## 状态矩阵

| 状态 | 行为 |
| --- | --- |
| default | 挂件、图表、筛选与跟进表同时可用 |
| loading | 主内容替换为加载态，页面标题与骨架保留 |
| empty | 无经营数据时替换为空态，给接入数据源或切换时间范围出口 |
| error | 显示失败原因与重新加载，筛选与时间范围保留 |

## 键盘路径

| 按键 | 行为 |
| --- | --- |
| `Tab` | 按页头操作 → 范围切换 → 渠道筛选 → 跟进表顺序移动 |
| `← / →` | 在范围或渠道选项之间切换 |
| `Esc` | 关闭浮层并还原焦点 |

## 禁止

- 把核心指标摊成等大卡片阵列代替数据挂件
- 页头出现第二个强调主操作
- 用原生 table 重写跟进表
- 在图表 options 里写死颜色或绕过 EbChart 手绘
- 空态与筛选无结果共用一套文案

## 验收

1. 第一行四个 KPI 挂件，第二行两块图表明细挂件，视觉重心明确
2. 趋势图表达时间变化，渠道构成用占比图且组成项不超过 5 个
3. 时间范围与渠道筛选只各留一组，不铺满工具栏
4. 筛选无结果与整体无数据文案不同，各自给出下一步
5. 所有间距、字号、圆角都来自 --eb-* 令牌，图表颜色走主题令牌

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/dashboard-overview.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-dashboard/src/pages/app/DashboardPage.vue`
