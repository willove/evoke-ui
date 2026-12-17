import { describe, it, expect } from 'vitest'
import {
  assertNoUnexpectedConsoleWarnings,
  consoleWarningKey,
  consoleWarningSignature,
  diffConsoleWarnings,
} from '../../../test/console-warning-guard.js'

const sample = consoleWarningKey({
  file: 'src/demo.js',
  test: '示例 > 弹出告警',
  kind: 'error',
  message: '[Vue warn]: boom',
})

describe('console warning guard', () => {
  it('只取首行作为稳定指纹，忽略换行后的对象与栈细节', () => {
    expect(consoleWarningSignature(['[Vue warn]: boom\n  at <Demo />\n  details'])).toBe('[Vue warn]: boom')
  })

  it('已登记基线不失败；超出次数与全新告警都会形成差异', () => {
    expect(diffConsoleWarnings({ [sample]: 1 }, { [sample]: 1 })).toEqual([])
    expect(diffConsoleWarnings({ [sample]: 2 }, { [sample]: 1 })).toEqual([
      { key: sample, count: 2, allowed: 1, extra: 1 },
    ])
    expect(diffConsoleWarnings({ [sample]: 1 }, {})).toEqual([
      { key: sample, count: 1, allowed: 0, extra: 1 },
    ])
  })

  it('未预期的 console.error 会直接使断言失败并指出上下文', () => {
    expect(() => assertNoUnexpectedConsoleWarnings({ [sample]: 1 }, {})).toThrow(
      /示例 > 弹出告警 :: error :: \[Vue warn\]: boom/,
    )
  })

  it('实际告警少于基线不失败，允许逐步清理历史条目', () => {
    expect(() => assertNoUnexpectedConsoleWarnings({}, { [sample]: 2 })).not.toThrow()
  })
})
