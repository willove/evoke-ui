import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scanRetiredThemeClaims } from '../../../test/docs-claims-guard.js'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const read = (rel) => readFileSync(join(repoRoot, rel), 'utf8')

describe('Evoke UI 当前公开文档不承诺已删除的旧主题回退', () => {
  it('文档扫描覆盖 README 与三站正文，不把 old-theme 当有效开关', () => {
    const { scannedFiles, claims } = scanRetiredThemeClaims(repoRoot)
    expect(scannedFiles, '应扫描到三站与 README，避免守卫只盯空目录').toBeGreaterThan(100)
    expect(claims, `发现仍宣称旧主题可用的当前文档：\n${claims.join('\n')}`).toEqual([])
  })

  it('根 README 与 evoke-ui 包 README 明确旧版外观已下线且没有回退开关', () => {
    const sentence = '旧版外观已在 1.1 下线，没有回退开关'
    const root = read('README.md')
    expect(root.match(new RegExp(sentence, 'g')) ?? [], '根 README 的官网与中后台两处都应写明').toHaveLength(2)
    expect(read('packages/evoke-ui/README.md')).toContain(sentence)
  })
})
