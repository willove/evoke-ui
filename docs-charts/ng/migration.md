# NG 迁移与分批计划

本文记录 NG 档分几批做完、每批改哪里、怎么验收。实现方按批次顺序提交，每批单独验收、单独回退。要做什么与为什么见 [requirements.md](./requirements.md)，取值与取舍见 [design.md](./design.md)。

设计取舍已经全部定下，清单见 [requirements.md 的 8.1 节](./requirements.md#_8-1-已定-不再讨论)。没有需要先拍板才能开工的批次。留给发版那一步的只有三件事：Release 的 tag 名、业务库的版本号、发布时机。

下文路径都相对仓库根目录。图表库的源码路径省略前缀 `packages/evoke-charts/`，业务库的源码路径省略前缀 `packages/evoke-business-ui/`。`src/`、`scripts/`、`test/` 开头的路径两个库都有，按所在句子点名的库取。`docs/` 是业务文档站，`docs-charts/` 是图表文档站，`examples/` 是示例工程。

## 1. 改动前的基线

2026-12-09 实测。

| 项目 | 基线 | 怎么得到 |
| --- | --- | --- |
| charts 单测 | 23 个文件 446 项，全部通过 | 仓库根目录 `node_modules/.bin/vitest run packages/evoke-charts/test` |
| 业务库单测 | 73 个文件 1266 项，全部通过 | 要用 Node 24.15.0。本机默认的 Node 26.14.0 下有 13 项持久化相关用例失败，是环境的假失败 |
| charts 站视觉基线 | 14 张：明色 10、暗色 4 | `visual/charts.spec.mjs:11-29` |
| 业务站视觉基线 | 9 张：明色 6、暗色 3。其中 `home` 一张含活图（`NgHomePage.vue` 的内嵌图表，未设色） | `visual/business.spec.mjs:9-23`；`/chart` 页的示例是代码块，无活图 |
| NG 契约 | 组件 33 个，配方 1 个，令牌 397 个 | `node packages/evoke-business-ui/scripts/ng-contract.mjs` |
| 页面规则 | 扫描 3 个 Vue 文件，0 个错误，0 个警告 | `node packages/evoke-business-ui/scripts/ng-check.mjs` |
| 两个库的令牌检查 | 都通过 | 各自的 `scripts/check-token-rule.mjs` |
| 图表文档站页面与导航 | 63 个页面，不在导航里的只有首页与四个 NG 页 | 脚本比对 `docs-charts/**/*.md` 与 `meta.js` 的导航 |
| 包版本 | charts 0.7.0，business-ui 1.0.0 | 两个包的 `package.json:3` |
| 已占用的 Release tag | 最新是 `v1.0.0`，对应 business-ui 1.0.0 | `gh release list` |

### 1.1 会锁住数量的既有断言

只允许动这几处，都在图表库的 `test/` 下：

| 位置 | 现在的内容 | 何时要改 |
| --- | --- | --- |
| `test/palettes.test.js:35-38` | 标题「7 套色系」；id 数组写死 7 个 | 第 1 批 |
| `test/3d-schema-palette.test.js:82-83` | 标题「7 套色系」；`toHaveLength(7)` | 第 1 批 |
| `test/3d-schema-palette.test.js:101` | 色带数量 ≥ 5 | 加 `ng` 色带时不用改 |
| `test/docs-site-version.test.js:27-44` | 站点版本号等于包版本 | 第 14 批 |

没有任何断言锁住图型数量。

### 1.2 写死了数量的文案

行号会随改动漂移，动手前按第 7 节的搜索命令重新定位。

图型数「29」，共 16 处、9 个文件：

| 文件 | 位置 |
| --- | --- |
| `README.md`（仓库根） | `:3`、`:11`、`:50`、`:54` |
| `packages/evoke-charts/README.md` | `:5`、`:11`。`:11` 是逐个列出图型名的清单，末尾要加新图型 |
| `packages/evoke-charts/package.json` | `:4` |
| `docs-charts/.vitepress/config.mts` | `:17` |
| `docs-charts/index.md` | `:6`、`:11`、`:23` |
| `docs/index.md` | `:44` |
| `docs/.vitepress/theme/NgHomePage.vue` | `:317`、`:592` |
| `docs-web/index.md` | `:383` |
| `docs-web/guide/getting-started.md` | `:69` |

色系数「七套」与 7 个 id 的清单：

| 文件 | 位置 |
| --- | --- |
| `docs-charts/guide/palette.md` | `:48` 七套；`:70` id 清单 |
| `docs-charts/guide/theme.md` | `:48` 七套 |
| `docs-charts/chart/api.md` | `:32` id 清单 |
| `docs-charts/3d/api.md` | `:44` id 清单 |
| `docs-charts/3d/theme.md` | `:39-40` id 清单；`:41`「每套都带明暗双份」不用改 |
| `packages/evoke-charts/README.md` | `:15` 7 套 |
| `packages/evoke-charts/DESIGN.md` | `:55-63` 表 |
| `packages/evoke-charts/src/3d/palette.js` | `:4` 注释 |
| 两个测试的标题 | `test/palettes.test.js:35`、`test/3d-schema-palette.test.js:82` |

`docs-charts/guide/changelog.md:73` 是更新记录，不改。

三维图型「五种」：

| 文件 | 位置 |
| --- | --- |
| `docs-charts/3d/index.md` | `:3`；`:7-13` 的选型表加一行 |
| `docs-charts/3d/design.md` | `:29`，进场动画那句。漏斗走同一条进场进度才改 |
| `packages/evoke-charts/README.md` | `:12`、`:140` |
| `docs-charts/index.md` | `:107` 图型清单 |
| `docs-charts/.vitepress/config.mts`、`README.md`（仓库根） | 都是 `:17`、`:11` 的图型清单，加「漏斗」 |

## 2. 批次总览

| 批次 | 内容 | 改动位置 | 依赖 | 执行方 |
| --- | --- | --- | --- | --- |
| 0 | DESIGN.md 写入 NG 档 | charts 文档 | 无 | Flash |
| 1 | 色系配置：`ng` 色系、`ng` 色带、三维暗色取对色系 | charts | 0 | Flash |
| 2 | 业务库的令牌与绑定 | business-ui | 1（色值要对得上） | Flash |
| 3 | tooltip：钩子类与业务库覆写 | charts、business-ui | 0 | Flash |
| 4 | 挂件预设与 AI 面 | charts | 0 | Flash |
| 5 | 四处手写配置改用绑定与预设 | examples、业务文档站 | 2、4 | Flash |
| 6 | 文档站接入 `/ng/`、导航覆盖测试、视觉基线 | docs-charts、visual | 1、4 | Flash |
| 7 | 排名变化图 `bump` | charts、docs-charts | 0 | Flash |
| 8 | 河流图 `streamgraph` | charts、docs-charts | 7（同一个新文件） | Flash |
| 9 | 三维：堆叠柱林与尺寸通道 | charts、docs-charts | 0 | Flash |
| 10 | 小提琴图 `violin` | charts、docs-charts | 7 | Flash |
| 11 | 三维漏斗 `funnel3d` | charts、docs-charts | 9 | Flash |
| 12 | 看板配方 | business-ui、docs-charts | 4 | Flash |
| 13 | MCP 目录同步 | 库外 | 6 到 12 的新页面全部登记 | 已完成（2026-12-10，独立工程 evoke-mcp 0.2.0） |
| 14 | 发版准备 1.0.0 | 版本号、更新记录 | 以上全部 | Flash 改文件，用户发布 |

- 第 0 到 5 批是 NG 档成立的最短路径。第 7 批起的新图型与第 2 批互不依赖，可以并行。
- 第 7 到 11 批建议排在第 6 批之后：新页面登记进导航后，有导航覆盖测试把关。
- 每批做完要同步三处：`docs-charts/ng/index.md` 的「现状」表、本文第 8 节的进度表、`packages/evoke-charts/DESIGN.md` §14 路线图对应行的状态。
- 每批的提交里不改与本批无关的断言和文案。

## 3. 兼容性承诺

1. `CHART_PALETTES` 只在末尾追加。前 7 项的 id、顺序、色值不变，`slice(0, 7)` 与改动前深相等。
2. 不传 `palette` 的图，系列色的读取路径与内置缺省色板都不变（`src/types.js:45-96`）。charts 站现有 14 张视觉基线零差异。
3. `<html>` 带 `eb-old-theme` 时，绑定与 tooltip 覆写都不命中：8 个系列色变量没有定义，`--ev-border-color-light` 回到业务库 `src/styles/variables.css:335` 的映射，tooltip 回到图表库自己的样式。
4. `--eb-ng-chart-1`、`--eb-ng-chart-2`、`--eb-ng-chart-grid`、`--eb-ng-chart-track` 的取值不变。`--eb-ng-chart-3` 改值，它目前没有任何引用。
5. 现有导出不改名、不改签名。新增导出只有 `ngWidgetOptions`；新增类名只有钩子类 `ec-tooltip`，不新增 CSS 变量。
6. 取值顺序不变：`series[].color` > `theme.colors` > `palette` > 运行时注入 > 样式表里的槽位 > 内置缺省槽。运行时换色的四条路径在绑定之上。
7. 现有图型的留白、线宽、字号、网格样式一律不动。挂件预设只作用于显式调用它的配置。
8. `CHART3D_RAMPS` 只追加 `ng` 一条。不指定色带时仍取 `classic`。
9. 生成器的新分支只在需求里出现明确的图型词时触发。不带这些词时，选型与现在一致。
10. 图表包是纯 JS，没有类型声明文件，新增导出不涉及类型产物。

## 4. 每批的改动与验收

### 第 0 批：DESIGN.md 写入 NG 档

改动：

- `packages/evoke-charts/DESIGN.md`，落点见 [design.md 第 13 节](./design.md#_13-designmd-改动清单)：
  - §2.1 内置色系表（`:55-63`）加 `ng` 一行，标 🔜；`:65-66` 补一句「NG 八槽与业务库的图表令牌逐槽相等」。
  - 文末新增一级章节「NG 档」，小节 NG.1 到 NG.7，内容取自 design.md 第 1 到 8 节。
  - §14 路线图（`:528-545`）追加第 17 到 25 行，对应关系见 design.md 第 13 节。除第 17 行（本章）标 ✅ 外，其余标 🔜。

验收：

- DESIGN.md 有「# NG 档」标题与 NG.1 到 NG.7 七个小节。
- NG.2 的八槽色值表与 `docs-charts/ng/design.md` 2.1 节逐槽相同，用脚本比对两张表。
- §2.1 的表有 `ng` 行；路线图有第 17 到 25 行。
- 不涉及代码：`node_modules/.bin/vitest run packages/evoke-charts/test` 仍是 23 个文件 446 项通过。

### 第 1 批：色系配置

三件事一起做：`ng` 色系、`ng` 色带、三维在暗色下取对色系。

改动，都在 charts：

- `src/palettes.js`：数组末尾追加 `ng` 条目，字面量见 design.md 5.1。
- `src/3d/palette.js:16-23`：`CHART3D_RAMPS` 末尾加 `ng` 一条，取值见 design.md 8.3；`:25` 的注释改成「未指定时取 classic」。
- `src/3d/chart3d.vue:196-198` 与 `src/3d/renderer/index.js:145`：取色系时把写死的 `undefined` 与 `false` 换成 `isDarkMode()`（`src/3d/core/color.js:232-238`，读的是 `html.dark`）。组件已经在监听明暗切换，`src/3d/chart3d.vue:791-800` 的 MutationObserver 发现 `dark` 类变化后重绘，重绘时重新取色，不用另加触发。
- `test/palettes.test.js:35-38`：标题改成「8 套色系」，期望数组末尾加 `'ng'`。
- `test/3d-schema-palette.test.js:82-83`：标题改成「8 套色系」，`toHaveLength(7)` 改成 `8`。
- `test/palettes.test.js` 新增断言：
  - `getTheme(false, undefined, 'ng').colors` 与 `getTheme(true, undefined, 'ng').colors` 逐槽等于色板表。
  - `CHART_PALETTES.slice(0, 7)` 与改动前的 7 项深相等。
  - `validateOptions({ type: 'bar', palette: 'ng' }).ok` 为 `true`；`validateOptions3d({ type: 'bar3d', palette: 'ng' }).ok` 为 `true`。
- `test/3d-schema-palette.test.js` 新增断言：
  - `html` 带 `dark` 类时，`palette: 'aurora'` 的三维图主题色首槽是 `#60A5FA`；不带时是 `#3B82F6`。`render3d` 在未传 `theme` 时同样。
  - `resolveChartRamp('ng', false)` 与 `resolveChartRamp('ng', true)` 各返回 5 个色值；不指定色带时曲面与散点的取值与改动前相同。
- 文案，位置见 1.2：
  - 「七套」改「八套」：`docs-charts/guide/palette.md:48`、`docs-charts/guide/theme.md:48`、`packages/evoke-charts/README.md:15`、`src/3d/palette.js:4` 的注释。
  - id 清单加 `ng`：`docs-charts/guide/palette.md:70`、`docs-charts/chart/api.md:32`、`docs-charts/3d/api.md:44`、`docs-charts/3d/theme.md:39-40`。
- DESIGN.md：§2.1 的 `ng` 行改成已实现，路线图第 18 行改 ✅。

验收：

- `node_modules/.bin/vitest run packages/evoke-charts/test` 全过；除上面点名的两处，没有改动既有断言。
- 缺省路径不变：`getTheme(false, undefined).colors[0]` 是 `#175DFF`，`getTheme(true, undefined).colors[0]` 是 `#4d8bff`。
- `pnpm --filter @wil-works/evoke-charts build` 通过。
- `pnpm docs-charts:build` 通过。打开 `/guide/palette`，试色按钮里有「NG」，总览里有 8 行，截图留证。
- `docs-charts/3d/theme.md:33` 的演示在暗色下切到暗色色系，截图留证。
- `pnpm visual:only -- --project=charts`：14 张零差异。

### 第 2 批：业务库的令牌与绑定

改动，都在 `packages/evoke-business-ui/`：

- `src/styles/ng-tokens.css`：design.md 4.1 列的三处（`:root` 段、`html.dark` 段、绑定规则）。
- `ng/components.json:217`：`EbChart` 的令牌清单改成 `--eb-ng-chart-1` 到 `--eb-ng-chart-8`、`--eb-ng-chart-grid`、`--eb-ng-text-secondary`。
- `pnpm ng:docs`，重新生成 `docs/ng/generated/components.md`。
- `src/utils/theme.ts:220-222` 的注释改成「回到样式表里的取值」。
- 新增测试 `test/ng-chart.test.js`（第 3 批往里加断言）：
  - 读 `src/styles/ng-tokens.css` 的文本。`:root` 段的 `--eb-ng-chart-1..8`、`html.dark` 段的对应值，与 `packages/evoke-charts/src/palettes.js` 里 `ng` 的 `light`、`dark` 逐槽相等，比较时不分大小写。
  - 系列色的 8 行写在 `:where(html:not(.eb-old-theme))` 里；网格色的 1 行写在 `html:not(.eb-old-theme)` 里。
  - `--eb-ng-chart-1`、`--eb-ng-chart-2`、`--eb-ng-chart-grid` 的明暗取值与改动前相同。
  - 每一行绑定都符合业务库令牌检查的放行格式（`scripts/check-token-rule.mjs:57-59` 的正则）。

写 `ng-tokens.css` 时注意：令牌检查按整行文本匹配，不区分注释。注释里出现 `--ev-` 字样又不成映射，会被判违规。注释里不要写令牌名。

验收：

- 切到 Node 24 后 `node_modules/.bin/vitest run packages/evoke-business-ui`：73 个原有文件全过，加 1 个新文件。
- `pnpm --filter @wil-works/evoke-business-ui build` 通过。
- `node packages/evoke-business-ui/scripts/ng-contract.mjs --check-docs` 输出「令牌 402 个」（改动前 397，新增 `--eb-ng-chart-4` 到 `--eb-ng-chart-8`）。
- 浏览器探针，在构建出的业务文档站首页（活图在 `NgHomePage.vue`，`/chart` 页无活图）明暗两种模式各一遍：
  - 8 个系列色变量的计算值去掉首尾空白后与色板表逐槽相等。
  - `--ev-border-color-light` 浅色下是 `#e6e6ec`。
  - 同一页加 `eb-old-theme` 类后：8 个系列色变量的计算值是空串；`--ev-border-color-light` 等于 `--eb-border-color-light`。
  - 运行时换色的四条路径，明暗两种模式下图表都取注入值；清除后回到 NG 色板。
- `pnpm visual:only -- --project=business`：9 张里 7 张零差异。`home` 与 `dark-home` 两张因绑定而变化（第 2 个系列从 `#5AD8A6` 变成 `#F28A2E`、网格线 `#F0F0F3` 变 `#E6E6EC`；暗色仅第 2 系列变 `#F59A4A`），核对后用 `node_modules/.bin/playwright test --project=business -g home --update-snapshots` 重录这两张。注意测试容差是 2%，「通过」不等于零差异，进度证据按实测差异数记。

### 第 3 批：tooltip

改动，图表库：

- `src/chart.vue:67`：tooltip 根元素的 class 改成 `"ev-chart__tooltip ec-tooltip"`。
- `src/3d/chart3d.vue:69`：改成 `"ev-chart3d__tooltip ec-tooltip"`。
- `scripts/check-token-rule.mjs:52-57`：注释与拦截条件按 design.md 7.1 改，只放行 `ec-tooltip`。
- `test/robustness.test.js:127`、`test/3d-component.test.js:172` 两处各加一条断言：tooltip 根元素的类名含 `ec-tooltip`。

改动，业务库：

- `src/styles/ng-base.css`：在浮层一节（现 `:430-455`）末尾加 design.md 7.2 的规则。
- `test/ng-chart.test.js` 加静态断言：`ng-base.css` 里有一条选择器为 `html:not(.eb-old-theme) .ec-tooltip.ec-tooltip` 的规则，声明恰好是 `border-color: transparent`、`border-radius: var(--eb-ng-radius-panel)`、`box-shadow: var(--eb-ng-shadow-panel)` 三行。

验收：

- charts 站 14 张视觉基线零差异；`/chart/line` 悬浮出的 tooltip 计算样式与改动前逐项相同（圆角 10px、1px 描边、投影 `rgba(15, 23, 42, 0.12) 0px 6px 20px`），截图留证。
- 图表库令牌检查通过。在 `src/chart.vue` 里临时加一个别的 `ec-` 类名，检查脚本报违规；去掉后恢复通过。
- 两个库的单测全过；`node packages/evoke-business-ui/scripts/check-token-rule.mjs` 通过。
- 浏览器探针，在构建出的业务文档站首页（活图在 `NgHomePage.vue`，`/chart` 页无活图）明暗两种模式各一遍：
  - NG 外观下：tooltip 的 `border-color` 是 `rgba(0, 0, 0, 0)`，`border-radius` 是 8px，`box-shadow` 等于 `--eb-ng-shadow-panel` 的计算值。
  - 紧凑密度下圆角是 6px。
  - 加 `eb-old-theme` 后：1px 描边、圆角 10px、投影是图表库的缺省值。
- 三维 tooltip 与二维共用同一个钩子类和同一条规则。业务文档站没有三维图的演示页，三维这一侧以上面的类名断言为准。

### 第 4 批：挂件预设与 AI 面

改动，都在 charts：

- 新文件 `src/presets.js`，`src/index.js` 导出 `ngWidgetOptions`。
- `src/schema.js:109-139`：`xAxis`、`yAxis` 补 `axisLine`（`show`、`color`、`width`）与 `axisTick`（`show`、`length`）。
- `src/ai/spec.js`：`SPEC_RULES`（`:249-267`）加一条挂件规则；`generateChartSpec(data, hint)`（`:79`）的 `hint` 新增可选键 `profile`，值为 `'ng-widget'` 时对产出的二维配置套用预设。
- `src/ai/examples.js`：加一条挂件场景的示例。
- `src/ai/lint.js`：带 `profile` 的配置按 320×120 做无头渲染。
- 新文件 `test/presets.test.js`。

验收：

- `test/presets.test.js` 逐条：
  1. 入参在调用前后深相等。
  2. 传 `padding: { top: 0 }`，结果是 `{ top: 0, right: 16, bottom: 24, left: 28 }`。
  3. 只传 `type`、`labels`、`series` 时，输出等于 design.md 6.2 的预设。
  4. 传 `theme: { textColor: '#111111' }`，结果的 `theme` 是 `{ backgroundColor: 'transparent', textColor: '#111111' }`。
  5. `type: 'sparkline'` 时输出没有 `padding`。
  6. `type: 'horizontal-bar'` 时，`ticks`、`axisLine`、`grid` 在 `xAxis` 里，`yAxis` 里没有。
  7. 输出过 `validateOptions` 零告警，过 `lintChartSpec` 零 error。
  8. 同样的入参调用两次，结果深相等。
- `generateChartSpec(data, { profile: 'ng-widget' })` 的产出带预设字段；不传 `profile` 时，`test/ai.test.js` 里现有的每个数据集产出与改动前深相等。
- `buildChartPrompt` 的文本含新规则与新示例；示例库自一致测试（`test/ai.test.js:195`）通过。
- 320×120 的画布上挂载预设产出的折线图：绘图区高 88px，y 轴刻度不超过 3 个，画布的调用序列里有 `setLineDash([4, 4])`。
- `pnpm --filter @wil-works/evoke-charts build` 通过。示例工程读的是图表包的 `dist/`，第 5 批依赖这次构建。

### 第 5 批：四处手写配置改用绑定与预设

四个文件做同一件事：删掉逐条读令牌的取色，颜色交给绑定；删掉手写的留白、刻度、轴线、网格样式、图例开关、动画开关，配置外层包 `ngWidgetOptions(...)`。各文件要保留的东西见下表。

| 文件 | 位置 | 保留 |
| --- | --- | --- |
| `examples/ebui-example-dashboard/src/pages/ng/NgDashboard.vue` | `:1007-1022` 趋势折线图 | `smooth`、`lineWidth`、`showSymbol`、`area`；`yAxis` 的 `min: 0, max: 140`；`padding` 的 `left: 36`（三位数刻度）；`ariaLabel` |
| 同上 | `:1024-1035` 渠道环形图 | 不套预设，预设的留白是给带轴的图定的。删掉 `theme.colors` 与 `theme.textColor`，`theme` 只留 `backgroundColor: 'transparent'`，四个扇区取色系的第 1 到 4 槽。配色以色系为准，不为它手选槽位 |
| `examples/ebui-example-crud-list/src/pages/ng/NgCrudList.vue` | `:697-715` | `yAxis` 的 `min: 0`；`ariaLabel` |
| `examples/ebui-example-approval/src/pages/ng/NgOrderApproval.vue` | `:623-648` | `smooth`、`lineWidth`、`showSymbol`、`area`；`yAxis` 的 `min: 0, max: 14`；两行注释；`ariaLabel` |
| `docs/components/widget.md` | `:138-152` | `smooth`、`lineWidth`、`showSymbol`、`area`；`yAxis` 的 `min: 0, max: 14`；`ariaLabel` |

- 三个示例页里 `readToken` 函数没有使用者了，一并删掉（`NgDashboard.vue:1006-1009`、`NgCrudList.vue:692-695`、`NgOrderApproval.vue:618-621`）。
- `void isDark.value` 那一行保留。它让明暗切换时配置对象换新，图随之重绘。
- `xAxis: { show: true, grid: { show: false } }` 四处都删。折线、柱状这类图的 x 轴网格缺省不画（图表库 `src/renderer/axes.js:238`）。
- 业务文档站 `docs/chart/index.md:38` 的示例色值是旧色板（`#175DFF`、`#5AD8A6`）。主站与旧版站共用这一页，改成不写色值的写法，前面补一句「默认外观下不用设系列色」。

验收：

- `readToken` 在三个示例页里出现 0 次；`docs/components/widget.md` 里没有 `'#5a5bdc'`、`'#f28a2e'` 字面量。
- 四个文件里不再出现 `theme.colors`、`gridColor`、`ticks: 3`、`padding: { top: 8`。
- 与改动前的截图逐页对照，允许的差异只有这些：
  - 三个示例页的折线、柱状图：轴文字从弱文字 `#95959B` 变成次文字 `#6B6B71`；留白归一成 8 / 16 / 24 / 28，GMV 图例外——y 轴有三位数刻度，左留白覆写为 36。系列色与网格色不变。挂件页的轴文字本来就是次文字色，无变化。
  - dashboard 的渠道环形图：四段依次是色系的紫、橙、青、品红。原来是紫、成功绿、橙、灰。页面内渠道圆点与磁贴图例的 tone 类同步改到 chart-2/3/4，同屏一处一色。
  - 环形图外侧标签删 `theme.textColor` 后取主文字色（`#6B6B71` → `#1A1A1C`），图例文字不变。
  - 末位 x 轴标签在右留白 16 下可能贴边（末字最多约 2px 被裁）；图表库首末标签夹取另开小批（第 6 节存量表）。
- 三个示例工程的构建通过；`node packages/evoke-business-ui/scripts/check-token-rule.mjs` 通过，它的范围包含 `examples/`（该脚本 `:22-26`）。
- 业务站 9 张基线零差异。挂件组件页与三个示例页不在基线里，另截图留证。

### 第 6 批：文档站接入、导航覆盖测试、视觉基线

扩展点见第 5 节。

改动：

- `docs-charts/.vitepress/theme/meta.js`：加 `NG_NAV`（两组：使用、规划文档）与扁平清单 `ALL_NG_PAGES`。
- `docs-charts/.vitepress/theme/DocLayout.vue`：顶栏入口、`isNg`、侧栏分支、搜索池、路径匹配。
- 新文件 `test/docs-site-nav.test.js`（导航覆盖测试）：
  - 读 `docs-charts/.vitepress/theme/meta.js`，把 `GUIDE_NAV`、`CHART_NAV`、`EXAMPLES_NAV`、`THREED_NAV`、`NG_NAV` 里每个条目的 `path` 规范化后收进集合：去掉首尾斜杠与 `.html`。
  - 遍历 `docs-charts/` 下除 `node_modules` 与 `.vitepress` 以外的 `.md`，换算成路由：去掉 `.md`；`某目录/index.md` 就是 `/某目录`；根目录的 `index.md` 是首页，跳过。
  - 断言两件事：每个页面的路由都在集合里；集合里每个路径都有对应的页面。
  - 加上 `NG_NAV` 后应当零遗漏。这条测试防的是「新页面没进导航」——库外的 MCP 目录生成器此前漏读过 `THREED_NAV`（`CHANGELOG.md:1200-1201`），三维 11 个页面一度检索不到。
- `docs-charts/ng/index.md`：
  - 两张静态预览换成一张 `palette: 'ng'` 的图，随站点的明暗切换取色。
  - 用法一节的三段示例从「未实现」改成可用写法，挂件预设一段按第 4 批的实际接口核对。
  - 「现状」表里本批完成的行改成「已实现」。全部改成已发布是第 14 批的事。
- `docs-charts/guide/design.md`：加「NG 档」一小节，链到 `/ng/`。`docs-charts/guide/theme.md`：补一句 tooltip 的钩子类 `ec-tooltip` 与覆写写法。
- `visual/charts.spec.mjs`：`PAGES` 与 `DARK_PAGES` 各加 `['ng-index', '/ng/']`。

验收：

- `pnpm docs-charts:build` 通过；全站没有死链，没有水合告警。
- 顶栏有「NG」入口；`/ng` 路由下侧栏显示 `NG_NAV` 两组；搜索能搜到 `/ng/` 下的四个页面。
- `test/docs-site-nav.test.js` 通过：加上 `NG_NAV` 后，站点现有的 63 个页面零遗漏。
- charts 站视觉基线从 14 张变成 16 张，新增的两张已录入。

### 第 7 批：排名变化图 bump

改动，按先后：

1. DESIGN.md 加 §3.13，内容取自 design.md 9.2。
2. 新文件 `src/renderer/charts-stat.js`，先放 `bump` 的布局计算、渲染。
3. `src/renderer/index.js`：导入，`switch`（`:158-384`）加分支，悬浮高亮带的条件（`:389-391`）加 `bump`。
4. `src/chart.vue`：空态判定（`:170-226`）加分支，`KEYNAV_TYPES`（`:2033`）加 `bump`。
5. `src/schema.js`：`CHART_TYPES`（`:7-13`）加 `bump`，加 `bump` 对象。
6. AI 面：`SPEC_RULES` 加一条；示例库加一条；生成器在需求带「排名变化」「名次变化」「排行变化」时产出 `bump`；lint 在系列超过 12 条时提示。
7. 测试：`test/type-coverage.test.js` 的 `CASES`（`:60` 起）加一条；新文件 `test/stat-charts.test.js`。
8. 文档：新页面 `docs-charts/chart/bump.md`；`docs-charts/.vitepress/theme/meta.js:59-66` 的「指标与目标」组加一页；图型数 29 改 30，1.2 节表里的 16 处在同一个提交里改齐，`packages/evoke-charts/README.md:11` 的清单加「排名变化图」；DESIGN.md 路线图第 21 行改 ✅。

验收：

- 布局单测，用 5 个系列、4 个时期的数据：
  - 名次矩阵逐点正确。
  - 两个系列同值时同名次，后面跳一名。
  - 缺失值所在的列没有名次。
  - `bump: { maxRank: 3 }` 时，第 4 名以后的点不画。
- 渲染冒烟：不进空态，画布有落笔。
- `labels` 是 2 个时两端画出系列名；是 3 个时不画。
- 键盘：方向键改变悬浮列，Enter 触发 `click`。
- 生成器：需求「看各渠道的排名变化」产出 `type: 'bump'`；现有用例的产出不变。
- 文档页至少 2 个 `DemoBlock`，`pnpm docs-charts:build` 通过；`test/docs-site-nav.test.js` 通过（新页面已在导航里）。
- 视觉基线加 `['chart-bump', '/chart/bump']` 与对应的暗色一张，共 18 张。

### 第 8 批：河流图 streamgraph

改动与第 7 批同类，落点在 `charts-stat.js`。先写 DESIGN.md §3.14。图型数 30 改 31。

验收：

- 布局单测：每一列各层上下对称，各层中点的纵向平均值落在绘图区的垂直中线上；列合计为 0 时高度为 0；负值处该层断开。
- 画布调用序列里没有数值刻度的 `fillText`，只有类目标签。
- 悬浮：命中层保持原样，其余层的不透明度是 0.22；tooltip 的占比保留一位小数。
- 生成器：需求「看各渠道的流量河流」产出 `type: 'streamgraph'`。
- 文档页 `docs-charts/chart/streamgraph.md`，「折线与面积」组（`docs-charts/.vitepress/theme/meta.js:30-38`）加一页；视觉基线明暗各一张，共 20 张。

### 第 9 批：三维堆叠柱林与尺寸通道

先在 DESIGN.md 三维篇章 §3.5 之后写细则。

改动：`src/3d/schema.js`（`bar.stack`、`scatter.sizeRange`、`scatterData[].size`）、`src/3d/renderer/charts/bar3d.js`、`scatter3d.js`、`src/ai/threed.js`（规则与选型）、`src/ai/examples.js`（`SPEC_EXAMPLES_3D` 加一条）、`docs-charts/3d/bar3d.md` 与 `scatter3d.md` 补示例、`docs-charts/3d/design.md` 补细则。

验收：

- 堆叠：每一层的底等于前面各层的累计；z 轴量程等于各列合计的最大值；拾取时每一层单独命中，tooltip 带该层的数值与累计值；图例隐藏一个系列后，上面的层落下来。
- 尺寸：`size` 的最小值映射到 4px，最大值映射到 12px，中间线性；没有 `size` 的点是 4px；tooltip 带出 `size`。
- `test/3d-renderer.test.js`、`test/3d-component.test.js` 各加断言；三维示例库自一致（`test/ai.test.js:589`）通过。
- 视觉基线：`3d-bar3d` 的明暗两张因为页面多了示例而重录；其余 12 张零差异。

### 第 10 批：小提琴图 violin

先写 DESIGN.md §3.15。`src/chart.vue` 另加按类目列命中的悬浮分支（design.md 9.5）。图型数 31 改 32。

验收：

- 计算单测：给定一组样本，带宽等于 `1.06 × 标准差 × n^(−1/5)`；采样点 64 个，范围等于样本的最小值与最大值；密度最大处等于类目槽宽的 40%。
- 退化：样本少于 3 个，或标准差为 0 时，只有箱线、没有密度外形。
- 箱线五数由样本算出，中位数线是 2px。
- 悬浮：tooltip 给样本数、中位数、均值、Q1、Q3。
- 文档页 `docs-charts/chart/violin.md`，「分布与关系」组（`docs-charts/.vitepress/theme/meta.js:67-78`）加一页；视觉基线明暗各一张，共 22 张。

### 第 11 批：三维漏斗 funnel3d

改动：新文件 `src/3d/renderer/charts/funnel3d.js`；`src/3d/types.js:72`、`src/3d/renderer/index.js:26-32`、`src/3d/schema.js` 登记新类型与 `funnelData`；文档页 `docs-charts/3d/funnel3d.md`；`THREED_NAV`（`docs-charts/.vitepress/theme/meta.js:141-152`）加一页；`docs-charts/3d/design.md` 补细则；「五种图型」按 1.2 节改成「六种」。

验收：

- 半径按值等比：最大值那层的半径等于给定的外半径，其余层的半径按平方根等比（面积即数值，与韦恩图同一条规矩）。
- 颜色一色到底，逐层向背景方向提亮；相邻两层的色值不同。
- 悬浮时该层上浮，离开后回到原位。
- `test/3d-renderer.test.js`、`test/3d-component.test.js` 各加断言；三维示例库自一致（`test/ai.test.js:589`）通过。
- 视觉基线加明暗各一张，共 24 张。

### 第 12 批：看板配方

改动：

- `packages/evoke-business-ui/ng/recipes/`：新增 `kpi-card`、`ranking`、`progress-ring`、`trend-widget` 四个配方，结构照 `order-approval.json`。
- `docs-charts/examples/widgets.md`：图表库视角的看板配方页，只讲图形与预设。`docs-charts/examples/index.md` 加一张案例卡，`docs-charts/.vitepress/theme/meta.js:114-123` 加一页。
- `pnpm ng:docs` 重新生成配方文档。

验收：

- `node packages/evoke-business-ui/scripts/ng-contract.mjs --check-docs` 通过，配方数是 5。
- 四个配方各有一份可运行的示例代码，示例里没有写死的图表色值。
- `docs-charts/examples/widgets.md` 至少 4 个 `DemoBlock`，构建通过。

### 第 13 批：MCP 目录同步（已完成 2026-12-10）

独立工程 `~/wil-works/evoke-mcp`（0.2.0，本地 git，未设远端）承接库外这条线：目录数据按库拆分在 `data/` 下（business.json / charts.json / ui.json，服务启动合并读取），生成器已读 `NG_NAV`，图表包依赖为 1.0.0。冒烟通过（10 工具、排名变化图生成 `type: 'bump'` 并过 lint、NG 档可检索、线上 .md 拉取正常）。

evoke-mcp 已在 2026-12-06 整包下线（提交 `02e456c`），目录数据在仓库之外生成。下线前的目录生成器读本仓的导航：`docs-charts/.vitepress/theme/meta.js` 的 `CHART_NAV`、`GUIDE_NAV`、`EXAMPLES_NAV`、`THREED_NAV`，以及业务文档站 `docs/.vitepress/theme/meta.js` 的 `CATEGORIES`；各工具从 `@wil-works/evoke-charts/ai` 与 `/3d` 取 schema、校验与生成器。

本仓这边到第 12 批结束时，新页面都已登记进导航，第 6 批的导航覆盖测试保证没有漏网的页面。

库外要做的三件事：

1. 目录生成器对着本仓重跑一次。新增可检索的页面有 9 个：`/ng/` 、 `/ng/requirements` 、 `/ng/design` 、 `/ng/migration` 、 `/chart/bump` 、 `/chart/streamgraph` 、 `/chart/violin` 、 `/3d/funnel3d` 、 `/examples/widgets`。生成器要读 `NG_NAV`，它此前漏读过 `THREED_NAV`（`CHANGELOG.md:1200-1201`）。
2. MCP 对图表包的依赖升到 1.0.0 并重建。工具读的是图表包的构建产物，新图型、色系 `ng`、挂件预设的规则要等依赖升级后才在工具里出现。
3. 冒烟：`list_components` 或 `search_components` 能搜到「排名变化图」与「NG 档」；`generate_chart_spec` 对「看各渠道的排名变化」产出 `type: 'bump'`。

验收：三件事各有输出留证。

### 第 14 批：发版准备 1.0.0

这一批只把仓库改到可发布的状态。tag、Release、npm 与文档站部署由用户按 `scripts/RELEASE.md` 执行。

改动：

- 版本号三处改成 1.0.0：`packages/evoke-charts/package.json:3`、`docs-charts/index.md:6` 的徽标、`docs-charts/.vitepress/theme/meta.js:181`。
- `CHANGELOG.md`：把 `## [Unreleased]` 下图表库的条目归并到 `## [charts 1.0.0] — <日期>`，日期在发版当天填。业务库的条目同样归并，版本号由用户定后填。
- `docs-charts/guide/changelog.md`：`releases` 数组头部加 1.0.0 的条目，`tag` 填 Release 的 tag 名。
- 数量口径最后核对一遍：二维图型 32 种、三维图型 6 种、色系 8 套。
- `docs-charts/ng/index.md`：撤掉「规划中」的说明，「现状」表逐项改成已实现；`migration.md` 第 8 节的进度表填齐证据。

验收：

- `node_modules/.bin/vitest run packages/evoke-charts/test` 全过，其中 `test/docs-site-version.test.js:27-44` 的三项对应 1.0.0。
- `node scripts/pre-release-check.mjs` 通过。
- `pnpm docs-charts:build` 通过，首页徽标是 v1.0.0。

发布步骤（用户执行，照 `scripts/RELEASE.md`）：

1. `gh release list` 查 tag 占用。tag 取共享序列的下一个，`v1.0.0` 已被 business-ui 1.0.0 的 Release 占用。
2. 业务库先定版本号。它本地是 1.0.0 且已在 npm 上，不改的话 Release 触发 `publish.yml` 时会被「已发布」守卫跳过，第 2、3、12 批的改动到不了 npm。
3. 建 Release。`publish.yml` 会发布所有本地版本不在 npm 上的包；只想发图表库时用 workflow_dispatch 选 `charts`。
4. 发布后按 `scripts/RELEASE.md` 第 5 节核验 npm，再按第 6 节部署文档站。

## 5. 文档站与视觉基线的扩展点

### 5.1 导航

图表文档站没有在 `config.mts` 里配侧栏，导航写在主题里（`docs-charts/.vitepress/config.mts:44-46`）：

| 要改的地方 | 现在的样子 | 怎么加 |
| --- | --- | --- |
| `docs-charts/.vitepress/theme/meta.js:129-153` | `THREED_NAV`，两组 | 照它的结构加 `NG_NAV`：第一组「NG」放篇章首页，第二组「规划文档」放需求、设计、迁移三页 |
| `docs-charts/.vitepress/theme/meta.js:166-168` | `ALL_THREED_PAGES` | 加 `ALL_NG_PAGES` |
| `docs-charts/.vitepress/theme/meta.js:21-106` | `CHART_NAV`，按图型分组 | 新图型页加进对应的组 |
| `docs-charts/.vitepress/theme/meta.js:109-126` | `EXAMPLES_NAV` | 第 12 批加一页 |
| `docs-charts/.vitepress/theme/DocLayout.vue:148` | 导入各导航 | 加 `NG_NAV` 与 `ALL_NG_PAGES` |
| `docs-charts/.vitepress/theme/DocLayout.vue:159-163` | 按路由前缀判断当前分区 | 加 `isNg`，前缀 `/ng` |
| `docs-charts/.vitepress/theme/DocLayout.vue:166-189` | 各分区的侧栏分组 | 在最后的不命中分支之前加 `isNg` 一支 |
| `docs-charts/.vitepress/theme/DocLayout.vue:195` | 顶栏的「三维图表」入口 | 照它加一个「NG」入口，路径 `/ng/`。图标名要在 evoke-ui 核心图标集里，现有 80 个，`star` 在其中 |
| `docs-charts/.vitepress/theme/DocLayout.vue:211` | 站内搜索的页面池 | 并入 `ALL_NG_PAGES` |
| `docs-charts/.vitepress/theme/DocLayout.vue:217-225` | 路径匹配 | 照 `/3d/` 的写法补 `/ng/index.html` |

窄屏的抽屉导航由 `navItems` 拍平而来（`docs-charts/.vitepress/theme/DocLayout.vue:234-240`），顶栏加了入口它会自己出现。`isChart` 的判断排除了 `/3d` 前缀（`:161`），`/ng` 与 `/chart` 没有前缀重叠，这一处不用改。

### 5.2 视觉基线

| 站 | 文件 | 加什么 |
| --- | --- | --- |
| charts | `visual/charts.spec.mjs:11-22` 的 `PAGES` | `/ng/`、每个新图型页、`/3d/funnel3d` 各一张 |
| charts | `visual/charts.spec.mjs:24-29` 的 `DARK_PAGES` | 与上一行相同的四类页面各一张 |
| business | `visual/business.spec.mjs:15` | 不加页。`home` 明暗两张在第 2 批按预期重录 |

charts 站的基线数随批次变化：14（现在）→ 16（第 6 批）→ 18（第 7 批）→ 20（第 8 批）→ 22（第 10 批）→ 24（第 11 批）。

### 5.3 规划页的发布

`docs-charts/ng/` 的四个页面都发布：不加 `srcExclude`，都进 `NG_NAV`，`llms.txt` 与 `llms-full.txt` 也会带上它们。业务文档站对 `docs/ng` 是整个排除的（`docs/.vitepress/config.mts:147-151`），两站做法不同，这是定下来的。

站点的部署由用户手动触发，本计划不含部署步骤。

## 6. 顺带发现的存量问题

| 问题 | 位置 | 处理 |
| --- | --- | --- |
| 三维在暗色下取到色系的浅色一套 | `src/3d/chart3d.vue:196-198`、`src/3d/renderer/index.js:145` | 第 1 批修 |
| 色带的注释说「未指定时随色系联动」，实现是缺省取 `classic` | `src/3d/palette.js:25` | 第 1 批改注释 |
| `axisLine`、`axisTick` 渲染器支持，schema 里没有 | 图表库 `src/renderer/axes.js:28-50` 对照 `src/schema.js:109-139` | 第 4 批补 |
| `clearSeriesPalette` 的注释说清除后回到内置色板，NG 外观下不是 | 业务库 `src/utils/theme.ts:220-222` | 第 2 批改 |
| 业务文档站内嵌图表页推荐的系列色是旧的蓝色一套 | `docs/chart/index.md:38` | 第 5 批改成不写色值 |
| 业务文档站挂件组件页的示例直接写了图表色值 | `docs/components/widget.md:143-144` | 第 5 批 |
| 示例工程读图表包的 `dist/`，文档站读 `src/` | `examples/ebui-example-dashboard/vite.config.js:17-30` | 不改。改了图表库源码、又要在示例工程里看到效果时，先重建图表包 |
| 文档站重启后仍返回旧页面 | `vitepress preview` 把压缩后的页面缓存在内存里 | 重建后重启预览服务器再验 |
| ~~末位 x 轴标签居中画在最后一个数据点上、不夹取~~ | `src/renderer/axes.js` | 已完成：首末类目标签画布夹取（留 2px），DESIGN §4 立标准，2026-12-10 小批落地 |
| 默认外观下换主色，图表第 1 系列不再跟随主色（绑定把系列槽常供，`types.js:46` 槽 1 回退主色的路径不再触发） | `docs/guide/theming.md:25`、`:149`、`docs/components/config-provider.md:171`、业务库 `src/utils/theme.ts:13`、`src/components/config-provider/index.vue:35`、`docs-charts/guide/theme.md:44`、`guide/palette.md:3` 七处仍写「换主色图表跟随」 | 第 5 批统一改为「配色以色系为准」的说法（与已定决策 8.1.11 一致），不改代码 |

## 7. 回归命令

都在仓库根目录执行。

```bash
# charts 单测
node_modules/.bin/vitest run packages/evoke-charts/test

# 业务库单测（要用 Node 24）
PATH="$HOME/.nvm/versions/node/v24.15.0/bin:$PATH" node_modules/.bin/vitest run packages/evoke-business-ui

# 两个包的构建，各自内含令牌检查
pnpm --filter @wil-works/evoke-charts build
pnpm --filter @wil-works/evoke-business-ui build

# NG 契约、文档漂移、页面规则
pnpm ng:verify

# 文档站构建与视觉回归（先构建，再比对；产物已是最新的话只跑第二行）
pnpm docs-charts:build && pnpm docs:build
pnpm visual:only

# 只重录一张基线
node_modules/.bin/playwright test --project=business -g home --update-snapshots

# 发版前检查
node scripts/pre-release-check.mjs
```

改数量文案之前重新定位：

```bash
grep -rn "29 种" --include='*.md' --include='*.vue' --include='*.mts' --include='*.json' . \
  | grep -v "node_modules\|/dist\|CHANGELOG\|changelog"
grep -rn "七套\|7 套\|classic / aurora\|五种图型\|五种三维" --include='*.md' --include='*.js' . \
  | grep -v "node_modules\|/dist\|changelog"
```

注意事项：

- 两个文档站都经别名直接读图表库的 `src/`（`docs-charts/.vitepress/config.mts:24-27`、`docs/.vitepress/config.mts:179-180`），业务文档站读业务库的样式也是 `src/`（同文件 `:163-164`）。改完源码重新构建文档站就生效，不用先重建两个包。
- 两份 VitePress 构建共用 `.temp` 目录，必须一个跑完再跑另一个。
- 视觉回归的配置会给三站各拉起一台预览服务器，不分 project（`playwright.config.mjs:42-55`）。只跑一站时另外两站的构建产物也要在。
- 重录基线只重录本批点名的那几张，重录前先核对差异确实来自预期的变化。

## 8. 进度

| 批次 | 状态 | 证据 |
| --- | --- | --- |
| 0 DESIGN.md 写入 NG 档 | 完成 | NG.1–NG.7 写入 + §2.1 `ng` 行 + 路线图 17–25 行；八槽表与规划文档 2.1 节逐槽比对一致；charts 单测 23 文件 446 项绿；5.4 评审通过后勘误（色差按 D65 + sRGB 解码复算修正，交叉引用与行号校准，独立接入样式补暗色轴线变量） |
| 1 色系配置 | 完成 | `ng` 色系入注册表（明暗各 8 槽）+ `ng` 色带 + 三维取色改传 `isDarkMode()`（chart3d.vue / renderer/index.js）；单测 23 文件 451 项绿（新增 5 项）；「七套 / 7 套」三处与四处 id 清单改齐；包构建与文档站构建过、产物含 NG 行与试色按钮；视觉基线 14 张零差异；`/guide/palette` 与 `/3d/theme` 明暗切换截图验收通过（评审无头补验） |
| 2 业务库令牌与绑定 | 完成 | 数据图形段扩到 8 槽（明暗，chart-3 改青）+ `:where` 系列色绑定 8 行与网格绑定行；EbChart 契约令牌清单更新并重新生成 docs；theme.ts 清除注释改「回到样式表里的取值」；新增 `ng-chart.test.js`（评审后加强：选择器精确断言 + 9 行整行格式校验）；业务库单测 74 文件 1271 项绿（Node 24）；令牌检查过；契约 33/1/402；业务构建过；无头探针全过（明暗 8 槽计算值、eb-old-theme 退出、运行时换色四条路径、真实图表落笔紫橙青品红）；视觉 9 张里 7 张零差异，`home` 明暗两张按预期重录（差异 = 第 2 系列变橙 + 网格变深，落在画布内） |
| 3 tooltip | 完成 | 二维/三维 tooltip 根元素加钩子类 `ec-tooltip`（原类名保留）；图表库令牌检查只拦 `EcChart` 与 `ec-*` 类名、仅放行 `ec-tooltip`（评审 15 拦 / 9 放双向验证）；业务库 `ng-base.css` 覆写：不描边 + 面板圆角（8px，紧凑密度 6px）+ 面板投影；两库单测 24 文件 461 项绿（新增 2 个用例、另加 1 条断言）；双包构建过；视觉 23 张全过（容差 2%），零容差下 charts 7 张逐像素相同、另 7 张差 15–892px（组件数文案、暗色切换图标、曲面页色带说明，均不在画布），business 8 张逐像素相同、`/chart` 差 230px（侧栏选中态） |
| 4 挂件预设与 AI 面 | 完成 | 新文件 src/presets.js 导出 ngWidgetOptions（六对象逐字段合并、horizontal-bar 轴设置落 xAxis、sparkline 不写 padding、不读 CSS 变量）；schema 的 xAxis/yAxis 补 axisLine/axisTick；SPEC_RULES 加挂件规则；generateChartSpec 接受 hint.profile='ng-widget'（三维 spec 不套）；examples 加挂件示例；lintChartSpec 按 profile 用 320×120 渲染；presets.test.js 12 项全绿（含 320×120 挂载探针：绘图区 8–96、y 刻度 ≤3、setLineDash([4,4])）；charts 24 文件 465 项绿；包构建过；不传 profile 的既有产出不变（ai.test.js 全过即证）；评审通过后收尾：sparkline 自带 padding 不删（逐字段合并）、horizontal-bar 入参 yAxis 原样保留、生成路径无轴图型只套图例/动画/底色且生成器图例让位预设、buildChartPrompt 用例签名修正并断言示例句、17 项用例全绿（469） |
| 5 四处手写配置 | 完成 | 四个文件改用 ngWidgetOptions（dashboard 折线 + crud-list 柱状 + approval 折线 + 挂件组件页），各自保留计划点名的字段；dashboard 环形图不套预设、删 theme.colors，四扇区走 NG 绑定；readToken 三页清零；xAxis 手写行四处全删；docs/chart/index.md 示例去旧色值并补「默认外观下不用设系列色」；七个「换主色跟随」说法改为「配色以色系为准」（migration §6 存量行兑现）；crud-list/approval 两示例工程补 charts workspace 依赖；三示例构建过、业务库令牌检查过、业务站 9 张基线过（chart-embedded 因文案变化重录）、charts 站 14 张过 |
| 6 文档站接入 | 完成 | meta.js 加 NG_NAV（NG / 规划文档两组）与 ALL_NG_PAGES；DocLayout 加 isNg 分支、顶栏 star 图标 NG 入口、侧栏分组、搜索池、路径匹配；新增 test/docs-site-nav.test.js（双向零遗漏；63 个 md 含首页，测试覆盖 62 个路由）；/ng/ 首页预览换单张 palette:'ng' 真图；guide/design.md 加 NG 档小节链 /ng/、guide/theme.md 补 ec-tooltip 句；视觉基线 14→16（ng-index 明暗录入并眼验）；docs-charts:build 过、charts 26 文件 472 项绿 |
| 7 排名变化图 | 完成（评审退回后返修毕） | DESIGN §3.13 立标准；新文件 src/renderer/charts-stat.js（竞赛排名矩阵 + 渲染，并列 1、2、2、4，缺失断线，maxRank 截断，两期端点内侧标签）；dispatcher 分支与悬浮高亮带接 bump；chart.vue 空态与 KEYNAV_TYPES；schema 类型枚举与 bump 对象；SPEC_RULES/示例/生成器（排名变化|名次变化|排行变化 触发）/lint 超 12 系列提示；stat-charts.test.js 5 项布局单测 + type-coverage bump 冒烟；chart/bump.md 双 DemoBlock 进导航；图型数 29→30（15 处）+ 包 README 清单加排名变化图；基线 16→18；charts 27 文件 481 项绿；评审退回四项返修 + 复核二轮两项：焦点淡化改传 renderCtx（首版误传画布上下文，focusSeries 恒 undefined 空操作）、高亮带消费侧改「第一个在该列有点的系列」（隐藏塞空数组曾让高亮带丢失，折线/面积图同享此修）、端点标签 alpha 跟随焦点与入场、renderChart 级消费侧测试三场景、api.md 断言加强为 type 行集合比对、api.md 补 bump 配置行与选型链接：悬浮点结构改每系列数组（缺失 [NaN,NaN]，此前完整数据无准线、缺失数据悬浮抛错）、悬浮列空心圆环、端点标签主文字色与对称避让（此前误用不存在的 textColorPrimary 继承系列色）、endLabels 语义定版（缺省仅两期/true 恒画首末/false 恒不画）、图例悬浮与 emphasis 焦点淡化接入 focusAlpha、避让加边界放不下不标、api.md 枚举与选型指南补 bump 并加导航测试断言、文档与实现对齐（tooltip 名次随后补并写明） |
| 8 河流图 | 完成 | DESIGN §3.14 立标准；charts-stat.js 增 computeStreamLayout（列合计×比例沿中线对齐、负值/缺失断开）与 renderStreamChart（层带填充浅 80%/暗 85%、smooth 单调插值、指针所在层保持其余 22%、单列窄带兜底）；dispatcher/空态/KEYNAV/schema 接线；tooltip 附加列钩子（bump 名次 + stream 占比保留一位小数，chart.vue statTooltipExtras）；SPEC_RULES/示例/生成器（河流|此消彼长）/lint 负值提示；stat-charts.test.js 河流布局 3 项（对称/零合计/负值断开）；chart/streamgraph.md 双 DemoBlock 进折线与面积组；图型数 30→31（15 处）+ 包 README 清单；基线 18→20；charts 27 文件 486 项绿；api.md type 行断言抓到漏登记并当场修正；**评审退回（1 P0 + 4 P1）返修毕**——smooth 下边界先落笔再插值（P0 右缘缺口，bezier 第二份拷贝的起笔缺陷，收敛为 charts-basic 导出的 traceSmoothSegment 共享函数）、命中层随同列竖移重绘、tooltip extras 与行同源过滤（缺失行错位）、bump 名次按系列名取原下标（隐藏系列错位）、暗色 85% 经 renderCtx.isDark 修通、左留白 16、隐藏让位重新归一、窄带裁剪、生成器河流词前置、streamgraph 负值走 lint 通道、type-coverage 冒烟 + smooth 闭合回归锁定；基线 20 张全过 |
| 9 三维堆叠柱林与尺寸通道 | 完成 | DESIGN 三维篇章补堆叠与尺寸细则；3d/schema.js 加 bar.stack 与 scatter.sizeRange；bar3d.js 堆叠分支（z 轴量程=列合计最大、进深占满、自下而上叠放、meta 带累计值）；scatter3d.js 尺寸通道（第 4 元素→sizeRange 线性映射、无 size 取下限、meta 带 size）；SPEC_RULES_3D 两条 + 示例一条；3d/bar3d.md 与 scatter3d.md 补 DemoBlock；3d-renderer.test.js 加 3 项；charts 27 文件 490 项绿 |
| 10 小提琴图 | 完成（一审退回后返修毕） | DESIGN §3.15 立标准；charts-stat.js 增 computeViolinBandwidth（1.06σ·n^(−1/5)）+ computeViolinDensity（高斯核 64 采样点）+ computeViolinStats（五数概括）+ renderViolinChart（密度外形 25% 填充 + 内嵌箱线 + 退化只画箱线）；chart.vue 空态/KEYNAV/tooltip 附加（样本数/中位数/均值/Q1/Q3）；schema 加 violinData 与 violin 配置；SPEC_RULES/示例/生成器（分布|小提琴|离群）/lint 样本<3 提示；stat-charts.test.js 布局 4 项；chart/violin.md 双 DemoBlock 进分布与关系组；图型数 31→32（15 处）；基线 20→22；charts 27 文件 497 项绿；一审退回（1 P0 + 3 P1）返修毕——P0 悬浮命中分支补齐（chart.vue getHoveredData 加 violin case，此前 tooltip/准线/描边全链路失效）、renderYAxis/renderXAxis 补齐（此前无数值刻度与类目标签）、type-coverage 补 violin 冒烟、migration 半宽措辞统一、violin.md 退化 Demo 换 <3 样本数据、api.md 补 violinData/violin 行 |
| 11 三维漏斗 | 完成 | DESIGN 三维篇章补细则；新文件 src/3d/renderer/charts/funnel3d.js（逐层圆盘叠放、半径 √(v/max) 等比、颜色一色到底逐层提亮、悬浮上浮、层名标盘沿外侧）；types/schema/renderer index 注册；SPEC_RULES_3D + SPEC_EXAMPLES_3D；3d/funnel3d.md + DemoBlock 进 THREED_NAV；五种→六种全改；基线 22→24；charts 27 文件 499 项绿 |
| 12 看板配方 | 未开始 | |
| 13 MCP 目录同步（库外） | 已完成（2026-12-10） | 独立工程 `~/wil-works/evoke-mcp` 0.2.0：目录按库拆分（business/charts/ui 三份文件）、生成器读 NG_NAV、charts 依赖 1.0.0、冒烟全过 |
| 14 发版准备 1.0.0 | 完成 | 版本号三处 1.0.0；CHANGELOG 归并；数量口径核对（32 二维 + 6 三维 + 8 色系）；ng/index.md 撤规划中；发布步骤见 scripts/RELEASE.md |
