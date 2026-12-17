# Evoke Agent Kit

把「配方」从文档升级为可执行的生成与验收资产：各包提供机器可读契约、配方 JSON 与可运行骨架，Agent 通过命令行按 **选型 → 计划 → 脚手架 → 验收** 闭环工作，避免从空白页自由发挥和人工返工。

> 本目录保留仓库内兼容入口（`pnpm agent` 仍可用）；独立实现与 npm 发布包在 `packages/evoke-agent`（`@wil-works/evoke-agent`）。公开文档：`docs-charts/guide/agent.md`、`docs/guide/agent.md`、`docs-web/guide/agent.md`。

## 快速开始

```bash
# 1. 按意图找配方
pnpm agent recipes list --intent "列表 批量 筛选"

# 2. 准备 task.json 并生成计划（计划不过不得写页面）
pnpm agent plan --recipe workspace-list --task task.json --out plan.json

# 2.5 校验计划
pnpm agent verify --plan plan.json

# 4. 从骨架起步（只改 @fill 处）
pnpm agent scaffold --plan plan.json --out src/pages/MembersPage.vue

# 5. 验收（契约 + 结构 + 令牌/样式，输出结构化诊断）
pnpm agent verify src/pages/MembersPage.vue --plan plan.json --json

# 存量页面迁移：提取计划与结构缺口，再 scaffold 到新页并搬迁业务逻辑
pnpm agent adopt src/pages/OldPage.vue --out plan.json
```

常用子命令：

| 命令 | 作用 |
| --- | --- |
| `recipes list [--intent <关键词>] [--package <id>] [--json]` | 跨包检索配方与匹配理由 |
| `recipes show <id> [--json]` | 查看单个配方的意图、结构、状态、验收项 |
| `recipes verify [--json]` | 校验所有配方的契约完整性、骨架存在性、配方标记、必需结构漂移、参考路径与元数据 |
| `recipes audit [--max-age 180] [--now YYYY-MM-DD] [--write] [--json]` | 配方治理审计：过期复核提醒、重复配方、共享骨架、骨架/声明组件漂移、选型与配方覆盖率 |
| `plan --recipe <id> --task <task.json> --out plan.json` | 生成结构化计划并校验数据形态与状态覆盖 |
| `scaffold --plan plan.json --out <文件.vue> [--force]` | 从配方骨架生成页面；可替换 `[[key]]` 文案占位 |
| `verify <文件/目录> [--plan plan.json] [--json]` | 页面验收：Vue SFC 编译 + AST 配方结构/槽位/顺序 + chartType 语义；`business-ui` 优先从安装包加载随包发布的 `./spec` 深度校验内核 |
| `verify <页面.vue> --runtime --base-url <url> [--url <path>] [--runtime-file <json>] [--require-complete] [--json]` | 在静态页面验收后追加真实浏览器验收；动态解析消费方 Playwright，可选 `--artifacts <dir>` 保存失败截图 |
| `runtime --recipe <id> --base-url <url> [--url <path>] [--require-complete] [--artifacts <dir>] [--json]` | 按配方 `verification.runtime` 单独执行浏览器验收，用于骨架/harness 闭环 |
| `adopt <页面.vue> [--recipe <id>] [--out plan.json] [--json]` | 存量页面迁移：从现有页面提取 plan 与结构缺口，给出搬迁步骤 |
| `migrate-tokens <文件或目录...> [--write] [--json]` | 批量迁移旧 `--eb-ng-*` → `--eb-*`、`eb-ng-*` → `eb-*` 命名（默认预演） |
| `manifest [--write\|--check]` | 生成或检查 `generated/agent-manifest.json` |

根脚本别名：`pnpm agent`、`pnpm agent:manifest`、`pnpm agent:check`（配方契约 + manifest 同步）。

## 契约源目录

