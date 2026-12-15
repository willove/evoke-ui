#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  buildClassOwnersData,
  loadContract,
  renderRecipeMarkdown,
  renderRegistryMarkdown,
  renderSelectionMarkdown,
  REPO_ROOT,
  validateContract,
} from './spec/lib.mjs'

const writeDocs = process.argv.includes('--write-docs')
const checkDocs = process.argv.includes('--check-docs')
const contract = loadContract()
const { errors, stats } = validateContract(contract)

const outputDir = join(REPO_ROOT, 'docs/specs/generated')
const classOwnersFile = join(REPO_ROOT, 'packages/evoke-business-ui/contracts/class-owners.json')
const classOwnersContent = `${JSON.stringify(buildClassOwnersData(), null, 2)}\n`
const expectedDocs = new Map([
  [join(outputDir, 'components.md'), renderRegistryMarkdown(contract.registry)],
  ...contract.recipes.map((recipe) => [
    join(outputDir, `${recipe.id}.md`),
    renderRecipeMarkdown(recipe, contract.registry),
  ]),
  ...(contract.selection
    ? [
        [join(outputDir, 'selection.md'), renderSelectionMarkdown(contract.selection, contract.registry)],
        [
          join(REPO_ROOT, 'docs/guide/selection.md'),
          renderSelectionMarkdown(contract.selection, contract.registry),
        ],
      ]
    : []),
])

if (checkDocs) {
  for (const [file, expected] of expectedDocs) {
    if (!existsSync(file)) {
      errors.push(`生成文档缺失：${file}（运行 pnpm spec:docs）`)
    } else if (readFileSync(file, 'utf8') !== expected) {
      errors.push(`生成文档已漂移：${file}（运行 pnpm spec:docs）`)
    }
  }
  if (!existsSync(classOwnersFile)) {
    errors.push(`类名归属表缺失：${classOwnersFile}（运行 pnpm spec:docs）`)
  } else if (readFileSync(classOwnersFile, 'utf8') !== classOwnersContent) {
    errors.push(`类名归属表已漂移：${classOwnersFile}（运行 pnpm spec:docs）`)
  }
}

if (errors.length) {
  console.error(`[spec:contract] 失败，共 ${errors.length} 处：`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(
  `[spec:contract] 通过：组件 ${stats.components} 个，配方 ${stats.recipes} 个，令牌 ${stats.tokens} 个`,
)

if (writeDocs) {
  mkdirSync(outputDir, { recursive: true })
  for (const [file, content] of expectedDocs) writeFileSync(file, content)
  writeFileSync(classOwnersFile, classOwnersContent)
  console.log(`[spec:contract] 已生成文档：${outputDir}`)
}
