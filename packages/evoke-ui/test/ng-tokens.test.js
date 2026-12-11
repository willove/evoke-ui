// NG 令牌守卫（批 1）：三条防线
// ①旧观感恢复值必须与 variables.css 逐令牌相等（写法二的回退保真）
// ②组件 CSS 不得直引 --ev-ng-*（NG 令牌只经基础令牌间接生效）
// ③EV_MOOD_PRESETS 注册表与 ng-tokens.css 的 data-ev-mood 块一一对应
// 解析用行扫描（不经正则），选择器键为字面量字符串
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EV_MOOD_PRESETS } from '../src/presets'

const here = dirname(fileURLToPath(import.meta.url))
const pkgDir = resolve(here, '..')
const stylesDir = join(pkgDir, 'src/styles')

function parseBlocks(css) {
  const blocks = {}
  let cur = null
  for (const raw of css.split('\n')) {
    const line = raw.trim()
    if (line.endsWith('{') && (line.startsWith(':root') || line.startsWith('html'))) {
      cur = line.slice(0, -1).trim()
      if (!blocks[cur]) blocks[cur] = {}
      continue
    }
    if (cur && line === '}') { cur = null; continue }
    if (cur && line.startsWith('--')) {
      const cut = line.indexOf('/*')
      const clean = (cut === -1 ? line : line.slice(0, cut)).trim()
      if (!clean.endsWith(';')) continue
      const i = clean.indexOf(':')
      blocks[cur][clean.slice(0, i)] = clean.slice(i + 1).replace(/;$/, '').trim()
    }
  }
  return blocks
}

describe('NG 令牌守卫', () => {
  const varCss = readFileSync(join(stylesDir, 'variables.css'), 'utf8')
  const ngCss = readFileSync(join(stylesDir, 'ng-tokens.css'), 'utf8')
  const vb = parseBlocks(varCss)
  const nb = parseBlocks(ngCss)

  it('旧观感恢复块与 variables.css 逐令牌相等（明暗两套）', () => {
    const oldLight = nb['html.ev-old-theme'] || {}
    const oldDark = nb['html.ev-old-theme.dark'] || {}
    expect(Object.keys(oldLight).length, '恢复块亮色令牌数').toBeGreaterThan(50)
    expect(Object.keys(oldDark).length, '恢复块暗色令牌数').toBeGreaterThan(20)
    const misses = []
    for (const [k, v] of Object.entries(oldLight)) {
      if ((vb[':root'] || {})[k] !== v) misses.push(`light ${k}: 恢复=${v} 基线=${(vb[':root'] || {})[k]}`)
    }
    for (const [k, v] of Object.entries(oldDark)) {
      if ((vb['html.dark'] || {})[k] !== v) misses.push(`dark ${k}: 恢复=${v} 基线=${(vb['html.dark'] || {})[k]}`)
    }
    expect(misses, `恢复值漂移：\n${misses.join('\n')}`).toEqual([])
  })

  it('组件层不得直引 --ev-ng-*（NG 令牌只经基础令牌间接生效）', () => {
    const offenders = []
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if ((name.endsWith('.css') || name.endsWith('.vue')) && readFileSync(p, 'utf8').includes('--ev-ng-')) {
          offenders.push(p)
        }
      }
    }
    walk(join(pkgDir, 'src/components'))
    expect(offenders, `直引 --ev-ng-*：\n${offenders.join('\n')}`).toEqual([])
  })

  it('EV_MOOD_PRESETS 与 ng-tokens.css 的 data-ev-mood 块一一对应', () => {
    const registered = Object.keys(EV_MOOD_PRESETS).sort()
    const moodKeys = Object.keys(nb)
      .filter((k) => k.includes('data-ev-mood'))
      .map((k) => (k.match(/data-ev-mood='([a-z0-9-]+)'/) || [])[1])
      .filter(Boolean)
    expect([...new Set(moodKeys)].sort(), 'CSS mood 键').toEqual(registered)
  })

  it('NG 块令牌名必须存在于 variables.css（防发明令牌名）', () => {
    const known = new Set()
    for (const blk of Object.values(vb)) {
      for (const name of Object.keys(blk)) known.add(name)
    }
    const invented = []
    for (const [sel, blk] of Object.entries(nb)) {
      for (const name of Object.keys(blk)) {
        if (!known.has(name)) invented.push(`${sel} ${name}`)
      }
    }
    expect(invented, `发明令牌名：\n${invented.join('\n')}`).toEqual([])
  })

  it('mood 明块必须带 :not(.dark)（暗色下未接的变量要回落 variables.css html.dark 兜底）', () => {
    const bare = Object.keys(nb).filter((k) => k.includes('data-ev-mood') && !k.startsWith('html.dark') && !k.includes(':not(.dark)'))
    expect(bare, `明块缺 :not(.dark)：\n${bare.join('\n')}`).toEqual([])
    const darkBlocks = Object.keys(nb).filter((k) => k.startsWith('html.dark[data-ev-mood'))
    expect(darkBlocks.length, '每个 mood 都应有暗色块').toBe(Object.keys(EV_MOOD_PRESETS).length)
  })
})