```text
packages/<包>/contracts/
  agent.json             # 包入口描述（id、包名、注册表与配方目录、tagMap）
  registry              # 组件注册表或图型注册表（business-ui: components.json；charts: chart-types.json）
  selection.json        # 选型矩阵（任务意图 / 数据形态 → 候选项）
  recipes/*.json        # 配方：意图、结构、组件、状态矩阵、令牌、禁止项、验收项
  skeletons/*.vue       # 可运行骨架，模板内含 <!-- recipe: <id> -->
```

当前覆盖：

- `business-ui`：12 个配方（workspace-list / workspace-detail / workspace-board / dashboard-overview / order-approval / step-form / settings-form / audit-log / kpi-card / progress-ring / ranking / trend-widget），复用现有 155 个组件的契约与完整静态校验。**配方直接覆盖 32/155（21%），叠加 `selection.json` 单点选型后合计 106/155（68%）**；其余长尾基础控件继续由选型矩阵承担，页面级场景按原型持续补配方。
- `charts`：32 个图型注册表 `chart-types.json`、10 组选型矩阵 `selection.json`、18 个图表配方（趋势 / 类别对比 / 构成占比 / 层级 / 漏斗 / KPI 状态 / 散点 / 散点矩阵 / 热力 / 日历热力 / 瀑布 / 双轴混合 / 流向关系 / 韦恩 / 甘特 / 排名变化 / 直方 / 分组分布）及骨架，**32 种图型全部被至少一个配方的 `chartSelection.allowedTypes` 覆盖**。
- `ui`：区块选型矩阵 `selection.json` 与 2 个整页配方（`product-landing` 产品落地页 / `case-showcase` 客户案例页），覆盖官网导航、首屏、Logo 墙、Bento 能力、定价、FAQ、客户评价与 CTA 收口。

## task.json 最小结构

```json
{
  "intent": "一屏管理会员，支持状态筛选、批量启用与查看详情",
  "dataShape": {
    "rows": "Array<{ id, name, status, statusLabel, owner, dept, balance }>",
    "columns": "Array<{ prop, label }>",
    "selection": "Array<id>",
    "currentId": "string",
    "total": "number"
  },
  "states": ["default", "loading", "empty", "error"],
  "content": { "chartType": "line", "chartRationale": "连续月度时间序列选 line" }
}
```

- `dataShape` 必须覆盖配方 `dataShape` 的每个字段；
- `states` 必须覆盖配方 `stateMatrix` 的状态；
- `content` 用于文案替换与图表选型理由，`scaffold` 会替换骨架中的 `[[key]]` 占位（不碰 Vue 的 `{{ }}` 插值）。
- 带 `chartSelection` 的图表配方必须在 `content` 提供 `chartType`（需在 allowedTypes 内）与非空 `chartRationale`。
- `structure[].requiredWhen.fields` 支持条件必需（如 `settings-form` 仅在存在枚举字段时要求 `EbSelect`）；显式偏离写在 `plan.deviations` / `task.deviations` 或页面模板 `<!-- deviation: 组件或slot:槽位 | 原因 -->`，原因必填，`verify` 记为 warning 并保留诊断、不阻断。

## 验收诊断协议

`verify --json` 输出 `{ ok, summary, diagnostics }`；每条诊断包含：

```json
{
  "severity": "error",
  "rule": "recipe-structure",
  "file": "src/pages/MembersPage.vue",
  "line": 1,
  "message": "配方 workspace-list 要求的组件 eb-data-workspace 没有出现在模板里",
  "expected": "模板包含 <eb-data-workspace>",
  "actual": "缺失必需结构组件",
  "fix": "按 recipe.structure 补齐 eb-data-workspace 槽位"
}
```

Agent 按 `fix` 定向修复后重跑，直到 `ok: true`；`ok: false` 时命令退出码为 1，可直接作为 CI / hook 门禁。

## 新增或修改配方

1. 在对应包的 `contracts/recipes/` 新增 JSON（字段见现有配方与 `recipes verify` 提示），页面级配方在 `contracts/skeletons/` 提供骨架并在模板写 `<!-- recipe: <id> -->`。
2. 运行 `pnpm agent recipes verify` 修正契约问题。
3. 运行 `pnpm agent:manifest` 更新机器可读总清单。
4. 用 `plan → verify → scaffold → verify` 自测一遍，确保骨架本身能过一次验收。

