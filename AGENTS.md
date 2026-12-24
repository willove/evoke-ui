# AGENTS.md

## 配方驱动页面任务强制工作流（先计划、后生成、再验收）

任何中后台页面、图表卡片/看板或由配方覆盖的页面任务，必须通过 `tools/agent/cli.mjs` 闭环，**禁止从空白页自由布局、禁止绕过配方直接手写整页样式**：

1. 查配方：`node tools/agent/cli.mjs recipes list --intent "任务关键词"`（需要细节用 `recipes show <id>`）。
2. 写 `task.json`：必须包含 `intent`、覆盖配方全部字段的 `dataShape`、覆盖 default / loading / empty / error 的 `states`；图表任务在 `content` 写 `chartType` 与 `chartRationale`。
3. 生成并校验计划：`node tools/agent/cli.mjs plan --recipe <id> --task task.json --out plan.json`，再跑 `verify --plan plan.json`。
4. 从骨架起步：`node tools/agent/cli.mjs scaffold --plan plan.json --out <页面.vue>`；只改标 `@fill` 的业务内容与数据接入，不改配方骨架的结构顺序、槽位与组件选型。
5. 验收：`node tools/agent/cli.mjs verify <页面.vue> --plan plan.json --json`；按诊断逐条修复直到 `ok:true`，交付时附上 verify 报告与配方 id / 版本。`verify --json` 的 `summary` 会标明 `scope / planValidated / unchecked / partial / deepRules` 与 `static / runtime / visual / complete`；不带 `--plan` 只算页面校验，不能把 `ok:true` 当成整份配方验收。需要真实浏览器验收时显式加 `--runtime --base-url <url>`（或 `--runtime-file <json>`）；涉及交互/状态/图表的交付加 `--require-complete`，`runtime:"skipped"`、`partial` 或 `complete:false` 都不得宣称完整验收。仓库内 32 个配方（业务 12 + 图表 18 + 官网 2）已声明 `verification.runtime`，自检可启动 `pnpm --filter @wil-works/evoke-agent-runtime dev`（`http://127.0.0.1:4176`）后执行 `node tools/agent/cli.mjs runtime --recipe <id> --base-url http://127.0.0.1:4176 --require-complete --json`；全量浏览器验收用 `pnpm test:agent-runtime`（Playwright，不混入默认 `pnpm test`）。
6. 确实需要偏离配方时，不得静默自创：优先在 `task.deviations` / `plan.deviations` 写 `{ component 或 slot, reason }`，或在页面模板写 `<!-- deviation: 组件或slot:槽位 | 原因 -->`（原因必填，`verify` 记为 warning 不阻断）；结构性变更仍先改配方契约与骨架并运行 `node tools/agent/cli.mjs recipes verify`，`pnpm agent:check` 必须通过。
7. 存量页面迁移先走 retrofit：`node tools/agent/cli.mjs adopt <旧页面.vue> --out plan.json` 提取计划与结构缺口 → `scaffold` 到新页面 → 搬迁 `<script setup>` 业务逻辑到 `@fill` → `verify --plan`；`<template lang="pug">` 不再误报缺组件，而是明确报 `pug-template`，需转为 HTML 模板后再验收。
8. 旧版 `@wil-works/evoke-business-ui`（缺 `contracts/agent.json`）会报 `legacy-package` 升级提示（需 ≥2.2.0）；旧 `--eb-ng-*` / `eb-ng-*` 命名用 `node tools/agent/cli.mjs migrate-tokens <路径> --write` 迁移。

配方源在各包 `contracts/`（`agent.json` 描述入口、`recipes/*.json` 为配方、`skeletons/*.vue` 可运行骨架）；图表选型矩阵在 `packages/evoke-charts/contracts/selection.json`，图型注册表在 `chart-types.json`。机器可读总清单由 `pnpm agent:manifest` 生成，禁止手改 `tools/agent/generated/agent-manifest.json`。

**配方治理**：配方必须带 `version` / `updatedAt` / `status`（`draft|reference|stable|deprecated`）与专属骨架；不再维护的配方标 `deprecated` 并写 `replacedBy`，不得继续满足于无骨架或共享骨架。修改配方内容时同步更新 `updatedAt`；`pnpm agent:audit` 会报告超过 180 天未复核、组件/骨架漂移、重复配方与覆盖缺口，具体规则与生命周期见 `tools/agent/README.md`。`pnpm agent:check`（契约校验 + 治理审计 + manifest 同步）必须通过。

## UI 与文案任务必走规范

- 任何"写页面/组件布局/工具面板/落地页"的任务：开工前先读 `.agents/skills/frontend-ui-ux/SKILL.md`（定调三问 → 功能披露 → 截图自验证）。
- 任何"写宣传文案/卖点/界面说明文字"的任务：开工前先读 `.agents/skills/minimal-copy-disclosure/SKILL.md`（卖点提炼 → 说明五档下沉 → 删字测试）。
- 两套规范共同的硬要求：交付前用浏览器截图逐条自查，没有截图不许报"完成/变好了"。

