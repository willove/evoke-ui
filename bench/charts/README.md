# Charts 性能基准（PR-08）

复用 `examples/evoke-agent-runtime` 的确定性 harness，在真实 Chromium 中对固定图表场景做多样本采样，生成同一提交可重复的 JSON 与 Markdown 报告。**当前阶段只报告、不设失败门禁**：先连续收集基线并确认离散度，稳定后再对显著回退设预算。

## 运行

```bash
# 全量 11 个场景（预热 5 次 + 采样 10 次），读取 bench/charts/baseline.json 做对照
pnpm bench:charts

# 写入 / 更新基线（默认 bench/charts/baseline.json）
pnpm bench:charts -- --save-baseline

# 只跑部分场景 / 控制采样规模
pnpm bench:charts -- --only line-100k,scatter-10k --warmup 3 --samples 5

# 显式指定基线（PR-09 重构前/后对照）
pnpm bench:charts -- --baseline bench/charts/baseline.json --out-dir artifacts/charts-bench/after-pr09a
```

- 产物：`artifacts/charts-bench/charts-bench.json`、`artifacts/charts-bench/charts-bench.md`（已 gitignore）；基线 JSON 在 `bench/charts/baseline.json`（入库，供前后对照）。
- 命令始终返回 0（仅报告）；只有基准自身异常、页面 `pageerror` / `console.error` 或 destroy 清理不完整才返回 1。
- 退出前会关闭 Vite harness 与 Chromium；不修改产品源码或发布包。

## 入口与文件

| 文件 | 作用 |
| --- | --- |
| `examples/evoke-agent-runtime/bench.html` | 独立基准页（复用 harness 的 Vite 别名与三包源码） |
| `examples/evoke-agent-runtime/src/bench/probe.js` | Canvas 2D 绘制调用/帧计时、rAF/定时器/Observer/事件监听生命周期探针 |
| `examples/evoke-agent-runtime/src/bench/scenarios.js` | 固定种子数据、场景规模、update 变体与抽稀代表点计算 |
| `examples/evoke-agent-runtime/src/bench/main.js` | `window.__chartBench.runSample(id)`：挂载/更新/hover/resize/3D 投影绘制拆分/destroy 清理 |
| `bench/charts/run.mjs` | 维护命令：启动 Vite、真实 Chromium 采样、汇总、写 JSON/Markdown、基线对照 |
| `bench/charts/stats.mjs` | 统计与报告纯函数（p50/p95、离散度、基线对比、Markdown） |
| `bench/charts/stats.test.js` | 统计、聚合、基线对比与报告结构单测（随 `pnpm test` 运行） |
| `bench/charts/baseline.json` | 首次连续采集的基线（含环境、样本数、各指标汇总、清理结果） |

## 场景

| 场景 id | 图型 | 数据规模 / 特点 |
| --- | --- | --- |
| `line-10k` / `area-10k` | 折线 / 面积 | 10,000 点，5 段 null 断段，dataZoom 60–100% |
| `line-100k` / `area-100k` | 折线 / 面积 | 100,000 点，10 段 null 断段，dataZoom 60–100% |
| `scatter-10k` | 散点 | 10,000 点（3 组），连续 16 次 hover（位置缓存路径） |
| `calendar-365` | 日历热力 | 整年 365 天（2026） |
| `treemap-deep` / `sunburst-deep` | 矩形树图 / 旭日图 | 4 级层级、164 节点、96 叶子标签 |
| `bar3d-forest` | 3D 柱状 | 10 类目 × 8 系列 = 80 柱 |
| `scatter3d-cloud` | 3D 散点 | 2,000 个三元组点 |
| `surface3d-grid` | 3D 曲面 | 40×40 网格 = 1,600 面片 |

固定环境：Chromium（Playwright 锁定的 headless 版本）、viewport `1280×800`、DPR 1、`zh-CN`、`Asia/Shanghai`、`prefers-reduced-motion: reduce`，图表容器 `960×480`，options 显式 `animation.enabled=false`。数据由固定种子生成，无网络请求。

## 指标口径

