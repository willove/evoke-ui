# Agent 配方

把页面配方做成可执行的生成与验收资产：AI Agent 不再从空白页自由发挥，而是按 **选型 → 计划 → 脚手架 → 验收** 闭环工作。框架通过 npm 包内的 `contracts/` 向 Agent 提供机器可读的组件契约、选型矩阵、页面配方与可运行骨架。

## 随包发布的契约

- `@wil-works/evoke-business-ui`：155 个组件注册表、16 组选型矩阵、**12 个业务页面配方**与专属骨架，以及配方治理元数据
- `@wil-works/evoke-charts`：32 图型注册表、10 组选型矩阵、18 个图表配方与骨架
- `@wil-works/evoke-ui`：5 组官网区块选型与 2 个整页配方
- 契约可按包路径直接读取，例如 `@wil-works/evoke-business-ui/contracts/recipes/workspace-list.json`

业务配方（12 组）：`workspace-list` 列表台账 / `workspace-detail` 详情 / `workspace-board` 看板 / `dashboard-overview` 经营总览 / `order-approval` 审批工作台 / `step-form` 分步表单 / `settings-form` 设置表单 / `audit-log` 审计日志 / `kpi-card` KPI 卡 / `progress-ring` 进度环 / `ranking` 排行 / `trend-widget` 趋势卡。配方直接覆盖 32/155 个组件（21%），叠加 `selection.json` 单点选型后合计 106/155（68%）。

## 安装与运行

```bash
pnpm add -D @wil-works/evoke-agent @wil-works/evoke-business-ui @wil-works/evoke-charts
```

CLI 自动从当前目录向上发现项目中的 `contracts/agent.json`（支持 monorepo `packages/*` 与已安装的 `node_modules/@wil-works/*` 两种来源）。

### 在线/CI 运行（发布版）

消费方项目与 CI 只需从 npm 安装发布版，不依赖本仓源码或 `EVOKE_AGENT_ROOT`：

```bash
pnpm add -D @wil-works/evoke-agent@0.2.0 @wil-works/evoke-business-ui@2.2.0
pnpm exec evoke-agent verify src/pages/MembersPage.vue --plan plan.json --json
```

`ok:false` 退出码为 1，可直接作为 CI 门禁；`business-ui@2.2.0` 随包携带 `./spec` 深度校验内核，`summary.partial:false` 即完整校验。

```bash
# 1. 按意图找配方
npx @wil-works/evoke-agent recipes list --intent "列表 批量 筛选"

# 2. 计划：校验数据形态、状态覆盖与禁止项
npx @wil-works/evoke-agent plan --recipe workspace-list --task task.json --out plan.json
npx @wil-works/evoke-agent verify --plan plan.json --json

# 3. 从专属骨架起步（只改 @fill 处）
npx @wil-works/evoke-agent scaffold --plan plan.json --out src/pages/MembersPage.vue

# 4. 验收页面（Vue SFC 编译 + 配方结构/槽位 + 组件/令牌规则）
npx @wil-works/evoke-agent verify src/pages/MembersPage.vue --plan plan.json --json

# 存量页面迁移：提取计划与结构缺口，再按骨架搬迁业务逻辑
npx @wil-works/evoke-agent adopt src/pages/OldPage.vue --out plan.json
```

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
  "content": { "title": "会员台账" }
}
```

- `dataShape` 必须覆盖配方 `dataShape` 的每个字段；`states` 必须覆盖 `stateMatrix` 的全部状态；
- 图表类配方须在 `content` 提供合法 `chartType` 与非空 `chartRationale`；
- `scaffold` 只替换骨架里的 `[[key]]` 文案占位与骨架 `chartType`，不会碰 Vue `{{ }}` 插值；
- 配方条目可带 `requiredWhen.fields` 条件必需（例如设置页仅在 dataShape/页面出现 `dept` 等枚举字段时才要求 `EbSelect`）；
- 确实需要偏离配方时，在 `task.deviations` / `plan.deviations` 写 `{ component 或 slot, reason }`，或在页面模板写 `<!-- deviation: <组件 id 或 slot:槽位> | 原因 -->`（原因必填）；`verify` 记为 warning、保留诊断但不阻断；
- 存量页面先用 `npx @wil-works/evoke-agent adopt <旧页面.vue> --out plan.json` 提取计划与结构缺口，再 `scaffold` 出新页面承接结构：把旧页面 `<script setup>` 的业务数据与逻辑搬到新页面 `@fill` 处，保留骨架顺序与槽位，最后 `verify <新页面.vue> --plan plan.json --json`。

## 验收与诊断

`verify --json` 输出 `{ ok, summary, diagnostics }`；每条诊断包含 `severity / rule / file / line / message / expected / actual / fix`，Agent 按 `fix` 修复后重跑直到 `ok: true`；`ok: false` 退出码为 1，可接入 CI / hook 门禁。`summary` 明确给出 `scope`（`page-only` / `plan+page` / `plan-only`）、`planValidated`、`unchecked`、`partial` 与 `deepRules`；不带 `--plan` 时只做页面校验，不校验 `dataShape`、状态矩阵与计划图型一致性，但结构、槽位与顺序都会校验。

- 组件与槽位按模板 AST 检查，注释/字符串里的同名声不再算数；缺少 `recipe.structure` 中 `required: true` 的槽位（如 `#widgets`）会报 `recipe-slot`；
- 同一容器内的结构按 `structure[].order` 升序检查（具名槽按 `<template #slot>` 位置、默认内容按实际内容锚点，同组件多实例可匹配任一满足顺序的节点）；顺序错误报 `recipe-structure-order`，也可通过既有 deviation 机制降级为 warning；
- `<template lang="pug">` 模板会明确报 `pug-template`，不再误报缺组件或零组件，请转为 HTML 模板后再验收；
- 业务组件的深度静态规则（原生控件、硬编码颜色、`:deep()`、`!important`、刻度闭合等）由随 npm 包发布的 `@wil-works/evoke-business-ui/spec` 执行，安装态项目可直接跑完整校验（`summary.partial: false`）；仅在旧版本/缺失校验内核时降级为通用结构 + Vue 编译校验，并输出 `business-spec-unavailable` warning、`summary.partial: true`；
- 发现已安装的旧版业务包（如缺少 `contracts/agent.json` 的 1.x）会给出 `legacy-package` 升级提示（business-ui ≥2.2.0）；旧 `--eb-ng-*` / `eb-ng-*` 命名可用 `npx @wil-works/evoke-agent migrate-tokens <文件或目录> --write` 批量迁移。