## evoke-business-ui 中后台页面必走契约

用 `@wil-works/evoke-business-ui` 拼中后台页面（列表、看板、详情、审批、表单页）时，按这个顺序取信息，不要凭印象选组件：

1. **先选型**：`packages/evoke-business-ui/contracts/selection.json`（可读版 `docs/specs/generated/selection.md`）。按任务意图找到对应的一组，按 `options` 的先后顺序逐个对照 `when`，取第一个成立的条件；每个组都带 `rule`（判断顺序）与 `misuse`（常见错配）。
2. **再看单组件**：同目录 `components.json` 里读该组件的 `useWhen` / `avoidWhen` / `slots` / `forbidden`，确认没有用反。`avoidWhen` 一律写明替代组件。
3. **整页按配方起步**：`contracts/recipes/*.json` 给出结构顺序、状态矩阵与验收项；骨架代码在 `contracts/skeletons/*.vue`，直接复制改，不要从空白页开始拼。当前业务配方覆盖列表/详情/看板/总览/审批/分步表单/设置/审计与挂件卡；找不到合适配方时先评估补配方，而不是自造整页。
4. **都不合适才手写**：在手写处写注释说明为什么既有组件不满足。组件库已有能力却自己重写一遍，视同缺陷。

契约由 `pnpm spec:verify` 把关：用了未登记组件、通栏容器里直接放表格、出现刻度外像素值、卡片套卡片等都会被拦下。改契约后跑 `pnpm spec:docs` 重新生成 `docs/specs/generated/`。

## evoke-ui 整页组装硬规则

用 evoke-ui 拼整页（官网/落地页/案例页）时，优先走配方 `product-landing` / `case-showcase`：`node tools/agent/cli.mjs recipes list --package ui` → `plan` → `verify --plan` → `scaffold`（只填业务数据）→ `verify <页面.vue> --json`，同时遵守：

- **EvSection 默认定宽居中**（`width` 档：narrow 920 / default 1152 / wide 1360）；通栏 `width="full"` 仅限出血大件——跑马灯、整宽图表、分屏滚动场景、出血大图，且要能说出哪个子元素是出血大件。
- **标题与主体共用同一个容器**：区块的左右边界对整个区块生效一次。禁止只给主体内层 `div` 手写 `max-width`——那会让标题通栏、卡片居中，同一区块出现两条左边界。
- **宽度只来自档位令牌**：页面私写的像素 `max-width` 一律禁止；比档位更窄的阅读测宽（如描述 560px）下沉到组件内部排版，不用第二个容器实现。
- **判定（截图可查）**：每个标准区块，标题左边缘与主体左边缘 x 相同（居中对齐的区块量中轴）；全页只有「内容容器边」与「出血大件边」两种边界，找不到第三种像素值。

## 视觉回归与基线

- 视觉回归覆盖 ui / business / charts 三站：`pnpm visual`（先构建三站再全量对比）或 `pnpm visual:only`（dist 已最新时）；Linux 固定环境用 `pnpm visual:linux` / `pnpm visual:update:linux`（Playwright 官方 `v1.63.0-noble` 容器，Ubuntu + 镜像字体 + Chromium 版本随镜像锁定）。
- **基线按平台隔离**：Linux 只读写 `visual/**/*-linux.png`，绝不复用 Darwin 图片；无基线或不匹配直接失败（`updateSnapshots: 'none'`），不再自动补写。
- **CI 永不更新基线**：更新只允许在非 CI 环境显式执行 `pnpm visual:update`（当前平台）或 `pnpm visual:update:linux`，更新前先确保页面语义守卫与 `pnpm test:agent-runtime` 通过。
- **基线更新单独提交**：提交信息附变化图片清单与原因；CI 失败时上传 `test-results/visual/`（actual / expected / diff / trace）。详见 `visual/README.md`。
- 三站视觉回归在 PR 与 `main` 均全量运行；失败阻断合并，无基线时按失败处理，不得以截图相似度替代语义验收。

## Charts 性能基线（EvChart / 3D 变更必跑）

- 性能基线命令：`pnpm bench:charts`（真实 Chromium，预热 5 + 采样 10，11 个固定场景）；产物 `artifacts/charts-bench/charts-bench.{json,md}`，基线 `bench/charts/baseline.json`。
- 改 `packages/evoke-charts/src/**` 或 3D 渲染路径前，先确认当前基线；改动后用 `pnpm bench:charts -- --baseline bench/charts/baseline.json` 做 before/after 对照并附报告路径。
- 初始阶段仅报告不设门禁：|Δp50| 超过 20% 需查明原因（同机同环境复测、核对离散度），不得以放宽探针或改预算掩盖回归。
- 场景、口径、清理校验与已知竞态见 `bench/charts/README.md`。
