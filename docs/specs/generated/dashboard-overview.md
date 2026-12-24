# 经营总览看板

配方：`dashboard-overview` · 版本：1.2.0 · 状态：`reference`

一屏看核心经营指标、趋势与渠道构成，并跟进重点客户；时间范围与渠道筛选联动 KPI 与图表，主内容区承载图表与客户表。

## 主路径

看顶部 KPI → 看趋势 / 渠道图 → 切时间范围与渠道 → 跟进重点客户

## 使用组件

| 组件 | 角色 |
| --- | --- |
| `EbDataWorkspace` | 页面工作区骨架与四态（嵌入应用壳，不重复套壳） |
| `EbWidget` | 四个等高核心 KPI 挂件（随时间范围与渠道联动） |
| `EbCard` | 主内容区顶部趋势与渠道构成图表卡 |
| `EbSectionCard` | 重点客户跟进表区块容器（padding=false） |
| `EbChart` | 单主色成交趋势线图与主色梯度渠道环图 |
| `EbSegmented` | 时间范围与渠道筛选 |
| `EbInput` | 客户关键词搜索 |
| `EbDataTable` | 重点客户跟进表（含成交金额列） |
| `EbEmptyState` | 筛选无结果与整体空态 |
| `EbDialog` | 客户跟进记录对话框 |
| `EbTag` | 客户等级标签（重点主色、普通中性） |

## 结构

| 顺序 | 槽位 | 组件 | 必需 | 规则 |
| --- | --- | --- | --- | --- |
| 1 | `actions` | `EbDataWorkspace` | 是 | 页头只放导出次操作 |
| 2 | `widgets` | `EbDataWorkspace` | 是 | 只放四个等高普通 KPI 挂件占满一行，绝不放 is-wide 宽图挖洞 |
| 3 | `views` | `EbDataWorkspace` | 是 | 时间范围切换放在视图行并真实联动 KPI 与图表 |
| 4 | `filters` | `EbDataWorkspace` | 是 | 渠道筛选（tab 角色）与关键词搜索、结果计数同组 |
| 5 | `default` | `EbDataWorkspace` | 是 | 上方两栏图表行（左趋势 2fr 右环图 1fr），下方重点客户跟进表；筛选无果给清空出口 |
| 6 | `empty` | `EbDataWorkspace` | 是 | 整体无数据时给接入数据源真实恢复出口 |
| 7 | `default` | `EbWidget` | 是 | KPI 挂件只放核心数值与一句口径说明 |
| 8 | `default` | `EbChart` | 是 | 趋势用单系列 line 不指定 color，渠道环图用 pieData 配主色 light-5/light-7 梯度 hex（canvas 不支持 var()） |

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

1. 第一行四个等高 KPI 挂件，主内容顶部两栏图表、下方重点客户跟进表，视觉重心与留白清晰
2. 趋势图标签数与数据点数严格一致并随时间范围变化；渠道构成用 pieData 且配主色系单色梯度
3. 时间范围与渠道筛选联动 KPI、趋势与表格；等级标签用 primary/info 不用橙绿反语义
4. 筛选无结果（关键词或渠道无匹配）与整体无数据文案不同，清空筛选同时还原渠道与关键词
5. 图表 canvas 颜色全部传解析后的真实 hex/rgb 或通过组件默认色槽读取，不传 var() 字符串

## 校验

```bash
pnpm spec:contract
pnpm spec:check
```

## 骨架

可直接复制：`packages/evoke-business-ui/contracts/skeletons/dashboard-overview.vue`

骨架自己也要过 `pnpm spec:check`：它是被抄写的样板。

参考实现：`examples/ebui-example-dashboard/src/pages/app/DashboardPage.vue`