## 配方治理：防止配方过期与不合理

配方是活资产，不是写完就冻结的文档。所有配方必须带元数据，并由审计命令持续检查：

- `updatedAt`（必填，`YYYY-MM-DD`）：最近一次复核/变更日期；内容变化必须同步更新。
- `version`：`x.y.z` 语义化版本；破坏性变更（数据形态、结构顺序、槽位）升 major 并写迁移说明。
- `status`：`draft` / `reference` / `stable` / `deprecated`；不再维护的配方标 `deprecated` 并填写 `replacedBy` 指向替代配方。`recipes list` 默认不展示已废弃配方（`--all` 才显示）。
- `skeleton`：所有非废弃配方必须提供专属骨架，标记必须与配方 id 一致；多个配方共享同一骨架会被审计点名。
- `reference`：参考页/示例路径必须存在，已迁移的示例要同步更新。

`pnpm agent:audit`（或 `node tools/agent/cli.mjs recipes audit`）检查：

| 规则 | 级别 | 触发条件 | 处理建议 |
| --- | --- | --- | --- |
| `recipe-stale` | warning | `updatedAt` 超过 `--max-age`（默认 180 天）未复核 | 对照组件注册表、示例与骨架复核后更新 `updatedAt` |
| `recipe-skeleton-drift` | warning | `recipe.components` 声明的组件骨架未使用 | 更新组件角色说明或骨架，保持契约与页面一致 |
| `recipe-overlap` | warning | 同包两个配方组件组成、数据形态与图型集合完全一致 | 合并或用数据形态/约束拉开差异 |
| `recipe-shared-skeleton` | warning | 多个配方共用同一骨架文件 | 为每个配方提供专属骨架 |
| `recipe-deprecated` | warning | 配方标记为 `deprecated` | 确认无引用后从配方与骨架中移除 |
| `selection-stale` | warning | 选型矩阵 `selection.json` 的 `updatedAt` 超过阈值 | 核对候选顺序与组件状态后更新 |
| `recipe-coverage` | warning | 业务组件「配方 + 选型」合计覆盖率低于 20% | 按真实页面原型补配方 |
| 契约错误（`recipe-contract` / `recipe-skeleton` / `recipe-reference` / `recipe-skeleton-drift`） | error | `recipes verify` / `agent:check` | 必须修复，否则 CI 失败 |

`recipes audit --write` 会把逐配方元数据、陈旧天数、覆盖率和告警写到 `tools/agent/generated/recipe-audit.json` 供排查；该文件不是 CI 比对基准，以 `agent:check` 实时运行结果为准。

### 配方生命周期

1. **新增**：先确认是否已有配方覆盖同一意图，避免重复；补 `recipes/<id>.json`、专属 `skeletons/<id>.vue`、参考页路径与任务样例，并把 `updatedAt` 写成当天。
2. **修改**：只改文案/示例不改变契约可升 patch；新增可选字段或放宽约束升 minor；改变数据形态键、必需结构或槽位升 major 并在 CHANGELOG 说明迁移。
3. **复核**：每 180 天内至少复核一次（与组件注册表、真实示例、骨架和 `spec:check` 结果对齐）；复核后更新 `updatedAt`，必要时补新配方。
4. **废弃**：配方不再适用时不要直接删，先标 `status: "deprecated"` 与 `replacedBy`，确认没有页面/文档引用后再移除文件与骨架。
5. **覆盖率**：每次新增组件或发现高频场景仍靠 Agent 自创页面时，优先补配方而不是只写文档。

## 当前边界与验收范围

