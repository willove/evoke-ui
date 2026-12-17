# Agent 配方

把「配方」做成可执行的生成与验收资产：框架不再只是组件清单，而是给 AI Agent 一套**选型 → 计划 → 脚手架 → 验收**的闭环。Agent 不再从空白页自由发挥、写完再靠人工返工，而是从合法骨架起步、只填业务内容，并通过机械验收才算交付。

## 覆盖范围

契约随 npm 包发布，安装后即可从 `contracts/` 读取：

| 包 | 契约内容 |
| --- | --- |
| `@wil-works/evoke-charts` | 32 图型注册表 `chart-types.json`、10 组选型矩阵 `selection.json`、18 个图表配方（趋势 / 对比 / 构成 / 层级 / 漏斗 / KPI 状态 / 散点 / 热力 / 日历 / 瀑布 / 双轴 / 关系 / 韦恩 / 甘特 / 排名 / 直方 / 分布）与专属骨架 |
| `@wil-works/evoke-business-ui` | 155 组件注册表、选型矩阵、12 个业务页面配方（列表 / 详情 / 看板 / 总览 / 审批 / 分步表单 / 设置 / 审计日志 / KPI / 进度环 / 排行 / 趋势卡）与专属骨架 |
| `@wil-works/evoke-ui` | 5 组区块选型矩阵、2 个官网整页配方（产品落地页 / 客户案例页）与专属骨架 |

charts 的 32 个图型全部被至少一个配方的 `chartSelection.allowedTypes` 覆盖；业务配方直接覆盖 32/155 组件，叠加 `selection.json` 单点选型后覆盖约 68%。

## 安装与调用

```bash
pnpm add -D @wil-works/evoke-agent @wil-works/evoke-charts @wil-works/evoke-business-ui @wil-works/evoke-ui
```

CLI 会从当前目录向上自动发现 `packages/*/contracts/agent.json`（monorepo）或 `node_modules/@wil-works/*/contracts/agent.json`（安装依赖的项目）；也可用 `EVOKE_AGENT_ROOT=<目录>` 或 `evoke-agent --root <目录>` 显式指定。

```bash
# 1. 按意图找配方
npx @wil-works/evoke-agent recipes list --intent "趋势 时间序列"

# 2. 准备 task.json 并生成计划（计划不过不得写页面）
npx @wil-works/evoke-agent plan --recipe trend-panel --task task.json --out plan.json

# 3. 校验计划（数据形态 / 状态覆盖 / chartType 语义）
npx @wil-works/evoke-agent verify --plan plan.json --json

# 4. 从专属骨架起步（只改 @fill 处）
npx @wil-works/evoke-agent scaffold --plan plan.json --out src/charts/TrendPanel.vue

# 5. 验收：Vue SFC 编译 + 配方结构 + chartType 语义
npx @wil-works/evoke-agent verify src/charts/TrendPanel.vue --plan plan.json --json
```

也可以直接消费契约而不走 CLI：

```js
import chartTypes from '@wil-works/evoke-charts/contracts/chart-types.json'
import trend from '@wil-works/evoke-charts/contracts/recipes/trend-panel.json'
import { loadCatalog, createPlan, scaffoldFromPlan, verifyRecipeFiles } from '@wil-works/evoke-agent'
```

## task.json 最小结构

```json
{
  "intent": "看近 12 个月营收与成本走势，识别增长拐点",
  "dataShape": {
    "labels": "Array<string>（2026-01 至 2026-12）",
    "series": "Array<{ name, data: number[] }>"
  },
  "states": ["default", "loading", "empty", "error"],
  "content": {
    "chartType": "line",
    "chartRationale": "连续月度时间序列，选 line 看趋势与拐点"
  }
}
```

- `dataShape` 必须覆盖配方 `dataShape` 的每个字段；
- `states` 必须覆盖配方 `stateMatrix` 的状态（默认 / 加载 / 空 / 错误）；
- 带 `chartSelection` 的配方必须在 `content` 提供合法 `chartType`（属于 `allowedTypes`）与非空 `chartRationale`，`scaffold` 会把它注入骨架的 `chartType` prop，禁止绕开默认值直接写死 `options.type`。

## 验收诊断协议

`verify --json` 输出 `{ ok, summary, diagnostics }`，每条诊断：

```json
{
  "severity": "error",
  "rule": "recipe-structure",
  "file": "src/charts/TrendPanel.vue",
  "line": 1,
  "message": "配方 trend-panel 要求的组件 ev-chart 没有出现在模板里",
  "expected": "模板包含 <ev-chart> 或 <EvChart>",
  "actual": "缺失必需结构组件",
  "fix": "按 recipe.structure 补齐 ev-chart 槽位；不要用自绘 div 替代框架组件"
}
```

