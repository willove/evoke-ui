#!/usr/bin/env node
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  auditRecipes,
  checkManifest,
  createPlan,
  getRecipeEntry,
  loadCatalog,
  readJson,
  RECIPE_AUDIT_PATH,
  scaffoldFromPlan,
  searchRecipes,
  validateAllRecipeContracts,
  validatePlanFile,
  verifyRecipeFiles,
  writeManifest,
  writeRecipeAudit,
  findCatalogRoot,
} from './core.mjs'

let WORKDIR = process.cwd()

function parseArgs(argv) {
  const positionals = []
  const flags = {}
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (!arg.startsWith('--')) {
      positionals.push(arg)
      continue
    }
    const key = arg.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) {
      flags[key] = true
    } else {
      flags[key] = next
      i += 1
    }
  }
  return { positionals, flags }
}

function printDiagnostics(diagnostics) {
  for (const item of diagnostics) {
    const level = item.severity === 'error' ? 'ERROR' : 'WARN'
    const where = item.file ? ` ${item.file}${item.line ? `:${item.line}` : ''}` : ''
    console.log(`${level} [${item.rule}]${where} ${item.message}`)
    if (item.fix) console.log(`      → ${item.fix}`)
  }
}

const EXIT = Symbol('evoke-agent-exit')
function emit(payload, { json = false, human }) {
  if (json) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`)
  } else {
    human(payload)
  }
  process.exitCode = payload.ok === false ? 1 : 0
  throw EXIT
}

function cmdRecipes(catalog, { positionals, flags }) {
  const sub = positionals[0] || 'list'
  if (sub === 'verify') {
    const report = validateAllRecipeContracts(catalog)
    emit(report, {
      json: flags.json,
      human: (r) => {
        if (r.ok) console.log(`✓ 配方契约检查通过：${r.summary.recipes} 个配方 / ${r.summary.packages} 个包`)
        else console.error(`✗ 配方契约检查失败：${r.summary.errors} 个错误`)
        printDiagnostics(r.diagnostics)
      },
    })
  }
  if (sub === 'audit') {
    const maxAgeDays = flags['max-age'] !== undefined ? Number(flags['max-age']) : 180
    if (!Number.isFinite(maxAgeDays) || maxAgeDays <= 0) {
      console.error('--max-age 必须是正数（天）')
      process.exit(2)
    }
    const now = flags.now ? new Date(flags.now) : new Date()
    if (Number.isNaN(now.getTime())) {
      console.error('--now 必须是可解析的日期')
      process.exit(2)
    }
    const report = auditRecipes(catalog, { maxAgeDays, now })
    if (flags.write) writeRecipeAudit(report, { root: catalog.root })
    emit(report, {
      json: flags.json,
      human: (r) => {
        const header = r.ok
          ? `✓ 配方治理审计完成：${r.summary.recipes} 个配方 · ${r.summary.warnings} 条告警`
          : `✗ 配方治理审计失败：${r.summary.errors} 个错误 · ${r.summary.warnings} 条告警`
        if (r.ok) console.log(header)
        else console.error(header)
        console.log(`  陈旧(>${r.thresholds.maxAgeDays}天): ${r.summary.stale} · 废弃: ${r.summary.deprecated} · 缺骨架: ${r.summary.missingSkeleton}`)
        for (const item of r.coverage) {
          const recipePct = Math.round((item.recipeCoverageRatio ?? item.coverageRatio) * 100)
          console.log(`  覆盖 ${item.package}: 配方直接覆盖 ${item.coveredByRecipes}/${item.registryItems} (${recipePct}%)` + (item.covered !== undefined ? `，含选型合计 ${item.covered}/${item.registryItems} (${Math.round(item.coverageRatio * 100)}%)` : ''))
        }
        printDiagnostics(r.diagnostics)
        if (flags.write) console.log(`  报告已写入：${RECIPE_AUDIT_PATH}`)
      },
    })
  }
  if (sub === 'show') {
    const id = positionals[1] || flags.id
    if (!id) {
      console.error('用法: evoke recipes show <配方 id> [--json]')
      process.exit(2)
    }
    const entry = getRecipeEntry(catalog, id)
    if (!entry) {
      emit({ ok: false, diagnostics: [{ severity: 'error', rule: 'recipe-missing', message: `未找到配方：${id}`, fix: '运行 evoke recipes list' }] }, {
        json: flags.json,
        human: () => {
          console.error(`未找到配方：${id}`)
          console.error('运行 evoke-agent recipes list 查看可用配方')
        },
      })
    }
    const { recipe, pkg } = entry
    emit({ ok: true, package: pkg.id, recipe }, {
      json: flags.json,
      human: () => {
        console.log(`${recipe.id}@${recipe.version} · ${recipe.title}  [${pkg.id}]`)
        console.log(`状态：${recipe.status} · 复核于 ${recipe.updatedAt || '(未记录)'}${recipe.replacedBy ? ` · 替代：${recipe.replacedBy}` : ''}`)
        console.log(`意图：${recipe.intent}`)
        console.log(`主任务：${recipe.primaryTask}`)
        console.log(`状态：${(recipe.stateMatrix || []).map((s) => s.state).join(' / ')}`)
        console.log(`数据形态：${Object.keys(recipe.dataShape || {}).join(' / ')}`)
        console.log(`组件：${(recipe.components || []).map((c) => `${c.id}(${c.role || ''})`).join('、')}`)
        console.log(`骨架：${recipe.skeleton || '(无)'}`)
        if (recipe.chartSelection) {
          console.log(`图型：${(recipe.chartSelection.allowedTypes || []).join(' / ')}（默认 ${recipe.chartSelection.defaultType || '—'}）`)
        }
        console.log(`禁止：${(recipe.forbidden || []).join('；')}`)
        console.log(`验收项：`)
        for (const item of recipe.acceptance || []) console.log(`  - ${item}`)
      },
    })
  }
  if (sub === 'list') {
    const query = flags.intent || flags.q || ''
    const includeDeprecated = Boolean(flags.all)
    const entries = searchRecipes(catalog, query, { includeDeprecated })
    const filtered = flags.package ? entries.filter((entry) => entry.pkg.id === flags.package) : entries
    emit({ ok: true, count: filtered.length, recipes: filtered.map((entry) => ({ package: entry.pkg.id, recipe: entry.recipe, ...(entry.matched ? { matched: entry.matched } : {}) })) }, {
      json: flags.json,
      human: (r) => {
        if (!r.count) console.log('没有匹配配方；可用 evoke-agent recipes list 查看全部')
        for (const item of r.recipes) {
          console.log(`${item.recipe.id}@${item.recipe.version}  [${item.package}]  ${item.recipe.title}${item.recipe.status === 'deprecated' ? '（已废弃）' : ''}`)
          console.log(`  ${item.recipe.intent}`)
        }
      },
    })
  }
  console.error(`未知子命令 recipes ${sub}`)
  process.exit(2)
}

async function cmdPlan(catalog, { flags }) {
  if (!flags.recipe) {
    console.error('用法: evoke plan --recipe <配方 id> --task <task.json> [--out plan.json] [--json]')
    process.exit(2)
  }
  if (!flags.task) {
    console.error('缺少 --task <task.json>：计划必须包含任务意图、数据形态与状态覆盖')
    process.exit(2)
  }
  const taskFile = resolve(WORKDIR, flags.task)
  if (!existsSync(taskFile)) {
    console.error(`task 文件不存在：${flags.task}`)
    process.exit(2)
  }
  let task
  try {
    task = readJson(taskFile)
  } catch (error) {
    console.error(`task 文件不是合法 JSON：${error.message}`)
    process.exit(2)
  }
  const result = createPlan(catalog, flags.recipe, task, { taskFile })
  if (!result.ok) {
    emit({ ok: false, diagnostics: result.diagnostics }, {
      json: flags.json,
      human: () => {
        console.error('✗ 计划校验失败：')
        printDiagnostics(result.diagnostics)
      },
    })
  }
  if (flags.out) {
    const outFile = resolve(WORKDIR, flags.out)
    const { mkdirSync, writeFileSync } = await import('node:fs')
    const { dirname } = await import('node:path')
    mkdirSync(dirname(outFile), { recursive: true })
    writeFileSync(outFile, `${JSON.stringify(result.plan, null, 2)}\n`)
  }
  emit({ ok: true, plan: result.plan, out: flags.out ? flags.out : undefined }, {
    json: flags.json || !flags.out,
    human: () => {
      console.log(`✓ 计划已生成：${flags.out}`)
      console.log(`  配方：${result.plan.recipe}@${result.plan.recipeVersion}`)
      console.log(`  状态：${result.plan.task.states.join(' / ')}`)
      console.log(`  下一步：evoke-agent scaffold --plan ${flags.out} --out <页面.vue>`)
    },
  })
}

async function cmdScaffold(catalog, { positionals, flags }) {
  if (positionals[0]) {
    console.error('scaffold 必须从计划出发：evoke scaffold --plan <plan.json> --out <页面.vue> [--force]')
    process.exit(2)
  }
  if (!flags.plan || !flags.out) {
    console.error('用法: evoke scaffold --plan <plan.json> --out <页面.vue> [--force] [--json]')
    process.exit(2)
  }
  const planFile = resolve(WORKDIR, flags.plan)
  if (!existsSync(planFile)) {
    console.error(`计划文件不存在：${flags.plan}`)
    process.exit(2)
  }
  const plan = readJson(planFile)
  const result = scaffoldFromPlan(catalog, plan, resolve(WORKDIR, flags.out), {
    root: WORKDIR,
    force: Boolean(flags.force),
  })
  if (!result.ok) {
    emit({ ok: false, diagnostics: result.diagnostics }, {
      json: flags.json,
      human: () => {
        console.error('✗ scaffold 拒绝执行：')
        printDiagnostics(result.diagnostics)
      },
    })
  }
  emit(result.result, {
    json: flags.json,
    human: (r) => {
      console.log(`✓ 已从配方 ${r.recipe}@${r.recipeVersion} 生成骨架：${r.out}`)
      console.log(`  待填充 @fill 标记：${r.fills} 处；替换占位：${r.replacements.length} 处`)
      console.log(`  下一步：只填业务内容，完成后运行 evoke-agent verify ${r.out} --json`)
    },
  })
}

async function cmdVerify(catalog, { positionals, flags }) {
  let plan = null
  const diagnostics = []
  if (flags.plan) {
    const planFile = resolve(WORKDIR, flags.plan)
    if (!existsSync(planFile)) {
      console.error(`计划文件不存在：${flags.plan}`)
      process.exit(2)
    }
    plan = readJson(planFile)
    const validation = validatePlanFile(catalog, plan)
    diagnostics.push(...validation.diagnostics)
  }
  let fileReport = null
  if (positionals.length) {
    const inputPaths = positionals.map((item) => resolve(WORKDIR, item))
    if (plan && !diagnostics.some((item) => item.severity === 'error')) {
      fileReport = await verifyRecipeFiles(catalog, inputPaths, { plan })
      diagnostics.push(...fileReport.diagnostics)
    } else if (!plan) {
      fileReport = await verifyRecipeFiles(catalog, inputPaths)
      diagnostics.push(...fileReport.diagnostics)
    }
  } else if (!plan) {
    console.error('用法: evoke verify <页面.vue|目录> [--plan plan.json] [--json]')
    process.exit(2)
  }
  const errors = diagnostics.filter((item) => item.severity === 'error')
  const warnings = diagnostics.filter((item) => item.severity !== 'error')
  const report = {
    ok: errors.length === 0,
    summary: {
      errors: errors.length,
      warnings: warnings.length,
      ...(fileReport ? { files: fileReport.summary.files } : {}),
      ...(plan ? { recipe: plan.recipe } : {}),
    },
    diagnostics,
  }
  emit(report, {
    json: flags.json,
    human: (r) => {
      if (r.ok) console.log(`✓ 验收通过：${r.summary.errors} 错误 / ${r.summary.warnings} 警告${r.summary.files !== undefined ? ` · ${r.summary.files} 个文件` : ''}`)
      else console.error(`✗ 验收未通过：${r.summary.errors} 错误 / ${r.summary.warnings} 警告`)
      printDiagnostics(r.diagnostics)
    },
  })
}

export async function runCli(argv = process.argv.slice(2), { catalogRoot = findCatalogRoot(), cwd = process.cwd() } = {}) {
  WORKDIR = resolve(cwd)
  const [command, ...rest] = argv
  const parsed = parseArgs(rest)
  const catalog = loadCatalog(catalogRoot)
  try {
    await dispatch(catalog, command, parsed)
  } catch (error) {
    if (error !== EXIT) throw error
  }
}

async function dispatch(catalog, command, parsed) {
  switch (command) {
    case 'recipes':
      cmdRecipes(catalog, parsed)
      break
    case 'plan':
      await cmdPlan(catalog, parsed)
      break
    case 'scaffold':
      await cmdScaffold(catalog, parsed)
      break
    case 'verify':
      await cmdVerify(catalog, parsed)
      break
    case 'manifest': {
      const { buildManifest } = await import('./core.mjs')
      if (parsed.flags.write) {
        const file = writeManifest(catalog)
        console.log(`✓ 已生成 manifest：${file}`)
      } else if (parsed.flags.check) {
        const result = checkManifest(catalog)
        if (result.ok) console.log(`✓ ${result.message}`)
        else {
          console.error(`✗ ${result.message}`)
          console.error(`  → ${result.fix}`)
          process.exit(1)
        }
      } else {
        console.log(JSON.stringify(buildManifest(catalog), null, 2))
      }
      break
    }
    case 'help':
    case undefined:
      console.log(`evoke-agent — 配方驱动的页面生成与验收工具

用法:
  evoke-agent recipes list [--intent <关键词>] [--package <包>] [--json]
  evoke-agent recipes show <配方 id> [--json]
  evoke-agent recipes verify [--json]
  evoke-agent recipes audit [--max-age 180] [--now YYYY-MM-DD] [--write] [--json]
  evoke-agent plan --recipe <id> --task <task.json> [--out plan.json] [--json]
  evoke-agent scaffold --plan <plan.json> --out <页面.vue> [--force] [--json]
  evoke-agent verify <页面.vue|目录> [--plan plan.json] [--json]
  evoke-agent verify --plan <plan.json> [--json]
  evoke-agent manifest [--write|--check]

工作流:
  recipes list → plan → verify plan → scaffold → 填充 @fill → verify 页面 → 修复到 ok:true → 交付时附 verify 报告
  `)
      break
    default:
      console.error(`未知命令：${command}\n运行 evoke-agent help 查看用法`)
      process.exit(2)
  }
}

