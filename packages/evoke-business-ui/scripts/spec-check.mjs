#!/usr/bin/env node
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { checkPaths, loadContract, REPO_ROOT } from './spec/lib.mjs'

function defaultNgExamplePaths() {
  // 骨架是给生成方抄的样板，必须一起扫：样板腐化等于约束失效
  const skeletonDir = 'packages/evoke-business-ui/contracts/skeletons'
  const skeletons = existsSync(resolve(REPO_ROOT, skeletonDir)) ? [skeletonDir] : []
  const examplesDir = resolve(REPO_ROOT, 'examples')
  if (!existsSync(examplesDir)) return ['examples/ebui-example-approval/src/pages/app', ...skeletons]
  const found = []
  for (const entry of readdirSync(examplesDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('ebui-example-')) continue
    const rel = `examples/${entry.name}/src/pages/app`
    if (existsSync(resolve(REPO_ROOT, rel))) found.push(rel)
  }
  return [...(found.length ? found.sort() : ['examples/ebui-example-approval/src/pages/app']), ...skeletons]
}

const args = process.argv.slice(2)
const paths = args.length ? args : defaultNgExamplePaths()
const { registry } = loadContract()
const { files, findings } = checkPaths(paths, registry)

const errors = findings.filter((finding) => finding.severity === 'error')
const warnings = findings.filter((finding) => finding.severity === 'warning')

console.log(`[spec:check] 扫描 ${files.length} 个 Vue 文件`)
for (const finding of findings) {
  const level = finding.severity === 'error' ? 'ERROR' : 'WARN'
  console.log(
    `${level} ${finding.file}:${finding.line} [${finding.rule}] ${finding.message}${finding.hint ? `\n      → ${finding.hint}` : ''}`,
  )
}

if (errors.length) {
  console.error(`[spec:check] 失败：${errors.length} 个错误，${warnings.length} 个警告`)
  process.exit(1)
}

console.log(`[spec:check] 通过：${errors.length} 个错误，${warnings.length} 个警告 · ${paths.join(', ')}`)
