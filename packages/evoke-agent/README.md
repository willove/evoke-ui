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
```

## 命令

| 命令 | 作用 |
| --- | --- |
| `recipes list [--intent <关键词>] [--package <id>] [--json]` | 跨包检索配方与匹配理由 |
| `recipes show <id> [--json]` | 查看单个配方的意图、结构、状态与验收项 |
| `recipes verify [--json]` | 校验所有配方的契约完整性、骨架存在性与元数据 |
| `recipes audit [--max-age 180] [--now YYYY-MM-DD] [--write] [--json]` | 配方治理审计：陈旧、重复、共享骨架、漂移与覆盖率 |
| `plan --recipe <id> --task <task.json> --out plan.json` | 生成结构化计划并校验数据形态、状态覆盖与图表选型 |
| `scaffold --plan plan.json --out <文件.vue> [--force]` | 从配方骨架生成页面；替换 `[[key]]` 文案占位 |
| `verify <文件/目录> [--plan plan.json] [--json]` | 页面验收：Vue SFC 编译 + 配方结构 + chartType 语义 |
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

## 验收诊断协议

`verify --json` 输出 `{ ok, summary, diagnostics }`；每条诊断含 `severity / rule / file / line / message / expected / actual / fix`，Agent 按 `fix` 定向修复后重跑直到 `ok: true`。`ok: false` 退出码为 1，可作为 CI / hook 门禁。

> 说明：`business-ui` 的组件级深度静态规则（原生控件 / 硬编码色 / 刻度）依赖业务包完整源码与校验内核（仓库环境）；在仅安装发布包的消费方项目中会自动降级为通用结构 + Vue 编译校验，并以 `business-spec-unavailable` warning 明示。页面结构与骨架生成仍正常执行；深度规则建议在业务仓库 CI 中运行。

## 编程式调用

```js
import { loadCatalog, searchRecipes, createPlan, scaffoldFromPlan, verifyRecipeFiles } from '@wil-works/evoke-agent'

const catalog = loadCatalog() // 从当前目录向上发现已安装契约包
const entries = searchRecipes(catalog, '列表 批量 筛选')
const plan = createPlan(catalog, 'workspace-list', task)
```