## 运行时验收（可选）

静态 `verify` 不加载浏览器。需要验证真实页面时，向消费方项目安装 Playwright（`pnpm add -D @playwright/test && pnpm exec playwright install chromium`），再显式运行：

```bash
npx @wil-works/evoke-agent verify src/pages/MembersPage.vue \
  --plan plan.json --runtime \
  --base-url http://127.0.0.1:5173 --url '/members?state={state}&theme={theme}' \
  --require-complete --json

# 按配方 verification.runtime 运行（骨架 / harness）
npx @wil-works/evoke-agent runtime --recipe workspace-list \
  --base-url http://127.0.0.1:4176 --require-complete --json
```

runtime 契约只接受受控数据：`url`（支持 `{state}/{theme}/{viewport}`）、`ready`、`states/defaultState`、`colorSchemes`、`viewports`、`stateAssertions`、`interactions`、`allowedConsoleErrors`、`timeoutMs`。动作限 `click / fill / press / hover / focus`（`click` / `hover` 可带 `position: { x, y }` 像素或百分比落点），断言限 `visible / hidden / text / count / attribute / focused / widthUnchanged / minHeight / sameLeftEdge / above / noHorizontalOverflow / canvasPainted / noPageError / noConsoleError`（`text` 支持 `equals / contains / notContains` 三选一；`focused` 验焦点归还，`widthUnchanged` 验浮层不挤压主内容宽度，`minHeight` 验状态区高度不塌陷，`sameLeftEdge` 验标题与主体左边缘对齐，`above` 验区块渲染上下顺序），不执行任意脚本。`--runtime-file <json>` 可给没有声明 runtime 的页面补充契约；`--artifacts <dir>` 保存失败用例全页截图。

仓库内 32 个配方（业务 12 + 图表 18 + 官网 2）已写入 `verification.runtime`，由 `examples/evoke-agent-runtime/` 的确定性 harness 承接（`/?recipe=<id>&state=<state>&theme=<light|dark>`，可选 `&chartType=<type>` 抽测非默认图型；Vite glob 自动发现全部骨架，图表固定夹具在 `src/chart-fixtures.js`）。启动 `pnpm --filter @wil-works/evoke-agent-runtime dev`（默认 `http://127.0.0.1:4176`）后执行 `npx @wil-works/evoke-agent runtime --recipe workspace-list --base-url http://127.0.0.1:4176 --require-complete --json`；全量浏览器验收用 `pnpm test:agent-runtime`（Playwright，独立 CI runtime job）。

默认态跑全部主题×视口，其余状态跑首主题×首视口，交互按显式组合追加。`summary` 的 `static / runtime / visual / complete` 与 `cases` 计数必须一起看：声明了 runtime 却未执行会标 `runtime: "skipped"` 并列入 `unchecked`；`--require-complete` 对 skipped、partial、仅页面或失败报告输出 `runtime-incomplete` 并返回非零。`complete: true` 只代表本次请求且契约声明的层级全部执行通过。

## 治理与审计

所有配方必须带 `version / updatedAt / status / replacedBy` 元数据：

```bash
npx @wil-works/evoke-agent recipes verify   # 契约完整性、骨架存在性、标记与必需结构漂移
npx @wil-works/evoke-agent recipes audit    # 陈旧(>180天)、重复、共享骨架、废弃与覆盖率
```

仓库内开发还可用根脚本 `pnpm agent:check`、`pnpm agent:manifest`。完整流程与图表侧说明见 [Evoke Charts Agent 配方](https://evoke-charts.wil-works.com/guide/agent)。
