#!/usr/bin/env node
// 兼容入口：仓库内 `pnpm agent` 仍可用；独立发布包入口为 packages/evoke-agent/bin/evoke-agent.mjs
import { runCli } from '../../packages/evoke-agent/src/cli.mjs'
import { REPO_ROOT } from '../../packages/evoke-agent/src/core.mjs'

await runCli(process.argv.slice(2), { catalogRoot: REPO_ROOT })
