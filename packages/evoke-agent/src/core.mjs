/**
 * @wil-works/evoke-agent 编程式入口。
 * 实现按职责拆分在同目录模块中，本文件只做显式 re-export，保持导出集合与行为稳定。
 */
export { REPO_ROOT, MANIFEST_PATH, RECIPE_AUDIT_PATH, RECIPE_STATUSES, readJson, makeDiagnostic } from './shared.mjs'
export { analyzeVueTemplate, checkVueCompile } from './vue.mjs'
export { registryItems, resolveRecipeAsset, hasLocalCatalog, hasInstalledCatalog, discoverLegacyPackages, legacyPackageDiagnostics, discoverPackages, findCatalogRoot, loadCatalog, getRecipeEntry } from './catalog.mjs'
export { searchRecipes, recipeDataShapeKeys, recipeRequiredStates, isRecipeEntryRequired, parsePageDeviations, collectDeviations, dataShapeTextOf, validateRecipeContract, validateChartPackage, validateAllRecipeContracts, auditRecipes, writeRecipeAudit } from './recipes.mjs'
export { validatePlan, createPlan, scaffoldFromPlan } from './plan.mjs'
export { verifyRecipeFiles, validatePlanFile } from './verify.mjs'
export { verifyRuntime, verifyRecipeRuntime, validateRuntimeConfig, loadPlaywrightModule } from './runtime.mjs'
export { adoptExistingPage } from './adopt.mjs'
export { migrateLegacyTokens } from './migrate.mjs'
export { buildManifest, writeManifest, checkManifest } from './manifest.mjs'
