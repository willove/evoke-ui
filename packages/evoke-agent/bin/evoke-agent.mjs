#!/usr/bin/env node
import { resolve } from 'node:path'
import { runCli } from '../src/cli.mjs'
import { findCatalogRoot } from '../src/core.mjs'

// 允许 --root <项目目录> 覆盖自动向上查找；其余参数原样交给命令解析
const argv = process.argv.slice(2)
let rootFlag = null
const rest = []
for (let i = 0; i < argv.length; i += 1) {
  if (argv[i] === '--root') {
    rootFlag = argv[i + 1]
    i += 1
  } else if (argv[i].startsWith('--root=')) {
    rootFlag = argv[i].slice('--root='.length)
  } else {
    rest.push(argv[i])
  }
}
const catalogRoot = rootFlag ? resolve(rootFlag) : findCatalogRoot(process.env.EVOKE_AGENT_ROOT || process.cwd())
await runCli(rest, { catalogRoot })
