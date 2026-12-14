import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { APP_EXAMPLE_KEYS, EXAMPLE_EDITIONS, LEGACY_INTRO_PAGES } from '../../../docs/.vitepress/example-editions.mjs'
import {
  ALL_EXAMPLES,
  EXAMPLES_NAV,
  LIVE_EXAMPLES,
  exampleName,
} from '../../../docs/.vitepress/theme/meta.js'

/**
 * 示例双版与介绍页守卫
 *
 * 有默认外观版的示例，页面在两站分别渲染新版与旧版，介绍页也随之分两份、路由相同：
 *   正式主站  docs/examples/app/<key>.md  --rewrites-->  /examples/<key>
 *   旧版存档站 docs/examples/<key>.md
 * 钉住四件事：
 *   1. 两份介绍页都存在，且各自讲的是自己那一版的源码文件
 *   2. config.mts 的排除与改写规则在（漏一条就会在同一路由上缺页或撞页）
 *   3. 导航与全屏切换清单里，带 legacyName 的示例两站名字对应
 *   4. 介绍页里引用的组件文档页真实存在
 */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const docsDir = join(repoRoot, 'docs')
const read = (rel) => readFileSync(join(repoRoot, rel), 'utf8')

/** 页面源码文件名，如 OrderApprovalPage.vue / ApprovalConsole.vue */
const fileName = (p) => p.split('/').pop()

describe('示例双版与介绍页', () => {
  it('有正式版的示例是订单审批、运营中台、会员资产台账三个', () => {
    expect(APP_EXAMPLE_KEYS).toEqual(['approval', 'dashboard', 'crud-list'])
    expect(LEGACY_INTRO_PAGES).toEqual([
      'examples/index.md',
      'examples/approval.md',
      'examples/dashboard.md',
      'examples/crud-list.md',
    ])
  })

  it.each(APP_EXAMPLE_KEYS)('%s：主站介绍讲正式版源码，旧版介绍讲旧版源码', (key) => {
    const { legacy, app } = EXAMPLE_EDITIONS[key]
    const appIntro = read(`docs/examples/app/${key}.md`)
    const legacyIntro = read(`docs/examples/${key}.md`)

    expect(appIntro, `${key} 的默认外观版介绍应提到 ${fileName(app)}`).toContain(fileName(app))
    expect(appIntro, `${key} 的默认外观版介绍不应讲旧版页面 ${fileName(legacy)}`).not.toContain(fileName(legacy))
    expect(legacyIntro, `${key} 的旧版介绍应提到 ${fileName(legacy)}`).toContain(fileName(legacy))
    expect(legacyIntro, `${key} 的旧版介绍不应讲 正式版页面 ${fileName(app)}`).not.toContain(fileName(app))
  })

  it('示例总览页在主站用新版名字，旧版存档站不出现新版名字', () => {
    const names = ['订单审批', '运营中台', '会员资产台账']
    const ngIndex = read('docs/examples/app/index.md')
    const legacyIndex = read('docs/examples/index.md')
    for (const name of names) {
      expect(ngIndex, `主站总览应有「${name}」`).toContain(name)
      expect(legacyIndex, `旧版总览不应出现「${name}」`).not.toContain(name)
    }
    expect(legacyIndex).toContain('报销审批')
    expect(ngIndex, '主站总览不应再写「报销审批」').not.toContain('报销审批')
  })

  it('config.mts 单站改写介绍页，不再有存档站分支', () => {
    const config = read('docs/.vitepress/config.mts')
    expect(config).toContain("const INTRO_REWRITES = { 'examples/app/:page': 'examples/:page' }")
    expect(config).toContain('const introExcludes = LEGACY_INTRO_PAGES')
    expect(config).toContain('rewrites: INTRO_REWRITES')
    expect(config).toContain('srcExclude: [\'specs/**\', ...introExcludes]')
    // 存档站下线后不允许再把分支带回来（注释里提到历史不算）
    expect(config).not.toMatch(/const OLD_SITE/)
    expect(config).not.toMatch(/oldSite:/)
    expect(config).not.toMatch(/transformHtml:/)
  })

  it('双站取名机制已移除：meta 不再导出 exampleName / MAIN_ONLY_COMPONENTS', () => {
    const meta = read('docs/.vitepress/theme/meta.js')
    expect(meta).not.toMatch(/export const exampleName/)
    expect(meta).not.toMatch(/export const MAIN_ONLY_COMPONENTS/)
  })

  it('介绍页里链接到的组件文档页真实存在', () => {
    for (const rel of ['docs/examples/app/index.md', ...APP_EXAMPLE_KEYS.map((key) => `docs/examples/app/${key}.md`)]) {
      const body = read(rel)
      for (const m of body.matchAll(/\]\((\/components\/[a-z0-9-]+)\)/g)) {
        expect(existsSync(join(docsDir, `${m[1].slice(1)}.md`)), `${rel} 链接的 ${m[1]} 没有文档页`).toBe(true)
      }
    }
  })
})
