// 导航覆盖：docs-charts 下每个页面都能从导航到达，导航里每个路径都有对应页面
// （防「新页面没进导航」——此前 MCP 目录生成器漏读过 THREED_NAV，三维页面一度检索不到）
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { GUIDE_NAV, CHART_NAV, EXAMPLES_NAV, THREED_NAV, NG_NAV } from '../../../docs-charts/.vitepress/theme/meta.js'
import { chartOptionsSchema } from '../src/schema.js'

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
  return p.replace(/\/+$/, '').replace(/\.html$/, '').replace(/\/+$/, '') || '/'
}

function navPaths() {
  const set = new Set()
  for (const cat of [...GUIDE_NAV, ...CHART_NAV, ...EXAMPLES_NAV, ...THREED_NAV, ...NG_NAV]) {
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

  it('每个页面都在导航里，导航里每个路径都有页面', () => {
    const navs = navPaths()
    const pages = pageRoutes()
    const missingInNav = [...pages].filter((p) => !navs.has(p))
    const missingOnDisk = [...navs].filter((p) => !pages.has(p))
    expect(missingInNav).toEqual([])
    expect(missingOnDisk).toEqual([])
  })
})
