/**
 * 交互状态契约：激活/选中项不响应指针 hover
 *
 * hover 不得给激活项叠加底色或改写其字色；键盘高亮（Select 的 hoveringOption）
 * 另有语义，不在此列。jsdom 不算 :hover 层叠，这里锁源规则。
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const read = (rel) => readFileSync(resolve(__dirname, rel), 'utf8')

describe('hover 不作用于激活项', () => {
  it('TimeSelect：激活项排除 hover', () => {
    const css = read('../src/components/time-select/style.css')
    const rule = css.match(/\.eb-time-select__item:hover[^{]*\{/)
    expect(rule, '应存在时间项 hover 规则').toBeTruthy()
    expect(rule[0]).toContain(':not(.is-active)')
  })

  it('Menu：激活菜单项与激活分支标题排除 hover', () => {
    const css = read('../src/components/menu/style.css')
    const item = css.match(/\.eb-menu-item:hover[^{]*\{/)
    const title = css.match(/\.eb-sub-menu__title:hover[^{]*\{/)
    expect(item, '应存在菜单项 hover 规则').toBeTruthy()
    expect(title, '应存在子菜单标题 hover 规则').toBeTruthy()
    expect(item[0]).toContain(':not(.is-active)')
    expect(title[0]).toContain(':not(.is-active)')
  })
})
