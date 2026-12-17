import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scanRetiredThemeClaims } from '../../../test/docs-claims-guard.js'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const read = (rel) => readFileSync(join(repoRoot, rel), 'utf8')

describe('Business UI 公开文档与当前配方语义一致', () => {
  it('当前文档不再把 old-theme 描述成有效回退开关', () => {
    const { scannedFiles, claims } = scanRetiredThemeClaims(repoRoot)
    expect(scannedFiles).toBeGreaterThan(100)
    expect(claims, `发现失效承诺：\n${claims.join('\n')}`).toEqual([])
  })

  it('workspace-list 配方与骨架要求浮层叠加，不要求主内容让位', () => {
    const recipe = JSON.parse(read('packages/evoke-business-ui/contracts/recipes/workspace-list.json'))
    const acceptance = recipe.acceptance.join('\n')
    const skeleton = read('packages/evoke-business-ui/contracts/skeletons/workspace-list.vue')
    expect(acceptance).not.toMatch(/整体让位|不重叠/)
    expect(acceptance).toContain('不改变主内容的宽度、位置、挂件与看板列结构')
    expect(skeleton).not.toContain('右侧停靠详情')
    expect(skeleton).toContain('右侧浮层详情')
  })

  it('所有业务配方都不再要求面板打开时重排主内容', () => {
    const dir = join(repoRoot, 'packages/evoke-business-ui/contracts/recipes')
    const bad = []
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const recipe = JSON.parse(readFileSync(join(dir, file), 'utf8'))
      for (const line of recipe.acceptance ?? []) {
        if (/整体让位|主内容让位|不重叠/.test(line)) bad.push(`${file}: ${line}`)
      }
    }
    expect(bad).toEqual([])
  })
})
