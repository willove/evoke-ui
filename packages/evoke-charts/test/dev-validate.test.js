// 开发期纠错通道：未知顶层键近似告警 + emphasis.series 交叉校验。
import { describe, it, expect } from 'vitest'
import { validateOptions } from '../src/schema.js'

const LINE = { type: 'line', labels: ['一月', '二月', '三月'], series: [{ name: '销售额', data: [186, 248, 305] }] }

describe('validateOptions 开发期纠错', () => {
  it('合法配置零告警', () => {
    expect(validateOptions(LINE).ok).toBe(true)
  })
  it('错键名 seriez 建议是否想写 series', () => {
    const r = validateOptions({ ...LINE, seriez: [{ name: 'A', data: [1] }] })
    expect(r.ok).toBe(false)
    expect(r.warnings.find((w) => w.path === 'options.seriez').message).toContain('是否想写')
  })
  it('ECharts 习惯键 grid/dataset 给对应写法', () => {
    const a = validateOptions({ ...LINE, grid: { left: 40 } })
    expect(a.warnings.find((w) => w.path === 'options.grid').message).toContain('padding')
    const b = validateOptions({ ...LINE, dataset: { source: [] } })
    expect(b.warnings.find((w) => w.path === 'options.dataset').message).toContain('labels + series')
  })
  it('完全无关的键不告警', () => {
    expect(validateOptions({ ...LINE, customExtra: 1 }).ok).toBe(true)
  })
  it('emphasis.series 指向不存在的系列名告警', () => {
    const r = validateOptions({ ...LINE, emphasis: { series: '华东2' } })
    expect(r.ok).toBe(false)
    expect(r.warnings.find((w) => w.path === 'options.emphasis.series').message).toContain('不存在')
  })
  it('emphasis.series 合法名与合法索引不告警', () => {
    expect(validateOptions({ ...LINE, emphasis: { series: '销售额' } }).ok).toBe(true)
    expect(validateOptions({ ...LINE, emphasis: { series: 0 } }).ok).toBe(true)
  })
  // 兼容期：旧色系 id 取色已归一，不该判成非法配置——只在 deprecations 里留一条改名提示
  it('旧色系 id 「ng」不算非法，只给迁移提示', () => {
    const r = validateOptions({ ...LINE, palette: 'ng' })
    expect(r.ok).toBe(true)
    expect(r.warnings).toEqual([])
    expect(r.deprecations).toHaveLength(1)
    expect(r.deprecations[0].message).toContain('appearance')
  })
})
