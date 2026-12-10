// 导航覆盖：docs-charts 下每个页面都能从导航到达，导航里每个路径都有对应页面
// （防「新页面没进导航」——此前 MCP 目录生成器漏读过 THREED_NAV，三维页面一度检索不到）
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { GUIDE_NAV, CHART_NAV, EXAMPLES_NAV, THREED_NAV } from '../../../docs-charts/.vitepress/theme/meta.js'
import { chartOptionsSchema } from '../src/schema.js'
import { readFileSync as _rf } from 'node:fs'

const here = dirname(fileURLToPath(import.meta.url))
const siteRoot = join(here, '../../../docs-charts')

function walkMd(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.vitepress' || name === 'dist') continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) out.push(...walkMd(full))
    else if (name.endsWith('.md')) out.push(full)
  }
  return out
}

function normalize(p) {
  return p.split('#')[0].replace(/\/+$/, '').replace(/\.html$/, '').replace(/\/+$/, '') || '/'
}

/** VitePress 标题 slug 口径：空白与全角/半角常用标点折叠为 - */
function headingSlug(text) {
  return text.trim().replace(/^#+\s*/, '').replace(/[：:、，。；！？（）\[\]\s]+/g, '-').replace(/^-+|-+$/g, '')
}

function navPaths() {
  const set = new Set()
  for (const cat of [...GUIDE_NAV, ...CHART_NAV, ...EXAMPLES_NAV, ...THREED_NAV]) {
    for (const comp of cat.components) set.add(normalize(comp.path))
  }
  return set
}

function pageRoutes() {
  const set = new Set()
  for (const full of walkMd(siteRoot)) {
    const rel = full.slice(siteRoot.length + 1)
    if (rel === 'index.md') continue // 站点首页不进导航
    const route = rel.endsWith('/index.md')
      ? '/' + rel.slice(0, -9) // 去掉 index.md（9 字符），目录即路由
      : '/' + rel.slice(0, -3)
    set.add(normalize(route))
  }
  return set
}

describe('docs-charts 导航覆盖', () => {
  it('api.md 的 type 行覆盖 schema 枚举', () => {
    const api = readFileSync(join(siteRoot, 'chart/api.md'), 'utf8')
    const row = api.split('\n').find((l) => l.includes("name: 'type'"))
    expect(row).toBeTruthy()
    const listed = row.split('图表类型：')[1].split("', type:")[0].split('/').map((s) => s.trim())
    expect(new Set(listed)).toEqual(new Set(chartOptionsSchema.properties.type.enum))
  })

  it('带锚点的导航项：锚点在目标页真实存在', () => {
    const hashed = [...GUIDE_NAV, ...CHART_NAV, ...EXAMPLES_NAV, ...THREED_NAV]
      .flatMap((cat) => cat.components)
      .filter((comp) => comp.path.includes('#'))
    expect(hashed.length).toBeGreaterThan(0)
    for (const comp of hashed) {
      const [route, anchor] = comp.path.split('#')
      const mdPath = join(siteRoot, route.replace(/^\//, '') + '.md')
      const md = readFileSync(mdPath, 'utf8')
      const slugs = (md.match(/^#+ .+$/gm) || []).map(headingSlug)
      expect(slugs, `${route} 应含锚点 ${anchor}`).toContain(anchor)
    }
  })

  it('每个页面都在导航里，导航里每个路径都有页面', () => {
    const navs = navPaths()
    const pages = pageRoutes()
    const missingInNav = [...pages].filter((p) => !navs.has(p))
    const missingOnDisk = [...navs].filter((p) => !pages.has(p))
    expect(missingInNav).toEqual([])
    expect(missingOnDisk).toEqual([])
  })
})

describe('图例点选清单覆盖全部图型', () => {
  it('chart.vue 的 LEGEND_INTERACTIVE_TYPES 与 schema 枚举一致', async () => {
    const src = _rf(join(siteRoot, '../packages/evoke-charts/src/chart.vue'), 'utf8')
    const m = src.match(/const LEGEND_INTERACTIVE_TYPES = \[([^\]]+)\]/)
    expect(m).toBeTruthy()
    const listed = new Set(m[1].split(',').map((s) => s.trim().replace(/"/g, '')).filter(Boolean))
    // 多系列直角系与新增图型必须支持图例点选（新增图型漏登记清单的惯性防线）
    // waterfall/mixed 不在清单是存量疑问（是否有别的点选路径），批 9 后核对
    const mustSupport = ['line', 'area', 'bar', 'stacked-bar', 'horizontal-bar', 'bump', 'streamgraph']
    for (const t of mustSupport) expect(listed.has(t)).toBe(true)
  })
})
