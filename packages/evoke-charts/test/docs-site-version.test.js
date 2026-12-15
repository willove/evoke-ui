import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 图表文档站版本号守卫
 *
 * 口径：站点上展示的「当前版本」必须等于本包 package.json 的 version。
 * 首页 hero 胶囊与页头徽标曾各自手写，发版漏改一处就会出现同一站点两个版本号
 * （2026-09-22 实测首页 hero 还写 v0.6.0，包已发 0.7.0）。
 * 2026-12-15 起改为单一出处：meta.js 的 BRAND.version 直接读 package.json，
 * 首页胶囊与页头都取 BRAND.version，组件文件里不许再手写 vX.Y.Z。
 */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const pkg = JSON.parse(readFileSync(resolve(here, '../package.json'), 'utf8'))

function read(rel) {
  return readFileSync(join(repoRoot, rel), 'utf8')
}

/** 文本里出现的全部 vX.Y.Z */
function versionsIn(src) {
  return [...src.matchAll(/v(\d+\.\d+\.\d+)/g)].map((m) => m[1])
}

describe('图表文档站版本号与本包版本一致', () => {
  // 首页正文由主题组件 CdHomePage 渲染（index.md 只剩 frontmatter）
  it('首页 hero 胶囊取 BRAND.version，不再手写版本号', () => {
    const home = read('docs-charts/.vitepress/theme/CdHomePage.vue')
    expect(home, 'CdHomePage.vue 里应有 hero 版本胶囊').toContain('v{{ BRAND.version }}')
    expect(home, 'CdHomePage.vue 应导入 BRAND').toMatch(/import\s*\{\s*BRAND\s*\}\s*from\s*'\.\/meta\.js'/)
    const stale = versionsIn(home)
    expect(stale, `CdHomePage.vue 里出现了手写版本号：${stale.join(', ')}`).toEqual([])
  })

  it('主题元信息 version（页头徽标）直接读 package.json，不再手写', () => {
    const src = read('docs-charts/.vitepress/theme/meta.js')
    expect(src, 'meta.js 应导入本包 package.json').toMatch(/import chartsPkg from '.*\/packages\/evoke-charts\/package\.json'/)
    expect(src, 'meta.js 的 version 应取 chartsPkg.version').toMatch(/version:\s*chartsPkg\.version/)
    expect(src, 'meta.js 不应再手写版本号').not.toMatch(/^\s*version:\s*'[^']*'/m)
  })

  /**
   * 更新日志页的字段守卫：EvTimeline 读 title/date/tag/bullets，1.0.0–2.1.0 那批曾写成
   * version/notes（模板取不到），线上五条更新日志的标题与内容区是空的，站上「最新在上」等于断更。
   * 这里直接盯字段名与当前版本可读。
   */
  it('更新日志页每条都带 title 与 bullets（EvTimeline 认的字段）', () => {
    const src = read('docs-charts/guide/changelog.md')
    expect(src).toMatch(/<EvTimeline\s+:items="releases"/)
    expect(src).toContain('v-for="b in item.bullets"')
    expect(src).not.toMatch(/\bnotes:\s*\[/)
    const items = src.match(/^\s{4}tag:\s*'v[^']+',/gm) ?? []
    expect(items.length, '更新日志条目应有 10 条以上').toBeGreaterThanOrEqual(10)
    const titles = src.match(/^\s{4}title:\s*'[^']+'/gm) ?? []
    const bulletLists = src.match(/^\s{4}bullets:\s*\[/gm) ?? []
    expect(titles.length, '每条都要有 title').toBe(items.length)
    expect(bulletLists.length, '每条都要有 bullets').toBe(items.length)
    // 最新一条必须真的有可读内容（title 非空 + bullets 至少 3 条）
    const firstBlock = src.slice(src.indexOf('const releases = ['), src.indexOf("  {\n    tag:", src.indexOf('const releases = [') + 20))
    expect(firstBlock, '最新条目应有非空 title').toMatch(/title:\s*'[^']{4,}'/)
    const firstBullets = firstBlock.match(/bullets:\s*\[([\s\S]*?)\n    \]/)
    expect(firstBullets, '最新条目应有 bullets 列表').toBeTruthy()
    expect((firstBullets[1].match(/^\s+'/gm) ?? []).length, '最新条目至少 3 条要点').toBeGreaterThanOrEqual(3)
    expect(firstBlock, '最新条目不应再出现旧字段名').not.toMatch(/\bnotes:/)
  })

  /**
   * 更新日志的 tag 必须展示「包版本」而不是仓库的 v-major 发版 tag：
   * 仓库 tag 是 v1.9.0 而 charts 包是 2.1.0，站点更新记录若显示 v1.9.0
   * 会与首页 hero（2.1.0）自相矛盾。最新一条必须等于当前包版本。
   */
  it('更新日志最新一条的 tag 是当前包版本，且排在最前', () => {
    const src = read('docs-charts/guide/changelog.md')
    const tags = src.match(/^\s{4}tag:\s*'v([^']+)',/gm) ?? []
    expect(tags[0], '最新一条应排在最前').toContain(`'v${pkg.version}'`)
  })
})
