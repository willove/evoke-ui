import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CATEGORIES,
  COMPONENT_COUNT,
  MAIN_ONLY_COMPONENTS,
  MOBILE_NAV,
  countComponents,
} from '../../../docs/.vitepress/theme/meta.js'

/**
 * 组件文档覆盖与对外计数守卫
 *
 * 口径：一种组件算一个，与 src/components 下的目录数一一对应。
 * 钉住四件事：
 *   1. 每个组件目录都有对应的文档页，且在 meta.js 的导航里能查到
 *   2. COMPONENT_COUNT 与组件目录数相等，旧版存档站计数扣掉 mainOnly 项后与旧版首页一致
 *   3. 首页与两个 README 的组件数、图标数、图表类型数与源码口径一致，不再漂回 150+
 *   4. 6 个 1.0 组合组件文档页中引用的图标名都在库内图标集中存在
 */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const componentsDir = join(repoRoot, 'packages/evoke-business-ui/src/components')
const docsDir = join(repoRoot, 'docs')

/** src/components 下的全部组件 slug（switch-comp 映射到文档路由 switch） */
function componentSlugs() {
  return readdirSync(componentsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => (entry.name === 'switch-comp' ? 'switch' : entry.name))
    .sort()
}

function libraryIconNames() {
  const src = readFileSync(join(componentsDir, 'icon/remix-svg-paths.js'), 'utf8')
  return new Set([...src.matchAll(/^ "([a-z0-9-]+)":/gm)].map((m) => m[1]))
}

function chartTypeCount() {
  const src = readFileSync(join(repoRoot, 'packages/evoke-charts/src/schema.js'), 'utf8')
  const m = src.match(/const CHART_TYPES = \[([\s\S]*?)\]/)
  expect(m, 'schema.js 应定义 CHART_TYPES').toBeTruthy()
  return [...m[1].matchAll(/"([a-z0-9-]+)"/g)].length
}

describe('组件文档覆盖与对外计数一致', () => {
  const slugs = componentSlugs()
  const mobileSlugs = MOBILE_NAV.filter((cat) => cat.key.startsWith('mobile-comp')).flatMap((cat) =>
    cat.components.map((comp) => comp.path.replace('/mobile/components/', '')),
  )
  const desktopSlugs = CATEGORIES.filter((cat) => cat.key !== 'overview' && cat.key !== 'utils')
    .flatMap((cat) => cat.components)
    .filter((comp) => comp.path !== '/components/icon-gallery')
    .map((comp) => comp.path.replace('/components/', ''))
  const metaSlugs = [...desktopSlugs, ...mobileSlugs].sort()

  it('每个组件目录都有对应的文档页', () => {
    const missing = slugs.filter(
      (slug) =>
        !existsSync(join(docsDir, 'components', `${slug}.md`)) &&
        !existsSync(join(docsDir, 'mobile/components', `${slug}.md`)),
    )
    expect(missing, `以下组件缺少文档页：${missing.join(', ')}`).toEqual([])
  })

  it('src/components 目录集合与 meta.js 组件清单一一对应', () => {
    const slugSet = new Set(slugs)
    const metaSet = new Set(metaSlugs)
    const inDirsNotMeta = slugs.filter((slug) => !metaSet.has(slug))
    const inMetaNotDirs = metaSlugs.filter((slug) => !slugSet.has(slug))
    expect(inDirsNotMeta, `有目录但未进导航：${inDirsNotMeta.join(', ')}`).toEqual([])
    expect(inMetaNotDirs, `在导航但无对应目录：${inMetaNotDirs.join(', ')}`).toEqual([])
  })

  it('COMPONENT_COUNT 等于组件目录数，旧版存档首页计数与排除 mainOnly 后的总数一致', () => {
    expect(COMPONENT_COUNT).toBe(slugs.length)
    const oldCount = countComponents(CATEGORIES.filter((cat) => !cat.mainOnly))
    expect(oldCount).toBe(slugs.length - MAIN_ONLY_COMPONENTS.length)

    const oldHome = readFileSync(join(docsDir, 'index.md'), 'utf8')
    const match = oldHome.match(/<strong>(\d+)<\/strong><span>通用与业务组件<\/span>/)
    expect(match, '旧版首页应展示组件数').toBeTruthy()
    expect(Number(match[1])).toBe(oldCount)
  })

  it('正式首页的图表与图标计数与源码一致，且引用统一 COMPONENT_COUNT', () => {
    const ngHome = readFileSync(join(docsDir, '.vitepress/theme/NgHomePage.vue'), 'utf8')
    expect(ngHome).toContain('<strong>{{ COMPONENT_COUNT }}</strong>')
    expect(ngHome).not.toMatch(/150\+|145\+/)

    const chartMatch = ngHome.match(/<strong>(\d+)<\/strong>\s*<span>Canvas 图表类型<\/span>/)
    expect(chartMatch, '正式首页应展示图表类型数').toBeTruthy()
    expect(Number(chartMatch[1])).toBe(chartTypeCount())

    const iconMatch = ngHome.match(/<strong>(\d+)<\/strong>\s*<span>内置图标<\/span>/)
    expect(iconMatch, '正式首页应展示内置图标数').toBeTruthy()
    expect(Number(iconMatch[1])).toBe(libraryIconNames().size)
  })

  it('根 README 与包 README 使用按目录数取整档的组件数，不再残留 150+', () => {
    const bucket = `${Math.floor(slugs.length / 10) * 10}+`
    for (const rel of ['README.md', 'packages/evoke-business-ui/README.md']) {
      const content = readFileSync(join(repoRoot, rel), 'utf8')
      expect(content, `${rel} 应使用 ${bucket} 口径`).toContain(bucket)
      expect(content, `${rel} 不应残留 150+`).not.toContain('150+')
    }
  })

  it('1.0 组合组件文档页里用到的图标名都在库内图标集中存在', () => {
    const lib = libraryIconNames()
    const broken = []
    for (const comp of MAIN_ONLY_COMPONENTS) {
      const file = join(docsDir, `${comp.path.slice(1)}.md`)
      const body = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '')
      for (const m of body.matchAll(/<eb-icon\b[^>]*\bname="([a-z0-9-]+)"/g)) {
        if (!lib.has(m[1])) broken.push(`${comp.name}: <eb-icon name="${m[1]}">`)
      }
      for (const m of body.matchAll(/\bicon="([a-z0-9-]+)"/g)) {
        if (!lib.has(m[1])) broken.push(`${comp.name}: icon="${m[1]}"`)
      }
      for (const m of body.matchAll(/\bicon:\s*'([a-z0-9-]+)'/g)) {
        if (!lib.has(m[1])) broken.push(`${comp.name}: icon: '${m[1]}'`)
      }
    }
    expect(broken, `组合组件文档页存在未解析图标名：${broken.join(', ')}`).toEqual([])
  })
})
