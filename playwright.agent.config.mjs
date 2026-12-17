import { defineConfig } from '@playwright/test'

/**
 * Agent Runtime 验收（独立于 `pnpm test` 与视觉回归）
 *
 * 驱动 examples/evoke-agent-runtime 的确定性 harness：32 个配方（业务 12 + 图表 18 + 官网 2）、
 * 13 个非默认图型抽测矩阵与 Runtime 引擎浏览器用例。
 * 需要先安装 Chromium：pnpm exec playwright install chromium
 *
 * 运行：
 *   pnpm test:agent-runtime
 */
export default defineConfig({
  testDir: 'runtime',
  timeout: 180_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: [['list']],
  outputDir: 'test-results/agent-runtime',
  use: {
    baseURL: 'http://127.0.0.1:4176',
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  },
  // 只启动 4176 的 harness；引擎 fixture 用例自行启动临时端口 HTTP 服务
  webServer: {
    command: 'pnpm --filter @wil-works/evoke-agent-runtime dev',
    url: 'http://127.0.0.1:4176',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
