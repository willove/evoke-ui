import { expect } from '@playwright/test'

/**
 * 截图前语义守卫：先确认页面确实渲染出内容，再允许进入像素比对。
 * 只拦「整页空白 / 挂载根缺失 / 404」这类语义损坏——页面内部业务断言由
 * Agent runtime 与各 spec 自己的守卫（图表空态、容器边界）负责。
 */
export async function assertPageHealth(page, path) {
  const health = await page.evaluate(() => {
    const root = document.querySelector('#app')
    const text = (document.body?.innerText || '').replace(/\s+/g, ' ').trim()
    const title = document.title.trim()
    const notFound = Boolean(document.querySelector('.NotFound'))
      || /^404\b/.test(title)
    return { hasRoot: Boolean(root), textLength: text.length, title, notFound }
  })
  expect(health.hasRoot, `${path} 缺少 #app 挂载根`).toBe(true)
  expect(health.title, `${path} 页面标题为空`).not.toBe('')
  expect(health.textLength, `${path} 正文内容为空`).toBeGreaterThan(30)
  expect(health.notFound, `${path} 命中 404 页面特征`).toBe(false)
}

/**
 * 视觉回归共享工具（各 spec 复用）
 * settle：等字体 / 懒加载图片 / 布局收敛后再截图；extraMs 供 canvas 图表页
 * 覆盖入场动画（rAF 驱动，Playwright 的 animations:'disabled' 管不到）。
 */
export async function settle(page, { extraMs = 250 } = {}) {
  await page.evaluate(() => document.fonts.ready)
  // 懒加载图片不参与 networkidle，等全部落定（onerror 也放行，避免坏图挂死）
  await page.evaluate(async () => {
    const imgs = [...document.images]
    await Promise.all(
      imgs.map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r }),
      ),
    )
  })
  await page.waitForTimeout(extraMs)
}

/**
 * freezeClock：把页面时钟钉在固定时刻，用于**自动播放**这类 setTimeout/setInterval 驱动的页面。
 *
 * 为什么需要：Playwright 的 animations:'disabled' 只接管 CSS 动画，管不到 JS 定时器。
 * 轮播页 :autoplay="4000" 会在截图前随时翻页，而「页加载 → 截图」的耗时取决于远程图片
 * 何时到齐（几秒到十几秒不等），同一份代码在两次运行里能截到第 1 张或第 3 张——
 * 这不是回归，是计时竞态。时钟暂停后定时器不再推进，画面固定在第 1 帧。
 *
 * 只在确需的页面开（见 ui.spec.mjs 的 FROZEN_CLOCK）：冻结时钟会连带冻住 rAF，
 * 对靠 rAF 入场或渲染的组件并不友好，别全局套。
 * 必须在 page.goto 之前调用。
 */
export async function freezeClock(page, iso = '2026-01-01T09:00:00+08:00') {
  const t = new Date(iso)
  await page.clock.install({ time: t })
  await page.clock.pauseAt(t)
}
