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
| `verify <文件/目录> [--plan plan.json] [--json]` | 页面验收：Vue SFC 编译 + AST 配方结构/槽位/顺序（`recipe-structure-order`）+ chartType 语义 + 业务深度静态规则 |
| `verify <页面.vue> --runtime --base-url <url> [--url <path>] [--runtime-file <json>] [--require-complete] [--json]` | 在静态验收后追加真实浏览器验收；动态加载消费方 Playwright，可选失败截图 `--artifacts <dir>` |
| `runtime --recipe <id> --base-url <url> [--url <path>] [--require-complete] [--artifacts <dir>] [--json]` | 按配方 `verification.runtime` 单独执行运行时验收（仓库骨架/harness 用） |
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

## 运行时验收（可选）

Playwright 不在 `@wil-works/evoke-agent` 的依赖里；只有显式传入 `--runtime`、`--runtime-file` 或执行 `runtime` 子命令时才从消费方项目动态解析 `@playwright/test`（或 `playwright`）。未安装时返回 `runtime-unavailable`；静态 `verify` 不会加载浏览器。

```bash
# 真实页面：静态验收通过后运行
npx @wil-works/evoke-agent verify src/pages/MembersPage.vue \
  --plan plan.json --runtime \
  --base-url http://127.0.0.1:5173 --url '/members?state={state}&theme={theme}' \
  --require-complete --json

# 仓库内配方：读取 verification.runtime
npx @wil-works/evoke-agent runtime --recipe workspace-list \
  --base-url http://127.0.0.1:4176 --require-complete --json

# 页面未声明 runtime 时可用外部契约
npx @wil-works/evoke-agent verify src/pages/Orders.vue --plan plan.json \
  --runtime-file runtime.json --base-url http://127.0.0.1:5173 --json
```

### 契约结构（`verification.runtime` 或 `--runtime-file`）

```json
{
  "url": "/members?state={state}&theme={theme}&viewport={viewport}",
  "ready": "body[data-ready]",
  "timeoutMs": 5000,
  "states": ["default", "loading", "empty", "error"],
  "defaultState": "default",
  "colorSchemes": ["light", "dark"],
  "viewports": [
    { "name": "desktop", "width": 1440, "height": 900 },
    { "name": "mobile", "width": 390, "height": 844 }
  ],
  "stateAssertions": {
    "default": [
      { "type": "visible", "target": { "role": "heading", "name": "会员台账" } },
      { "type": "text", "target": "#summary", "contains": "共 128" }
    ],
    "empty": [
      { "type": "text", "target": "#empty-state", "contains": "暂无" }
    ]
  },
  "interactions": [
    {
      "name": "open-inspector",
      "state": "default",
      "theme": "light",
      "viewport": "desktop",
      "steps": [
        { "type": "click", "target": { "role": "row", "name": "林小满" } }
      ],
      "assertions": [
        { "type": "visible", "target": { "role": "dialog" } },
        { "type": "attribute", "target": "[data-testid=trigger]", "name": "aria-expanded", "value": "true" }
      ]
    }
  ],
  "allowedConsoleErrors": []
}
```

