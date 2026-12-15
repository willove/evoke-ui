import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  discoverPackages,
  findCatalogRoot,
  loadCatalog,
  resolveRecipeAsset,
} from '../src/core.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '../../..')
const BIN = resolve(HERE, '../bin/evoke-agent.mjs')

/** 模拟消费方项目：node_modules/@wil-works/<pkg>；specRuntime 控制是否带随包发布的业务校验内核 */
function consumerProject({ specRuntime = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'evoke-agent-consumer-'))
  for (const pkg of ['evoke-charts', 'evoke-business-ui', 'evoke-ui']) {
    const target = join(dir, 'node_modules', '@wil-works', pkg)
    mkdirSync(target, { recursive: true })
    cpSync(join(REPO_ROOT, 'packages', pkg, 'contracts'), join(target, 'contracts'), { recursive: true })
    cpSync(join(REPO_ROOT, 'packages', pkg, 'package.json'), join(target, 'package.json'))
  }
  if (specRuntime) {
    const target = join(dir, 'node_modules', '@wil-works', 'evoke-business-ui')
    cpSync(join(REPO_ROOT, 'packages/evoke-business-ui/scripts/spec'), join(target, 'scripts/spec'), { recursive: true })
    mkdirSync(join(target, 'src/styles'), { recursive: true })
    for (const file of ['variables.css', 'tokens.css']) {
      cpSync(join(REPO_ROOT, 'packages/evoke-business-ui/src/styles', file), join(target, 'src/styles', file))
    }
  }
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'consumer-fixture', private: true, type: 'module' }))
  return dir
}

function runBin(dir, args, cwd = dir) {
  return spawnSync(process.execPath, [BIN, ...args], { cwd, encoding: 'utf8' })
}

const trendTask = {
  intent: '展示近 12 个月营收走势，识别增长拐点',
  dataShape: { labels: 'Array<string>（2026-01 至 2026-12）', series: 'Array<{ name, data }>：营收、成本' },
  content: { chartType: 'line', chartRationale: '连续月度时间序列，选 line' },
}

const listTask = {
  intent: '一屏管理会员，支持状态筛选、批量启用与查看详情',
  dataShape: {
    rows: 'Array<{ id, name, status, statusLabel, owner, dept, balance }>',
    columns: 'Array<{ prop, label }>',
    selection: 'Array<id>',
    currentId: 'string',
    total: 'number',
  },
  states: ['default', 'loading', 'empty', 'error'],
  content: { title: '会员台账' },
}