Agent 按 `fix` 定向修复后重跑，直到 `ok: true`。`ok: false` 时退出码为 1，可直接作为 CI / hook 门禁。`recipes audit` 还会检查陈旧（默认 180 天）、骨架漂移、重复与共享骨架、废弃与覆盖率；`recipes verify` 校验元数据与骨架标记完整性。

可选运行时验收：`verify <页面.vue> --plan plan.json --runtime --base-url <url> --url <path> --require-complete --json`，配方侧用 `runtime --recipe <id> --base-url <url>`。消费方需自行安装 Playwright；引擎动态解析，缺失返回 `runtime-unavailable`。契约只接受受控动作/断言（`click` / `hover` 可带 `position` 落点；断言含 `focused`、`widthUnchanged`、`minHeight`、`sameLeftEdge`、`above`、`canvasPainted`、`text.notContains` 等），不执行任意脚本；每用例独立 context，自动捕获 pageerror 与白名单外 console.error；`--artifacts <dir>` 保存失败截图。默认态跑全部主题×视口、其余状态跑首主题×首视口；声明状态使用 `{state}` / `{theme}` / `{viewport}` URL 占位符。`summary.complete` 仅在本次请求且契约声明层级全部执行通过时为 true，`--require-complete` 对 skipped/partial/failed 以 `runtime-incomplete` 返回非零。32 个配方（业务 12 + 图表 18 + 官网 2）均已落地 runtime 契约并由 `examples/evoke-agent-runtime/` harness 承接：18 个图表配方覆盖默认图型 + 四态 + 键盘巡历/悬浮 tooltip/图例点选/重试，其余 allowedTypes 图型登记在浏览器抽测矩阵（13 项）+ 单测依据（`candle`）；官网 2 个骨架覆盖四态、明暗主题与桌面/移动视口、标题/主体左边界、区块上下顺序、主导航、FAQ、CTA、焦点顺序与重试/空态退出。全量浏览器验收用 `pnpm test:agent-runtime`（Playwright，CI 独立 `agent-runtime` job）。

`verify --json` 的 `summary` 标明 `scope`（`page-only` / `plan+page` / `plan-only`，请求 runtime 后追加 `+runtime`）、`planValidated`、`unchecked`、`partial` 与 `deepRules`：不带 `--plan` 时只校验页面结构与规则，不校验 `dataShape` 覆盖、状态矩阵与计划图型一致性；`partial: true` 表示业务深度规则未执行。结构按模板 AST 检查（注释/字符串不算组件），缺少必需槽位报 `recipe-slot`，同容器结构不按 `structure[].order` 升序报 `recipe-structure-order`，`<template lang="pug">` 明确报 `pug-template` 需转 HTML 模板；结构、槽位与顺序已检查，不再作为 `unchecked` 项。存量页面可先 `evoke adopt <旧页面.vue> --out plan.json` 提取计划与结构缺口；显式偏离写在 `plan.deviations` 或 `<!-- deviation: 组件 | 原因 -->`，记为 warning 不阻断。

## 配方目录结构

```text
<包>/contracts/
  agent.json           # 包入口：id、包名、注册表、选型、配方目录与 tagMap
  chart-types.json     # 图表：32 图型（dataShape / when / avoid / alternatives）
  selection.json       # 选型矩阵：任务意图 / 数据形态 → 候选项
  recipes/*.json       # 配方：intent、structure、dataShape、stateMatrix、forbidden、acceptance...
  skeletons/*.vue      # 专属骨架，首部标记 <!-- recipe: <id> -->
```

## 业务页面的深度校验

`business-ui` 的组件级静态规则（禁用原生控件、硬编码颜色、`:deep()`、`!important`、刻度闭合等）校验内核随包发布为 `@wil-works/evoke-business-ui/spec`（所需 `contracts/class-owners.json` 与令牌样式源一并随包分发）：

- 仅安装 npm 包的消费方项目中，`verify` 直接执行完整深度规则（`summary.partial: false`）；
- 只有安装包缺少该校验内核（旧版/裁剪安装）时才降级为通用结构 + Vue 编译校验，输出 `business-spec-unavailable` warning 且 `summary.partial: true`、`deepRules: "degraded"`；请升级 `@wil-works/evoke-business-ui` 到 ≥2.2.0；
- 旧版业务包（无 `contracts/agent.json`）会额外给出 `legacy-package` 升级提示，旧 `--eb-ng-*` / `eb-ng-*` 命名可用 `evoke migrate-tokens <路径> --write` 迁移。

## 相关

- [AI 生成](/guide/ai)：`generateChartSpec` / `buildChartPrompt` / `lintChartSpec` 的运行时数据直生与提示词契约
- [图表选型](/chart/)：32 种图型的适用数据形态与避免场景
