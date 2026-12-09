# evoke-charts NG 需求说明

NG 是 Evoke Business UI 1.0 的默认外观。本文说明图表库为配合这套外观要做什么、为什么做、做到什么算完成。目标版本是 1.0.0。取值与取舍见 [design.md](./design.md)，分批与验收见 [migration.md](./migration.md)。

下文路径都相对仓库根目录。图表库的源码路径省略前缀 `packages/evoke-charts/`，业务库的源码路径省略前缀 `packages/evoke-business-ui/`。`src/`、`scripts/`、`test/` 开头的路径两个库都有，按所在句子点名的库取。`docs/` 是业务文档站，`docs-charts/` 是图表文档站，`examples/` 是示例工程。

## 1. 背景与证据

### 1.1 当前基线

| 项目 | 当前事实 | 来源 |
| --- | --- | --- |
| 包版本 | 0.7.0 | `packages/evoke-charts/package.json:3` |
| 图型 | 二维 29 种、三维 5 种 | `src/schema.js:7-13`、`src/3d/types.js:72` |
| 内置色系 | 7 套，每套明暗各 8 槽 | `src/palettes.js:7-57` |
| 三维色带 | 6 条，缺省取 `classic` | `src/3d/palette.js:16-23`、`src/3d/renderer/charts/surface3d.js:36-37` |
| 系列色读取 | 先读 `--ev-color-series-1..8`，槽 1 回读 `--ev-color-primary`，没定义的槽回落内置色板 | `src/types.js:45-72` |
| 结构色读取 | 明暗两套各自读 `--ev-*`，取不到用静态值 | `src/renderer/core.js:529-562` |
| 渲染分派 | `renderChart` 按 `options.type` 分派，没登记的类型什么都不画 | `src/renderer/index.js:158-384` |
| AI 面 | schema、规则、示例、渲染自检四件；生成器只会出折线、柱、堆叠柱、条形、散点、饼、混合 7 种二维图型与三维 5 种 | `src/ai/spec.js:79-210`、`src/ai/threed.js:41-173` |
| 测试基线 | 23 个文件 446 项，2026-12-09 实跑通过 | `test/` |
| 视觉基线 | 10 页加 4 页暗色，共 14 张 | `visual/charts.spec.mjs:11-29` |
| 业务库适配层 | 21 个 `--ev-*` 映射到 `--eb-*`，不含系列色槽位 | 业务库 `src/styles/variables.css:318-340` |
| NG 图表令牌 | 数据色 3 槽，另有网格色与轨道色 | 业务库 `src/styles/ng-tokens.css:50-55`、`:271-275` |
| MCP | 已于 2026-12-06 整包下线，目录数据在仓库之外 | 提交 `02e456c` |

### 1.2 NG 外观下图表现在是什么样

跟上了的：

- 第 1 槽系列色是 NG 的紫色（`--ev-color-primary` 经业务库 `src/styles/variables.css:319` 取到 `src/styles/ng-tokens.css:121` 的 `#5a5bdc`）。
- 背景、文字、描边三族颜色跟着 NG 走（`src/styles/ng-tokens.css:154-166`）。

没跟上的：

- 第 2–8 槽还是旧色板（青绿 `#5AD8A6`、金黄 `#F6BD16` 等，`src/types.js:79-96`）。业务站的内嵌图表页没设颜色，那里的两系列折线图现在是紫配青绿（`docs/chart/index.md:23-32`）。
- 浅色网格线取的是容器描边 `#F0F0F3`（`src/styles/ng-tokens.css:164`），不是 NG 给图表留的网格色 `#E6E6EC`（同文件 `:54`）。
- 留白、刻度数、网格样式只有库的缺省值：上下留白合计 64px、最多 5 档刻度、实线网格（`src/renderer/core.js:478-479`、`src/renderer/axes.js:56-58`）。挂件行高只有 152px（`docs/ng/design.md:747`）。
- tooltip 是 1px 描边、圆角 10px，NG 的浮层不描边、圆角跟面板档（`src/chart.vue:2639-2641`、业务库 `src/styles/ng-base.css:430-448`）。

于是每个用到图的地方各写一遍。写的是同一套东西，数值已经不一样：

