/**
 * 交互状态契约：激活/选中项不响应指针 hover
 *
 * Tabs 早已按此收口（hover:not(.is-active)）；这里补锁 Select 已选项与
 * AI 输入台的模型项。键盘高亮（Select 的 is-active）不受影响。
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const read = (rel) => readFileSync(resolve(__dirname, rel), 'utf8')

describe('hover 不作用于选中项', () => {
  it('Select：已选项排除指针 hover，键盘高亮规则保留', () => {
    const css = read('../src/components/select/style.css')
    const hover = css.match(/\.ev-select__option:hover[^{]*\{/)
    expect(hover, '应存在选项 hover 规则').toBeTruthy()
    expect(hover[0]).toContain(':not(.is-selected)')
    expect(css).toMatch(/\.ev-select__option\.is-active:not\(\.is-disabled\)\s*\{/)
  })

  it('AiPromptBox：激活模型项排除 hover', () => {
    const css = read('../src/components/ai-prompt-box/style.css')
    const rule = css.match(/\.ev-ai-prompt-box__model-item:hover[^{]*\{/)
    expect(rule, '应存在模型项 hover 规则').toBeTruthy()
    expect(rule[0]).toContain(':not(.is-active)')
  })
})