- URL 支持 `{state}`、`{theme}`、`{viewport}` 三个占位符；CLI `--url` 会覆盖契约里的 `url`。`--base-url` 必填于相对路径，绝对 URL 可不传。
- 展开规则：`defaultState` 跑全部主题×视口；其余状态只跑首主题×首视口；`interactions` 按显式组合追加。
- `ready` 默认 `body`，可为 CSS 选择器字符串或受控 target；等待可见后开始执行动作与断言，不使用固定 sleep。
- target 只能使用 `selector` / `role`（可带 `name`、`exact`）/ `text` / `label` 之一。动作只允许 `click / fill / press / hover / focus`；`click` / `hover` 可带 `position: { x, y }`（像素数字或百分比字符串，相对目标左上角）用于 canvas 内落点（图表悬浮、图例点选）。断言只允许 `visible / hidden / text / count / attribute / focused / widthUnchanged / minHeight / sameLeftEdge / above / noHorizontalOverflow / canvasPainted / noPageError / noConsoleError`。`text` 支持 `equals / contains / notContains` 三选一；`focused` 校验目标持有键盘焦点（关闭浮层归还焦点）；`widthUnchanged` 在动作前记录目标宽度并在动作后比对（浮层不得挤压主内容）；`minHeight` 校验目标高度下限（状态区不塌陷）；`sameLeftEdge`（`target` + `with`，±1px）校验标题与主体左边缘对齐；`above`（`target` + `with`）校验渲染后的区块上下顺序。未知字段或类型直接报 `runtime-config`，不执行任意脚本/表达式。
- 每个用例独立浏览器 context，固定 `zh-CN`、`Asia/Shanghai`、`reducedMotion: reduce`；`pageerror` 与非 `allowedConsoleErrors` 匹配的 `console.error` 自动失败。`--artifacts <dir>` 保存失败用例的全页截图。
- `--require-complete` 要求静态、计划、结构与本次 runtime 全部执行并通过；任何 `skipped`、`partial` 或未校验范围都会以 `runtime-incomplete` 返回非零。

`verify --json` 的 `summary` 新增 `static / runtime / visual / complete` 与运行时 `cases`（`planned / passed / failed / skipped`）。`complete:true` 仅表示本次请求且契约声明的层级全部执行并通过，不代表超出契约范围的“绝对无 bug”。

### 仓库内置 harness 与配方运行时

32 个配方（业务 12 + 图表 18 + 官网 2）已在 `verification.runtime` 写入真实状态与交互契约，由 `examples/evoke-agent-runtime/` 承接（私有 Vite 应用，不作为产品示例发布）：

- URL 协议：`/?recipe=<id>&state=<state>&theme=<light|dark>`，可选 `&chartType=<type>` 仅在骨架声明了 `chartType` 时覆盖图型（用于浏览器抽测 `allowedTypes` 非默认图型）。`src/skeletons.js` 用 Vite glob 自动发现 `packages/*/contracts/skeletons/*.vue`，配方 id 与骨架文件名一一对应。
- 骨架入口：内部持有演示状态的骨架暴露可选 `initialState`（业务工作区页与官网 2 页），其余骨架使用既有 `state` prop；harness 按骨架声明选择，不伪造状态。
- 官网 2 个骨架（`product-landing` / `case-showcase`）真实实现 `default / loading / empty / error`：loading 在保持区块顺序下显示占位与状态文案，empty 隐藏列表并保留引导与主操作，error 保留页头页脚并给出重试；桌面（1440×900）与移动（390×844）视口均无横向溢出，`verification.runtime` 断言标题/主体左边界、区块上下顺序、主导航、FAQ、CTA、焦点顺序与重试/空态退出。
- 图表固定夹具在 `src/chart-fixtures.js`，与配方文件、发布包分离；`src/chart-type-matrix.js` 登记 32 图型的浏览器抽测矩阵（18 默认配方 + 13 抽测 + 1 项单测依据）。
- 固定 `zh-CN` / `Asia/Shanghai` / `reducedMotion: reduce`、静态数据、无网络请求；`html` 预留 `scrollbar-gutter` 排除滚动锁造成的假宽度变化；`.agent-runtime[data-retry-count]` 暴露 retry 事件次数供错误态重试断言；harness 同时注册 `@wil-works/evoke-ui` 与 `@wil-works/evoke-business-ui`。

```bash
pnpm --filter @wil-works/evoke-agent-runtime dev   # http://127.0.0.1:4176
npx @wil-works/evoke-agent runtime --recipe workspace-list \
  --base-url http://127.0.0.1:4176 --require-complete --json
pnpm test:agent-runtime                            # Playwright：32 配方 + 13 图型抽测 + 引擎浏览器用例
```

