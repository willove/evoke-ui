# Contract

机器可读的组件注册表、选型表、场景配方与刻度表。与 `src/index.js`、`src/styles/*.css` 同步校验，不依赖文档站运行时。

## 文件

| 文件 | 用途 |
| --- | --- |
| `components.json` | 组件用途、槽位、事件、状态、令牌、可访问性与禁用搭配（正向：这个组件干什么） |
| `selection.json` | 选型表：按任务意图横向对比候选组件（横向：这类任务该用哪个） |
| `recipes/*.json` | 场景的结构、数据形状、状态矩阵、键盘与验收 |
| `selection.json` 的 `commands` | 命令式 API（`EbMessage` / `EbNotify` / `EbMsgbox`），不参与标签匹配 |
| `scale.json` | 刻度闭合表：受管 CSS 属性允许出现的 px 值，由令牌反推 |
| `class-owners.json` | 组件内部 `eb-*` 类名归属表（随包发布给 `./spec` 消费方校验内核使用，由 `pnpm spec:docs` 生成） |
| `schema.json` | JSON 契约草案 |

## 选型表（selection.json）

`components.json` 回答「这个组件是什么」，但 AI 真正容易错的是「这类任务该用哪一个」——`select` 与 `cascader` 都能选层级数据，`drawer` 与 `dialog` 都能承载详情。单看每个组件的 `useWhen` 仍选不出来，因为没有横向比较。

`selection.json` 补齐这一层：

- **一组一个问题**：`question` 用任务语言提问（如「从一组选项里选值」），不是组件分类
- **`rule` 是判断顺序**：条件互相重叠时以它为准，可按顺序执行
- **`options` 按优先级排列**：越靠前越优先，逐条对照 `when`，第一个成立的就是它
- **`misuse` 记录真实踩过的错配**：如「用 select 拼两级联动代替 cascader」

校验会核对每个 `component` 都已登记、未下线、同组不重复；`commands` 里的名字必须能在 `src/index.js` 找到。这样选型表不会在组件改名后静默失效。

可读版在 `docs/specs/generated/selection.md`，由 `pnpm spec:docs` 生成。

## 刻度闭合（scale.json）

页面出的问题不再只是「用了哪个组件」，还有「随手写了多少像素」。`scale.json` 把这件事变成可执行的：

- `groups` 声明哪些属性受管、刻度从哪些令牌取。间距取 `--eb-space-*`，字号取五档，圆角取四档，尺寸取挂件/面板/控件令牌。
- 数值**不在 json 里手写**：`scripts/spec/lib.mjs` 展开 `variables.css` 与 `tokens.css` 的 `var()` 链得到允许集。令牌改刻度，规则自动跟随。
- `space` 与 `size` 另挂 4px 基线（`grid: 4`），容纳 40/48/56 这类真实留白；10、14、18 这类随手数依然拦。
- `ignoreProperties` 管边框、阴影、变换这类不属于节奏的属性；`ignorePatterns` 管 `calc()`、`min()` 这类结果非字面值的声明。
- 简写里混一个合法令牌不会让整条免检：`gap: 10px var(--eb-space-3)` 仍会报 10px。

几何微调（柱状图柱间距、半像素对齐）用行内注释豁免，**必须带理由**，且仍然输出 warning：

```css
.ng-bars { gap: 3px; /* scale-audit: 柱状图的柱间距，属图形几何 */ }
```

前缀没命中任何已定义令牌、或某组一个刻度值都没取到，`spec:contract` 直接失败——避免通配写错导致刻度静默放宽。

## 骨架（contracts/skeletons）

页面级配方（结构里出现 `EbDataWorkspace`）必须给一份**可直接复制**的骨架。生成方的活儿从「设计页面」降级为「填槽」：

| 配方 | 骨架 | 主任务 |
| --- | --- | --- |
| `workspace-list` | `skeletons/workspace-list.vue` | 一屏管多条记录：汇总、筛选、批量、点开看详情 |
| `workspace-board` | `skeletons/workspace-board.vue` | 一屏看状态流转，按列推进卡片 |
| `workspace-detail` | `skeletons/workspace-detail.vue` | 看一条记录做决定：正文在左，判据与动作在右 |

三条要求：

1. 骨架是能跑的页。整份复制到 `src/pages/app/` 下，改 `@fill` 标注的字段与数据即可。
2. 骨架自己必须过 `pnpm spec:check`。它是被抄写的样板，样板不合规等于没有约束——契约校验会逐份比对。
3. 只填不改结构。要动结构先改配方，再改骨架，最后才轮到页面。