describe('独立包 @wil-works/evoke-agent：从已安装包的 contracts 发现与执行', () => {
  it('当前仓库仍发现三个带契约的包，新增的 agent 包自身不混入配方', () => {
    const packages = discoverPackages(REPO_ROOT)
    expect(packages.map((pkg) => pkg.id)).toEqual(['business-ui', 'charts', 'ui'])
    expect(packages.every((pkg) => pkg.baseDir && existsSync(pkg.baseDir))).toBe(true)
  })

  it('消费方项目从 node_modules/@wil-works 发现契约，并从子目录向上定位项目根', () => {
    const dir = consumerProject({ specRuntime: true })
    const nested = join(dir, 'src', 'pages', 'members')
    mkdirSync(nested, { recursive: true })
    expect(findCatalogRoot(nested)).toBe(dir)
    const catalog = loadCatalog(dir)
    expect(catalog.mode).toBe('installed')
    expect(catalog.packages.map((pkg) => pkg.id)).toEqual(['business-ui', 'charts', 'ui'])
    expect(catalog.recipes).toHaveLength(32)
    const trend = catalog.recipes.find((entry) => entry.recipe.id === 'trend-panel')
    const skeleton = resolveRecipeAsset(trend.pkg, trend.recipe.skeleton, dir)
    expect(skeleton.replaceAll('\\', '/')).toContain('node_modules/@wil-works/evoke-charts/contracts/skeletons/trend-panel.vue')
    expect(existsSync(skeleton)).toBe(true)
  })

  it('安装场景下 plan → scaffold → verify 闭环通过，骨架从已安装包解析', () => {
    const dir = consumerProject({ specRuntime: true })
    const nested = join(dir, 'src', 'pages')
    mkdirSync(nested, { recursive: true })
    writeFileSync(join(nested, 'task.json'), JSON.stringify(trendTask, null, 2))

    // 在项目子目录运行，验证向上查找项目根 + 输出相对 cwd 解析
    const list = runBin(dir, ['recipes', 'list', '--json'], nested)
    expect(list.status, list.stderr).toBe(0)
    expect(JSON.parse(list.stdout).count).toBe(32)

    const plan = runBin(dir, ['plan', '--recipe', 'trend-panel', '--task', 'task.json', '--out', 'plan.json'], nested)
    expect(plan.status, `${plan.stdout}\n${plan.stderr}`).toBe(0)
    expect(existsSync(join(nested, 'plan.json'))).toBe(true)

    const scaffold = runBin(dir, ['scaffold', '--plan', 'plan.json', '--out', 'TrendPanel.vue', '--json'], nested)
    expect(scaffold.status, `${scaffold.stdout}\n${scaffold.stderr}`).toBe(0)
    const info = JSON.parse(scaffold.stdout)
    expect(info.ok).toBe(true)
    expect(info.skeleton).toContain('trend-panel.vue')
    const page = join(nested, 'TrendPanel.vue')
    expect(readFileSync(page, 'utf8')).toContain('<!-- recipe: trend-panel -->')
    expect(readFileSync(page, 'utf8')).toContain("default: 'line'")

    const verify = runBin(dir, ['verify', 'TrendPanel.vue', '--plan', 'plan.json', '--json'], nested)
    expect(verify.status, `${verify.stdout}\n${verify.stderr}`).toBe(0)
    expect(JSON.parse(verify.stdout).ok).toBe(true)
  })

  it('安装场景业务配方生成与验收：随包校验内核生效，深度规则命中且 summary 完整', () => {
    const dir = consumerProject({ specRuntime: true })
    writeFileSync(join(dir, 'btask.json'), JSON.stringify(listTask, null, 2))
    const plan = runBin(dir, ['plan', '--recipe', 'workspace-list', '--task', 'btask.json', '--out', 'bplan.json'])
    expect(plan.status, plan.stderr).toBe(0)
    const scaffold = runBin(dir, ['scaffold', '--plan', 'bplan.json', '--out', 'MembersPage.vue', '--json'])
    expect(scaffold.status, `${scaffold.stdout}\n${scaffold.stderr}`).toBe(0)
    const memberFile = join(dir, 'MembersPage.vue')
    const verify = runBin(dir, ['verify', 'MembersPage.vue', '--plan', 'bplan.json', '--json'])
    expect(verify.status, `${verify.stdout}\n${verify.stderr}`).toBe(0)
    const report = JSON.parse(verify.stdout)
    expect(report.ok).toBe(true)
    expect(report.summary.errors).toBe(0)
    expect(report.summary.partial).toBe(false)
    expect(report.summary.deepRules).toBe('full')
    expect(report.diagnostics.some((item) => item.rule === 'business-spec-unavailable')).toBe(false)

    // 仅安装 npm 包（不依赖仓库源码）也能报出组件级深度规则
    const source = readFileSync(memberFile, 'utf8')
    const broken = source
      .replace('<template>', '<template>\n  <input type="text" />')
      .replace('<style scoped>', '<style scoped>\n.zz-off { padding: 18px; max-width: 960px; color: #ff0000; }')
    writeFileSync(join(dir, 'BrokenDeep.vue'), broken)
    const bad = runBin(dir, ['verify', 'BrokenDeep.vue', '--plan', 'bplan.json', '--json'])
    expect(bad.status).toBe(1)
    const badReport = JSON.parse(bad.stdout)
    const rules = new Set(badReport.diagnostics.map((item) => item.rule))
    expect(rules.has('raw-control')).toBe(true)
    expect(rules.has('off-scale')).toBe(true)
    expect(rules.has('hardcoded-color')).toBe(true)
    expect(rules.has('private-max-width')).toBe(true)
    expect(badReport.summary.partial).toBe(false)

    // 缺少必需结构组件仍被通用规则拦截
    writeFileSync(join(dir, 'Broken.vue'), '<template>\n  <!-- recipe: workspace-list -->\n  <div>只有壳</div>\n</template>')
    const badStructure = runBin(dir, ['verify', 'Broken.vue', '--json'])
    expect(badStructure.status).toBe(1)
    expect(JSON.parse(badStructure.stdout).diagnostics.some((item) => item.rule === 'recipe-structure')).toBe(true)
  })

  it('缺随包校验内核时降级为通用校验：summary.partial=true 并保留 warning，无 plan 时标明范围', () => {
    const dir = consumerProject({ specRuntime: false })
    writeFileSync(join(dir, 'btask.json'), JSON.stringify(listTask, null, 2))
    const plan = runBin(dir, ['plan', '--recipe', 'workspace-list', '--task', 'btask.json', '--out', 'bplan.json'])
    expect(plan.status, plan.stderr).toBe(0)
    const scaffold = runBin(dir, ['scaffold', '--plan', 'bplan.json', '--out', 'MembersPage.vue', '--json'])
    expect(scaffold.status, `${scaffold.stdout}\n${scaffold.stderr}`).toBe(0)

    const verify = runBin(dir, ['verify', 'MembersPage.vue', '--json'])
    expect(verify.status, `${verify.stdout}\n${verify.stderr}`).toBe(0)
    const report = JSON.parse(verify.stdout)
    expect(report.ok).toBe(true)
    expect(report.summary.errors).toBe(0)
    expect(report.summary.partial).toBe(true)
    expect(report.summary.deepRules).toBe('degraded')
    expect(report.summary.scope).toBe('page-only')
    expect(report.summary.unchecked).toEqual(expect.arrayContaining(['dataShape', 'states', 'structureOrder']))
    const warning = report.diagnostics.find((item) => item.rule === 'business-spec-unavailable')
    expect(warning).toBeTruthy()
    expect(warning.severity).toBe('warning')
    expect(warning.message).toContain('跳过组件级静态规则')
  })

  it('旧版 business-ui（缺 contracts/agent.json）被识别并给出升级提示与迁移入口', () => {
    const dir = mkdtempSync(join(tmpdir(), 'evoke-agent-legacy-'))
    const oldPkg = join(dir, 'node_modules', '@wil-works', 'evoke-business-ui')
    mkdirSync(oldPkg, { recursive: true })
    writeFileSync(join(oldPkg, 'package.json'), JSON.stringify({ name: '@wil-works/evoke-business-ui', version: '1.3.1', type: 'module' }))
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'legacy-fixture', private: true, type: 'module' }))
    const list = runBin(dir, ['recipes', 'list', '--json'])
    expect(list.status, list.stderr).toBe(0)
    const listReport = JSON.parse(list.stdout)
    const warning = listReport.diagnostics?.find((item) => item.rule === 'legacy-package')
    expect(warning).toBeTruthy()
    expect(warning.message).toContain('1.3.1')
    expect(warning.message).toContain('≥2.2.0')
    expect(warning.fix).toContain('migrate-tokens')

    writeFileSync(join(dir, 'Legacy.vue'), '<template><div class="eb-ng-card" /></template>\n<style scoped>\n.x { color: var(--eb-ng-text); }\n</style>')
    const verify = runBin(dir, ['verify', 'Legacy.vue', '--json'])
    expect(verify.status).toBe(1)
    const verifyReport = JSON.parse(verify.stdout)
    expect(verifyReport.diagnostics.some((item) => item.rule === 'legacy-package')).toBe(true)

    const migrate = runBin(dir, ['migrate-tokens', 'Legacy.vue', '--write', '--json'])
    expect(migrate.status, migrate.stderr).toBe(0)
    const migrateReport = JSON.parse(migrate.stdout)
    expect(migrateReport.replacements).toBe(2)
    const migrated = readFileSync(join(dir, 'Legacy.vue'), 'utf8')
    expect(migrated).toContain('class="eb-card"')
    expect(migrated).toContain('var(--eb-text)')
  })

  it('EVOKE_AGENT_ROOT 指向源码仓时，诊断文件路径仍相对被检项目 cwd', () => {
    const dir = mkdtempSync(join(tmpdir(), 'evoke-agent-root-'))
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'root-fixture', private: true, type: 'module' }))
    writeFileSync(join(dir, 'Broken.vue'), '<template>\n  <!-- recipe: workspace-list -->\n  <div>只有壳</div>\n</template>')
    const result = spawnSync(process.execPath, [BIN, 'verify', 'Broken.vue', '--json'], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, EVOKE_AGENT_ROOT: REPO_ROOT },
    })
    expect(result.status).toBe(1)
    const report = JSON.parse(result.stdout)
    expect(report.diagnostics.some((item) => item.file === 'Broken.vue')).toBe(true)
    expect(report.diagnostics.every((item) => !item.file || !item.file.startsWith('..'))).toBe(true)
  })
})