| 项 | dashboard 示例 | crud-list 示例 | approval 示例 | 业务站挂件页 |
| --- | --- | --- | --- | --- |
| 留白 | 8 / 20 / 24 / 32 | 8 / 16 / 24 / 28 | 8 / 26 / 24 / 28 | 8 / 16 / 22 / 26 |
| 系列色 | 逐条读令牌 | 逐条读令牌 | 逐条读令牌 | 直接写 `'#5a5bdc'`、`'#f28a2e'` |
| 网格色 | 读令牌覆盖 | 读令牌覆盖 | 读令牌覆盖 | 不设 |
| y 轴 | 3 档、不画轴线、虚线 | 同左 | 同左 | 同左 |
| 图例 | 关 | 关 | 关 | 关 |
| 进场动画 | 关 | 关 | 关 | 关 |

留白四个数依次是上、右、下、左。出处：`examples/ebui-example-dashboard/src/pages/ng/NgDashboard.vue:1011-1034`、`examples/ebui-example-crud-list/src/pages/ng/NgCrudList.vue:697-715`、`examples/ebui-example-approval/src/pages/ng/NgOrderApproval.vue:623-648`、`docs/components/widget.md:138-152`。

还有一处过不了现有标准：NG 的第 2、3 槽数据色色相只差 3.4°，暗色下两槽同为 `#F59A4A`（`src/styles/ng-tokens.css:52-53`、`:272-273`）。把它们直接绑成系列色，过不了 DESIGN.md §2.1 的「相邻色相差 ≥ 30°」（`packages/evoke-charts/DESIGN.md:38`）。

### 1.3 核心矛盾

图表在 NG 外观下的取值散在三处：库的缺省值、业务库的适配层、每个页面里的手写配置。结果是，不写配置的图在 NG 页面里是旧色板加旧留白；写了配置的图四处四个样。

NG 档要解决的是：**同一张图在 NG 外观下不写配置就是对的，写了也不漂移。**

## 2. 产品目标与非目标

### 2.1 目标

- **不写配置就是对的**：business-ui 1.0 默认外观下，图表不设颜色，取到的就是 NG 的 8 槽数据色与网格色，明暗各一套。
- **离开业务库也能用**：`palette: 'ng'` 在任何宿主下取到同一套数据色。
- **配色以色系为准**：图表取一套规范色系，不要求和所在页面其他元素的颜色一致。要换一套，用 `palette` 指定内置色系。
- **挂件里的图有定值**：挂件场景的留白、刻度数、网格样式、图例开关、动画、底色由一处给出。
- **标准先于实现**：NG 档的颜色与像素取值先写进 DESIGN.md，再改代码。
- **内容补齐**：补上看板常用的统计图型、看板配方与三维扩展，并同步到 AI 面与 MCP 目录。
- **旧档不动**：不传新参数的图，观感与行为和 0.7.0 一致。
- **随 1.0.0 发布**：规划页随文档站一起发布。

### 2.2 非目标

- 不改缺省色板，缺省仍是现在内置的那一套。
- 不做渲染器级的档位开关，`getTheme` 的签名与优先级不变。
- 不在图表包里做指标卡、排行榜这类带 HTML 排版的组件。
- 不引入 WebGL 或第三方图表、布局库。
- 不重排现有 7 套色系的顺序，不改它们的色值。
- 不处理地图、关系网络、词云这类要外部数据或另一套布局的图型。
- 不把 MCP 搬回本仓库。它已下线，目录在库外。
- 不替业务库定版本号。本计划改到业务库，它要跟着发版，版本号由用户定。
- 不在计划里执行发布。tag、Release、npm 与文档站部署由用户操作。

## 3. 用户与关键任务

| 用户 | 关键任务 | 体验要求 |
| --- | --- | --- |
| 用 business-ui 的前端 | 在 NG 工作台的挂件和面板里放图表 | 不用查色值；切明暗、切密度后图还是对的 |
| 独立用图表库的前端 | 让图表配自己的紫色系界面，或换一套内置色系 | 一个参数拿到成套数据色；结构色取值在文档里查得到 |
| AI 编程工具 | 按需求选图型、给出配置 | 新图型有规则和示例；挂件里的图给出密集配置 |
| 经 MCP 查目录的 AI 工具 | 找到新图型页、NG 篇章与配方页 | 目录里有这些页面 |
| 设计系统维护者 | 校准 NG 档取值 | 颜色与像素有唯一的出处，变更有测试把关 |
| 文档站读者 | 查 NG 档怎么用、怎么分批落地 | `/ng/` 篇章与色系页的说法一致 |

