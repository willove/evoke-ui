import { expect, test } from '@playwright/test'
import { loadCatalog, verifyRecipeRuntime, REPO_ROOT } from '../packages/evoke-agent/src/core.mjs'
import { resolve } from 'node:path'

const BASE_URL = process.env.AGENT_RUNTIME_BASE_URL || 'http://127.0.0.1:4176'
const ARTIFACTS_DIR = resolve(REPO_ROOT, process.env.AGENT_RUNTIME_ARTIFACTS || 'artifacts/agent-runtime')
const catalog = loadCatalog(REPO_ROOT)
const RECIPE_IDS = catalog.recipes.map(({ recipe }) => recipe.id).sort()

const formatFailures = (diagnostics) => diagnostics
  .filter((item) => item.severity === 'error')
  .slice(0, 6)
  .map((item) => `${item.scenario || ''} ${item.rule}: ${item.message} (actual: ${item.actual})`)
  .join('\n')

test.describe('32 配方真实浏览器验收', () => {
  test('配方清单为 32 个且全部声明 verification.runtime', () => {
    expect(RECIPE_IDS).toHaveLength(32)
    for (const id of RECIPE_IDS) {
      const entry = catalog.recipes.find(({ recipe }) => recipe.id === id)
      expect(entry.recipe.verification?.runtime, `${id} 缺少 verification.runtime`).toBeTruthy()
    }
  })

  for (const id of RECIPE_IDS) {
    test(`${id}：声明状态、主题、视口与受控交互全部通过`, async () => {
      const report = await verifyRecipeRuntime(catalog, id, {
        baseUrl: BASE_URL,
        requireComplete: true,
        cwd: REPO_ROOT,
        artifactsDir: ARTIFACTS_DIR,
      })
      expect(report.ok, formatFailures(report.diagnostics)).toBe(true)
      expect(report.summary.runtime).toBe('passed')
      expect(report.summary.complete).toBe(true)
      expect(report.summary.unchecked).toEqual([])
      expect(report.summary.cases.failed).toBe(0)
      expect(report.summary.cases.planned).toBeGreaterThan(0)
    })
  }
})
