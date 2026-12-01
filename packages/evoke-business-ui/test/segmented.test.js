/**
 * EbSegmented 悬浮态契约
 *
 * 选中项由白色滑块承载，item 自身是透明的；若 hover 规则不排除选中项，
 * 悬浮时会在滑块上盖一层 --eb-fill-color（浅色 #f3f4f6 / 深色更暗），
 * 看起来像选中态被取消。禁用项同理不该响应 hover。
 * jsdom 不算 :hover 层叠，这里锁源规则本身。
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(resolve(__dirname, '../src/components/segmented/style.css'), 'utf8')

describe('segmented：悬浮不覆盖选中态', () => {
  it('hover 规则排除 is-selected 与 is-disabled', () => {
    const rule = css.match(/\.eb-segmented__item:hover[^{]*\{/)
    expect(rule, 'style.css 里应有 .eb-segmented__item:hover 规则').toBeTruthy()
    expect(rule[0]).toContain(':not(.is-selected)')
    expect(rule[0]).toContain(':not(.is-disabled)')
  })

  it('选中项与禁用项都不声明 hover 底色', () => {
    expect(css).not.toMatch(/\.is-selected[^{]*:hover[^{]*\{[^}]*background/)
    expect(css).not.toMatch(/\.is-disabled[^{]*:hover[^{]*\{[^}]*background/)
  })
})
