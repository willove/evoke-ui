import { defineConfig } from '@playwright/test'

/**
 * 视觉回归（ROADMAP 第 4 条）— Playwright 截图对比
 *
 * 架构：测试吃各文档站构建产物（vitepress preview 静态伺服），不引入 specimen 应用，
 * 文档页里的 DemoBlock 就是组件的真实用法——站点样式回归即被捕获。
 * 三站各占一个 project 与独立端口：ui 4173 / business 4174 / charts 4175，
 * baseURL 按 project 下发，spec 内统一用相对路径。
 *
 * 固定环境（Linux CI）：
 *   - 镜像：mcr.microsoft.com/playwright:v1.63.0-noble（Ubuntu 24.04 + 该版本镜像自带字体与 Chromium）
 *   - Playwright/@playwright/test：1.63.0（锁在 pnpm-lock.yaml，镜像 tag 同版本）
 *   - viewport 1280×800 / deviceScaleFactor 1 / locale zh-CN / timezone Asia/Shanghai
 *   - workers 1、animations disabled、caret hide、maxDiffPixelRatio 0.02
 *
 * 基线按平台隔离：snapshotPathTemplate 的 `{-snapshotSuffix}` 会写成 `-darwin.png` / `-linux.png`。
 * Linux 只读写 `*-linux.png`，绝不复用 Darwin 图片；`updateSnapshots: 'none'` 保证无基线或
 * 不匹配时明确失败且不自动写入。只有显式运行 `visual:update` / `visual:update:linux`
 * （且 CI 环境禁止）才允许生成基线。
 *
 * 运行：
 *   pnpm visual                          # 重建三站 → 全量截图对比（缺失基线直接失败）
 *   pnpm visual:only                     # 跳过构建（dist 已是最新时）
 *   pnpm visual:update                   # 仅非 CI：重建并更新当前平台基线（macOS 更新 darwin）
 *   pnpm visual:update:linux             # 仅非 CI：在固定 Linux 镜像里更新 linux 基线
 *   pnpm visual:linux                    # 仅非 CI：在固定 Linux 镜像里验证 linux 基线
 *   pnpm visual:only -- --project=business   # 只跑单站（dist 需先构建）
 */
const UPDATE_FLAGS = ['--update-snapshots', '-u']
if (process.env.CI && process.argv.some((arg) => UPDATE_FLAGS.includes(arg) || arg.startsWith('--update-snapshots='))) {
  throw new Error('CI 禁止更新视觉基线：基线更新只能在非 CI 环境显式执行，并单独提交变更图片清单')
}

export default defineConfig({
  testDir: 'visual',
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  workers: 1, // 静态页截图串行更稳，也避免多站 preview 争抢
  // 默认不允许写基线；`playwright test --update-snapshots` 显式传入时由 CLI 覆盖
  updateSnapshots: 'none',
  outputDir: 'test-results/visual',
  reporter: [['list']],
  // 与默认模板同形：显式固定平台后缀，Linux 只比对 *-linux.png，不复用 Darwin 基线
  snapshotPathTemplate: '{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}{-projectName}{-snapshotSuffix}{ext}',
  use: {
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    // 失败时保留 trace（同截图 actual/expected/diff 一并在 test-results/visual 供 CI 上传）
    trace: 'retain-on-failure',
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled', // 无限动画取消到初态、有限动画快进到终态，保证确定性
      caret: 'hide',
      maxDiffPixelRatio: 0.02, // 容忍亚像素渲染抖动
    },
  },
  /**
   * 视觉基线的**服务范围**：保留 all 一档（本地跑全套三站）。
   */
  webServer: (() => {
    const servers = {
      ui: {
        // vitepress preview 默认端口即 4173（伺服 docs-web/.vitepress/dist）；
        // 不带参数调用，规避 pnpm 对 -- 的字面透传坑
        command: 'pnpm docs-web:preview',
        url: 'http://127.0.0.1:4173',
      },
      business: { command: 'pnpm visual:preview:business', url: 'http://127.0.0.1:4174' },
      charts: { command: 'pnpm visual:preview:charts', url: 'http://127.0.0.1:4175' },
    }
    const keys = Object.keys(servers)
    return keys.map((k) => ({ ...servers[k], reuseExistingServer: !process.env.CI, timeout: 60_000 }))
  })(),
  projects: [
    { name: 'ui', testMatch: /visual\/ui\.spec\.mjs/, use: { baseURL: 'http://127.0.0.1:4173' } },
    { name: 'business', testMatch: /visual\/business\.spec\.mjs/, use: { baseURL: 'http://127.0.0.1:4174' } },
    { name: 'charts', testMatch: /visual\/charts\.spec\.mjs/, use: { baseURL: 'http://127.0.0.1:4175' } },
  ],
})
