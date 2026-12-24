# 描边与分隔线

全库的线只有五档，选哪一档**不看颜色深浅，看线画在什么底上**。这条规则是补出来的：此前「行线」一档既被当成白底分隔线，又被拿去画有底色的区域（表头、描述列表的 label 列），底色一浅，线就比底色还浅，格子直接消失。

## 五档令牌

| 令牌 | 浅色 | 暗色 | 用途 | 对比度（对它的背景） |
| --- | --- | --- | --- | --- |
| `--eb-border` | `#f0f1f5` | `#27272e` | 行线：表格行、列表行、描述列表行间 | 白底 ≈ 1.13:1 |
| `--eb-border-container` | `#e7e9ef` | `#31323b` | 独立容器外框：让「这是一块」成立 | 白底 ≈ 1.21:1 |
| `--eb-border-on-fill` | `#e8ebf1` | `#303036` | **有底色表面上的线**：表头、选中行、条纹行 | 对 `--eb-surface-subtle` ≈ 1.09:1 |
| `--eb-border-strong` | `#dfe2e8` | `#3e3f4b` | 控件描边：输入框、按钮、可选控件 | 白底 ≈ 1.30:1 |
| `--eb-border-hover` | `#c4c9d4` | `#505260` | 控件悬停描边 | 白底 ≈ 1.66:1 |

浅色下 `on-fill`（`#e8ebf1`）比 `strong`（`#dfe2e8`）浅，这是有意的：它的背景是 `#f4f5f7`，不是白。**档位按感知对比排，不按十六进制排**——若按数值排序去调，改完就会出现「白底上太深、灰底上还是看不见」。

强度刻意压在同一档：行线在白底上约 1.13:1，`on-fill` 在 `--eb-surface-subtle` 上约 1.09:1。只取「看得出这里分了一格」，再深就从分隔线变成重线，比内容本身还抢眼。

## 边界与层次的三条分工（先分清谁负责层次，再决定画不画线）

边框画多了界面割裂、全画没了又分不清区块，通常是因为**把「容器与画布的层级」也押给了描边**。默认外观把边界职责拆成三层：

1. **大边界（页面画布 ↔ 卡片/挂件）交给明度差，不画外框**：浅色内容画布 `--eb-page` 是浅灰 `#f6f7f9`，卡片 `--eb-surface` 与 `EbWidget` 是白底 `#ffffff`（暗色画布 `#161618`、卡片 `#222124` 同理）。白卡浮在浅灰画布上天然有层级，`EbCard`、`EbSectionCard`（及 `EbStatCard`）默认外圈描边为透明，非交互区块卡也不做 hover 变深描边的假反馈；`EbWidget` 作为独立指标/图表挂件仍默认保留 `--eb-border-container` 描边，让挂件块自身边界清晰。画布与卡片**不可同为纯白**（有守卫测试锁定）。
2. **容器层数 ≤ 1：外框谁包了谁，谁就不再画外框**：
   - 表格裸放在页面上（不在卡片里、也不在 `DataWorkspace` 的 `framed` 主区里）时，保留 `--eb-border-container` 外框与圆角，让「这是一块表」成立；`framed` 主区已画唯一外框，里面的表格清零外框。
   - 当表格放进 `EbCard` / `EbSectionCard` / `EbWidget` 内部时，自动去掉表格外框与圆角，只留表头底色与横向行线——避免「卡片一圈框、表格再一圈框」的双层切割。
3. **小边界（卡片内部段落与字段）交给留白、字重与行线**：
   - 卡片/区块卡的标题栏、底栏与正文之间不画分割线，标题与正文间距收为 12px（`--eb-space-3`），靠字重与留白成组；需要分段时不额外插横线封口。
   - **描述列表兑现 `border` 语义**：`border=false`（默认）不画外框与圆角白底，行间只留 `--eb-border` 极浅横线帮助多列对行，最后一行不画线；显式 `border=true`（`.is-bordered`）才画 `--eb-border` 外框与网格线；即使 `border=true` 放进卡片内部，外框同样去掉、只保留内部网格，不叠双框。
   - **浮层不描边**：对话框、抽屉、气泡、下拉、通知仍靠投影与底色浮在页面上。

