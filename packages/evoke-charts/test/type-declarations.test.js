// 类型声明守卫：生成的 d.ts 必须让严格 TS 项目按文档引入零报错，
// 且 options.type 字面量联合拒绝未知图型（防 d.ts 回退成 any/缺失）。
import { describe, it, expect } from 'vitest'
import { spawnSync, execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs'
import { resolve, join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const here = dirname(fileURLToPath(import.meta.url))
const pkgDir = resolve(here, '..')
const repoRoot = resolve(pkgRoot(pkgDir), '..')
// tsc 用 Node 直接跑 JS 入口，不经 node_modules/.bin 垫片——CI 的 pnpm 隔离布局
// 不保证根 .bin 里有 tsc（typescript 是业务包的 devDep），按解析链回退查找
function resolveTscJs() {
  const bases = [
    resolve(repoRoot, 'package.json'),
    resolve(pkgDir, '../evoke-business-ui/package.json'),
    resolve(pkgDir, 'package.json'),
  ]
  for (const base of bases) {
    try {
      return createRequire(base).resolve('typescript/bin/tsc')
    } catch {
      /* 下一档回退 */
    }
  }
  throw new Error('typescript 不可解析（tsc 守卫无法运行）')
}

function pkgRoot(p) {
  return resolve(p, '..')
}

const GOOD = [
  "import { EvChart, validateOptions } from '@wil-works/evoke-charts'",
  "import type { EvChartOptions } from '@wil-works/evoke-charts'",
  'const opts: EvChartOptions = {',
  "  type: 'bar',",
  "  labels: ['A', 'B'],",
  "  series: [{ name: 'S', data: [1, 2] }],",
  '}',
  'validateOptions(opts)',
  'export const C = EvChart',
].join('\n')

const BAD = [
  "import type { EvChartOptions } from '@wil-works/evoke-charts'",
  'const bad: EvChartOptions = { type: \'nope\' }',
].join('\n')

function fixture(extra) {
  const dir = mkdtempSync(join(tmpdir(), 'evc-types-'))
  mkdirSync(join(dir, 'node_modules/@wil-works'), { recursive: true })
  symlinkSync(pkgDir, join(dir, 'node_modules/@wil-works/evoke-charts'), 'dir')
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        noEmit: true,
        module: 'esnext',
        moduleResolution: 'bundler',
        target: 'es2020',
        lib: ['es2020', 'dom'],
        skipLibCheck: false,
      },
      include: ['src'],
    }),
  )
  mkdirSync(join(dir, 'src'), { recursive: true })
  writeFileSync(join(dir, 'src/good.ts'), GOOD)
  if (extra) writeFileSync(join(dir, 'src/bad.ts'), extra)
  return dir
}

describe('类型声明（d.ts）守卫', () => {
  // tsc 冷跑在 CI 慢机上会超默认 5s（v2 推送 CI 实锤），显式放宽
  it('严格 tsc：按文档引入零报错', () => {
    execFileSync(process.execPath, [resolve(pkgDir, 'scripts/generate-types.mjs')])
    const dir = fixture()
    const r = spawnSync(process.execPath, [resolveTscJs(), '--noEmit', '-p', dir], { encoding: 'utf8' })
    expect(r.status, `tsc 应零报错，实际:\n${r.stdout}${r.stderr}`).toBe(0)
    rmSync(dir, { recursive: true, force: true })
  }, 120_000)

  it('options.type 字面量联合拒绝未知图型', () => {
    execFileSync(process.execPath, [resolve(pkgDir, 'scripts/generate-types.mjs')])
    const dir = fixture(BAD)
    const r = spawnSync(process.execPath, [resolveTscJs(), '--noEmit', '-p', dir], { encoding: 'utf8' })
    expect(r.status, '坏用例应编译失败').not.toBe(0)
    expect(`${r.stdout}${r.stderr}`).toContain('nope')
    rmSync(dir, { recursive: true, force: true })
  }, 120_000)
})