自动化验收：`playwright.agent.config.mjs` 只启动 4176 harness，`runtime/recipes.spec.mjs` 跑 32 个配方（260 个浏览器用例：业务 90 + 图表 148 + 官网 22）、`runtime/chart-types.spec.mjs` 跑 13 个非默认图型抽测、`runtime/engine.spec.mjs` 跑引擎矩阵/失败截图/错误捕获/布局断言/CLI/安装态用例；失败截图写入 `artifacts/agent-runtime/`（CI 独立 `agent-runtime` job 运行并上传）。默认 `pnpm test` 不再包含 Chromium 用例：`runtime-harness.test.js` 校验 URL 协议、夹具与骨架 props 对齐、32 配方与骨架一一映射、状态覆盖、32 图型矩阵与断言完整性；`runtime.test.js` 覆盖无浏览器的契约校验、缺失声明与 skipped 范围门禁。

## 存量页面迁移（retrofit）

1. `npx @wil-works/evoke-agent adopt src/pages/OldPage.vue --out plan.json`：从旧页面读取已声明配方（或 `--recipe` 指定），生成可校验的 `plan.json`，并列出当前缺失的必需组件/槽位与模板语言。
2. `npx @wil-works/evoke-agent scaffold --plan plan.json --out src/pages/NewPage.vue`：用配方骨架承载新结构。
3. 把旧页面 `<script setup>` 中的业务数据、状态机与请求逻辑搬到新页面 `@fill` 处；模板保留骨架的槽位、顺序与组件选型。
4. 确实不需要某条必需结构时，在 `plan.deviations` 或页面 `<!-- deviation: 组件 | 原因 -->` 写明原因。
5. `npx @wil-works/evoke-agent verify src/pages/NewPage.vue --plan plan.json --json`，按诊断修复直到 `ok:true`。

旧版业务包（缺 `contracts/agent.json` 的 1.x）会给出 `legacy-package` 升级提示（business-ui 需 ≥2.2.0）；旧 `--eb-ng-*` / `eb-ng-*` 命名可先用 `migrate-tokens <文件或目录> --write` 批量迁移。

## 验收诊断协议

`verify --json` 输出 `{ ok, summary, diagnostics }`；每条诊断含 `severity / rule / file / line / message / expected / actual / fix`，Agent 按 `fix` 定向修复后重跑直到 `ok: true`。`ok: false` 退出码为 1，可作为 CI / hook 门禁。`summary` 带上 `scope`（`page-only` / `plan+page` / `plan-only`）、`planValidated`、`unchecked`、`partial` 与 `deepRules`：不带 `--plan` 时只校验页面（不含 `dataShape`、状态矩阵、计划图型一致性），不会把页面检查说成整份配方验收；结构、槽位与顺序已校验，不再留在 `unchecked`；`partial: true` 表示业务深度规则未执行（降级校验）。

页面结构按模板 AST 检查（注释/字符串里的组件标签不算数），并校验 `required: true` 的必需槽位（缺失报 `recipe-slot`）；`<template lang="pug">` 明确报 `pug-template`，请转 HTML 模板后再验收。`structure[].order` 在同父容器内按升序校验，违背报 `recipe-structure-order`：具名槽以 `<template #slot>` 位置为准，带具名槽的组件默认内容以显式 `#default` 或首个普通内容子节点为准；同一组件多次出现时允许选择任一满足顺序的实例，嵌套子组件按各自容器分组，不拿逻辑角色顺序当页面文档顺序。确需偏离时可用既有 deviation 机制降级为 warning。诊断中的 `file` 按被检项目当前工作目录显示。

> 说明：`business-ui` 的组件级深度静态规则（原生控件 / 硬编码色 / 刻度 / 槽位等）已随 `@wil-works/evoke-business-ui` 发布 `./spec`（含 `contracts/class-owners.json` 与令牌样式源），仅安装 npm 包的消费方项目即可执行完整校验（`summary.partial: false`）。仅当安装包缺少该校验内核时降级为通用结构 + Vue 编译校验，并以 `business-spec-unavailable` warning 与 `summary.partial: true` 明示。

## 编程式调用

```js
import { loadCatalog, searchRecipes, createPlan, scaffoldFromPlan, verifyRecipeFiles } from '@wil-works/evoke-agent'

const catalog = loadCatalog() // 从当前目录向上发现已安装契约包
const entries = searchRecipes(catalog, '列表 批量 筛选')
const plan = createPlan(catalog, 'workspace-list', task)
```