## 4. 设计原则

| 原则 | 可判定规则 |
| --- | --- |
| 颜色走变量 | 图表只从 `--ev-*` 取色；业务库只写 `--ev-xxx: var(--eb-xxx)` 这种单行映射（业务库 `scripts/check-token-rule.mjs:57-59` 只放行这一种） |
| 一套色值三处相等 | 色系注册表、NG 令牌、DESIGN.md 里的 NG 八槽逐槽相等，由测试比对 |
| 配色以色系为准 | 类目多的图按槽位顺序取色；要换整套用 `palette`，要自定用 `theme.colors`。不为迁就页面上的其他颜色手选槽位 |
| 显式优先 | 使用方给的 `series[].color`、`theme.colors`、运行时注入都盖过 NG 档 |
| 旧档可退 | `<html>` 加 `eb-old-theme` 后，NG 档的绑定与覆写一条都不命中 |
| tooltip 用独立命名 | 二维与三维的 tooltip 根元素带钩子类 `ec-tooltip`，宿主按类名覆写。图表库不新增 CSS 变量，业务库不写 `ev-*` 类名 |
| 标准先于实现 | 每项视觉改动先在 DESIGN.md 定稿，批次验收时核对文档与实现一致 |
| 挂件里不堆系列 | 一个挂件不超过 3 条序列，沿用 `ng/components.json:213` 的现有约束 |
| 已发布的取值不动 | `--eb-ng-chart-1`、`--eb-ng-chart-2` 是已发布的取值，本轮不改；第 3 槽没有引用，可以改 |

## 5. 功能需求

优先级：P0 = NG 档成立所必需；P1 = 同一版本内跟上；P2 = 之后补。

### 5.1 NG 档接入

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| BIND-01 | P0 | business-ui 默认外观下，`--ev-color-series-1..8` 等于 NG 色板 8 槽 | 浅色、暗色各断言 8 个计算值；加 `eb-old-theme` 后 8 个计算值为空 |
| BIND-02 | P0 | 浅色网格线改取 NG 网格色 `#E6E6EC` | NG 外观下 `--ev-border-color-light` 计算值为 `#e6e6ec`；旧外观下仍等于 `--eb-border-color-light` |
| BIND-03 | P0 | 运行时换色照常盖过绑定 | `applySeriesPalette({ light, dark })`、`applySeriesPalette('aurora')`、`setSeriesPalette([...])`、`<eb-config-provider :series>` 四条路径在明暗两种模式下都取注入值；清除后回到 NG 色板 |
| BIND-04 | P0 | NG 色板过 DESIGN §2.1 验收 | 相邻色相差 ≥ 30°（饱和度 < 20% 的槽豁免）；暗色同色相（偏差 ≤ 8°）且比浅色亮 |
| BIND-05 | P0 | `palette: 'ng'` 进色系注册表 | 二维与三维 schema 的枚举都含 `ng`；浅色、暗色各取到对应的一套 |
| BIND-06 | P0 | 现有图不受影响 | 不传 `palette` 时 charts 站 14 张视觉基线零差异；缺省色板首槽仍是 `#175DFF` |
| BIND-07 | P0 | tooltip 在 NG 外观下不描边、圆角跟面板档、阴影用面板投影 | 二维与三维的 tooltip 根元素带钩子类 `ec-tooltip`；业务库按类名覆写，覆写不依赖样式表加载顺序。NG 外观下的计算样式：`border-color` 透明、`border-radius` 8px（紧凑密度 6px）、`box-shadow` 等于 `--eb-ng-shadow-panel`；旧外观与其他宿主下与 0.7.0 逐项相同 |
| BIND-08 | P0 | 三维在暗色下取到色系的暗色一套 | `palette: 'aurora'` 的三维图在 `html.dark` 下首槽为 `#60A5FA`（现在是 `#3B82F6`） |
| BIND-09 | P1 | `ng` 色带 | 曲面 `surface: { ramp: 'ng' }`、色标散点 `scatter: { colorScale: 'ng' }` 各取到 5 档色值，明暗各一套；不指定色带时取值与改动前相同 |

