import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * ui 文档站版本号守卫
 *
 * 口径：站点上展示的「当前版本」必须等于本包 package.json 的 version。
 * 首页三处版本串与内页页头的版本标签曾分属两个文件手写，发版时漏改一处就会出现
 * 「首页说 0.11、内页页头说 0.10」的自相矛盾（2026-09-22 实测）。2026-12-15 起
 * 统一收口：theme/meta.js 直接读 package.json 导出 UI_VERSION，首页与页头都取它，
 * 模板文件里不再允许手写 vX.Y.Z。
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

describe('ui 文档站版本号与本包版本一致', () => {
  it('版本号单一出处：theme/meta.js 直接读 package.json', () => {
    const src = read('docs-web/.vitepress/theme/meta.js')
    expect(src, 'meta.js 应导入本包 package.json').toMatch(/import uiPkg from '.*\/packages\/evoke-ui\/package\.json'/)
    expect(src, 'meta.js 应导出 UI_VERSION = uiPkg.version').toMatch(/UI_VERSION\s*=\s*uiPkg\.version/)
  })

  it('首页版本标签都取 UI_VERSION，不再手写', () => {
    const src = read('docs-web/index.md')
    expect(src, '首页应导入 UI_VERSION').toMatch(/import\s*\{\s*UI_VERSION\s*\}\s*from\s*'\.\/\.vitepress\/theme\/meta\.js'/)
    const tags = src.match(/v\{\{\s*UI_VERSION\s*\}\}/g) ?? []
    expect(tags.length, '首页应有 2 处版本标签（导航品牌标签 / 首屏徽标）').toBeGreaterThanOrEqual(2)
    const stale = versionsIn(src)
    expect(stale, `docs-web/index.md 里出现了手写版本号：${stale.join(', ')}`).toEqual([])
  })

  it('内页页头版本标签取 UI_VERSION，不再手写', () => {
    const src = read('docs-web/.vitepress/theme/Layout.vue')
    expect(src, 'Layout.vue 应导入 UI_VERSION').toMatch(/import\s*\{\s*UI_VERSION\s*\}\s*from\s*'\.\/meta\.js'/)
    expect(src, '页头标签应渲染 v{{ UI_VERSION }}').toContain('v{{ UI_VERSION }}')
    const stale = versionsIn(src)
    expect(stale, `Layout.vue 里出现了手写版本号：${stale.join(', ')}`).toEqual([])
  })

  /**
   * 更新日志页：最新一条必须是当前包版本。此前 ui 站更新日志停在 v1.0.0，
   * 1.1.0（旧观感恢复机制下线）与 1.1.1（仓内改名）两个版本全缺。
   */
  it('更新日志页最新一条是当前包版本，字段齐全', () => {
    const src = read('docs-web/guide/changelog.md')
    const tags = src.match(/^\s{4}tag:\s*'v[^']+',/gm) ?? []
    expect(tags.length, '更新日志条目应有 10 条以上').toBeGreaterThanOrEqual(10)
    expect(tags[0], '最新一条应排在最前且为当前包版本').toContain(`'v${pkg.version}'`)
    const blocks = src.split(/^\s{4}tag:\s*'v/m).slice(1)
    for (const [i, b] of blocks.entries()) {
      expect(b, `第 ${i + 1} 条应有 date`).toMatch(/date:\s*'\d{4}-\d{2}(-\d{2})?'/)
      expect(b, `第 ${i + 1} 条应有非空 title`).toMatch(/title:\s*'[^']{4,}'/)
      expect(b, `第 ${i + 1} 条应有 bullets`).toMatch(/bullets:\s*\[/)
    }
  })
})
