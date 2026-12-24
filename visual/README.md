# 视觉回归（Linux 基线）

Playwright 截图对比，覆盖三个文档站：`visual/ui.spec.mjs`（官网）、`visual/business.spec.mjs`（中后台）、`visual/charts.spec.mjs`（图表）。

## 固定环境

Linux CI 使用官方镜像 `mcr.microsoft.com/playwright:v1.63.0-noble`，job 整体在容器内运行，环境由镜像 tag 锁定：

| 项 | 固定值 |
| --- | --- |
| OS | Ubuntu 24.04（noble，Playwright 官方镜像） |
| Playwright / Chromium | `@playwright/test@1.63.0`（`pnpm-lock.yaml` 锁定），Chromium 与字体同版本镜像自带 |
| 字体 | 镜像内置字体，不使用宿主字体或系统回退 |
| viewport / DPR | `1280×800` / `deviceScaleFactor: 1` |
| locale / timezone | `zh-CN` / `Asia/Shanghai` |
| 并发 | `workers: 1` |
| 截图选项 | `animations: 'disabled'`、`caret: 'hide'`、`maxDiffPixelRatio: 0.02` |

镜像 tag 与 `@playwright/test` 版本必须同步升级；改其一即视为环境变更，需要重新生成 Linux 基线并单独提交。

## 基线命名与平台隔离

- 文件名形如 `visual/ui.spec.mjs-snapshots/<name>-<project>-linux.png`；Darwin 为 `-darwin.png`。
- `playwright.config.mjs` 固定 `snapshotPathTemplate` 与 `{-snapshotSuffix}`，Linux 只比较 `*-linux.png`，**绝不复用 Darwin 图片**。
- `updateSnapshots: 'none'`：缺失或不匹配的快照直接失败，不会静默写入新基线。
- 仓库已保留 Darwin 基线供本机 `pnpm visual:only -- --project=ui` 使用；Linux 基线是 CI 的唯一依据。

## 截图前语义断言

截图前先过语义守卫，避免把空白页/坏状态拍成新基线：

1. **全局页面健康**：`visual/helpers.mjs` 的 `assertPageHealth` 检查 `#app` 根、非空标题、正文长度 > 30、未命中 404 特征（ui / business / charts 都在截图前调用）。
2. **图表空态守卫**：`charts.spec.mjs` 的 `assertNoEmptyState` 禁止出现 `.ev-chart__empty` / `.ev-chart3d__empty` 或「暂无数据」文案。
3. **容器边界守卫**：`ui.spec.mjs` 的 `GUARD_PAGES` 校验区块定宽档与标题/主体左边缘对齐。
4. **Agent 运行时语义**：更新基线前先运行 `pnpm test:agent-runtime`（32 配方真实浏览器验收），确认不是状态损坏导致截图变化。

## 运行

```bash
# 本地：重建三站 → 对比当前平台基线（macOS 只比 *-darwin.png；缺失基线直接失败）
pnpm visual
pnpm visual:only

# 固定 Linux 镜像校验（不改工作区基线文件）
pnpm visual:linux

# 仅非 CI：在固定 Linux 镜像中生成/更新 *-linux.png，并打印变化图片清单
pnpm visual:update:linux

# 仅非 CI：更新后连续运行 N 次验证稳定（默认 2 次）
node scripts/visual-linux.mjs stability 2
```

`scripts/visual-linux.mjs` 会把 `git ls-files -co --exclude-standard` 的干净工作副本导出到临时目录，在容器内执行 `pnpm install --frozen-lockfile`、构建三包与三站文档、再跑 Playwright；不会把 Linux `node_modules` 写进宿主工作区。

## 基线更新规则

1. **CI 永不更新基线**：`config` 的 `updateSnapshots: 'none'` 与 `scripts/visual-update-guard.mjs` 双重拦截；CI workflow 只运行 `pnpm visual:only`。
2. **先语义、后截图**：先确保 `pnpm test:agent-runtime` 与页面健康/空态/边界断言通过，再更新基线。
3. **单独提交**：基线更新单独一个提交，提交信息附：
   - 变化图片清单（`scripts/visual-linux.mjs` 输出新增/修改/陈旧清单）
   - 变化原因（组件/令牌/文档变更点）
   - 验证记录（至少一次更新 + 连续两次 Linux 全量通过）
4. **CI 范围**：PR 与 `main` 均运行全量三站截图；评估受影响集合前不得跳过全量。
5. **失败产物**：失败截图 actual/expected/diff、trace 写入 `test-results/visual/`，CI 以 `visual-failure-artifacts` 上传并阻断合并。