## 校验

在仓库根目录运行：

```bash
pnpm spec:contract   # 注册表/配方/刻度表与源码、令牌一致性
pnpm spec:check      # 扫描页面的生成后规则
pnpm spec:docs       # 生成 docs/specs/generated 下的人类可读文档
pnpm spec:verify     # 契约 + 文档漂移 + 页面规则
```

`spec:check` 接收文件或目录，默认检查各 example 的 `src/pages/app`：

```bash
node packages/evoke-business-ui/scripts/spec-check.mjs <file-or-dir> [...]
```

退出码：有 error 为 1，仅 warning 为 0。

## 页面规则（spec:check）

`spec:check` 页面规则 26 条，按「拦什么」分四组。

| 组 | 规则 | 级别 | 拦的是 |
| --- | --- | --- | --- |
| 组件 | `unknown-component` | error | 用了没登记的 `eb-*` 标签 |
| 组件 | `recipe-declared` | error | 工作区页面没声明配方，或配方要求的必需组件没出现（支持 `requiredWhen` 条件必需与 `<!-- deviation: 组件 \| 原因 -->` 偏离提示） |
| 组件 | `pug-template` | error | 使用 `<template lang="pug">` 模板，暂不支持静态校验，需转 HTML 模板 |
| 结构 | `no-component` | error | 整页零 Eb 组件（有数据渲染或超过 20 行即判定） |
| 结构 | `nested-card` | error | 卡片里套卡片 |
| 结构 | `card-grid` | warning | 固定 3 列以上的网格，提示确认不是等大卡片阵列 |
| 结构 | `raw-control` | error | 原生 `input` / `select` / `textarea` |
| 结构 | `raw-table` | error | 工作区里直接写 `<table>` |
| 结构 | `flush-table` | warning | 页面自写「内距归零」的容器里放表格，首列只剩 8px 会贴容器壁 |
| 结构 | `hand-rolled` | warning | 页面写了 `eb-*` 内部类名，模板里却没有对应组件——照着组件重画了一遍 |
| 结构 | `page-alert` | warning | 页面直接使用 `EbAlert`（摘要走页头、告警走筛选行尾） |
| 样式 | `hardcoded-color` | error | 样式块里的字面色值 |
| 样式 | `inline-color` | error | 模板内联样式里的颜色 |
| 样式 | `gradient` | error | 线性、径向、锥形渐变 |
| 样式 | `private-max-width` | error | 页面私写像素宽度 |
| 样式 | `private-dom` | error | `:deep()` 穿透组件私有 DOM |
| 样式 | `important` | error | `!important` |
| 样式 | `transition-all` | error | `transition: all` |
| 刻度 | `off-scale` | error | 间距、字号、圆角、尺寸落在刻度外（可标注豁免） |
| 状态 | `workspace-state` | error | 工作区缺 loading / empty / error 或没绑 `:state` |
| 状态 | `workspace-retry` | error | 异常态没有 `@retry` 恢复入口 |
| 交互 | `primary-actions` | warning | 同屏强调主操作可能超过 2 个 |
| 交互 | `icon-button-name` | warning | 图标按钮没有可访问名称 |
| 交互 | `form-density` | warning | 一屏可输入控件超过 8 个 |
| 其它 | `v-html` | error | 模板使用 `v-html` |
| 其它 | `console` | warning | 源码残留调试输出 |

规则只做可判定的下限：判不了的（比如「这个布局好不好看」）不写进检查器，交给配方验收条件与截图。

## 扩展规则

1. 新公共组件先登记 `components.json`，再写实现或至少在同一次变更中完成。
2. 新场景先写 recipe，再生成页面；recipe 必须列出状态矩阵与验收条件。
3. 组件名必须能解析到 `src/index.js` 的 `Eb*` 导出。
4. 令牌必须使用 `--eb-*` 命名空间并在库内定义。
5. 不允许为了通过检查而删除状态或槽位。
6. 新增视觉刻度先加到 `tokens.css`，再在 `scale.json` 的组里挂上前缀——不要在 `scale.json` 里写裸数字。
7. 不允许为了让检查通过而滥写 `scale-audit`；豁免是给几何值用的，不是给随手数用的。
8. 新增页面级配方必须在 `skeletons/` 补一份能跑的最小页，并让它过 `spec:check`。
