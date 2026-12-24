# Evoke Agent Runtime Harness

私有、确定性的运行时验收载体，**不作为产品示例发布**。

- 按 URL 协议渲染 `packages/*/contracts/skeletons/<id>.vue`：
  `/?recipe=<id>&state=<state>&theme=<light|dark>`；可选 `&chartType=<type>` 仅覆盖声明了 `chartType` 的图表骨架（浏览器抽测非默认图型）。
- `src/skeletons.js` 用 `import.meta.glob` 自动发现全部骨架，配方 id 与骨架文件名一一对应，不维护手写映射表。
- 骨架状态入口：内部持有演示状态的骨架（业务工作区页与官网 2 页）用可选 `initialState`；其余骨架用既有 `state` prop。由 `src/harness.js` 按骨架声明选择。harness 同时注册 `@wil-works/evoke-ui` 与 `@wil-works/evoke-business-ui` 并引入三包样式。
- 图表固定夹具在 `src/chart-fixtures.js`（不写进配方或发布包）；`src/chart-type-matrix.js` 登记 32 图型覆盖矩阵（18 默认配方 + 13 浏览器抽测 + 1 项单测依据）。
- 流程数据全部固定、无网络请求；主题通过 `html.dark` + `data-theme` 固定，不读 `localStorage` 或系统偏好；`html` 预留 `scrollbar-gutter: stable`。
- `#app[data-ready="true"]` 在挂载后两帧写入，作为运行时验收的 `ready` 信号；`.agent-runtime[data-retry-count]` 暴露 retry 事件次数。
- 性能基准入口为同应用的 `bench.html` + `src/bench/`（`probe.js` Canvas/资源探针、`scenarios.js` 固定场景、`main.js` 的 `window.__chartBench`），由 `pnpm bench:charts`（`bench/charts/run.mjs`）驱动真实 Chromium 并输出 JSON / Markdown 报告；详见 `bench/charts/README.md`。

## 启动

```bash
pnpm --filter @wil-works/evoke-agent-runtime dev   # http://127.0.0.1:4176
```

## 验收

```bash
# 单个配方（读取 verification.runtime）
npx @wil-works/evoke-agent runtime --recipe workspace-list \
  --base-url http://127.0.0.1:4176 --require-complete --json

# 全量浏览器验收（Playwright 独立套件：32 配方 + 13 图型抽测 + 引擎用例）
pnpm test:agent-runtime
```

`playwright.agent.config.mjs` 只会自动启动 4176 harness（本地已有服务时复用）；CI 的独立 `agent-runtime` job 安装固定版本 Chromium 后运行。失败截图写到 `artifacts/agent-runtime/`（已 gitignore），测试产物在 `test-results/agent-runtime/`。
