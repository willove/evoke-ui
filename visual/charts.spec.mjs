import { expect, test } from '@playwright/test'
import { assertPageHealth, settle } from './helpers.mjs'

/**
 * charts 站（docs-charts/）视觉基线 — 精选稳定页面 + 暗色轮次
 * 图表为 canvas 入场动画（rAF 驱动），settle 需加长余量等全部画完；
 * 暗色走 localStorage 'cd-dark'，DocLayout 挂载时统一应用 html.dark
 * （初始化脚本先于页面脚本运行，图表首帧即按暗色渲染）。
 * /3d/ 前缀为三维篇章页面（canvas 3D，进场动画默认 600ms）。
 */
const PAGES = [
  ['home', '/'],
  ['chart-line', '/chart/line'],
  ['chart-bar', '/chart/bar'],
  ['chart-pie', '/chart/pie'],
  ['chart-mixed', '/chart/mixed'],
  ['example-dashboard', '/examples/dashboard'],
  ['3d-index', '/3d/'],
  ['3d-bar3d', '/3d/bar3d'],
  ['3d-surface3d', '/3d/surface3d'],
  ['3d-pie3d', '/3d/pie3d'],
  ['chart-bump', '/chart/bump'],
  ['chart-streamgraph', '/chart/streamgraph'],
  ['chart-violin', '/chart/violin'],
  ['3d-funnel3d', '/3d/funnel3d'],
]

const DARK_PAGES = [
  ['3d-funnel3d', '/3d/funnel3d'],
  ['chart-violin', '/chart/violin'],
  ['chart-streamgraph', '/chart/streamgraph'],
  ['chart-bump', '/chart/bump'],
  ['chart-line', '/chart/line'],
  ['example-dashboard', '/examples/dashboard'],
  ['3d-bar3d', '/3d/bar3d'],
  ['3d-surface3d', '/3d/surface3d'],
]

/**
 * 空态守卫：被拍摄页面不得出现图表空态（容器或「暂无数据」文案）。
 * 曾发生 isEmpty 漏分支让 funnel3d 长期以空态入镜——`--update-snapshots=all`
 * 重录会把坏状态洗白成新基线，截图相似度比对发现不了「内容坏了」，
 * 因此重录前必须显式断言数据真的画出来了。
 */
async function assertNoEmptyState(page, path) {
  const emptyCount = await page.locator('.ev-chart__empty, .ev-chart3d__empty').count()
  expect(
    emptyCount,
    `页面 ${path} 出现 ${emptyCount} 个图表空态容器——数据没画出来，禁止把空态拍成基线`,
  ).toBe(0)
  const bodyText = await page.locator('body').innerText()
  expect(bodyText, `页面 ${path} 出现「暂无数据」文案——数据没画出来，禁止把空态拍成基线`).not.toContain('暂无数据')
}

async function shoot(page, path, name) {
  await page.goto(path, { waitUntil: 'networkidle' })
  await settle(page, { extraMs: 1800 }) // 覆盖图表入场动画（默认约 1s）+ 布局收敛
  await assertPageHealth(page, path)
  await assertNoEmptyState(page, path)
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true })
}

for (const [name, path] of PAGES) {
  test(`charts 站 · ${name}`, async ({ page }) => {
    await shoot(page, path, name)
  })
}

for (const [name, path] of DARK_PAGES) {
  test(`charts 站 · 暗色 ${name}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('cd-dark', '1'))
    await shoot(page, path, `dark-${name}`)
  })
}