- **首帧（ms）**：`app.mount()` 开始到首帧完成的挂载耗时（含 Vue 挂载与首次 `renderChart` / `render3d`）。
- **更新（ms）**：2D 为 `update()` 经 16ms 防抖后触发的渲染帧耗时（不含防抖等待）；3D 为 `update()` 到新投影完成。
- **hover / resize（ms）**：单帧渲染耗时。2D 用 Canvas 顶层 `save()→restore()` 圈定 `renderChart`；hover 连续移动 16 步（`showTooltipAt` 为同步 redraw）；resize 改容器宽度触发 `ResizeObserver` → `debouncedRender(false)`。
- **首帧绘制调用**：首帧内统计的 Canvas 2D 绘制/路径/文本 API 调用次数。
- **抽稀后代表点**：折线/面积按 `dataZoom` 可见切片与列预算 `floor(plotArea.width)` 调 `minMaxDecimatePoints` 计算，JSON 记录 `inputPoints / visiblePoints / columns / decimatedPoints`。
- **3D 投影 / 绘制**：直接调 `render3d` 单帧测量。`drawMs` 为 Canvas 2D API 调用耗时之和（含逐调用计时包装开销）；`projectionMs = renderMs − drawMs`，包含建景、投影与绘制循环控制。
- **destroy 清理**：对比挂载前资源快照，检查仍存活的新增 rAF、定时器、ResizeObserver/MutationObserver、window/document/仍连接节点的监听；`destroy()` 后继续派发 `pointerup` / `keydown(Escape)` / `ev-theme-change` 并验证不再产生绘制；2D 还要求画布宽高归零。
- **统计**：至少 5 次预热后采样 10 次；p50/p95 用线性插值；报告的离散程度含 min–max、样本标准差 σ 与 CV；hover / resize 汇总全部帧并标注 `n`。
- **instrumentation 说明**：2D/3D 首帧与帧耗时包含探针的 Canvas 方法计数开销；前后对照使用同一探针，相对变化可比。`Vue Transition` 的 `whenTransitionEnds` 180ms 兜底定时器属于 Vue 内部过渡等待，清理校验时豁免。

## 基线策略（先报告后预算）

1. 当前命令 `gate.enforced=false`，即使与基线相比明显变慢也只标 ⚠（|Δ| ≥ 20%），不返回非零。
2. 连续多轮运行并观察 CV / min–max，确认目标场景离散度后，再在 `stats.mjs` / `run.mjs` 中按环境写入预算阈值与 `--enforce` 开关。
3. 基线与环境（CPU/OS/Chromium 版本）绑定；不同机器之间只比较趋势，不作为绝对预算。PR-09 每个重构子批应在本机用 `--baseline` 做 before/after 对照，并附 JSON/报告路径。

## 首次基线（2026-12-18）

环境：Apple M1 Max / 32 GB / macOS arm64 / Chromium 153.0.8010.12（Playwright 1.63.0），预热 5 + 采样 10；本基线生成于工作树含 PR-01～PR-08 改动、提交 `edc00c0+worktree`。完整数值见 `bench/charts/baseline.json`。

| 场景 | 首帧 p50/p95 (ms) | 更新 p50/p95 (ms) | hover p95 | resize p95 | 首帧绘制调用 | 抽稀代表点 | destroy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| line-10k | 8.40 / 9.37 | 3.10 / 3.53 | 3.42 | 3.70 | 6,892 | 2,641 / 4,000 | 10/10 |
| area-10k | 8.55 / 8.80 | 3.20 / 3.73 | 3.30 | 3.70 | 9,443 | 2,587 / 4,000 | 10/10 |
| line-100k | 88.10 / 92.88 | 77.40 / 115.32 | 113.63 | 81.89 | 43,359 | 3,123 / 40,000 | 10/10 |
| area-100k | 94.90 / 124.31 | 79.55 / 90.37 | 119.30 | 117.89 | 46,484 | 3,121 / 40,000 | 10/10 |
| scatter-10k | 12.40 / 13.93 | 8.80 / 9.72 | 9.93 | 9.50 | 40,125 | — | 10/10 |
| calendar-365 | 2.40 / 2.66 | 0.90 / 0.90 | 1.30 | 1.41 | 4,472 | — | 10/10 |
| treemap-deep | 2.45 / 2.91 | 1.00 / 1.21 | 1.21 | 1.41 | 2,125 | — | 10/10 |
| sunburst-deep | 2.55 / 2.75 | 1.05 / 1.15 | 2.61 | 2.40 | 1,229 | — | 10/10 |
| bar3d-forest | 3.30 / 3.57 | 1.05 / 1.16 | — | 1.30 | 5,562 | — | 10/10 |
| scatter3d-cloud | 14.10 / 15.21 | 5.80 / 6.47 | — | 7.70 | 32,356 | — | 10/10 |
| surface3d-grid | 12.00 / 13.21 | 5.45 / 6.66 | — | 7.41 | 34,110 | — | 10/10 |

3D 直接 `render3d` 拆分：`bar3d-forest` 投影 1.40 / 绘制 0.80 ms；`scatter3d-cloud` 投影 7.80 / 绘制 2.80 ms；`surface3d-grid` 投影 7.15 / 绘制 2.60 ms。

## 已知发现（留给 PR-09D 生命周期收口）

- **挂载后立即 `update()` 与初始 ResizeObserver 竞态**：`ResizeObserver` 首次回调无差别调用 `debouncedRender(false)`，会覆盖同一 tick 内 `update()` 排的 `debouncedRender(true)`；随后 `render(false)` 因尺寸未变提前返回，导致本次 update 丢帧。基准在挂载后等两帧让首次 ResizeObserver 回调落定再开始测量更新；这是 EvChart 组件的真实行为缺陷，PR-08 不夹带行为改动，留待 PR-09D 生命周期清理统一处理（可让 ResizeObserver 只在尺寸实际变化时调度重绘）。
- **根因上下文**：`packages/evoke-charts/src/chart.vue` 的 `setupResizeObserver()` 与 `render()` 的 `width === lastWidth && height === lastHeight && !animate` 早退共同触发。