### 5.2 视觉标准

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| STD-01 | P0 | DESIGN.md 增「NG 档」一章 | 写明色板明暗 hex，以及网格、轴、文字、线宽、密度、tooltip 的像素与 hex 缺省值；每项注明由谁生效 |
| STD-02 | P0 | 色系总览加 `ng` 一行 | DESIGN.md §2.1 的表、`docs-charts/guide/palette.md`、`docs-charts/chart/api.md`、`docs-charts/3d/theme.md`、包 README 里的「七套」都改成「八套」 |
| STD-03 | P1 | 新图型的视觉细则进 DESIGN.md | 排名变化图、河流图、小提琴图、三维新能力各有一节，先于代码合入 |

### 5.3 现代统计图型

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| STAT-01 | P1 | 排名变化图 `bump`，两个时期时就是斜率图 | 数据写法与折线图相同；名次 1 在最上；两个时期时两端自动标系列名；并列同名次；缺失处断线 |
| STAT-02 | P1 | 河流图 `streamgraph` | 数据写法与面积图相同；整列居中堆叠；不画数值轴；悬浮列出该列各系列的数值与占比 |
| STAT-03 | P2 | 小提琴图 `violin` | 每个类目一组样本；密度由库计算；内嵌箱线五数；样本不足时只画箱线 |
| STAT-04 | P1 | 新图型接进现有管线 | 空数据进空态；悬浮、键盘巡历、图例点选、图例悬浮淡化与折线图一致 |
| STAT-05 | P2 | 其余候选逐个写明取舍 | 山峦图、蜂群图、平行坐标等在做与不做之间给出理由 |

### 5.4 看板配套件

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| BOARD-01 | P0 | 挂件图预设 `ngWidgetOptions(options)` | 留白 8 / 16 / 24 / 28、y 轴 3 档刻度、y 网格虚线、不画 y 轴线、图例默认关、关进场动画、底色透明；`horizontal-bar` 的数值轴在 x 轴，轴设置随之落到 `xAxis`；入参给出的键不被覆盖；入参不被修改 |
| BOARD-02 | P0 | 四个配套件有成文定义 | KPI 指标卡、排行榜、进度环、迷你趋势卡各写明结构、用到的组件与图型、空态 |
| BOARD-03 | P0 | 两个包的分工写成文 | 图形归 charts，卡片壳与列表归 business-ui，理由写进设计文档 |
| BOARD-04 | P2 | business-ui 侧补四个配方 | `ng/recipes/` 新增四个配方，`pnpm ng:verify` 通过 |

### 5.5 三维扩展

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| D3-01 | P1 | 堆叠柱林 `bar.stack: true` | 同一类目的各系列沿高度叠放；层间不留缝；每一层可单独拾取 |
| D3-02 | P1 | 散点尺寸通道 | 点可带 `size`，半径在给定范围内线性映射；tooltip 带出该值 |
| D3-03 | P2 | 三维漏斗 `funnel3d` | 逐层圆盘，半径按值等比；一色到底，按层向背景方向提亮 |
| D3-04 | P1 | 不做的候选写明理由 | 三维带状面积、三维热力、地球、关系网络、三维 K 线等 |

### 5.6 AI 面与 MCP

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| AI-01 | P0 | 色系 id 自动进 schema | 二维与三维的 `palette` 枚举都含 `ng`，由注册表派生，不用手改 |
| AI-02 | P1 | 规则与示例同步 | 每个新图型与挂件预设在 SPEC_RULES 各有一条规则、在示例库各有一条示例；示例过 schema 校验与 lint |
| AI-03 | P1 | 生成器认得新图型 | 需求或提示里带明确的图型词时产出对应图型；不带时选型与现在一致 |
| AI-04 | P1 | 挂件场景 | `generateChartSpec(data, { profile: 'ng-widget' })` 的产出经过挂件预设 |
| AI-05 | P1 | 文档导航登记 | 新页面写进 `docs-charts/.vitepress/theme/meta.js`；图表库加一条测试，断言 `docs-charts` 下每个页面都能从导航到达 |
| AI-06 | P1 | MCP 目录跟上新页面 | MCP 在库外。本仓把新页面登记齐；库外重跑目录生成器，生成器要读 `NG_NAV`；MCP 对图表包的依赖升到 1.0.0 |

