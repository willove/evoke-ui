# @wil-works/evoke-agent

Evoke UI 框架配套的 Agent Kit CLI：把「配方」作为可执行的生成与验收资产。Agent 按 **选型 → 计划 → 脚手架 → 验收** 闭环工作，避免从空白页自由发挥和人工返工。

## 安装

```bash
pnpm add -D @wil-works/evoke-agent @wil-works/evoke-business-ui @wil-works/evoke-charts @wil-works/evoke-ui
# 或
npm i -D @wil-works/evoke-agent
```

CLI 会在当前项目与上级目录中自动发现：

- 本仓库工作区 `packages/*/contracts/agent.json`
- 已安装依赖 `node_modules/@wil-works/*/contracts/agent.json`

也可用 `EVOKE_AGENT_ROOT=<项目目录>` 或 `evoke-agent --root <项目目录> ...` 显式指定。

### 在线/CI 使用（发布版）

发布到 npm 后，消费方项目与 CI 不需要本仓库源码，也不需要 `EVOKE_AGENT_ROOT`：

```bash
pnpm add -D @wil-works/evoke-agent@0.2.0 @wil-works/evoke-business-ui@2.2.0
pnpm exec evoke-agent verify src/pages/MembersPage.vue --plan plan.json --json
```

CI 中直接执行同一条命令（`ok:false` 退出码为 1 即门禁失败）；`business-ui@2.2.0` 自带 `./spec` 深度校验内核，`summary.partial` 为 `false` 表示完整校验。

## 快速开始

```bash
# 1. 按意图找配方
npx @wil-works/evoke-agent recipes list --intent "列表 批量 筛选"

# 2. 生成计划（计划不过不得写页面）
npx @wil-works/evoke-agent plan --recipe workspace-list --task task.json --out plan.json

# 3. 校验计划
npx @wil-works/evoke-agent verify --plan plan.json --json

# 4. 从骨架起步（只改 @fill 处）
npx @wil-works/evoke-agent scaffold --plan plan.json --out src/pages/MembersPage.vue

# 5. 验收（输出结构化诊断，ok:true 才交付）
npx @wil-works/evoke-agent verify src/pages/MembersPage.vue --plan plan.json --json

# 存量页面迁移（retrofit）：提取计划与结构缺口，再用 scaffold 承接骨架并搬迁业务逻辑
npx @wil-works/evoke-agent adopt src/pages/OldPage.vue --out plan.json
```

## 命令

| 命令 | 作用 |
| --- | --- |
| `recipes list [--intent <关键词>] [--package <id>] [--json]` | 跨包检索配方与匹配理由；旧版包给出升级提示 |
| `recipes show <id> [--json]` | 查看单个配方的意图、结构、状态与验收项 |
| `recipes verify [--json]` | 校验所有配方的契约完整性、骨架存在性与元数据 |
| `recipes audit [--max-age 180] [--now YYYY-MM-DD] [--write] [--json]` | 配方治理审计：陈旧、重复、共享骨架、漂移与覆盖率 |
| `plan --recipe <id> --task <task.json> --out plan.json` | 生成结构化计划并校验数据形态、状态覆盖与图表选型 |
| `scaffold --plan plan.json --out <文件.vue> [--force]` | 从配方骨架生成页面；替换 `[[key]]` 文案占位 |
| `verify <文件/目录> [--plan plan.json] [--json]` | 页面验收：Vue SFC 编译 + AST 配方结构与槽位 + chartType 语义 + 业务深度静态规则 |
| `adopt <页面.vue> [--recipe <id>] [--out plan.json] [--json]` | 存量页面迁移：从现有页面提取 plan 与结构缺口，给出搬迁步骤 |
| `migrate-tokens <文件或目录...> [--write] [--json]` | 迁移旧 `--eb-ng-*` → `--eb-*`、`eb-ng-*` → `eb-*` 命名（默认预演） |
| `manifest [--write\|--check]` | 生成或检查仓库维护用的机器可读总清单（monorepo 维护场景） |

## 契约目录

```text
<包>/contracts/
  agent.json             # 包入口描述（id、包名、注册表与配方目录、tagMap）
  selection.json         # 选型矩阵（任务意图 / 数据形态 → 候选项）
  recipes/*.json         # 配方：意图、结构、组件、状态矩阵、令牌、禁止项、验收项
  skeletons/*.vue        # 可运行骨架，模板内含 <!-- recipe: <id> -->
```

