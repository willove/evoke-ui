import { describe, expect, it } from 'vitest'
import {
  aggregateScenario,
  buildReport,
  compareWithBaseline,
  formatMarkdownReport,
  percentile,
  summarize,
} from './stats.mjs'

describe('bench/charts 统计与报告', () => {
  it('percentile 用线性插值：p50 为中位数，p95 平滑夹逼极值', () => {
    const sorted = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    expect(percentile(sorted, 0.5)).toBeCloseTo(5.5, 6)
    expect(percentile(sorted, 0.95)).toBeCloseTo(9.55, 6)
    expect(percentile([42], 0.95)).toBe(42)
    expect(percentile([], 0.5)).toBeNull()
  })

  it('summarize 输出中位数 / p95 / min-max / 样本标准差 / CV，忽略非数值', () => {
    const summary = summarize([10, 12, null, 11, 13, undefined, 12])
    expect(summary.count).toBe(5)
    expect(summary.p50).toBe(12)
    expect(summary.min).toBe(10)
    expect(summary.max).toBe(13)
    expect(summary.mean).toBeCloseTo(11.6, 2)
    expect(summary.stddev).toBeCloseTo(1.14, 2)
    expect(summary.cvPct).toBeGreaterThan(0)
    expect(summarize([])).toBeNull()
  })

  it('aggregateScenario 汇总标量/帧数组并记录 destroy 清理问题', () => {
    const meta = {
      id: 'demo',
      label: '演示',
      chartType: 'line',
      engine: '2d',
      dataScale: { points: 10 },
      decimatedPoints: { decimatedPoints: 8, visiblePoints: 10, columns: 4 },
    }
    const samples = [
      {
        firstFrameMs: 10,
        updateMs: 4,
        updateLatencyMs: 20,
        hoverMs: [2, 3],
        resizeMs: [5],
        firstDrawCalls: 100,
        direct3d: null,
        cleanup: { clean: true },
      },
      {
        firstFrameMs: 14,
        updateMs: 6,
        updateLatencyMs: 24,
        hoverMs: [4],
        resizeMs: [7],
        firstDrawCalls: 100,
        direct3d: null,
        cleanup: { clean: false, rafDelta: 1, leaks: { raf: [9] } },
      },
    ]
    const result = aggregateScenario(meta, samples)
    expect(result.metrics.firstFrameMs.p50).toBe(12)
    expect(result.metrics.hoverMs.count).toBe(3)
    expect(result.metrics.hoverMs.max).toBe(4)
    expect(result.metrics.resizeMs.p95).toBeGreaterThan(6)
    expect(result.cleanup).toMatchObject({ allClean: false, cleanSamples: 1, totalSamples: 2 })
    expect(result.cleanup.issues[0].rafDelta).toBe(1)
    expect(result.decimatedPoints.decimatedPoints).toBe(8)
  })

  it('compareWithBaseline 计算 p50/p95 变化百分比并保留缺失值', () => {
    const report = {
      scenarios: [
        {
          id: 'line-10k',
          metrics: {
            firstFrameMs: { p50: 22, p95: 30 },
            updateMs: { p50: 11, p95: 15 },
            hoverMs: null,
            resizeMs: { p50: 5, p95: 9 },
            firstDrawCalls: { p50: 100, p95: 100 },
          },
          direct3d: null,
        },
      ],
    }
    const baseline = {
      scenarios: [
        {
          id: 'line-10k',
          metrics: {
            firstFrameMs: { p50: 20, p95: 25 },
            updateMs: { p50: 10, p95: 15 },
            hoverMs: null,
            resizeMs: { p50: 5, p95: 9 },
            firstDrawCalls: { p50: 100, p95: 100 },
          },
          direct3d: null,
        },
      ],
    }
    const rows = compareWithBaseline(report, baseline)
    const first = rows.find((row) => row.key === 'firstFrameMs')
    expect(first.deltaP50Pct).toBe(10)
    expect(first.deltaP95Pct).toBe(20)
    expect(rows.find((row) => row.key === 'updateMs').deltaP50Pct).toBe(10)
    expect(compareWithBaseline(report, null)).toEqual([])
  })

  it('formatMarkdownReport 生成核心表、离散度表、基线对照与只报告声明', () => {
    const meta = {
      generatedAt: '2026-12-18T03:00:00.000Z',
      git: { commit: 'abc1234', branch: 'main', dirty: false },
      node: 'v24.0.0',
      os: { platform: 'darwin', arch: 'arm64', release: '25.0.0' },
      cpu: { model: 'Test CPU', cores: 8 },
      memory: { totalGb: 16 },
      playwrightVersion: '1.63.0',
      browser: { name: 'Chromium', version: '143.0.0', userAgent: 'UA' },
      environment: {
        viewport: '1280x800',
        dpr: 1,
        locale: 'zh-CN',
        timezone: 'Asia/Shanghai',
        reducedMotion: 'reduce',
        chartBox: '960x480',
      },
      sampling: { warmup: 5, samples: 10 },
      gate: { enforced: false, note: 'report-only' },
    }
    const scenarioMeta = {
      id: 'line-10k',
      label: '折线 1 万点',
      chartType: 'line',
      engine: '2d',
      dataScale: { points: 10000 },
      decimatedPoints: { decimatedPoints: 3000, visiblePoints: 4000, columns: 750 },
    }
    const cleanup = { clean: true }
    const samples = Array.from({ length: 10 }, (_, index) => ({
      firstFrameMs: 10 + index,
      updateMs: 4 + index * 0.2,
      updateLatencyMs: 20 + index,
      hoverMs: [2, 3, 4],
      resizeMs: [5, 6],
      firstDrawCalls: 120,
      direct3d: null,
      cleanup,
    }))
    const report = buildReport({ meta, scenarioMetas: [scenarioMeta], samplesById: { 'line-10k': samples } })
    const baseline = {
      scenarios: report.scenarios.map((scenario) => ({
        id: scenario.id,
        metrics: {
          ...scenario.metrics,
          firstFrameMs: { ...scenario.metrics.firstFrameMs, p50: scenario.metrics.firstFrameMs.p50 * 0.5, p95: scenario.metrics.firstFrameMs.p95 * 0.5 },
        },
        direct3d: null,
      })),
    }
    const comparison = compareWithBaseline(report, baseline)
    const md = formatMarkdownReport(report, comparison)
    expect(md).toContain('# Evoke Charts 性能报告')
    expect(md).toContain('仅报告，不设门禁')
    expect(md).toContain('折线 1 万点')
    expect(md).toContain('3000 / 4000')
    expect(md).toContain('✓ 10/10')
    expect(md).toContain('## 离散程度与 3D 拆分')
    expect(md).toContain('## 基线对照')
    expect(md).toContain('⚠')
  })
})
