/**
 * 契约包发现、安装态解析与配方资产定位。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { REPO_ROOT, readJson, makeDiagnostic } from './shared.mjs'

export function registryItems(pkg) {
  return pkg.registry?.components ?? pkg.registry?.types ?? []
}

/** 配方资产（skeleton 等）在仓库里写作 `packages/<dir>/contracts/...`；消费方安装场景映射到包真实目录 */
export function resolveRecipeAsset(pkg, rel, root = REPO_ROOT) {
  if (!rel) return ''
  const baseDir = pkg?.baseDir
  if (baseDir) {
    const idx = String(rel).indexOf('/contracts/')
    if (idx >= 0) return join(baseDir, String(rel).slice(idx + 1))
    if (String(rel).startsWith('contracts/')) return join(baseDir, String(rel))
  }
  return resolve(root, rel)
}

function readPackageCatalog(pkgDir, root) {
  const contractsDir = join(pkgDir, 'contracts')
  const descriptorFile = join(contractsDir, 'agent.json')
  if (!existsSync(descriptorFile)) return null
  const descriptor = readJson(descriptorFile)
  const registryFile = descriptor.registry ? join(contractsDir, descriptor.registry) : null
  const registry = registryFile && existsSync(registryFile) ? readJson(registryFile) : null
  const selectionFile = descriptor.selection ? join(contractsDir, descriptor.selection) : null
  const selection = selectionFile && existsSync(selectionFile) ? readJson(selectionFile) : null
  const recipesDir = join(contractsDir, descriptor.recipesDir || 'recipes')
  const recipes = existsSync(recipesDir)
    ? readdirSync(recipesDir)
        .filter((name) => name.endsWith('.json'))
        .sort()
        .map((name) => readJson(join(recipesDir, name)))
    : []
  return {
    id: descriptor.id,
    title: descriptor.title || descriptor.id,
    packageName: descriptor.package || '',
    kind: descriptor.kind || 'components',
    descriptor,
    // 仓库工作区与外部 node_modules 两种位置都保留真实绝对目录，骨架 / 校验内核按它解析
    baseDir: pkgDir,
    dir: relative(root, pkgDir),
    contractsDir: relative(root, contractsDir),
    registry,
    selection,
    recipes,
  }
}

export function hasLocalCatalog(root) {
  const packagesRoot = join(root, 'packages')
  if (!existsSync(packagesRoot)) return false
  return readdirSync(packagesRoot, { withFileTypes: true }).some((entry) =>
    entry.isDirectory() && existsSync(join(packagesRoot, entry.name, 'contracts', 'agent.json'))
  )
}

export function hasInstalledCatalog(root) {
  const scopeRoot = join(root, 'node_modules', '@wil-works')
  if (!existsSync(scopeRoot)) return false
  return readdirSync(scopeRoot).some((name) =>
    existsSync(join(scopeRoot, name, 'contracts', 'agent.json')) || existsSync(join(scopeRoot, name, 'package.json')),
  )
}

const CONTRACT_PACKAGE_VERSIONS = {
  '@wil-works/evoke-business-ui': { id: 'business-ui', minVersion: '2.2.0' },
  '@wil-works/evoke-charts': { id: 'charts', minVersion: '2.6.0' },
  '@wil-works/evoke-ui': { id: 'ui', minVersion: '1.2.0' },
}

