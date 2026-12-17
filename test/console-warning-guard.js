import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..')
const baselinePath = join(here, 'console-warnings-baseline.json')
const recordPath = join(repoRoot, 'plans/console-warnings.ndjson')
const KINDS = ['warn', 'error']
const expectedRules = []

const stripAnsi = (text) => String(text).replace(/\u001b\[[0-9;]*m/g, '')

/**
 * 在具体测试文件登记“这个行为就是测试要验证的预期日志”。
 * 规则至少限定 kind 与 message；建议同时用 test 限定用例。
 * 命中规则后该条不进入历史基线，其他警告仍按原通道校验。
 */
export function allowExpectedConsoleWarning(rule) {
  const ruleList = Array.isArray(rule) ? rule : [rule]
  for (const item of ruleList) {
    expectedRules.push({
      kind: item.kind ?? 'warn',
      test: item.test ?? /.+/,
      message: item.message,
    })
  }
}

function isExpectedWarning(kind, testName, message) {
  return expectedRules.some((rule) =>
    rule.kind === kind
    && rule.test.test(testName)
    && rule.message.test(message))
}

function formatArg(value) {
  if (typeof value === 'string') return value
  if (value instanceof Error) return `${value.name}: ${value.message}`
  if (value == null) return String(value)
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return Object.prototype.toString.call(value)
    }
  }
  return String(value)
}

/** 只取首行作为稳定指纹；栈与对象细节不进入基线键 */
export function consoleWarningSignature(args) {
  return stripAnsi(args.map(formatArg).join(' '))
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) || '(empty)'
}

export function consoleWarningKey({ file, test, kind, message }) {
  return `${file} :: ${test} :: ${kind} :: ${message}`
}

/** 比较“本次实际发生”与“审阅过的基线”，返回新增/超出计数；减少不回退为失败 */
export function diffConsoleWarnings(actual, baseline) {
  const unexpected = []
  for (const [key, count] of Object.entries(actual)) {
    const allowed = baseline[key] ?? 0
    if (count > allowed) unexpected.push({ key, count, allowed, extra: count - allowed })
  }
  return unexpected
}

export function assertNoUnexpectedConsoleWarnings(actual, baseline) {
  const unexpected = diffConsoleWarnings(actual, baseline)
  if (unexpected.length) throw new Error(buildMessage(unexpected))
}

export function readConsoleWarningBaseline(file = baselinePath) {
  if (!existsSync(file)) return {}
  const parsed = JSON.parse(readFileSync(file, 'utf8'))
  return parsed.entries ?? {}
}

function buildMessage(unexpected) {
  const lines = unexpected.map(({ key, count, allowed, extra }) =>
    `  +${extra} (${count} 次 / 基线 ${allowed}) ${key}`)
  return [
    '[console-warning-guard] 出现未登记或超出基线的 console.warn / console.error：',
    ...lines,
    '若该输出是测试有意验证的行为，请在具体测试中 spy 并断言；否则修复源码。',
    '历史基线只能通过审阅后删除条目来缩小，禁止用 RECORD_CONSOLE_WARNINGS 掩盖新回退。',
  ].join('\n')
}

/**
 * 每个测试独享收集器。只拦 warn/error；测试自己 spy console 验证日志时，
 * 由该测试接管并自行断言，不再进入全局基线。
 */
export function installConsoleWarningGuard() {
  const original = new Map()
  let actual = {}
  const recordMode = process.env.RECORD_CONSOLE_WARNINGS === '1'
  const baseline = recordMode ? {} : readConsoleWarningBaseline()

  const capture = (kind) => (...args) => {
    const state = expect.getState()
    const testPath = state.testPath
    const testName = state.currentTestName
    if (!testPath || !testName) return
    const message = consoleWarningSignature(args)
    if (isExpectedWarning(kind, testName, message)) return
    const key = consoleWarningKey({
      file: relative(repoRoot, testPath).split('\\').join('/'),
      test: testName,
      kind,
      message,
    })
    actual[key] = (actual[key] ?? 0) + 1
  }

  beforeEach(() => {
    actual = {}
    for (const kind of KINDS) {
      original.set(kind, console[kind])
      console[kind] = capture(kind)
    }
  })

  afterEach(() => {
    for (const kind of KINDS) {
      if (original.has(kind)) console[kind] = original.get(kind)
    }
    original.clear()
    if (recordMode) {
      if (Object.keys(actual).length) {
        mkdirSync(dirname(recordPath), { recursive: true })
        appendFileSync(recordPath, `${JSON.stringify(actual)}\n`)
      }
      return
    }
    assertNoUnexpectedConsoleWarnings(actual, baseline)
  })
}
