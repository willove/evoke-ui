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

`business-ui` 的组件级静态规则（禁用原生控件、硬编码颜色、`:deep()`、`!important`、刻度闭合等）由业务包仓库里的 `packages/evoke-business-ui/scripts/spec/lib.mjs` 执行：

- 在完整仓库环境中运行时，`verify` 会加载完整内核；
- 在只安装了发布包的消费方项目中，会降级为通用结构 + Vue 编译校验，并输出一条 `business-spec-unavailable` warning（不阻塞 `ok`）；建议把深度规则放在业务仓库 CI 中执行。

## 相关

- [AI 生成](/guide/ai)：`generateChartSpec` / `buildChartPrompt` / `lintChartSpec` 的运行时数据直生与提示词契约
- [图表选型](/chart/)：32 种图型的适用数据形态与避免场景
