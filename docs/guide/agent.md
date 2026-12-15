# Agent 配方

把页面配方做成可执行的生成与验收资产：AI Agent 不再从空白页自由发挥，而是按 **选型 → 计划 → 脚手架 → 验收** 闭环工作。框架通过 npm 包内的 `contracts/` 向 Agent 提供机器可读的组件契约、选型矩阵、页面配方与可运行骨架。

## 随包发布的契约

- `@wil-works/evoke-business-ui`：155 个组件注册表、16 组选型矩阵、**12 个业务页面配方**与专属骨架，以及配方治理元数据
- `@wil-works/evoke-charts`：32 图型注册表、10 组选型矩阵、18 个图表配方与骨架
- `@wil-works/evoke-ui`：5 组官网区块选型与 2 个整页配方
- 契约可按包路径直接读取，例如 `@wil-works/evoke-business-ui/contracts/recipes/workspace-list.json`

业务配方（12 组）：`workspace-list` 列表台账 / `workspace-detail` 详情 / `workspace-board` 看板 / `dashboard-overview` 经营总览 / `order-approval` 审批工作台 / `step-form` 分步表单 / `settings-form` 设置表单 / `audit-log` 审计日志 / `kpi-card` KPI 卡 / `progress-ring` 进度环 / `ranking` 排行 / `trend-widget` 趋势卡。配方直接覆盖 32/155 个组件（21%），叠加 `selection.json` 单点选型后合计 105/155（68%）。

## 安装与运行

```bash
pnpm add -D @wil-works/evoke-agent @wil-works/evoke-business-ui @wil-works/evoke-charts
```

CLI 自动从当前目录向上发现项目中的 `contracts/agent.json`（支持 monorepo `packages/*` 与已安装的 `node_modules/@wil-works/*` 两种来源）。

```bash
# 1. 按意图找配方
npx @wil-works/evoke-agent recipes list --intent "列表 批量 筛选"

# 2. 计划：校验数据形态、状态覆盖与禁止项
npx @wil-works/evoke-agent plan --recipe workspace-list --task task.json --out plan.json
npx @wil-works/evoke-agent verify --plan plan.json --json

# 3. 从专属骨架起步（只改 @fill 处）
npx @wil-works/evoke-agent scaffold --plan plan.json --out src/pages/MembersPage.vue

# 4. 验收页面（Vue SFC 编译 + 配方结构 + 组件/令牌规则）
npx @wil-works/evoke-agent verify src/pages/MembersPage.vue --plan plan.json --json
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
- `scaffold` 只替换骨架里的 `[[key]]` 文案占位与骨架 `chartType`，不会碰 Vue `{{ }}` 插值。

## 验收与诊断

`verify --json` 输出 `{ ok, summary, diagnostics }`；每条诊断包含 `severity / rule / file / line / message / expected / actual / fix`，Agent 按 `fix` 修复后重跑直到 `ok: true`；`ok: false` 退出码为 1，可接入 CI / hook 门禁。

业务组件的深度静态规则（原生控件、硬编码颜色、`:deep()`、`!important`、刻度闭合等）来自 `packages/evoke-business-ui/scripts/spec/lib.mjs`：

- 完整仓库环境（含业务包源码）下 `verify` 加载完整内核；
- 仅安装发布包的项目中会降级为通用结构 + Vue 编译校验，并输出 `business-spec-unavailable` warning（不阻塞 `ok`），深度规则建议在业务仓库 CI 中执行。

## 治理与审计

所有配方必须带 `version / updatedAt / status / replacedBy` 元数据：

```bash
npx @wil-works/evoke-agent recipes verify   # 契约完整性、骨架存在性、标记与必需结构漂移
npx @wil-works/evoke-agent recipes audit    # 陈旧(>180天)、重复、共享骨架、废弃与覆盖率
```

仓库内开发还可用根脚本 `pnpm agent:check`、`pnpm agent:manifest`。完整流程与图表侧说明见 [Evoke Charts Agent 配方](https://evoke-charts.wil-works.com/guide/agent)。