function compareSemver(left, right) {
  const parse = (value) => String(value).replace(/^v/, '').split(/[.-]/).slice(0, 3).map((part) => Number(part) || 0)
  const a = parse(left)
  const b = parse(right)
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

export function discoverLegacyPackages(root = REPO_ROOT) {
  const scopeRoot = join(root, 'node_modules', '@wil-works')
  if (!existsSync(scopeRoot)) return []
  const legacy = []
  for (const [packageName, info] of Object.entries(CONTRACT_PACKAGE_VERSIONS)) {
    const pkgDir = join(scopeRoot, packageName.replace('@wil-works/', ''))
    if (!existsSync(pkgDir)) continue
    const descriptor = join(pkgDir, 'contracts', 'agent.json')
    let version = ''
    try {
      version = readJson(join(pkgDir, 'package.json')).version || ''
    } catch { /* 旧包可能没有 package.json（本地夹具）时按有契约跳过 */ }
    if (existsSync(descriptor) && (!version || compareSemver(version, info.minVersion) >= 0)) continue
    if (existsSync(descriptor) && !version) continue
    legacy.push({
      name: packageName,
      packageId: info.id,
      version: version || '(未知)',
      minVersion: info.minVersion,
      reason: !existsSync(descriptor) ? 'missing-contracts' : 'outdated',
    })
  }
  return legacy
}

export function legacyPackageDiagnostics(catalog) {
  return (catalog?.legacyPackages || []).map((item) => makeDiagnostic({
    severity: 'warning',
    rule: 'legacy-package',
    message: item.reason === 'missing-contracts'
      ? `已安装的 ${item.name}@${item.version} 缺少 contracts/agent.json，无法读取 Agent 配方契约（需升级到 ≥${item.minVersion}）`
      : `已安装的 ${item.name}@${item.version} 低于配方契约要求（需升级到 ≥${item.minVersion}）`,
    expected: `${item.name} ≥ ${item.minVersion}`,
    actual: `${item.name}@${item.version}`,
    fix: `运行 pnpm add -D ${item.name}@^${item.minVersion} @wil-works/evoke-agent@latest；旧 --eb-ng-* / eb-ng-* 命名可用 evoke-agent migrate-tokens <路径> --write 迁移`,
  }))
}

/**
 * 发现契约包：优先当前项目 `packages/*`（monorepo），其次 `node_modules/@wil-works/*`（消费方安装场景）。
 * 同 id 只收一份，避免 monorepo 里本地包与 workspace 链接重复。
 */
export function discoverPackages(root = REPO_ROOT) {
  const packages = []
  const seen = new Set()
  const pushDir = (pkgDir) => {
    const pkg = readPackageCatalog(pkgDir, root)
    if (!pkg || seen.has(pkg.id)) return
    seen.add(pkg.id)
    packages.push(pkg)
  }
  const packagesRoot = join(root, 'packages')
  if (existsSync(packagesRoot)) {
    for (const entry of readdirSync(packagesRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) pushDir(join(packagesRoot, entry.name))
    }
  }
  const scopeRoot = join(root, 'node_modules', '@wil-works')
  if (existsSync(scopeRoot)) {
    for (const name of readdirSync(scopeRoot).sort((a, b) => a.localeCompare(b))) {
      pushDir(join(scopeRoot, name))
    }
  }
  return packages
}

/** 从项目目录逐级向上寻找契约来源（项目根 / 子目录直接运行 CLI 均可）。找不到时回退原目录便于输出诊断。 */
export function findCatalogRoot(start = process.cwd()) {
  let dir = resolve(start)
  while (true) {
    if (hasLocalCatalog(dir) || hasInstalledCatalog(dir)) return dir
    const parent = dirname(dir)
    if (parent === dir) return resolve(start)
    dir = parent
  }
}

export function loadCatalog(root = findCatalogRoot()) {
  const packages = discoverPackages(root)
  const recipes = []
  const seen = new Map()
  for (const pkg of packages) {
    for (const recipe of pkg.recipes) {
      recipes.push({ recipe, pkg })
      if (seen.has(recipe.id)) {
        seen.get(recipe.id).push(pkg.id)
      } else {
        seen.set(recipe.id, [pkg.id])
      }
    }
  }
  return {
    root,
    mode: hasLocalCatalog(root) ? 'workspace' : 'installed',
    packages,
    recipes,
    duplicateRecipeIds: [...seen.entries()].filter(([, ids]) => ids.length > 1),
    legacyPackages: discoverLegacyPackages(root),
  }
}

export function getRecipeEntry(catalog, id) {
  return catalog.recipes.find((entry) => entry.recipe.id === id) || null
}

function componentTagCandidates(componentId, pkg) {
  const mapped = pkg.descriptor?.tagMap?.[componentId]
  if (Array.isArray(mapped) && mapped.length) return mapped
  const item = registryItems(pkg).find((entry) => entry.id === componentId || entry.name === componentId)
  if (!item) return []
  const name = item.name || componentId
  const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  return [...new Set([name, kebab, componentId])].filter(Boolean)
}

export { componentTagCandidates }