### 5.7 文档站与回归

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| DOC-01 | P0 | `docs-charts/ng/` 四个文件并接进站点 | 篇章首页、需求、设计、迁移都构建成页面；顶栏、侧栏、站内搜索能到；四个页面都发布 |
| DOC-02 | P0 | 视觉基线覆盖新内容 | `/ng/` 首页、每个新图型页各有 1 张明色、1 张暗色 |
| DOC-03 | P0 | 数量口径同步 | 图型数「29」写在 9 个文件 16 处，跨两个文档站、官网库站与仓库根 README；每加一个图型，同一个提交里全部改齐。色系数与三维图型数同理。清单见 `migration.md` 1.2 节 |
| DOC-04 | P1 | 版本号守卫 | 发版时 `docs-charts/index.md` 的徽标与 `meta.js` 的 `version` 一起改（图表库 `test/docs-site-version.test.js:27-44`） |
| DOC-05 | P1 | 规划页随实现更新 | 每批做完更新 `docs-charts/ng/index.md` 的「现状」表与 `migration.md` 的进度表 |

### 5.8 发版

| ID | 优先级 | 需求 | 验收要点 |
| --- | --- | --- | --- |
| REL-01 | P0 | 图表库发 1.0.0 | `packages/evoke-charts/package.json:3`、`docs-charts/index.md:6` 的徽标、`docs-charts/.vitepress/theme/meta.js:181` 三处是 1.0.0；`CHANGELOG.md` 与站点更新记录各有 1.0.0 的条目 |
| REL-02 | P0 | 业务库跟着发版 | 本计划改了业务库（绑定、tooltip 覆写、配方）。版本号由用户定；不改的话发布时业务库被跳过，NG 绑定到不了 npm |
| REL-03 | P0 | 发布步骤写进计划 | 照 `scripts/RELEASE.md` 走。tag 取共享序列的下一个，`v1.0.0` 已被 business-ui 1.0.0 占用。发布与部署由用户执行 |

## 6. 非功能需求

### 6.1 兼容性

- `CHART_PALETTES` 只在末尾追加，现有 7 项的 id、顺序、色值不变。
- 缺省色板的取值与读取路径不变（`src/types.js:45-96`）。
- 现有导出不改名、不改签名。新增导出只有 `ngWidgetOptions`；新增类名只有钩子类 `ec-tooltip`，不新增 CSS 变量。
- `--eb-ng-chart-1`、`--eb-ng-chart-2`、`--eb-ng-chart-grid`、`--eb-ng-chart-track` 的取值不变；`--eb-ng-chart-3` 改值，它目前没有任何引用。
- 加 `eb-old-theme` 后，绑定与 tooltip 覆写都不命中，图表回到改动前的取值。
- 系列色的取值顺序不变：`series[].color` > `theme.colors` > `palette` > 运行时注入 > 样式表里的槽位 > 内置缺省。
- `CHART3D_RAMPS` 只追加 `ng` 一条，不指定色带时仍取 `classic`。

### 6.2 性能

- 新图型的布局计算不得有两两比较的路径。
- 具体的耗时阈值在实现批次实测后写进测试，本文不先定数。

### 6.3 无障碍

- 新图型沿用容器的 `role="img"` 与 `aria-label`（`src/chart.vue:6-8`）。
- 方向键巡历与 Enter 触发 `click` 走现有通道（`src/chart.vue:2037-2049`）。
- 颜色不是唯一的编码：每个新图型的 tooltip 都给出数值。

### 6.4 可维护性

- 每个新图型的布局计算、渲染、命中三件函数放在同一个文件，与 `src/renderer/charts-gantt.js` 的做法一致。
- DESIGN.md、文档页、测试、AI 面在同一批改齐。

## 7. 成功标准

