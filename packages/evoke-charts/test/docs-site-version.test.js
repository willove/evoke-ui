import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 图表文档站版本号守卫
 *
 * 口径：站点上展示的「当前版本」必须等于本包 package.json 的 version。
 * 首页 hero 徽标与主题元信息 version（页头徽标）都是手写的，发版漏改一处
 * 就会出现同一站点两个版本号——2026-09-22 实测首页 hero 还写 v0.6.0（包已发 0.7.0）。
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
  it('首页 hero 徽标写的是当前版本', () => {
    const m = read('docs-charts/.vitepress/theme/CdHomePage.vue').match(/cd-hero__pill"[\s\S]*?\bv(\d+\.\d+\.\d+)/)
    expect(m, 'CdHomePage.vue 里应有 hero 版本胶囊').toBeTruthy()
    expect(`v${m[1]}`).toBe(`v${pkg.version}`)
  })

  it('首页不再残留其它版本号', () => {
    const stale = versionsIn(read('docs-charts/.vitepress/theme/CdHomePage.vue')).filter((v) => v !== pkg.version)
    expect(stale, `CdHomePage.vue 里出现了非当前版本号：${stale.join(', ')}`).toEqual([])
  })

  it('主题元信息 version（页头徽标）与包版本一致', () => {
    const m = read('docs-charts/.vitepress/theme/meta.js').match(/^\s*version:\s*'([^']+)'/m)
    expect(m, 'meta.js 里应有 version 字段').toBeTruthy()
    expect(m[1]).toBe(pkg.version)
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
})
