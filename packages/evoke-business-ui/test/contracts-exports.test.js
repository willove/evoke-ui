import { describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 契约文件的可导入性守卫。
 *
 * `files` 决定「进不进包」，`exports` 决定「进包后能不能按包路径解析」——两件事
 * 都要成立，契约才真的能被消费方读到。历史上踩过两次：
 *   - 1.2.0：`files` 还写着已删除的 `ng`，契约一个都没进包
 *   - 1.3.0：`selection.json` 进了包，但 `exports` 没登记；`./*` 兜底指向 `./dist/*.mjs`，
 *     于是 import 时 MODULE_NOT_FOUND——文件在 node_modules 里躺着，却读不到
 *
 * 用 Node 的包自引用（package self-reference）验证：包内有 name + exports 时，
 * 以包名发起的解析会走真实的 exports 规则，与消费方看到的完全一致。
 */

const here = dirname(fileURLToPath(import.meta.url))
const pkgRoot = resolve(here, '..')
const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'))
const nodeRequire = createRequire(import.meta.url)
const PKG = pkg.name

const contractRoot = join(pkgRoot, 'contracts')
const topLevel = readdirSync(contractRoot).filter((name) => name.endsWith('.json'))
const recipes = readdirSync(join(contractRoot, 'recipes')).filter((name) => name.endsWith('.json'))

describe('契约可被按包路径导入', () => {
  it('files 声明包含 contracts', () => {
    expect(pkg.files).toContain('contracts')
  })

  it('契约目录里有可校验的 JSON', () => {
    expect(topLevel.length).toBeGreaterThan(0)
    expect(recipes.length).toBeGreaterThan(0)
  })

  for (const name of topLevel) {
    it(`contracts/${name} 能解析`, () => {
      const spec = `${PKG}/contracts/${name}`
      expect(() => nodeRequire.resolve(spec), `${spec} 未在 exports 登记`).not.toThrow()
      expect(existsSync(nodeRequire.resolve(spec))).toBe(true)
    })
  }

  for (const name of recipes) {
    it(`contracts/recipes/${name} 能解析`, () => {
      const spec = `${PKG}/contracts/recipes/${name}`
      expect(() => nodeRequire.resolve(spec), `${spec} 未在 exports 登记`).not.toThrow()
    })
  }

  it('exports 里登记的契约路径都真实存在', () => {
    const declared = Object.entries(pkg.exports)
      .filter(([key]) => key.startsWith('./contracts/') && !key.includes('*'))
      .map(([, value]) => value)
    expect(declared.length).toBeGreaterThan(0)
    for (const rel of declared) {
      expect(existsSync(join(pkgRoot, rel)), `exports 指向了不存在的 ${rel}`).toBe(true)
    }
  })
})