已随包发布的契约：

- `@wil-works/evoke-charts`：`./contracts/*` — 32 图型注册表、选型矩阵、18 个图表配方与骨架
- `@wil-works/evoke-business-ui`：`./contracts/*` — 组件注册表、选型矩阵、12 个业务页面配方与骨架
- `@wil-works/evoke-ui`：`./contracts/*` — 区块选型矩阵、2 个官网整页配方与骨架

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
  "content": { "title": "会员台账", "chartType": "line", "chartRationale": "连续时间序列选 line" }
}
```

- `dataShape` 必须覆盖配方 `dataShape` 的每个字段；`states` 必须覆盖 `stateMatrix` 的状态；
- 带 `chartSelection` 的图表配方必须在 `content` 提供 `chartType`（在 `allowedTypes` 内）与非空 `chartRationale`。
- 配方 `structure[].requiredWhen.fields` 支持条件必需（例如 `settings-form` 仅在出现 `dept`/`role` 等枚举字段时要求 `EbSelect`）。
- 显式偏离：`plan.deviations`（或 `task.deviations`）写 `{ component 或 slot, reason }`，或在页面模板写 `<!-- deviation: 组件或slot:槽位 | 原因 -->`；原因必填，`verify` 记为 warning 并保留诊断，不阻断。

## 存量页面迁移（retrofit）

1. `npx @wil-works/evoke-agent adopt src/pages/OldPage.vue --out plan.json`：从旧页面读取已声明配方（或 `--recipe` 指定），生成可校验的 `plan.json`，并列出当前缺失的必需组件/槽位与模板语言。
2. `npx @wil-works/evoke-agent scaffold --plan plan.json --out src/pages/NewPage.vue`：用配方骨架承载新结构。
3. 把旧页面 `<script setup>` 中的业务数据、状态机与请求逻辑搬到新页面 `@fill` 处；模板保留骨架的槽位、顺序与组件选型。
4. 确实不需要某条必需结构时，在 `plan.deviations` 或页面 `<!-- deviation: 组件 | 原因 -->` 写明原因。
5. `npx @wil-works/evoke-agent verify src/pages/NewPage.vue --plan plan.json --json`，按诊断修复直到 `ok:true`。

旧版业务包（缺 `contracts/agent.json` 的 1.x）会给出 `legacy-package` 升级提示（business-ui 需 ≥2.2.0）；旧 `--eb-ng-*` / `eb-ng-*` 命名可先用 `migrate-tokens <文件或目录> --write` 批量迁移。

## 验收诊断协议

`verify --json` 输出 `{ ok, summary, diagnostics }`；每条诊断含 `severity / rule / file / line / message / expected / actual / fix`，Agent 按 `fix` 定向修复后重跑直到 `ok: true`。`ok: false` 退出码为 1，可作为 CI / hook 门禁。`summary` 带上 `scope`（`page-only` / `plan+page` / `plan-only`）、`planValidated`、`unchecked`、`partial` 与 `deepRules`：不带 `--plan` 时只校验页面（不含 `dataShape`、状态矩阵、计划图型一致性），不会把页面检查说成整份配方验收；`partial: true` 表示业务深度规则未执行（降级校验）。

页面结构按模板 AST 检查（注释/字符串里的组件标签不算数），并校验 `required: true` 的必需槽位（缺失报 `recipe-slot`）；`<template lang="pug">` 明确报 `pug-template`，请转 HTML 模板后再验收。诊断中的 `file` 按被检项目当前工作目录显示。

> 说明：`business-ui` 的组件级深度静态规则（原生控件 / 硬编码色 / 刻度 / 槽位等）已随 `@wil-works/evoke-business-ui` 发布 `./spec`（含 `contracts/class-owners.json` 与令牌样式源），仅安装 npm 包的消费方项目即可执行完整校验（`summary.partial: false`）。仅当安装包缺少该校验内核时降级为通用结构 + Vue 编译校验，并以 `business-spec-unavailable` warning 与 `summary.partial: true` 明示。

## 编程式调用

```js
import { loadCatalog, searchRecipes, createPlan, scaffoldFromPlan, verifyRecipeFiles } from '@wil-works/evoke-agent'

const catalog = loadCatalog() // 从当前目录向上发现已安装契约包
const entries = searchRecipes(catalog, '列表 批量 筛选')
const plan = createPlan(catalog, 'workspace-list', task)
```
