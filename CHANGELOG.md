# Changelog

本库遵循 [Semantic Versioning](https://semver.org/)。

## [business-ui 3.0.0 / ui 1.3.0 / charts 2.6.1 / agent 0.3.0] — 2026-12-25

> major：business-ui 核心交互原语升级至 Reka UI 2.12 并内化 D1–D8 契约增强，保留 Eb* API 与 eb-* 类名契约，组件契约扩展至 158 项。

### business-ui 3.0.0

- 核心交互原语（Dialog/Drawer/Select/Dropdown/Tabs/Popover/Tooltip/Popconfirm/ContextMenu/Segmented/Checkbox/Radio/Switch/Slider/ConfigProvider）底层升级至 Reka UI 2.12，保留 Eb* API 与 eb-* 样式类契约；`peerDependencies.vue` 更新为 `>=3.5.22`，新增运行时依赖 `reka-ui`。
- 层栈与无障碍：非模态不再误标 `aria-modal` 或圈禁 Tab（D1）；自绘选择器弹层统一接入 `registerOverlayLayer` 全局层栈，Esc 只关闭栈顶并支持 Reka/自绘混合层序（D2）；修复 `useFocusTrap` 对 fixed 子元素可见性误判（D3）；`EbConfigProvider` 嵌套语言包按键级深度合并（D6）。
- 表单增强：`EbForm` 新增 `errors` 服务端错误注入与编辑自动清除、提交失败自动聚焦首个无效字段、`validationMode` 与失败后复验（D5）；`EbFormItem` 支持 `name` 别名与 `description`；`EbDrawer` 支持三态 modal、snapPoints 与带 reason/cancel 的关闭拦截（D7）。
- 新增组件与 Agent 能力：`EbGateAction`、`EbProvenance`、`EbCompositionBar`（契约登记 status: proposed，总数达 158 项）；导出 `createEvokeAgent` / `confirmMark` / `secretMark` / `hiddenMark` 等 Agent Bridge 接口（D8）。
- 缺陷修复：Table 列更新死循环/列序/单选显示、Pagination 尺寸继承与页码按钮可达性、Tree 数据刷新保留展开勾选与禁用级联、Upload 多文件累积与 abort、Transfer 嵌套 label、Scrollbar/Splitter 边界，以及 formatNumber 进位、v-copy 回退文本、Qrcode 空 context 保护。

## [business-ui 2.3.0 / ui 1.3.0 / charts 2.6.1 / agent 0.3.0] — 2026-12-25

> minor / patch：组件 API 与默认外观秩序修整（柔色变体、标题说明层级、Widget 边框与高度自适应、侧栏白壳与收起态、Segmented 轨道、表格分页边距），12 个业务配方骨架、9 个场景模板与中后台脚手架统一重构；Agent CLI 补齐浏览器运行时验收内核；evoke-ui 官网组件补齐 ARIA 键盘模式与标题层级；evoke-charts 渲染容错补丁；随版发布 Linux 固定镜像视觉基线 CI 与图表性能基准工具。

### business-ui 2.3.0

- **按钮与表单控件层级**：`EbButton` 新增 `variant`（`solid` / `soft` / `subtle` / `outline` / `ghost` / `link`，默认 graphite 主按钮逻辑不受影响）；`EbSwitch` 新增 `label` / `description` 富标签与正确的键盘焦点环；`EbInput` / `EbTextarea` / `EbInputNumber` 聚焦增加 3px 主色柔光环，InputNumber 步进钮改为圆角浮块样式；`EbProgress` 环心支持双行排版并补等宽数字；`EbInput` / `EbInputNumber` / `EbSelect` 补齐 FormField 关联 ARIA
- **卡片与挂件容器**：`EbCard` 新增 `title` / `description` / `titleTag`（头、体、底水平内边距统一 `--eb-card-padding`，无框靠浅灰画布 `#f6f7f9` 与白卡 `#ffffff` 明度分层）；`EbWidget` 新增 `description` 与 `#description` 插槽、`minHeight` 可选 prop——默认保留 `--eb-border-container` 外框；纯文字挂件不硬撑最小高度、被同行撑高时垂直居中，带迷你图正文末位图表自动伸展贴底；32px 柔底圆角图标锚点
- **壳层、收起态与控件细节**：`AppShell` / 侧栏令牌收口 `tokens.css`（浅色白侧栏配灰色选中块与极浅右线，与顶栏连成 L 形白壳；`--eb-sidebar-*` 可在 `html:root` 覆盖）；修复 `AppShell` 收起态品牌区顶死、辅助按钮与账户文字溢出（兼容业务自定义类名与 `EbButton` 直子节点），收起时保留头像与明暗切换图标竖排居中；`EbSegmented` 新增 `--eb-segmented-bg`（浅色轨道 `#ececef`，在白卡与灰画布上均清晰）与同心圆角；`EbInspector` 内容同步与滚动锁时序修复（消除插槽在渲染外调用的全部历史告警），`DataWorkspace` Inspector push/overlay 与窄屏回落完善；`SectionCard` 标题与正文间距收紧，通栏无内距容器表格与分页不叠外框、分页距底 16px 不贴边
- **12 个业务配方骨架与契约整体重构**：统一四列等高 KPI（去 `.is-wide` 挖洞）、单主色/同色相阶图表取色（读取真实 `--eb-*` 计算值）、无卡中卡与 Inspector 无底色字段；`order-approval` 回归纯工作区、`settings-form` 真吸底保存与离开确认、`workspace-list` 真分页/双视图/CRUD/CSV 导出等；12 个配方版本与契约、生成文档、`agent-manifest.json` 同步更新
- **场景模板与中后台脚手架重构**：9 个场景模板统一「云眠数科」品牌与入口（本地 dev 与 live 同源），清理假交互 toast 与全局密度污染、筛选维度混排与 `undefined` 字段等；`ebui-admin-scaffold` 修复透明壳变量与 `EbPopover` / 命令面板快捷键 / 表头国际化问题，首页三段式与成员/订单真实跨路由 CRUD 及 CSV 导出、分页档位合理可见；文档与契约正文去除外部对标字样，撤回缩略图画廊改为工程目录列表

### Charts 性能基线与报告（PR-08）

- **独立基准入口（复用 runtime harness）**：`examples/evoke-agent-runtime/bench.html` + `src/bench/`——`probe.js` 跟踪 Canvas 2D 绘制调用/帧耗时、rAF、定时器、ResizeObserver/MutationObserver 与事件监听；`scenarios.js` 提供 11 个固定种子场景（折线/面积 1 万与 10 万点含 null 断段和 dataZoom、散点 1 万点连续 hover、日历热力 365 天、4 级树图/旭日各 164 节点、3D 柱林 80 柱 / 散点 2000 点 / 曲面 40×40）；`main.js` 暴露 `window.__chartBench.runSample(id)` 采集首帧、更新、hover、resize、3D 投影/绘制拆分与 destroy 清理
- **受维护命令与产物**：根脚本新增 `bench:charts`（`bench/charts/run.mjs`）——启动 Vite harness 与真实 Chromium，按预热 5 + 采样 10 聚合 p50/p95、min–max、样本标准差 σ 与 CV，记录浏览器/Playwright/OS/CPU/DPR/数据规模/提交 SHA，输出 `artifacts/charts-bench/charts-bench.json` 与 `charts-bench.md`；支持 `--warmup / --samples / --only / --baseline / --save-baseline / --out-dir`
- **统计与基线对照**：`bench/charts/stats.mjs` 提供纯函数统计、基线对比（p50/p95 Δ%、±20% ⚠ 提示）与 Markdown 生成，配套 `stats.test.js` 5 条单测随 `pnpm test` 运行；首个基线写入 `bench/charts/baseline.json`（首个场景基线：`line-100k` 首帧 p50/p95 88.10/92.88ms、抽稀代表点 3,123 / 40,000；`scatter-10k` 首帧 12.40/13.93ms、首帧绘制调用 40,125；`surface3d-grid` 首帧 12.00/13.21ms、3D 投影/绘制 7.15/2.60ms）
- **清理与阶段策略**：全部 11 场景 × 10 样本 `destroy` 清理 10/10 通过（rAF/定时器/Observer/监听归零、destroy 后事件零绘制、2D 画布宽高归零；Vue Transition `whenTransitionEnds` 180ms 兜底定时器不计入泄漏）；当前 `gate.enforced=false` 仅报告不设门禁，待离散度稳定后再设预算
- **基准发现（留 PR-09D）**：挂载后同一 tick 内 `update()` 可能被初始 `ResizeObserver` 回调的 `debouncedRender(false)` 覆盖并因尺寸未变提前返回而丢帧；基准等两帧让初始回调落定后再测更新，PR-08 不夹带 EvChart 行为改动，已在 `bench/charts/README.md` 记录

### 视觉回归 Linux 基线与 CI（PR-07）

- **固定 Linux 视觉环境**：CI 新增独立 `visual` job，整个 job 运行在 `mcr.microsoft.com/playwright:v1.63.0-noble`（Ubuntu 24.04 + 镜像自带 Chromium 与字体；`@playwright/test@1.63.0` 与 lockfile、镜像 tag 同版本）；固定 viewport 1280×800、DPR 1、zh-CN、Asia/Shanghai、workers 1，三站构建后执行全量截图对比
- **平台隔离与无基线明确失败**：`playwright.config.mjs` 显式固定 `snapshotPathTemplate`（`{-snapshotSuffix}` 生成 `-darwin.png` / `-linux.png`）并设置 `updateSnapshots: 'none'`，缺失或不匹配的基线直接失败且不自动写入；Linux 只读写 `*-linux.png`，新增 **177 张 Linux 独立基线**（ui 146 + business 9 + charts 22），不复用 Darwin 图片；配置层对 CI `--update-snapshots` 直接抛错，`scripts/visual-update-guard.mjs` 再次拦截
- **截图前语义守卫**：`visual/helpers.mjs` 新增 `assertPageHealth`（`#app` 根、标题非空、正文非空、404 特征）并在 ui / business / charts 截图前调用；保留图表 `assertNoEmptyState` 与官网容器边界守卫；更新基线前要求 `pnpm test:agent-runtime` 语义通过
- **本地可复现 Linux 流程**：新增 `scripts/visual-linux.mjs`（按 `git ls-files` 导出干净副本到固定镜像内 `pnpm install`、构建三包/三站与 Playwright，不回写宿主 `node_modules`），根脚本新增 `visual:linux`（校验不改文件）、`visual:update:linux`（更新并输出新增/修改/陈旧清单）、`stability N`（更新后连续 N 轮验证）
- **失败产物**：`use.trace: 'retain-on-failure'`、`outputDir: 'test-results/visual'`；CI 失败时上传 actual / expected / diff 与 trace
- **验证**：Linux 固定镜像内执行 update + 连续两轮全量：**181/181 通过**（8.9m / 8.1m / 8.2m，0 失败）；本机 Darwin 定向 `business 站 · home` 仍命中既有 `-darwin.png` 基线通过；新增 `visual/README.md` 记录环境、平台隔离、语义守卫与基线更新单独提交流程

### UI 配方与运行时 CI（PR-06C）

- **官网 2 个配方落地真实状态与运行时验收（1.1.0）**：`product-landing` 与 `case-showcase` 骨架通过可选 `initialState` 支持 `default / loading / empty / error`——loading 保留区块顺序显示占位与状态文案，empty 隐藏列表保留引导与「刷新内容」主操作，error 保留页头页脚并提供「重新加载」重试（触发 `retry` 事件）；全部文案与操作不改动默认态。骨架新增 `data-state` / `aria-busy` 状态标记，`case-showcase` 案例卡片补 `href` 可聚焦并新增 `#delivery` / `#testimonial` 锚点
- **Runtime 布局断言扩展**：新增 `sameLeftEdge`（`target` + `with`，±1px 校验标题与主体左边缘对齐）与 `above`（校验渲染后的区块上下顺序）；受控断言共 13 种，`validateRuntimeConfig` 校验 `with` 目标与未知字段，`runtime.test.js` 与 `runtime/engine.spec.mjs` 均有正反用例
- **官网配方 `verification.runtime`**：两配方均覆盖四态、明暗主题、桌面（1440×900）与移动（390×844）视口，默认态断言标题/主体左边界、区块上下顺序、主导航、FAQ、重点定价档、CTA、页脚与横向溢出；交互覆盖 FAQ 单开折叠（落地页）、案例卡片焦点（案例页）、导航键盘 Tab 顺序、空态刷新与错误态重试，各 11 用例（共 22）；**32/32 配方**均有运行时契约（260 个浏览器用例 = 业务 90 + 图表 148 + 官网 22）
- **独立 `test:agent-runtime` 套件**：新增 `playwright.agent.config.mjs`（只自动启动 4176 harness）与 `runtime/` 下三组 Playwright spec（`recipes.spec.mjs` 32 配方、`chart-types.spec.mjs` 13 个非默认图型、`engine.spec.mjs` 引擎矩阵/失败截图/错误捕获/布局断言/CLI/安装态）；浏览器用例从默认 `pnpm test` 移出，CI 新增独立 `agent-runtime` job（构建三包、安装固定版本 Chromium、运行并上传失败产物）
- **harness 支持官网骨架**：`examples/evoke-agent-runtime/src/main.js` 注册 `@wil-works/evoke-ui` 与样式；新增官网骨架四态与移动端无横向溢出验证；修复 `ai-prompt-box` 样式两处多余右括号导致的 lightningcss 生产构建失败；配方文档/清单同步
- 测试：`runtime.test.js` 收敛为无浏览器的契约/范围/缺失声明用例；`runtime-harness.test.js` 增至 14 条（官网 2 配方契约、状态入口与断言完整性）；`package.json` 新增 `test:agent-runtime`

### 文档与契约纠偏

- **旧主题回退说明下线**：根 README 与 `@wil-works/evoke-ui` 包 README 删除“加 `ev-old-theme` / `eb-old-theme` 可退回 0.x”的失效承诺，明确旧版外观已在 1.1 下线且没有回退开关；新增当前文档声明守卫
- **列表工作台语义与现行设计对齐**：`workspace-list` 配方（1.0.1）与骨架不再要求“主内容整体让位”，改为详情浮层不改变主内容宽度、位置、挂件与看板列结构
- **CI 契约门禁**：CI 在 `agent:check` 后执行 `spec:verify`，组件、令牌、配方与生成文档漂移直接阻断

### charts：PR-06B 图表配方运行时验收

- **修复 18 个图表骨架的声明与实现缺口**：`composition-panel` 为饼族（pie/doughnut/rose）把 `labels + series` 映射为 `pieData`（原默认环形图恒为空图），`aria-label` 显式列出扇区名称；`comparison-panel` 修复 `aria-label` 把 `props.categories.length` 当字面文本的问题，并为 `radar` 映射 `radarIndicators / radarSeries`；`waterfall-panel` 把末项声明为合计列（`totalIndices`）；18 个图表骨架的 loading/empty/error 状态区通过 `--panel-chart-height` 继承图表高度，状态切换不再塌陷
- **固定数据夹具与浏览器抽测矩阵**：`examples/evoke-agent-runtime/src/chart-fixtures.js` 为 18 个图表配方提供固定数据（与配方/发布包分离）；`src/chart-type-matrix.js` 登记 32 图型覆盖矩阵（18 默认配方 + 13 个非默认 `allowedTypes` 浏览器抽测 + `candle` 单测依据）；harness 新增可选 `chartType` 覆盖（仅对声明了 `chartType` 的骨架生效）与 `.agent-runtime[data-retry-count]` 重试事件计数
- **Runtime 断言与动作扩展**：`click` / `hover` 支持可选 `position: { x, y }`（像素或百分比，相对目标左上角）用于 canvas 内悬浮与图例点选；`text` 新增 `notContains`（与 `equals` / `contains` 三选一）；新增 `minHeight` 断言校验状态区/画布高度
- **18 个图表配方写入 `verification.runtime`（1.1.0）**：默认态校验标题、`role="img"`、精确 `aria-label`、图表/画布高度与 `canvasPainted`；loading/empty/error 校验 `aria-busy`、role、文案、重试按钮、高度保留且不绘制画布（隐藏 canvas）；交互覆盖键盘巡历 tooltip + aria-live 播报（18）、鼠标悬浮 tooltip（趋势/对比/构成/分布等 15）、图例点选隐藏系列/扇区/阶段（5）、错误重试（18），真实 Chromium 共 148 用例
- 测试：新增 `packages/evoke-agent/test/runtime-charts.test.js`（31 条 = 18 配方 + 13 抽测）；`runtime-harness.test.js` 扩至 11 条（夹具与骨架 props 对齐、32 图型矩阵完备性、状态覆盖与断言完整性）；`runtime.test.js` 扩至 15 条（`position` 校验、`notContains`、`minHeight`）；配方文档/清单同步

### business-ui 配方与运行时契约（PR-06A）

- **确定性 Runtime harness**：新增私有应用 `examples/evoke-agent-runtime/`（端口 4176，`/?recipe=<id>&state=<state>&theme=<light|dark>`，`#app[data-ready="true"]` 作为 ready 信号）；`src/skeletons.js` 用 Vite glob 自动发现 32 个骨架，配方 id 与骨架文件名一一对应；固定数据、主题与动画，无网络请求、不读 localStorage
- **12 个业务配方写入 `verification.runtime`**：覆盖 `stateMatrix` 全状态（含 `order-approval@0.5.0` 的 `selected`、`step-form@1.1.0` 的 `submitted`、`settings-form@1.2.0` 的 `dirty`）、明暗主题与受控交互，真实 Chromium 共 90 个用例
- **骨架真实行为补齐**：6 个内部状态页新增可选 `initialState` 入口；`order-approval` 修复点卡片打不开 Inspector 并补审批/退回二次确认、已通过不可再操作原因与最小新建订单闭环；`workspace-detail` 新增审批上下文重开入口与驳回/通过二次确认，非默认态不展开 Inspector；`workspace-list` 空态补导入出口；`audit-log` 补「登录」筛选使筛选无结果空态可达；`dashboard-overview` 渠道筛选真正过滤并提供无结果清空出口；`step-form`/`settings-form` 补 `aria-busy`、可驱动 `submitted`/`dirty` 初始态与 `retry` 事件；`workspace-list`/`workspace-board` 图表选项改为 `EbChart` 格式（原 ECharts 风格导致画布不渲染）；修正 `maxlength` 字符串传参警告
- **Runtime 断言扩展**：新增 `focused`（键盘焦点与关闭归还）与 `widthUnchanged`（浮层不得挤压主内容宽度），`validateRuntimeConfig`、运行时契约与文档同步
- 版本：`workspace-list 1.1.0`、`workspace-board 1.1.0`、`workspace-detail 1.1.0`、`order-approval 0.5.0`、`step-form 1.1.0`、`settings-form 1.2.0`、`audit-log 1.1.0`、`dashboard-overview 1.1.0`、`kpi-card 1.1.1`、`progress-ring 1.0.1`、`ranking 1.1.1`、`trend-widget 1.0.1`；manifest 与生成配方文档同步
- 测试：新增 `runtime-business.test.js`（12 条 / 90 用例，真实 Chromium）与 `runtime-harness.test.js`（7 条：协议解析、32 配方骨架映射、状态覆盖与断言完整性）；`runtime.test.js` 增至 13 条

### agent 0.3.0

- **可选 Runtime runner（PR-05）**：新增 `runtime.mjs`，顶层不引入 Playwright；仅请求 runtime 时从消费方动态解析 `@playwright/test` / `playwright`，缺失输出 `runtime-unavailable`。支持配方 `verification.runtime` 或 `--runtime-file`：受控动作 `click/fill/press/hover/focus` 与断言 `visible/hidden/text/count/attribute/noHorizontalOverflow/canvasPainted/noPageError/noConsoleError`，拒绝未知字段与任意脚本
- **运行时 CLI 与分层报告**：`verify --runtime --base-url <url> [--url <path>] [--runtime-file <json>] [--require-complete] [--artifacts <dir>]`；新增 `runtime --recipe <id>` 子命令。默认态跑全部主题×视口，其余状态跑首主题×首视口，交互按显式组合追加；每用例独立 context，自动捕获 `pageerror` 与白名单外 `console.error`，失败可存全页截图
- **完整度门禁**：`verify --json` 的 `summary` 新增 `static / runtime / visual / complete` 与 `cases` 计数；配方声明 runtime 但未请求时标 `skipped` 且列入 `unchecked`；`--require-complete` 对 skipped、partial、page-only 或运行时失败输出 `runtime-incomplete` 并返回非零。配方契约校验会拦截非法的 `verification.runtime`；核心公开导出增至 44 个（新增 `verifyRuntime / verifyRecipeRuntime / validateRuntimeConfig / loadPlaywrightModule`）
- 测试：新增 `packages/evoke-agent/test/runtime.test.js` 12 例（契约校验、真实 Chromium 矩阵与交互、错误路径、CLI、安装态解析）；现有 Agent 与独立安装态用例保持通过
- **核心按职责拆分**：`packages/evoke-agent/src/core.mjs`（1892 行）收敛为 14 行显式 re-export，拆出 `shared / vue / catalog / recipes / plan / structure / verify / adopt / migrate / manifest` 十个模块；40 个公开导出集合与 CLI 行为不变，新增导出兼容守卫
- **结构顺序成为真实门禁**：模板 AST 补充 `documentIndex / path / ancestors / parentIndex / slotName` 与 `slotAssignments`；`verify` 消费既有 `structure[].order`，同一结构容器内按升序检查并输出 `recipe-structure-order`（含行号、前后条目与修复指引）；具名槽按 `<template #slot>`、有具名槽组件的默认内容按显式 `#default` 或首个普通子节点定位，同组件多实例可选任一满足顺序的实例，嵌套组件按各自容器分组
- **契约与范围同步**：`order` 必须为正整数且同配方唯一；`plan+page` 的 `unchecked` 收敛为 `[]`，`page-only` 不再声称结构顺序未校验；既有 deviation 机制同样可将顺序诊断降级为 warning
- 测试：Agent 37 主测试 + 7 standalone + 3 导出守卫全部通过；新增槽位/区块交换、可选块缺省、注释隔离、偏离放行、缺失/重复 order 用例

### 测试与工程

- **测试告警门禁**：新增 `test/console-warning-guard.js`，按「文件 + 用例 + 级别 + 首行消息」精确冻结 43 条历史 slot 渲染外调用警告；新增或超出次数的 `console.warn / console.error` 直接失败，预期校验日志须在具体测试文件登记
- **噪声清理**：移动端测试补注册 `EbIcon`，Input Harness 对组件使用 `markRaw`，权限/ConfigProvider 组合式函数改在 setup 内调用，chart-smoke 与 robustness 的 rAF mock 统一登记并清理定时器，去掉未挂载 app 的无效 unmount；`vitest.config.js` 弃用 `__dirname` 改用 `import.meta.dirname`

## [business-ui 2.2.0 / agent 0.2.0] — 2026-12-16

> minor：CumuLoop 真实接入反馈补全——消费方随包深度校验、AST 结构与槽位、条件必需与偏离机制、存量迁移与旧版升级引导，发布后即可在线安装并走 CI 验收。

### agent 0.2.0

- **消费方深度校验内核**：优先从安装包加载 `@wil-works/evoke-business-ui/spec`；`verify --json` 的 `summary` 新增 `partial` / `deepRules`，仅缺内核时降级并保留 `business-spec-unavailable` warning
- **AST 结构与槽位**：配方结构改用 Vue 模板 AST 检查（注释/字符串里的标签不算数），补 `required: true` 槽位校验（`recipe-slot`）；`<template lang="pug">` 明确报 `pug-template`，不再误报缺组件/零组件
- **条件必需与偏离**：支持 `structure[].requiredWhen.fields`；支持 `plan.deviations` / `task.deviations` 与页面 `<!-- deviation: 组件或slot:槽位 | 原因 -->`，原因必填，`verify` 记为 warning 并保留诊断、不阻断
- **范围声明与存量迁移**：`verify` summary 增加 `scope / planValidated / unchecked`；新增 `adopt <页面.vue>` 从存量页面提取计划与结构缺口，新增 `migrate-tokens` 批量迁移 `--eb-ng-*` / `eb-ng-*`
- **旧版升级与路径**：识别缺 `contracts/agent.json` 或低于最低版本的已安装包并输出 `legacy-package` 提示（business-ui ≥2.2.0）；诊断文件路径按被检项目 cwd 显示
- 测试：新增独立安装态深度规则/降级/旧版提示/路径、AST 注释隔离/槽位、Pug、条件必需与偏离、`adopt`、`verify` 范围声明用例

### business-ui 2.2.0

- **随包校验内核**：新增 `@wil-works/evoke-business-ui/spec` 导出（`scripts/spec`）、`contracts/class-owners.json`（`pnpm spec:docs` 生成并校验漂移）与令牌样式源，安装 npm 包即可执行原生控件 / 硬编码色 / 刻度等深度规则
- **配方与骨架修复**：`settings-form` 的 `EbSelect` 改为 `requiredWhen` 条件必需（1.1.0）；`workspace-list / workspace-board / workspace-detail` 骨架绑定 `inspector-open` 修复运行时 Inspector 打不开；`order-approval` 组件角色与骨架对齐（0.4.1）
- **契约校验同步**：`spec:check` 增加 `pug-template` 诊断并剥离注释中的组件误匹配（26 条规则）；文档、manifest 与生成契约文档同步更新

## [agent 0.1.0] — 2026-12-16

> 新增独立包 `@wil-works/evoke-agent`：配方驱动的前端页面生成与验收 CLI 正式可从 npm 安装。

### 新增（Evoke Agent Kit 独立发布）

- **独立 CLI 包**：`@wil-works/evoke-agent`，命令 `evoke-agent`；支持 `recipes list/show/verify/audit`、`plan`、`scaffold`、`verify`、`manifest`
- **外部项目直接可用**：CLI 自动从当前目录向上发现契约来源（monorepo `packages/*` 或已安装 `node_modules/@wil-works/*`），骨架 / 配方资产按包真实安装目录解析；`EVOKE_AGENT_ROOT` / `--root` 可覆盖
- **消费方依赖**：运行时依赖 `@vue/compiler-sfc` 保证 SFC 编译校验可用；`@wil-works/evoke-business-ui / evoke-charts / evoke-ui` 由运行时自动发现，不强制写进依赖声明
- **业务深度校验降级说明**：脱离业务 UI 完整仓库（无 `scripts/spec/lib.mjs`）时，`verify` 跳过组件级静态规则并显式输出 `business-spec-unavailable` warning；通用结构 + 编译校验继续生效
- **发布接入**：发布工作流矩阵、`verify-published` 核验与 `release:check` 覆盖 `@wil-works/evoke-agent`
- **公开文档**：三站新增「Agent 配方」指南（图表站 / 业务站 / 官网站），包含安装、任务结构、诊断协议、业务深度校验说明与配方治理
- 测试：`tools/agent/test/agent.test.js` 31 例既有闭环保持通过；新增 `packages/evoke-agent/test/standalone.test.js` 4 例，覆盖 monorepo / `node_modules` 发现、子目录向上定位、安装场景下 charts 闭环、业务配方生成验收与降级告警

## [charts 2.6.0 / business-ui 2.1.0 / ui 1.2.0] — 2026-12-16

> minor：三包 `contracts/` 配方契约随 npm 包发布；漏斗与矩形树图的色块标签、层级容器表现继续打磨，业务与官网配方补齐。

### charts 2.6.0

- **漏斗标签贴合梯形斜边**：段内名称 / 数值按各自垂直区间对应的梯形实际宽度逐行校验（两侧 18px 安全距离），层高偏紧时按比例收紧字号与行距（下限 0.9），放不下整层转外侧引线；引线从该层中线处斜边起笔
- **漏斗叠加文字样式统一**：改用与旭日 / 树图 / 韦恩同一套 `drawHierarchyLabel`（白字 + 深色描边），不再按段底色在黑白之间来回切换
- **矩形树图分组容器化**：父块顶部 20px 分组头带（宽 > 50 且高 ≥ 52 时启用）+ 2px 容器内边距，同级块 4px 缝隙露出父容器底色，移除背景色描边；顶层分组容器用中性深衬、嵌套容器向中性衬底混入组色、叶子保留主题原色 / 显式 `color`；悬浮聚焦时容器面保持实色，父级名称清晰可读
- **Agent 配方契约**：`contracts/` 随包发布（`./contracts/*`，`files` 增补 `contracts`）——32 图型 `chart-types.json`、`selection.json`、18 组配方与专属骨架 + `agent.json`
- 测试：`funnel` 19 例、`chart-sizing` 9 例、`block-text-fit` 15 例、`hierarchy-focus` 8 例、`funnel` 斜边适配与树图容器化断言；图表包全量 43 文件 / 709 例通过

### business-ui 2.1.0

- **Agent 配方契约与导出**：新增 `contracts/agent.json`，通过 `@wil-works/evoke-business-ui/contracts/agent.json` 可解析；`contracts` 随 npm 包发布
- **业务配方补齐到 12 组**：`workspace-list / workspace-detail / workspace-board / dashboard-overview / order-approval / step-form / settings-form / audit-log / kpi-card / progress-ring / ranking / trend-widget`，均配专属骨架与选型表；修复旧配方骨架缺失、共享骨架与配方重叠问题
- **配方治理元数据**：schema 增加 `version / updatedAt / status / replacedBy` 校验；新增陈旧、骨架漂移、重叠、废弃与覆盖率审计规则（业务配方直接覆盖 32/155，叠加选型后约 68%）
- 文档站新增设置表单、审计日志示例与全屏实时示例，并补充 Agent 配方工作流说明

### ui 1.2.0

- **Agent 配方契约**：新增 `contracts/agent.json`、`selection.json`（5 组区块选型）与 2 个官网整页配方 `product-landing` / `case-showcase` 及专属骨架；`./contracts/*` 随 npm 包导出
- 文档站新增产品落地页、客户案例页案例与实时预览，补齐案例索引

## [charts 2.5.0] — 2026-12-15

> minor：图表主体按标签包围盒撑满绘图区，雷达 / 韦恩 / 饼族 / 旭日 / 弦图不再整体偏小，矩形树图改用 squarify 正方形优先；色块上叠加文本统一截断、避让与完整数值行口径。

### 优化（图表主体尺寸适配）

- **按标签包围盒撑满绘图区**：雷达、韦恩、饼 / 环 / 玫瑰、旭日、弦图重算几何尺寸——在扣除图例、轴标签、扇区 / 环带文字占位后尽量放大主体，图表默认留白不再让主体缩在画布中央一角
- **韦恩图面积与缩放**：各集合半径按 `√value` 保持面积语义，再按外围标签包围盒整体缩放；标签与交集值在缩放后的几何上重新定位
- **矩形树图改 squarify**：由横向条带切分改为 Bruls squarify 均衡长宽比、正方形优先，面积仍严格按数值比例；父块与子块命中边界同步
- **文档与命中契约**：同步 `DESIGN.md` 尺寸计算口径与 `docs-charts` 各图型尺寸说明；`hover-contract` 增补稠密补扫，确保放大后的主体各点命中与绘制同源

### 优化（色块叠加文本适配）

- **统一块内文字工具**：`renderer/core.js` 新增 `fitTextInBlock(ctx, text, maxWidth)`——按中文字符全角、英文半角测宽二分截断并补 `…`，连「一字 + 省略号」都放不下时返回空串不绘制，所有色块标签共用同一口径
- **矩形树图 / 旭日**：标签改为块内截断；树图顶层大格保留 15px、小格退 11px 加粗，数值行完整放得下才画；旭日名称截断后数值行完整才堆叠
- **韦恩图**：填充形态改用 `drawHierarchyLabel`（白字加粗 + 深色描边）；集合标签按所在圆弦宽截断，上锚点撞到标签或交集值时尝试下锚点，仍撞则不画；交集值优先登记并避让标签，细透镜（宽 < 透镜宽 - 8 或高 < 16）不标值，任一圆被图例隐藏则不标值
- **热力 / 漏斗 / 甘特**：热力图数值仅在格宽 ≥ 24 且格高 ≥ 16 且完整放得下时绘制；漏斗外侧标签按绘图区宽截断、引线端点随截断宽收拢，数值完整才画；甘特条内进度文字放不下时改外挂胶囊
- **完整文本走 tooltip**：块内截断或省略的完整名称 / 数值由悬浮提示承接；`DESIGN.md §3.2/3.3/3.4/3.6/3.8` 与 `treemap / sunburst / venn / funnel / heatmap / api` 文档同步

### 测试

- 新增 `chart-sizing.test.js` 9 例（各图型撑满与尺寸单调性、树图正方形优先）与 `block-text-fit.test.js` 15 例（文字截断工具、树图 / 旭日 / 热力 / 漏斗 / 韦恩填充、空心、细透镜、图例隐藏与三集合避让）；`hover-contract` / `sunburst` 更新断言；全量 **3173/3173** 通过，typecheck、charts 文档站构建、`pnpm release:check` 通过

## [charts 2.4.1] — 2026-12-15

> patch：触屏交互专项优化——双指捏合缩放、单指画窗与长按框选，补齐 DESIGN §13.7 期 5。

### 优化（触屏手势）

- **双指捏合缩放**：dataZoom 开启时两指捏合按距离比缩放窗口（`applyPinchZoom` 纯函数）；起始两指中心对应的数据点在缩放与双指同向平移后仍停在当前中心，窗口下限沿用 `zoom.minSpan`（2%）、边界钳制 0–100；双指手势期间收起悬浮 / tooltip / 进行中的框选，全部手指抬起前不派发 `click`
- **单指手势保持**：单指横向拖拽画窗（纵向留给页面滚动，`touch-action: pan-y`）；单指轻点仍是 tooltip / click
- **长按框选**：`brush.enabled` 时触屏改为长按框选——按住达到 `INTERACTION.touch.longPressMs`（500ms）且移动未超过 `moveSlop`（8px）后进入选区拖拽，抬起派发 `brush-select`；长按前移动超过阈值则取消长按（同时开启 dataZoom 时转为单指平移），短按仍是点击；长按 / 双指操作均不触发 `click`
- **手势状态清理**：多指 / 长按计时 / 捏合状态在手指全部抬起、卸载与 `destroy()` 时统一复位；窗口 pointerup 对触屏已追踪触点同样生效，手指滑出画布仍能正确收尾
- **交互常量**：`INTERACTION` 新增 `touch: { longPressMs: 500, moveSlop: 8 }`，同步 DESIGN §13.4 / §13.7（触屏项标 ✅）、交互文档触屏手势说明与 README 边界/交互特性

### 测试

- 新增 `touch-interactions.test.js` 8 例：双指张合缩放锚点与窗口下限、双指同向平移、单指画窗回归、双指不误入框选、长按框选派发、短按仍点击、长按前移动取消（含转平移）、无 dataZoom 移动取消
- `interactions.test.js` 新增 `applyPinchZoom` 4 例并更新 `INTERACTION` 快照；全量 **3150/3150** 通过，typecheck、charts 文档站构建、`pnpm release:check` 通过

## [charts 2.4.0] — 2026-12-15

> minor：全 32 种图型键盘巡历补齐；同时收口一轮代码审查修复——时区安全日期解析、饼图长尾聚合图例同源、API 健壮性、时间轴与命中布局缓存、主题色与无障碍完善。

### 新增（全部图型键盘巡历）

- **非直角系图型补齐键盘巡历**：新增 `renderer/keynav.js` 为饼 / 环形 / 玫瑰、雷达、散点（含分面与散点矩阵）、漏斗、仪表盘、热力、日历热力、K 线、直方、子弹、矩形树图、迷你趋势、箱线、旭日、桑基、韦恩、弦、弧长（含环形）与甘特计算数据项几何落点，全部复用绘制 / 命中同一份布局口径；全部 32 种图型画布可聚焦（空态与错误态除外）
- **统一按键语义**：`→ / ↓` 下一项、`← / ↑` 上一项，`Home / End` 跳首末，`Enter / Space` 在落点触发与指针一致的 `click` 载荷，`Esc` / 失焦清态；直角系类目图保持原有按索引步进
- **逐项可达保障**：键盘游标 `keyNavIndex` 与 `hoverIndex` 解耦，重叠点 / 同格多记录仍可逐项推进；弦图与弧长图连接带采样点用现有命中测试校验，多条关系带交叠时不漏项；矩形树图父块取 2px 内缘边带避免被深子块抢先命中
- 布局落点按 (options / 明暗 / 隐藏集 / 绘图区) 缓存，随 `invalidateHitCaches()` 统一失效；交互文档、`DESIGN §13.7` 路线图（键盘巡历 ✅、触屏手势另列 🔜）与 README 边界说明同步

### 修复（review 批次）

- **时区安全日期解析**：新增 `src/dates.js` 的 `parseDateLike`，纯日期字符串按本地日历日解析，`number` 时间戳与 `Date` 原样接受；日历热力 / 甘特 / 时间轴统一接入，`ganttToday` 支持字符串、时间戳与 Date，schema 同步放宽；UTC 负偏移时区下日历测试由 7/12 失败恢复为 12/12 全过
- **饼图长尾聚合与图例同源**：`buildPieSlices` 基于完整数据分组并把「其他」作为标准扇区（带聚合成员、独立 sourceIndex 键与主题色），图例由同一函数派生并保留隐藏项以便重新点选；`pieHoverKeyForLegendName` 按图例名匹配扇区
- **实例 API 健壮性**：`highlightSeries` 对无 `series` 图型安全返回、未知系列名不再隐藏全部系列；`getSpec` / `setSpec` 的 `cloneSpec` 支持 `Date` / `RegExp` / `Map` / `Set` 深拷贝，不再复制成 `{}`
- **`destroy()` 真正失效**：新增 `destroyed` 标志拦截渲染、options / 尺寸 / loading watcher 与全部 canvas 事件入口，销毁时清空画布、tooltip、aria-live、toolbox 与计时器
- **时间轴与命中性能**：`timeToX` / `xToTimeIndex` 缓存刻度解析结果，淘汰 O(n²) 逐点解析；日历、矩形树图、旭日、箱线、韦恩、弦、弧长补齐命中几何缓存并由 `invalidateHitCaches()` 统一失效
- **一致性与主题**：饼族图例补间时长走 `INTERACTION.motion.legend`；移除 3D 组件硬编码版本元数据；子弹图分段色 / 目标线与散点趋势线改取主题色槽；`collectAltNames` 补采桑基 / 弦 / 弧长节点名；饼图图例聚合口径补测试
- **文档与 CI**：README 实例方法列表补齐 `getSpec / setSpec / Scene / getHiddenSeries`；时间格式说明同步 API / 甘特 / 热力文档；CI 新增 `TZ=America/New_York` 时区回归步骤

### 测试

- 新增 `keynav-targets.test.js` 32 例：24 组图型落点数量与坐标合法性、隐藏项过滤、空配置、全图型 `tabindex=0`、逐项步进标题去重、`Home / End / Enter`、失焦清态与重置游标、桑基节点与流带巡历
- 新增 `dates-time.test.js` 及 `pie-interaction` / `chart-smoke` / `robustness` / `gantt` / `a11y-2d` 等回归断言；全量 **3138/3138** 通过，美东时区 charts 测试与新增键盘用例通过

验证：全量测试、typecheck、charts 文档站构建、`pnpm release:check` 通过。

## [charts 2.3.2] — 2026-12-15

> patch：日历热力周视图改为「按自然月分列、每周一块上下排列」；窄列距月份标签自动改用数字防叠字。

### 修复（日历热力周视图）

- **周粒度布局重做**：不再压成单行横条，也不再按 7 行周列排布——按自然月分列（顶栏 `1月 … 12月`），每列内自上而下排列该月各周，每周一块方块；周归属取该周在区间内首个实际日期所在月份（如 2025-06-30 那周归 6 月列末块），块值取当周合计并按合计分 4 档色阶；整年 53 周 → 12 列、最多 5 行；悬浮块返回 `<年>年<月>月<日>日 当周` 标签与当周合计
- **紧凑月份标签**：周/月聚合视图列距小于 23px 且同一年份时，顶部月份标签自动改用数字 `1 … 12`（避免 12 列贴得近时叠字或隔月漏标）；列距充足用 `N月`，跨年仍用带年份的 `年N月`
- **文档示例**：周视图演示高度调为 300（方块保持 26px 满尺寸、月份标签完整显示 `1月 … 12月`），日/月视图仍为 200；同步 `docs-charts/chart/heatmap.md`、`docs-charts/chart/api.md`、`packages/evoke-charts/DESIGN.md §3.12`

### 测试

- `calendar.test.js` 更新/新增断言：周粒度按 6/7/8 月分 3 列（5/4/5 行）、整年 12 列最多 5 行共 53 块、每列行号连续、跨月周归属、块命中与块间空隙不命中、窄画布紧凑标签不叠字；全量 3090/3090 通过

验证：全量测试、typecheck、charts 文档站构建通过。

## [charts 2.3.1] — 2026-12-15

> patch：日历热力整年视图修正——文档示例改为整整一年（365 天 / 53 周），月份标签按区间内实际月份首日标注、自动避让防叠字。

### 修复（日历热力图）

- **月份标签按实际月份首日标注**：此前按「每列周一所在月」打标，整年从 1 月 1 日（非周一）起步时首列会误标成上一年 `12月`；周/月聚合视角也沿用周起始日导致标签错位或缺失。现统一取区间内各月首个实际日期所在列（周桶取该天所在周、月桶取该月），整年稳定输出 `1月 … 12月`，多年度时 1 月带年份（如 `2026年1月`）
- **月份标签自动避让防叠字**：按 11px 字号估算标签宽度，放不下的后续标签自动跳过——修复整年「每月」视角下 12 列贴得近时 `2026-01` 之类长标签互相压字；同年月粒度与周/月顶部标记统一改用 `N月` 短标签（桶自身悬浮标签不变，周桶仍为 `M月D日周`）
- **文档示例改为整年数据**：`docs-charts/chart/heatmap.md` 从近三个月区间改为 2025 全年 365 天（53 周、12 个月标签，GitHub 贡献图同款），工作日/周末节律叠加季节波，三档按钮改称「每日 / 每周 / 每月」并同步标题；同日历文档与 DESIGN §3.12、API 描述同步

### 测试

- `calendar.test.js` 新增 3 例：整年 365 天 → 53 周 / 12 个月标签、首列从 1 月起不误标 12 月；月粒度整年 12 格短标签且两两不重叠；窄画布自动跳过标签、跨年 1 月带年份；周粒度整年 53 周且顶部仍按实际月份标注

验证：全量测试、typecheck、charts 文档站构建通过。

## [charts 2.3.0] — 2026-12-15

> minor：悬浮跟手修复（逐元素独立计时）、饼类引线取扇区色、日历方块格、层级配色/标签统一与树图 ↔ 旭日跨型过渡、3D 安装文档澄清。

### 修复（悬浮跟手与独立复位）

- **根因修复**：此前指针在同一元素上的每次 `pointermove` 都会重启 220ms 悬浮缓动，且新旧元素共享同一条时钟——指针持续移动时动画反复回到起点，只有停下才走到位。改为 `createOneHotTween` **逐键独立计时**（每键各自 `{ from, to, start, dur }`）：同一目标重入直接返回、不重置计时；切换目标时旧键按自己的时钟缓退、新键立刻从当前值缓进，互不等待。统一接入饼族 `pieHoverAmounts`、非饼族 `hoverAmounts`、焦点淡化 `focusDim`、工具箱 `toolboxHoverAmounts`；`clearHover` 立即复位 `hoverIndex`（准线 / tooltip 不等动画）
- **饼族（pie / doughnut / rose）图例悬浮**：悬浮图例项时同步抽出对应扇区（与扇区悬浮共用同一抽出量表）；图例项之间切换各自计时、互不阻塞，旧扇区按自己的时钟收回
- 修复挂载后首次 `options` 变更前 `prevOptionsSnapshot` 为空导致第一次数据补间 / 图型切换不生效：挂载后初始化快照

### 修复（引线、日历、层级图视觉）

- **引线取色**：饼族外置标签引线改用各扇区色（与图例色块一致），漏斗外侧标签虚线引线改用该层段色；`drawCalloutLabels` 支持逐项 `lineColor`，不再统一灰线
- **日历热力图方块格**：改为 ECharts 日历 / GitHub 贡献图同款方块格——边长取可用宽高与上限（`calendar.cellSize`，默认 26px）的较小值，网格在绘图区居中，宽画布不再拉成长条；schema / API / 文档补 `cellSize`
- **矩形树图配色**：与旭日图同一口径——子块继承顶层色相、只按深度向背景混合（`hierarchyDepthColor`），不再按（色槽 + 深度）换色相增加配色复杂度
- **层级图标签统一**：旭日图与矩形树图一律白字 + 深色细描边（`drawHierarchyLabel`），浅色外环与深色内环同一套标签色，消除黑白混搭
- **矩形树图 ↔ 旭日图跨型过渡**：`type` 在两者间切换时先抓旧画布一帧，新图入场动画期间旧帧按进度淡出（`drawImage`），不闪断不硬切；旭日文档新增「同构切换」演示

### 测试与文档

- 新增回归：`pie-motion.test.js` +2（同扇区连续 pointermove 不重置计时、图例悬浮抽出扇区与跨图例独立收回）；`motion-transitions.test.js` +2（矩形树图跟手悬浮、矩形树图→旭日图跨型过渡 `drawImage` + `ready` 重发）；`hierarchy-focus.test.js` +2（树图同色系逐层配色、旭日/树图统一白字深描边）；`calendar.test.js` 改为方块格/居中/`cellSize` 断言；`sunburst.test.js` 引线 `lineColor`；`funnel.test.js` 外侧引线层色；`hover-contract.test.js` 扫点补中轴列适配居中布局
- **文档**：重写 `docs-charts/3d/install.md`——明确「子入口」是同一 npm 包内 `exports["./3d"]` 的独立构建产物（非另一个包）；安装同一包会落盘 `dist/3d.mjs`，但只 `import` 主入口的 2D 项目打包不会带入三维代码，并补常见问题；同步 `DESIGN.md` §3.2 / §3.3 / §3.4 / §3.12 / §10 / §13.2 与站点设计、交互、热力、API、安装、旭日、树图文档

验证：全量 3086/3086，typecheck 通过，charts 文档站构建通过，`pnpm release:check` 通过。

## [charts 2.2.0] — 2026-12-15

> minor：全图型悬浮强调统一为「逐元素悬浮量」缓动——补齐非饼族的硬切与无缓动，系列图例点选不再重放入场。

### 修复（动效过渡不再生硬）

- **统一通道 `hoverAmounts`（索引 → 0..1）**：此前只有饼族有逐扇区抽出量表，其余图型切换元素时旧元素瞬间弹回、
  新元素从 `0.35` 起跳；`chart.vue` 新增 `animateHoverAmounts`（`INTERACTION.motion.hover` = 220ms easeOutCubic
  逐键插值，旧元素缓退、新元素缓进可同帧共存，中途换目标从当前中间值改向），`core.js` 新增
  `hoverAmountAt(ctx, index)` 统一读口（无表时回落 `hoverIndex + hoverAnimProgress` 兼容直接渲染调用）
- **补齐原无缓动的图型**：仪表盘（光晕/数值强调）、直方图（柱体高亮）、子弹图（值条透明度/标签色）、
  散点 / 分面散点 / 散点矩阵（半径/描边/外圈/格子描边）、迷你趋势图（准线与圆点）、雷达（轴标签/轴线/
  顶点/面积渐变/轮廓）、漏斗、热力与日历热力、K 线与成交量带、瀑布、箱线、旭日与矩形树图（逐段/逐块
  聚焦量，切换焦点时旧子树缓退、新子树缓进）、排名图（圆环）、河流图（层淡化）、小提琴（轮廓线宽/填充）、
  甘特（行高亮带/任务条/依赖线/任务名）、韦恩/桑基/弦/弧（逐节点/连接带交叉淡化）
- **系列图例点选不再重放 1200ms 入场动画**：`options.series` 驱动的图型改为 240ms 数值补间（隐藏项缓缩到 0、
  显示项从 0 缓长回原位，量程随数据实时重算，坐标轴平滑伸缩；`ready` / `animation-end` 不重发）；
  其余非饼族图型无动画重绘，同样不重播入场
- **3D 悬浮强调连续插值**：`drawScene` 接收 `hoverAmounts`，面/线/点/文字的描边线宽、提亮、放大按量插值
  （未传表时回落 `hoverKey` 布尔兼容）；修复 `chart3d.vue` 缓动中途换目标不转向的问题（从当前中间值重新起步）
- **工具箱按钮悬浮**：底色与图标色按逐按钮悬浮量 220ms 缓动（`toolboxHoverAmounts`），不再瞬切
- 准线、tooltip 显隐保持即时；`setSpec` / `render` / `destroy` / 卸载清理新增动画帧

### 测试与文档

- 新增 `test/motion-transitions.test.js`（12 项）：柱状图切类目半程新旧柱中间色共存、仪表盘光晕半量、
  瀑布半量加深、旭日/树图半量聚焦、甘特高亮带、韦恩描边线宽、雷达标签中间色、子弹图透明度、
  工具箱半量、3D 面提亮/描边中间值、系列图例点选不重发 `ready`
- `packages/evoke-charts/DESIGN.md` §10 / §13.2 / §13.3 与 `docs-charts/guide/design.md`、
  `docs-charts/chart/interaction.md` 同步：悬浮分层（准线/tooltip 即时，元素强调 220ms 逐元素缓动）、
  时长统一收在 `INTERACTION.motion`（hover 220 / focus 180 / legend 240 毫秒）

## [charts 2.1.1] — 2026-12-15

> patch：饼族与三维饼 / 漏斗的悬浮与图例切换动效打磨——四处硬切改渐变。

### 修复

- **饼族切扇区生硬**：`hoverIndex` 一变旧扇区瞬间弹回、新扇区从 0.35 起跳。新增逐扇区抽出量表
  `pieHoverAmounts`（`sourceIndex → 0..1`），切扇区时旧扇区缓退、新扇区缓进同帧插值（220ms）；
  `pieGeometry` / `renderPieChart` / `pieHitTest` 支持该表，命中认抽出中的扇区当前位置
- **图例悬浮焦点交叉过渡**：`focusAlpha` 从「单焦点 + 进度」改为逐系列淡化档位
  `focusDim`（base + overrides），A→B 时 A 缓退、B 缓进（180ms），不再瞬间复原与压暗；
  `focusSeries` / `focusAnimProgress` 保留旧口径兼容直接渲染调用
- **饼族点图例显隐重放入场**：原实现 `render(true)` 重放整图入场动画（实测 `ready` 二次派发）。
  改为值补间 `startLegendTween`（隐藏项缓缩到 0、显示项缓长回原位，240ms），不重发 `ready`；
  `renderChart` 新增 `legendHiddenSeries` 参数
- **悬浮已隐藏的图例项仍设焦点**：焦点项本身不画，其余全带 22% 会整盘发灰——隐藏项的图例悬浮不再设焦点
- **3D 饼 / 漏斗上浮瞬切**：改为逐键上浮量表 `hoverAmounts`（220ms 缓动插值），组件按表插值；
  直接 `render3d` 调用未传表时按命中即满量兼容旧行为
- 补间期间渲染层跳过零值扇区（避免零角度描边与 0.0% 引线标签）；`setSpec` / `destroy` / 卸载清理新动画

### 测试与文档

- 新增 `test/pie-motion.test.js`（9 项）：逐扇区抽出中间帧、焦点交叉淡化中间档、点选不重发 `ready`、
  3D 半档上浮高度
- 文档站 `chart/interaction.md` 补两处交互说明（图例焦点交叉过渡、点选值补间）

### 其它

- 发版规矩落到脚本：版本号单出处（三站改为读 `package.json`）、更新日志最新条守卫、
  `pnpm release:check` 增 CHANGELOG 覆盖与 `Unreleased` 检查、`publish.yml` 与 `pnpm verify:npm`
  轮询注册表（详见 `scripts/RELEASE.md` 八条铁律）——本轮起生效

## [charts 2.1.0] — 2026-12-15

> minor：2.0.0 为旧色系 id 留的兼容期结束（当时写明「一个 minor 后删」），`palette: 'ng'` 等旧 id 不再取色、
> 校验判为未知；同时带上饼族与三维饼 / 漏斗的交互修复。

### 破坏性：旧色系 id 兼容层移除

- `palettes.js` 删除 `LEGACY_PALETTE_IDS` / `normalizePaletteId`；`resolveChartPalette('ng')`、`resolveChartRamp('ng')` 改回直查，未知 id 返回 `null`
- `validateOptions` / `validateOptions3d` 的返回对象去掉 `deprecations` 字段（该字段只为旧 id 迁移提示而加），旧 id 回到普通未知 id 报错（`ok: false`）
- `lintChartSpec` 不再为旧 id 单独报 `warn`；`EvChart` dev 校验去掉旧 id 改名提示
- 相关测试：删 4 条兼容期用例；「未知色系 id 取不到色、校验判为非法」补到二维与三维校验；业务库 `chart-tokens.test.js` 的局部变量 `ng` 改名 `appearance`

### 修复

- **饼族命中区不随扇区抽出移动**：悬浮扇区抽出 12px 后，指针移到被抽出的扇区上反而落空、
  留在原位却仍命中。现在命中几何与渲染共用一份 `pieGeometry`，抽出后的扇区按抽出后的位置判，
  并对当前悬浮项保留原位置（并集防抖），去掉旧实现向外多算的 12px 容差
- **隐藏图例项后整盘换色**：`pieSliceColor` 按 `sourceIndex` 取色槽，隐藏某项后其余扇区
  与图例色块保持原色，不再按下标前移重排
- **`emphasis` 在饼族不生效**：校验器此前只认 `series`，把文档环形图示例的
  `emphasis: { series: '连续包年' }` 判成「系列名不存在」；现按 `pieData` 名称解析，
  渲染走同一 `focusAlpha` 通道（焦点原样、其余 22%）
- **外置引线脱离抽出扇区**：`drawCalloutLabels` 支持每项 `cx/cy`，引线起点随扇区圆心平移
- **3D 饼图上浮后 hover 振荡**：扇区上浮 0.055 后，指针原地在相邻扇区之间来回跳。
  3D 面新增静态拾取几何 `pickPoints`（`projectScene` 投影成 `pickScreen`，`pickScene` 优先用它），
  上浮只做视觉、拾取锁定原位置
- **3D 饼图图例隐藏项消失**：`computeLegendItems` 对 `pie3d` 保留全量项（hidden 标记半透明可点回）
- **3D 漏斗悬浮上浮是死代码**：`lift` 变量定义了但未用。现在悬浮该层沿 z 上浮 0.04，
  同样用 `pickPoints` 锁定命中区

### 测试

- 新增 `test/pie-interaction.test.js`（16 项）：抽出后命中、原位防抖、隐藏换色、emphasis 校验与渲染、
  引线随动、3D 静态拾取、3D 网格扫描无振荡、漏斗上浮、3D 图例保留隐藏项


## [charts 2.0.0 / business-ui 2.0.0 / ui 1.1.1] — 2026-12-15

> **major（charts、business-ui）**：这套外观早期的内部代号「NG」（next-gen）从代码、契约与文档里
> 一起退场，对外一律叫「默认外观」，机器可读的标识符统一为 `appearance`；`--eb-ng-*` 过期别名表删除。
> `@wil-works/evoke-ui` 只改仓内文件名（`ng-tokens.css` → `tokens.css`、`NG.md` → `APPEARANCE.md`），走 patch。
>
> 色系 id 与函数名不同——它会写进用户的 `options`，甚至存进库。所以旧 id 这版仍能取色，
> 只给迁移提示，一个 minor 后删除。详见下文「兼容期」。

### 破坏性变更（下游要跟着改）

| 旧 | 新 |
| --- | --- |
| `ngWidgetOptions(options)` | `widgetOptions(options)` |
| `generateChartSpec(data, { profile: 'ng-widget' })` · `lintChartSpec(spec, { profile: 'ng-widget' })` | `{ profile: 'widget' }` |
| `palette: 'ng'` | `palette: 'appearance'` |
| `CHART_PALETTES` 第 8 项 `{ id: 'ng', name: 'NG' }` | `{ id: 'appearance', name: '默认外观' }` |
| 三维 `surface: { ramp: 'ng' }` · `scatter: { colorScale: 'ng' }` | `'appearance'` |
| `styles/legacy-ng-aliases.css`（`--eb-ng-*` 别名表） | 已删除 |

`--eb-ng-*` 别名表是 1.0 立的过渡层（当时写的是「一个 minor 后删除」），本轮随改名一并删掉；
还在写旧令牌名的样式换成 `--eb-*` 现名即可。类名本来就没有别名，不受影响。

### 兼容期（一个 minor 后删）

色系 id 和函数名不一样——它会写进用户的 `options`，甚至存进库。改名当天就把旧 id 判成「未知」，
存量配置的图会悄悄换回内置缺省色板，不报错、不提示。所以 `palette: 'ng'` 这类旧 id 这版仍能用：

- `resolveChartPalette('ng')`、`resolveChartRamp('ng')` 照旧返回 `appearance` 的色值
  （二维色板、三维曲面与色标散点的色带都走同一张别名表 `LEGACY_PALETTE_IDS`）
- `validateOptions` / `validateOptions3d` 把旧 id 记进新增的 `deprecations` 字段，**不进 `warnings`**，
  所以 `ok` 仍是 `true`——旧配置不算「非法」，只是该改名
- `lintChartSpec` 把它报成 `warn` 而不是 `error`；dev 模式下 `EvChart` 单独打一条改名提示

函数名不留别名：`ngWidgetOptions` 写错会直接报 undefined，发现成本足够低，留别名只会让旧写法活得更久。

### 非破坏性

- 业务库 `styles/tokens.css` 与 `styles/appearance.css` 顶部换成现口径的命名说明
- `@wil-works/evoke-ui` 的 `src/styles/ng-tokens.css` 改名 `tokens.css`（不在包导出里，只影响仓内引用）
- 规格文档 `packages/evoke-ui/NG.md` 改名 `APPEARANCE.md`
- 图表设计章程的附录编号 `NG.1–NG.7` 改为 `A.1–A.7`，正文交叉引用同步
- 组件注释、契约标题、配方描述、测试用例名里的「NG」全部改为「默认外观」
- 视觉回归删掉已失效的 `NG_OLD` 过渡开关（它挂的 `ev-old-theme` 在 1.1 就下线了）

### @wil-works/evoke-charts — 数值 x 轴与三维无障碍

- **新增**：散点图数值 x 轴支持 `xAxis.min` / `max` / `ticks`——显式 min/max 钉住刻度域对应边界（不留留白）并与点共用同一标度，`ticks` 为建议档数（nice 取档实际输出可能略有出入）。
- **变更**：三维图表无障碍对齐二维——`role` / `tabindex` / 焦点环 / 键盘事件移到画布，播报区移出画布（`role=img` 后代按规范属展示性内容，读屏此前收不到播报）；`ariaLabel` 不传时自动汇总图型中文名、标题与数据名。三维没有键盘巡历，`Enter` 点选作用于指针悬浮点（文档已同步说明）。

### 其它（业务库收尾 + 仓内工程）

- `EbDescriptions` 去掉 `is-bordered` 上下文里重复的 label 底色规则：组件样式里同时存在
  `background: transparent` 与 `background: var(--eb-fill-color-light)` 两条同权重规则，靠后渲染才盖住；
  换掉加载顺序或只引组件样式，那一列就会回到「没有分行的灰带」。契约测试加一条守卫
- 视觉回归：轮播页冻结时钟——`:autoplay="4000"` 的翻页是 JS 定时器，`animations:'disabled'` 管不到，
  「页加载 → 截图」耗时随远程图变化能截到第 1 张或第 3 张，属于计时竞态。`freezeClock` 只对
  `FROZEN_CLOCK` 里的页面生效，基线不重录
- CI：`actions/upload-artifact` v4 → v7（v4 的 Node 20 运行时已弃用，每次运行挂一条告警）

### 不改

- `CHANGELOG.md` 的历史条目与 `docs/specs/` 的迁移记录保留当时的原话——那是记录，不是现用名

## [business-ui 1.4.0] — 2026-12-15

> minor：浮层与对话框可以带遮罩（纯色或高斯模糊），全库遮罩统一为「半透明底 + 高斯模糊」，
> 浮层动效收敛成一套时长与曲线；`EbDescriptions` 支持按容器宽度降档、label 列去掉灰底；
> 线令牌补齐「有底色表面」一档。类名、令牌、导出名全部保留。
>
> 可见变化集中在四处：对话框遮罩从「0.5 纯黑」变成「0.18 浅底 + 2px 模糊」；加载遮罩
> 从实心白布变成半透明 + 2px 模糊；`EbPageHeader` 标题不再被宿主全局 `h2` 撑开；
> `EbDescriptions` 的 label 列不再铺灰底。

### 新增

- `EbPopover` / `EbPopper` 新增 `modal`：打开时锁定页面滚动、置一层遮罩，点遮罩即关闭。
  **默认关闭**——筛选、挂件、列设置这类旁支浮层不该隔断页面，只有「查看详情」这类专注面板才开
- `modal-blur` 决定遮罩形态：`false` 纯色；`true` 走默认强度；数字或 `'8px'` 指定强度
- `EbDialog` / `EbMessageBox` 新增 `modal-blur`，默认开启
- `EbInspector` 新增 `modal`（默认开）/ `modal-blur` / `lock-scroll`：上下文面板不再只是「浮起」，
  而是像抽屉一样压暗页面（2px 模糊）、锁滚动、点遮罩关闭、从右缘整块滑入。流内并排形态
  （`:docked="false"`）不遮罩——它本身就是布局的一列。`EbDataWorkspace` 透传为
  `inspector-modal` / `inspector-modal-blur`
- 令牌 `--eb-mask-bg` / `--eb-mask-blur`（2px，抽屉、对话框、上下文面板共用），
  `--eb-popper-mask-bg`（小浮层只把底色调浅一档）。模糊强度不分档：4px 往上正文就糊成色块，
  遮罩比内容本身更抢眼
- **遮罩一律「半透明底 + 高斯模糊」**：新增 `.eb-mask-blurred` 与 `--eb-loading-mask-bg` /
  `--eb-image-mask-bg` / `--eb-sheet-mask-bg`。加载遮罩（Loading、Spin、Table、DataTable）从
  「纯白 0.7~0.9 的实心布」改成半透明 + 2px 模糊，图片查看器、操作表、移动端底部面板、
  移动侧栏一并接上。Tour 是挖洞式高亮，模糊会把目标一起糊掉，明确不模糊
- **动效统一**：新增 `--eb-motion-duration(-fast/-out)` 与 `--eb-motion-ease-out/in` 五个令牌，
  外加 `.eb-fade` / `.eb-zoom` 预设（`styles/motion.css`）。对话框、消息框、抽屉、上下文面板、
  浮层、命令面板、操作表、消息、通知、加载层不再各自写 0.28/0.32/0.3 与自定义贝塞尔
- 表格 / 数据表格的加载遮罩补上淡入淡出：此前 `v-if` 直接插拔，加载结束时整块白布瞬间消失
- **修复「有些组件没有动效」的根因**：`tokens.css` 把 `--eb-duration-base` / `--eb-duration-slow`
  写成了自引用（`--eb-duration-base: var(--eb-duration-base)`）。自定义属性自引用是循环依赖，
  计算值为空，凡是 `transition: … var(--eb-duration-base)` 的组件都静默失去过渡。
  改成由「运动」令牌块直接给值（160ms / 220ms）后，按钮、标签页、折叠、树、选段、进度等恢复过渡
- 微动效统一：新增 `--eb-motion-duration-hover`（0.12s）与 `--eb-motion-ease-standard`；
  按钮按压、开关滑块、标签页指示条、步骤进度、树节点旋转、菜单展开、折叠面板、选段、堆叠卡片
  的曲线全部改用令牌，组件 CSS 里不再出现自定义 `cubic-bezier`
- `EbDescriptions`：数字 `column` 现在表示「最多几列」，并按**容器宽度**自动降档
  （<480px 单列、<760px 最多 2 列，用 ResizeObserver 量自己而不是视口）；新增 `responsive`
  开关，对象形态不受影响。此前 `column=3` 放进 330px 容器的示例里，标签被挤成竖排
- **线令牌补齐第五档 `--eb-border-on-fill`**（浅色 `#e8ebf1`、暗色 `#303036`）：给「画在有底色
  表面上的线」用。此前行线、有底色的区域、控件描边共用少数几个值，`--eb-surface-subtle` 上的线
  比底色还浅，等于没画。档位按**感知对比**排而不是十六进制排，规则见新增的
  `/guide/border`「描边与分隔线」
- 暗色下 `--eb-border-container` 与 `--eb-border-strong` 原本都是 `#2d2d32`，容器外框与控件描边
  分不出层级；外框保持不动，控件描边提到 `#33333a`（调外框会让表格在暗色下更没边界）
- `EbDescriptions`：**label 列不再铺底色**，整张表一套 `--eb-border`，键与值靠字色与留白区分。
  此前 label 列有 `--eb-surface-subtle` 灰底而行线比它更浅，整列是一块没有分行的灰带；
  要么「有底色 + 两档线」，要么「无底色 + 一档线」，只做一半就必然看不清
- 表格 `border` 态的表头竖线换到 `--eb-border-on-fill`：表头同样是有底色的表面，原来那条线
  也落在比它更深的底上

### 修复

- `EbPageHeader` 在内容区里错位：标题是裸 `h2`，文档站的 `.bd-doc h2`（`html:root` 前缀，权重 0,2,2）
  压过组件里 (0,2,1) 的重置，于是 40px 外边距、下内边距和一条下划线全被带进来，页头被撑成
  「标题 + 一条线 + 老远一个副标题」（实测行高 112px）。现在标题带 `eb-page-header__title` 类名——
  宿主的 `:where(:not([class*='eb-']))` 会放过它——并用两级类名 + `font: inherit` 完整重置，行高回到 49px
- `EbPageHeader` 窄屏：≤ 720px 动作区整行落到标题下方，标题拿回全宽。此前 420px 下标题只剩 98px，
  六字标题被挤成两行、按钮还钉在右边
- 有遮罩的浮层抬高一档阴影（`--eb-shadow-4`）并从触发方位缩放入场。此前白卡片落在被糊掉的
  浅底上几乎没有边界，看起来像贴纸

## [business-ui 1.3.1] — 2026-12-14

> patch：修 1.3.0 的打包遗漏。`selection.json` 进了包，但 `exports` 没登记，按包路径导入时
> `MODULE_NOT_FOUND`——文件躺在 `node_modules` 里却读不到。

### 修复

- `exports` 补 `./contracts/selection.json` 与 `./contracts/skeletons/*`。`./*` 兜底指向 `./dist/*`，
  未显式登记的契约文件会被解析成不存在的 `dist/contracts/xxx.mjs`
- 新增 `test/contracts-exports.test.js` 15 项：`files` 决定进不进包、`exports` 决定进包后能不能解析，
  **两件事都要成立**。用 Node 包自引用逐个解析 `contracts/*.json` 与 `contracts/recipes/*.json`，
  并反向断言 exports 里登记的路径真实存在。已验证「移除登记即报错」，不是只写不跑

这是同类问题第二次：1.2.0 是 `files` 写错（还写着已删除的 `ng`，契约一个都没进包），1.3.0 是
`exports` 漏登记。「文件在包里」不等于「消费方读得到」，现在有了守卫。

## [business-ui 1.3.0] — 2026-12-14

> minor：新增契约、选型表与三项 API，另有几处默认值调整（操作列宽度、空槽占位），**无破坏性变更**——
> 类名、令牌、导出名全部保留，`closeAllPoppers` 等旧名以别名继续可用。

### 契约：组件可见范围 36 → 155

检查器把「未登记组件」判为 error，而 `components.json` 只收录 36 个，于是 153 个导出组件里
有 119 个一用就报错——需要日期只能手写 input，需要详情只能手写 div 网格。这与「禁绕开组件库手写」
直接冲突，AI 只能退回基础款。本次补齐到 155 条：

- 与 `src/index.js` 的 153 个导出**双向零差**（导出未登记 0、登记未导出 0）；`EbChart`（独立包别名）
  与 `EbMessage`（具名导入）经核实真实存在
- 子件一并登记（`eb-descriptions-item` / `eb-table-column` / `eb-option` / `eb-skeleton-item` 等），
  否则用父组件时子件仍报 error；`descriptions-item` / `table-column` 自身不渲染 DOM，按结构性组件写，不编造槽位
- `purpose` 取各组件文档首段（已审校），`avoidWhen` 一律指向具体替代组件
- 校验补 4 类检查：purpose 至少十字、槽位须有 name 与 purpose、事件须有 name 与 payload、禁止 schema 外字段
  （此前都不查，`textarea` 的 purpose 只有 7 字却一直没被发现）

### 选型表：从「有哪些」到「该用哪个」

`useWhen` 是单组件自述，解决不了 `select` 与 `cascader` 该选谁。新增 `contracts/selection.json`：

- **16 组**按任务语言提问（层级取值、选时间、页面骨架、分组、浮层、反馈、加载、列表、详情、进度、
  状态、空错、导航、排版、输入件、布局），每组给 `rule`（判断顺序）与 `misuse`（真实踩过的错配）
- 易混分工写进契约：`app-layout` 是空底架 / `app-shell` 在其上加标准区域；`popper` 是基座 /
  `tooltip`、`popover` 是成品；`drawer` 保留背景上下文 / `dialog` 要求确认；`time-select` 取离散点 /
  `time-picker` 取连续时刻
- 命令式 API（`EbMessage` / `EbNotify` / `EbMsgbox`）登记在 `commands` 段，它们不是组件标签，
  此前在选型里无处安放
- 校验逐项核对候选已登记、未下线、同组不重复、命令式 API 真实导出；**它自己抓出了 4 处错误**
  （`layout-card-list` 是凭印象编的、`typography` 实为目录名、`notify` 与 `msgbox` 是函数而非标签）

### 浮起层有了统一生命周期

`EbPopper` 与 `EbInspector` 都脱离内容流，此前只能靠「父组件恰好被 `v-if` 卸载」清理。

- 新增 `closeAllOverlays()`（`closeAllPoppers()` 保留为别名）、`openOverlayCount()`（`openPopperCount()` 别名）：
  路由切换、换模块、换视图时一行收起所有打开中的浮起层
- `EbPopper` 打开即入栈、关闭或卸载即出栈；卸载时同步摘除自身节点，过渡被打断也不会在 `body` 上留下空容器

### Inspector：不再留空白壳，开合可受控

- **无内容不显示**：面板要求 `model-value` 为真**且插槽有实际内容**。此前业务切页只清了数据
  （`inspected = null`）而没关开合，页面上会留下一块 360px 宽的白色空卡片
- **接入统一收起**：与 popper 同一条栈，`closeAllPoppers()` 现在也收得掉它
- **新增 `v-model:inspector-open`**：不传为非受控（`openInspector()` / `closeInspector()` 照旧），
  传了则完全听外部。该值表示「要不要打开」，不等于「此刻是否看得见」，面板无内容时不会反过来改写它
- `EbDataWorkspace` 实例暴露的 `inspectorOpen` 由可写 ref 改为只读 computed

### 布局：空槽不占位、通栏表格不贴边、操作列自适应

- **空插槽不再占位**：`$slots.x` 只代表「插槽被声明过」，`<template v-if="cond" #widgets>` 条件为假时
  容器仍渲染并吃掉自己的 `margin-bottom`。可选槽改为按实际 VNode 判断（注释、空白文本、空 Fragment 都不算）
- **新增 `#filters-actions` 槽**：筛选条自身的动作（筛选开关、列设置）此前只能塞进 `#views-actions`，
  于是一个按钮独占一整行 32px + 16px。现在与筛选控件同行，页头到筛选条的净空从 68px 降到 20px
- **新增令牌 `--eb-table-edge-pad`**：表格在「明确表示通栏」的容器里（`EbSectionCard padding=false`、
  工作区主体）首末列补 12px，`8 + 12 = 20` 与容器内距对齐。用直接子级限定，避免卡片内再放表格被叠两次
- **操作列宽度按操作数量推算**：`operationsWidth` 默认由 `136` 改为 `'auto'`——`32 + 56 × 个数`
  （1 个 88px / 2 个 144px / 3 个 200px），表头与内容都居中。此前示例手写 `72` 减去单元格内距与边缘内距
  只剩 44px，装不下一个 48px 的「详情」按钮，被 `text-overflow` 裁成「详情 …」；表头左对齐而按钮自带
  11px 内边距，两者错位 8px。显式传数值仍然优先

### 检查器

- 新增 `flush-table`（warning）：页面自写「内距归零」的容器里放表格时点名，给出「改用 `padding=false` 的
  `EbSectionCard`」或「补 `--eb-table-edge-pad`」两条出口
- 新增 `hand-rolled`（warning）：页面写了 `eb-*` 内部类名却没有对应组件标签——照着组件重画了一遍。
  类名归属按源码统计而非按 id 推导（`data-workspace` 的类名是 `.eb-workspace__*`）
- 规则总数 23 → 25；`unknown-component` 的提示文案修正为 `contracts/components.json`（去 ng 时漏改）

### 文档

- 选型表进文档站指南区 `/guide/selection`，与 AI 读的 `generated/selection.md` 同源，一致性由文档漂移校验保证
- `AGENTS.md` 新增「中后台页面必走契约」一节（此前只覆盖官网整页组装，对中后台页面零指引）
- `frontend-ui-ux` 技能的四步顺序：选型表 → 单组件 → 配方 → 才允许手写
- 修正三处与实现对不上的说明：`inspector` 的 `docked` 默认值本是 `true`，文档写成 `false` 且描述为
  「默认流内吸顶」；`data-workspace` 原写「面板停靠后主内容自动让位」，实际浮起不占宽度
- 文档站版本号改为直接读 `package.json`，发版只改一处，站点不会停在旧号上

### 验证

`vitest` 2963/2963 · `spec:verify` 0 error / 2 warning（两条既有几何豁免）· business 视觉回归 9/9 ·
组件库构建 155 组件通过 · 导出与登记双向零差

## [business-ui 1.2.0 / evoke-ui 1.1.0] — 2026-12-14

> 两个包都按 minor 发布。破坏性在于类名 `eb-ng-*` → `eb-*` 没有兼容别名（CSS 无法给选择器起别名），
> 以及 `eb-old-theme` / `ev-old-theme` 回退开关被删除；令牌旧名保留一版别名过渡。

### @wil-works/evoke-business-ui — 破坏性：去掉 ng 层级

设计体系全员已在新版，`ng` 不再是一个与旧外观并列的层级。代码、路径、脚本、标记一次性收口：

- **令牌**：`--eb-ng-*` 全部改为 `--eb-*`（3744 处引用）。撞名的 11 个按「值相同则合并、值不同以新版为准」处理——`space-1..8` 与 `duration-fast` 值相同直接合并；`duration-base` 0.2s → 160ms、`duration-slow` 0.3s → 220ms。
- **类名**：`eb-ng-*` → `eb-*`（106 个类、5884 处；与现有 `eb-*` 撞名 0）。
- **旧主题下线**：`html:not(.eb-old-theme)` 前缀改为等权重的 `html:root`（327 处），`eb-old-theme` 不再能退回 0.x 外观。样式文件 `ng-tokens.css` → `tokens.css`、`ng-base.css` → `appearance.css`。
- **兼容**：新增 `styles/legacy-ng-aliases.css`，为仍存在的 77 个令牌保留 `--eb-ng-X: var(--eb-X)` 别名，一个 minor 后删除。**类名没有别名**（CSS 无法给选择器起别名），依赖方需在同一窗口把 `.eb-ng-*` 改为 `.eb-*`。
- **路径**：`ng/` → `contracts/`、`docs/ng/` → `docs/specs/`、`docs/examples/ng/` → `docs/examples/app/`、`examples/*/src/pages/ng/` → `src/pages/app/`、`ng.html` → `app.html`、`src/ng-main.js` → `src/app-main.js`；示例页面文件 `NgOrderApproval/NgDashboard/NgCrudList` → `OrderApprovalPage/DashboardPage/CrudListPage`。
- **脚本**：`ng:check` / `ng:contract` / `ng:verify` / `ng:docs` → `spec:check` / `spec:contract` / `spec:verify` / `spec:docs`；`scripts/ng-check.mjs` / `ng-contract.mjs` 同步改名。
- **页面标记**：`<!-- ng-recipe: x -->` → `<!-- recipe: x -->`，审计注释 `ng-primary-audit` / `ng-scale-audit` → `primary-audit` / `scale-audit`。
- **验证**：改名前后同一页截图逐字节相同；`business-ui` 单测 1310/1310、文档站构建含 0 死链、`spec:verify` 0 error / 2 warning（两条已标注的几何豁免）。

### @wil-works/evoke-business-ui — 刻度闭合、页面骨架与结构契约

- **新增**：`contracts/scale.json` 刻度闭合表——只声明「哪些属性受管、刻度从哪些令牌取」，不含任何数字；允许集由 `lib.mjs` 展开 `variables.css` / `tokens.css` 的 `var()` 链算出，令牌一变规则自动跟随。
- **新增**：`spec:check` 的 `off-scale` 规则——间距、字号、圆角、尺寸出现刻度外像素报 error 并给出最近档位；数据图形几何（柱间距、半像素对齐）可写 `/* scale-audit: 理由 */` 降级为 warning 并保留理由。
- **修复**：`gap: 10px var(--eb-ng-space-3)` 这类简写此前因含 `var(` 被整条跳过，剥离 `var()` 后残留数字现在照常评估。
- **新增**：`contracts/skeletons/` 三份可复制最小页——`workspace-list`（列表工作台）、`workspace-board`（看板工作台）、`workspace-detail`（单据详情）。每处待填位置标 `@fill`，示范 `loading → default/empty/error` 流转；页面级配方必须声明骨架，骨架自己必须过 `spec:check`。
- **新增**：结构断言 7 条——`recipe-declared`（页面声明 `<!-- recipe: x -->` 且配方必需组件真的出现）、`no-component`（整页零 Eb 组件）、`gradient`、`raw-control`（原生 input/select/textarea）、`inline-color`、`nested-card`（卡片套卡片）、`card-grid`（固定三列以上等大网格，warning）。检查器规则由 15 条增至 23 条。
- **新增**：契约测试含骨架 SFC 编译校验、AI 漂移页回归夹具（`test/fixtures/ai-drift.vue`：零组件自绘 + 渐变 hero + 四张等大卡片），用作「从零写一页」的负样本。

### @wil-works/evoke-business-ui — 数据密度、边框与减法

- **新增**：`--eb-ng-font-metric`（28px）/ `-metric-line`（1.1）/ `-metric-track`（-0.02em）；`EbWidget` 指标数字 24px/650 改 28px/600。采样 Vercel Geist、GitHub Primer、Datadog、Attio、Stripe 后确定：正文 13–14、辅助 11–12、KPI 28、表格 28/32/48。
- **新增**：`--eb-row-h`（32）/ `-row-h-compact`（28）/ `-cell-pad-y`（4）/ `-cell-pad-x`（8），并入既有 `data-eb-density` 开关——切档只改行高与纵向内距，字号、颜色、描边、状态样式不动。
- **修复**：表格行高被算两遍（`td` 给一次内距、内部 `.cell` 又给一次），设计的 32px 行被撑到 50.6px；`td` 纵向内距归零，行高只由 `.cell` 决定。选择列勾选框（自身 32px 点击高度）不再被叠加 4px。
- **修复**：`.eb-workspace__main.is-framed` 同时画 1px 边框、圆角与卡片阴影，而内层表格又画一层框——三层叠加让表格像浮在纸面上。改为只留一层容器框（`--eb-border-container`），描边与阴影不叠用；内层表格不再重复画框。
- **变更**：边框拆四档，只动浅色——行线 `--eb-border` `#f0f0f3` → `#f6f6f9`，新增 `--eb-border-container` `#eeeef3` 给表格与描述列表外框（`#e4e4e9` → 容器档），控件描边 `--eb-border-strong` `#e4e4e9` 与悬停档不变（163 处控件消费点）。暗色逐像素不变。
- **变更**：减法清掉六类装饰——7 个漏网浮层（自动完成、级联、日期、时间面板、时间区间、提及、下拉选择）不再「描边+投影」叠用；`EbInspector` 静止态去卡片阴影、浮层态反过来只留投影；`EbTabs--border-card` 去阴影；侧栏品牌块由「渐变 + 白内描边 + 750 字重」改为单一强调色 + 600；`EbRate` 删悬停 `scale(1.06)`；表单校验消息 `transition: all` 收窄为 `opacity, transform`。
- **文档**：`docs/specs/design.md` 新增 §18（采样校准、密度与容器层数、边框收浅、减法）；`docs/specs/principles.md` 新增「减法的六个默认动作」——默认删，留下任何装饰都要说出它替用户解决了什么。
- **验证**：`spec:verify` 0 error / 2 warning；单测 1312/1312；视觉基线 181 张重跑，3 张表格页按预期更新。

### @wil-works/evoke-business-ui — 新组件 Tracker / BarList

- **新增**：`EbTracker` 状态历史条（状态页 uptime 形态）——`rows` 自旧到新每段一状态（up / degraded / down / maintenance / empty），语义令牌着色，悬浮 title 提示，aria 汇总播报，`statusLabels` 覆盖文案。
- **新增**：`EbBarList` 排名条列表——排名序号 + 名称 + 占比条 + 数值，条长以最大值为基准，`format` 数值格式化，`showRank` 控制序号列，长名称省略截断。

### @wil-works/evoke-ui — 破坏性：旧观感恢复机制下线

- **变更**：删除 `ng-tokens.css` 里 `html.ev-old-theme` / `html.ev-old-theme.dark` 的逐令牌恢复块（486 → 294 行），`:where(html:not(.ev-old-theme))` 统一改为 `:where(html:root)`。`ev-old-theme` 不再改变任何取值，**没有回退到 0.x 观感的开关**。
- **变更**：`:root` 换肤不再需要写成 `:root, html.ev-old-theme` 组合选择器。
- **删除**：`test/ng-tokens.test.js`（逐令牌相等守卫）与 `ui:old:build` 脚本。

### 文档站 — `/old/` 旧版存档站下线

- **删除**：`docs` 的 `OLD_SITE` 分支（`EB_DOCS_SITE=old`、`dist-old`、`transformHtml` 加类、`srcExclude` 与插件分支）、顶栏「旧版 / 正式版」切换徽标、`bd-devwarn` 存档提示条与其高度测量、`?old=1` 单页预览、`docs:old:dev/build/preview` 脚本。
- **删除**：`docs-web` 的 `UI_DOCS_SITE=old` 分支、`ev-old-theme` 全页改写与横幅样式（`old-archive.css`）、`ui:old:build` 冻结首页脚本。
- **更新**：两站升级指南与变更日志改为「旧观感已下线，没有回退开关」；`docs/.vitepress/theme/meta.js` 删 `exampleName` / `MAIN_ONLY_COMPONENTS`。
- **验证**：两站构建通过；基础包与业务包单测共 1661/1661；视觉基线重跑。

## [business-ui 1.1.2] — 2026-12-14

### @wil-works/evoke-business-ui@1.1.2 — 浮层层级统一：一套队列，后打开的在上

- **修复**：`EbPopper`（`EbPopover` / `EbTooltip` 基座）打开时改走全局层级队列取号，不再用 `2000 + random(0..99)`。此前它和抽屉/对话框/下拉/级联分处两套分配方案却共用同一条 2000–2099 带子，彼此没有先后关系：浮层里打开的下拉（走计数器）约八成概率号更小，被浮层本身压住——收件箱「更多操作 → 选择成员」即是此症状，选项渲染出来了但看不见。
- **修复**：`EbDrawer` / `EbDialog` / `EbActionSheet` / `EbImageViewer` 改为每次打开取号。此前只在 setup 取一次，层级由挂载顺序决定，挂载早、打开晚就会被后打开的浮层盖住（例如先开着的抽屉压住随后打开的对话框）。
- **修复**：`EbCommandPalette` 层级不再写死 `2400`，改为打开时取号并绑在内联样式上。写死把面板钉在整个动态区间之上，面板打开期间的消息提示、以及从面板里打开的对话框都落在它下面看不见。
- **修复**：`EbTable` 列筛选浮层不再写死 `2100`，改为打开时取号。此前它同样压在抽屉/对话框之上，且与其它浮层没有先后关系。
- **清理**：`EbDropdown`、`EbTable` 筛选浮层的样式里残留的写死层级改为 `--eb-z-index-popper` 兜底（实际层级一直由内联样式给出）。
- **测试**：新增 `zindex.test.js` 锁定规则——对话框/抽屉/动作面板/图片查看器/命令面板每次打开层级递增，且后打开的压住此前打开的（含抽屉与对话框的两个方向）；`popper.test.js` 增加两条契约——重复打开层级单调递增；弹层内打开的下拉高于承载它的浮层。
- **说明**：`EbSpin` 的全屏遮罩（`9999`）与 `EbTour` 的 `zIndex` 属性（默认 `3000`）保持原样——前者是刻意的全屏阻塞态，后者是公开的可配置顶层，不属于「后打开在上」的队列。
- **发版说明**：原定的 `1.1.1` 被本地发布环节卡在暂存状态（`npm stage list` 查不到可处理的记录，新增发布一律 409），故版本号改用 `1.1.2`。后续排查确认两个版本实际都已发布成功（发布时间相隔 4 秒，dist 内容完全一致）；npm `latest` 指向 `1.1.2`，semver 范围安装（`^1.1.0`）解析到的也是 `1.1.2`，`1.1.1` 不会被命中，无需撤回处理。

## [evoke-ui 1.0.0] — 2026-12-11

### @wil-works/evoke-ui — NG 默认外观 · 1.0.0

- **变更**：NG（紫灰壳）成为 1.0 缺省外观——primary 紫、石墨 CTA、近中性文字三级、淡紫灰画布与边界；给 `<html>` 加 `ev-old-theme` 即回 0.x 旧观感，API/签名面零改动。注意：`:root` 换肤需写成 `:root, html.ev-old-theme { … }`（恢复块会压掉只写 `:root` 的覆盖），或走 `EvConfigProvider` / `useThemeConfig`（内联样式不受影响）。
- **新增**：四组色系组预设（电光蓝/焦糖/编辑部级/暖调亲和）——`EvConfigProvider` 的 `mood` 属性或 `useThemeConfig().setMood()` 一键切换整套色系（primary ramp、画布、粉彩、边界随动）。
- **变更**：暗色令牌补齐——primary 全 ramp（暗色反向）、边界三件、fill、文字三级与 ink 系；深色下石墨 CTA 反白、hover 文字翻画布深色。
- **变更**：组件精修——徽标底色随语义 danger 令牌、遮罩/图注渐变转石墨调、暗色色板白内描、动作面板遮罩石墨调、icon-button 禁用态 hover 不再变色。
- **变更**：色板预设标签 Launch Blue → Azure；文档站首页重设计（四族组件目录、四氛围预设联动演示）、撤开发横幅；`?old=1` 预览旧观感。

## [charts 1.2.0] — 2026-12-11

### @wil-works/evoke-charts — 门面修复与无障碍收尾

- **修复**：堆叠面积图开启平滑后相邻堆叠带之间的白色楔形缝隙——基线回程复用下层带上缘的实际几何反向描线，缺值位置不同的相邻带同样贴合（撤修复回归测试会红）。
- **修复**：散点图数值 x 模式此前不出数值刻度（传了类目 labels 时按类目均分，点按数值落位，两者对不上）——数值 x 轴现在与 y 轴同一套 nice 取档出刻度与数字标签；类目 labels 模式不变。
- **修复**：gantt 悬浮命中路径 ReferenceError（chart.vue 漏 import `computeGanttLayout`），渲染正常但 tooltip 永不出现——sankey 同款问题的第二例，由新增的全图型悬浮契约测试抓获。
- **变更**：画布 `aria-label` 不传 `ariaLabel` 时自动汇总图型名、标题与系列名（前 6 个，超出记「等」）；显式值仍优先。
- **变更**：`aria-live` 播报区移出 `role="img"` 画布——此前播报区是画布后代，按 ARIA 规范属展示性内容，读屏收不到播报。
- **变更**：只有键盘巡历图型（折线/面积/柱状/堆叠柱/瀑布/混合/横向条形/bump/河流图/小提琴）画布可聚焦；饼图等其余图型不再出现在 Tab 序列。
- **弃用**：主入口四个 AI 导出（`generateChartSpec` / `parseDataTable` / `buildChartPrompt` / `lintChartSpec`）标记 @deprecated，2.0 移除，改从 `@wil-works/evoke-charts/ai` 引入。
- **测试**：全 32 图型悬浮契约（出画、悬浮文本命中数据、换数据与暗色重绘）+ a11y 四则 + 散点 x 轴与堆叠基线回归。


## [charts 1.1.0] — 2026-12-11

### @wil-works/evoke-charts — 开发期纠错与类型声明

- **新增**：包自带 TypeScript 类型声明（`EvChartOptions` 等，构建期从 schema 契约生成），严格 TS 项目按文档引入不再报 TS7016，`options.type` 为全部图型的字面量联合，写错图型名编译期报错。
- **新增**：开发模式配置纠错——未知顶层字段告警并给近似建议（如 `seriez` → 「是否想写 series」），ECharts 习惯键 `grid` / `dataset` 给出本库对应写法；`emphasis.series` 指向不存在的系列名或越界索引时告警。生产构建零开销。
- **文档**：新增「从 ECharts 迁移」指南与安装页体积小节（esbuild + gzip 口径实测）；接入指南补服务端渲染（SSR/Nuxt）小节；站点描述补漏斗。
- **测试**：SSR `renderToString` 冒烟（有数据 / 空态 / 加载态 / 日历热力 / 三维五用例）与 tsc 严格编译守卫。

### @wil-works/evoke-charts — markLine 标注衬底

- **修复**：横向参考线（`markLines`）带 `label` 时，标注文本垫一层画布底色 85% 不透明的圆角衬底再绘制——此前文字横穿柱体时直接压在柱身上不可读。配置只写名称即可（库自动拼接该线的 y 值），带数值会被拼重。

### @wil-works/evoke-charts — sankey 悬浮修复

- **修复**：sankey 渲染正常但悬浮命中路径 ReferenceError（chart.vue 漏 import `computeSankeyLayout`），每次 pointermove 抛错、tooltip 永不出现；补回归测试（撤修复验证会红）。

## [business-ui 1.1.0 / charts 1.0.0] — 2026-12-10

### @wil-works/evoke-business-ui@1.1.0 — 图表 NG 档接线（令牌 / 悬浮面板 / 配方）

- **新增**：数据图形令牌扩到 8 槽（明暗双色），`--ev-color-series-1..8` 经 `:where(html:not(.eb-old-theme))` 绑定 NG 色系对应槽位；默认外观下图表配色以色系为准，运行时换主色不再牵动图表（换配色走 `palette` / `setSeriesPalette`）。`chart-3` 槽位由蓝改青（`#11a4bc`）。
- **新增**：图表悬浮面板按 NG 规格接管——`ec-tooltip` 钩子类（图表库 1.0.0 提供）在宿主侧覆盖透明描边、面板圆角与投影（`.ec-tooltip.ec-tooltip`）。
- **新增**：机器契约 33→35 组件（`statistic` / `progress` 登记），`EbChart` tokens 对齐 8 槽；`ng/recipes/` 新增看板配方四则（`kpi-card` / `ranking` / `progress-ring` / `trend-widget`）。
- **测试**：`ng-chart.test.js` 把守 8 槽与色系 registry 等值、`:where` 选择器精度、api.md tooltip 覆盖规则。

### @wil-works/evoke-charts — NG 档（批 1–11）
- **新增**：内置色系 `ng`（明暗各 8 槽，Evoke Business UI 1.0 默认外观配套）与三维色带 `ng`；三维取色改为随暗色模式取对色系套（此前暗色下取到浅色套）。
- **新增**：二维与三维 tooltip 根元素新增钩子类 `ec-tooltip`（原类名保留，缺省观感不变），供宿主主题按类名覆写；图表库不新增 CSS 变量。
- **新增**：三维漏斗 `funnel3d`——`funnelData` 逐层圆盘叠放，半径按 √(value/maxValue) 等比，颜色一色到底逐层提亮，悬浮上浮；适合看转化率或流程递减。
- **新增**：小提琴图 `violin`——`violinData` 每类目一组样本，高斯核密度估计 + 内嵌箱线，悬浮给样本数/中位数/均值/Q1/Q3；样本 <3 只画箱线；AI 生成器识别「分布/小提琴/离群」。
- **新增**：三维堆叠柱林（`bar3d` + `bar: { stack: true }`）与三维散点尺寸通道（`scatterData` 第 4 元素 + `scatter: { sizeRange }`）。
- **新增**：河流图 `streamgraph`——每列沿中线对齐看构成随时间此消彼长，值不小于 0（负值层断开），悬浮层强调 + tooltip 占比；AI 生成器识别「河流 / 此消彼长」。
- **新增**：排名变化图 `bump`——labels 为时期、series 每项一条线，名次轴在左（第 1 名最上），并列同名次、缺失断线、`bump.maxRank` 只画前几名，恰好两期自动在两端点内侧标系列名；图例悬浮 / `emphasis` 焦点淡化与折线图同通道；AI 生成器识别「排名变化 / 名次变化 / 排行变化」。
- **修复**：首末类目标签居中画在数据点上、越出画布边缘时向内夹取（留 2px），右留白小的挂件里末字不再被裁；旋转标签不夹取。
- **文档**：图表文档站新增 NG 档篇章（/ng/，含需求 / 设计 / 迁移三页），顶栏与侧栏入口、站内搜索可达；新增导航覆盖测试防止新页面漏登记。
- **文档**：DESIGN.md 新增「NG 档」一章（NG.1–NG.7），线宽表勘误（K 线均线 1.25 单列）。
- **变化**：业务库默认外观下图表配色以色系为准，不随换主色变化（换配色用 `palette` / `setSeriesPalette`）；业务文档站示例与说明已同步。
- **新增**：挂件预设 `ngWidgetOptions(options)`——看板挂件图表缺省（留白 8/16/24/28、y 轴 3 档、虚线网格、图例与进场动画关、底色透明），`generateChartSpec` 支持 `hint.profile: 'ng-widget'`，`lintChartSpec` 传 `profile: 'ng-widget'` 时按 320×120 自检；schema 的 `xAxis`/`yAxis` 补 `axisLine`/`axisTick`。

### @wil-works/evoke-charts — 类目轴末位标签

- **修复**：类目轴与 K 线轴按步长抽稀标签时强制保留末位，末位不在步长网格上就会与前一个保留的标签只隔不到一步而叠字。现在离末位不足一个步长的网格标签让位，首末仍必留，相邻标签至少隔一个步长。

### @wil-works/evoke-chat — 语音能力检测改到挂载后

- **修复**：`useSpeech` / `useSpeechInput` 的 `supported` 在组件内改为挂载后才反映浏览器能力。此前在 setup 阶段就读 `window.speechSynthesis` / `SpeechRecognition`，服务端渲染一律按「不支持」输出，浏览器水合时却是「支持」，朗读钮与口述钮对不上并报水合不一致。在组件外调用时仍然立即检测。
- 用法提示：挂载前 `supported` 恒为 `false`，「浏览器不支持」的提示等挂载后再显示。

### @wil-works/evoke-business-ui — 服务端渲染下权限码表不再跨页残留

- **修复**：`EbConfigProvider` 同步给 `v-permission` 指令的权限码表只在浏览器里登记。服务端渲染不会卸载组件，此前登记后一直留在进程里，同一进程接着渲染的页面（SSR 服务里即后续请求）会读到上一个页面或请求的权限码表。
- 行为变化：服务端渲染时 `hasPermission()` 读不到 `EbConfigProvider` 的 `permissions`，组件内请改用 `usePermission()`（经 provide/inject 取得，两端结果一致）。

### @wil-works/evoke-business-ui — 应用壳侧栏底部不再多出收起按钮

- **修复**：`EbAppShell` 没有传 `sidebar-utility` 与 `sidebar-footer` 插槽时，侧栏底部会多出底层 `EbAppLayout` 默认的「收起」按钮（`collapsible` 为 `false` 时同样出现）。现在两个插槽都不传时侧栏底部留空。
- 契约：`EbAppShell`、`EbDataWorkspace`、`EbInspector`、`EbWidget`、`EbBoard`、`EbBoardCard`、`EbSubMenu`、`EbMenuItemGroup` 在 `ng/components.json` 中的状态由 `proposed` 改为 `stable`，契约整体状态由 `draft` 改为 `stable`。

## [business-ui 1.0.0] — 2026-12-09

### @wil-works/evoke-business-ui@1.0.0 — 正式版：NG 外观成为默认主题、原版降级为 old 与大版本清理

**Breaking / 迁移说明**

- **NG 外观转正为 1.0 默认外观**：`ng-tokens.css` 与 `ng-base.css` 作用域由 `html.eb-ng-theme` 切换为 `html:not(.eb-old-theme)`，默认引入 `@wil-works/evoke-business-ui/styles` 即生效；原 0.x 蓝色外观保留为 `old` 兼容模式，在 `<html>` 上添加 `eb-old-theme` 类即可完整恢复。
- **历史负债清理**：移除 `EbListy`、移除 `EvChart` 双注册（统一使用 `EbChart`）、移除 `EbLoading.fullscreen`、`EbMessage/EbNotify.closeAll`、`generatePrimaryRamp`、`applyThemeColor` 第二参元素重载；清理 `EbPagination`（`current`/`small`/对象 `v-model`）、`EbTabs`（`activeTab`）、`EbTable`（`doLayout`）、`EbCheckbox`（改名 `trueValue`/`falseValue`）、`EbText/Link/StatusTag`（`type="error"`）、`EbLink`（布尔 `underline`）、`EbTree`（`node.data`）、`v-permission`（`mode: 'remove'`）、`EbCarousel`（`type="card"`）、`EbIcon`（`:icon`/`pascalToKebab`/`iconfont`）等旧兼容接口。
- **文档站主/旧切换**：文档站主入口（`/`）全面升级为 v1.0 新版（含交互演示首页、`⌘K` 键盘搜索、右侧本页目录、面包屑与上下篇，默认加载 NG 示例）；0.x 旧版外观与旧版示例整体迁至 `/old/` 独立存档入口（`pnpm docs:old:build` / `deploy-docs.sh business-old`）。

**四轮修复与组合工作台增强**

- 修复 `EbTable` 普通对象勾选/展开状态同步问题并补齐行选中高亮；`EbDataTable` 默认操作列宽 `136px`；`EbDrawer` 新增 `bordered`（圆角浮层外边框）与 `modalBlur`（遮罩虚化）属性。
- 工作台与看板响应式增强：窄屏下 `EbDataWorkspace` 挂件区与 `EbBoard` 分列看板自动折行显示，消除横向滚动；全屏工作台默认铺满容器零外框。
- 修复 `EbAppLayout` / `EbAppShell` / `EbMenu` 窄屏抽屉强制展开与桌面折叠态分组菜单图标对齐及选中收起 popper；修复 `EbSelect` / `EbDatePicker` 移动端底部面板 `appendToBody`、遮罩/按钮/Esc 退出与中文标签回显。
- 应用示例建立双版隔离机制（`docs/.vitepress/example-editions.mjs` + `@example-page/<key>`），完成第 1 批（`approval` / `dashboard` / `crud-list`）NG 重构并保留旧版隔离存档。

### @wil-works/evoke-business-ui — NG 组合组件与参考实现

**新增**

- `EbAppShell` / `EbDataWorkspace` / `EbInspector`：应用壳、任务工作区与上下文面板三个组合骨架。应用壳提供侧栏（品牌 / 导航 / 辅助入口 / 账户）与顶栏（返回 / 面包屑 / 搜索 / 页面动作 / 主操作）槽位；工作区提供页头、挂件区、视图切换、筛选、选择栏、加载 / 空 / 异常状态与上下文面板；上下文面板桌面停靠在内容区右侧，≤1220px 转为全高抽屉。
- `EbWidget` / `EbBoard` / `EbBoardCard`：挂件卡、分列看板与看板卡片。挂件带放大与溢出菜单；看板每排列数随容器宽度决定，放不下的列整列滚动；卡片根节点是按钮，标题行右侧可带补充信息（`aside` 属性或同名插槽），选中时以淡主色底与左侧色条标出并带 `aria-current`。
- `--eb-ng-*` 令牌（`src/styles/ng-tokens.css`）：画布 / 页面 / 侧栏 / 卡片四层表面、文字三档、三级描边、图表色、字号、圆角与布局尺寸，含暗色与紧凑密度；在 `<html>` 上加 `eb-ng-theme` 类启用。旧组件与旧令牌默认行为不变。
- `EbAppLayout` 新增 `showThemeToggle` 与 `defaultOpeneds`，默认保持原行为。
- `EbCommandPalette` 补齐全局 `⌘K / Ctrl+K`、`enableGlobalHotkey` 开关与关闭后焦点返回。
- 审批示例新增独立 `ng.html` 入口与订单审批参考页，保留旧示例入口。
- 机器可读契约：`ng/components.json`（33 个组件）、`ng/recipes/order-approval.json` 与 `ng/schema.json`，经包导出；`ng:contract` / `ng:check` / `ng:docs` / `ng:verify` 校验一致性、文档漂移与页面规则。

**修复**

- `ng:check` 此前只扫描到页面第一个嵌套的 `</template>`，未登记组件、图标按钮命名、主操作数量等模板规则在真实页面上没有生效。改为按行首定位根模板块，并补回归用例。
- 契约校验把组件经 `var()` 消费的公开变量（如 `--eb-table-font-size`）判为未定义；主操作计数把对话框内的主按钮也计入。两处口径已修正，后者可在根模板写 `ng-primary-audit` 注释说明各主按钮所属上下文。
- 表格新增 `--eb-table-font-size`，单元格 padding / 表头底色 / hover 底色可从宿主覆盖；修复通知图标被角标样式压成 4px。

**视觉校准 v4**

- 参考页按订单审批自己的任务组织，不照搬参考图的版面：淡紫灰画布上的浮层应用窗口（四周 20px、圆角 22px）、72px 顶栏、240px 分组侧栏、带成员头像的页头、一行定高挂件（152px，三块数值挂件等宽、走势图占两格）、视图切换与四阶段看板。
- 线退为提示，内容靠层级与区块分开：描边分三级（容器描边与分隔线 / 控件描边 / 悬停描边），深色主题下卡片描边只比填充亮约 5 级；侧栏与内容、品牌区与导航、导航与账户区之间不再有线，嵌套子项只靠缩进；挂件与看板卡片去掉叠纸边与内部分隔线，工具位改为一块淡底；选中卡片改为淡主色底加左侧色条。
- 面板停靠时内容整体让位：≥1221px 上下文面板停靠后，页头到主内容在面板左侧重新排列，挂件行高与看板起点不变；看板只显示完整的列，放不下的列整列滚动，选中卡片所在列不在视野里时整列翻到它。窄屏面板是抽屉，内容不动。手机上挂件区是一条可横向滑动的窄条。
- 主按钮为石墨黑，暗色反转为近白；紫色只用于链接、焦点、选中与数据图形。暗色表面为 `#383A39 / #161618 / #222124`。
- 叠纸边保留为可选样式，与平面样式并存、默认不带：打开后挂件底部探出一截更窄的底纸，看板卡片顶部露出一截纸边。新增 `setStacked` / `isStacked`（写 `html[data-eb-ng-stack]`）；`EbDataWorkspace`、`EbBoard` 新增 `stacked`，只作用于自己的范围；`EbWidget`、`EbBoardCard` 新增三态 `stacked`（`true` 强制开、`false` 强制关、不传跟随外层）；新增令牌 `--eb-ng-stack-h`。开关不改动布局。
- 品牌区与顶栏等高，logo 与面包屑轴线对齐；单字头像之间减小叠放，每个字都读得全；紧凑密度下账户邮箱不再截断。
- 紧凑密度各档退一格（控件 30 / 顶栏 60 / 挂件行 140 / 侧栏 216），字号不变；两档密度 × 11 个视口下挂件内容无裁切。1536×864 默认密度首屏可见两整行卡片。
- 空态与异常态不渲染挂件区与视图行；筛选无结果保留工具栏并给出「清除筛选」；≤480px 面包屑只保留当前页名；视图切换只列出可用的表格与看板。
- 上下文面板底部在不能操作的阶段（未提交、已通过）不再放禁用按钮，改为一句说明原因。

**文档与测试**

- `docs/ng/`：需求、设计（含视觉校准 v4 参数与各视口首屏整行卡片数）、生成文档与 11 张验收截图；包 README 的 NG 段落。
- 文档站构建排除 `docs/ng/`：其中的原型链接按页面路由校验会判为死链，此前会中断构建；是否收录待重新核定。
- 测试：NG 契约 35 项、组合组件 24 项；全量 2711 项通过。

### @wil-works/evoke-business-ui — Stack 卡片堆叠

**新增**

- `EbStack` 新增 `width` / `height`（card 的宽、高，默认 220 / 100）、`padding`（四周留白，默认 0）与 `rotate`（离开与进入的卡片旋转度数，默认 0）。卡片尺寸不必再在插槽里写一遍；放进会裁切的容器时用 `padding` 给离开的卡片留出路径。
- `EbStack` 支持键盘：根元素是 `group`，可用 `aria-label` 命名；可操作的卡片是 `button`，`Tab` 聚焦后按 `Enter` / `Space` 等同点击。换掉或移除顶卡后焦点交给新的顶卡。开了 `hover-peel` 时每张卡都能聚焦，没开时压在下面的卡片对键盘与读屏隐藏。
- `EbStack` 尊重「减少动效」：换位时卡片不飞出、不淡入，直接落到新位置。
- `EbStack` 登记进 NG 契约（`ng/components.json`）。

**变更**

- **占位收回到卡片的可见范围**：原先四周各多留 48px 给飞出的动画，放进面板里会凭空缩进一圈；现在三张 220 × 100 的卡占位是 220 × 124，卡片之间的相对位置不变，空堆保持一张卡的占位。已有的 `EbStack` 宽、高各缩小 96px（圆形 100px）。
- 悬停顶卡不再位移，改为描边加深一档（`--eb-border-color-dark`）。换位时卡片离开的距离由 48px 减到 24px，默认不再旋转（原为 8°，可用 `rotate="8"` 恢复）；离开的卡片先淡出文字、再走完位移，缩短与下一张卡文字叠影的时间。悬停揭开时上层卡片的让位带过渡。
- 圆形形态的默认文字随直径放大（直径 ÷ 2.4，最小 12px，原先固定 12px）；每个圆外圈留一道页面底色的细边，和被压住的圆分开。
- 外部整体替换 `items` 后再次替换（包括换回原来的数组）都会同步。

**文档**

- `EbStack` 文档页：卡片示例改用 `card` 插槽（只定制内容，皮肤沿用组件），圆形示例接上 `remove` 事件，新增八个方向的对照；API 表补全 `card` 插槽、事件参数与新增属性。

### @wil-works/evoke-business-ui — NG 外观下的旧组件（分批）

`eb-ng-theme` 下，旧组件整体跟随 NG 的字号、圆角、阴影、控件高度与动效时长；旧主题的取值不变。

**新增**

- `src/styles/ng-base.css`：NG 外观下的组件规则，只在 `html.eb-ng-theme` 下生效。新增令牌 `--eb-ng-radius-mini`（4px，用于勾选框这类 12–16px 的小方块）与 `--eb-ng-radius-sheet`（12px，贴底的整宽面板）。
- `html.eb-ng-theme` 对基础令牌的映射（`src/styles/ng-tokens.css`）从颜色扩展到字号（12 / 13 / 21）、圆角（4 / 6 / 8，贴底的整宽面板 12）、焦点环、阴影（卡片 / 面板 / 浮层，明暗各一套）、动效时长（160ms / 220ms）、控件高度（24 / 32 / 36，紧凑 20 / 30 / 32，宽松 28 / 36 / 40）以及侧栏与顶栏的尺寸和配色。原先散在应用壳样式里的字号、圆角、焦点环与主按钮映射移到这里。

**变更（仅 NG 外观）**

- 按钮：默认按钮悬停保持中性，底色浅一档、描边加深一档；朴素按钮悬停时底与字对调，暗色下文字对比度从 3.25 提到 4.66；按下不再缩放。
- 多选框：14px 的方块改用 4px 圆角，不再是圆点；多选、单选、开关、表单标签与分页方块的高度跟随控件高度令牌，紧凑密度下与输入框齐平。
- 卡片：常驻与悬停阴影收到卡片级，悬停不再浮起。
- 对话框与消息框的圆角与面板同一档。
- 圆角整体收小一档：标签、胶囊 6 → 4，按钮、输入框与下拉 8 → 6，卡片、对话框、抽屉与日期时间面板 10 → 8，紧凑密度下面板收到 6；贴底的整宽面板（底部动作面板、日期与时间面板、选择器面板）统一到 12px，原先分别是 16 / 14 / 14。
- 线按五条规则收敛：输入与选择类控件的描边保留；同一组件内部的部件之间不画线（卡片与区块卡片的标题行和底部、对话框与抽屉的底部、上下方向标签页的整条底线、卡片风格标签页的外框、折叠面板的上下封口、穿梭框标题行、数字输入的加减按钮与前后缀、水平菜单的整条底线、日期时间面板里的各条内部分隔线、列设置与表格筛选面板的标题行、级联面板最后一列右侧、标签与已选标签的描边）；浮层不描边（下拉、气泡卡片、文字提示、下拉与右键菜单、消息框、通知、消息、命令面板、日期时间面板）；表格、日历、描述列表去掉外框与竖线，表头与标签列留底色；表达层级的线留最浅一档（表格行线、日历星期行与行线、折叠条目之间、级联列之间、评论回复的引导线、菜单分组线、左右方向标签页的竖线、选中项的短条、描边形态的标签）。查询筛选区改为一块浅底，卡片风格标签页的选中项与时间滚轮的选中带改用浅底。
- 日历：翻页按钮与年视图的月份卡悬停只加深描边；翻页按钮与同档控件等高；年视图的迷你月历从 10px 提到 11px。
- 日期选择器、时间选择器、时间点选择：编辑器的悬停描边与输入框同一档。
- 颜色选择器：触发器与同档控件等高（默认 32、大 36、小 24），色块跟着收放；触发器与预设色块悬停只加深描边，不放大。
- 上传：文字触发区与照片墙卡片悬停像默认按钮，底色浅一档、描边加深一档。
- 穿梭框：移动按钮跟主按钮同一套颜色，并与同档控件等高。
- 滑块：悬停不再放大，改为一圈浅色光环；拖动中仍放大。
- 评分：星标悬停不再放大。
- 分隔面板：拖动条悬停只加深一档，拖动中仍是浅主色；折叠按钮悬停为墨色图标配浅底。
- 链接：主要、成功、警告、危险四种链接悬停加深一档，深色主题下提亮一档。
- 排版与 JSON 查看器：复制按钮悬停为墨色图标配浅底，与其它图标按钮一致。
- 应用布局：品牌块不再带主色光晕。
- 悬浮按钮：不描边，悬停不再上浮，只把底色加深一档；主色与主按钮同为石墨色，警示色保留并在悬停时加深一档；悬停提示不描边。
- 复合组件整页复核后对齐了四处：表格作为一块独立内容时圆角与卡片、面板同一档（紧凑密度下跟着收到 6），加载遮罩跟随；导入导出面板的导入与导出之间不再画竖线，两块靠留白分开；列设置的「重置」悬停加深一档，与彩色链接一致；卡片堆叠只有顶卡（和掀起来的那一张）带投影，顶卡用卡片一级的投影，被压住的卡片是平的纸边，卡片与占位的圆角跟卡片一档。
- 评审后按反馈调了四处：控件描边再调浅一档（`--eb-ng-border-strong` 改为 `#E4E4E9 / #2D2D32`，悬停 `#D2D5DF / #38383F`），按钮、输入框、选择器等所有控件一起变；时间轴的轴线改用最浅一档；滑块的数值提示贴近手柄（离手柄 14px → 5px）；时间滚轮的选中带贯通各列，首尾两列各收一侧圆角，数字压在浅底上面。
- 三轮调优：NG 默认数据表格补回 `1px` 控件档外围容器边框（`--eb-ng-border-strong`）与 `8px` 面板圆角，表体/表尾末行单元格透明底边防止双线，显式 `border` 态保留极轻竖线（`--eb-ng-border`）；NG 查询筛选托盘内的白底次按钮提升描边对比至 `--eb-ng-border-hover` 并配极轻底影，解决浅灰底上轮廓消融导致与同排主按钮视觉不等大的错觉。

**破坏性变更（大版本历史负债全量清除）**

- 移除 `EbListy` 别名导出与 `EbVirtualList` 双注册；`EbChart` 不再附带 `EvChart` 双注册（保留 `--ev-*` / `ev-theme-change` 图表桥接）。
- 移除命令式与工具旧别名：`EbLoading.fullscreen`（统一用 `EbLoading.service`）、`EbMessage.closeAll`（统一用 `EbMessage.clear`）、`EbNotify.closeAll`（统一用 `EbNotify.clear`）、`generatePrimaryRamp`（统一用 `generateColorRamp`）及 `applyThemeColor` 第二参数 `HTMLElement` 旧重载。
- `EbPagination` 移除 `current` / `update:current` / `small` / 对象 `v-model` 兼容（统一使用 `v-model:current-page` 与 `size="small"`）；`EbTabs` 移除 `activeTab`（统一 `v-model`）；`EbTable` 移除 `doLayout` 空壳方法。
- `EbCheckbox` 自定义选中/未选中值属性由 `trueLabel` / `falseLabel` 更名为 `trueValue` / `falseValue`。
- `EbText` / `EbLink` / `EbStatusTag` 移除 `type="error"`（统一 `danger`）；`EbLink` 移除布尔 `underline`（统一字符串 `'always' | 'hover' | 'never'`）。
- `EbTree` 节点移除 `node.data` 别名（统一 `node.raw`）；`v-permission` 移除 `mode: 'remove'`（统一 `mode: 'hide' | 'disable'`）；`EbCarousel` 移除未实现的 `type="card"` 声明。
- `EbIcon` 移除 `:icon` 属性、`pascalToKebab` 隐式转换及 `getIconNames('iconfont')` 兼容分支，统一小写短横线 `name`；清除全仓 80 个组件模板的重复静态双类名与 7 个对话旧路径跳转桩文档。

**修复**

- 输入框、选择器、日期选择器的大号字号，日期区间的分隔符，以及开关内文字的字号改为走令牌，不再写死像素。
- 日历翻页按钮与穿梭框按钮的 `transition: all` 改为明确的属性列表；日期面板的年月标题、日期表、时间滚轮、时间区间标题、树的展开箭头与图片预览操作栏的字号改为走令牌。两种外观下取值与原来相同。
- 日期选择器的移动端底部面板：日历此前挤成一条窄列，因为面板内部的样式只在浮层的类名下生效。现在底部面板沿用同一个作用域并占满宽度，区间选择时两个日历上下排。
- 步骤条图标、时间轴圆点、指标卡、分隔条折叠按钮的 `transition: all` 改为明确的属性列表；统计数值与倒计时的数值字号、加载中的说明文字字号改为走令牌。两种外观下取值与原来相同。
- 应用布局里折叠按钮的 `transition: all` 改为明确的属性列表。
- 主色、警示色的悬浮按钮悬停时图标消失：通用的悬停规则把图标染成主色，与底色重合。现在保持白色。
- 页头的标题与说明会被宿主的全局标题、段落样式盖掉。选择器提高了一级，说明文字补上类名 `eb-page-header__subtitle`。
- 表格选择列的勾选框右侧多出一个点。选择列 44px 宽时内容盒只有 12px，装不下 14px 的勾选框，溢出的部分触发省略号，三个点只露出第一个。选择列的单元格不再出省略号。
- 表格页的标题与说明会被宿主的全局标题、段落样式盖掉。选择器提高了一级。
- 服务端渲染与客户端水合的首帧不一致，三处已对齐：表格列组件 `EbTableColumn` 在服务端与客户端都落成一个注释占位；图标在服务端渲染时不再触发全量图标库的自愈加载；`useTable` 在组件内的首帧是加载态，请求推迟到挂载后发出（组件外调用仍立即请求），服务端渲染不发请求、输出同一个加载态。
- 加载遮罩按明暗取色：表格、数据表格与 `v-loading` 的遮罩此前不分明暗都是 50% 的黑，浅色下压在数据上发灰。现在浅色下是 70% 的白，暗色下仍是黑。
- 勾选框的对勾偏上约 1px，半选横线左右撑满整个方格。对勾改按方格中心定位，半选是一段居中的短线。
- 日期区间的起止格是实心的主色圆，数字却沿用正文色；周选择的起止格因此看不清数字，悬停时数字跳成主色后与底色重合。起止格的数字改为白色，悬停不变。
- 时间选择器的滚轮此前滚不动：三列都设成裁切溢出，也没有滚动处理，只能点到最上面的几格，打开面板时也不会停在当前值上。现在三列可以直接滚动（滚轮、触控板、触摸），打开面板与当前值变化时各列停在当前值上；滚动停下后，停在选中带里的那一格成为当前值，停到禁用格上时滚回原值。
- 时间滚轮的选中带此前悬在两行之间，和当前值对不上。现在套住当前值所在的行，列表上下各垫出半个窗口，首尾的值也能停在带子里。
- 日期时间面板里的时间滚轮此前挂在面板下方：盖住面板底部的「此刻」，输入框在视口偏上时整块掉出屏幕外。现在盖在日历上，面板大小不变；时间按钮在滚轮打开时高亮，再点一次回到日历。
- 日期时间区间面板顶部的时间头此前被挤成左侧一栏，两个日历压在右边。现在横跨顶部一行，两个日历等宽。
- `EbImage`：图片在水合之前就加载完（缓存命中）时，`load` 事件在监听挂上之前发完，占位会一直盖着图片。挂载时补看一眼图片状态。加载占位原先只有一块几乎看不见的淡底，现在是淡底、图片图标与一道扫过的高光；新增 `aspect-ratio`（只给宽度时按它预留高度）与 `loading`（地址还没就绪时先占住位置），图片到达前页面不跳动。
- `EbStatistic` 的 `flip` 此前是整串数值替换，每一帧所有位都在变。现在按位拆成滚轮：写法变了的位上下滚动，没变的位不动，进位与借位顺着数值增减的方向滚。
- 滑块垂直模式此前手柄被通用规则里的 `top: 50%` 钉住，拖动时手柄、挡点与刻度不跟随数值移动；NG 下垂直模式的数值提示被水平规则的 `bottom` 压成一条 4px 黑线。现已复位 `top: auto` 与垂直提示 `bottom: auto`，拖拽期间关闭轨道过渡以消除拖影。
- 步骤条此前只给数字圆圈（`.is-text`）写了状态配色，传入自定义 `icon` 时图标始终吃正文色；且使用 `#icon` 插槽时仍套用 `.is-text` 实心圆底导致内容被底色覆盖。现已让自定义图标随完成/进行/等待/错误/成功状态着色，`#icon` 插槽不再套 `.is-text`。
- 走马灯此前指示器点击事件绑在 2px 细条上难以点中、垂直方向指示器总高超容器溢出、组件默认无宽度在纵向容器里塌缩，且 `indicator-position`（`outside` / `none`）与 `trigger="hover"` 未接入渲染。现已由按钮本体承接完整热区（细条改由伪元素绘制）、收敛垂直指示器尺寸并补齐两项配置。
- 级联选择可搜索模式此前因触发器 `line-height` 叠加内边距，未聚焦 34px、聚焦卸载占位后缩回 32px；同时补齐 `large` / `small` 档输入框高度。
- 独立级联面板（`EbCascaderPanel`）此前因面板样式全限定在 `.eb-cascader__dropdown` 下未命中，导致列表出现圆点缩进与复选框错位。现改为与下拉面板共用 `.eb-cascader-panel` 双类规则并统一由相邻列左边框画列间线。
- 骨架屏图片占位（`variant="image"` / `card` 预设）此前未设图标色而吃正文黑、图标路径为扁平实心块且随容器拉伸。现改为 32×32 等比图片线框图标，使用低对比占位灰融入明暗骨架底色。
- `EbAnchor` 的 scrollspy 此前把含 `+ scrollTop` 的绝对位置直接与 `offsetTop` 比较，导致滚动容器时高亮不跟随。现改为按视口相对偏移判定并补齐触底高亮末项。
- `EbBacktop` 此前阴影引用了值为 `none` 的 `--eb-box-shadow-lighter`，浅色白底上圆钮边界隐身。现改用 `--eb-bg-color-overlay` 与 `--eb-shadow-2`。
- `EbCommandPalette` 底部快捷键提示里 `↑` 与 `↓` 紧贴零间距，现给底栏提示项增加 4px 间距与垂直居中。
- `EbPageHeader` 新增 `showBack` / `backText` / `@back`、`border` 以及 `#breadcrumb`、`#title`、`#tags` 与默认附加内容插槽，向下兼容旧用法。
- `EbMsgbox.close()` 此前查找未挂载的 `__ev_msgbox_close` 死钩子为空操作，现改为维护活动实例集合并真正关闭与 reject。
- 清理源码中一批历史过渡与旧命名空间残留：移除未启用的 `collapseTagsTooltip` prop（Select / TreeSelect）、零引用的 `--eb-border-radius-base` 令牌、`ConfigProvider` 旧默认前缀 `'ev' → 'eb'`、9 处内部私有 `Symbol('ev*')` / `el.__ev*` 标记、退役品牌图标注释及图标生成脚本重复键。
- `EbFloatButtonGroup`：触发按钮与子悬浮按钮统一 `44px` 默认尺寸（新增 `size` 属性）且容器改为 `align-items: center` 居中垂直对齐，修正展开态图标旋转角度由 `135deg` 改为 `90deg`（避免 45° 的 `close` 图标反旋回 `+`）。
- `EbStatCard`：抽离共享组合式 `useDigitRoll`，指标卡数值切换接入与 `EbStatistic` 一致的按位翻动滚轮（不变位静止，支持含千分位等格式化字符串不再被 `parseFloat` 截断）。
- `EbTimePicker` / `EbDatePicker`：时间滚轮默认选中带改用 `--eb-border-color-dark`（修复默认暗色下与 `#1f2937` 浮层同色不可见的问题）；`datetime` 模式在桌面端改为日历与右侧常驻时间滚轮同屏并排（顶部时间头横跨两栏、日期占位与右侧时间读数精准对齐滚轮中心），移动端维持原有切换面板。
- `EbTablePage` / `EbDataTable`：`EbTablePage` 修复 `<eb-data-table>` 写死 `fit` 忽略外部 `:fit="false"` 的缺陷；`EbDataTable` 透传列配置 `filters` / `filterMethod` 与 `filter-change` 事件；`EbButton` 补显式 `box-sizing: border-box`。
- `EbTable` / `EbDataTable`：表格勾选状态改用 `shallowRef` + `toRaw` 比对（修复 `ref([])` 将行对象包装成 Proxy 后与原始行 `===` 恒不等导致勾选框不回显、重复累加的缺陷），选中行新增 `.is-selected` 淡主色高亮；`EbDataTable` 勾选后在工具栏呈现「已选 N 项 + 清空」徽标并同步回零。
- `EbTextarea` / `EbInput`（`type="textarea"`）：文本域新增 `.eb-textarea__wrapper` 包裹原生 `<textarea>` 作为焦点涟漪宿主，字数统计 `show-word-limit` 留在外侧，聚焦光环与输入框严格对齐。
- `EbSelect` / `EbTreeSelect` / `EbCascader`：可搜索态失焦时收拢内置过滤 `<input>`（宽 0、清空自身 `placeholder`），仅由外层展示文本或聚焦后的输入框单一显示占位，消除双段 placeholder 与失焦重影。
- `EbCheckbox`：对勾伪元素垂直偏移由 `calc(50% - 1.5px)` 精调至 `calc(50% - 1px)`，像素取样上下留白等距（`dy = 0`）。
- `EbDatePicker`：区间面板左右日历标题栏改为三列 Grid 各自水平居中；`datetimerange` 默认宽调至 `440px`、等宽数字且带 `title`，完整展示 `YYYY-MM-DD HH:mm:ss` 不截断；非受控（未传 `v-model`）时支持内部回退状态，格式化与默认时间演示均可正常选中。
- `EbStatistic` / `EbStatCard`：数值动效按场景分流——`EbStatistic` 的 `flip` 改为按位轻微上下淡入淡出（fade），避免高频每秒刷新时滚轮抖动；`EbStatCard` 保留按位翻动并补足 `useDigitRoll` 为 30 行三段滚轮（修复 `9→0` 进位落入空白区）、支持挂载入场与双帧提交。
- `EbDescriptions` / `EbCollapse`：NG 模式下描述列表补充 1px 浅淡灰外框与 8px 圆角（独立于表格的 `--eb-ng-border-strong`，走 `--eb-ng-border`）；折叠面板内容区去掉左右内边距实现与标题贴边对齐。
- `EbDrawer`：新增 `bordered`（默认 `true`，12px 四周留白圆角浮层外边框 + 轻高光外环）与 `modalBlur`（默认 `true`，支持布尔/数值/CSS 长度控制遮罩 `backdrop-filter` 模糊强度，默认 `6px`）；重构四个方向的入场/退场位移与轻缩放曲线。

**文档与测试**

- `docs/ng/migration.md`：差距清单与分批计划。115 个旧组件分四批改，复合组件最后复核；四批都已完成并停在截图评审：第一批 30 个（基础控件与常用浮层）、第二批 17 个（选择器与带面板的浮层）、第三批 45 个（数据展示与反馈）、圆角与线一轮（全组件）、第四批 16 个（布局壳与移动端），7 个复合组件的整页复核也已完成。评审图在 `docs/ng/reference/` 的 `skin-batch-1/` 到 `skin-batch-4/`、`skin-lines/` 与 `skin-composites/`；评审反馈的修正见 `skin-fixes/`。第二批开工时把静态审计扩到组件目录下的全部样式文件，第一批记录的数字偏低，已按新口径重算。
- NG 契约测试新增 24 项：NG 规则全部挂在 `html.eb-ng-theme` 下、令牌映射只出现在 `html.eb-ng-theme` 下、映射覆盖关键令牌、三档密度的控件高度、应用壳不再承担全局映射、表单控件字号走令牌、选择器与浮层组件不写死字号与 `transition: all`、第二批规则覆盖的组件、日期面板的样式作用域覆盖底部面板、第三批规则覆盖的组件、数据展示组件的字号令牌与过渡属性列表、圆角三档与紧凑档、线的三条守卫（部件之间不画线、表格日历只留横线与浮层不描边、表达层级的线保留）、第四批的应用壳与悬浮按钮规则、贴底面板的圆角、复合组件的四条规则、两种外观下结果相同的修正，以及评审反馈那一轮的描边令牌、时间滚轮选中带、时间轴轴线、滑块提示与五处通用缺陷。服务端渲染兼容测试新增 8 项（表格列占位、`useTable` 首查时机、图标不在服务端加载全量库）。日期选择器测试新增 3 项（移动端底部面板），表格测试新增 1 项（选择列的类名），图片测试新增 5 项（宽高比、加载占位、`loading`、占位插槽、水合前已加载完），统计数值测试新增 3 项（按位滚动的结构与方向），时间滚轮测试新增 6 项（打开时停在当前值、当前值变化后跟随、滚动选值、禁用格回弹、只读绑定、写入被挡回时滚回）。

### 文档站 — NG 独立入口

**新增**

- 同一套文档按 NG 外观再出一份，挂在站点的 `/ng/` 下：站内每个链接都带着 `/ng/` 前缀，从一页点到另一页不会落回默认外观。`pnpm docs:ng:dev` 起开发服务器（5174），`pnpm docs:ng:build` 出产物（`.vitepress/dist-ng`），`pnpm docs:ng:preview` 预览；`scripts/deploy-docs.sh business-ng` 把它部署到业务站的 `ng/` 目录，根目录的部署带 `--delete` 时会把 `ng/` 排除在外。
- 顶栏的 `NG` 徽标改为两套站点之间的链接，打开另一套上的同一页；在 NG 站点上反色，点了回到默认站点的同一页。两套站点部署在同一域名，徽标带 `target` 才不会被路由拦成单页跳转。
- 页面里写死的站内链接（首页与示例页的 `<a href="/…">`）在编译时补上站点前缀；旧路径跳转桩的跳转目标改成相对地址。

**变更**

- 顶栏的 `NG` 开关不再把选择记在浏览器里。地址带 `?ng=1` 仍可直接打开默认站点上某一页的 NG 外观，只管单页，留给分享链接与回归截图。

**修复**

- 旧路径跳转桩（`/components/chatbot` 等 7 个）的跳转目标写死了根路径，在 `/ng/` 下会跳回默认站点。
- 窄屏顶栏溢出：390px 及以下 npm 徽标与下载入口收起，搜索收成图标，聚焦后铺满顶栏。
- 引导组件的文档演示此前没有放引导本身，「开始引导」点了没反应；演示补成两步引导。
- 构建产物里 14 个组件页在浏览器控制台报水合不一致（默认外观下同样出现）。除组件侧的三处修正外，文档演示里依赖当前时间、依赖浏览器状态或把块级组件包在段落里的写法已逐个改掉；116 页现在是 0 条告警。
- 文档站第二轮与三轮反馈清理与演示修复：移除已废弃的 `List` 文档页及 7 个对话旧路径跳转桩；清理过时 API 写法并全站同步新 API（`Pagination`、`Checkbox`、`Link`/`Text`/`StatusTag`、`Tree`/`TreeSelect`、`VirtualList`、`Icon`、`StatCard`、`FloatButton`、`TablePage` 等）；修复 `Loading` / `Slider` / `Carousel` / `Backtop` / `Affix` / `Anchor` / `PageHeader` / `TablePage` 演示问题。
- 测试：全量 2717 项通过（158 个文件），补齐组件契约、工作台、菜单抽屉、移动端底部面板与文档站版本守卫回归用例。

## [business-ui 0.14.2] — 2026-12-06

### @wil-works/evoke-business-ui — 折叠菜单图标偏轴、文字残留（patch）

折叠（`collapse`）状态下两处长期缺陷，根因各自独立：

- **图标不居中**：定位按「图标 20px」估算 `padding-left`。eb-icon 默认 16px，
  实际中心偏左 2px；宿主传 18/20 时偏差随尺寸变化。改为
  `padding-left: calc((100% - var(--eb-menu-item-icon-size)) / 2)`——宽度取容器实时
  宽度（64 / 80 / 自定义都对），图标宽由组件实测写入该变量（`ResizeObserver` 跟随
  size 变更，SSR 回落 16px）。不用 `justify-content: center`：该属性切换是瞬时的，
  实测折叠第一帧图标会从 x=16 直接跳到中轴（224px 栏约 88px 位移）；`padding` 可
  过渡，收起全程图标与中轴漂移 ≤0.01px。
- **文字移除不干净**：收缩规则只作用于 `> span`，而 `<eb-menu-item>收件箱</eb-menu-item>`
  与 `<eb-sub-menu title="…">` 渲染的是裸文本节点，CSS 选不中、也不参与过渡，折叠后
  只能被容器 `overflow: hidden` 硬裁（残余「收」字）。渲染期统一把非空白文本（含
  `v-for` 的 Fragment）包成 `<span>`，三种写法行为一致。

附带：`EbAppLayout` 折叠态同步清除侧栏 10px 左右内缩（否则 64px 栏内图标再偏 10px），
logo 与底部收起按钮一并落到同一中轴；折叠态隐藏 `EbMenuItemGroup` 标题。

**文档**：`components/menu` 折叠章节重写（居中算法、文案无需手包 span），示例改为
图标 + 文案的真实用法。
**测试**：Menu 文本归一化结构回归 2 项。

## [business-ui 0.14.1 / evoke-ui 0.13.1] — 2026-12-01

### @wil-works/evoke-business-ui — 激活项不响应 hover（patch）

默认 → hover → 激活/选中是三层递进，不再互相取反：激活/选中项不接受指针 hover 的
底色与字色改写。落地四处：

- **EbSegmented**：选中项此前被 hover 灰底盖住白色滑块，唯一的选中标识消失；
  hover 排除 `.is-selected` / `.is-disabled`。
- **EbTimeSelect**：当前项 hover 不再叠加 `#f9fafb` 底色，主色 + 700 保留。
- **EbMenu**：纵向菜单激活项与激活分支标题不再叠加 hover 底；横向菜单原本就透明。
- **EbSelect**：指针悬浮已选项不再补 `is-hovering`；键盘高亮（`hoveringOption`）保留，
  键盘用户仍有位置提示。

`hover` 排除条件用 `:where()` 包裹，选择器权重不变：宿主自定义 hover 底色
（如侧栏 `--eb-sidebar-hover-bg`）仍按原优先级生效。
明确例外：Select 的键盘高亮、Cascader 的 `in-active-path`（由 hover 驱动展开子树，
是导航路径而非持久选中态）。

**文档**：`guide/design` 新增「交互状态」一节。
**测试**：Segmented 2 项、TimeSelect/Menu 契约 2 项、Select 指针/键盘分离 1 项。

### @wil-works/evoke-ui — 激活项不响应 hover（patch）

- **EvSelect**：hover 排除 `.is-selected`，已选项保持主色与对勾；键盘 `.is-active`
  高亮规则不动。
- **EvAiPromptBox**：当前模型项 hover 不再叠加底色。
- **EvTabs** 原本已是 `:hover:not(.is-active):not(.is-disabled)`，本次未动。

**测试**：Select / AiPromptBox 契约 2 项。

## [business-ui 0.14.0] — 2026-11-30

### @wil-works/evoke-business-ui — 暗色模式记忆与系统跟随（minor）

**useDarkMode 记住选择，未选择时跟随系统（feat）**
原来只切 `html.dark`：既没有 `localStorage`，也不读 `prefers-color-scheme`——顶栏切深色后刷新
回到浅色；系统深色用户首屏仍是浅色（Chromium 实测：切换后存储为空，`reload()` 后 `html.dark`
消失）。初始值改为「`localStorage` 记忆（`storageKey`，默认 `eb-theme`）→ 宿主预置的
`html.dark` → 系统偏好 → 浅色」；`toggleDark` / `setDark` 视为显式选择，写入记忆并停止跟随
系统；从未选择时监听 `matchMedia('change')` 实时跟随。新增
`useDarkMode({ storageKey, followSystem })`（`storageKey: null` 关闭落盘）与 `initDarkMode()`
（挂载前应用）。外部脚本改 `html.dark` 仍会同步内部状态，依赖方现有的内联引导脚本可平滑过渡。
文档：`guide/theming`、`utils/hooks` 补默认键、优先级与选项。

**文档站暗色开关状态同步（docs）**
business / ui / charts 三站的自绘开关刷新后图标与实际主题脱节，系统深色用户还会被强行拉回
浅色：改为无记忆时保留引导脚本按系统偏好定下的 class，图标状态一律以实际 `html.dark` 为准。

## [business-ui 0.13.0] — 2026-11-28

### @wil-works/evoke-business-ui — GateDock 消费方反馈批（minor）

**tabs 选中条跟随标签内容（fix）**
`.eb-tabs__nav` 是块级 flex，宽度恒等于容器：标签文字变宽只改 `scrollWidth`，
只观察 nav 的 ResizeObserver 永远不触发，选中条停在挂载时量出的位置（1280×800 实测：
标签 68→87px，选中条仍 68px）。改为逐项观察 `.eb-tabs__item`，同一帧内合并重算
`updateScrollable` + `updateActiveBar`——内容撑到溢出时也能及时进入横向滚动；
`updateActiveBar` 进 `defineExpose`，留给数据到达后的应急手动对齐。

**v-permission 默认改为隐藏（fix，行为变更）**
原来无权限直接 `removeChild(el)`，把 Vue 的插入锚点拿走了：同父级有 `v-if` 兄弟节点时，
下一次更新抛 `NotFoundError: Failed to execute 'insertBefore' on 'Node'`（jsdom 复现
`DOMException: The child can not be found in the parent`）。默认模式改为 `hide`
（`display: none` + `is-permission-hidden`，节点保留），`mode: 'remove'` 保留给确知
旁边没有条件渲染兄弟节点的场景。顺带修两处同文件缺陷：指令钩子里 `inject` 拿不到
ConfigProvider（控制台告警、provider 的 `permissions` 实际不生效，改为模块级权限镜像，
`usePermission` 与指令共用同一份判定）；`binding` 只在挂载时读一次，动态权限码
（`v-permission="cond ? 'a' : 'b'"`）改了不重算（补 `updated` 钩子换引用）。
隐藏而非移除还有一个收益：权限热更新从不可逆变成可恢复。

**dialog 长内容不再把 footer 顶出视口（fix）**
`.eb-dialog` 没有 max-height、`.eb-dialog__body` 不滚动，内容超高时是整层遮罩被撑长：
800px 视口里 footer 落在 2024px，首屏看不到确定/取消。改为三段式弹性布局——
`overlay-dialog` 高度确定 → dialog `max-height` 扣掉 `--eb-dialog-margin-top` 与下边距 →
body `flex: 1 + min-height: 0 + overflow-y: auto`，header / footer 不参与滚动；
同一用例 footer 落回 697px。`top` prop 同步写入 `--eb-dialog-margin-top`，
max-height 的扣减与实际外边距一致；`is-fullscreen` 显式 `max-height: none` 不受影响。

**formatRelativeTime 支持将来时间（fix）**
差值为负显示「N 后」，跨天改用日历日差判断昨天/明天。原来「不足 48 小时就算昨天」，
把 47 小时前写成「昨天 13:00」、把 25 小时后的时间也写成「昨天」。24 小时内仍按小时
（与过去侧对称：明天 09:00 说「21 小时后」）。

**tabs 补全 APG tab pattern（feat，行为变更）**
`role="tablist"` + `aria-orientation`、tab ↔ panel 的 `aria-controls` / `aria-labelledby`
id 关联、装饰性选中条 `role="presentation"`、禁用项 `aria-disabled`；`tabindex` 改为
roving（只有激活项是 0，其余 -1，方向键 / Home / End 负责移动），补 Space 激活。
Tab 键不再逐个穿过所有标签——这是 APG 的标准行为，键盘重度用户需要知道。

**select 受控契约写进文档（docs）**
select 是纯受控组件：显示值全部由 `modelValue` 派生，没有内部副本。只写 `:model-value`
而不接手 `update:model-value` 时，界面会停在旧值——这是设计而非缺陷。补文档与回归测试锁住，
避免下一次再从「加个内部显示值」的方向改出双源。

## [项目调整] — 2026-10-01

**@wil-works/evoke-tools-ui 自仓库移除**：该项目经验证未达预期，整体撤出 monorepo
（包、docs-tools 文档站、工作台示例、视觉基线与相关脚本/CI 一并移除）。npm 上的历史
版本（0.1.0 → 1.4.1）由维护者手动 unpublish，安装过旧版本的项目请迁移出 Et* 组件。
底座中为此项目加的能力不受影响：business-ui Splitter 的 resize 来源标记
（`source: 'user' | 'system'`）仍是公共契约，见 business-ui 0.12.0 条目。

## [business-ui 0.12.0] — 2026-10-11

### @wil-works/evoke-business-ui — Splitter 的 resize 事件附来源标记（minor）

`resize` 载荷从「占比数组」扩为 `[占比数组, { source }]`：`source: 'user'`（拖拽/键盘/
折叠，用户意图）与 `'system'`（挂载初始化、容器 ResizeObserver 重分摊——合成值）。
首参不变，既有消费方无需改动；需要把尺寸写回持久化的消费方**必须过滤 `system`**：
慢加载下容器尺寸未定，回写合成 resize 会把当时的量测固化成声明尺寸写坏布局
（此前的消费方 EtDock 即中招，该包已随 tools-ui 移除，见「项目调整」条目）。

### @wil-works/evoke-business-ui — 菜单收起时图标漂移修复（fix）

折叠动画期间菜单图标被残余文字宽度推着漂移、动画末尾才落位：折叠态宽度写死 64px
是瞬时值，外层侧栏还在 0.45s 过渡中，菜单先到位、两者不同步——改 `width: 100%`
让菜单跟随侧栏的 transition 一起到位；菜单项 `justify-content: center` 不参与过渡
而文字 span 在收缩——改 `flex-start` + 固定 `padding-left`（折叠宽减图标宽的一半），
图标全程不动。

## [evoke-chat 0.5.1] — 2026-10-09

### @wil-works/evoke-chat — 阶段轨迹留作事后证据（keepProgressLog）+ 自研 RAG 后端示例

- **新增**：`keepProgressLog`——`useChatEngine({ keepProgressLog: true })` 收尾（完成 / 中断 / 出错）后保留 `progressLog` 轨迹，时间线折叠钮在答案出来后仍可回看；`clearProgress(id, { keepLog })` 单次显式覆盖。默认行为一字不变，要事后审计的宿主显式开口
- **新增**：`examples/ebui-example-ai` 的 RagBackend 页 + `cumulus-transport.js`——同一套 `EbAiConsole` 换自研后端 SSE（`POST /v1/qa/stream`），演示阶段进度走时间线、入参分片流式、收尾行内引用锚点联动来源面板
- 来自 PR #1（已拆除与 0.5.0 `model`/`provider` 透传重复的 setModel 块）；测试 681 项全绿，AI 契约同步

## [evoke-chat 0.5.0] — 2026-10-09

### @wil-works/evoke-chat — 服务端事件流对接补强

- **新增**：`parts` 消息模型（正文与工具按到达顺序交错渲染）、工具入参流式（`appendToolCallArgs`，长参数 JSON 分片逐片可见）、行内引用锚点（`anchorSource`）、流水线时间线 `progressLog`（`appendProgress` / `clearProgress`）
- **新增**：工具结果非文本默认渲染（`resultType`：image / file）、模型归属（`model` / `provider` 透传并显示在底部读数行）、`ChatThreads` 的 `timeFormat` 时间格式化转义口
- **事件契约新增**：`tool/args`、`assistant/progress-log`、`tool/result.resultType`、`assistant/message.model/provider`；测试 677 项全绿，文档站补三组 demo

## [evoke-chat 0.4.1] — 2026-10-01

### @wil-works/evoke-chat — 来源与宿主长串溢出清扫（patch）

宿主给的长串——无 title 的 citation 回退显示整段 URL、长域名、无连字符的长 token——
在多处容器里画出边框：CSS 里域名点号与无空格 token 不提供换行点，容器一窄文本就横向
溢出。全包 39 个组件按同一透镜过完，实锤六处收口；其余容器（20 处省略号截断、markdown
正文 `word-break` 与代码块横滚、terminal/diff 的设计性横滚）逐一核对均安全。

**修复**

- **ChatSources**：标题/元信息/摘要三行统一放开 `overflow-wrap: anywhere`。元信息行
  此前零溢出处理，长域名直接撑破卡片；标题/摘要遇不可断串被水平硬剪且无省略号。
  实测长 URL 标题越界 73px、长摘要 603px 全部归零，窄容器下收缩链路恢复。
- **ChatCommandMenu**：候选项 label 去掉 `flex-shrink: 0`，改 `min-width: 0` + 省略，
  长命令名不再把行撑出菜单（420px 菜单实测越界 78px → 0），描述列共存时按比例让位；
  label 补 `title` 提示，悬停可看全名。
- **ChatQuestion 选项 / ChatPlan 步骤 / ChatFeedback 原因标签**：宿主文案容器各放开
  `overflow-wrap: anywhere`，长串就地折行（300px/240px 窄容器实测越界 255/240px → 0）。

## [evoke-chat 0.4.0] — 2026-09-28

### @wil-works/evoke-chat — 真实接入反馈批：接通防线 + 取消信号 + 扩展钩子（0.4.0，minor）

首批真实项目接入 expose 的问题全数收口：两个 P0 静默故障、两个 P1 结构性缺口、四个 P2 小项。

**修复（P0）**

- **`useChatSession` 的静默断链**：`transport.open` 未被调用时，走事件出口的标准事件
  （delta 增量、`turn/end` 收尾）会全部蒸发，而引擎直改路径照常工作——症状是页面永远
  "思考中"，排查成本极高。现在首次 `submit` 会自动补开并 `console.warn` 一声；
  显式 `open()` 仍是正式接法（快照装载与重连语义都在那里）。
- **`readSseFrames` 接受 `{ signal }`**：此前拿走 reader 却不接取消信号，宿主 abort 后
  挂起中的 `reader.read()` 无法解除（挂起测试的元凶）。现在 abort 经 `reader.cancel()`
  解除阻塞、迭代安静收尾，读到一半的残帧按丢弃处理，监听器与锁都会释放；
  `createChatTransport` 的中断已接进解析层——abort 先解除挂起的 read，再统一补
  `turn/end(aborted)`。三个 Web 流语义（getReader 即锁定 / clone 须在锁定前 / tee 双分支
  都要 cancel）在模块头注释里写明，不再由消费方踩。

**新增（P1 + P2）**

- `createChatTransport` 新增 `onExtension({ event, data, json })`：标准协议之外的载荷
  （RAG 引用、进度、运行卡）有了拦截口——返回 `true` 表示本帧已被扩展消费、跳过标准映射，
  不返回则照常走 adapter。`provider` 也接受自定义 adapter 对象（实现
  `createState` / `buildRequest` / `headersOf` / `frameToEvents` / `finalize` 契约），
  自研后端不再需要复制整条 fetch/abort 管线。
- `useChatSession` 代际守卫与 `dispose()`：每次 `open()` 进新代，transport 拿到的
  `onEvent` 记住自己那代——切会话（再 `open()`）后，在途轮的迟到事件就地丢弃，
  不再经 `ensureMessage` 在新视图里复活幽灵消息；`open()` 同时清空乐观气泡 / 审批 /
  提问等瞬态（新视图从干净状态开始）。`dispose()` 幂等停用（事件停折、submit 拒发、
  `transport.close` 通知），再 `open()` 可复活；组件卸载自动调用。内置 transport 的
  每轮事件出口在 `send` 开始时固定，与代际守卫配合闭环。
- 结构化进度一等通道：事件契约新增瞬时事件 `assistant/progress`
  （`{ messageId, label, detail?, elapsedMs?, percent? }`），折叠进 `engine.setProgress`
  → `message.progress`；`EbChatMessage` 在思考块下方渲染一行阶段读数（阶段名 + 细节/耗时，
  收尾态自动清空）。阶段进度不必再字符串化进 think 文本。
- `EbChatSources` 条目新增 `status` 字段：宿主的定位状态说明（如「未定位」）与域名同行
  展示，不必再拼进 `title`。
- `EbChatUsage` 用量新增 `segments: [{ label, tokens }]`：宿主自定义的分段记账
  （如按阶段的 stages_tokens）进披露行，跟在标准分项后面；多条汇总按 `label` 合并累加；
  只有 segments 也判定有数据。segments 是细分、不计入总量。
- 打包：exports map 去掉 `"./*"` 通配，40 个组件子路径逐条显式登记——通配会 advertise
  不存在的子路径（如 `adapters/createChatTransport`），import 到不存在的文件才报错；
  显式登记后未登记路径直接 `ERR_PACKAGE_PATH_NOT_EXPORTED`。exports ↔ 入口清单的一致性
  由 `check-artifacts`（构建链）与 `exports.test.js` 双重守卫。

**测试**：新增 12 条（signal 取消与锁释放、挂起流 cancel 收尾、onExtension 认领/透传、
自定义 adapter 接入、自动补开告警、代际守卫双代隔离、dispose 幂等与复活、progress 折叠
与收尾清空、segments 合并、status 元信息行、进度条渲染门控）。

## [tools-ui 1.4.1] — 2026-09-27

### @wil-works/evoke-tools-ui — 修死订阅：`palette = {}` 的「只订阅不落值」模式此前一次都不触发

- **缺陷**：`observeThemeChanges` 的去重签名只由**解析结果的值**拼成，而 `last` 初值是空串——
  传空登记表时签名恒为 `''`，`signature === last` 永远成立，于是**连挂载首值都不发**。
  后果：`--ot-*` 权威在产品层（画布色由产品 CSS 定义、不希望框架覆写）的消费方，
  没有任何办法用本件拿主题信号，只能继续自写 `MutationObserver`。
- **修法**：签名改为 `class | data-theme | data-density | 解析结果值`，`last` 初值改 `null`
  （保证挂载必发一次）。**签名不含 `style`**：本件写回的行内 `--ot-*` 只改 style 属性，
  含它就会自激循环——这条由「写值自身也触发订阅但不自激」用例守着。
- **行为变化（加法式，不会让任何既有消费者少收通知）**：纯切档（色值不变、只有
  `data-density` / `class` 变）现在会重发一次并重写同值。1.4.0 的 `@change` JSDoc 承诺的
  「挂载即发首值」到本版才在所有登记表形态下为真。
- 测试：`theme-palette.test.js` 原「订阅」用例自己注释里写着"简化：不真驱动 mutation"——
  改成真驱动 `MutationObserver` 回调，逐拍断言发/不发；新增 `palette = {}` 只订阅用例。
  两条契约变更的用例已更新（密度切档从"不该重发"改为"必须重发"）。
- 变异对照：把修复退回旧行为 → 4 条用例红；还原 → 全绿。另修一处测试卫生问题：
  断言失败时未 `unmount` 会把观察器泄漏到下一个用例（表现为"下一条测试莫名变红"），
  已用 `try/finally` 收口。

## [tools-ui 1.4.0] — 2026-09-27

### @wil-works/evoke-tools-ui — 办公整页装配（#tabbar 槽）+ 新三件视觉基线

- **`EtWorkbench` 新增 `#tabbar` 内容页签带槽**（加法式，不改既有槽）：位于主体行与状态栏之间，
  与顶部 `#documents` 上下分工、可同时用——办公整页不必再套 CSS 横带，五条带高度全走令牌
  （标题栏 32 / 工具区 tab 26 + 组行 72 / 公式栏 26 / 页签 26 / 状态栏 24）。
  槽位契约（`src/slots.js`）与 G10 门同步：命名槽 28 → 29。
- **示例工程新增「办公装配」视图**（`view=toolbar 切换`）：五条带 + 公式栏 + 画布宿主 + 表页签（9 张表）+
  状态栏，作为 v1.4 办公三件的视觉基线载体；示例样式补画布位拉伸（宿主吃满，滚动才有量）。
- **视觉回归补 8 条**（`visual/tools.spec.mjs`，28 → 36）：
  - 基线 5 条：办公装配（默认 / 暗色 / 紧凑）、公式栏键盘聚焦的中性焦点环、表页签溢出态；
  - 不变量 3 条：办公 chrome 预算（横带高度与令牌逐项一致）、画布宿主（可滚动 / 浮层不随滚动 /
    滚动量上报状态栏）、公式栏（引用位跟随选区 / 回车提交 / Esc 收敛）、表页签（窄屏溢出收进「更多」、
    收起项 `aria-hidden` 且不占 Tab 序列、当前表永远可见）。
  - 示例控件条因新增视图变宽 → 5 条既有工作台基线按规程重录（mac；Linux 由 CI 作业录）。
- **旗舰案例**改用 `#tabbar` 槽（去掉横带包装 CSS），与文档配方一致。
- 组件页与组合契约页同步：`EtWorkbench` Slots 增 `#tabbar` + 办公整页装配示例；配方表拆成
  「办公整页（五条带）」与「只拼横带（办公皮肤）」。
- **布局契约修两处**（写办公单画布页时暴露，均为真缺陷）：
  - `normalizeLayout` 现在把**显式 `docks: []`** 当合法形态（只有画布的工作台，之后可 `addDock` 长出停靠）；
    只有"给了 dock 条目却一个都不合法"才判损坏走 fallback。此前 `createLayoutTree({ docks: [] })` 直接抛
    `布局没有任何可用 dock`，与 Workbench 文档「空树 = 只有画布的工作台」自相矛盾。
  - `loadLayout` 新增 `empty` 标记（没有持久化档 ≠ 坏档）；`EtWorkbench` 挂载读回遇 `empty` **不再用
    `defaultLayout` 覆盖传入的 `layout`**——此前首次打开时产品的初始布局会被自己的默认布局顶掉
    （传"只有画布"的树、默认布局带 dock 的消费方必中），回归用例已锁。

### @wil-works/evoke-tools-ui — 首次真实消费撞出的两处缺口（@change / 状态栏活区）

- **`EtThemeBridge` 新增 `@change`**：M3 交付物 4 写的是"提供订阅机制与暗色联动"，但组件只内部
  订阅、不对外发信号——画布产品（读 `--ot-*` 后还要 `renderer.setTheme`）拿不到"令牌变了"，
  只能自写 `MutationObserver`。现在挂载即发首值、随主题/密度变化再发（按解析结果签名去重，
  值没变不重复发、写值不自激）。加法式变更，不动既有 props/slots。
- **`EtStatusBar` 条目 `value` 与内置缩放显示挂 `aria-live="polite"`**：首个真实消费者原本自写的
  读数带就有 polite 活区，迁到本件会把读屏播报降级；`label` 不是活区（静态名重复播报是噪声）。
- 版本口径：`@change` 属加法式 API 面 → 本条按 **minor** 记，未发布的 1.3.0 / 1.3.1 记录并入本版。

### docs-tools — 组件页六面改由源码现算 + 活体 demo 与三档密度 + G11 覆盖门

- **组件页不再手抄 API**（计划 02 §四的「props / events / slots / 可访问名 / 键盘行为 / 密度表现」
  六面此前 36 页逐页手写，改一版重抄一遍，且漏抄的页会静默说谎）：
  新增 `docs-tools/.vitepress/component-api.mjs`——vite 虚拟模块 `virtual:component-api`
  **每次请求现算**（不落地生成物，杜绝"忘了重新生成"），数据全部取自既有单一来源：
  SFC 的 `defineProps`（含 prop 上的 JSDoc）/ `defineEmits` / `defineExpose`、`src/slots.js` 槽位契约、
  `src/taxonomy.js` 分类表、件内 `style.css` 实际引用的令牌、模板里的 `aria-*`/`role` 与按键判定；
  事件**载荷从 `emit()` 调用点读出**（`tab-strip.change → tab.id`），不靠手写。
  主题件 `<CompApi id="…" />` 渲染六面，36 页全部接上，手写 API 段清零。
- **说明回灌源码**：迁移脚本先把页里已有、源码却缺注释的 prop/事件说明插回 SFC（约 55 处），
  随后补齐全部缺口（props 129 / 事件 77 / 暴露 8，共 214 条成员说明，零「未写」）。
  **prop 注释会随 vue-tsc 进 `.d.ts`**（TS 消费方悬停即得），事件与暴露注释 vue-tsc 不透传，
  只服务文档站与读源码——不是"一处注释三处生效"，别按那个预期验收。
- **三档密度对照**：`DemoBlock` 加 `densities`，用 `[data-density]` 属性选择器把同一演示在
  紧凑 24 / 默认 32 / 宽松 40 三带并排渲染（不动全站根属性），13 页已用。
- **活体 demo 12 → 28 页**：办公三件（公式栏引用位随选区 + Enter 提交回执 / 表页签切换与新增 /
  画布宿主滚动·浮层·焦点读数）、壳族（标题栏 Web↔桌面宿主切换、面板折叠·最大化·关闭、分隔器
  键盘 resize 实测回传百分比）、输入与反馈族若干。8 页确属无可视形态的登记进 `DEMO_NA` 并写明理由。
- **G11 文档覆盖门**（`docs-tools/scripts/check-docs-coverage.mjs`，已挂 `docs:build` 与根
  `docs-tools:check`）：逐页核 ①有页 ②有 `<CompApi>` ③不得残留手写 API 段（防回潮）
  ④有活体 demo 或在 `DEMO_NA` 写明理由
  ⑤每个 prop / 事件 / 暴露方法都有源码注释（与文档页读同一份现算数据，缺一条即红）
  ——「还剩哪些内容」从此由 CI 维护，不再每次人工盘点；两条断言各做过一次变异对照（撤 `<CompApi>`
  即红、删一条 prop 注释即红）。
- **文档站自检进 CI**（`visual/docs.spec.mjs`，36 例，`--project=docs-tools`）：逐页守无 console
  报错、演示区非空、页内不出现 `NaN` 读数；变异对照已验（撤掉一页 `<CompApi>` 即红）。
- **修两处文档说谎**：`guide/design.md` 的「`EtSplitter` 键盘 resize 未做」改为 1.2.0 已交付并指向
  键位与 aria 取值；markdown 表格样式规则 `:not([class*='eb-'])`（两条选择器重复且挡不住组件自带表格）
  收紧为 `table:not([class])`，组件表格不再被撑出空档。


### @wil-works/evoke-tools-ui — office 办公基本件三件 + 槽位组合契约

- **office 层补三件**（子路径 `./office`，入口 33 → **36**：common 29 + office 7）：
  - `EtFormulaBar` 公式栏：引用位 / 编辑区 / 动作位三槽，高度钉 `--et-chrome-auxbar-height`；
    Enter 提交（发**当前编辑值**，不依赖父级回写）、Esc 收敛、Shift+Enter 与组字期间放行；只读态不提交；
  - `EtSheetTabs` 工作表标签：底带表页签（当前页白底 + 强调条），roving 漫游、右键钩子、加号、
    `#tab` 自定义渲染；溢出复用 `planOverflow` 纯函数，全条目常驻 DOM（焦点不因重排丢失）；
  - `EtSheetCanvasHost` 画布宿主：滚动视口 + 不随滚动的浮层位 + `resize`/`scroll` 契约 + 焦点进出事件 +
    `scrollTo()`；不认识单元格，格子怎么画归产品。
- **办公皮肤** `src/office/styles/office.css`：`.et-office-bands` 横带序列（顶带 → 弹性画布位 → 底带），
  只消费 `--et-*`，不定义办公语义色（回流禁令照旧）。
- **槽位组合契约**：新增单一来源 `src/slots.js`（谁开了哪些槽 / 吃什么 / 作用域 / 无槽原因），
  文档站新增[组合契约页](/guide/composition)（现场多槽装配样板 + 五条配方 + 全量清单）；
  新增 **G10 槽位门**（`scripts/check-slots.mjs`，已挂 build）：契约 ↔ SFC **双向核对**——
  代码删槽、改名、文档漏记、无槽件声明与实现不符都会失败；`test/slots.test.js` 7 条同守。
- **文档站**：36 件组件页 + 三件新组件页（Props / Emits / Slots / 暴露）；指南加「组合契约」；
  两层概览页、侧栏与站内搜索随分类表自动更新；旗舰案例「电子表格工作台」改用真件装配
  （公式栏 + 画布宿主 + 表页签 + 办公皮肤横带），引用位跟随选区、提交回执、表切换、滚动量全部实测通过。
- **G8 发布门**改读分类表（不再写死 L1–L4），按「组件入口 36 件 / common 29 / office 7」核对 DESIGN.md 宣称。

### @wil-works/evoke-tools-ui — 「中性工具壳」风格体系（随两层重构同版）

- **气质锚定调**：一间安静的仪器房——chrome 近无色，彩色只给状态与内容。三条纪律写进令牌与门禁：
  chrome 近无色 / 描边优先于阴影 / 聚焦不靠品牌色。
- **焦点环不跟随品牌色**（`--et-focus-ring-color`）：改高对比中性色（亮色黑、暗色白，`dark.css`
  重映射），offset **1px → 0**；新增**双色环** `--et-focus-ring-dual`（内 1px + 外 1px 中性双色）
  供浮层与画布用——主色环在彩色内容与深底上看不见。`forced-colors` 下改用系统 `Highlight`。
- **选中态底色去品牌化**：`--et-state-selected-bg` 从主色浅底改中性 fill（亮 `fill-color` /
  暗 `fill-color-dark`），主色只落在文字与图标（`--et-state-selected-fg`）——"彩色留给数据"。
- **圆角阶梯 2/4/8/12**：`--et-radius-lg` 6→8，新增 `--et-radius-xl` 12；`--et-menu-radius`
  2→8（浮层档），ScreenTip / Tooltip / Toast / Banner → 8，对话框面 → 12；工具钮按 Fluent 规则
  分档（<32px 小钮 2、大钮 4，新增 `--et-toolbtn-radius-large`）。
- **阴影只给浮层**：新增三档固定映射 `--et-shadow-pop` / `--et-shadow-callout` /
  `--et-shadow-dialog`（引底座 `--eb-shadow-2/3/5`），chrome 内部一律 1px 描边。
- **动效三档**：新增 `--et-duration-hover/pop/collapse` = 100/150/200ms 与
  `--et-ease-decelerate/accelerate`；`--et-duration-fast/base/slow` 指向这三档（原为底座 0.1/0.2/0.3s）。
- **门禁**：`check-token-rule.mjs` 新增规则 ⑨⑩⑪（chrome 与工具钮表面禁引主色/语义色 · 焦点环必须是
  中性色 · 选中态底色禁主色浅底）；`check-density.mjs` 增设「风格基线」断言表（焦点环 / 圆角阶梯 /
  动效三档）。文档站新增[风格体系页](/guide/style)（含现场样板与可判定验收清单），设计规范页同步。
- 视觉基线：本次令牌改动在 `visual/tools.spec.mjs` 的 28 条基线上**未超容差**（重录后文件无变化），
  Linux 基线无需重录。

### @wil-works/evoke-tools-ui — 两层重构：common-tools + office-tools

- **组件分两层**（同包子路径，不新增包、不破坏既有 import）：
  `@wil-works/evoke-tools-ui/common`（29 件：基准件 / 通用壳 / 命令面 / 面板 / 反馈 / 输入，
  **不含办公语义**，任何工具形态都能用）与 `@wil-works/evoke-tools-ui/office`（4 件：功能区
  `ribbon-bar` / 溢出菜单 / 「文件」后台页 / 画布调色板桥，只在办公形态成立）。
  根入口 `.` 仍是全量 33 件，行为不变。
- **分类从 L1–L4 改为「两层 × 用途分类 × 粒度」**：一级按工具用途（壳 / 工具区 / 命令 /
  面板 / 反馈 / 输入 / 基础），二级标原子件 / 功能块 / 契约。判定办公归属的唯一用词表与
  G1 令牌门同源（`cell` / `sheet` / `formula` / `canvas-grid` / `spreadsheet` / `--ot-*`）。
- **分类单一来源 `src/taxonomy.js`**（id / zh / layer / category / granularity / summary）：
  包入口的 imports、组件注册表与导出表按它重排；文档站侧栏、两层概览页与站内搜索**直接
  从它派生**（不再手工维护分类）。新增 **G9 分类门**（`scripts/check-taxonomy.mjs`，已挂
  build）与 7 条 `test/taxonomy.test.js`：三层视图（入口表 / common / office）与 taxonomy
  必须逐项一致，office 层是显式白名单清单。
- **文档站**：新增 `/common/` 与 `/office/` 两个概览页（按分类列件、带粒度标签与摘要）、
  顶栏加「通用 / 办公」入口、侧栏改为「层标题 + 用途分类分组」，首页数据带与分区速览同步；
  设计规范页补「两层与用途分类」段（含依赖方向与判定表）。
- `plans/tools-ui/05` 重写为《两层与用途分类》（含旧 L1–L4 → 新分类映射表，供源码里的
  历史里程碑引用对照）；包 README 补两层说明、子路径导出表与 G9 门。

## [docs-tools 案例区] — 2026-09-27

### 文档站（tools）— 新增「案例」分区：8 个可运行的完整装配

- **分区与导航**：新增 `/examples/`（案例总览 + 8 个案例页），顶栏加「案例」入口、
  侧栏为案例目录、站内搜索索引纳入案例；首页 hero 次按钮与横幅 CTA 改指案例，
  分区速览首格换成案例入口。对齐 charts 站（9 案例）与 business 站（示例中心）的分区形态。
- **案例 = 真装配，不是截图**：每页 `examples/cases/*.vue` 是 460px 舞台里的完整
  `et-*` 装配（`EtWorkbench` 区域槽 + 停靠树 + 文档标签 + 功能区 + 状态栏 + 右键/命令面板），
  经 `<DocExample>` 内嵌可运行，右上「查看源码」给出整份实现。8 个案例：
  电子表格工作台 / 日志分析器 / 数据库查询台 / 文件资源管理器 / 代码编辑器 /
  运维监控台 / 邮件工作台 / 设置中心（Backstage）。
- **案例都带真交互**：点选与方向键移动选区（状态栏实时求和）、级别过滤（命中数联动）、
  ⌘K 命令面板、右键菜单、停靠折叠与持久化、Backstage 全屏设置——交互契约与组件页同源，
  不另起一套演示口径。
- 新增案例页时同步 `theme/meta.js` 的 `EXAMPLES_NAV`（侧栏与搜索同源）；写法见
  [docs-tools/README.md](docs-tools/README.md)「站点分区」。

## [docs-tools 站点重做] — 2026-09-27

### 文档站（tools）— 整站对齐 business / charts 家族外壳

- **外壳与两站同构**：`TdLayout` 从 business 站 `DocLayout` 移植（`bd-` → `td-`），
  **不再 spread VitePress 默认主题**——警示横幅、顶栏（logo + 版本 + 图标导航 + 官方库下拉 +
  搜索 + npm 图标钮 + 暗色）、侧栏分组、正文排版、代码块、演示块与 API 表全部自备，
  与 business / charts 三站同一套语法与令牌（#175DFF 主色 / 顶栏 60px / 侧栏 240px /
  12px 卡圆角 / 同一套间距与字号档）。
- **首页改为家族语法**：居中 hero（徽标 + 大标题 + 数据带）→ 六张圆底图标特性卡 →
  peer 姊妹块 → 全宽渐变横幅 → 六格分区速览 → 30 秒上手。tools 独有的一段「实物台」
  （真 EtRibbonBar，命令表驱动）按家族盒式语言保留在 hero 之后。
- **导航数据化**：`meta.js` 重写为 `GUIDE_NAV`（指南 + 契约）/ `COMPONENT_NAV`
  （L1–L4 + 图标机制，中文主文本 + 英文后缀）/ `ALL_PAGES` 搜索索引；
  组件页侧栏带筛选框，窄屏抽屉承载主导航 + 官方库三个外链。
- **顺带修掉的两处**：脱离默认主题后代码块复制钮（此前 `position: static` 零尺寸、
  看得见代码看不见钮）由自写样式 + 事件委托接管；窄屏抽屉（此前只有菜单钮、没有抽屉 CSS，
  侧栏常驻把内容挤成 150px）随家族响应式段一并到位。
- `config.mts` 去掉从未生效的 VitePress `sidebar` 配置（自定义外壳自渲染导航），
  版本展示点仍由 `themeConfig.toolsVersion` 构建期读包。

## [evoke-chat 0.3.1] — 2026-09-26

### @wil-works/evoke-chat — 底部读数显隐口径修正（0.3.1，patch）

- **底部读数整组随悬浮显隐**：时间 / 耗时 / tokens 用量与动作条统一走
  `.eb-chat-message__reveal`（`opacity` + `pointer-events` 门控）——0.3.0 里耗时与用量是常显，
  与设计口径不符；触屏（`hover: none`）整组常显，键盘 `:focus-within` 同样可见。
- 隐藏态 `pointer-events: none`：堵住"看不见却能点"的隐患。
- opacity 而非 display 门控：隐藏仍占位，悬浮出现不引起任何位移（实测行高与各元素位置两态一致）。

## [evoke-chat 0.3.0] — 2026-09-26

### @wil-works/evoke-chat — 会话编排与读数层（0.3.0，minor）

**新增**

- `EbChatStatusBar`：8 相位状态条（思考/执行/待确认/等回答/排队/重试/压缩/出错），
  形状 + 运动区分状态；空态不渲染；live region 只包状态句，elapsed 走 aria-hidden 兄弟节点。
- 消息排队：`EbChatQueue` 逐条「立即发送 / 取回编辑 / 移出」+ 全部清空；
  引擎 `enqueue / dequeue / clearQueue`、本轮结束自动 flush、`queueable` 门（生成中 Enter 入队而非并发投递）。
- `EbAiConsole`：`input-prepend` 插槽（贴输入台的待发送队列/附件条）、`toolbar-meta` 透传；
  暴露 `setDraft / send / focus`，宿主可编排「取回编辑 / 立即发送」。
- 用量读数：`EbChatUsage` 一行摘要 + 阶梯披露（`disclosure`，为 0 的分项不渲染、无分项不做假按钮）；
  消息底行与时间 / 耗时 / 动作条同处一行——耗时与用量常显、时间与动作条随悬浮淡入（opacity 门控，无位移）。
- 视觉口径：输入类真边框置 0、1px 发丝环写进 box-shadow（focus 主色 1px 环），卡片类同语言；
  输入台 chip 统一 26px / 12px / 全圆 / 无边框，hover 浅底；窄容器（≤560px，容器查询）
  能力项降级为正方形图标、额度只留数值（全文下沉 aria/title）。
- `EbAppLayout`：定高改为可覆盖令牌 `--eb-app-layout-height`（默认 100vh）——
  宿主页面自带顶栏时不再多出一条页面滚动条。

**修复**

- 图片附件预览：`FileReader` 读失败兜底（不给预览、不抛 uncaught），并修掉该路径在
  jsdom 下的偶发 Unhandled Error（CI 曾因此"全绿却 exit 1"）。
- 模型切换菜单：进出场动画改用左下锚点，去掉居中时代的 `translateX(-50%)` 平移。
- 跨包 API 奇偶：`EvAiPromptBox` 同步 `queueable`。

### 其它包

- `evoke-business-ui` 的 `EbAppLayout` 定高令牌改由本版对话家族示例配套使用（同一改动随行发布）。

## [evoke-ui 0.13.0] — 2026-09-26

### @wil-works/evoke-ui — EvSection 默认定宽居中：整页组装规则组件化（0.13.0，breaking）

- **`width` 默认值 `full` → `default`**：不写 `width` 的区块从此定宽居中（1152，随
  `--ev-container-width` 令牌），标题与主体天然同边。**breaking**：依赖「裸 section 通栏」
  的存量页面，宽屏视口下内容将收进容器；要通栏的区块显式 `width="full"`（仅限出血大件，
  见下）。通栏判据从「默认」翻转为「需显式声明并说明理由」，错的写法不再零成本。
- **整页组装规则成文**（section.md 页首规则块 + AGENTS.md 硬规则 + frontend-ui-ux
  skill §4/§5）：① 默认定宽居中；② 通栏仅限出血大件——跑马灯、整宽图表、分屏滚动场景、
  出血大图，且要能说出哪个子元素是出血大件；③ 标题与主体共用同一个容器，禁止只给主体
  内层 `div` 手写 `max-width`（那会让标题通栏、卡片居中，同一区块两条左边界）；④ 宽度只
  来自档位令牌，页面私写像素 `max-width` 一律禁止，比档位更窄的阅读测宽（如描述 560px）
  下沉到组件内部排版；⑤ 要通栏的视觉、要收拢的内容学 EvCta——外层色带通栏、内层容器收内容。
- **官方范例除尘**：文档站此前是规则的反面教材（getting-started 骨架、首页、三个案例页
  全是裸 section，宽度靠页面 CSS 或内层手写 max-width 补）。现在首页与主题的
  `.case-site .ev-section` 补丁删除（与新默认值同源同值，单一真相）；案例页内层私写宽度
  归并档位（960/1040/880 → narrow/default；文字测宽交回 EvArticle 等组件内部）；
  getting-started 骨架加注释说明通栏要显式。
- **容器边界守卫**（visual/ui.spec.mjs，计算样式断言非截图）：首页 + 三个 live 案例 +
  section 文档页，所有 `.ev-section` 计算 `max-width` 必须落在 920/1152/1360 三档；
  每个带标题的区块，标题 / 主体 / 主体首个块级子元素左边缘必须重合——漏定宽与
  「两条左边界」两类回归即红。
- 测试：site.test.js 默认档断言更新（默认挂 `is-width-default`，显式 `full` 不带档位类），
  evoke-ui 30 文件 347 项全过；docs-web SSR 全站构建通过。

## [tools-ui 1.2.1] — 2026-09-26

### @wil-works/evoke-tools-ui — backstage 滚动锁修复（1.2.1）

- **M3 出口条件三的反向回归**：锁滚动原用 `scrollbar-gutter: stable` 预留槽位，
  但该属性在**本来没有滚动条**的页面会凭空造出 ~5px 槽位——覆盖层一开画布就窄
  5px（视觉用例实测抓到：canvas 436 → 431，自己写的门禁抓到了自己的实现）；
- 改为**实测补偿**：开锁前测 `innerWidth - clientWidth`，有滚动条才把缺口写成
  `padding-right`，没有就是 0；卸载连同补偿一起还原；无布局环境（clientWidth=0，
  jsdom/SSR）跳过；
- 回归测试 2 例（无滚动条零补偿 / 有滚动条 15px 且卸载还原）；视觉 backstage
  用例恢复绿；全量 437 单测 + 28 视觉全过。

## [business-ui 0.11.0 / tools-ui 1.2.0] — 2026-09-26

### @wil-works/evoke-business-ui — EbSplitter 拖拽条键盘 resize（0.11.0，增量）

- `EbSplitterPanel` 的拖拽条增加键盘语义：可拖拽时 `role="separator"` + `tabindex=0` +
  `aria-orientation` + `aria-valuenow/min/max`（取前面板）；方向键按 `keyboardStep`
  （新 prop，默认 8px）调整，Home/End 到 min/max；与拖拽共用同一套 min/max 夹角
  （底座新增上下文方法 `keyboardResize`）；组字中不响应。纯增量，不改既有拖拽/折叠语义。

### @wil-works/evoke-tools-ui — 停靠分隔器键盘 resize（1.2.0，还清 M0 计划欠账）

- 计划 05 §三 的欠账项交付：`EtSplitter` 透传底座键盘 resize——拖拽条即 `separator`，
  ←/→（横排）/ ↑/↓（竖排）调尺寸，Home/End 到 min/max，与拖拽同一套夹角；
  `keyboardStep` prop 透传（默认 8px）；组字守卫；
- 设计语言条 4（键盘优先）落地：停靠面板从此可纯键盘调尺寸；
- 测试：底座 4 例（方向键 px 断言 / 竖排轴 / 组字守卫 / 不可拖拽无 separator 语义）+
  tools-ui 3 例；视觉一条（聚焦 dock 分隔器 → ArrowRight → 面板变宽，真键盘全链）。

## [business-ui 0.10.0 / ui 0.12.0] — 2026-09-26

### @wil-works/evoke-business-ui — 语义图标集 438 → 441（0.10.0）

- Remix 语义图标集新增 3 个（**441**），`remix-svg-paths` / `remix-meta` 与
  `generate-remix-icons` 三处同步；
- 文档计数对齐源数据：hero 徽标、图标页正文与图标总览页此前停在 438——
  这正是预检脚本警告的「文档承诺了包里没有的图标」，四年前那次 v0.16.0 踩过同一个坑；
- 新增 `docs-theme-icons` 守卫（7 例）：文档里**写死**的图标计数必须等于生成集实际键数，
  模板与 md 里用到的名字也必须能解析到，防止改名后渲染成空白。

### @wil-works/evoke-ui — 语义图标集 77 → 80（0.12.0）

- 核心集新增 3 个语义名（**80**），`svg-paths` 与生成脚本同步，docs-web 计数跟着走；
- 新增 `docs-web-icons`（4 例）与 `docs-charts-theme-icons`（5 例）两处守卫：
  ui 站与 charts 站的图标计数、以及自绘图形（不许出现 `<svg>` 自绘）都在守；
- 三个站点的「当前版本」展示一并纳入 `docs-site-version` 守卫（9 例）：
  hero 徽标 / `meta.js` / `Layout.vue` / 首页发布通告写错版本即失败——
  此前同一站点两个版本号并存（页头新、hero 旧）没有任何检查能发现。

### 工具链

- `pre-release-check` 的读取顺序改为**暂存区 → HEAD → 工作区**：打 tag 前跑检查，
  看到的就是这次提交要发布的那份内容，而不是上一个提交的。

## [chat 0.2.0] — 2026-09-26

### @wil-works/evoke-chat — 会话层 + 审批/提问接管 + 接入适配层（0.2.0）

- **会话日志层（可修复）**：`createSessionLog` 提供连续 seq、游标只进不退、缺口缓冲与
  `stale-replay` 判定的纯核心；`useChatSession` 把它折进引擎——`open / receive / submit /
  retrySend / stop / respondApproval / respondQuestion` 一把接住，客户端铸 `requestId` 并
  摘除乐观回声（持久与瞬时两条路径同源折叠，未知持久事件判降级）；
- **审批 / 提问接管**：新组件 `EbChatApproval`（Enter 允许一次 / Esc 拒绝）与 `EbChatQuestion`
  （逐题作答、单选互斥、多选累加、自定义、跳过算已作答、Esc 取消整批；单选圈/多选方标记），
  `EbChatbot` / `EbAiConsole` 按 **审批 > 提问 > 输入台** 的优先级接管；示例工作台把
  「审批 → 澄清 → 工具执行」串成一条链，选中的口径写进回答前缀；
- **工具调用树**：`toolCall.subCalls` 递归渲染（自引用组件 + 左侧细轨 + 折叠计数），引擎
  `addSubToolCall` / `findToolCall` 与 `appendToolCallResult` / `completeToolCall` /
  `failToolCall` 全按 id 递归作用到子层，`cancelMessage` 递归中断；深度上限 16 层（两侧都设，
  异常自引用数据不会炸）；
- **上下文占用环**：`EbChatContextMeter` 环 + 百分比（缺 used/capacity 不渲染，75% 警告 /
  90% 危险），点开给「已用 / 窗口」与三段构成；`useChatSession` 由 `context/usage` 驱动；
- **改动汇总卡**：`EbChatChanges` 收尾给「已编辑 N 个文件 +A -R」，先露 4 行、超出折叠，
  二进制/过大只给标记；消息字段 `changes` 由引擎 `setChanges` 与 `workspace/changes` 事件写入；
- **消息接入适配层（新）**：`createChatTransport({ provider: 'openai' | 'anthropic', … })`
  纯映射、零 SDK——SSE 解析（帧跨 chunk 边界 / 多行 data / 心跳 / `[DONE]`）、分片 JSON 工具参数
  按 index 拼完再 parse、用量分段合并、`length`/`max_tokens` 视作截断（保留已产出）、
  中止统一补 `turn/end(aborted)`；两家映射差异与边界（无 follow 流：历史归宿主）写进文档；
- **两道新门**：`check-api-docs`（导出组件的 props/emits 必须出现在文档里，首跑揪出
  `EbChatWebPreview.screenshotAlt` 未记录并补齐 Props 表）、`check-artifacts`（构建后校验
  入口 `.mjs`、类型存根与包根导出齐全，防「有 JS 没类型」的包流出）；
- **流式与中断语义补齐**：`appendContent` 自动转 streaming、`cancelMessage` 标记思考中断与
  工具调用 `cancelled`（不再转圈、拒收迟到增量）、`ChatToolCall` 流式光标与贴底、
  `ChatSender` 双击 Esc 停机、`ChatTerminal` 不折行、错误首行摘要、分组标题「正在执行 N 个步骤」；
- **测试与文档**：对话家族 32 文件 613 例全绿（新增审批 9 / 提问 9 / 会话 15 / 改动 8 / 占用 7 /
  适配 17 / 嵌套工具 5 / Markdown 成本 2）；文档补 4 页（chatbot / chat-subcomponents /
  ai-console / ai-workbench），覆盖 `EbChatApproval`、`EbChatQuestion`、`EbChatContextMeter`、
  `EbChatChanges`、子调用树、会话日志层与「接入 OpenAI / Anthropic」完整示例。

## [tools-ui 1.2.0] — 2026-09-26

### @wil-works/evoke-tools-ui — 停靠分隔器键盘 resize（还清 M0 计划欠账）

- **`EtSplitter` 键盘 resize（计划 05 §三 的欠账项）**：拖拽条即 WAI-ARIA `separator`——
  可拖拽时 `tabindex=0` + `aria-orientation` + `aria-valuenow/min/max`（取前面板）；
  ←/→（横排）或 ↑/↓（竖排）按 `keyboardStep`（默认 8px，prop 可调）移动边界，Home/End 到
  min/max；**与拖拽同一套 min/max 夹角**（共用底座 `keyboardResize`）；组字中不响应
  （输入法合成期键事件不是用户指令）。语义挂在底座 `EbSplitterPanel`（拖拽条由它渲染），
  tools-ui 透传即得；
- **设计语言条 4（键盘优先）落地**：停靠面板从此可纯键盘调尺寸，不再只能鼠标拖拽；
- 测试：底座 4 例（方向键 px 断言 / 竖排轴 / 组字守卫 / 不可拖拽无 separator 语义）+
  tools-ui 3 例（族内直通 / keyboardStep 透传 / 组字守卫）；视觉一条（聚焦 dock 分隔器 →
  ArrowRight → 面板变宽，真键盘全链）。

## [tools-ui 1.1.0] — 2026-09-26

### @wil-works/evoke-tools-ui — 消费者审计两条回路 + 平台默认修复（1.1.0）

- **命令 id 接受点号式**（消费方 04 §3 / Univer 契约）：`registry.js` 的 id 正则放宽为
  kebab 段与点号段混排（`office.command.undo` / `sheets.view.zoom-in` 均合法，错误信息同步）；
  **G3 命令面门 4 处收集正则同步放宽**——只改 registry 不改门，点号 id 的定义与引用都进不了核对集
  （消费者审计定位到的"容易漏的点"）。适配层不再需要 `toUiId()` 这类 id 翻译；
- **符号键令牌化**：`comboFromEvent` 补符号→令牌反查表（`+`/`-`/`,`/`.`/`/`/`\`/`[`/`]`），
  `Shift+=` 按 US 布局物理事实解析为 `plus`——此前提取不出 `mod+plus`，消费者为此写了
  `LAYOUT_COMBO_ALIASES` 适配层，现在可删；
- **`comboMatchesEvent` 默认平台改为 `currentPlatform()`**：默认钉死 `'win'` 会让 mac 上
  不传参的调用把 `mod` 映射到 ctrl，⌘Z 类匹配静默失效（默认值即陷阱，修复后按运行平台判定）；
- **布局树 id 同域放宽**：面板/dock id 与命令 id 同一命名规则（kebab 段 + 点号段混排），
  docs-tools 的 commands/workbench 两页契约行同步。

消费者侧可删的适配：`toUiId()` / `adaptDottedRegistry()` / `LAYOUT_COMBO_ALIASES` / `comboOf()`。

## [tools-ui 1.0.0] — 2026-09-26

### @wil-works/evoke-tools-ui — v1.0：API 冻结 + 文档站全站（M4 收官）

- **API 冻结**（README「版本与 API 稳定性承诺」）：组件 props/events/slots、`./runtime` 契约、
  `--et-*` 令牌名、`et-*` class 钩子、子路径导出——只增不改不删；删除/改名走 major 且先过
  一个 minor 弃用警告。兜底行为（图标兜底 / 布局损坏降级不白屏 / 存储异常静默）为承诺级；
- **G8 发布一致性门**（`scripts/pre-release-check.mjs` 扩展）：第四个库的版本展示点守卫
  （`packages/evoke-tools-ui/test/docs-site-version.test.js`：hero 徽标 / README 徽标 / 站点配置）+
  **文档宣称组件数 ↔ 入口产物**（DESIGN.md 的 L1 12 / L2 6 / L3 7 / L4 7 逐层与实际入口核对）+
  既有图标数核对；
- **视觉基线固化**：tools 的 L3 视觉回归（27 例）进 CI（新增 `visual` 作业 + Playwright chromium），
  基线变更必须显式 `--update-snapshots`；
- **docs-tools 全站**：指南 6 页（getting-started / commands / workbench / theme / keyboard /
  **recipe-log-analyzer 非办公域配方**）+ 33 件组件页全覆盖（props/emits/slots 与源码逐项对齐，
  机检零缺失）+ 侧栏导航；
- **消费者冒烟通过**：npm 产物（无源码 alias）全新安装，标题栏 / 功能区 / 停占用面板槽 /
  状态栏 / 命令→Toast 全链跑通；
- 其它：DESIGN.md 里程碑段修复（M3 行曾在校对中丢失）+ §三 编号修正。

自 0.4.0 起无 API 变更；0.4.0 → 1.0.0 是承诺与流程升级（发布门 + 文档全站 + CI 视觉固化）。

## [tools-ui 0.4.0] — 2026-09-25

### @wil-works/evoke-tools-ui — M3：产品外壳件与主题桥接（0.4.0）

- **L0 契约（`./runtime`）**：`runtime/theme/palette.js`（主题 → 画布调色板：登记表只含令牌名、
  零颜色字面量、缺令牌显式不写、`observeThemeChanges` 订阅+去重+退订）、
  `runtime/focus/trap.js`（焦点管理纯函数：可聚焦查询/陷阱内循环/归还目标——Dialog/Backstage/
  CommandPalette 三处共用）、`runtime/window/host.js`（宿主×平台探测 UAHP 优先 + `data-host`
  覆盖 + 窗口控制位布局矩阵）；
- **L4 外壳件**：`EtTitleBar`（双宿主×平台全矩阵：Web 无控制位；mac 左置 close-first；
  Win/Linux 右置；拖拽区与可点区零重叠；brand/quick/center 槽）、`EtStatusBar`（高度令牌钉死、
  items 配置 + 左中右槽、条目可键盘聚焦）、`EtBackstage`（全屏骨架；**打开/关闭不引发画布尺寸
  跳动**：fixed+inset 0 不进文档流、零尺寸锚点、滚动锁**模块级计数** + scrollbar-gutter 预留槽位）、
  `EtDialog`（Teleport + 遮罩/面板分档 z-index + **焦点陷阱 + Esc 收敛 + 焦点归还**，confirm/cancel）、
  `EtToast`（aria-live、自动关定时器随卸载清理、duration=0 不挂）、`EtBanner`（内联横条、type 三档、
  closable 只 emit 不自毁）、`EtThemeBridge`（零 DOM、订阅式写 `--ot-*`）；
- **令牌**：补 `--et-state-danger-bg/fg`（关闭钮危险位，值引用底座 danger 阶梯）、`--et-z-mask`；
- **两道门的误报修复**：G2 不再把 `<slot name>`/`<Transition name>` 当悬空图标名；
- **质量**：429 个 vitest 用例；视觉回归 **27 例**（M3 四条出口：画布调色板随明暗双向联动 /
  双宿主标题栏矩阵 / backstage 开关零尺寸跳动 / Dialog 焦点循环+Esc 归还）；七道门 + `build:tools` 全绿。

## [tools-ui 0.3.0] — 2026-09-25

### @wil-works/evoke-tools-ui — M2：工作台布局运行时（0.3.0）

- **布局树契约（`./runtime`）**：`createLayoutTree` / `normalizeLayout`（id 命名空间全局唯一、
  docks 至少一个）/ `serializeLayout` / `deserializeLayout` / `loadLayout` / `saveLayout`
  （<1ms、异常静默）；**损坏数据不白屏**——JSON 坏档/结构坏档/半坏树一律降级默认布局并回
  errors；`presentation`（stack 并列 / tabs 档）进树，刷新不丢；
  变更全函数式（折叠/整列折叠/尺寸 min-max 夹角/隐藏显式可恢复/最大化同刻一个/增删 dock）；
  `layoutEquals` 供写盘前比对；
- **L3 七件**：`EtWorkbench`（区域槽 titlebar/documents/toolbar/canvas/statusbar/panel；
  **唯一写树处**：EtDock 七个 emit 全走纯函数并经 normalizeLayout 复核；持久化读回 + 变更写盘；
  三级损坏降级 + v-model 自愈 + **修好的树覆写存储**（损坏只提示一次）；resetLayout/saveNow/getLayout
  暴露；全屏 grid 让位）/ `EtDock`（stack 并列 = 每面板一位、尺寸分摊、resize 按位次换算回 px
  过 setPanelSize 夹角、120ms 落定；tabs 档 opt-in；折叠把手 hover 可感）/
  `EtPanel`（28px 标题栏 + tools 槽 + 三钮 + 状态全 props）+ `EtPanelGroup`（tab 化档）+
  `EtScrollArea`（防嵌套滚动链）+ `EtEmptyState`（一句引导 + 一个主钮）+
  `EtDocumentTabs`（脏标记 aria 双通道、关闭确认可选、planOverflow 溢出列表 + roving）；
- **复用检验通过**：非办公域（日志分析器）用同一套框架零改逻辑搭出完整工作台；
- **视觉回归**：`visual/tools.spec.mjs` 23 例（M2 五条：装配+两档宽度无溢出 / 持久化刷新恢复 /
  损坏不白屏且自愈 / 面板全屏让位 / 脏标记与不可关文档）。

## [tools-ui 0.2.1] — 2026-09-25

### @wil-works/evoke-tools-ui — EtProvider 运行时切档修复（0.2.1）

- **A-19 回路**：`EtProvider` 此前只在 `onMounted` 写一次 `<html data-density>`，运行时可改的
  `density` prop（设置页里拖"界面密度"）不会生效，必须刷新页面。补 `watch` 后 prop 变即同步根属性，
  令牌按 `[data-density]` 选择器整组切换（浏览器实测：大钮 56 → 48 → 64 无刷新）；
- 卸载还原逻辑不变，且仍还原**挂载时**的外部值（运行时切档不改写"前任"）；
- 回归测试：`test/provider.test.js` 补 3 例（运行时切档即时生效 / 切档后卸载还原外部值 /
  `useDensity` 随 provider prop 联动）；演示工程的密度开关改走 `EtProvider` 本身
  （此前手写 html 属性，绕过了被修的路径）。

## [tools-ui 0.2.0] — 2026-09-25

### @wil-works/evoke-tools-ui — M1：工具区框架（0.2.0）

- **L0 契约（`./runtime`）**：命令注册表（登记期校验 id/run/surfaces/快捷键拼写；`state()` 是
  `enabled/active` 的唯一实现处）；菜单/工具区 schema（按 key 路径 `mergeSchema`、空节点 `pruneSchema`、
  悬空引用检查、`flattenSchema`、可见量守约 ≤70/≤7/≤6）；工具区状态机（`nextCollapsed`、
  `scaleGroup` 三档降级、`planGroupScaleTiers` 贪心溢出、`planContextTabs` 声明式上下文 tab、
  持久化异常静默降级）；键位表 `buildShortcutTable` 与 `detectKeyConflicts`（登记期报冲突）；
  `buildReachabilityReport` 自动核对「一次操作四处可达」；
- **L2 六件**：`EtRibbonBar`（schema 驱动 tab/组/条目；真折叠 Ctrl+F1 / ⌥⌘R / 双击 tab + peek 浮层；
  ResizeObserver 实测 → 逐组降档 → 溢出「更多」，禁换行；persistKey 按产品持久化）、
  `EtOverflowMenu`（分组下拉 + 计数角标）、`EtCommandPalette`（⌘K，命令表驱动 items：desc/keywords/
  快捷键列/最近使用置顶；禁用命令不过滤；`runOnSelect` 默认 false——执行体归消费方）、
  `EtContextMenu`（分区/子菜单 + 方向键/Home/End/子菜单进出键盘漫游 + 焦点归还）、
  `EtShortcutPanel` / `EtShortcutHint`；
- **两道新门**：G3 命令面门（引用已注册 / surfaces 合法 / 禁组件本地推演状态）、
  G6 文案门（禁 § 引用、禁默认态成段说明、禁开发说明字样）；
- **状态同源**：工具区 / 右键 / 命令面板三处渲染共用同一 schema 与 `registry.state()`，
  M1 出口「四处可达且状态一致」由 `test/m1-exit.test.js` 与视觉用例共同锁定；
- **视觉回归**：`visual/tools.spec.mjs` 18 例（三档密度 × 明暗 × hover/选中/禁用/ScreenTip/peek/折叠
  + 1280/1024/800 三档宽度不换行不撑高 + 折叠后顶部 ≤84 且命令只经用户操作可达）。

## [tools-ui 0.1.0] — 2026-09-25

### @wil-works/evoke-tools-ui — 新包：产品级 GUI 框架（0.1.0，M0 内测）

- **第四个库开仓**：命名空间 `--et-*`、组件前缀 `Et*`、包名 `@wil-works/evoke-tools-ui`。
  定位是 business-ui 语境下不存在的「产品外壳层 + 运行时契约」——工具区 / 停靠 / 外壳件，
  外加两件组件库给不了的东西：**布局运行时**与**数据契约**（命令表 / 菜单 schema / 折叠溢出状态机）。
  能复用底座的一律复用（浮层 / 菜单列表 / 命令面板 / 分隔基元），M0 交付 12 个 L1 原子件；
  依赖白名单制：peer 只有 `vue` + `@wil-works/evoke-business-ui`，零第三方 UI 库；
- **`--et-*` 令牌双层架构**：语义层（`--et-chrome-*` 外壳度量 / `--et-density-*` 三档密度 /
  `--et-focus-*` / `--et-z-*` 层级阶梯 / `--et-state-*`）+ 设计层（尺寸 / 间距 / 圆角 / 动效 / 图标规格）。
  工具层**不新增色板**，状态色一律引用 `--eb-*` 语义层，暗色只声明少数不同映射项；
- **三档密度**（紧凑 24 / 默认 32 / 宽松 40，对齐 Fluent UI 字段高阶梯）：密度是根级属性
  （`<html data-density>`，`EtProvider` 写入），组件只引用令牌、不用 `size` prop 分支；
- **chrome 预算 calc 派生**：各带高度与合计预算由分量推导（默认档顶部 156 = 32+26+72+26、
  合计 180、折叠后 84），改分量预算自动跟随；G7 门（布局属性禁字面量 px）构建期强制；
- **五道质量门 + 一道密度对照**：G1 令牌（纯度 / 回流禁令 / 引用完整 / 依赖白名单）、
  G2 图标名（悬空名 = 构建失败）、G4 可访问名（图标按钮必须 `aria-label`）、
  G5 输入法（window/document 级 keydown 必过组字守卫）、G7 几何预算；
  `check-density.mjs` 把三档密度 / chrome 预算 / 控件尺寸与设计文档表格逐项自动对照；
- **图标机制**：三层命名（Remix 原生名 / 组件语义名 / 领域语义名）+ 领域别名注册 API；
  未命中**禁渲染空白**——回落显式兜底图标 + dev warn（上一代「38×24 纯白方块」缺陷的制度化解法）；
- **12 个 L1 原子件**：`EtProvider` / `EtToolButton`（大钮图标行+caption / 小钮图标+ScreenTip）/
  `EtToolGroup`（组标题行固定一条基线）/ `EtTabStrip`（纯文字 tab 条 + 键盘漫游 + 窄屏溢出）/
  `EtScreenTip`（替代 title：名称 + 说明 + 快捷键后缀，单例 + 首显/热显延迟契约）/
  `EtKeyHint` / `EtDivider` / `EtToolSpacer` / `EtDropdown` / `EtSelect` / `EtTooltip` / `EtSplitter`；
- **运行时契约（L0）**：键位表（解析 / 平台符号化 ⌘⌃⌥⇧ vs Ctrl/Alt/Shift / 事件匹配）+
  焦点漫游（roving tabindex + 组字守卫），全部纯函数可单测，走 `./runtime` 子路径导出；
- **测试与文档**：148 个 vitest 用例（一组件一测试 + 契约纯函数 + index.js↔package.json↔vite 入口
  三门一致守卫）；`DESIGN.md` 设计语言白皮书 + `docs-tools` 文档站 `guide/design.md` 全量令牌页；
  工作台装配示例（`examples/tools-workbench`，三档密度 × 明暗 × 态 12 条视觉基线与不变量断言）；
- 已知限制（M1 解）：Dropdown/Select 浮层挂不上 `et-*` 类（底座 teleport 类固定）、
  `EbTooltip` trigger 校验集缺 `'manual'`、`EtSplitter` 键盘 resize 随 M2 面板树落地。

## [business-ui 0.9.1 / ui 0.11.1] — 2026-09-25

### @wil-works/evoke-business-ui — 激活涟漪体验修正与覆盖面收口（0.9.1）

- **聚焦涟漪改两段式**：激活时色环**先从边框向外荡开至 `--eb-field-ring-spread`（约四成时长），再贴着边框向内收拢回 0 并淡出**（1.2s）。两段均用 ease-out 型曲线（字面量，见下条注意）——荡开/收拢起手即动、落点轻柔，没有 ease-in-out 起手的死帧感；色环比此前浅一档（主色 30% → 20% 透明）。此前是向四周荡开约 6px 且一边扩散一边消散（0.7s ease-out，动作全压在前三分之一，看着「一闪而过」）；
- **实现注意**：`@keyframes` 内的 `animation-timing-function` 写 `var(--eb-*)` 会被引擎静默丢弃（实测回退成动画级曲线），故 keyframe 里用与 `--eb-ease-out` 同值的字面量贝塞尔；改动该令牌时记得同步 keyframe。`spread` 走 `var()` 可正常替换（已实测），故辐射量按尺寸分化；
- **涟漪覆盖面补齐**：`EbTextarea` 原本有 `--eb-*` 涟漪样式但组件未维护聚焦类，涟漪从不触发——补 `is-focus` 绑定；`EbMention` 整套接入（新增 `ripple` prop、聚焦态类、CSS 选择器与三档开关）。`EbAutoComplete` / `EbSearchFilter` / `EbTransfer` 内部就是 `EbInput`，无需另列；
- **`EbInputNumber` 不做激活动效**：撤掉聚焦光环，激活反馈只保留加减键。**随之移除其 `ripple` prop 与 `eb-ripple-off` 类**（已空转）——宿主持 `:ripple` 传参会落到 attrs，无副作用；
- **修复校验态涟漪不跟随边框色**：表单 `validate` 失败/通过时，红/绿框由 `.eb-form-item.is-error/.is-success` 的后代规则施加，组件自身未必带 `is-error`（非 `error` prop 触发时），导致聚焦时「蓝环配红框」。涟漪色改为跟随同一状态；**`select` 此前连校验态的红/绿边框都没有**（item.css 未覆盖 `.eb-select__wrapper`），本次一并补上——`select` / `tree-select` 共用该类名，边框与涟漪现在都跟随校验态。宿主范围与边框规则一致（`.eb-input__wrapper` / `.eb-select__wrapper` / `.eb-textarea`）；`mention` 不参与表单校验，无需覆盖；
- **辐射量随尺寸分化**：large 6px / 默认 4px / small 3px（此前统一 4px，大框光环显小、小框显大）。spread 抽成 `--eb-field-ring-spread`（默认值走 var fallback，避免写在宿主元素上把尺寸覆写压掉），`inset` / 环宽 / 圆角三处同步引用；
- **按钮按压缩放缓**：`:active` 缩放 0.96 → 0.98——一排并排按钮同时按下时，4% 的宽窄跳动非常明显；与 evoke-ui 的 0.98 对齐；
- **修复组件级/Form 级 ripple 开关失效**：`:ripple="false"` 与 `<eb-form :ripple="false">` 此前特异性压不过聚焦触发规则，聚焦时涟漪照播——关闭规则已修为严格高一级，三档开关（组件 / Form / 全局 `setRipple`）均即时生效。

### @wil-works/evoke-ui — 聚焦涟漪反向 + 辐射量随尺寸分化（0.11.1）

- **渲染实现换轨**：涟漪层由「`::before` + `box-shadow` 扩散」改为「背景层 + `inset`」——颜色静态解析、全程不参与插值，只插值 `inset` / `border-radius` / 透明度，任何引擎都是连续缓动（此前 `color-mix()` 写进 `box-shadow` 关键帧，在不支持对 `color-mix` 做插值的引擎里会退化成跳变，表现为「闪一下」而非缓动）；色环为正层级，也不再被祖先容器的底色遮住。四个组件（input / select / textarea / search-box）同步反向：色环出现在框体外缘后向内收拢进边框并消散；
- **辐射量随尺寸分化**：input / select 的 spread 抽成 `--ev-field-ring-spread`——**large 6px / 默认 4px / small 3px**（此前统一 4px）。textarea / search-box 无尺寸变体，维持 4px；
- **错误态**：`is-error` 色环跟随 danger 色不变；`--eb-field-ring-color` 覆盖口不变；`html[data-eb-ripple='off']` 全局关闭与 `prefers-reduced-motion` 停用不变。

## [chat 0.1.0 / business-ui 0.9.0 / ui 0.11.0] — 2026-09-22

### @wil-works/evoke-chat — 新包：对话家族整族迁出（0.1.0）

- **新包 `@wil-works/evoke-chat`**：`chatbot/` 家族（对话窗口、消息体、Markdown 管线、
  Agent 三件套、代码 agent 三卡、语音、排队、触发菜单、计量、测试结果、沙箱与网页预览）
  连同 `EbAiConsole` / `EbAiPromptBox` 整体从 `@wil-works/evoke-business-ui` 迁出，
  版本独立演进；
- 底座是 **peer 依赖**（`vue` + `@wil-works/evoke-business-ui`）：基础组件、`--eb-*`
  设计令牌、`EbConfigProvider` 的语言/主题上下文都来自底座，宿主需安装两侧并各自
  `app.use` + 引 `styles`；
- **随包依赖只有 `marked` + `highlight.js`**：不用对话能力的宿主不再把它们带进依赖树；
- **多语言**：文案随包走（`@wil-works/evoke-chat/locale`），**英文全量**；语言名由底座
  决定（`EbConfigProvider` 的 `locale`），没译文的语言或缺失的键回退 `zh-CN`；
- 组件对底座的引用走子路径（`@wil-works/evoke-business-ui/icon` 等），按需解析。

### @wil-works/evoke-chat — 高度与布局协调

- **EbChatSender**：工具行（附件 + `#toolbar` 插槽）与发送行并作一行（三行 → 两行），输入区 130px → 96px——小高度窗口里正文不再被输入区挤没；插槽位置仍在附件按钮右侧，只是挪到底部行；
- **EbAiConsole**：父容器给了确定高度就**撑满**——会话区 `flex:1` 吃掉剩余空间、输入区贴底（`chat-height` 仍为上限）；欢迎态整块垂直居中；**输入区与容器左右边框留 16px 间距**（此前与边框贴死，会话区也给同样的水平内边距）；
- 文档示例统一抬高（对话窗口 460~520px、工作台 560px、挂件 440px），一屏可见完整往复。
- 文档：`chat-subcomponents` 补 17 个案例（DemoBlock 7 → 24，覆盖结构类 / 过程类 / 输入类与计量、队列、命令菜单）；`chat-agent` 三例高度 300~340px → 520px。
- **思考模式**：`show-avatar` / `show-name` 支持传对象**分侧控制**（`{ user: false }` / `{ assistant: false }`）；引擎新增 `thinkDuration`（`appendThinkContent` / `stopThinking` / `completeMessage` 自动结算思考耗时，思考块标题右侧显示「（用时 X）」）；
- **消息控制行**：追问 chips / 评价 / 时间与动作条改为**并排一行**（此前是三行堆叠），chips 占剩余宽度并可换行、评价与动作条靠右；点踩展开原因面板时评价块整行铺开（面板宽度不再被挤）；
- **EbChatMessage**：新增 `show-avatar` / `show-name` / `show-time`；**时间戳从头部挪到消息下方**，与动作条同排、悬浮（或键盘聚焦 / 触屏）时一起出现；
- **EbChatList 回底按钮**：从 `position: absolute`（会随内容一起滚走，看着像没悬浮）改为 **0 高 sticky 锚点**——滚动时钉在可视区底部居中，点它滚回底部后自动隐藏；
- **EbChatActionbar**：每颗按钮的悬浮提示改用**库内 Tooltip**（Teleport 到 body，滚动容器里不会被裁切；此前是原生 `title`，慢且不可控）；自定义动作新增 `desc`（更长的说明，工具提示与 `aria-label` 都用它，不给退回 `label`）。
- **EbChatAttachments**：附件图标**默认按类型染色**（pdf 红 / word 蓝 / excel 绿 / ppt 橙 / zip 灰蓝 / code 蓝 / image 绿 / video 红），全部走 `--eb-*` 语义令牌随主题与暗色自动适配；新增 `colored` 开关（`colored="false"` 统一跟随正文色）。
- **EbChatAttachments**：附件图标改为**按后缀匹配专用图标**（pdf / word / excel / ppt / zip / image / music / video / code / text，认不出退 MIME 大类再退通用文档图标；`fileIcons.js` 可单测）；文档示例覆盖多种类型。
- **EbChatActionbar**：自定义动作的图标回落行为写进文档——给了 `icon` 是图标按钮，没给就是文字按钮（此前示例没给 icon，看起来像"图标没渲染"）。
- **EbChatThinking**：结束后**默认收起**（此前的初值是展开，与文档里「结束后回到折叠态」自相矛盾；流式期间仍强制展开，用户手动点开过就不自动收）；
- **EbChatMarkdown**：SSR 安全——无 `requestAnimationFrame` 的环境（Node / SSR）退化为同步渲染。此前在 SSR 里渲染流式消息（如 `EbChatThinking` 的思考块）会直接抛 `ReferenceError`；
- **EbVirtualList（动态行高）**：窗口滑动后**重测新进窗口的条目**——此前只在挂载与占位块尺寸变化时测一次，新窗口的条目按估算高度（默认 40px / 聊天侧 120px）排布，实测更高的条目（代码块、工具卡、长文本）会与下一条**互相叠压**（实测最多叠 114px）；顺带按「窗口首条偏移」补偿 `scrollTop`，避免上面行变高把可视内容整体推走。`EbChatList` 的 `virtual` 长会话直接受益；
- 会话滚动容器加 `scrollbar-gutter: stable`：滚动条出现时不再重排正文（此前一出滚动条内容横向挤一下）；
- **EbAiConsole**：会话区改成 flex 列容器——内层 `ChatList` 吃满高度后成为**唯一滚动元素**，修掉「新消息不自动滚到底」（此前外层 `.eb-ai-console__chat` 在滚、内层列表滚不动，而跟随逻辑驱动的是内层）；
- 文档示例修掉「发出消息后出现两条用户记录」：`EbChatbot` 本就会追加用户消息并回写 `v-model`，示例里又手动 push 了一次（6 处 + 挂件示例）。

### @wil-works/evoke-chat — 确认门按钮改用 EbButton

- `actions[].icon` 新增支持（库内图标名，如 `check-circle` / `close-circle`），走 `EbButton` 的 `icon`；**响应后那颗挑中的自动换成对勾**；
- `EbChatConfirmation` 的动作按钮从自绘 `<button>` 换成**库内 `EbButton`**（`size="small"`，`type` 直接透传 `actions[].type`）——外观、焦点环、禁用态与全库按钮一致，卡片侧只保留「已选中」标记（响应后挑中的那颗留主色描边 + 对勾）；选择器 `eb-chat-confirmation__btn`（含 `is-chosen`）保持不变，消费方与测试无需改动。
- 家族其余按钮（图标钮 / chips / 整行可点卡片）**维持原设计**：那些是 24–28px 密集控件与整行热区，套 `EbButton` 的尺寸档位与间距规则反而要逐个覆写；口径差异写在文档里。

### 文档站 — 顶栏 npm 入口换图标

- business / charts 两站顶栏跳 npm 的按钮此前用的是**下载箭头**（`download`），与「跳到包页」语义不符；改为 **npm 标**（Remix `Logos/npmjs-line`），`aria-label` / `title` 也由「下载」改为「在 npm 上查看」；
- 两套图标集各补一个 `npmjs`（business 437 → 438、evoke-ui 核心集 76 → 77），仍走生成器 MAPPING，不手写路径；ui 站图标总览页计数同步到 77。

### @wil-works/evoke-business-ui — 拆包配套

- 新增 `./locale` 子路径导出（`zhCN` / `en` / `ja` / `zhTW` / `ko` / `es` / `pt`），
  此前宿主拿不到语言包对象；
- 新增公共接缝导出：`useLocale` / `usePlatform` / `isImeComposing` / `inBrowser`；
- 卸载 `marked` / `highlight.js` 依赖；`.eb-chat-shimmer`（流式拖尾）随家族迁走；
  注册组件数 182 → 147。

### @wil-works/evoke-business-ui — 对齐 antd 能力第二批

- **EbSelect / EbTreeSelect**：`label-in-value` 让值携带 `{ value, label }`（多选为数组，
  回显兼容两种形态）；Select 新增 `max-count` 多选上限与 `#popup-render` 下拉底部
  自定义区块（点击不关闭下拉）；TreeSelect 触发器支持键盘打开；
- **EbTable**：`scroll-x` 宽表横向滚动（表头表体同步、fixed 列兼容）；选中受控
  `v-model:selection` 与 `selection-type="radio"` 单选模式；
- **EbDescriptions**：`colon` 标签冒号、`column` 支持响应式对象（`{ xs, sm, md, lg }`）、
  `label-style` / `content-style` 容器级与单元级；
- **EbTransfer**：`one-way` 单向模式（隐藏回移入口）；
- **EbAutoComplete**：`default-active-first-option` 自动高亮首条、候选支持
  `{ value, label }` 对象与纯字符串、有输入无结果时显示空态、卸载清理防抖定时器。

### @wil-works/evoke-business-ui — 键盘可达性专项

- **EbDropdown / EbTimeSelect / EbCascader / EbTreeSelect**：触发器关闭态
  Enter / Space / ↓ 打开浮层，Esc 关闭并归还焦点；
- **EbDropdown**：菜单内 ↑↓ 移动、Enter/Space 选中、Esc 还焦；**EbCascader**：面板内
  ↑↓ 高亮、→ 进子列、← 回退、Enter 选中；**EbTree**：↑↓ 移动当前节点、→/← 展开收起、
  Enter 选中、Space 勾选；**EbImageViewer**：操作按钮改真实 button 可聚焦，←/→ 切换、
  +/- 缩放、0 重置、打开移焦关闭还焦、接入滚动锁；
- **EbMenu**：折叠态切换后子菜单弹层方向实时更新（原 setup 期取值一次不再变化）。

### @wil-works/evoke-business-ui — i18n 收口与主题化

- date-picker 移动端标题、tour、pagination aria、msgbox 默认文案、calendar aria、
  autocomplete 空态接入多语言包（7 语言补齐，中文文案不变）；
- **EbJsonViewer**：`--jv-*` 私有令牌与硬编码色值全部替换为 `--eb-*` 语义令牌，
  随主题与暗色自适应。

### @wil-works/evoke-ui — a11y 与暗桩批

- **EvTabs** 方向键/Home/End 导航（roving tabindex）；**EvModal** Tab 焦点圈闭，
  并修复 `modelValue: true` 初始挂载时焦点管理/滚动锁静默失效；
- navbar 展开态 aria-expanded；ConfigProvider 卸载还原已写入的主题令牌；
  useThemeConfig 三个 setter 补 SSR 守卫；ContactForm 改 useId 消除多实例 id 冲突；
  AiPromptBox `maxLength` 真正约束输入（默认改为不限长）；LoadMore 动态解除
  disabled 后自动建观察者；FeatureGrid 动态换数据不再丢入场动效；Input 暴露的
  `focused` 真实反映焦点态。

### 破坏性变更（Breaking）

- **evoke-business-ui → evoke-chat**：`EbChat*`（33 个）与 `EbAiConsole` / `EbAiPromptBox`
  不再由 `@wil-works/evoke-business-ui` 注册与导出，改由 `@wil-works/evoke-chat` 提供；
  `useChatEngine` / `useChatSessions` / `useTriggerMenu` / `useSpeech` / `useSpeechInput` /
  `configureChatMarkdown` / `renderChatMarkdown` / `chatLabels` 的导入路径同步改为新包；
  样式需额外引入 `@wil-works/evoke-chat/styles`；
- **语言包**：`eb.chat` 命名空间从底座语言包移除，对话文案改由
  `@wil-works/evoke-chat/locale` 提供；
- **evoke-business-ui**：`EbTable` 的 `expand-change` 事件统一为
  `(expandedKeys[], row, expanded)` 三参（原平铺/树两种形态分裂）；
- **evoke-ui**：内部标识符 `ewSvgPaths` / `ewShowcasePaths` / `ewIconGrid` 及 tabbar
  注入 key `ewTabbar` 改为 `ev-` 前缀（`evSvgPaths` 等，直接引用这些导出的消费方需同步）。

### @wil-works/evoke-business-ui — 对齐 antd 能力批

- **EbTable**：新增 `loading` 加载遮罩与 `rowClassName` 行条件类名；`column.sortable="custom"`
  支持服务端排序（只发 `sort-change` 不做本地重排）；`showSummary` / `summaryMethod`
  此前声明了但不渲染，现在真正渲染表尾合计行（默认对全数字列求和）；
- **EbForm**：新增提交事件闭环——回车或 `native-type="submit"` 触发校验，通过 emit
  `finish`、失败 emit `finish-failed`；新增 `values-change` 事件（最小变化集 + 全量值）；
  `scroll-to-error` 此前是预留 prop，现在校验失败会滚到第一个错误字段；
- **EbSelect**：`field-names` 支持自定义数据字段映射；多选模式下 `clearable` 清空按钮
  此前不显示，现已生效；`focus` / `blur` 事件此前从未触发或与「关下拉」混淆，现按
  真实焦点语义触发；
- **EbCascader**：新增 `lazy` + `load-data` 动态懒加载子级（带列级加载占位）；
- **EbTreeSelect**：新增 `checked-strategy`（child / parent / all）控制勾选回传值形态，
  默认行为不变；
- **EbTree**：`accordion` 手风琴此前只对一级节点生效，现在全层级同父互斥；
- **EbTransfer**：新增 `#item` 作用域插槽自定义行内容与整体 `disabled`；文案接入
  多语言包；
- **EbInputNumber**：新增 `formatter` / `parser` 格式化展示与反解（千分位金额等），
  新增 `addon-before` / `addon-after` 前后缀块（prop 与插槽两种传法）；
- **EbTimePicker**：范围选择此前不能手输时间，现与单值模式一致可键入；新增
  `disabled-hours` / `disabled-minutes` / `disabled-seconds` 限制可选时段，当前值
  落在禁用集内自动让位到最近可用值。

### 安全加固

- **evoke-business-ui**：聊天消息 Markdown 管线（EbChatbot）修复两处可注入点——链接
  href/title 与引用 chip 的属性位现在全量转义，消息原文中的原生 HTML 转义为纯文本
  不再穿透执行；`data:` 协议移出链接白名单默认集（降级为不可点 chip，宿主可显式加回）；
  EbLink `target="_blank"` 自动补 `rel="noopener noreferrer"`；
- **evoke-ui**：EvNavbar / EvFooter `target="_blank"` 自动补
  `rel="noopener noreferrer"`；主题配置合并对 `__proto__` 键免疫（原型链污染防护）；
### @wil-works/evoke-business-ui — 修复一批 review 问题

- **EbContextMenu**：子菜单展开后把指针从父项移入子菜单，子菜单不再悬停约
  160ms 就自动消失，可正常在子菜单内选择；
- **EbCascader**：`expand-trigger="hover"` 模式下点击叶子节点（以及
  checkStrictly 的任意层级节点）现在能正常选中，此前点击毫无反应；
- **EbTooltip**：实例方法 `show()` 此前是空操作，现在真正打开浮层；
- **useTable**：`setPagination({ page, pageSize })` 同时传页码与页容量时页码
  不再被重置回第 1 页；单独改 `pageSize` 仍回到第 1 页；
- **EbSelect**：关闭状态下按 Enter / Space / ↓ 现在能键盘打开下拉，此前只能
  鼠标点击；
- **EbTable**：列筛选面板此前只能再点一次筛选图标才收得起来，现在点击面板
  外部或按 Esc 均关闭，面板内勾选不受影响；
- **EbPopover**：`width` 属性此前声明了但不生效，现在真正约束浮层内容宽度
  （数字与纯数字字符串补 px，`"50%"` 这类原样生效）。

### @wil-works/evoke-ui — 修复一批 review 问题

- **EvMarkdown 安全修复**：图片 `alt`、链接 `href` 属性位中的双引号现在会被转义，
  `![a" onerror="alert(1)](…)` 之类的写法不再能逃逸出属性注入 HTML；
- **EvAvatar**：图片加载失败不再停留裂图，回退姓名首字符；更换 `src` 自动重试；
- **EvSelect**：`placement="top"` 此前不生效、菜单永远向下，现在真正向上展开
  （动效方向同步）；新增键盘操作——关闭时 ↓ / Enter 打开，展开后 ↑↓ 循环移动高亮、
  Home / End 跳首尾、Enter / Space 选中、Esc 关闭，并带 `aria-activedescendant`；
- **EvTabbarItem**：页签此前无法用键盘触达，现在可 Tab 聚焦并以 Enter / Space 切换
  （disabled 项移出焦点序）；
- **EvImagePreview**：灯箱打开后焦点移入预览层、关闭后归还触发元素，键盘与读屏用户
  不再"失焦"；
- **EvOtpInput**：在已填方框内补打一位时直接覆写当前位并前进，不再把新字符串位挤到
  后面的方框；粘贴整段 / 验证码自动填充行为不变；
- **EvActionSheet**：重复打开时层级逐次递增，不再被上一次的浮层残影遮住；
- **EvStatistic**：`animated` 滚动结束后动态更新 `value` 即时生效，不再被上一轮动画
  终帧冻结。

### @wil-works/evoke-charts — 修复一批 review 问题

- **缺 data 系列的悬浮命中不再崩**：某系列缺 `data` 时渲染有兜底，但悬浮命中
  （line / bar / horizontal-bar / sparkline 的 tooltip 取值）与 `getDataExtent()`
  仍直接读 `s.data[i]` 抛 TypeError；统一为 `(s.data || [])` 口径，缺数据系列的
  行自动从 tooltip 与极值统计中剔除；
- **直方图大样本不再栈溢出**：bin 图 `computeBins` 与 padding 计算对全量样本做
  `push(...arr)` 展开，约 10 万+ 样本即抛 RangeError 进错误态；改循环 push，
  padding 分支只计数不物化数组，20 万样本可正常渲染；
- **堆叠面积图 null 断段基线修正**：带缺失值的堆叠面积，断段后段的起始基线
  此前恒取索引 0 的堆叠值，与回程逐点基线口径不一致，面积多边形闭合边错位；
  改为按段首原始索引取基线，与回程一致；
- **setSpec() 换 Spec 后命中缓存彻底失效**：`setSpec` 只清了 2 处缓存，
  padding / 图例命中区 / 甘特 / 桑基布局缓存按 options 引用键控仍服务旧数据
  （非响应式 options 场景悬浮命中错位）；抽出 `invalidateHitCaches()` 供
  update / setSpec / deep watch 共用，7 处缓存一次清齐；
- **键盘巡历 aria-live 每步重播报**：方向键步进后读屏此前只在首次进入悬浮时
  收到读数；现在键盘驱动的每次索引变化都更新 aria-live 播报，指针悬浮仍只在
  进入时播报一次（避免读屏噪音）；
- 8 项行为级回归测试（缺 data 命中链路 ×3、bin 大样本、断段基线 ×2、
  setSpec 缓存失效、aria-live 步进跟随）。

## [charts 0.7.0] — 2026-09-20

### @wil-works/evoke-charts — P2 收口

- 键盘巡历感知 dataZoom 切片（步进/Home/End 按窗口数据而非全量）；
- exportSVG 不再导出 dataZoom 滑块；箱线/热力含 NaN 时不命中或花屏修复；
  分面散点渲染与悬浮取色一致。

### @wil-works/evoke-charts — 0.7.0 三维篇章（原 charts-3d 并入）

- **三维能力并入本包**，以独立子入口提供：`import { EvChart3d } from '@wil-works/evoke-charts/3d'`
  （对齐 `./ai` 的篇章模式），只用二维的消费方不背三维包体；不再有独立 charts-3d 包；
- 渲染为自研透视投影管线（向量/矩阵数学 → 轨道相机 → 场景图元 → 画家算法深度排序 →
  Canvas 2D），不引入 WebGL 封装库；
- 首批五种图型：`bar3d` 柱林、`line3d` 空间折线（落地投影 + 面带）、`scatter3d`
  散点（三元组/类目双模式，色带编码第四维）、`surface3d` 曲面高度场（连续色带 +
  逐格线框）、`pie3d` 三维饼与环形（悬浮扇区整体上浮）；
- 轨道相机：拖拽环绕 / 滚轮与捏合缩放 / Shift 平移 / 双击复位 / 方向键环绕 /
  自动旋转；相机状态经 `camera-change` 事件外抛，`getCamera` / `setCamera` /
  `resetCamera` 实例方法可用；拾取复用渲染投影（所见即所选），面/线/点统一取视深最近命中；
- 三维坐标框：墙面与轴取边跟随相机（背墙永远在远侧），刻度标签屏幕空间防碰撞，
  轴名逐级退避；坐标框可用 `box` / `grid` 配置；
- **与二维共用一套配置**：系列色槽位、内置色系注册表、`--ev-*` 令牌读取、
  `ev-theme-change` 换肤、`html.dark` 暗色全部同源；`applySeriesPalette` 现接受
  色系 id（如 `'aurora'`）/ 色值数组 / 明暗两套三种形态，并导出 `SLOT_COUNT`，
  一次换装二维三维一起变；构建期色系抽为两入口共享 chunk；
- 工程面：空/载/错/成四态、DPR 适配、容器响应式、`exportSVG` 矢量导出（三维图可导出
  真矢量 SVG）、`toDataURL` 位图导出、`validateOptions3d` 配置校验（告警不阻断）、
  aria 标注与 aria-live 播报；`render3d` / `projectScene` / `pickScene` /
  `createSvgRecorder` / `useChart3d` 底层管线与 Composable 可直接使用；
- 文档站新增 **三维图表篇章**（`/3d/`：总览选型 / 安装 / 相机与交互 / 主题接入 /
  设计规范 / 五图型各页 / API 参考，每页 ≥2 个可交互示例），导航与站内搜索收录，
  视觉回归基线含三维页与暗色轮次；
- 示例：`examples/charts-3d-playground`（源码级 alias，`pnpm demo:charts3d`）。

### @wil-works/evoke-charts — 三维篇章查漏补缺

- **evoke-mcp 目录与三维 AI 面**：`data/catalog.json` 生成器此前漏读 `THREED_NAV`，
  三维 11 个文档页不进 `list/search_components` 可发现面——已补循环并重生成（同时
  刷新了 9 月以来 business 侧新增组件的陈旧目录）；新增 `get_chart3d_spec_schema` /
  `lint_chart3d_spec` 两个 MCP 工具（三维 options Schema 与校验，对称二维面）；
- **文档修正**：`/3d/install` 页安装命令误写为 `npm install @wil-works/evoke-charts/3d`
  （3d 是子入口不是独立包，应装主包）、样式引入误用不存在的 `@wil-works/evoke-charts/3d/styles`
  子路径（三维组件样式聚合在包级 `styles`）、「与二维并排」一节同步改写；
- 清理根 package.json description 与 README 中「独立 charts-3d 包 / `docs-charts-3d:dev`
  文档站」的合并残留，README 本地开发段落补 `docs-charts:dev` 与 `demo:charts3d`。

### @wil-works/evoke-charts — AI 生成接入三维篇章

- **`generateChartSpec` 三维选型**：保守门——需求带「三维 / 立体 / 3D」，或数据天然三维
  （≥3 个数值列且无类目/时间维度，二维散点必丢一维）才进三维；三个数值列构成完整
  数值网格（前两列取值组合覆盖全部行，任一边 ≤64）时透视成 `surface3d` 高度场
  （x/y 轴名来自列名），稀疏三元组产出 `scatter3d`；带类目/时间维度时按意图映射
  `bar3d` 柱林 / `line3d` 空间折线 / `pie3d` 三维饼，「柱 / 条形」「折线」图表词
  优先于意图默认；维度不足告警后回退二维，原有二维选型行为不变；
- **`buildChartPrompt` 加 `mode: '3d'`**：Schema、few-shot（三维示例库 `SPEC_EXAMPLES_3D`
  三条：三元组散点 / 高度场曲面 / 柱林）与硬性规则（`SPEC_RULES_3D`，与三维数据契约
  一致）整套切换到 EvChart3d 契约；导出 `wantsThreed` / `planThreed`；
- **`lintChartSpec` 三维委托**：type 为 `*3d` 时自动切 `validateOptions3d`（错误定位
  path + message，合法给出 info），二维规则与无头渲染不再误伤三维 spec；
- **evoke-mcp**：`generate_chart_spec` 描述注明三维触发条件，`build_chart_prompt`
  新增 `mode` 参数（2d/3d）；构建期三维 schema 进共享 chunk（3d.mjs 129KB，ai 链
  不含 vue，包体隔离不变）；
- 文档站 AI 生成页新增「三维生成」段（可交互闭环示例：网格数据直生曲面）。

### @wil-works/evoke-charts — 三维坐标框遮挡与背景面固定侧收口

- **坐标框棱线按真实遮挡分层**：四条底边与 X/Y 轴基线分「近侧压顶 / 远侧垫底」——只有
  相机确实落在该棱面外侧（整盒都在它身后）时才压顶；中轴视角（yaw 恰为 0°/±90°/180°）
  与俯视入盒时取到的「近边」其实是条侧棱，一并垫底。背墙底边与远侧 Z 轴不再「透」在
  前排柱体上，不再把柱子切成两段；
- **背景面固定侧**：背墙钉在 +Y、侧墙钉在 −X（不再「永远选远侧」随相机换边），旋转中
  不再整面跳边；相机绕到墙背面时整组（墙面 + 墙内网格 + 墙顶棱）按跨距短淡出（约 20°
  内完成），既不复现跳变、也不让墙挡在数据前；两片墙各自独立判定；
- **相机与交互修正**：`params.camera` 优先于 `options.camera`（交互态相机必须出画）；
  autoFit 反解出的距离回写相机，接管视角时缩放不再跳变；复位回到开场构图（未显式配置
  `camera.distance` 时保持 autoFit）；新增 4px 拖拽阈值——点击手抖仍算点选，不再被当成
  轨道旋转吞掉 click；滚轮监听跟随 canvas 元素，空态转有数据后滚轮依旧生效；
- **测试**：新增 13 条三维用例——压顶不变式改为沿线段采样并覆盖 yaw 0°/±90°/180°、
  背景面钉在 +Y 侧、墙组随墙同退、淡出单调、两墙独立判定，以及点击阈值、接管相机
  不改变缩放、复位构图；
- 文档站「设计规范」同步改写坐标框取边与背景面约定（墙固定 / 轴线跟随）。

### @wil-works/evoke-charts — 三维纵深增强（立体感三件套 + 投影可调）

- **`depth` 三件套（默认开启，设 0 即关闭单项）**：`haze` 景深雾化（默认 0.3）按数据层
  视深把面与线的色相向背景色混合——远景退、近景跳，是柱林/散点/曲面最见效的纵深线索，
  文字不参与以保证刻度可读；`edge` 实体面描边（默认 0.06）让形体边界利落、相邻柱体不糊
  在一起；`gradient` 面内渐变（默认 0.08，顶亮底暗的假 AO）让实体面更「实心」；
- 三件套只作用于**实体面**（柱体、饼体平直面）；细分曲面面（饼图弧面）只走光照明暗——
  逐面渐变/描边在细分缝处对不齐会显色带，渲染时改用同色细描边盖住既存的抗锯齿细缝；
- **落地投影可调**：`bar.shadowStrength`（默认 0.1）、`bar.shadowOffset`（[dx, dy] 世界偏移）、
  `pie.shadowStrength`（默认 0.09）；
- **雾化基准色**：主题新增 `backdropColor`（不透明 `--ev-bg-color` 优先，否则回落
  `--ev-bg-color-overlay` / 内置明暗底）；新增 `mixHue` 保留透明度，半透明薄纱（墙面）
  不会被混成实心色；
- **导出**：SVG 录制器支持线性渐变（`<linearGradient>` 定义 + 引用），面内渐变导出为
  真矢量渐变而非退化成纯色；
- 文档站 API 与「设计规范」（新增「纵深」段）同步；三维页视觉基线重录。

### @wil-works/evoke-charts — 动画收口（分段错峰 / 更新补间 / 拖拽惯性 / 减弱动态效果）

- **分段错峰进场 `animation.stagger`**：三维默认 0.25（0 即全部同步）——柱林沿类目依次长起、
  曲面按行抬升、饼图扇区依次扫入、折线/散点按点序推进；二维默认 0（保持既有行为），
  设 > 0 时进场改走「数据从零按类目错峰长入」；
- **数据更新补间**：三维此前每次 options 变化都重放进场动画，现改为与二维一致的补间过渡
  （结构不变、仅数值变化时逐帧插值 series / pieData / scatterData / surfaceData，并按类目
  错峰；结构变化才重放进场）；二维补间顺带补齐 `pieData`（饼族数据此前不参与补间）；
- **拖拽惯性**：`camera.damping`（默认 0.14）此前只声明未实现——现在松手后按阻尼衰减滑行，
  滑行距离按 dt 归一、与帧率无关，`damping: 0` 即松手停住；复位/滚轮/键盘/再次按下都会
  立即中断滑行；
- **`prefers-reduced-motion`**：二维与三维都接入系统「减弱动态效果」——命中时进场 / 补间 /
  惯性退化为直接出终态图（新增共享 `src/motion.js`：`prefersReducedMotion` + `staggerProgress`）；
- 新增 19 条用例（错峰单调与终点收齐、快照/插值四形态、补间不重放进场、结构变化回退、
  惯性开停、减动效跳过）；
- 文档站二维/三维 API 与「设计规范」（新增「动画」段）同步。

### @wil-works/evoke-charts — 安全加固

- **evoke-charts**：`setSpec` / `update` 对不可信 JSON 产物的 `__proto__` 键免疫；
  SVG 导出的渐变颜色补 XML 转义。

## [business-ui 0.8.0] — 2026-09-17

### @wil-works/evoke-business-ui — 新增 EbContextMenu 右键菜单

- **区域右键即菜单**：默认插槽包裹触发区域，区域内右键在光标处弹出（自动
  阻止浏览器默认菜单）；视口边缘自动反向弹出并钳位，菜单过长走内部滚动，
  不遮出屏不裁切；
- **items 配置驱动**：`label` / `icon` / `command` / `disabled` / `divided` /
  `danger` / `children`（一级子菜单：悬停延时展开、点击父项亦可展开；子菜单
  Teleport 至 body 独立挂载，不被父菜单裁切，视口右侧放不下自动翻到左侧），
  点击菜单项抛出 `command` 并自动收起；
- **命令式调用**：`ref.open(event | { x, y }, itemsOverride?)` 在任意
  contextmenu 处复用同一菜单实例并按目标切换菜单内容，`close()` / `visible`
  程序化控制，`visible-change` 监听显隐；
- 关闭时机收口：点击菜单项 / 点击外部 / ESC / 页面滚动与窗口缩放均收起，
  浮层内部滚动不受影响；z-index 走全局队列；
- 14 项行为级测试（弹出语义/菜单项形态/子菜单独立挂载/命令式/关闭时机/禁用）。

## [ui 0.10.1] — 2026-09-16

### @wil-works/evoke-ui — EvSection 新增 width 定宽档

- **区块级定宽居中**：`width` 四档 `narrow`（920）/ `default`（1152）/ `wide`（1360）/
  `full`（通栏，默认），视口超过档位宽度后区块居中、不再撑到屏幕边缘，窄于档位
  自适应收缩并自带两侧留白；整页组装时无需再外包 EvContainer；
- 与 EvContainer 共用同一套档位表达式与 `--ev-container-width` 令牌，
  ConfigProvider 整站调整容器宽时同步生效；默认 `full` 保持既有页面不受影响；
- 2 项行为级测试（默认不带档位类、定宽与 align/snap 共存）。

## [ui 0.10.0 / business-ui 0.7.0] — 2026-09-16

### @wil-works/evoke-business-ui — 新增 EbOtpInput 验证码输入框

- **方框式 OTP 输入**：N 个方框（`length`，1~10）逐位输入，输入自动前进、
  退格自动回退并清除前一位，方向键 / Home / End 在方框间移动；
- **整段粘贴自动分配**：在任意方框上粘贴完整验证码，从该位起逐位分配并聚焦
  末位；`type=number` 时移动端唤起数字键盘，首框启用 `one-time-code`
  autocomplete，iOS 短信验证码自动填充（经 input 事件进来的多字符）同样
  自动分配；
- **形态完备**：`masked` 掩码显示（已填位圆点）、`status=error` 错误态、
  尺寸三档、`autofocus`；接入 Form 表单契约（size / disabled 继承，
  change 时机触发校验）；expose `focus / blur / clear`；
- 14 项行为级测试（输入/粘贴/退格/方向键/过滤/掩码/禁用/回显/清空），
  7 语言包补 otp 文案（键位奇偶守卫通过）。

### @wil-works/evoke-ui — 新增 EvOtpInput 验证码输入框

- 与 business-ui `EbOtpInput` 同 API 面（EvChart/EbChart 双名先例）：
  方框式逐位输入自动前进、粘贴整段自动分配、masked 掩码、number/text 双
  类型、one-time-code 自动填充；官网设计语言落位（--ev-* 令牌明暗一体，
  悬停边框轻加深、聚焦主色描边）；`error` prop 独立控制错误态；
- 9 项行为级测试覆盖输入/粘贴/退格/掩码/禁用/回显。

### examples — 新增 ebui-admin-scaffold 中后台脚手架母版

- **五模式应用壳，实时切换**：`sidebar` 经典侧边栏 / `double-sidebar` 双栏侧边栏 /
  `top-nav` 顶部导航 / `mixed` 混合布局（顶栏一级 + 侧栏二级）/ `mixed-double`
  混合双栏（顶栏一级 + 图标栏 + 二级面板）；菜单树与路由同源单文件配置；
- **框架能力全家桶**：明暗主题（useDarkMode View Transitions 渐变）、中英双语
  （脚手架字典 + ConfigProvider 注入库内文案同步切换）、多标签页（路由自动
  登记、可关闭、关闭激活页跳邻居）、全局搜索（Ctrl/⌘+K EbCommandPalette 检索
  页面与快捷操作）、主题定制抽屉（EB_THEME_PRESETS 预设 + 自定义色实时生成
  整条色阶 + 密度切换，全部 localStorage 持久化）、Toast 通知系统（EbNotify
  统一 `notify()` 出口 + 顶栏铃铛历史中心）；
- **母版资产化**：README 提供「复制-改字段」五步指引（替换 pages / 字典 /
  request 即可投产）；演示页覆盖仪表盘（EbStatCard + EbChart）、成员/订单
  列表（EbTablePage 数据代理实战）、表单页、关于页；设置全量持久化；
- 浏览器实测五模式切换 / 明暗 / 双语 / 命令面板 / 列表页数据代理零错误；
  全仓 95 文件 1489 项测试保持全绿；`pnpm example:ebui-scaffold` 启动
  （端口 8630，组件库源码级 alias 联调）。

### @wil-works/evoke-business-ui — 新增 EbTablePage 表格页 + EbDataTable 高度自适应

- **新增 EbTablePage（表格页）**：CRUD 列表页整页封装，四区结构——页头
  （title/description + header/extra 插槽）→ 查询区（`fields` 内建 EbSearchFilter，
  或 `search` 插槽自定义表单，作用域 `{ params, search, reset, loading }`）→
  工具栏（作用域 `{ selection, selectionCount, refresh, clearSelection }`）→
  表格 + 分页（复用 EbDataTable）；
- **数据代理**：`request` 交给内部 useTable（分页 + 请求状态 + 竞态保护）——
  翻页/换容量自动重查（换容量回第 1 页）、查询合并筛选回第 1 页、重置恢复
  `defaultParams`；`remote-sort` 把列排序写入 `sortPropKey/sortOrderKey` 参数
  （asc/desc）以当前页重查，`remote-filter` 把列筛选收敛为 `filterParamKey`
  参数回第 1 页，关闭即走表格内建客户端排序过滤；SearchFilter 重置后自带的
  合并查询经抑制标记收敛为单次请求；列插槽原样透传；
- **EbDataTable 新增 `fit`**：根节点撑满 flex 父容器剩余空间，ResizeObserver
  实测表格区高度写入 EbTable 的 `height`——「高度撑满剩余空间、多出内部滚动、
  不整页滚」一条 prop 落地，与 `virtual` 组合承载万级满屏表格；环境无
  ResizeObserver（jsdom/SSR）自动降级不锁高；EbTablePage 默认 `fit` 开；
- 14 项行为级测试（数据代理联动/查询区抑制/插槽上下文/fit 降级），全仓
  95 文件 1489 项测试全绿；组件文档 table-page.md 入列（侧栏 ↔ 页面零断链），
  文档站 SSR 全站构建通过。

### @wil-works/evoke-ui / @wil-works/evoke-business-ui — TS 存量迁移第三刀：命令式 API 四件套转 TS（阶段 3 第 3 档）

- **message / notify / msgbox / loading 目录桶 index.js → index.ts**——
  `EbMessage` / `EbNotify` / `EbMsgbox` 这类「函数 + 静态方法」形态以
  `interface MsgboxFn` + `as` 断言收敛，调用与静态两侧均获补全；
- **公开选项/句柄类型导出**：`MessageOptions` / `MessageHandle` /
  `NotifyOptions` / `NotifyPosition` / `NotifyHandle`、`MsgboxOptions` /
  `MsgboxResult` / `MsgboxMode`（alert/confirm/prompt 重载与 app 直传形态
  `hasAppContext`（`_context` 真值判定）类型保真）、`LoadingOptions` /
  `LoadingHandle` / `LoadingDirectiveValue`；
- **运行时逐字等价**：`columns[position]` 非 null 断言保留原失效语义、
  v-loading 的 `vm.exposed.setVisible` 不加可选链、SSR 提前返回形状不变；
  `component-entries.mjs` 目录桶入口改为探测 `index.ts`（兼容 index.js），
  守卫测试、vite 多入口与类型存根三者继续对齐；
- 两包 vue-tsc --noEmit 通过，全仓 94 文件 1475 项测试全绿。

### @wil-works/evoke-ui / @wil-works/evoke-business-ui — TS 存量迁移第二刀：directives 全量转 TS（阶段 3 第 2 档）

- **4 个指令 .js → .ts**：evoke-ui `v-reveal`，business `v-copy` /
  `v-infinite-scroll` / `v-permission`；宿主元素自定义属性（`__evCopyHandler`
  等）以交叉类型收敛，指令统一 `Directive<宿主元素, 值类型>` 泛型标注；
- **公共类型导出**：`RevealOptions` / `CopyValue` + `CopyDirectiveValue` /
  `InfiniteScrollValue` / `PermissionValue` + `PermissionDirectiveValue`，
  TS 消费方在模板与指令注册处获得补全；运行时行为逐字保留
  （`v-copy` 原始值经 `String()` 归一与原 DOMString 转换结果一致，
  `v-permission` 的 `el.disabled` 写入走显式断言）；
- 两包 vue-tsc --noEmit 通过，全仓 94 文件 1475 项测试全绿。

### @wil-works/evoke-ui / @wil-works/evoke-business-ui — TS 存量迁移第一刀：utils + composables 全量转 TS（阶段 3 开工）

- **两包共 35 个模块 .js → .ts**：evoke-ui（utils 2 + composables 9）与
  business-ui（utils 7 + composables 17，含 `color.ts` 试点外的全部工具层），
  对应 TS 迁移计划阶段 3 优先级第 1 档（纯函数与 hooks，零 UI 风险）；directives
  留待第 2 档；
- **公共 API 类型化**：`useTable` 泛型化（`TableData` / `TableFetcher` /
  `UseTableOptions<T>`，list/items/rows 三形态收敛）、`useFloating` /
  `useFocusTrap` / `useTeleport` 等 options 接口化、`usePermission` 判定入参
  `PermissionRequirement` 联合类型、主题工具导出 `EbThemeConfig` /
  `EbThemePreset` / `DensityMode`、`useConfigProvider` 定义 `LocaleMessages` /
  `ConfigProviderContext`（locale 文案树含字符串数组叶子）、`useSizeProp` /
  `useFormItem` 表单契约接口化；运行时行为逐字保留（含 `useLocale` 字符串/
  数组叶子取键得 undefined 的既有语义、`setSeries` 不过滤空槽位等）；
- **产物与消费端无感**：Vite 产物仍是纯 JS（esbuild 只剥类型），两包
  vue-tsc --noEmit 全量通过，d.ts 产出链路（说明符改写 + 子路径存根）不变；
  全仓 94 文件 1475 项测试全绿；内部引用全部无扩展名，源码/测试/文档站/
  示例工程零残留 `.js` 引用。

### 工程 — 视觉回归三站扩展：business / charts 站基线 + 两站暗色轮次

- **business 站 8 页 + charts 站 6 页 darwin 基线**——页面遴选沿用 ui 站原则
  （排除强随机/时钟驱动内容：countdown、chatbot、ai-* 等不收）；business 收首页 /
  组件总览 / button / form / data-table / menu / 设计规范 / 内嵌图表页，
  charts 收首页 / line / bar / pie / mixed / dashboard 案例；
- **暗色轮次**——business 站 4 页（`bd-dark`）+ charts 站 2 页（`cd-dark`）：
  暗色经初始化脚本在页面脚本运行前写入 localStorage，DocLayout 挂载时统一应用
  `html.dark`，图表首帧即按暗色渲染；
- **三 project 分端口架构**——ui 4173 / business 4174 / charts 4175，baseURL 按
  project 下发，spec 内统一相对路径；图表页 settle 加长至 1800ms 覆盖 canvas
  入场动画（rAF 驱动，`animations:'disabled'` 管不到）；`pnpm visual` /
  `visual:update` 语义升级为重建三站全量跑，`--project=business` 可单站执行；
  余项：CI 走 Playwright Docker 镜像统一字体。

### @wil-works/evoke-business-ui — 视觉修正

- **修复 filterable 选择器家族的输入光标错位**——占位/已选文案与搜索输入框各占
  `flex:1` 平分触发器行宽，聚焦后光标悬在行中间、与占位文本之间隔着一大段空白
  （Select / Cascader / TreeSelect 同病）。统一改为标准形态：聚焦搜索时占位 span
  让位（`v-show`），输入框占满整行，占位文案由原生 `placeholder` 承载——光标起点与
  占位文本起点严格一致，输入即原地替换；Cascader 的 readonly 输入补上
  `:not([readonly])` 防非 filterable 模式误展开；multiple 标签容器改自然宽度，
  标签后紧跟光标。
- **修复 Cascader / TreeSelect / TimePicker / TimeSelect 弹层不跟随页面滚动**——四个组件
  打开时只做一次性定位（裸 `update()`），从未启动 useFloating 的 autoUpdate 监听，页眉
  一滚弹层就脱离触发器原地不动；现统一改走 `show()`（定位 + 启动 autoUpdate），关闭时
  `hide()` 停止监听防泄漏；与 Select / DatePicker / Tooltip 等既有跟随行为对齐（已用
  浏览器实测：滚动前后弹层与触发器相对偏移恒定）。
- **弹层触发器滚出视口时自动关闭**——useFloating 新增 `onReferenceEscape`（top<0 或
  bottom>视口高即触发），表单浮层家族全量接线：触发器滚进吸顶顶栏后方时弹层自动收起，
  不再悬空叠在站点顶栏上（有意不走抬高顶栏 z-index 路线：弹层与模态共用 z 计数链，
  抬顶栏会连弹窗遮罩也盖不住顶栏）。

### @wil-works/evoke-ui — 视觉修正- **激活涟漪重做：实体色影向外扩展，不再染输入面**——聚焦瞬间一层与输入体同形状的
  实体色影（box-shadow spread 驱动）自边缘向外扩展约 6px 后消散：保留「实体扩展」的
  涟漪质感，但只落在输入体边界之外，不再整块输入面被主色染蓝、不遮内容；圆角自动跟随
  输入圆角令牌，错误态跟随 danger、`html[data-eb-ripple='off']` 与 reduced-motion 关闭
  均保留；覆盖面不变（input / select / textarea / cascader / date-picker / input-number /
  time-* 全家族）。

### @wil-works/evoke-ui — 视觉修正

- **EvAiPromptBox 跨浏览器激活态归一**：输入区屏蔽 Chrome / Safari / Firefox 的默认
  聚焦环与 iOS 触控高亮（`outline: none` + `-webkit-tap-highlight-color`），焦点指示
  统一由输入台的渐变描边承担；工具按钮保留键盘 `:focus-visible` 环。

### @wil-works/evoke-business-ui — AI 输入台与工作台（大模型调用形态组件化）

- **新增 EbAiPromptBox（AI 输入台）**：模型选择 pill（输入台上方居中，menu 语义 +
  外点/Esc 关闭）+ 场景 chips（选中映射输入台内可移除 tag，再点取消）+ 能力开关
  （aria-pressed ghost 钮，深度思考/联网等词汇表由使用方定义）+ 额度胶囊 + 附件 +
  字数统计 + 发送/停止双态钮；`send` 一次交出完整上下文
  `{ text, scene, capabilities, model, attachments }`——组件不内置任何请求，transport
  由使用方注入；16 项行为级测试。
- **新增 EbAiConsole（AI 工作台）**：欢迎标题（highlight 渐变高亮词）+ 示例问题
  （send 直发 / fill 填充两态）+ AiPromptBox + Chatbot 家族会话区全接线；首次发送后
  欢迎区收起、会话展开；`engine` 受控传入或内部自建；`transport(content, attachments,
  context)` 注入模型调用，context 携带输入台完整上下文；9 项行为级测试。
- **useChatEngine 小扩**：`sendMessage` 增第三参 `context` 原样透传 `onSend`，存量调用
  零感知。
- 命名注意：编排组件的调用入口刻意命名为 `transport` 而非 `onSend`——后者与 Vue
  `emit('send')` 的监听器约定同名，会被当监听器二次调用。

### @wil-works/evoke-ui — 新增 EvAiPromptBox（AI 输入台，官网设计加强版）

- 与 business-ui `AiPromptBox` 同 API 面（EvChart/EbChart 双名先例），官网设计语言落位：
  输入台 focus 时 `--ev-gradient-hero` 渐变描边点亮（双背景 border-box 技法，暗色同步），
  chips/额度胶囊走 --ev-* 令牌明暗一体；停止钮为内绘 CSS 方块（核心图标集无 stop）；
  默认图标仅用 evoke-ui 核心集合（plus/close/check/wallet/arrow-up/chevron-down），
  场景与能力 icon 由使用方传入且需在图标集内。
- `send` 交出上下文后由使用方编排（官网自由拼装定位，不内置会话流）；11 项行为级测试。

### 文档

- business 站新增「AI」分类与 AiPromptBox / AiConsole 两页（AiConsole 页含 mock 流式
  transport 的可交互演示）；ui 站站点区块新增 AiPromptBox 页；三页全过 SSR 构建。
- **新增示例「AI 运营助手工作台」**（examples/ebui-example-ai，端口 8629）：AiConsole 嵌入
  AppLayout 后台骨架的完整工作台——场景路由回复模板、深度思考流（appendThinkContent →
  stopThinking）、联网检索引用、附件上下文提示、停止生成（清计时器 + setMessageError，
  生产换 AbortController）；文档页 + 全屏中心 + 示例总览/路线图三处登记。
- **新增 ui 站案例「AI 产品首屏」**（cases/ai-landing）：EvAiPromptBox 做营销首屏主交互的
  即问即答形态——展示体标题渐变高亮、大输入台、示例直发、就地流式作答面板（面板头展示
  「场景 · 能力 · 模型」上下文元信息）、能力带与免费额度；案例页 + 全屏窗口 + 侧栏登记。

### @wil-works/evoke-business-ui — 基础能力补全：虚拟滚动集成与表格行内编辑（ROADMAP 收官双项）

- **Select 数据模式 + 虚拟滚动**：新增 `options` 数据驱动模式（无需手写 EbOption，下拉由
  组件渲染，label 缺省回退 String(value)）；叠加 `virtual` 走 EbVirtualList——万级选项只渲染
  可视窗口（窗口外选项不注册、aria-activedescendant 自然静默，键盘滚动自动把高亮项带回
  窗口）；过滤 / 键盘 / 多选 / allow-create / 预选中定位全链路兼容；插槽注册模式行为不变
  （含首帧空注册表与空态共存的时序语义）；新增 10 项数据模式 / 虚拟回归。
- **Table 虚拟滚动**：`virtual` + `rowHeight`（默认 48）占位行方案——单一 table 结构、
  colgroup 列宽、sticky 固定列、多选、行级键盘导航全部保留；上下占位行撑开总高，窗口行
  携带绝对索引（stripe / 键盘索引不漂移），键盘跨窗口自动滚动对齐目标行；视口无布局环境
  （SSR / 测试）时退化为全量渲染；需配合 height / maxHeight；新增 5 项虚拟回归。
- **Table 行内编辑**：EbTableColumn 新增 `editable`——单元格点击进入编辑，Enter / 失焦提交、
  Esc 取消、值未变化不发事件；提交直接更新行数据并 emit `cell-change`（row / prop / value /
  oldValue / $index）；formatter 只影响展示，编辑回写原始值；default 插槽列不受 editable
  影响（复杂编辑器自行承载）。
- **DataTable 承接**：Column 配置新增 `editable` 透传（配置 slot / stack 的列保持自定义
  渲染），`cell-change` 事件重发；虚拟滚动经既有 `tableAttrs` 透传即可用。
- 新增测试文件 select-virtual.test.js / table-virtual.test.js（21 项），全仓 90 文件
  1425 项全绿。

### @wil-works/evoke-business-ui — ROADMAP 收尾批：a11y / 倒计时 / 国际化与工程化配套

- **DatePicker 完整键盘导航（a11y 深化收口）**：日历网格升级 grid 语义（gridcell /
  aria-selected / aria-current="date" / aria-label 完整日期 / aria-disabled）+ roving
  tabindex 巡历——方向键移动一天 / ±7 天跨周、Home / End 周首尾、PageUp / PageDown 翻月、
  Shift+PageUp / Down 翻年、Enter / Space 选中、禁用日自动顺延跳过；跨月巡历面板自动翻页
  且焦点保持（区间面板左右联动与按钮翻页同规则）；触发器 combobox 语义（aria-expanded /
  aria-controls / haspopup="dialog"），面板 role="dialog"，Enter / ↓ 打开并把焦点送进网格、
  Esc 关闭且焦点回归输入框；新增 12 项键盘 / aria 回归（全文件 37 项）。
- **新增 EbCountdown 倒计时**：目标时刻倒计时，`format` 令牌 HH（总小时可超 24）/ mm / ss，
  title / prefix / suffix / valueStyle 与 Statistic 同族；走秒 `change`（剩余毫秒）、归零
  `finish` 单次触发，value 变更重走计时，无效输入零值兜底；10 项行为级测试 + 文档页。
- **国际化扩至 7 语言包**：新增韩语 `ko` / 西班牙语 `es` / 葡萄牙语 `pt`（自 zh-CN 全键集
  翻译）；新增 locale-packs.test.js 键位奇偶守卫——任一语言包缺键 / 多键即刻红。
- **EbSectionCard 文档页补齐**：基础 / 关闭内边距 / header 插槽三演示 + Props / Slots 表；
  组件文档口径核对收官——侧栏 ↔ 页面零断链，154 个注册名全覆盖（50 个子组件挂父组件页，
  移动组件在 mobile/、图表在 chart/ 板块）。
- **WCAG 对比度符合性说明**（guide/accessibility.md）：基于导出令牌按 WCAG 2.1 公式实测
  明暗两套 14 组前景背景对比——正文 / 标题 AAA，语义状态文字 AA 及以上；已知缺口如实披露
  （暗色语义底×白字、placeholder、明色语义色仅大字号档）并给出使用建议。
- **SSR 兼容性声明**（guide/ssr.md）：常设验证 = CI 中 VitePress SSR 构建全站演示页；
  声明浏览器 API 时机约定、storage 静默降级、Teleport 弹层即客户端、测量类组件与命令式
  API 边界。
- **设计规范页**（guide/design.md）：色彩（语义 + 中性 + 8 扩展色）/ 4px 间距网格 / 字号
  字重行高 / 圆角阴影五档 / 动效时长缓动，全部对应 `--eb-*` 令牌取值。

### 工程 — 全仓收尾配套

- **CI 接入 typecheck**：双包新增 `pnpm typecheck`（vue-tsc --noEmit，编辑器同口径），
  根脚本递归执行；CI 新增 Typecheck 步骤（构建期 d.ts 生成是第二道类型关）。
- **覆盖率统计落地**（ROADMAP 第 7 条统计面）：`@vitest/coverage-v8` + `pnpm test:coverage`
  （text / html / lcov，排除样式与 locale），保守阈值入配置防整体回退（基线：语句 65.8 /
  分支 58.1 / 函数 71.9 / 行 67.9，88 文件 1404 项全绿）；CI 新增 Coverage 步骤并存档产物。
- **设计令牌导出**（ROADMAP 第 6 条）：`pnpm tokens:export`（scripts/export-tokens.mjs）
  从两库令牌源文件解析明 / 暗两组（按包命名空间过滤，跨库映射层不计入），生成 W3C Design
  Tokens 草案格式 JSON 至 `design-tokens/`（明色全量 336 项 + 暗色覆盖 155 项），可直接被
  Figma Variables 插件消费。
- 文档演示页 `docs/--port/` 意外空壳目录清理。

## [ui 0.9.0 / business-ui 0.6.0] — 2026-09-15

### @wil-works/evoke-ui — 类型声明与按需子路径导出（v1 质量线首刀）

- **完整类型声明**：vue-tsc 全量产物（`dist/types/`，镜像 src 结构）——61 个组件
  的 props 从 `defineProps` 运行时定义推断（含 JSDoc 悬浮提示），composables 返回
  值、directives、`install` 均有类型；主入口 `import { EvButton } from
  '@wil-works/evoke-ui'` 与编辑器补全开箱即用；
- **按需子路径导出**：61 个组件逐一独立入口（`dist/<name>.mjs`），
  `import EvButton from '@wil-works/evoke-ui/button'` 只解析该组件与其依赖，不触达
  其余组件；子路径与主入口共享同一组件实例（无双实例陷阱），共享模块收敛
  `chunks/` 不对外；
- **消费端零负担**：`.vue` 类型说明符统一改写为 `.vue.d.ts`，普通 `tsc`
  （bundler 解析）无需 vue-tsc 或 `allowArbitraryExtensions` 即可解析全部类型；
  `exports` 主入口补 `types` 条件、新增 `./*` 通配双通道、`sideEffects` 声明
  css 保证 JS 全量 tree-shaking；
- 构建链翻新：vite 多入口（入口清单从 `src/index.js` 解析，`component-entries.mjs`
  单一事实源）→ `vue-tsc --emitDeclarationOnly` → `post-types.mjs`（说明符改写 +
  子路径类型存根）；`typescript` / `vue-tsc` 入 devDependencies；守卫测试锁定
  「组件清单 ↔ 子路径映射 ↔ exports 面」三者一致。
- **视觉回归基建落地**（ROADMAP 第 4 条）：根级 `@playwright/test` + `visual/`
  截图对比，吃文档站构建产物（`pnpm visual` / `visual:only` / `visual:update`）；
  首批 ui 站 6 个稳定页（首页 / 按钮卡片告警图标 / 企业官网案例），动画禁用 +
  字体就绪 + 懒加载图片落定三重确定性保障，复跑零差异、换基线必红已双向验证；
  基线随仓库走（darwin），CI 接入时切 Playwright Docker 统一字体。

### @wil-works/evoke-business-ui — 类型声明与按需子路径导出（v1 质量线首刀跟进）

- **完整类型声明**：vue-tsc 全量产物（`dist/types/`）——153 个组件入口 + 命令式
  API（EbMessage / EbNotify / EbMsgbox / EbLoading）+ composables / directives /
  主题工具 / 格式化工具；`EbChart` 经 evoke-charts 外部重导出（其类型待 charts 包
  跟进，消费端 `skipLibCheck` 下无感）；
- **按需子路径导出**：153 个组件 + 4 个命令式 API 桶独立入口
  （`@wil-works/evoke-business-ui/button`、`/message`），与主入口共享同一组件
  实例；共享模块收敛 `chunks/`；全量图标 `remix-full-paths` 保持动态加载，
  按需导入不误拖 1.7MB 全量路径数据；`full-icons` 子路径补 `types` 条目；
- **消费端零负担**：与 evoke-ui 同面——`.vue` 说明符改写 `.vue.d.ts`、exports
  `types` 条件 + `./*` 通配、`sideEffects` 声明 css；
- **顺手修两处命令式 API 类型脚枪**：`EbMessage.success/info/…` 与
  `EbNotify.success/…` 快捷方法的 `options` 参数补默认值（运行时本就容忍缺省，
  类型化后从「必传两参」回归可选）；构建链追加 `vue-tsc + post-types`，
  `typescript` / `vue-tsc` 入 devDependencies（锁 TS 5.9——vue-tsc 3.3 不兼容
  TypeScript 7）；守卫测试同 evoke-ui（EbChart / EbListy 别名豁免）。
- **chatbot 升级为行为级测试（30 项）**：useChatEngine 状态机全流程（发送守卫 /
  流式管线状态迁移 / 重新生成截断重发 / 错误标记）、utils 纯函数（simpleMarkdown
  标题列表引用代码块与 XSS 转义、copyToClipboard 双路径）、chatMarkdown 协议引用
  chip 与配置面、ChatMessage / Chatbot 动作条事件逐级转发、Sender 守卫；测试揪出
  并修复两处真问题——`completeMessage` 的 `startTimeMap` 以原始对象为键而
  `find` 拿到响应式代理导致**回复耗时从未被记录**（`toRaw` 修复），`ChatAttachments`
  对缺失 `type` 的附件直接渲染崩溃（类型守卫兜底）。

### @wil-works/evoke-business-ui — 发布链路排雷、a11y 收口与文档全覆盖

- **运行时依赖全量 external 化**：dayjs / highlight.js / marked /
  @floating-ui/dom / async-validator 不再打进产物（此前主入口 2.4MB，仅
  highlight.js 就内联 1500+ 处），主入口降至 72KB（gzip 17KB）；正则外置
  覆盖 `dayjs/plugin/*` 子路径导入，消费端按 dependencies 正常解析，
  消除双份运行时；
- **发布链路排雷**：`publish:pkg` 脚本由 npm publish（不改写 `workspace:^`
  协议，误发即装不上）改为 pnpm publish；版本随类型工程升 0.6.0，顺带
  修正线上依赖漂移（0.5.0 发布时 charts 尚为 0.4.x，caret 区间锁死旧版）；
- **修复 menu 键盘可达性**：menuitem 的 tabindex 两个分支均为 -1，整个
  菜单键盘不可达；非禁用项回归 tabindex=0（与 sub-menu 同口径），附回归
  测试；
- **command-palette 滚动锁收口**：直操 `body.style.overflow` 绕过引用计数，
  叠在 dialog 上关闭时会提前解锁；改走 useLockScroll，新增叠加计数回归；
- **守卫脚本补盲**：check-token-rule 增抓单段 ev-*/ew-* 裸类名（负向环视
  排除 --ev-/--ew- 令牌尾巴）、--ev-* 豁免收紧为 `--ev-*: var(--eb-*)`
  真实映射行、devDependencies 入依赖白名单（typescript / vue-tsc 显式
  登记）；compat-check 新增 src/components ↔ src/index.js 导入交叉校验，
  新组件漏导出构建即失败；
- **文档站**：警示横幅 37px 定高改 min-height + 实测高度回写
  --bd-devwarn-h，窄屏两行文案不再压顶栏；姊妹库组件数漏网口径
  （49）统一为 60。
- **a11y 批次**：tabs 方向键/Home/End 页签切换（自动激活、禁用跳过，
  此前仅 Enter 可用）；select 触发器补 combobox 语义（role +
  aria-expanded/haspopup/disabled）、选项列表补 listbox/option +
  aria-selected/disabled；dropdown 触发器（fallback 与 split-button
  两形态）补 aria-haspopup/aria-expanded；tour 的 scrollIntoView 加可选
  守卫（jsdom / SSR 无布局环境不再抛错）；
- **测试缺口回填**：新增 a11y.test.js（tabs 键盘 / select·dropdown aria /
  useFocusTrap 圈闭六例：初始焦点、Tab/Shift+Tab 循环、容器外拉回、
  焦点归还、Esc 回调）与 coverage.test.js（tour / mention / auth /
  comment 零覆盖组件补测）；chatbot ChatMessage 的 copy/regenerate 由
  「存在即过」改为真实点击断言（剪贴板桩化，与 jsdom 环境解耦）；
  command.test.js 补 transformVNodeArgs 重置防御，notify / msgbox
  幽灵实例与 overlay 同防。
- **select combobox 模式补完**：选项带稳定 DOM id 并注册进上下文，
  触发器补 `aria-activedescendant`（键盘高亮/已选定位实时同步）与
  `aria-controls`；非过滤模式打开后焦点保持在触发器上（补 tabindex），
  activedescendant 变化才可被读屏播报；顺带修一处选项注册竞态——
  「隐藏寄存区 → popper」迁移会重建实例，注册表改为按 value 替换式
  收敛到当前 DOM 代（旧实现首占去重会残留已销毁实例）；
- **table 行级键盘导航**：行采用 roving tabindex（首行可聚焦、focusin
  同步焦点位、数据缩减回钳首行），↑↓/Home/End 移动行焦点，Enter/Space
  等价点击（与指针点击同一 row-click 载荷，data-table 经由
  eb-table 的 row-click 自动透传）；移除空壳 chart/ 目录。
- **文档补页第一批（8 页）**：StatCard / StatRow（数据展示）、EmptyState
  （反馈）、PageHeader / CommandPalette（导航）、Msgbox / Notify /
  Loading（反馈，含 $confirm/$prompt 承接、输入校验、distinguishCancelAndClose、
  service 与 v-loading 双用法）；至此无文档组件从 28 降到 20。

## [charts 0.6.0] — 2026-09-15

### @wil-works/evoke-charts — AI 生成面五层收口：SPEC_RULES 能力规则词全量补齐 + 案例页入 MCP 目录

- **SPEC_RULES 清单式补齐**：散点增强（quadrant / scatterTrendline / jitter /
  pointLabels / facet）、雷达（radarRingFill / radarStacked）、K 线（candleMa /
  candleMaColors / candleUpColor / volumeData）、桑基 nodeAlign、箱线 / 直方 /
  热力（boxHorizontal / binConfig / heatmapSortBy）、折线增强（stackAreas /
  step / connectNulls / showValues / markLines / markAreas）、瀑布 / 漏斗 /
  环形的快捷口径——此前这些字段只在 schema 里可查、没有使用时机规则词，
  模型按「不用 schema 之外的字段」的约束不会主动使用；few-shot 新增散点
  四象限 + 趋势线示例（自一致测试把关）；
- **MCP 目录收录案例页**：generate-catalog 接入 EXAMPLES_NAV，10 个完整场景
  案例页（看板 / 监控 / 报表 / 教学等）可被 list / search 检索，AI 能直接引用
  真实组合用法。

### @wil-works/evoke-charts — 命中链路收口：图例/甘特/桑基缓存 + Enter 触发 click + SVG 旋转文本保真

- **hover 命中链路最后两处重算清零**：图例 bounds（每次 move 全量 measureText
  重排）与甘特 / 桑基命中布局（逐任务 Date.parse / 拓扑松弛迭代）改按输入键控
  缓存；甘特 / 桑基命中函数接受预计算布局（可选参数，向后兼容）；
- **键盘 Enter / Space 触发 click**（§13.7 期 3 部分）：在键盘巡历落点触发数据点
  `click`，与指针点击同一事件载荷；期 3 其余（散点 / 饼族巡历、触屏手势）留待
  后续；
- **exportSVG 旋转文本保真**：旋转 / 切变上下文下的 text 元素改带 `transform`
  矩阵（x/y 回填本地坐标）——此前雷达维度标签等旋转文本导出 SVG 后会横排；
- 日历热力 DST 安全性复核：日期已统一锚定本地正午（`calendarNoon`），23/25
  小时日不会跨日偏移，确认为既有设计、无需改动。

### @wil-works/evoke-charts — 大数据量渲染：折线 min-max 抽稀（§16）+ 悬浮重绘合帧

- **折线 / 面积数据抽稀**：像素点数超绘图区像素列 2 倍时，路径按像素列做
  min-max 抽稀——每列保首/末/最小/最大四个代表点，峰谷像素级不丢，绘制调用
  从 O(点数) 降到 O(宽度)（6000 点实测 lineTo 从 6000+ 压到 ≤2900）；平滑、
  阶梯、面积基线与 showValues 标签（含两两避让，同步降到 O(宽度)）都在代表点
  上执行；断段跨列保留；命中 / tooltip / 指针与键盘悬浮仍走全量数据；DESIGN
  新增 §16 定则；
- **悬浮重绘合帧**：悬浮引发的全量重绘合帧到动画帧调度，同一帧至多一次全绘——
  指针高速扫过大图时不再逐事件同步重绘（此前每跨一个类目就全绘一次）；
  DESIGN §13.2 补记该调度约定。

### @wil-works/evoke-charts — 去重复与边界回访：hover 链路缓存 / 键盘巡历（§13.7 期 1–2）

- **键盘巡历落地**（DESIGN §13.7 期 1–2）：图表容器可聚焦（空态 / 错误态除外，
  聚焦显示贴内缘焦点环），直角系类目图支持 **←/→**（横向条形图 **↑/↓**）在类目间
  步进悬浮、**Home / End** 跳首末——合成坐标走指针悬浮同一管线，准线、tooltip、
  aria-live 播报与 `hover` 事件全通道一致；焦点离开即清态；散点 / 饼族 /
  关系图族留待期 3；
- **hover 链路缓存**：`getPadding`（每次 mousemove 被调 2–3 次，每次经轴量程
  全量扫数据）与散点命中点位（含抖动全点重算 + 全点距离扫描）改按引用键控缓存，
  悬浮期间零重算；就地 mutation 由 deep watch 与 `update()` 显式清空兜底；
- **静默边界改空态占位**：饼族全 0 / 负值、韦恩超 3 集合（无闭合解）此前留白
  画布，现在进空态占位；散点量程过滤 NaN（此前轴刻度全 NaN、整图静默空白）；
- **实现收敛（行为不变）**：涨跌色默认值收敛为 `UP_COLOR / DOWN_COLOR` 单一
  出处（此前 9 处硬编码）；标签截断二分算法 6 份副本合一（`truncateLabel`）；
  瀑布图累计口径 3 处实现合一（`waterfallSteps`，渲染 / 轴量程 / tooltip 命中
  共用）；环形内半径公式 2 份合一；图例估宽改复用统一文本估宽；tooltip 与光标
  间距、「成交量」隐藏键改用常量。

### @wil-works/evoke-charts — 安全与健壮性回访：tooltip 转义 / 大数据量 / 生命周期与 AI 面补齐

- **tooltip 默认模板转义**：类目名 / 系列名 / 数值等用户数据进 HTML 前统一
  转义（含颜色 style 注入面），labels 携带富文本标签不再能注入脚本；
  `tooltip.formatter` 仍为约定的 HTML 出口，行为不变；`exportSVG` 属性同步
  转义；
- **大数据量不再栈溢出**：全库 `Math.min / Math.max(...数组)` 展开改循环归约
  （`extent` 工具，NaN 传播语义一致）——约 10 万点以上散点 / 直方图此前直接
  RangeError，散点命中测试更是每次 mousemove 都在展开；
- **更新链路防卡死**：系列缺 `data` 字段不再让 watch 回调抛错卡死后续更新，
  渲染按空系列处理（此前渲染直接抛进错误态，watch 链路永久失效）；
- **实例 destroy() 清理补齐**：与组件卸载同面——window 监听移除、联动组
  注销、焦点 / 补间动画回收（此前 destroy 后全局监听与联动组泄漏）；
- **emphasis 挂载即生效、运行中可切换**：`options.emphasis` 首帧即生效；
  运行中增删自动补播 180ms 淡化缓动（此前运行中开启淡化不可见）；
- **桑基图只读用户数据**：节点 value 自动汇总进局部布局，不再回写
  `sankeyData`（此前污染调用方数据并多触发一次动画重绘）；DESIGN §3.5
  记载的 `sankey.nodeAlign` 同步落地——`justify`（默认）末端节点贴右缘、
  `left` 按拓扑深度；
- **仪表盘边界**：`gauge: 75` 数字简写生效（schema 一直允许、此前渲染空白）；
  `max: 0` 不再被吞、负区间正常、`min === max` 不再除零出 NaN；未知 easing
  名回落默认曲线，不再逐帧抛错；
- **AI / MCP 面补齐**：`generate_chart_spec` 工具的 `requirement` 参数生效
  （此前被完全无视，不参与选型）；schema 补齐 radarRingFill / candleMaColors /
  candleUpColor / quadrant / facet / jitter / valueFormat / heatmap 系列 /
  sankey 等一批已实现字段（AI 生成此前被「不用 schema 外字段」的规则引导
  避开这些能力）；SPEC_RULES 补 arcCircular / granularity / valueFormat 用法；
  few-shot 新增日历聚合与环形弧长示例；MCP catalog 收录指南页与 0.5.0 新
  图型页（venn / sankey / chord / arc / gantt 此前 list / search 发现不了）；
- 文档：interaction 页死链修复、设计页缓动（指数→五次）/ 刻度密度（26px→
  ≥24px）/ 监控带 left 口径与 DESIGN 对齐；api 表补 `palette` 行、legend
  左右位、gauge 数字简写、sankey.nodeAlign；README 补 0.5.0 图型、palette
  与 `scene-change` 事件；「20+ 图表类型」口径更新为 29 种；
- 新增健壮性回归（转义 / 大数组 / 缺 data / destroy / gauge / easing /
  nodeAlign）与 13 项图型覆盖冒烟（radar / heatmap / bin / bullet / waterfall /
  mixed / stacked-bar / area / doughnut / rose / sparkline / 横向条形 /
  arcCircular 此前零直接测试），全仓 80 文件 1263 项测试全绿。

### @wil-works/evoke-charts — 七项回访：区间切片 / 日历铺满与粒度 / 弧形环状归位 / 动效全面化

- **K 线 dataZoom 区间选择修复**：缩放切片此前只认 `labels` 数组，纯 candleData
  的图不切片（滑块动了图不变）；补 candleData 分支并让 `volumeData` 同步切片
  （此前长度不匹配还会静默关掉量带，表现为「数据缺失」）；
- **日历热力格子横向铺满**：格子改矩形、宽高独立自适应，不再两侧留白；
  新增 `calendar.granularity: 'day' | 'week' | 'month'` 三档视角（周/月为求和
  聚合），配合外置按钮可做「每日 / 每周 / 累计」切换；
- **雷达环底色改同心圆环带**：由外向内叠画交替浓淡（AntV 雷达示例同款），
  维度文本沿外圆分散四周与环带同圆心；
- **韦恩图主体放大**：半径预算按集合数分档（1–2 集合占绘图区高 46%、
  3 集合 30%），直径约占高度 92%；集合标签正文色优先；
- **旭日图标签配色**：正文色优先（浅色主题近黑），底色深到不可读才反白——
  逐层提亮的中间调不再出现糊白字（能用黑色就用黑色）；
- **弧形环状连接图归位弧长连接图**：新增 `type: 'arc'` + `arcCircular: true`
  （节点圆点 + 过圆心弧线，连线两端锚在节点圆点上不再留缺口）；文档章节从
  弦图页迁移到弧长连接图页，DESIGN §3.7 同步归位；
- **悬浮强调全面缓动化**：柱族（柱/堆叠/条形/瀑布/混合）、箱线、K 线、漏斗、
  热力、日历、甘特的命中强调随 220ms 缓动淡入淡出（同色加深插值、不位移），
  仅十字准线与 tooltip 保持即时；DESIGN §13.2 定为全图型纪律；
- 分时图案例重写：主示例改为日内 5 分钟 K 线 + 量副图（折线版保留）；
  底部图例遇 dataZoom 滑块自动上移不再重叠；
- 文档更新：heatmap 页粒度切换演示、candle 页分时图重写、radar/arc/chord 归位、
  api 同步；全仓 78 文件 1240 项测试全绿。

## [charts 0.5.0] — 2026-09-14

### @wil-works/evoke-charts — 关系图族体验回访：弧向/动效/比例修正 + 弧形环状 + 日历热力

- **仪表盘弧向修正**：`startAngle` / `endAngle` 改按数学角约定解释（0° 在右、
  逆时针为正，同 ECharts；此前按 canvas 角直绘导致默认 220→-40 弧从下方走），
  默认形态恢复「进度弧走上方、开口朝下」的经典读法，半盘 180→0 呈 ∩ 形；
- **悬浮动效整体补齐**：桑基 / 弦图 / 弧长连接图的「强调相连、淡化其余」透明度
  档位随 220ms 缓动进出（出场保留命中索引播完回落再清，不再硬切）；图例悬浮 /
  `emphasis` 的 22% 焦点淡化全局随 180ms 缓动（`focusAnimProgress` 单一通道）；
  韦恩 / 雷达沿用既有缓动，DESIGN §13.2 划定「聚焦缓动族」与其余即时反馈边界；
- **主体比例优化**：弦图半径预算 40→30（外侧仅留标签带）、韦恩半径 0.35→0.38
  短边占比——弦 / 韦恩 / 雷达这类整幅读图的主体展示区域放大；弧长连接图弧顶
  距绘图区顶 ≥ 12px（峰值钳制），不再与标题重叠，节点行整体居中；
- **弦图新增弧形环状形态**（`chordMode: 'curve'`）：节点圆点 + 过圆心弧线连接
  （线宽 1.5–6 按关系值），适合节点多、关系稀疏的闭合网络；
- **甘特图进度标签清晰化**：宽条内嵌右缘（按条底色取对比色），窄条 / 里程碑
  外挂底色胶囊，不再与依赖线、今日线叠字；
- **分组箱线命中修正**：按类目轴取最近箱、命中带按并排槽位计——同组第二箱
  左半区即命中，不再被先声明的箱吞掉；
- **分面散点崩溃修复**：`renderScatterFacetChart` 漏返回数组导致
  `renderChart` 读取 points 报 `Cannot read properties of undefined`；
- **K 线 + 折线组合增强**：`candleMa: [5, 10]` 叠加 MA 均线（收盘价简单移动
  平均，图例 MA5/MA10 点选显隐，`candleMaColors` 覆写线色）；`volumeData`
  扩展支持 line / area（分时图：价格线上区、量柱下区按较前一刻涨跌着色，
  params 带 `volume`）；配合既有 `dataZoom` 组成行情工作台；
- **新增日历热力图 `type: 'calendar-heatmap'`**（GitHub 活动热力同款）：
  `calendarData [{ date, value }]` 按天一格（列=周、行=星期，`weekStart` 默认
  周一），月份标签、星期标签（默认一/三/五）、今日主色描边、右下「少—多」
  色阶（明暗两套绿阶，`calendar.colors` 可整列覆写），入场按列弹出，悬浮
  tooltip 报日期与数值；
- 新增 2 个测试文件（round2 / calendar）13 项，全量 15 文件 229 项全绿；
  文档站 heatmap 页新增日历热力章节、chord 页新增弧形环状章节、candle 页新增
  均线/分时/区间三案例，api/gantt/gauge/index 同步。

### @wil-works/evoke-charts — 关系与流动图族 + 散点/箱线/K线/仪表盘/雷达批量增强

- **新增桑基图 `type: 'sankey'`**：`sankeyData { nodes, links }`，节点按拓扑深度分列、
  高度即 max(入流, 出流)（缺省自动按链接汇总），流带宽度即流量、颜色继承源节点色；
  悬浮流带强调自身与同源同宿、其余淡出；图例点选节点隐去相连流带、剩余重新等比；
- **新增韦恩图 `type: 'venn'`**：`vennData` 单集合 + 交集行（`sets` + `value`），半径按
  √值等面积映射、圆距按交集面积二分反解（三集合三角形约束近似）；`vennHollow: true`
  空心形态；悬浮交集区两圆同时强调；
- **新增弦图 `type: 'chord'` 与弧长连接图 `type: 'arc'`**：`chordData` / `arcData`
  与桑基同构，连接带宽度即关系值、颜色继承源节点色；弦图节点弧默认均布
  （`chordByValue` 按值占比），弧长图为上半椭圆弧、线宽 1.5–6px 线性映射；
  悬浮连接带强调自身淡化其余，悬浮节点点亮相连全部关系；
- **新增甘特图 `type: 'gantt'`**：`ganttData { name, start, end, progress, milestone,
  dependsOn, color }`——行带任务条、进度左实右淡、里程碑菱形、依赖正交箭头、
  `ganttToday` 今日线；左侧任务名列实测自适应（80–180 夹取），底部时间轴自动抽稀；
  悬浮整行高亮 + 起止进度 tooltip；
- **散点图批量增强**：`pointLabels` 点标注（重叠自动让位）、`quadrant` 四象限
  （十字参考线 + 四角标签，中线缺省取均值）、`group` 颜色通道分组（图例按组聚合、
  点选整组显隐）、回归线自动标注 R²（`trendlinePerGroup` 按组各画一条）、`jitter`
  确定性抖动防同值重叠（0–20px，同数据同偏移）、`facet: true` 分面小倍数网格
  （每格独立量程）、`type: 'scatter-matrix'` 散点矩阵（n×n 变量相关性，对角格
  字段名）；散点点位渲染与命中测试收敛到同一口径（`scatterPointPositions`）；
- **K 线 + 成交量**：`volumeData` 开启副图（下部 24%，`volumeHeight` 0.15–0.4 可调），
  量柱颜色跟随当日涨跌、价格轴只量价格区；图例「成交量」点选隐去量带、K 线回铺全高；
  tooltip params 附带 `volume`；
- **仪表盘指针与深度定制**：`gauge.pointer { show, color, width, length }` 箭针随进度
  动画扫动、进度环默认淡化（`progressDim: false` 保持原样）；`axisWidth` / `tickCount` /
  `showTicks` / `tickMarks` / `valueFontSize` / `cornerRadius` 外观定制面，默认值维持
  既有形态；
- **箱线图扩展**：`group` 分组箱线（同类目并排、图例按组聚合）、`boxHorizontal` 横向
  形态、`showOutliers: false` 隐藏异常点；几何抽成 `computeBoxplotGeometry`（渲染、
  悬浮命中共用）；
- **雷达图交互增强**：`radarRingFill: true` 环带交替铺极淡底色；悬浮维度标签或轴顶点
  点亮该轴（轴线升主文字色、标签加粗、各系列顶点画实心点），进出 220ms 缓动；
  图例悬浮焦点系列线宽升至 2.5px；
- **x 轴拥挤三步策略**：`interval` 未显式指定时按标签实测宽自动抽稀（步距 ≥ 标签宽
  + 12、首末必留），全量展示时单标签超步距省略号截断；旋转时按旋转后占宽估算，
  不自动旋转（排版决策归使用方）；
- schema 注册 6 个新类型与配套数据字段；DESIGN.md 定稿 §3.5–3.11 视觉标准与 §4
  拥挤策略；新增 6 个测试文件（桑基/甘特/韦恩/弦弧/散点增强/批量增强），
  全仓 77 文件 1222 项全绿；文档站新增 sankey / gantt / venn / chord 四页，
  scatter / candle / gauge / boxplot / radar / api / 总览同步。

### @wil-works/evoke-charts — 漏斗图视觉整改（同色系递浅 / 末端不收针尖）

- **段色改同色系递浅**：原先逐层取多色相（蓝/绿/黄/浅蓝/橘红），五层读起来像五个并列
  类目，末层落到暖色还被误读成告警；改为取一个基准色相（`funnelData[].color` 显式
  指定优先，否则主题首色）按层序向背景方向混合——浅色主题向白 15%/层（上限 60%），
  暗色主题向黑 12%/层（上限 45%），与旭日图「分支同色系」同一机制（旭日按深度、
  漏斗按层序）。图例与悬浮命中共用同一取色口径；
- **底部收平边**：末层下宽等于自身宽度，不再额外收 50% 成针尖——极差 20 倍以上的
  漏斗（4860 → 212）尾层退化成一根针、看着像画坏了，现在收成一条平边；
- **新增 `funnelMinRatio`**（0–0.5，默认 0 = 严格等比）：极差悬殊时压缩尾段换可读性，
  宽度映射改为 `min + (1−min) × 值/最大值`，单调性不变；
- **段内标签文字色按段底色取对比度更高的一方**：段色逐层提亮后，写死反白会让浅段
  上的字糊掉，现按 WCAG 相对亮度在白字/深字间取高者（与旭日图、矩形树图同一规矩）；
- 占比按最大值折算（不再按首层，`pyramid: true` 反转时不会算出上千百分比），
  整数不补小数位（100% 而非 100.0%）；
- 悬浮反馈改为同色加深一档（向黑 8%），去掉原先的上浮 3px——层级/流程类图统一
  「聚焦加深、不位移」，与旭日图、矩形树图一致；
- 几何抽成 `computeFunnelGeometry`（渲染、图例、悬浮命中共用），新增 14 项漏斗
  单测（宽度口径 / 末端平边 / 明暗递浅 / 显式定色 / 压缩尾段 / 金字塔 / 标签对比色），
  全量 69 文件 1145 项全绿。

## [ui 0.8.0] — 2026-09-14

### @wil-works/evoke-ui — ComparisonTable 升级为双形态对比表 + 新增 EvBento 图文组合分区

- **ComparisonTable 吸收 compare 能力，不再有独立对比组件**：`columns` 列头扩展
  `image` / `colors`（配色点）/ `badge` / `tagline` / `href` / `price`+`priceNote`，
  基础定价档位照旧只用 label/note；新增 `groups` 按特性分组陈列（组标题行跨全表）；
  单元格新增**字符串数组多行**（一格讲多层信息）；`bordered` 选择网格边框——
  **默认改为现代无边框形态**（行分隔线 + 组标题分节，去掉旧全网格与外框），
  并加宿主样式屏蔽（文档站表格排版不再渗入成老式全边框表）；
  表格随产品数撑最小宽、窄容器横向滚动，不再出现挤压折叠；
- **新增 `EvBento` 图文组合分区**：Bento 卡片栅格，`span` 跨列（超出列数自动回落
  整行）/ `rows` 跨行 / `dense` 回填空隙；卡片图文上下结构，`imagePos: 'fill'`
  整卡铺图文字叠上；`tone` 提供 soft / primary / dark 卡面，`href` 整卡可点；
  `bordered` 加边框，内嵌图给高度上限防膨胀；**布局断点跟随父容器宽度（容器查询）**
  而非视口，嵌在窄栏里也正确回落，媒体查询仅作不支持时的兜底；
- 文档：comparison-table.md 重写为双形态说明，新增 bento.md（演示为虚构品牌与
  通用规格），侧栏与组件总览同步，组件数口径 59→60（compare 并入不再单计）；
  ComparisonTable 用例扩至 5 项、EvBento 4 项，全量 71 文件 1154 项全绿。

## [ui 0.7.1] — 2026-09-13

### @wil-works/evoke-ui — Alert 溢出保护：胶囊单行省略

- **胶囊（pill）形态单行语义**：超长文案省略号截断，不再换行撑破胶囊——title 与
  message 各自 nowrap + ellipsis，overflow:hidden 使 flex 收缩对内容生效；
- 常规形态加溢出保护：根元素 max-width 100%、消息位 overflow-wrap anywhere——超长词
  与 URL 就地断行，不再把宿主容器撑出横向滚动；
- 文档站滚动叙事指南清理「苹果式」表述，改「高端产品页」。

## [ui 0.7.0] — 2026-09-13

### @wil-works/evoke-ui — 滚动叙事：EvScrollScene 场景组件 + useScrollProgress 进度原语

- **新增 `EvScrollScene` 滚动场景**：外层按 `duration` 拉出滚动长度、内层 sticky 钉在
  视口——滚动条就是时间轴，下滚前进、上滚回溯（高端产品页的笔记本开合、分幕功能
  介绍这类叙事的地基）；进度经作用域插槽 `{ progress, reduced }` 与 CSS 变量
  `--ev-scene-progress`（0..1）双通道暴露，纯 CSS 用 `calc()` 消费（如
  `rotateX(calc(-92deg + var(--ev-scene-progress) * 92deg))`），canvas 刷帧 /
  `video.currentTime` 等 JS 消费走插槽值；
- `prefers-reduced-motion` 下进度钉在终态 1，页面静态呈现最终样子，宿主零判断；
  `disabled` 用于窄屏/打印降级——不拉高度不吸附、进度恒 0（变量仍输出，消费端
  calc 不至于失效）；`top` 给悬浮导航让位，吸附点推迟且进度几何自动跟随；
- **新增 `useScrollProgress(target, { offset })` 进度原语**（包根导出）：把元素穿越
  视口的程度折算成 0..1，rAF 节流的 passive 监听、SSR 安全；视差层、多元素错拍等
  自定义场景直接组装，几何语义与组件一致；
- **EvSection 新增 `snap` prop**：滚近时轻吸到视口顶（原生 scroll-snap proximity，
  温和可打断，不做滚轮劫持）；任一区块声明即经 `html:has()` 启用页面吸附，不支持
  `:has` 的环境优雅降级为普通滚动；内部滚动容器的分步展示新增 `ev-snap-y` /
  `ev-snap-start` 工具类；
- 文档：指南新章「滚动叙事」（随滚动开合的笔记本、分步功能区、自定义场景），
  动效页与 v-reveal 划清触发型/进度驱动型分工；组件新增 scroll-scene.md，
  组件数口径 58→59；场景测试 5 项（进度映射/双向回溯/吸附偏移/禁用/reduced-motion），
  全量 68 文件 1132 项全绿。

### @wil-works/evoke-ui — Slider 非格点初值的填充错位修复

- **修复「填充冒出圆钮」**：初始值不在 `min + k·step` 格点上时（磨砂实验室的
  雾面浓度：min=30、step=5、初值 72），原生圆钮被浏览器就近吸附显示（70），
  导轨填充却按原始值绘制（64.6%）——刷新后蓝色多出一截，拖动过才对齐；
  现在显示值（圆钮绑定与填充比例）统一吸附到最近格点，与原生行为一致，
  浮点步长（0.1 等）消除精度噪点；拖动派发的本来就是格点值，数据面无变化；
- 磨砂专题页实验室雾面浓度初值 72 → 70，示例代码与可见圆钮一致；
- slider 文档 API 段补吸附行为说明；新增吸附用例（整步/浮点步长），
  全量 67 文件 1127 项全绿。

## [ui 0.6.0 / business-ui 0.5.0] — 2026-09-13

### @wil-works/evoke-ui — 新增 Slider 滑块组件

- 新增 `EvSlider`：原生 range 之上的受控封装，键盘方向键可调（原生无障碍免费），
  导轨「已走过」部分着主色（`--ev-slider-fill` 渐变断点，Firefox 走原生
  `-moz-range-progress`）；焦点指示落在滑块圆钮上（全局 `:focus-visible`
  整框环按组件屏蔽）；
- v-model / `default-value` 非受控双模式（复用 `useUncontrolled`），拖动持续派发
  `update:modelValue` 与 `change`；`min` / `max` / `step` / `disabled` /
  `size`（small/default/large）齐备，`aria-label` 等原生属性透传到内部 input；
- 磨砂专题页「实时调节」实验室换装 EvSlider（原为裸 `<input type="range">`），
  三参数调节视觉与全站表单控件统一；文档新增 components/slider.md（基础用法 /
  尺寸与禁用 / API），侧栏与组件总览收录，组件数口径 57→58；新增单测 6 项，
  全量 67 文件 1125 项全绿。

### @wil-works/evoke-ui / @wil-works/evoke-business-ui — 磨砂参数化：saturate / tint 组件级参数

- 新增 `useGlassVars` 共用 composable，磨砂参数收敛为三个组件 prop（与既有 `blur`
  对齐，全部内联覆盖对应令牌、缺省跟随令牌、`0` 显式生效）：
  **`saturate`**（饱和度倍数 → `--x-glass-saturate`）、**`tint`**（底色浓度 % →
  `--x-glass-bg`，数字拼完整 color-mix、字符串透传可直接给颜色值）；
- 覆盖全部玻璃组件（evoke 14 / business 4），此前手写的 blur-only `glassVars`
  computed 全部替换为共用实现；Navbar 的滚动磨砂 `blur`（Boolean）语义不变，
  另获 saturate/tint 参数；
- 用法从此免写令牌：`<EvCard glass :blur="28" :saturate="1.8" :tint="60">` ；
  铁律脚本抓出 business 底色令牌名误写（--eb-bg-container 不存在，实为
  --eb-bg-color）——隔离检查再立一功；
- 文档 13 个组件页 API 表补 `saturate` / `tint` 行；磨砂专题页实验室改为
  `<EvCard glass :blur :saturate :tint>` 参数化演示，示例代码随滑块同步；
  两库各补 useGlassVars 单测（10 项），全量 1119 全绿，双包构建通过。

### @wil-works/evoke-ui — ConfigProvider 磨砂作用域做实（global:false 真局部化）

- **`glass` 此前无视 `global` 一律写 `html[data-ev-glass]`**，多个局部演示会互相拔开关；
  现在 `global: false` 时玻璃开关写在包裹元素上，作用域限定子树，互不污染页面其余部分；
- 玻璃配方的属性选择器去 `html` 前缀（`[data-ev-glass='on'] .x`），html 与包裹元素两种
  宿主通配， specificity 仍高于组件基底样式；business-ui 四组件同形对齐；
- 边界：局部作用域不覆盖 Teleport 到 body 的弹层（脱离包裹树），弹层请用组件级
  `glass` prop；`global` 默认路径行为不变，卸载仍还原 html 属性；
- 文档同步 config-provider API 行与磨砂专题页描述；测试补局部作用域三例。

### @wil-works/evoke-ui / @wil-works/evoke-business-ui — 弹层滚动锁定防抖动升级

- **锁定期间优先上 `scrollbar-gutter: stable`**（html 内联，支持性探测）：滚动条消失但
  视口布局宽度不变，文档流内容与 `position: fixed` 元素（固定顶栏、警示横幅等）
  都不再位移——原 padding 补偿只能稳住文档流，fixed 元素在经典滚动条环境
  （Windows、系统"始终显示滚动条"）下仍会横跳；
- 不支持 gutter 的浏览器回退原 padding-right 补偿方案；evoke-ui 侧对齐 business
  补出 `--ev-scrollbar-width` 变量供消费方补偿 fixed 元素；
- 语义化感知：macOS 覆盖式滚动条下 gutter 不占位，行为与之前一致；
- 两库滚动锁测试各补 gutter 路径 / 回退路径用例（`CSS.supports` 桩定），共 11 项。

### @wil-works/evoke-business-ui — EbNotify 堆叠偏移的元素定位加固

- **同列堆叠重排改为按类名定位通知本体**：`updateColumn` 原先取
  `container.firstElementChild` 直写 `top`——CI（node 22）环境下 @vue/test-utils
  的全局 `transformVNodeArgs` 会把 Transition 替换成 `<transition-stub>` 包装元素
  （仓库 vitest 配置 `isolate: false`，该状态跨测试文件持久化），命令式偏移落到
  包装层上、真实通知元素收不到，`EbNotify 同角堆叠` 用例稳定 NaN 失败；现改在
  容器内按 `.eb-notification` 类名定位，对包装层/桩/模板结构变化免疫，业务行为
  无任何变化；
- evoke-ui glass 测试的 teleport 查询 helper 同步加前置清扫（先移除历史残留节点
  再断言），隔离共享 jsdom 下其它文件残留对断言的干扰——与上述同属
  `isolate: false` 跨文件残留一类问题；
- **测试隔离翻正**：根 vitest 配置 `isolate: false` 改回默认的逐文件隔离——该配置
  曾让 VTU 全局改写器、图标注册表、localStorage 等模块/DOM 状态跨文件泄漏，是
  上述问题的温床；代价是全量测试耗时约翻倍（本地 ~4s → ~8s），换来对顺序敏感
  偶发挂的根治。压测：只洗文件顺序 seed 1/7/13/42 全绿。

## [ui 0.5.0 / charts 0.4.0] — 2026-09-13

### @wil-works/evoke-charts — 统一交互规范（DESIGN.md §13）落地

- **规范成文**：DESIGN.md 新增「交互规范」章节——三条总纲（悬浮即时无动画 /
  反馈走既有通道 / 克制）、光标语义分级、hover 行为矩阵（逐图型）、点选与焦点、
  缩放与框选、tooltip 内容细则、交互态生命周期、键盘与触屏路线图、事件契约表；
  并修正 §10 动效曲线描述（easeOut 为五次缓出，非指数缓出）；
- **常量单一事实源**：新增 `src/interactions.js`——焦点淡化 0.22、图例残影
  0.4/0.6、层级聚焦淡化 0.25、滚轮缩放系数 1.15 与窗口下限 2%、tooltip 间距与
  过渡曲线、补间默认 1200ms/easeOut 全部收口，渲染器与组件统一引用，测试对
  数值做快照把关防漂移；滚轮缩放抽为纯函数 `applyWheelZoom`；
- **新交互行为**：**Esc 清态**（清除悬浮 / tooltip / 框选拖拽，随之派发
  `unhover`）；**光标语义分级**（绘图区 crosshair、图例与工具箱 pointer、缩放
  滑块 grab / 拖拽中 grabbing）；**tooltip 空值行不渲染**（多系列全空不弹，
  K 线 / 箱线数组值不受影响）；
- 键盘导航（容器聚焦 / 方向键索引）与触屏捏合缩放列为路线图后续期次；
- 文档站「交互与联动」页新增「统一手势约定」章节并对齐事件表。

### @wil-works/evoke-ui — 磨砂全家桶：浮层/预览/导航接入 + 玻璃配方现代化 + blur 强度 prop

- **新接入七个组件**：Modal（面板）、ImagePreview（磨砂预览背景——遮罩减淡整幅雾化，
  关闭/箭头按钮同步玻璃化）、ActionSheet（标题/列表/取消栏连片统一取景，块间缝隙
  透出磨砂而非生页面）、Tabbar、NavBar（移动端页头）、Select（下拉面板）；
  ExecCard 此前有 `glass` prop 但样式缺失，本轮补齐落地；
- **玻璃配方升级**：新增 `--ev-glass-edge`（顶缘 1px 高光，液态玻璃质感）与
  `--ev-glass-border`（发丝描边替代实底描边）两组令牌，明暗各一档；Card 家族
  （card / article-card / pricing-card / profile-card / exec-card）统一换新配方；
- **刻制不透明风格豁免**：Card 的粉彩 tone / sticker / featured 不再被全局磨砂
  冲刷（沿用 pricing featured / profile plain 的既有先例）；
- **blur 强度 prop 对齐 business-ui**：全部 14 个玻璃组件支持 `blur`（number/string，
  px），内联覆盖 `--ev-glass-blur` 实现单组件独立调强度，缺省跟随令牌；
  Navbar 的 `blur`（滚动后磨砂开关，boolean）保持原语义不变；
- **顺手修复**：Tabbar 的 `barRef` 从未绑定到模板，占位高度测量（measure /
  ResizeObserver）一直空转，固定 50px 兜底；本轮接通；
- 测试扩至 18 项（弹层/预览/导航家族三态 + blur 内联覆盖 + 0 值显式生效），
  文档同步 config-provider 磨砂章节与各组件 API 行（Modal / ImagePreview 新增
  磨砂演示）；
- **磨砂单独成章**：docs-web 指南新增「磨砂玻璃」页——全局开关 / 三态 / 强度对比 /
  弹层与预览 / 覆盖组件 / 磨砂令牌 / 降级与豁免，config-provider 磨砂章节收敛为
  指引；各处演示背景弃用渐变换照片底（glass-forest / glass-ridge 两张入
  docs-web/public/images）——照片细节多，雾面质感对比才明显。

### @wil-works/evoke-charts — 内置色系一键应用（options.palette）

- **七套现代色系**：新增 classic 经典 / aurora 极光 / sunset 落日 / morandi 莫兰迪 /
  forest 林间 / ink 墨蓝 / candy 糖果，各带浅 / 暗两组 8 槽色值与适配场景
  （科技 SaaS、消费营销、人文报告、健康环保、金融政企、活动大屏）；classic 为
  当前缺省色板的固化版；
- **固定语义**：`options.palette` 填色系 id 即整图固定——系列色不再读取
  `--ev-color-*` 令牌，宿主换主色、换肤都不影响这张图；明暗换挡由色系自带
  （暗色同色相提亮），结构色（网格 / 轴文字）仍随宿主明暗保证可读；
- **取色优先级**：`theme.colors`（手工数组）> `palette`（内置色系）> 令牌跟随
  （默认）；schema 契约、渲染自检、AI 提示词规则同步收编，导出
  `CHART_PALETTES` / `resolveChartPalette` 供宿主生成换色菜单；
- 每套色系过 DESIGN.md §2.1 同款验收：取色顺序相邻色相差 ≥ 30°（S < 20% 灰调
  槽豁免）、暗色同色相提亮，测试把关；
- 文档站新增「主题配色」页（指南菜单入口）：一键试色演示、色系总览色板条、
  优先级与固定边界说明。

### @wil-works/evoke-charts — 双轴升为一等图型：mixed 页真双轴 + AI 面补齐

- **图型页与导航**：「混合图」页更名「混合图 · 双轴」，新增「双轴怎么开」章节
  （`series[].chartType` + `series[].yAxis` + 顶层 `yAxisRight` 三字段），三张示例
  全部改为真双轴渲染——此前页面宣称双轴但示例未开右轴，率线被量纲压扁；页内
  明确边界：值轴以左、右两根为限，暂不支持更多轴，line / area 同样支持双轴；
- **AI 面**：提示词契约（SPEC_RULES）新增双轴规则，few-shot 示例库补混合图
  双轴示例——模型路径照抄即得合法双轴 Spec，与确定性引擎的量级悬殊自动双轴
  （见上）互为表里；
- **API 参考**：`series` 字段补 `chartType` / `yAxis` 说明，新增 `yAxisRight` 字段行。

### @wil-works/evoke-charts — AI 生成引擎：年份维度与双轴混合

- **年份列自动认作时间维度**：`1970` 这类裸年份（含「2024年」写法）不再被当成
  数值度量混进系列。裸年份与普通数值同形，需「年份 / 年度 / 日期 / year / date」
  等时间语义表头才判时间，「人口 / 月薪 / 编号」这类恰好落在年份区间的列不受
  牵连；带分隔符的 `2024-01` 依旧无需表头；JSON 对象数组里的数值型年份同样认；
- **量级悬殊自动切双轴**：趋势语境下多度量峰值相差 ≥100 倍时改出混合图——最大
  度量柱走左轴、其余线走右轴，小度量不再被压成贴地直线；叙述注解只按左轴落位，
  右轴系列不参与，避免注解错位。

## [0.4.1 / charts 0.3.1] — 2026-09-13

> 本波起，三包 README 头部统一加上「开发迭代中，请勿用于生产环境」警示；
> 三站文档顶部也加了同样的横幅提示。

### @wil-works/evoke-ui — 首屏入场与滚动浮现动效放软

- **EvHero `reveal` 改纯 CSS 动画实现**：首帧即播、随页面绘制逐层浮现，
  不再等水合后才由 JS 加类（旧实现会先画出完整内容、瞬间隐藏再入场，观感发硬）；
  步进从 60ms 放宽到 90ms，位移时长 0.7s、强减速曲线，尾部有沉降感；
- **v-reveal 滚动入场同套曲线**：位移 0.7s 长尾减速 + 透明度 0.45s 先落位，
  上浮距离 14px → 20px，`left` / `right` 放宽到 24px；
- **修复 v-reveal 方向变体失效**：指令写入的 data 属性是遗留的 `data-ew-reveal`，
  与 CSS 的 `[data-ev-reveal=…]` 选择器对不上，`left` / `right` / `zoom` / `fade`
  四种类型一直退化成默认上浮，现已统一为 `data-ev-reveal`。

### @wil-works/evoke-business-ui — README 开发中警示

- README 头部加「开发迭代中，请勿用于生产环境」警示；无代码变化。

### @wil-works/evoke-charts — 旭日图标签旋转化 / 层级图聚焦强调

- **标签改 ECharts 形态**：各环（含内环）标签一律沿半径旋转、居中在自己的环带里，
  左半圆翻转 180° 保证从左往右读；不再把最外圈标签牵到盘外画引线——引线标签
  留给饼图/环形图；`showValues` 时数值作为第二行沿环厚方向堆叠；
- 标签容差：环厚 ≥ 12 且弦长 ≥ 11 且文字长度 ≤ 环厚 + 20px 才画，更长的名字
  交给 tooltip（不再硬塞、也不再整环无字）；
- **层级图统一「聚焦子树」强调**：悬浮某节点时它与其全部子孙保持原色、其余段
  与标签淡出到 0.25（220ms 缓动，切焦段不重播），被悬浮节点自身加深一档；
  旭日图与矩形树图同一套规则；
- 矩形树图顺带撤掉悬浮时的发光阴影（库里唯一的阴影例外），改为一档加深 +
  聚焦淡化，与「默认无阴影」原则一致。

### @wil-works/evoke-charts — 漏斗图标签与动效精修

- 段内两行标签行距放宽（中心 ±9px），放不下的判定收紧：梯形中位宽需留出
  两侧各 14px、层高需 ≥ 36px，否则自动转外侧引线标签
- 外侧引线标签纵向最小步进 36px 防重叠，虚线引线随标签位移斜连
- 动效：形状展开改 cubic ease-out 收尾；标签随进度平滑淡入
  （72% → 100% 区间 0 → 1），不再硬蹦出现

### @wil-works/evoke-charts — 旭日图重做（扇区收敛 / 同色系 / 标签外置）

- **子扇区收敛父扇区**：子节点扫角改按「父扇区扫角 × 该节点在兄弟中的占比」
  计算，兄弟首尾相接铺满父扇区——同一射线穿过的各层才是同一条路径。此前子层
  按整圆占比铺开，外圈整片越界压到别的分支上，配色与标签怎么调都救不回来；
- **环带回正**：取消按数值外延的花瓣与 66% 半径预算，各层厚度一致、最外圈是
  一条干净的圆；层与层、段与段之间 2px 背景色分隔；
- **分支同色系**：一级分支各占一个色相、子孙继承同一色相，按深度向背景方向
  混合（浅色主题向白 26%/层、上限 60%；暗色主题向黑 14%/层、上限 34%），
  外圈大面积不再刺眼，一条射线读下来是同一色族的深浅；
- **标签分层**：内环 12px 加粗水平排布；中间层沿半径旋转 10px（环带窄时允许
  轻微越界，不再整环无字）；最外层标签外置，与饼图共用同一套「径向 + 折线」
  引线、左右分列与 16px 纵向防重叠，放不下即隐藏、靠 tooltip 兜底；
  `showValues` 让外置标签带数值；
- **文字取反色改按 WCAG 对比度选**（原先按亮度阈值，逐层提亮后的中间调会被
  判成白字而看不清）；颜色混合统一输出 `#rrggbb`，`getContrastText` 同时认
  `rgb()` 写法——树图、热力图的内嵌标签一并受益；
- **悬浮命中与绘制共用同一份几何**（此前两边各自算半径，外环切片点不中），
  悬浮只加深同色一档，不位移、不引入强调色描边。

### @wil-works/evoke-charts — 散点图点图例

- `scatterData` 各点的 `label` 自动进入图例（着色与点位一致），图例点选可
  显隐对应散点；无 `label` 的点不进图例——「每个点是一个类目」的场景
  （基金风险收益、部门人效等）不再只能靠悬浮辨认
- 图例交互沿用既有 `toggleSeries` / `legend.interactive` 配置

### @wil-works/evoke-charts — 雷达图视觉升级

- 填充与面积图对齐同标准：整块平涂改**纵向浅渐变**（`@25% → @3%`），多系列
  叠加不再糊成重色块；悬停系列填充微增、线宽 2.5px
- 线宽 2px → 1.5px（与折线一致）；**顶点圆点默认不画**，`radarSeries` 项传
  `showSymbol: true` 才画（原默认全部顶点带大圆点）
- 各维度共用同一 `max` 时，最上轴旁自动标注环刻度数值（20/40/…），环代表
  多少一望即知；维度各自定 `max` 时不标注（环刻度会有歧义）

### @wil-works/evoke-charts — 修复：旭日图父节点省略 value 时只剩第一个分支

- `sunburstData` 父节点省略 `value` 时布局层直接读 `n.value` 得到 NaN——
  顶层角宽分配失效，**只有第一个分支的子层可见**（多分支数据被画成两三片的
  环形图模样），后续兄弟分支角度全部失效。现在父节点由子孙节点递归汇总，
  与文档「父节点可省略（由子节点汇总）」的承诺一致；显式 value 行为不变
- `showValues` 标注同步改用聚合值，父节点不再出现 undefined

## [charts 0.3.0] — 2026-09-12

> 单包发版波（workflow_dispatch charts）：仅 @wil-works/evoke-charts 0.2.0 → 0.3.0，
> business-ui / ui 版本不变。含**行为变化**：容器默认去边框、显式 ticks 升级为
> 硬上限，升级前请核对以下各节。

### @wil-works/evoke-charts — lint 视觉自检加深

- 无头渲染新增**文本重叠碰撞**检查：同一基线带内的两两文字（轴标签拥挤、
  注解互相遮挡）按估宽计算重叠面积，超短边 30% 记入 `text-overlap`
- 新增**自定义色板对比度**检查：spec 自带 `theme.colors` 时，明暗两套背景
  各自过 WCAG 图形阈值 3:1，不达标记入 `low-contrast`（默认色板为库级验证
  过的，不重复检查）
- 几何检查依赖 DOM canvas，SSR 环境自动跳过（`headless-skipped` 标记）

### @wil-works/evoke-charts — 图层逃逸口：layers 绘制钩子与 overlay 插槽

- 新增 `layers: [{ at, draw }]`：canvas 自定义绘制按锚点插入渲染管线——
  `back`（数据层之下）、`after-series`（系列之后、注解之前）、`front`（注解
  之上、图例之前，默认）；`draw(ctx, renderCtx)` 拿到与渲染器同一套
  `{ plotArea, theme, options, progress }`，自定义内容跟随主题与布局
- 新增 `#overlay` 作用域插槽：HTML 内容绝对定位铺满容器，默认
  `pointer-events: none`（子元素可自行开启），层级低于 tooltip；插槽参数
  `{ plotArea, theme, options }`，富文本旁白 / 自定义标记不必再硬塞进 canvas

### @wil-works/evoke-charts — 提示词示例库（few-shot）

- `buildChartPrompt` 默认附「## 示例」段：4 条「需求 → Spec」对照（折线 / 饼图
  / 横向条形 / 散点），由 `SPEC_EXAMPLES` / `formatExamples` 导出复用；
  `examples: false` 关闭
- 示例有自一致性测试把关：每条 spec 都通过 schema 校验与 lint 无 error，
  模型照抄不会抄出不合格配置

### @wil-works/evoke-charts — AI 生成引擎：数据直生 / 提示词契约 / 渲染自检

- 新增 `generateChartSpec(data, hint)`：CSV / TSV / 对象数组 / 二维数组 →
  Spec。自动推断列类型（时间 / 数值 / 类目，≥60% 命中率阈值）、按意图或数据
  形状选型（趋势 / 占比 / 排行 / 堆叠 / 关系 / 对比）、字段映射与图例组装；
  返回 `{ spec, report }`，report 给出选型理由与告警，数据不可用时报错不抛错
- `hint.narrative: true` 自动注入叙述注解：全局峰值 callout + 首系列末点环比
  delta（受单图 3 处注解预算约束）；`hint.hint` / `hint.title` 支持意图关键词
  （趋势 / 占比 / 排行 / 堆叠 / 关系 / 对比）
- 新增 `lintChartSpec(spec)`：交付前自检——schema 校验 → 焦点预算（注解 ≤3
  自动裁剪）→ 饼图扇区数建议 → 类目拥挤的单系列柱状自动转横向 → 无头渲染
  文本越界检查（依赖 DOM，SSR 自动跳过）；返回 `{ issues, spec }`（修后副本）
- 新增 `buildChartPrompt({ data, requirement })`：把 options JSON Schema、数据
  预览与硬性规则打包成提示词，喂给任意大模型后把返回 JSON 过 `lintChartSpec`
  自检、`setSpec` 回放——模型调用在宿主侧，包内零网络依赖
- 底层 `parseDataTable` / `parseNumeric` / `inferColumns` / `detectIntent` 一并
  导出，供宿主复用

### @wil-works/evoke-charts — scenes 编排时间轴：分幕 reveal / step / loop

- 新增 `scenes: { autoplay, loop, items: [{ patch, duration, hold }] }`：每幕一个
  options 浅合并补丁（顶层键替换），初始停在第一幕；`duration` 为该幕过渡时长
  （ms，覆盖全局动画），`hold` 为过渡后额外停留；`autoplay` 自动推进、
  `loop` 到尾幕回卷
- 组件方法 `nextScene()` / `prevScene()` / `gotoScene(i)`（首末幕夹界）与
  `getSceneIndex()`；事件 `scene-change`（`{ index, total }`）供宿主做进度指示，
  受控推进即可挂滚动叙事
- 新增 `getEffectiveSpec()`：返回当前实际生效的 Spec（含缩放切片与场景补丁，
  剔除 `__` 内部键），与 `getSpec()`（基底）对照可核对编排状态
- `setSpec()` 整体替换后场景重置回第一幕

### @wil-works/evoke-charts — 叙述注解 annotations[] 与焦点 emphasis

- 新增 `annotations[]` 五类型（直角系图表）：`text`（次要色斜体文字）、
  `callout`（旁注 + 1px 虚线引线 + 端点小圆点，8 向锚点）、`point`（r3 实心 +
  r6 外环固定高亮点，按系列名取色）、`delta`（三角符号 + 结论数字，涨跌色
  跟随 K 线涨跌约定）、`region`（类目区间 primary @6% 填充 + 左上斜体标签）
- 定位：`x`（类目值或索引）+ `y`（数值），或 `xPx` / `yPx` 像素定位（优先）；
  `offsetX` / `offsetY` 像素微调
- 新增 `emphasis: { series, dimOthers: true }` 焦点强调：焦点系列原样、其余
  系列降到 22% 透明度（与图例悬浮强调同一通道）；生效期间图例悬浮不抢占，
  移除即恢复
- 旧 `annotation: { texts, arrows }` 字段兼容保留，行为不变

### @wil-works/evoke-charts — Spec 契约：getSpec / setSpec 与 options JSON Schema

- 新增 `getSpec()` / `setSpec(spec)` 组件方法：前者返回当前 Spec 的深拷贝
  （可安全存储、diff，改副本不反噬图表），后者整体替换 Spec（清掉旧键与
  图例显隐、缩放等交互状态后重绘）——`update()` 管增量调数，`setSpec()`
  管换图
- 新增 `chartOptionsSchema`（options 的 JSON Schema 描述）与
  `validateOptions(options)` 轻量校验（返回 `ok` 与带 path 定位的
  `warnings`），均从包根导出，供宿主与生成端在存档 / 回放前自检
- dev 模式下组件对 options 自动做上述校验，非法配置在控制台去重告警
  （不阻断渲染，单实例最多提示 8 条）

### @wil-works/evoke-charts — 容器默认去边框（边框交宿主）

- `.ev-chart` 容器不再自带 1px 描边——是否加框、加多粗由宿主决定，图表只负责
  内容；原依赖默认边框做卡片观感的宿主请自行给容器加 `border`。
  `--ev-app-card-border` 退出图表令牌契约（容器面只剩 `--ev-bg-color` /
  `--ev-bg-color-overlay`）

### @wil-works/evoke-charts — y 轴刻度密度自适应、硬上限与量程余量

- 显式 `yAxis.ticks` 升级为硬上限：nice 步进产生的多余中间档自动抽稀
  （保留首末两端、整数倍步长），`ticks: 3` 不再溢出成 5 档
- 绘图高度不足时按「每档 ≥ 24px」自适应降密——64px 监控长条自动降到 2–3 档，
  刻度不再挤压；常规高度且未显式传 `ticks` 的图表保持原 nice 结果不变
- 自动量程余量改取「数据极差 10%」与「幅值 5%」较大者：内存 580±6 这类平直
  指标在零基线轴上不再顶满绘图区上缘；显式 `min`/`max` 不受影响
- 横向条形图左留白按最宽分类名自适应（同一 40–140 契约）——「线下门店」这类
  分类标签不再被截成「线下…」；显式 `padding.left` 优先
- 新增 `yAxis.width` / `yAxisRight.width`：显式定轴槽宽（px），列表/批量小图场景
  多图传同一值即统一绘图区起点，不再随各图刻度标签宽度漂移

### @wil-works/evoke-charts — tooltip 允许浮出矮容器

- 图表容器不再裁剪溢出（圆角下沉到 canvas 与浮层自身）：容器高度装不下
  tooltip 时（监控长条等 64px 小图）按视口剩余空间选上/下侧溢出显示，
  时间戳 / 大数值不再被截断；常规尺寸图表行为不变

## [0.4.0] — 2026-09-12

### @wil-works/evoke-charts@0.2.0 — 渲染设计升级与配色方案

> 本版含多项**默认值与行为变化**，升级前请核对：
> 1. `showSymbol` 语义反转——数据点圆点默认不绘制，需要圆点显式传 `showSymbol: true`；
> 2. 系列色不再读取 `--ev-color-success / -warning / -danger / -info` 语义色令牌——
>    经语义色改图表配色的宿主请改用 `--ev-color-series-1..8` 槽位（或 `applySeriesPalette`）；
> 3. 轴类图表默认右留白 40 → 24、标题改为左对齐——对像素级布局有依赖的页面请复查。

- 新增 `applySeriesPalette(palette)` / `clearSeriesPalette()`：把一套数据色板写入
  `--ev-color-series-1..8` 并派发 `ev-theme-change`（全图重绘）；`palette` 支持数组
  （明暗共用）或 `{ light, dark }`（随暗色自动换挡）——宿主接入图表配色无需各自
  实现令牌写入与事件广播
- 数据系列色板与状态语义色解耦：系列色改读专用令牌 `--ev-color-series-1..8`
  （逐槽回落成套数据色板，品牌蓝锚定、取材 AntV 经典系；暗色板同色相提亮）；
  槽 1 回读 `--ev-color-primary`，品牌换肤跟随不变
- 新增 `options.padding`（数字或 { top, right, bottom, left }）覆写绘图区静态留白，
  标题 / 图例 / dataZoom / 轴标题等 chrome 空间照常叠加；`xAxis.show: false` 时
  底部 46px 轴位预留自动收窄为 12px，隐藏轴的批量小图绘图区不再被压扁
- 左留白按 y 刻度标签实测宽度自适应（夹在 40–140，替代固定 65）——大数量级
  零截断，小量级不再浪费绘图宽度；尊重 `padding.left` 与 `yAxis.min/max`
- 新增平滑曲线：`series.smooth` / `options.smooth` 单调三次插值（Fritsch–Carlson
  限幅），曲线过每个数据点且无过冲；SVG 导出同步支持
- 折线渲染设计升级（对齐云控制台观感）：数据点圆点默认不绘制（悬浮点仍以空心圆环
  标注，十字准线与 tooltip 不变）、默认线宽 2 → 1.5、标题左对齐 13px/600、
  图例改细圆角短横条、y 轴刻度新增「标签 + 短横」对位标记、dataZoom 滑块精修
  （遮罩裁剪圆角轨道 + 面板底手柄）
- 错误态字符图标替换为内联 SVG 警示圆环

### @wil-works/evoke-business-ui@0.4.0 — 图表配色与双注册名

- 主题工具新增 `setSeriesPalette(colors)` / `clearSeriesPalette()` / `getSeriesPalette()`：
  写入或清除 `--ev-color-series-1..8` 并派发 `ev-theme-change`（图表即时重绘）；
  `resetTheme` 一并清除系列槽位；持久化沿用 `eb-theme-config` 存档通道
- `EbConfigProvider` 新增 `series` prop（≤8 色数组），支持 `persistTheme` 持久化联动
- 模板同时支持 `<ev-chart>` / `<eb-chart>` 组件名（同一图表引擎）

### @wil-works/evoke-ui@0.4.0 — 主题配置支持图表系列色板

- `useThemeConfig` / `ConfigProvider` 新增 `series`（≤8 色数组）：
  `resolveThemeVars` 写入 `--ev-color-series-1..8`，`setSeries()` 应用或清除，
  配合 evoke-charts 的数据色板解耦，主题工具可整体切换图表配色

## [0.3.2] — 2026-09-11

### @wil-works/evoke-business-ui — Tooltip 箭头纯三角化与暗色可读性修复

- **修复箭头显示为菱形残角**：原「旋转方块 + overflow 裁剪」结构对亚像素渲染敏感，
  部分环境下整颗菱形露出、不呈纯三角；改为 `::before` 填充 + `::after` 描边双层
  border 三角，随方向贴浮层边缘、不依赖任何裁剪
- 箭头配色走新增的 `--eb-arrow-color` / `--eb-arrow-edge` 令牌（默认值落浮层根，
  主题可覆盖）：深色主题描边与填充同色，浅色主题保留 1px 斜边描边
- **修复暗色模式白底白字**：is-dark 气泡底色原跟随 `--eb-text-color-primary`，
  暗色下该令牌翻转为浅色导致不可读；暗色下改用浮层抬升面 `--eb-bg-color-overlay`，
  箭头随底色

### @wil-works/evoke-business-ui — 容器组件新增 blur 磨砂强度 prop

- **组件级磨砂模糊半径**：card / dialog / drawer / section-card 新增 `blur`
  （number | string，px），内联覆盖 `--eb-glass-blur` 令牌实现单组件独立调节，
  缺省不产出内联样式、跟随令牌（14px）；仅磨砂生效时应用
- dialog 内联模式（appendToBody=false）补齐 glass 类绑定，与 Teleport 分支行为一致

### @wil-works/evoke-business-ui — Card 交互反馈降噪

- **悬浮边框不再用强调色，仅轻微加深**：hoverable 卡片悬浮时边框由
  `--eb-color-primary-light-5`（主色浅阶）改为 `--eb-border-color-dark`
  （中性色深一档，明暗主题自动适配），避免与可点击强调语义混淆
- **默认悬浮移除位移动效**：不再上移、移除按压缩放，悬浮反馈仅剩
  边框微深 + 投影；组件不再自带 transform，需要浮起/缩放等效果时
  由使用方自行叠加自定义样式实现

## [0.3.1] — 2026-09-11

### @wil-works/evoke-business-ui@0.3.1 — README 同步 eb-* 命名

- 随 0.3.0 发布的 README 未同步更名，仍沿用旧命名：`EvMessage` / `EvNotify` /
  `EvMsgbox` 命令式 API 示例、`<ev-button>` / `<ev-input>` / `<ev-data-table>` /
  `<ev-icon>` 模板示例、`--ev-color-primary` 换肤示例全部更正为
  `Eb*` / `eb-*` / `--eb-*`
- 新增「图表」使用段：`EbChart` 随库注册无需单独安装、需引入
  `@wil-works/evoke-charts/styles`、主题/暗色/运行时换肤自动跟随
- 仅文档修正，代码无变化

## [0.3.0] — 2026-09-11

### @wil-works/evoke-business-ui@0.3.0 — 全线更名 eb-* 与图表能力独立（破坏性）

- **组件名整体切换 `Ev*` → `Eb*`**（如 `EvButton` → `EbButton`，模板标签
  `<ev-button>` → `<eb-button>`），类名 `ev-*` → `eb-*`，令牌 `--ev-*` → `--eb-*`，
  主题事件 `ev-theme-change` → `eb-theme-change`，持久化键 `ev-theme-config` →
  `eb-theme-config`，密度/磨砂属性 `data-ev-*` → `data-eb-*`，
  locale 键路径 `zhCN.ev.*` → `zhCN.eb.*`，`EV_THEME_PRESETS` → `EB_THEME_PRESETS`；
  compat-check 改为校验 Eb 注册表纯度 + EbChart 别名。
  升级方式：组件名与标签、类名、令牌前缀同步替换
- **图表改为依赖独立包**：以 npm 依赖引入 `@wil-works/evoke-charts`，
  对外以 `EbChart`（`<eb-chart>`）提供，样式仍从 `@wil-works/evoke-charts/styles` 引入；
  样式包内置 `--ev-*` ← `--eb-*` 映射适配层，换肤时同步派发 `ev-theme-change`，
  两库同用时图表自动跟随业务主题、暗色与运行时换肤；business-ui 不再自带图表实现
- **输入涟漪升级为实体色层**：`focus-ripple.css` 由「双圈细环 scale 扩散」改为与
  evoke-ui 同款的实体涟漪——与输入体同形状的实体色层（z-index: -1 衬底）自框体
  向外扩展约 4px 后消散（0.7s 单次，圆角随扩散同步放大且跟随输入圆角令牌
  `--eb-input-border-radius` 适配定制圆角，避免直角与圆角偏差），
  错误态跟随 danger 色（`--eb-field-ring-color` 可覆盖）；
  覆盖 eb-input__wrapper 家族与 eb-select__wrapper，`data-eb-ripple='off'` 开关不变
- **主题切换移至顶栏**：明暗切换由侧边栏底部的开关改为顶栏右侧的图标按钮
  （`isDark` / `@toggle` 接口不变；`#theme-toggle` 插槽仍可整体覆盖，渲染位置跟随到顶栏）。
  同时消除侧栏收起/展开时 footer 高度瞬跳造成的抖动，折叠按钮「收起」文字改为随宽度过渡淡入淡出；
  侧栏菜单激活态去掉左侧竖条指示器，仅保留激活背景色 + 文字变色
  （`--eb-sidebar-indicator` 令牌随之移除）；侧栏 LOGO 区与菜单之间增加默认 12px 间距
- **明暗切换过渡动效**：`useDarkMode` 的 `toggleDark` 优先走 View Transitions 整页交叉淡入淡出
  （浅→深 / 深→浅柔和过渡），不支持的浏览器与 `prefers-reduced-motion` 用户自动退化为直接切换
- **EbMenu 折叠/展开动效与滚动条修复**：`collapse` 模式下菜单文字随容器宽度淡出收拢/淡入展开
  （时长与侧栏宽度过渡同步 0.45s，负 margin 抵消 gap 保证图标居中），修复此前折叠后文字被
  侧栏裁切露出的破相；菜单项 padding 参与过渡；折叠宽度补 `max-width: 100%`，
  消除宿主容器略窄时的 1px 横向溢出导致的自绘横向滚动条；
  侧栏折叠按钮补 `white-space: nowrap`，消除展开初期文字折行引起的 footer 高度抖动
- **铁律检查扩面**：`check-token-rule` 扫描范围从仅 `src/` 扩至 `src/ + test/`
  （business-ui 另含 `examples/` 示例工程）；类名正则收紧，
  修复 `el-col`/`el-row` 等单词类名因缺少尾随连字符而漏检的盲区
- **business 文档站**：全站演示改为 `eb-*`；`/chart/` 分区以 `ev-chart`
  演示 charts 独立包并注明 business 集成方式

### @wil-works/evoke-ui@0.3.0 — 全线更名 ev-* 与官网新组件（破坏性）

- **组件名整体切换 `Ew*` → `Ev*`**（如 `EwButton` → `EvButton`），
  类名/令牌 `ew-*` / `--ew-*` → `ev-*` / `--ev-*`，磨砂属性 `data-ew-glass` → `data-ev-glass`，
  暗色持久化键 `ew-theme` → `ev-theme`；从此与 evoke-charts 共享 `--ev-*` 令牌面，
  图表在其站点内自动跟随主题。docs-web 全站与测试/脚本同步完成前缀切换。
  升级方式：`Ew*` 组件名改为 `Ev*`，令牌与类名前缀同步替换
- **聚焦动效改为实体涟漪**：input / textarea / select / search-box 聚焦（select 含展开下拉）时，
  原双重 1px 波纹环（连续两次扩散，视觉上像细线闪烁）替换为单次实体涟漪——一块与输入体同形状的
  实体色层（`z-index: -1` 衬底）自框体向外扩展约 4px 后消散（0.5s，先扩展后消散，非环线非光晕）；
  同时移除常驻焦点环（input / textarea 聚焦环与错误聚焦环、select 展开环），
  聚焦态只保留主色 1px 边框，search-box 保留其原有浮起阴影；
  错误态色层自动跟随 danger 色（`--ev-field-ring-color` 令牌可覆盖）；
  `data-ev-ripple='off'` 全局开关与 `prefers-reduced-motion` 自动停用行为不变；
  顺手修复 select 展开态动效此前不受 `data-ev-ripple` 开关控制的问题
- **EvWaterfall 瀑布流**：新增 `EvWaterfall`，多列瀑布流布局，条目按「最短列优先」分发，
  列高随内容比例自动均衡（`columns` / `gap` / `radius` 可调）
  - items 支持 url 字符串或 `{ src, alt, caption, ratio, width, height }`；
    未声明比例时按 4:3 占位、图片加载后按真实比例重新归位；
    声明 `ratio`（高/宽）或 `width/height` 则首屏即按真实比例排布
  - 默认图片卡：底部 `caption` 渐变蒙层、hover 缩放，点击打开 EvImagePreview 灯箱
    （`preview` 可关，关闭后仅派发 select 事件）
  - `#item` 作用插槽（参数 `{ item, index }`）完全接管单元格，
    可承载任意高度不一的内容实现内容瀑布流
- **文档**：新增 Waterfall 组件页（基础用法 / 列数与间距 / 蒙层与声明比例 / 自定义内容瀑布流）；
  组件总览补齐此前漏列的 Article / ExecCard / ImageWall / ImagePreview / Modal / BorderBeam，
  首页搜索补齐对应条目；组件总数口径统一为 57（首页 49、总览 48 为旧口径）
- **EvCodeBlock 语法高亮 / Markdown 组件**：
  - **弹层滚动锁定防抖动**：新增共享 `useScrollLock`（引用计数，支持多弹层叠加），
    锁定期间按滚动条宽度为 body 补偿 `padding-right`，
    消除「滚动条消失 → 视口变宽 → 内容回流」的抖动；Modal / ImagePreview / ActionSheet 统一接入
  - **BorderBeam 静态描边**：`EvBorderBeam` 自带 1px 细描边（box-shadow 实现，
    `--ev-border-color-light`，圆角自动跟随），流光未扫过时卡片仍有边界
  - **Markdown 组件**：新增 `EvMarkdown`（渲染）与 `EvMarkdownEditor`（编辑器）
    - 解析器零依赖内置（markdown.js）：标题/段落/有序·无序列表（缩进嵌套）/引用/
      分隔线/GFM 表格（含对齐）/围栏代码块 + 行内格式（加粗/斜体/删除线/行内代码/链接/图片）；
      代码围栏复用 EvCodeBlock 高亮分词器（js/json/shell，auto 识别）
    - 安全模型：原文全量 HTML 转义后渲染，链接/图片地址仅放行安全协议，
      阻断 `javascript:` 注入，v-html 安全
    - 编辑器：工具栏快捷排版（Ctrl/⌘+B / I 快捷键）、`split` 双栏实时预览与
      `toggle` 编辑/预览切换、v-model、placeholder/height/disabled；
      编辑区聚焦不做主色光环（屏蔽全局 ：focus-visible 焦点环），由面板边框加深一档承担反馈
    - 核心图标集新增 8 个工具栏图标（bold/italic/strikethrough/heading/
      list-unordered/list-ordered/code/markdown，72 个）
  - **内置语法高亮**：新增零依赖轻量分词器，覆盖 shell / js / json 三种语言
    （`language` 属性，默认 `auto` 按内容特征识别）；代码区按语义令牌渲染 token 配色，
    明暗主题自动跟随；原文全量转义后渲染，v-html 安全；默认插槽仍可整体覆写；
    代码块支持多行内容（提示符与代码行高对齐）；
    窗口控制点增加悬浮/按压反馈（悬停组显现 ×/−/+ 符号、单点缩放提亮）
  - **文档措辞**：macOS 窗框的「红绿灯」口语化表述统一改为「窗口控制点」；
    gauge 文档的「红绿灯」语义改为「状态灯（绿/黄/红）」

### @wil-works/evoke-charts@0.1.0 — 新增：图表能力独立包（已先行发布）

- **新包 `@wil-works/evoke-charts`**：Canvas 自绘图表引擎自 evoke-business-ui 整体迁出，
  以独立 npm 包发布（零运行时依赖、仅 peer Vue 3）。
  20+ 图表类型、交互（tooltip / 图例点选 / dataZoom / 框选 / connect 联动）、
  PNG / 真 SVG 导出与无障碍能力原样保留
- **组件命名 `EvChart`**：模板标签 `<ev-chart>`，类名 `ev-chart__*`；令牌读取面 `--ev-*`
  （系列色 / 表面 / 文字 / 边线 / 填充共 21 枚，任一缺失即整组回落内置色板），
  运行时换肤事件监听 `ev-theme-change`；`ev` 命名空间与 evoke-ui 共属基础生态，
  暗色跟随约定为 `html.dark` 下重映射令牌
- **主题适配层（business-ui 侧）**：evoke-business-ui 依赖本包并以 `EbChart`
  （模板 `<eb-chart>`）提供同一组件，其样式包内置 `--eb-*` → `--ev-*` 映射、
  换肤时同步派发 `ev-theme-change`，两库同用时图表自动跟随其主题、暗色与运行时换肤；
  单用图表库时按 README 声明 `--ev-*` 即可接入任意主题
- **工程**：新包自带 check-token-rule 铁律（禁第三方与跨库命名空间回流 + `--ev-*` 令牌
  完整性），挂入 build；CI 构建矩阵与 publish 工作流新增 charts；根脚本新增 `build:charts`

### @wil-works/evoke-charts@0.1.1 — README 去开发视角

- README 移除面向开发过程的说明（monorepo 管理声明、开发命令、仓库相对链接），
  内容改为纯使用视角；随本 Release 首次经 CI 发布

## [0.2.0] — 2026-09-11

### @wil-works/evoke-business-ui@0.2.0 — 企业级能力补全与主题动态配置

### Breaking

- **EvList 移除（废弃）**：对标 ant-design v6 以虚拟列表替代通用 List。`<ev-list>` 不再注册，
  迁移到 `EvVirtualList` / 别名 `EvListy`（`@load-more` → `@scroll-bottom`，骨架/空态改用
  EvSkeleton / EvEmpty 组合）；文档站保留 [废弃迁移页](docs/components/list.md)
- **令牌命名空间**：历史第三方命名空间令牌全量迁移为 `--ev-*`（含组件级变量）。若消费方直接覆盖过旧令牌，需按新名覆盖。
- **locale 键**：语言包内部命名空间 `el:` → `ev:`（使用 ConfigProvider 自定义语言包的业务方需同步）。
- **图标 API**：`getIconNames()` 移除第三方历史库别名。
- `vite build` 前新增 `check-token-rule` 铁律检查（禁止第三方组件库命名/依赖）。

### Added — 组件

- `EvVirtualList`：虚拟滚动基元（固定行高 / 动态实测、scrollTo、scroll-bottom、range-change）；
  同时以 `EvListy` 别名注册（`<ev-listy>` 等价 `<ev-virtual-list>`），承接 List 废弃后的迁移
- `EvStatistic`：统计数值（千分位/精度、前后缀与插槽、formatter、loading 占位、flip 数值翻动）
- `EvList`：业务列表（虚拟滚动、骨架、空态、无限加载）
- `EvAutoComplete`：输入联想（静态/异步数据源、防抖、过期丢弃、键盘导航）
- `EvTour`：新手引导（聚光遮罩、避让定位、键盘步进）
- `EvQrcode`：二维码（纯 JS 编码器 byte/M/v1-10 + Canvas 高清渲染，零依赖；命名注意：kebab-case 解析要求单大写段，避免连续大写如 `QR`）
- `EvMention`：@提及输入
- `EvFloatButton` / `EvFloatButtonGroup`：悬浮按钮与按钮组
- `EvComment`：评论（嵌套回复）
- `EvAuth`：权限容器

### Added — 工具类（Utils）

- **图标扩充 182 → 433**（`pnpm gen:icons` 重新生成静态数据）：新增品牌 Logo
  （wechat / wechat-pay ±fill、alipay、mini-program、qq、dingding、weibo、zhihu、bilibili、
  douyin、taobao、github、gitee、gitlab、google、apple、android、windows、chrome、visa、
  mastercard、paypal、vue/react/nodejs/java、openai、deepseek 等）、商务（图表/日历事件/公文包/
  徽章/客服/回复/名片）、财务（银行卡/人民币/安全支付/红包/优惠券/退款/保险箱/购物车）、
  开发、设备、媒体、文档、地图出行、用户组织、健康等常用类目；同时补齐薄弱分类
  （设计/编辑/天气/食饮/游戏运动/健康医疗等各 6-17 个，全部类目 ≥6）
- **文档站新增独立「图标总览」页**（/components/icon-gallery，侧栏「通用」分类）：
  全部内置图标按类目分组展示、搜索、点击复制、一键加载 Remix 全量 3229 个；
  页内含 Remix Icon 官网外链（remixicon.com）；IconGallery 组件补全 20 个类目的中文标签

- `formatNumber` / `formatFileSize` / `formatDate` / `formatRelativeTime` / `formatDuration` / `formatPercent`：
  B 端格式化工具，与组件零耦合、非法输入不抛错，从包根导出
- 文档站新增底部「工具」分类：工具总览 / 格式化 / 主题与颜色 / 组合式函数四个页面
- 文档站补齐已有组件的文档页：ConfigProvider（全局配置，通用分类）、Spin（加载中，反馈分类）、
  Mention（输入提及，数据录入分类）、BorderBeam（边框流光，能力增强分类）、Statistic（数据展示分类）

### Added — B 端生态

- `usePermission` / `setPermissions`：权限判定（精确/通配/任一/全部/自定义）
- `v-permission`：权限指令（remove / disable，热更新）
- `useTable`：列表页数据流 hook（分页/筛选/竞态保护）
- `v-copy` / `useClipboard`：复制（Clipboard API + execCommand 兜底）
- `v-infinite-scroll`：无限滚动指令
- `useFullscreen`：全屏

### Added — 主题能力

- `setPrimaryColor(hex)`：运行时换主色，7 档梯度 + rgb 三元组自动派生，图表自动重绘
- `setDensity(mode)` / `getDensity()`：密度三档切换（compact / default / loose）
- `ConfigProvider` 新增 `theme-color` / `density` / `permissions`
- 扩展分类色令牌：`--ev-color-ext-{cyan,teal,violet,magenta,indigo,lime,amber,slate}`（含 `-light` 派生）
- 图表色板/主题色实时读取 CSS 令牌，明暗与换肤自动跟随
- 表格/统计数字启用 `tabular-nums`
- `setSemanticColors(map)`：语义色（success / warning / danger / info）运行时部分更新，梯度规则同主色
- `resetTheme()` / `getPrimaryColor()`：移除注入令牌回到样式表默认 / 查询当前运行时主色
- `saveThemeConfig` / `loadThemeConfig` / `clearThemeConfig`：主题持久化（localStorage `ev-theme-config`）
- `EV_THEME_PRESETS`：常用预设色板，可直接生成换色选项
- **暗色感知梯度**：运行时注入的主色/语义色在 `html.dark` 下自动反向派生（light 档向深底混合，
  与暗色手调梯度同向），明暗切换跟随重注入，不再发灰发亮
- `ConfigProvider` 新增 `semantic`（语义色）与 `persist-theme`（持久化，存档优先于声明式配置）
- 文档站新增「主题定制器」页（/guide/customizer）：主色 / 语义色 / 密度 / 磨砂实时预览并生成等效配置

### Added — 动效与体验

- 输入/选择类组件聚焦边框波纹：`ev-input__wrapper` 家族与 `ev-select__wrapper` 聚焦时边框
  向外扩散两圈涟漪；`data-ev-ripple='off'` 全局关闭，prefers-reduced-motion 自动停用
- `ConfigProvider` 新增 `glass` / 组件级三态 prop：容器类组件磨砂玻璃质感（HTML data-attr 全局开关）

### Added — 排版与导航（对标 ant-design v6 盘点后补齐）

- `EvTitle` / `EvParagraph`：Typography 排版家族，5 级标题刻度、多行省略、copyable
- `EvText` 增强：`ellipsis`（多行）、`copyable`、行内语义标记（mark / code / underline / delete / strong）
- `EvAnchor` / `EvAnchorLink`：锚点导航（scrollspy 高亮、平滑滚动、滑动轴线、容器模式）
- `EvFloatButtonGroup` 重做：`direction` 展开方向、`position-type`（fixed / absolute）、
  点击外部 / Esc 收起、展开动画与主按钮图标旋转
- 文档站：侧栏分类重排（通用/布局等基类在上，能力增强/业务组件沉底）；
  新增 17 个组件文档页（Transfer / Affix / Calendar / Backtop / Carousel / Segmented /
  Tooltip / Popover / Popconfirm / Image / Result / Watermark / Cascader / Tree 等）
- 动效令牌补齐 `--ev-ease-in`

### Fixed

- **EvSelect 根节点不透传 class/style**：`inheritAttrs:false` 后根 div 未绑定 `$attrs`，
  消费方传的宽度类（如 `w-full`、`class="tsel"`）静默丢失；已在根节点补 `v-bind="$attrs"`
  （class/style 由 Vue 自动合并，语义同前）
- **EvSelect filterable 选中态文本双写**：选中后未聚焦时，选中项 span 与 filter input 的
  placeholder 镜像同一 label，视觉左右重复；input 不再镜像 label，改为聚焦输入时
  `v-show` 隐藏选中项 span（typing 态无重叠）
- **EvInput/EvTextarea 根节点丢 class**：attrs 分流注释声称「class/style 留在根节点」，
  实际只绑了 `:style="attrs.style"`，class 被 `inheritAttrs:false` 静默丢弃
  （消费方的 `w-full`/定制宽度类全部失效）；两个分支（input/textarea）补
  `attrs.class` 绑定
- **Tooltip 深色主题箭头出现菱形/白角**：popper 箭头重构为「8×8 裁剪窗口 + ::before 形体」后，
  Tooltip 的箭头配色仍写在窗口元素上（窗口自身不被裁剪，深色方块露出）；已将深/浅两套配色
  全部迁移到 `::before` 伪元素，组件库内其余覆写排查无同类问题
- **VirtualList 字符串高度导致虚拟化失效**：`height="160"` 这类纯数字字符串未带单位，容器高度
  声明无效被内容撑开（clientHeight=40 万 px），窗口计算认为全部可见、上万条目全量渲染；
  现对纯数字字符串自动补 `px`
- **Popover/Popconfirm/Tooltip 箭头定位失效**：`EvPopper` 未把自身 `arrowRef` 传入 `useFloating`，
  箭头中间件从未注册，箭头停留在文档流默认位置；已支持外部传入 arrow ref 并在每次重算时
  解包真实元素，箭头正确锚定触发元素（floating-ui arrow middleware）
- **Segmented 无法在无 v-model 时切换**：原为纯受控实现，未绑定 v-model 时点击只 emit 不更新；
  已增加非受控内态（传入 v-model 则完全受控，行为不变）
- **Cascader 触发框内出现空壳输入框**：非搜索（readonly）/未聚焦时 query input 仍占 `flex: 1`，
  视觉上像多出一个输入框；已默认折叠为零宽，仅 filterable 聚焦搜索时展开
- **Carousel 文档示例无效**：示例误用裸 div 而非 `ev-carousel-item`，子项无法注册导致不轮播；
  已修正并补齐指示器位置 / 手动控制 / 垂直方向等场景
- `EvPopconfirm` 新增 `confirm-button-type`（危险操作红色确认按钮）
- 文档充实：Carousel / Segmented / Popover / Popconfirm / Tooltip / Image / Cascader 每页
  扩充至 3-5 个场景（含 12 方位、预览、多选、块级铺满等）

- **气泡箭头重构为窗口式裁剪**：原旋转方块 + `z-index: -1` 的实现会把整颗菱形压在浮层
  边框上（负 z-index 只能藏到内容后、藏不到父级背景后）；现改为外层 8×8 `overflow: hidden`
  裁剪窗口 + 按方向注入 `data-popper-side`，仅露出朝外的半角三角形（antd 同款视觉），
  静态侧偏移由 -4px 调整为 -8px
- **Timeline 倒序竖线断裂**：`reverse` 用 `column-reverse` 反转后，视觉末节点实为 DOM 首节点，
  「末节点短尾线」规则错套在视觉首节点上导致竖线断开；已按视觉位置对调首/末尾线规则
- **InputNumber 重构为 antd 风格三段式统一容器**：`[-│输入│+]` 共用一个圆角描边，
  按钮不再各自带底色圆角，中缝 1px 分隔线；修复此前按钮置于 wrapper 内部盖住描边
  导致左右边框消失的问题（模板/样式已对齐为 flex 兄弟节点结构）；
  `controls-position="right"` 保持右侧上下两格布局；hover 边框加深、focus 主色
- **文档演示规范**：清除全部 emoji 图标（改用图标系统 sun-line / moon-line / check-line）；
  demo 控制/操作按钮统一默认尺寸（16 处，不再与旁边正常尺寸组件失调）；
  修复 useFullscreen 演示进入全屏后黑屏（全屏元素补背景色与居中样式）
- `EvAutoComplete` 下拉面板补齐边框与阴影（此前仅圆角底色，悬浮层级感不足）
- `EvList` 列表项悬停背景由 `--ev-fill-color-light` 提升为 `--ev-fill-color`（原悬停效果几乎不可见），并补 `cursor: pointer`
- 铁律脚本新增**令牌引用完整性检查**：`var(--ev-*)` 不带 fallback 时必须存在库内定义，杜绝「变量未定义导致 border/box-shadow 声明整体失效」一类样式静默丢失
- **`ev-theme-change` 事件不冒泡**：事件派发在 documentElement 而图表监听在 document，
  运行时换主色后图表换肤重绘实际收不到通知；已改为冒泡派发（两处监听均可收到）
- **EvCascader filterable 占位双写**：输入关键字时占位文案与关键字并排显示；有关键字时
  占位/已选文案让位给过滤输入框，清空后恢复

### Added — 国际化 / 工程

- locale 新增 `ja`（日语）、`zh-TW`（繁体中文）
- `tsconfig.json` 脚手架 + TS 试点模块 `utils/color.ts`
- 新增测试 60+ 用例（总计 680+ 全绿）

### @wil-works/evoke-ui@0.2.0 — 官网组件与体验增强

#### Added — 组件

- `EwBorderBeam`：边框流光（conic 光带沿边框循环，宽度/速度/方向/双色可调；@property 插值，不支持的浏览器退化静态环）
- `EwExecCard`：高管/团队介绍卡（透明 PNG 半身图锚定舞台底边，内置人物剪影占位，展示体标题排版）
- `EwArticle`：文章内容（眉题/标题/摘要/元信息页头 + 正文插槽自带阅读排版，作用域收敛）
- `EwImageWall` / `EwImagePreview`：图片墙与灯箱预览（键盘 ← → 切换、Esc、滚动锁定、计数）
- `EwModal`：弹出层（Esc / 遮罩 / 滚动锁定 / 焦点归还，open / opened / close / closed 完整事件）

#### Added — 能力

- `EwSearchBox` 远程搜索：`remote` 异步接口 + 防抖（默认 300ms）+ select 下拉形态结果 +
  ↑↓ / Enter / Esc 键盘导航 + `select` 事件回填
- `EwCarousel` 新增 `variant`：`image` 纯图片 / `banner` 图片+渐变遮罩文字注释（`aspect` 控画幅）
- 输入/选择类组件聚焦边框波纹（input / textarea / select / search-box；`data-ew-ripple='off'`
  全局关闭，prefers-reduced-motion 自动停用）
- `EwNavbar` / `EwButton` 链接形态支持 `rel` 透传

#### Changed

- Cta / 首页动作按钮形状统一（此前 pill 与方角混排）
- 首页跑马灯文案调整（为官网而生 / 开箱即用 / 即插即用…）
- 首页「下载」按钮挂接 npm 包页（此前无链接，点击无效）

#### 文档与案例

- 新增 6 个组件文档页与侧栏入口；输入组件文档补波纹说明
- 企业官网案例：核心团队板块（ExecCard）、流光定价卡（BorderBeam）、预约演示弹层（Modal + 表单）
- 个人博客案例：本期长文阅读区（EwArticle）
- 案例品牌定名：积云数合 / cumubase（企业官网品牌、云笔记更名 cumubase 笔记、假域名同步更换）
- 双站导航互链：business 顶栏新增 Evoke UI 外链，evoke 首页下载按钮挂接 npm