- `business-ui` 的深度校验内核随 npm 包发布（`@wil-works/evoke-business-ui/spec` + `contracts/class-owners.json` + 令牌样式源），仅安装发布包的消费方项目即可跑完整校验（`summary.partial: false`）；仅旧版/缺内核安装环境会降级并输出 `business-spec-unavailable` warning（`summary.partial: true`）。旧版 `business-ui`（缺 `contracts/agent.json`）会给出 `legacy-package` 升级提示与 `migrate-tokens` 迁移入口。
- `verify --json` 的 `summary` 标明 `scope / planValidated / unchecked / partial / deepRules`：不带 `--plan` 时只做页面范围校验（不校验 `dataShape`、状态矩阵与计划图型一致性），不会把页面检查说成整份配方验收；模板已覆盖的结构、必需槽位与 `structure[].order` 顺序不再列入 `unchecked`（仅无页面的 `plan-only` 仍列 `structureOrder`）。
- 结构按模板 AST 检查组件、必需槽位与同容器顺序（注释/字符串里的标签不算数），缺必需槽位报 `recipe-slot`，顺序错误报 `recipe-structure-order`。`order` 必须是正整数且同配方唯一；具名槽按 `<template #slot>` 位置、带具名槽组件的默认内容按显式 `#default` 或首个普通内容子节点定位，同组件多实例可匹配任一满足顺序的节点。`<template lang="pug">` 报 `pug-template`，请转 HTML 模板后再验收。
- 存量页面迁移流程：`adopt` 提取计划与结构缺口 → `scaffold` 生成骨架页 → 搬迁 `<script setup>` 业务逻辑到 `@fill` → `verify --plan`；细节见 `packages/evoke-agent/README.md`。
- `business-ui` 12 个业务配方、`charts` 18 个图表配方与 `ui` 2 个官网配方已全部声明 `verification.runtime` 并接入 `examples/evoke-agent-runtime/` harness（含 13 个非默认图型浏览器抽测矩阵）；官网 2 个骨架真实实现 `loading / empty / error` 状态与桌面/移动视口验收，工作区三个骨架另有运行时冒烟测试。
- 运行时验收为可选层：`verify --runtime`（配合 `--plan` / `--url` / `--runtime-file`）或 `runtime --recipe`。顶层不依赖 Playwright，只有请求 runtime 时才从消费方项目动态解析；缺失时输出 `runtime-unavailable`。契约字段、受控动作/断言、默认矩阵展开、`allowedConsoleErrors` 与 `--require-complete` 语义见 `packages/evoke-agent/README.md`。
- `verify --json` 的 `summary` 标明 `scope / planValidated / unchecked / partial / deepRules` 及 `static / runtime / visual / complete`。未请求 runtime 且配方声明了 `verification.runtime` 时，`runtime:"skipped"` 并把 `runtime` 列入 `unchecked`；`--require-complete` 对 skipped、partial、page-only 等不完整报告输出 `runtime-incomplete` 并返回非零。`complete:true` 只表示本次请求且契约声明的层级全部执行通过。
- 运行时诊断规则：`runtime-unavailable / runtime-config / runtime-navigation / runtime-ready / runtime-action / runtime-assertion / runtime-page-error / runtime-console-error / runtime-incomplete`；每个用例独立 context，自动捕获 pageerror 与非白名单 console.error，失败用例可写全页截图。
- 治理审计的告警不会让 `agent:check` 失败（避免阻塞正常发布），但会在 CI 日志中列出陈旧/漂移/覆盖缺口；契约错误会让检查失败。骨架与页面都会先过 Vue SFC 编译检查，语法/模板错误会以 `sfc-compile` 诊断拦截。
- `plan` 是软前置，真正防绕过仍依赖 CI 执行 `verify` / `agent:check` 与交付附报告。

## 测试

