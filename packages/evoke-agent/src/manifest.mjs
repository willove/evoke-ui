/**
 * 机器可读总清单的构建、写入与同步检查。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { MANIFEST_PATH } from './shared.mjs'
import { registryItems } from './catalog.mjs'
import { recipeDataShapeKeys, recipeRequiredStates } from './recipes.mjs'

export function buildManifest(catalog) {
  const packages = [...catalog.packages]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((pkg) => ({
      id: pkg.id,
      title: pkg.title,
      package: pkg.packageName,
      kind: pkg.kind,
      contractsDir: pkg.contractsDir,
      registry: pkg.descriptor.registry || null,
      selection: pkg.descriptor.selection || null,
      counts: {
        registryItems: registryItems(pkg).length,
        recipes: pkg.recipes.length,
        selectionGroups: pkg.selection?.groups?.length ?? 0,
      },
      recipes: [...pkg.recipes]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((recipe) => ({
          id: recipe.id,
          version: recipe.version,
          updatedAt: recipe.updatedAt || null,
          title: recipe.title,
          status: recipe.status,
          ...(recipe.replacedBy ? { replacedBy: recipe.replacedBy } : {}),
          intent: recipe.intent,
          primaryTask: recipe.primaryTask,
          components: (recipe.components || []).map((item) => item.id),
          states: recipeRequiredStates(recipe),
          dataShape: recipeDataShapeKeys(recipe),
          skeleton: recipe.skeleton || null,
        })),
    }))
  return {
    schemaVersion: 1,
    generator: 'tools/agent/cli.mjs',
    packages,
  }
}

export function writeManifest(catalog, { root = catalog.root } = {}) {
  const file = resolve(root, MANIFEST_PATH)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(buildManifest(catalog), null, 2)}\n`)
  return file
}

export function checkManifest(catalog, { root = catalog.root } = {}) {
  const file = resolve(root, MANIFEST_PATH)
  const expected = `${JSON.stringify(buildManifest(catalog), null, 2)}\n`
  if (!existsSync(file)) {
    return { ok: false, message: `manifest 缺失：${MANIFEST_PATH}`, fix: '运行 evoke-agent manifest --write（仓库内为 pnpm agent:manifest）生成' }
  }
  const actual = readFileSync(file, 'utf8')
  if (actual !== expected) {
    return { ok: false, message: `manifest 已漂移：${MANIFEST_PATH}`, fix: '运行 pnpm agent:manifest 重新生成并提交，不要手改 generated 文件' }
  }
  return { ok: true, message: `manifest 同步：${MANIFEST_PATH}` }
}
