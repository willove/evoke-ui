import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as core from '../src/core.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const src = resolve(here, '../src')
const read = (name) => readFileSync(resolve(src, name), 'utf8')

const PUBLIC_EXPORTS = [
  'MANIFEST_PATH',
  'RECIPE_AUDIT_PATH',
  'RECIPE_STATUSES',
  'REPO_ROOT',
  'adoptExistingPage',
  'analyzeVueTemplate',
  'auditRecipes',
  'buildManifest',
  'checkManifest',
  'checkVueCompile',
  'collectDeviations',
  'createPlan',
  'dataShapeTextOf',
  'discoverLegacyPackages',
  'discoverPackages',
  'findCatalogRoot',
  'getRecipeEntry',
  'hasInstalledCatalog',
  'hasLocalCatalog',
  'isRecipeEntryRequired',
  'legacyPackageDiagnostics',
  'loadCatalog',
  'loadPlaywrightModule',
  'makeDiagnostic',
  'migrateLegacyTokens',
  'parsePageDeviations',
  'readJson',
  'recipeDataShapeKeys',
  'recipeRequiredStates',
  'registryItems',
  'resolveRecipeAsset',
  'scaffoldFromPlan',
  'searchRecipes',
  'validateAllRecipeContracts',
  'validateChartPackage',
  'validatePlan',
  'validatePlanFile',
  'validateRecipeContract',
  'validateRuntimeConfig',
  'verifyRecipeFiles',
  'verifyRecipeRuntime',
  'verifyRuntime',
  'writeManifest',
  'writeRecipeAudit',
]

describe('Agent 核心拆分后的公开入口', () => {
  it('core.mjs 只做显式 re-export，不夹带实现', () => {
    const facade = read('core.mjs')
    expect(facade).not.toMatch(/^(?:export\s+)?(?:async\s+)?function\s/m)
    expect(facade).not.toMatch(/^(?:export\s+)?(?:const|let|var)\s/m)
    for (const line of facade.split('\n').filter((item) => item.startsWith('export '))) {
      expect(line).toMatch(/^export \{ [^}]+ \} from '\.\/[a-z]+\.mjs'$/)
    }
  })

  it('编程式导出集合与拆分前一致（44 个，无漏导、无内部函数外泄）', () => {
    expect(Object.keys(core).sort()).toEqual([...PUBLIC_EXPORTS].sort())
    expect(PUBLIC_EXPORTS).toHaveLength(44)
  })

  it('各职责模块独立存在，不把实现重新塞回 core', () => {
    for (const file of ['shared', 'vue', 'catalog', 'recipes', 'plan', 'structure', 'verify', 'runtime', 'adopt', 'migrate', 'manifest']) {
      const source = read(`${file}.mjs`)
      expect(source.length, `${file}.mjs 不应为空壳`).toBeGreaterThan(200)
    }
    expect(read('structure.mjs')).toMatch(/export \{ evaluateRequiredStructure \}/)
  })
})