## 选档规则

## 选档规则

1. 线画在**白底或接近白的表面**上 → `--eb-border`；需要让一块内容有边界 → `--eb-border-container`。
2. 线画在**有底色的表面**上（表头、label 列、选中行、条纹行）→ `--eb-border-on-fill`。这一档就是为了这种情况存在的。
3. 线是**控件的边**（用户要点的东西）→ `--eb-border-strong`，悬停 `--eb-border-hover`。
4. **浮层不描边**：对话框、抽屉、气泡、下拉靠投影与底色浮起，不给 `border`。

一句话判断：**先问这条线压在什么颜色上，再问它是在提示、划界、还是框住一个可点的东西。**

## 旧令牌怎么落到这五档

保留旧名可用，映射写在 `styles/tokens.css` 的 `html:root` 块里：

| 旧名 | 落到 |
| --- | --- |
| `--eb-border-color` / `-dark` | `--eb-border-strong` |
| `--eb-border-color-hover` | `--eb-border-hover` |
| `--eb-border-color-light` / `-lighter` / `-extra-light` | `--eb-border`（三档在默认外观下合并为一档，都是「行线」这一个角色） |
| `--eb-header-border` / `--eb-app-card-border` / `--eb-disabled-border-color` | `--eb-border` |

三档合并是刻意的，不是漏配：旧外观里 `light / lighter / extra-light` 是三层几乎看不出的差，默认外观只保留一条行线。要更细的层次，用上面五档里的新名字，别再往这三个旧名上叠。

## 组件里的现状

| 位置 | 用哪档 / 规则 |
| --- | --- |
| 页面内容画布 `--eb-page` / 卡片 `--eb-surface` / 挂件边框 | 浅灰 `#f6f7f9` 画布 + 白底卡片；`EbCard`/`EbSectionCard`/`EbStatCard` 外框默认透明，`EbWidget` 外框保留 `--eb-border-container` |
| 裸放表格的外框（不在卡片内） | `--eb-border-container` |
| 卡片 / `framed` 工作区内部的表格 | 外框与圆角清零，只留表头底色与 `--eb-border` 行线 |
| 表格 `border` 态的列间竖线 | `--eb-border`（表头上有底色处用 `--eb-border-on-fill`） |
| Descriptions（`border=false`） | 无外框白壳、无底色，行间 `--eb-border` 极浅横线、末行不封口 |
| Descriptions（`border=true`） | 外框 `--eb-border` + 内部网格 `--eb-border`；放进卡片内时去掉外框只留网格 |
| Descriptions 的 label 列 | `--eb-border`（不铺底色，靠字色与留白区分） |
| 输入框、按钮、可选控件 | `--eb-border-strong`，悬停 `--eb-border-hover` |
| 时间轴轴线 | `--eb-border` |

这张表也是 `on-fill` 那档的判据来源：**底色和线不能只改一个**。

- 表格 `border` 态的表头就是有底色的表面，它的竖线用 `--eb-border-on-fill`，否则落在灰底上看不见；若以后给 Descriptions 的 label 列恢复灰底，同样必须把这一列的线成对换成 `--eb-border-on-fill`，不能只做一半。

## 守卫

`test/contract.test.js` 里覆盖：

- **五档齐全且不塌陷**：浅色、暗色都必须定义五档，且行线／外框／底色上／描边四档的值互不相同——塌成同一个值，就意味着其中某个角色注定看不见（暗色下 `container` 与 `strong` 曾经都是 `#2d2d32`）。
- **有底色表面上的线要比底色深、又不许太重**：用 WCAG 相对亮度算 `--eb-border-on-fill` 对 `--eb-surface-subtle` 的对比度，落在 1.05–1.15 之间。只深到「分得出格」，不让线抢内容。
- **边界一层与明度分层**：锁定卡片外框透明、卡片与挂件内嵌表格/描述列表不叠外框、`border=false` 无外框，以及浅色 `--eb-page` 不得等于纯白的 `--eb-surface`。
