import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NG_EXAMPLE_KEYS, EXAMPLE_EDITIONS, LEGACY_INTRO_PAGES } from '../../../docs/.vitepress/example-editions.mjs'
import {
  ALL_EXAMPLES,
  EXAMPLES_NAV,
  LIVE_EXAMPLES,
  exampleName,
} from '../../../docs/.vitepress/theme/meta.js'

/**
 * 示例双版与介绍页守卫
 *
 * 有 NG 版的示例，页面在两站分别渲染新版与旧版，介绍页也随之分两份、路由相同：
 *   正式主站  docs/examples/ng/<key>.md  --rewrites-->  /examples/<key>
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

/** 页面源码文件名，如 NgOrderApproval.vue / ApprovalConsole.vue */
const fileName = (p) => p.split('/').pop()

describe('示例双版与介绍页', () => {
  it('有 NG 版的示例是订单审批、运营中台、会员资产台账三个', () => {
    expect(NG_EXAMPLE_KEYS).toEqual(['approval', 'dashboard', 'crud-list'])
    expect(LEGACY_INTRO_PAGES).toEqual([
      'examples/index.md',
      'examples/approval.md',
      'examples/dashboard.md',
      'examples/crud-list.md',
    ])
  })

  it.each(NG_EXAMPLE_KEYS)('%s：主站介绍讲 NG 版源码，旧版介绍讲旧版源码', (key) => {
    const { legacy, ng } = EXAMPLE_EDITIONS[key]
    const ngIntro = read(`docs/examples/ng/${key}.md`)
    const legacyIntro = read(`docs/examples/${key}.md`)

    expect(ngIntro, `${key} 的 NG 版介绍应提到 ${fileName(ng)}`).toContain(fileName(ng))
    expect(ngIntro, `${key} 的 NG 版介绍不应讲旧版页面 ${fileName(legacy)}`).not.toContain(fileName(legacy))
    expect(legacyIntro, `${key} 的旧版介绍应提到 ${fileName(legacy)}`).toContain(fileName(legacy))
    expect(legacyIntro, `${key} 的旧版介绍不应讲 NG 版页面 ${fileName(ng)}`).not.toContain(fileName(ng))
  })

  it('示例总览页在主站用新版名字，旧版存档站不出现新版名字', () => {
    const names = ['订单审批', '运营中台', '会员资产台账']
    const ngIndex = read('docs/examples/ng/index.md')
    const legacyIndex = read('docs/examples/index.md')
    for (const name of names) {
      expect(ngIndex, `主站总览应有「${name}」`).toContain(name)
      expect(legacyIndex, `旧版总览不应出现「${name}」`).not.toContain(name)
    }
    expect(legacyIndex).toContain('报销审批')
    expect(ngIndex, '主站总览不应再写「报销审批」').not.toContain('报销审批')
  })

  it('config.mts 按站点排除并改写介绍页', () => {
    const config = read('docs/.vitepress/config.mts')
    expect(config).toContain("const INTRO_REWRITES = OLD_SITE ? undefined : { 'examples/ng/:page': 'examples/:page' }")
    expect(config).toContain("const introExcludes = OLD_SITE ? ['examples/ng/**'] : LEGACY_INTRO_PAGES")
    expect(config).toContain('rewrites: INTRO_REWRITES')
    expect(config).toContain('...introExcludes,')
  })

  it('带 legacyName 的示例在导航与全屏切换清单里成对登记，取名随站点走', () => {
    const nav = ALL_EXAMPLES.filter((entry) => entry.legacyName)
    const live = LIVE_EXAMPLES.filter((entry) => entry.legacyName)
    expect(nav.map((entry) => entry.path)).toEqual(['/examples/dashboard', '/examples/crud-list', '/examples/approval'])
    expect(live.map((entry) => entry.path)).toEqual([
      '/examples/live/dashboard',
      '/examples/live/crud-list',
      '/examples/live/approval',
    ])
    for (const entry of [...nav, ...live]) {
      expect(exampleName(entry, false), `${entry.path} 主站名字`).toBe(entry.name)
      expect(exampleName(entry, true), `${entry.path} 旧版存档站名字`).toBe(entry.legacyName)
    }
    const plain = { name: '分步表单', path: '/examples/step-form' }
    expect(exampleName(plain, true)).toBe('分步表单')
    // 没登记 legacyName 的示例两站同名，不需要分版
    for (const cat of EXAMPLES_NAV) {
      for (const entry of cat.components) {
        if (entry.legacyName) expect(NG_EXAMPLE_KEYS).toContain(entry.path.split('/').pop())
      }
    }
  })

  it('介绍页里链接到的组件文档页真实存在', () => {
    for (const rel of ['docs/examples/ng/index.md', ...NG_EXAMPLE_KEYS.map((key) => `docs/examples/ng/${key}.md`)]) {
      const body = read(rel)
      for (const m of body.matchAll(/\]\((\/components\/[a-z0-9-]+)\)/g)) {
        expect(existsSync(join(docsDir, `${m[1].slice(1)}.md`)), `${rel} 链接的 ${m[1]} 没有文档页`).toBe(true)
      }
    }
  })
})
