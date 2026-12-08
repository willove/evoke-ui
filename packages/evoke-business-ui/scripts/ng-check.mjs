#!/usr/bin/env node
import { checkPaths, loadContract } from './ng/lib.mjs'

const args = process.argv.slice(2)
const paths = args.length ? args : ['examples/ebui-example-approval/src/pages/ng']
const { registry } = loadContract()
const { files, findings } = checkPaths(paths, registry)

const errors = findings.filter((finding) => finding.severity === 'error')
const warnings = findings.filter((finding) => finding.severity === 'warning')

console.log(`[ng:check] 扫描 ${files.length} 个 Vue 文件`)
for (const finding of findings) {
  const level = finding.severity === 'error' ? 'ERROR' : 'WARN'
  console.log(
    `${level} ${finding.file}:${finding.line} [${finding.rule}] ${finding.message}${finding.hint ? `\n      → ${finding.hint}` : ''}`,
  )
}

if (errors.length) {
  console.error(`[ng:check] 失败：${errors.length} 个错误，${warnings.length} 个警告`)
  process.exit(1)
}

console.log(`[ng:check] 通过：${errors.length} 个错误，${warnings.length} 个警告 · ${paths.join(', ')}`)