`tools/agent/test/agent.test.js` 覆盖：目录发现、配方契约校验、图表 32 图型与选型矩阵闭合、18 个图表配方全量覆盖 32 图型且默认计划/骨架/验收闭环、图表契约专项校验、计划校验失败诊断、CLI 端到端闭环（business-ui 全部 12 个配方 + 官网两页 + 18 个图表配方）、`sfc-compile` 语法拦截、`chartType` 注入/越权/偏离计划拦截、缺失配方标记与缺失必需组件的拦截、AST 注释/字符串隔离与必需槽位（`recipe-slot`）、Pug 明确不支持诊断（`pug-template`）、`requiredWhen` 条件必需与 `plan.deviations` / 页面偏离 warning 放行、`adopt` 存量迁移提取计划与结构缺口、`verify` 无 plan 范围声明（`scope`/`unchecked`）、诊断路径按被检项目目录、manifest 同步、配方治理审计（陈旧检测、元数据/废弃/骨架一致性拦截、报告写出、CLI 审计）。

`packages/evoke-agent/test/runtime.test.js`（无浏览器依赖）覆盖 runtime 契约校验（未知字段/动作/断言、非法 viewport/状态/主题、布局断言参数）、缺失 Playwright、配方缺失声明、声明 runtime 未请求时的 skipped/incomplete 与 `--runtime-file` 非法配置。浏览器用例独立在 `runtime/` 目录、由 `playwright.agent.config.mjs` 与根命令 `pnpm test:agent-runtime` 驱动：`runtime/recipes.spec.mjs` 跑全部 32 配方（260 用例：业务 90 + 图表 148 + 官网 22）、`runtime/chart-types.spec.mjs` 跑 13 个非默认图型抽测、`runtime/engine.spec.mjs` 覆盖真实 Chromium 状态矩阵/失败截图/错误捕获/`focused`/`widthUnchanged`/`minHeight`/`sameLeftEdge`/`above`/CLI/安装态解析。CI 独立 `agent-runtime` job 安装固定版本 Chromium 后运行并上传失败产物；默认 `pnpm test` 不再需要浏览器。

`packages/evoke-agent/test/runtime-harness.test.js` 覆盖仓库 harness 静态契约：URL 协议与 `chartType` 覆盖、32 配方骨架映射、固定夹具与 props 对齐、32 图型矩阵完备性、业务/图表/官网配方 `verification.runtime` 覆盖 `stateMatrix` 全状态、断言完整性与官网骨架 `initialState` 状态入口。

`packages/evoke-agent/test/standalone.test.js` 覆盖独立安装态：从 `node_modules/@wil-works/*` 发现契约、随包 `./spec` 深度校验内核命中刻度/硬编码色/原生控件/私有宽度规则、降级路径 `summary.partial: true` 与 warning、旧版 `business-ui` 升级提示与 `migrate-tokens` codemod、`EVOKE_AGENT_ROOT` 下的诊断路径。

`runtime/` Playwright 套件与 `runtime-harness.test.js` 覆盖仓库 harness：32 个配方真实 Chromium 验收（260 用例 = 业务 90 + 图表 148 + 官网 22：默认态/声明状态/键盘巡历/悬浮 tooltip/图例点选/重试/官网 FAQ/焦点顺序/空态退出，`focused` / `widthUnchanged` / `minHeight` / `sameLeftEdge` / `above` / `text.notContains` 断言）、13 个非默认图型浏览器抽测、URL 协议与 `chartType` 覆盖、32 配方骨架映射、固定夹具与 props 对齐、32 图型矩阵完备性、官网骨架 `initialState` 状态入口与 `verification.runtime` 覆盖 `stateMatrix` 全状态。

顺序校验补充覆盖：32 个现有骨架全过（含多个 `EvSection`、看板具名槽、步骤表单多表单）、同容器槽位/区块交换报 `recipe-structure-order`、可选块缺省、注释伪标签不参与、偏离可降级 warning、`order` 缺失/重复被契约拦截。`packages/evoke-agent/test/core-exports.test.js` 锁定 `core.mjs` 纯 re-export 与 44 个公开导出；`test/console-warning-guard.js` 用精确测试指纹冻结 43 条历史插槽警告，新增或次数增长直接失败。

`packages/evoke-business-ui/test/skeleton-runtime.test.js` 覆盖工作区三个骨架的真实运行时打开/收起 Inspector；`test/contract.test.js` 覆盖 Pug 诊断与契约/骨架规则。
