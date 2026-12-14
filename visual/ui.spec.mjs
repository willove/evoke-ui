import { expect, test } from '@playwright/test'
import { freezeClock } from './helpers.mjs'

/**
 * ui 站视觉基线 — 精选稳定页面
 * 原则：不选运行中含强随机/时钟驱动内容的页面；首批评选首页 + 代表性组件页 + 一个整页案例。
 * 新增页面时先肉眼跑 pnpm visual:update，再连跑两遍确认零差异后提交基线。
 */

/**
 * 冻结时钟的页面：轮播页的 :autoplay="4000" 是 JS 定时器，animations:'disabled' 管不到。
 * 页加载到截图的耗时取决于远程 unsplash 图何时到齐，同一份代码能截到第 1 张或第 3 张——
 * 计时竞态，不是回归。冻住时钟后固定第 1 帧。（见 helpers.freezeClock 的取舍说明）
 */
const FROZEN_CLOCK = new Set(['components-carousel'])
const PAGES = [
  ['home', '/'],
  ['components-ai-prompt-box', '/components/ai-prompt-box'],
  ['components-alert', '/components/alert'],
  ['components-article', '/components/article'],
  ['components-article-card', '/components/article-card'],
  ['components-audio', '/components/audio'],
  ['components-avatar', '/components/avatar'],
  ['components-avatar-group', '/components/avatar-group'],
  ['components-badge', '/components/badge'],
  ['components-bento', '/components/bento'],
  ['components-border-beam', '/components/border-beam'],
  ['components-button', '/components/button'],
  ['components-card', '/components/card'],
  ['components-carousel', '/components/carousel'],
  ['components-code-block', '/components/code-block'],
  ['components-comparison-table', '/components/comparison-table'],
  ['components-config-provider', '/components/config-provider'],
  ['components-contact-form', '/components/contact-form'],
  ['components-container', '/components/container'],
  ['components-cta', '/components/cta'],
  ['components-exec-card', '/components/exec-card'],
  ['components-faq', '/components/faq'],
  ['components-feature-grid', '/components/feature-grid'],
  ['components-field', '/components/field'],
  ['components-footer', '/components/footer'],
  ['components-hero', '/components/hero'],
  ['components-icon', '/components/icon'],
  ['components-icon-button', '/components/icon-button'],
  ['components-icon-grid', '/components/icon-grid'],
  ['components-icons', '/components/icons'],
  ['components-image-preview', '/components/image-preview'],
  ['components-image-wall', '/components/image-wall'],
  ['components-input', '/components/input'],
  ['components-keycap', '/components/keycap'],
  ['components-logo-cloud', '/components/logo-cloud'],
  ['components-markdown', '/components/markdown'],
  ['components-markdown-editor', '/components/markdown-editor'],
  ['components-marquee', '/components/marquee'],
  ['components-modal', '/components/modal'],
  ['components-navbar', '/components/navbar'],
  ['components-newsletter', '/components/newsletter'],
  ['components-otp-input', '/components/otp-input'],
  ['components-overview', '/components/overview'],
  ['components-pricing-card', '/components/pricing-card'],
  ['components-profile-card', '/components/profile-card'],
  ['components-quote', '/components/quote'],
  ['components-scroll-scene', '/components/scroll-scene'],
  ['components-search-box', '/components/search-box'],
  ['components-section', '/components/section'],
  ['components-select', '/components/select'],
  ['components-slider', '/components/slider'],
  ['components-statistic', '/components/statistic'],
  ['components-switch', '/components/switch'],
  ['components-tabs', '/components/tabs'],
  ['components-tag', '/components/tag'],
  ['components-textarea', '/components/textarea'],
  ['components-theme-toggle', '/components/theme-toggle'],
  ['components-timeline', '/components/timeline'],
  ['components-video', '/components/video'],
  ['components-waterfall', '/components/waterfall'],
  ['mobile-case', '/mobile/case'],
  ['mobile-case-auth', '/mobile/case-auth'],
  ['mobile-case-profile', '/mobile/case-profile'],
  ['mobile-case-shop', '/mobile/case-shop'],
  ['mobile-content', '/mobile/content'],
  ['mobile-forms', '/mobile/forms'],
  ['mobile-index', '/mobile/'],
  ['mobile-layout', '/mobile/layout'],
  ['case-ai-landing', '/cases/ai-landing'],
  ['case-blog', '/cases/blog'],
  ['case-corporate', '/cases/corporate'],
  ['case-notes', '/cases/notes'],
  ['case-index', '/cases/'],
]

