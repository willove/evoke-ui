import { expect, test } from '@playwright/test'
import { verifyRuntime, REPO_ROOT } from '../packages/evoke-agent/src/core.mjs'
import { chartTypeBrowserSamples } from '../examples/evoke-agent-runtime/src/chart-type-matrix.js'
import { resolve } from 'node:path'

const BASE_URL = process.env.AGENT_RUNTIME_BASE_URL || 'http://127.0.0.1:4176'
const ARTIFACTS_DIR = resolve(REPO_ROOT, process.env.AGENT_RUNTIME_ARTIFACTS || 'artifacts/agent-runtime')

test.describe('浏览器抽测矩阵：allowedTypes 中非默认图型', () => {
  for (const sample of chartTypeBrowserSamples) {
    const { recipe, type } = sample
    test(`${recipe} # ${type}：真实绘制且可交互`, async () => {
      const panel = `.${recipe}`
      const report = await verifyRuntime({
        baseUrl: BASE_URL,
        cwd: REPO_ROOT,
        requireComplete: true,
        artifactsDir: ARTIFACTS_DIR,
        config: {
          url: `/?recipe=${recipe}&chartType=${type}&state=default&theme=light`,
          ready: '#app[data-ready="true"]',
          timeoutMs: 8000,
          states: ['default'],
          defaultState: 'default',
          colorSchemes: ['light'],
          stateAssertions: {
            default: [
              { type: 'attribute', target: '.agent-runtime', name: 'data-chart-type', value: type },
              { type: 'attribute', target: `${panel}__chart`, name: 'role', value: 'img' },
              { type: 'canvasPainted', target: `${panel} canvas` },
              { type: 'noHorizontalOverflow' },
            ],
          },
        },
      })
      expect(report.ok, JSON.stringify(report.diagnostics.slice(0, 6), null, 2)).toBe(true)
      expect(report.summary.complete).toBe(true)
    })
  }
})
