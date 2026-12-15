# Evoke Agent Kit

把「配方」从文档升级为可执行的生成与验收资产：各包提供机器可读契约、配方 JSON 与可运行骨架，Agent 通过命令行按 **选型 → 计划 → 脚手架 → 验收** 闭环工作，避免从空白页自由发挥和人工返工。

## 快速开始

```bash
# 1. 按意图找配方
pnpm agent recipes list --intent "列表 批量 筛选"

# 2. 准备 task.json 并生成计划（计划不过不得写页面）
pnpm agent plan --recipe workspace-list --task task.json --out plan.json

# 3. 校验计划
pnpm agent verify --plan plan.json

# 4. 从骨架起步（只改 @fill 处）
pnpm agent scaffold --plan plan.json --out src/pages/MembersPage.vue

# 5. 验收（契约 + 结构 + 令牌/样式，输出结构化诊断）
pnpm agent verify src/pages/MembersPage.vue --plan plan.json --json
```

常用子命令：

| 命令 | 作用 |
| --- | --- |
| `recipes list [--intent <关键词>] [--package <id>] [--json]` | 跨包检索配方与匹配理由 |
| `recipes show <id> [--json]` | 查看单个配方的意图、结构、状态、验收项 |
| `recipes verify [--json]` | 校验所有配方的契约完整性、骨架存在性与配方标记 |
| `plan --recipe <id> --task <task.json> --out plan.json` | 生成结构化计划并校验数据形态与状态覆盖 |
| `scaffold --plan plan.json --out <文件.vue> [--force]` | 从配方骨架生成页面；可替换 `[[key]]` 文案占位 |
| `verify <文件/目录> [--plan plan.json] [--json]` | 页面验收：Vue SFC 编译检查 + 配方结构 + chartType 语义；`business-ui` 复用现有 `spec` 校验内核 |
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

- `business-ui`：9 个配方（workspace-list / workspace-detail / workspace-board / dashboard-overview / order-approval / kpi-card / progress-ring / ranking / trend-widget），复用现有 155 个组件的契约与完整静态校验。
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

## 当前边界

- 现有强规则验收集中在 `business-ui`（复用 `scripts/spec/lib.mjs` 的结构、令牌、反模式检查）；`charts` 已做配方/计划契约、`chartType` 注入与越权/偏离计划校验、必需结构检查，运行时截图/交互验收尚未并入本命令。骨架与页面都会先过 Vue SFC 编译检查，语法/模板错误会以 `sfc-compile` 诊断拦截。
- `plan` 是软前置，真正防绕过仍依赖 CI 执行 `verify` / `agent:check` 与交付附报告；
- 共享骨架的旧配方（如 `order-approval` 复用 `workspace-detail.vue`）能通过配方契约检查，但生成页仍以骨架内的配方标记为准，后续应为这类配方拆分专属骨架。

## 测试

`tools/agent/test/agent.test.js` 覆盖：目录发现、配方契约校验、图表 32 图型与选型矩阵闭合、18 个图表配方全量覆盖 32 图型且默认计划/骨架/验收闭环、图表契约专项校验、计划校验失败诊断、CLI 端到端闭环（业务列表 + 经营总览看板 + 官网两页）、`sfc-compile` 语法拦截、`chartType` 注入/越权/偏离计划拦截、缺失配方标记与缺失必需组件的拦截、manifest 同步。
