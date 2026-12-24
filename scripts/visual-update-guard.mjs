#!/usr/bin/env node
/**
 * 视觉基线更新守卫：CI 永不更新基线。
 * 被 `pnpm visual:update` / `visual:update:linux` 预置调用；本地误用 CI 环境变量也直接阻断。
 */
if (process.env.CI) {
  console.error('✗ CI 禁止更新视觉基线：请只在本地/专用 Linux 容器显式更新，并在独立提交中附变化图片清单与原因')
  process.exit(1)
}
