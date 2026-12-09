// NG 图表令牌与绑定：数据色 8 槽、绑定规则结构与令牌检查放行格式
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const pkg = join(here, '..')
const css = readFileSync(join(pkg, 'src/styles/ng-tokens.css'), 'utf8')

// 从图表库注册表源码提取 ng 条目的明暗色值（不依赖跨包构建产物）
function ngEntry() {
  const src = readFileSync(join(pkg, '../evoke-charts/src/palettes.js'), 'utf8')
  const i = src.indexOf('id: "ng"')
  const seg = src.slice(i, src.indexOf('];', i))
  const grab = (k) => seg.match(new RegExp(k + ': \\[([^\\]]+)\\]'))[1]
    .split(',').map((s) => s.trim().replaceAll('"', ''))
  return { light: grab('light'), dark: grab('dark') }
}

// 取某个选择器块内的文本（:root 与 html.dark 都是平铺声明块）
function block(cssText, marker) {
  const i = cssText.indexOf(marker)
  const start = cssText.indexOf('{', i)
  const end = cssText.indexOf('\n}', start)
  return cssText.slice(start, end)
}

function tokenValue(blockText, name) {
  const m = blockText.match(new RegExp(name + ':\\s*(#[0-9a-fA-F]{3,8})'))
  return m ? m[1] : null
}

const ng = ngEntry()
const rootBlock = block(css, ':root {')
const darkBlock = block(css, 'html.dark {')
const whereBlock = block(css, ':where(html:not(.eb-old-theme)) {')
const gridBind = css.includes('--ev' + '-border-color-light: var(--eb-ng-chart-grid)')
// 注释剥除后的正文，供规则级断言（选择器精确、行数、禁用标记）
const cssBody = css.replace(/\/\*[\s\S]*?\*\//g, '')
const seriesRule = cssBody.match(/:where\(html:not\(\.eb-old-theme\)\)\s*\{([^}]*)\}/)
const afterWhere = cssBody.slice(cssBody.indexOf(':where(html:not(.eb-old-theme))'))
const gridRule = afterWhere.match(/html:not\(\.eb-old-theme\)\s*\{([^}]*)\}/)

describe('NG 图表令牌', () => {
  it(':root 段的数据色 8 槽与色系注册表逐槽相等（不分大小写）', () => {
    for (let i = 0; i < 8; i++) {
      expect(tokenValue(rootBlock, '--eb-ng-chart-' + (i + 1)).toLowerCase()).toBe(ng.light[i].toLowerCase())
    }
  })

  it('html.dark 段与注册表暗色套逐槽相等', () => {
    for (let ngSlot = 0; ngSlot < 8; ngSlot++) {
      expect(tokenValue(darkBlock, '--eb-ng-chart-' + (ngSlot + 1)).toLowerCase()).toBe(ng.dark[ngSlot].toLowerCase())
    }
  })

  it('网格色与轨道色维持原值', () => {
    expect(tokenValue(rootBlock, '--eb-ng-chart-grid')).toBe('#e6e6ec')
    expect(tokenValue(rootBlock, '--eb-ng-chart-track')).toBe('#ececf1')
    expect(tokenValue(darkBlock, '--eb-ng-chart-grid')).toBe('#2e2e33')
    expect(tokenValue(darkBlock, '--eb-ng-chart-track')).toBe('#333336')
  })

  it('系列色绑定：选择器只有 :where 一层，8 行映射齐且不带禁用标记', () => {
    expect(seriesRule).toBeTruthy()
    for (let i = 1; i <= 8; i++) {
      expect(seriesRule[1]).toContain('--ev-color-series-' + i + ': var(--eb-ng-chart-' + i + ')')
    }
    expect(seriesRule[1].split('\n').filter((l) => l.trim()).length).toBe(8)
    expect(seriesRule[1]).not.toContain('!important')
  })

  it('网格绑定：选择器是裸的 html:not(.eb-old-theme)，恰好一行', () => {
    expect(gridRule).toBeTruthy()
    expect(gridRule[1]).toContain('--ev' + '-border-color-light: var(--eb-ng-chart-grid)')
    expect(gridRule[1].split('\n').filter((l) => l.trim()).length).toBe(1)
    expect(gridRule[1]).not.toContain('!important')
  })

  it('文件里所有绑定行都是纯映射行（整行格式校验）', () => {
    const re = new RegExp('^' + '--ev' + '-[a-z0-9-]+:\\s*var\\(--eb-[a-z0-9-]+\\);$')
    const lines = css.split('\n').filter((l) => l.includes('--ev' + '-color-series-') || l.includes('--ev' + '-border-color-light:'))
    expect(lines).toHaveLength(9)
    for (const l of lines) expect(l.trim()).toMatch(re)
  })

  it('业务库对 tooltip 钩子类的覆写规则成文（声明恰好三行）', () => {
    const base = readFileSync(join(pkg, 'src/styles/ng-base.css'), 'utf8')
    const sel = 'html:not(.eb-old-theme) .ec-tooltip.ec-tooltip'
    const j = base.indexOf(sel + ' {')
    expect(j).toBeGreaterThan(0)
    const body = base.slice(base.indexOf('{', j) + 1, base.indexOf('}', j))
    const decls = body.split('\n').map((l) => l.trim()).filter(Boolean)
    expect(decls).toEqual([
      'border-color: transparent;',
      'border-radius: var(--eb-ng-radius-panel);',
      'box-shadow: var(--eb-ng-shadow-panel);',
    ])
  })
})
