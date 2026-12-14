# 描边与分隔线

全库的线只有五档，选哪一档**不看颜色深浅，看线画在什么底上**。这条规则是补出来的：此前「行线」一档既被当成白底分隔线，又被拿去画有底色的区域（表头、描述列表的 label 列），底色一浅，线就比底色还浅，格子直接消失。

## 五档令牌

| 令牌 | 浅色 | 暗色 | 用途 | 对比度（对它的背景） |
| --- | --- | --- | --- | --- |
| `--eb-border` | `#f6f6f9` | `#262629` | 行线：表格行、列表行、卡片内分隔 | 白底 ≈ 1.08:1 |
| `--eb-border-container` | `#eeeef3` | `#292930` | 容器外框：让「这是一块」成立 | 白底 ≈ 1.15:1 |
| `--eb-border-on-fill` | `#e8ebf1` | `#303036` | **有底色表面上的线**：表头、Descriptions 的 label 列、选中行 | 对 `--eb-surface-subtle` ≈ 1.10:1 |
| `--eb-border-strong` | `#e4e4e9` | `#2d2d32` | 控件描边：输入框、按钮、可选控件 | 白底 ≈ 1.21:1 |
| `--eb-border-hover` | `#d2d5df` | `#38383f` | 控件悬停描边 | 白底 ≈ 1.44:1 |

浅色下 `on-fill`（`#e8ebf1`）比 `strong`（`#e4e4e9`）深一点点，这是有意的：它的背景是 `#f4f5f7`，不是白。**档位按感知对比排，不按十六进制排**——若按数值排序去调，改完就会出现「白底上太深、灰底上还是看不见」。

强度刻意压在同一档：行线在白底上约 1.08:1，`on-fill` 在 `--eb-surface-subtle` 上约 1.10:1。只取「看得出这里分了一格」，再深就从分隔线变成重线，比内容本身还抢眼。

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

| 位置 | 用哪档 |
| --- | --- |
| 表格外框 | `--eb-border-container` |
| 表格 `border` 态的列间竖线 | `--eb-border` |
| Descriptions 外框、内容格 | `--eb-border` |
| Descriptions 的 label 列 | `--eb-border`（不铺底色，整张表同档） |
| 输入框、按钮、可选控件 | `--eb-border-strong`，悬停 `--eb-border-hover` |
| 时间轴轴线 | `--eb-border` |

这张表也是 `on-fill` 那档的判据来源：**底色和线不能只改一个**。

- 表格 `border` 态的表头就是有底色的表面，它的竖线用 `--eb-border-on-fill`，否则和「label 有灰底」时一样落在比线更深的底上看不见；
- Descriptions 原先给 label 列铺了 `--eb-surface-subtle` 灰底，于是又得给这一列单独一档线。现在的取舍是**去掉底色**：整张表一套 `--eb-border`，键与值靠字色（`--eb-text-color-regular` 对 `--eb-text-color-primary`）和留白区分。

要恢复灰底也可以，但必须同时给那一列换到 `--eb-border-on-fill`，两件事成对出现；只做一半就是一块没有分行的灰带。

## 守卫

`test/contract.test.js` 里两条：

- **五档齐全且不塌陷**：浅色、暗色都必须定义五档，且行线／外框／底色上／描边四档的值互不相同——塌成同一个值，就意味着其中某个角色注定看不见（暗色下 `container` 与 `strong` 曾经都是 `#2d2d32`）。
- **有底色表面上的线要比底色深、又不许太重**：用 WCAG 相对亮度算 `--eb-border-on-fill` 对 `--eb-surface-subtle` 的对比度，落在 1.05–1.15 之间。只深到「分得出格」，不让线抢内容。