1. business-ui 默认外观下，`<eb-chart>` 不设 `color` 与 `gridColor`，三系列折线图的三个系列色依次是 `#5a5bdc`、`#f28a2e`、`#11a4bc`；暗色下依次是 `#7c7cf2`、`#f59a4a`、`#2fb6cc`。
2. 1.2 节列出的四处手写配置改用绑定与预设之后，四个文件里不再出现 `readToken('--eb-ng-chart`、写死的图表色值、`gridColor`。dashboard 的渠道环形图也不写 `theme.colors`，四个扇区取色系的第 1 到 4 槽。
3. `palette: 'ng'` 在 charts 文档站与 business-ui 旧外观下取到的 8 槽，与设计文档的色板表逐槽相等。
4. charts 现有 23 个测试文件的 446 项在改动后仍全过；允许改动的既有断言只有 `test/palettes.test.js:35-38` 与 `test/3d-schema-palette.test.js:82-83` 两处。
5. 不传 `palette` 的图，charts 站 14 张视觉基线零差异。
6. 每个新图型有 1 页文档（至少 2 个示例）、渲染冒烟与布局数值的单测、明暗各 1 张视觉基线，并过示例库自一致测试。
7. `pnpm ng:verify` 通过；`EbChart` 注册表条目的令牌清单含 `--eb-ng-chart-1` 到 `--eb-ng-chart-8`。
8. 业务库 73 个测试文件的 1266 项在 Node 24 下仍全过。
9. tooltip：业务站 NG 外观下，二维与三维 tooltip 的 `border-color` 都是透明，圆角 8px，投影等于面板投影；加 `eb-old-theme` 后回到 1px 描边、圆角 10px。
10. `docs-charts` 下每个页面都能从导航到达，由测试断言。
11. 图表包、首页徽标、页头徽标的版本号都是 1.0.0。

## 8. 已定决策

### 8.1 已定，不再讨论

1. NG 接入走两条路：业务库 NG 外观下的变量绑定；图表库色系注册表新增 `palette: 'ng'`，明暗各 8 槽。
2. DESIGN.md 加 NG 档规范，颜色与像素给到 hex 与缺省值；改视觉先改标准再改代码。
3. 三个内容方向都做：现代统计图型、看板配套件、三维扩展。
4. 新能力同步进 `src/ai/` 的 schema、规则、示例，以及文档目录。
5. 渐进迁移：旧档缺省观感不变；`eb-old-theme` 能完整退出；`palette: 'ng'` 不动缺省色板。
6. tooltip 用独立命名：二维与三维的 tooltip 根元素加钩子类 `ec-tooltip`，宿主按类名覆写。`ec-` 现在没有别的包在用。图表库不加 CSS 变量，业务库不写 `ev-*` 类名。
7. 挂件预设放在图表库，导出 `ngWidgetOptions`，内容含关进场动画与底色透明。
8. 挂件图的轴文字改用次文字色。
9. 第 3 槽改值：`--eb-ng-chart-3` 从橙改为青。
10. 数据橙与警示色同色，不改。文档写明橙色系列不表达警示。
11. 配色以色系为准。图表用 `palette` 就能取一套规范色系，不要求和 dashboard 页面里的颜色完全一致；类目多的图按槽位取色，不为迁就页面手选槽位。
12. 三维在暗色下取对色系，与色系配置同一批修。
13. 内容方向的先后：排名变化图 → 河流图 → 三维堆叠柱林与尺寸通道 → 小提琴图 → 三维漏斗。
14. 规划页公开发布，`docs-charts/ng/` 四个页面都进站点。
15. MCP 列入规划。它在库外，排在所有新页面登记完之后、发版准备之前。
16. 图表库版本号是 1.0.0。

### 8.2 发版时由用户定的事

这三件不挡实现，到发版那一步再定。

| 事项 | 说明 |
| --- | --- |
| Release 的 tag 名 | 仓库的 tag 是共享的自增序列，与包版本号错位是正常的。`v1.0.0` 已被 business-ui 1.0.0 的 Release 占用，建 tag 前用 `gh release list` 查占用 |
| 业务库的版本号 | 业务库本地是 1.0.0，已在 npm 上。不改版本号，Release 触发发布时业务库会被跳过 |
| 发布与部署的时机 | 按 `scripts/RELEASE.md`；文档站部署用 `./scripts/deploy-docs.sh` |

## 9. 完成定义

- DESIGN.md 的 NG 档与实现一致，由测试比对。
- 四处手写配置清零，靠绑定与预设得到同一套取值。
- 加 `eb-old-theme` 后逐项取值与改动前相同。
- 新图型、三维新能力、挂件预设都有文档、单测、视觉基线与 AI 面同步。
- 现有测试与视觉基线除本文件点名的几处外零差异。
- 库外的 MCP 目录重跑过，新页面能被检索到。
- 仓库处于可按 `scripts/RELEASE.md` 发 1.0.0 的状态。
