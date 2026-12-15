import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 文档站版本号守卫
 *
 * 口径：文档站上展示的「当前版本」必须等于本包 package.json 的 version。
 * 展示串曾散在多处手写，发版漏改一处就会出现同一站点两个版本号。
 *
 * 2026-12-15 复核发现：旧守卫盯的是 docs/index.md 里的 bd-hero__badge，而首页
 * 实际由主题组件 DocLayout → HomePage.vue 渲染（isHome 分支不渲染 Content），
 * docs/index.md 只留在仓库里从不上线——守卫守了个死文件，线上真渲染的
 * HomePage.vue 反而没人管。现在改为盯真实渲染源，并要求版本号单一出处
 * （BRAND.version ← package.json），组件文件里不许再手写 vX.Y.Z。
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

describe('文档站版本号与本包版本一致', () => {
  it('首页由主题组件 HomePage 渲染，hero 胶囊显示 package.json 的版本', () => {
    // DocLayout 的 isHome 分支渲染 HomePage 而不是 <Content/>，docs/index.md 不上线
    expect(read('docs/.vitepress/theme/DocLayout.vue'), '首页应由 HomePage 渲染').toMatch(
      /<HomePage\b/,
    )
    const home = read('docs/.vitepress/theme/HomePage.vue')
    expect(home, 'HomePage 里应有 hero 版本胶囊').toContain('v{{ version }}')
    expect(home, 'HomePage 的 version 应取 BRAND.version').toMatch(/const version = BRAND\.version/)
  })

  it('组件文件里不再手写版本号（单一出处：package.json → meta.js → BRAND.version）', () => {
    const files = [
      'docs/.vitepress/theme/HomePage.vue',
      'docs/.vitepress/theme/DocLayout.vue',
      'docs/.vitepress/theme/meta.js',
    ]
    for (const rel of files) {
      const stale = versionsIn(read(rel))
      expect(stale, `${rel} 出现了手写版本号：${stale.join(', ')}`).toEqual([])
    }
  })

  it('主题元信息 version（页头徽标）直接取自本包 package.json，不再手写', () => {
    const src = read('docs/.vitepress/theme/meta.js')
    // 手写版本号是这条守卫存在的理由：发版漏改就会挂着旧号
    expect(src, 'meta.js 的 version 应读包版本').toMatch(/version:\s*businessUiPkg\.version/)
    expect(src, 'meta.js 不应再手写版本号').not.toMatch(/^\s*version:\s*'[^']*'/m)
  })

  it('docs/index.md 只留 frontmatter 占位，不再存一份不会上线的首页正文', () => {
    const src = read('docs/index.md').trim()
    expect(src, 'docs/index.md 应只剩 frontmatter 占位').toBe('---\nlayout: home\n---')
  })

  /**
   * 更新日志页：最新一条必须是当前包版本，字段齐全（EbTimeline 读 version/date/title/bullets）。
   * 此前 business 站更新日志停在 v1.1.2，1.2.0→2.0.0 五个版本全缺；charts 站则把
   * git tag 当版本展示（包 2.1.0 页面上写 v1.9.0）。
   */
  it('更新日志页最新一条是当前包版本，字段齐全', () => {
    const src = read('docs/guide/changelog.md')
    const items = src.match(/^\s{4}version:\s*'v[^']+',/gm) ?? []
    expect(items.length, '更新日志条目应有 10 条以上').toBeGreaterThanOrEqual(10)
    expect(items[0], '最新一条应排在最前').toContain(`v${pkg.version}`)
    const latest = src.match(/latest:\s*true/g) ?? []
    expect(latest.length, '应恰好一条 latest: true').toBe(1)
    const blocks = src.split(/^\s{4}version:\s*'v/m).slice(1)
    for (const [i, b] of blocks.entries()) {
      expect(b, `第 ${i + 1} 条应有 date`).toMatch(/date:\s*'\d{4}-\d{2}-\d{2}'/)
      expect(b, `第 ${i + 1} 条应有非空 title`).toMatch(/title:\s*'[^']{4,}'/)
      expect(b, `第 ${i + 1} 条应有 bullets`).toMatch(/bullets:\s*\[/)
    }
  })
})
