import { describe, expect, it } from 'vitest'
import { loadContract, renderSelectionMarkdown, validateContract } from '../scripts/spec/lib.mjs'

const clone = (value) => JSON.parse(JSON.stringify(value))

function runWith(mutate) {
  const contract = loadContract()
  const selection = clone(contract.selection)
  mutate(selection)
  return validateContract({ ...contract, selection })
}

describe('选型表 — 横向对比契约', () => {
  it('仓库内的选型表与组件注册表一致', () => {
    const contract = loadContract()
    const result = validateContract(contract)
    expect(result.errors).toEqual([])
    expect(result.stats.selectionGroups).toBeGreaterThanOrEqual(10)
  })

  it('每一组都给出判断顺序与至少两个候选', () => {
    const { selection } = loadContract()
    for (const group of selection.groups) {
      expect(group.rule.length).toBeGreaterThan(10)
      expect(group.options.length).toBeGreaterThanOrEqual(2)
      for (const option of group.options) {
        expect(option.when.length).toBeGreaterThan(4)
      }
    }
  })

  it('引用了未登记的组件会失败', () => {
    const result = runWith((selection) => {
      selection.groups[0].options.push({ component: 'not-a-component', when: '随便写写' })
    })
    expect(result.errors.join('\n')).toContain('引用了未登记组件 not-a-component')
  })

  it('推荐已下线组件会失败', () => {
    const contract = loadContract()
    const registry = clone(contract.registry)
    const selection = clone(contract.selection)
    const targetId = selection.groups[0].options[0].component
    registry.components.find((component) => component.id === targetId).status = 'deprecated'
    const result = validateContract({ ...contract, registry, selection })
    expect(result.errors.join('\n')).toContain(`推荐了已下线组件 ${targetId}`)
  })

  it('候选缺少 when 会失败', () => {
    const result = runWith((selection) => {
      selection.groups[0].options[0].when = ''
    })
    expect(result.errors.join('\n')).toContain('缺少 when')
  })

  it('只有一个候选会失败 —— 那不是选择', () => {
    const result = runWith((selection) => {
      selection.groups[0].options = [selection.groups[0].options[0]]
    })
    expect(result.errors.join('\n')).toContain('至少要有两个候选')
  })

  it('同一组重复列出同一组件会失败', () => {
    const result = runWith((selection) => {
      const first = selection.groups[0].options[0]
      selection.groups[0].options.push({ component: first.component, when: '重复的' })
    })
    expect(result.errors.join('\n')).toContain('重复列出')
  })

  it('组里引用未声明的命令式 API 会失败', () => {
    const result = runWith((selection) => {
      selection.groups[0].commands = ['EbNotDeclared']
    })
    expect(result.errors.join('\n')).toContain('未声明的命令式 API EbNotDeclared')
  })

  it('命令式 API 必须真实存在于 index.js', () => {
    const result = runWith((selection) => {
      selection.commands.push({ name: 'EbGhost', when: '不存在', invoke: 'EbGhost()' })
    })
    expect(result.errors.join('\n')).toContain('未在 src/index.js 中导出')
  })

  it('选项含未定义字段会失败', () => {
    const result = runWith((selection) => {
      selection.groups[0].options[0].weight = 'high'
    })
    expect(result.errors.join('\n')).toContain('含未定义字段 weight')
  })

  it('生成的 Markdown 列出判断顺序与全部候选', () => {
    const contract = loadContract()
    const markdown = renderSelectionMarkdown(contract.selection, contract.registry)
    for (const group of contract.selection.groups) {
      expect(markdown).toContain(group.question)
      expect(markdown).toContain(group.rule)
    }
    expect(markdown).toContain('# 组件选型表')
    expect(markdown).toContain('EbMsgbox')
  })
})