// NG 过渡期开关（批 1–6）：NG_OLD=1 时两轮都挂 html.ev-old-theme——
// 站点已切 NG 缺省，旧观感轮次对前基线保持绿；批 5 末移除本开关并重录新观感基线
const OLD_MODE = process.env.NG_OLD === '1'
for (const [name, path] of PAGES) {
  test(`ui 站 · ${name}`, async ({ page }) => {
    if (OLD_MODE) {
      await page.addInitScript(() => document.documentElement.classList.add('ev-old-theme'))
    }
    if (FROZEN_CLOCK.has(name)) await freezeClock(page)
    await page.goto(path, { waitUntil: 'networkidle' })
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
    await page.waitForTimeout(250) // 字体替换 / 布局收敛余量
    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true })
  })
}

/**
 * 暗色轮次（批 0.5 前基线起）：localStorage ev-theme + html.dark 双预置，
 * 截图前核对类已挂（Layout onMounted 会按存储重写类，双预置防闪）。
 */
for (const [name, path] of PAGES) {
  test(`ui 站 · 暗色 ${name}`, async ({ page }) => {
    if (OLD_MODE) {
      await page.addInitScript(() => document.documentElement.classList.add('ev-old-theme'))
    }
    await page.addInitScript(() => {
      try { localStorage.setItem('ev-theme', 'dark') } catch {}
    })
    if (FROZEN_CLOCK.has(name)) await freezeClock(page)
    await page.goto(path, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(async () => {
      const imgs = [...document.images]
      await Promise.all(
        imgs.map((img) =>
          img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r }),
        ),
      )
    })
    const darkOn = await page.evaluate(() => {
      document.documentElement.classList.add('dark')
      return document.documentElement.classList.contains('dark')
    })
    expect(darkOn, '暗色类应已挂载').toBe(true)
    await page.waitForTimeout(250)
    await expect(page).toHaveScreenshot(`dark-${name}.png`, { fullPage: true })
  })
}

/**
 * 容器边界守卫（计算样式断言，非截图）
 * 规则来源：AGENTS.md「evoke-ui 整页组装硬规则」+ section 文档「整页组装规则」。
 * 防两类历史回归：
 *   ① 区块漏定宽——不写 width 时曾是 full 通栏（0.13.0 起默认 default 档）；
 *   ② 只给主体内层手写 max-width——标题通栏、卡片居中，同一区块两条左边界。
 * 审 live 全屏版而非案例文档页的缩放舞台：舞台带 zoom，会把档位宽度一起缩放，量不准。
 */
// 笔记案例整页是 div 栅格（无 EvSection），不纳入守卫
const GUARD_PAGES = ['/', '/cases/live/corporate', '/cases/live/blog', '/components/section']
const TIERS = ['920px', '1152px', '1360px']

for (const path of GUARD_PAGES) {
  test(`容器边界守卫 · ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(250)

    const report = await page.evaluate((tiers) => {
      const sections = [...document.querySelectorAll('.ev-section')]
      const widths = sections.map((s) => ({
        title: s.querySelector('.ev-section__title')?.textContent?.slice(0, 14) ?? '(无标题)',
        maxWidth: getComputedStyle(s).maxWidth,
      }))
      // 同边：标题、主体、主体的第一个块级子元素，三者左边缘必须重合
      const edges = sections
        .map((s) => {
          const title = s.querySelector('.ev-section__title')
          const body = s.querySelector('.ev-section__body')
          if (!title || !body) return null
          const first = body.firstElementChild
          // 行级首子元素（行内按钮等）由文本对齐决定位置，不参与左边缘判定
          if (first && getComputedStyle(first).display.startsWith('inline')) return null
          const t = title.getBoundingClientRect().left
          const b = body.getBoundingClientRect().left
          const f = first ? first.getBoundingClientRect().left : b
          return {
            title: title.textContent.slice(0, 14),
            same: Math.abs(t - b) < 1 && Math.abs(t - f) < 1,
          }
        })
        .filter(Boolean)
      return { widths, edges }
    }, TIERS)

    expect(report.widths.length, `${path} 未渲染出 EvSection`).toBeGreaterThan(0)
    expect(report.widths.filter((w) => !TIERS.includes(w.maxWidth))).toEqual([])
    expect(report.edges.filter((e) => !e.same)).toEqual([])
  })
}
