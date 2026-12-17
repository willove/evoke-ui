# Agent 配方

官网页面同样可以从「配方」起步，而不是让 AI 从空白页拼装：Evoke UI 把区块选型矩阵、整页配方与可运行骨架随 npm 包发布，Agent 按 **选型 → 计划 → 脚手架 → 验收** 闭环产出产品态页面。

## 随包发布的契约

- `@wil-works/evoke-ui/contracts/agent.json`：包入口（kind: site、tagMap、契约目录）
- `@wil-works/evoke-ui/contracts/selection.json`：5 组区块选型（导航 / 首屏 / 能力展示 / 信任背书 / 转化收口）
- 2 个整页配方与专属骨架：
  - `product-landing` 产品落地页：Navbar → Hero → LogoCloud → Bento / FeatureGrid → Pricing / Statistic → Faq → Cta → Footer
  - `case-showcase` 客户案例页：Navbar → Hero（含案例指标）→ 分区案例网格 / Quote → LogoCloud → Cta → Footer
- 契约按包路径可读：`@wil-works/evoke-ui/contracts/recipes/product-landing.json`

## 安装与调用

```bash
pnpm add -D @wil-works/evoke-agent @wil-works/evoke-ui
```

CLI 会从当前目录向上自动发现 `node_modules/@wil-works/*/contracts/agent.json`（或 monorepo 的 `packages/*/contracts`）。

```bash
# 1. 找配方
npx @wil-works/evoke-agent recipes list --intent "官网 产品 首屏 定价"

# 2. 生成计划（校验数据形态与状态覆盖）
npx @wil-works/evoke-agent plan --recipe product-landing --task task.json --out plan.json

# 3. 从专属骨架起步
npx @wil-works/evoke-agent scaffold --plan plan.json --out src/pages/ProductLanding.vue

# 4. 验收（Vue SFC 编译 + AST 必需区块与槽位 + 配方标记）
npx @wil-works/evoke-agent verify src/pages/ProductLanding.vue --plan plan.json --json

# 存量页面迁移：先提取计划与结构缺口
npx @wil-works/evoke-agent adopt src/pages/OldLanding.vue --out plan.json
```

## task.json 示例

```json
{
  "intent": "为 AI 数据产品做一屏官网落地页，突出能力矩阵、定价与 CTA",
  "dataShape": {
    "nav": "Array<{ label, href }>",
    "hero": "{ eyebrow, title, subtitle, actions }",
    "sections": "Array<{ type, title, items }>",
    "pricing": "Array<{ name, price, features }>",
    "faq": "Array<{ q, a }>"
  },
  "states": ["default", "loading", "empty", "error"],
  "content": { "brand": "Evoke Data", "headline": "让数据成为产品体验的一部分" }
}
```

- `dataShape` 必须覆盖配方声明的每个字段；`states` 必须覆盖 `stateMatrix` 的状态；
- 骨架中的 `[[key]]` 文案占位由 `scaffold` 替换；超出画面用窄屏/移动端断点与 `EvSection` 容器档位表达，不手写像素 `max-width`。

## 诊断与门禁

`verify --json` 输出 `{ ok, summary, diagnostics }`，诊断包含 `rule / file / line / message / expected / actual / fix`；`ok: false` 退出码为 1，可直接用于 CI / hook 门禁。`summary` 标明 `scope / planValidated / unchecked / partial`：不带 `--plan` 时仅校验页面范围；结构按同一容器内的 `structure[].order` 升序检查，顺序错误报 `recipe-structure-order`；`<template lang="pug">` 会报 `pug-template` 需转 HTML 模板；确有配方外偏离时在 `plan.deviations` 或 `<!-- deviation: 组件 | 原因 -->` 写明原因（warning 不阻断），存量页面可先 `evoke adopt <旧页面.vue> --out plan.json` 提取计划与结构缺口。

```json
{
  "severity": "error",
  "rule": "recipe-structure",
  "message": "配方 product-landing 要求的组件 EvFooter 没有出现在模板里",
  "fix": "按 recipe.structure 补齐 EvFooter 槽位；不要用自绘 div 替代框架组件"
}
```

### 可选运行时验收

静态验收不会加载浏览器。安装 `@playwright/test` 后可用 `verify <页面.vue> --plan plan.json --runtime --base-url <url> --url <path> --require-complete --json`（或外部契约 `--runtime-file runtime.json`）；配方侧命令为 `runtime --recipe <id> --base-url <url>`。运行器动态解析消费方 Playwright，只接受受控动作（`click / fill / press / hover / focus`，`click` / `hover` 可带 `position` 落点）与断言（`visible / hidden / text / count / attribute / focused / widthUnchanged / minHeight / sameLeftEdge / above / noHorizontalOverflow / canvasPainted / noPageError / noConsoleError`，`text` 支持 `notContains`；`sameLeftEdge` 验标题与主体左边缘，`above` 验区块渲染顺序），自动捕获 pageerror 与白名单外 console.error，未知字段直接报 `runtime-config`。仓库内 32 个配方（业务 12 + 图表 18 + 官网 2）已带 `verification.runtime`，由 `examples/evoke-agent-runtime/` harness（`/?recipe=<id>&state=<state>&theme=<light|dark>`，端口 4176）承接；官网骨架真实实现四态与桌面/移动视口验收。全量浏览器验收用 `pnpm test:agent-runtime`（Playwright 独立套件，CI 有独立 `agent-runtime` job）。

`summary` 同时给出 `static / runtime / visual / complete` 与 `cases`；声明 runtime 未执行时 `runtime:"skipped"` 并列入 `unchecked`，`--require-complete` 会以 `runtime-incomplete` 阻断不完整报告。完整字段与示例见 [`@wil-works/evoke-agent` README](https://github.com/willove/evoke-ui/tree/main/packages/evoke-agent)。

## 相关

- [区块与选型](/guide/design) · [完整 Agent 配方文档（含治理与图表/中后台配方）](https://evoke-charts.wil-works.com/guide/agent)
- 中后台配方：`@wil-works/evoke-business-ui/contracts/recipes/*`（12 组列表 / 详情 / 看板 / 表单 / 审批配方）
