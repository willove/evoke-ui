// ui 站 /old/ 存档构建：首页冻结自批 7 前提交（0.13.1 首页，横幅与旧文案原样），
// 其余页面当前源 + ev-old-theme 类重建（API 零破坏，NG_OLD=1 已证旧观感渲染一致）。
// 冻结点可用环境变量 UI_OLD_INDEX_REF 覆盖（默认 dfd13d3 = 批 7 之前的 index.md）。
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const INDEX = resolve(ROOT, 'docs-web/index.md')
const FROZEN_REF = process.env.UI_OLD_INDEX_REF || 'dfd13d3' // 短 hash，完整 clone 可解析

const current = readFileSync(INDEX, 'utf8')
let restored = false
const restore = () => {
  if (!restored) {
    writeFileSync(INDEX, current)
    restored = true
    console.log('[ui-old] index.md restored')
  }
}
// 信号中断（Ctrl/C kill）也必须恢复——否则残留的冻结首页会带着横幅 HTML 打进下次主站构建
process.on('SIGINT', () => { restore(); process.exit(130) })
process.on('SIGTERM', () => { restore(); process.exit(143) })

const frozen = execFileSync('git', ['-C', ROOT, 'show', `${FROZEN_REF}:docs-web/index.md`], { encoding: 'utf8' })
writeFileSync(INDEX, frozen)
console.log('[ui-old] index.md swapped to frozen homepage (' + FROZEN_REF + ')')
try {
  execFileSync('node', [resolve(ROOT, 'docs-web/node_modules/vitepress/bin/vitepress.js'), 'build', resolve(ROOT, 'docs-web')], {
    stdio: 'inherit',
    env: { ...process.env, UI_DOCS_SITE: 'old' },
    cwd: ROOT,
  })
} finally {
  restore()
}
if (!existsSync(resolve(ROOT, 'docs-web/.vitepress/dist-old/index.html'))) {
  throw new Error('dist-old/index.html missing')
}
console.log('[ui-old] build complete')
