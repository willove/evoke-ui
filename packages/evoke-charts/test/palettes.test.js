// 内置色系：注册表结构、DESIGN.md §2.1 验收规则、schema 契约与固定语义
import { describe, it, expect } from 'vitest'
import { CHART_PALETTES, resolveChartPalette } from '../src/palettes.js'
import { validateOptions } from '../src/schema.js'
import { validateOptions3d } from '../src/3d/schema.js'
import { getTheme } from '../src/renderer/core.js'

function hexToHsl(hex) {
  const s = hex.replace('#', '')
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let sat = 0
  if (max !== min) {
    const d = max - min
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }
  return { h, s: sat, l }
}

const hueGap = (a, b) => {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

describe('内置色系注册表', () => {
  it('8 套色系，id 唯一，明暗各 8 槽，名称与场景齐备', () => {
    expect(CHART_PALETTES.map((p) => p.id)).toEqual([
      'classic', 'aurora', 'sunset', 'morandi', 'forest', 'ink', 'candy', 'appearance',
    ])
    for (const p of CHART_PALETTES) {
      expect(p.light).toHaveLength(8)
      expect(p.dark).toHaveLength(8)
      expect(p.name).toBeTruthy()
      expect(p.scene).toBeTruthy()
    }
  })

  it('DESIGN 验收：相邻色相差 ≥ 30°（S < 20% 灰调槽豁免）', () => {
    for (const p of CHART_PALETTES) {
      for (const key of ['light', 'dark']) {
        const hsl = p[key].map(hexToHsl)
        for (let i = 0; i < hsl.length - 1; i++) {
          const a = hsl[i]
          const b = hsl[i + 1]
          if (a.s >= 0.2 && b.s >= 0.2) {
            expect(hueGap(a.h, b.h)).toBeGreaterThanOrEqual(30)
          }
        }
      }
    }
  })

  it('DESIGN 验收：暗色板同色相提亮（S ≥ 20% 槽位）', () => {
    for (const p of CHART_PALETTES) {
      p.light.forEach((hex, i) => {
        const l = hexToHsl(hex)
        const d = hexToHsl(p.dark[i])
        if (l.s >= 0.2 && d.s >= 0.2) {
          expect(hueGap(l.h, d.h)).toBeLessThanOrEqual(8)
          expect(d.l).toBeGreaterThanOrEqual(l.l)
        }
      })
    }
  })

  it('resolveChartPalette：按明暗取组，未知 id 返回 null', () => {
    expect(resolveChartPalette('aurora', false)[0]).toBe('#3B82F6')
    expect(resolveChartPalette('aurora', true)[0]).toBe('#60A5FA')
    expect(resolveChartPalette('aurora', false)).toHaveLength(8)
    expect(resolveChartPalette('nope', false)).toBeNull()
  })
})

describe('options.palette 固定语义', () => {
  it('schema：合法 id 通过，未知 id 报错', () => {
    expect(validateOptions({ type: 'bar', palette: 'aurora' }).ok).toBe(true)
    expect(validateOptions({ type: 'bar', palette: 'classic' }).ok).toBe(true)
    expect(validateOptions({ type: 'bar', palette: 'nope' }).ok).toBe(false)
  })

  it('getTheme：palette 生效即固定系列色（无 DOM 令牌兜底路径同样取到）', () => {
    expect(getTheme(false, undefined, 'aurora').colors[0]).toBe('#3B82F6')
    expect(getTheme(true, undefined, 'aurora').colors[0]).toBe('#60A5FA')
    expect(getTheme(true, undefined, 'morandi').colors[0]).toBe('#B4BEC9')
    // 未知 id 回落令牌/静态兜底路径，不抛错
    expect(getTheme(false, undefined, 'nope').colors[0]).toBe('#175DFF')
  })

  it('优先级：theme.colors 手工数组压过 palette', () => {
    const theme = getTheme(false, { colors: ['#111111', '#222222'] }, 'aurora')
    expect(theme.colors[0]).toBe('#111111')
  })

  it('默认路径不受影响：不传 palette 走令牌/静态兜底', () => {
    expect(getTheme(false, undefined).colors[0]).toBe('#175DFF')
    expect(getTheme(true, undefined).colors[0]).toBe('#4d8bff')
  })

  it('appearance 色系：getTheme 明暗逐槽取到注册表色值', () => {
    const appearance = CHART_PALETTES.find((p) => p.id === 'appearance')
    expect(getTheme(false, undefined, 'appearance').colors).toEqual(appearance.light)
    expect(getTheme(true, undefined, 'appearance').colors).toEqual(appearance.dark)
  })

  it('兼容：只在末尾追加，前 7 套 id、顺序与色值不变', () => {
    expect(CHART_PALETTES[7].id).toBe('appearance')
    expect(CHART_PALETTES.slice(0, 7).map((p) => p.light.join() + '|' + p.dark.join())).toEqual([
      '#175DFF,#5AD8A6,#F6BD16,#6DC8EC,#E8684A,#9270CA,#FF9D4D,#5D7092|#4d8bff,#5ad8a6,#f6bd16,#6dc8ec,#f08568,#a585e8,#ff9d4d,#8da3bf',
      '#3B82F6,#10B981,#F59E0B,#8B5CF6,#EC4899,#06B6D4,#F97316,#64748B|#60A5FA,#34D399,#FBBF24,#A78BFA,#F472B6,#22D3EE,#FB923C,#94A3B8',
      '#F97316,#E11D48,#EAB308,#14B8A6,#8B5CF6,#FB7185,#0EA5E9,#A8A29E|#FB923C,#FB7185,#FACC15,#2DD4BF,#A78BFA,#FDA4AF,#38BDF8,#BDB4AC',
      '#A3AEBB,#C2A878,#B08890,#86A69D,#9A8FA8,#B7C4A0,#C98F6B,#8A8F98|#B4BEC9,#D4BC8E,#C29AA3,#97B5AC,#ACA2BC,#C5D0AF,#D8A685,#9CA1A9',
      '#16A34A,#0EA5E9,#CA8A04,#7C3AED,#DC2626,#0D9488,#D97706,#64748B|#22C55E,#38BDF8,#EAB308,#8B5CF6,#EF4444,#14B8A6,#F59E0B,#94A3B8',
      '#1E40AF,#0F766E,#B45309,#6D28D9,#BE123C,#0369A1,#4D7C0F,#6B7280|#6E9BF7,#2DD4BF,#D97706,#8B5CF6,#FB7185,#38BDF8,#84CC16,#9CA3AF',
      '#EC4899,#8B5CF6,#F59E0B,#22C55E,#06B6D4,#EF4444,#6366F1,#9CA3AF|#F472B6,#A78BFA,#FBBF24,#4ADE80,#22D3EE,#F87171,#818CF8,#A1A1AA',
    ])
  })

  it('appearance 过二维与三维 schema 校验', () => {
    expect(validateOptions({ type: 'bar', palette: 'appearance' }).ok).toBe(true)
    expect(validateOptions3d({ type: 'bar3d', palette: 'appearance' }).ok).toBe(true)
  })

  /**
   * 兼容期守卫：色系 id 会写进用户配置甚至存库，改名当天判成「未知」会让存量图悄悄
   * 换回内置缺省色板。旧名必须仍能取到色，校验只给迁移提示（deprecations），不进 warnings。
   */
  it('旧 id「ng」仍按 appearance 取色，校验不判错、只提示改名', () => {
    const appearance = CHART_PALETTES.find((p) => p.id === 'appearance')
    expect(resolveChartPalette('ng', false)).toEqual(appearance.light)
    expect(resolveChartPalette('ng', true)).toEqual(appearance.dark)
    expect(getTheme(false, undefined, 'ng').colors).toEqual(appearance.light)

    const twoD = validateOptions({ type: 'bar', palette: 'ng' })
    expect(twoD.ok).toBe(true)
    expect(twoD.warnings).toEqual([])
    expect(twoD.deprecations).toHaveLength(1)
    expect(twoD.deprecations[0].message).toContain('appearance')

    const threeD = validateOptions3d({ type: 'bar3d', palette: 'ng' })
    expect(threeD.ok).toBe(true)
    expect(threeD.deprecations).toHaveLength(1)
  })

  it('现名不产生兼容提示', () => {
    expect(validateOptions({ type: 'bar', palette: 'appearance' }).deprecations).toEqual([])
  })
})
