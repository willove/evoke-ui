/**
 * 公共常量、诊断结构与 JSON 读取。
 * 由 core.mjs 按职责拆出；公开入口与导出集合保持不变。
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '../../..')

export const MANIFEST_PATH = 'tools/agent/generated/agent-manifest.json'

export const RECIPE_AUDIT_PATH = 'tools/agent/generated/recipe-audit.json'

export const RECIPE_STATUSES = ['draft', 'reference', 'stable', 'deprecated']

const RECIPE_REQUIRED_FIELDS = [
  'schemaVersion',
  'id',
  'version',
  'updatedAt',
  'title',
  'status',
  'intent',
  'primaryTask',
  'components',
  'structure',
  'dataShape',
  'stateMatrix',
  'keyboard',
  'tokens',
  'forbidden',
  'acceptance',
  'verification',
]

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

export function makeDiagnostic({
  rule,
  severity = 'error',
  message,
  fix = '',
  file = '',
  line = 0,
  expected = '',
  actual = '',
}) {
  return {
    severity,
    rule,
    ...(file ? { file } : {}),
    ...(line ? { line } : {}),
    message,
    expected: expected || '符合契约',
    actual: actual || message,
    fix,
  }
}

function summarize(diagnostics, extra = {}) {
  const errors = diagnostics.filter((item) => item.severity === 'error')
  const warnings = diagnostics.filter((item) => item.severity !== 'error')
  return {
    ok: errors.length === 0,
    summary: { errors: errors.length, warnings: warnings.length, ...extra },
    diagnostics,
  }
}

export { summarize, RECIPE_REQUIRED_FIELDS }
