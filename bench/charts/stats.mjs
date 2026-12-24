/**
 * Charts 性能基准统计与报告生成（纯函数，无浏览器依赖，可单测）。
 *
 * 口径：
 * - 百分位用线性插值（R-7 / numpy 默认）：p50 = 中位数，p95 在样本数与极值间平滑。
 * - 离散程度用样本标准差（n-1）与变异系数 CV = stddev / mean。
 * - 所有耗时单位为毫秒；初始阶段只报告，不设绝对预算与随机失败门禁。
 */

export function round(value, digits = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function percentile(sorted, p) {
  if (!sorted.length) return null
  if (sorted.length === 1) return sorted[0]
  const pos = (sorted.length - 1) * p
  const base = Math.floor(pos)
  const rest = pos - base
  const low = sorted[base]
  const high = sorted[base + 1]
  return high === undefined ? low : low + rest * (high - low)
}

export function summarize(values, digits = 2) {
  const clean = (values || []).filter((value) => typeof value === 'number' && Number.isFinite(value))
  if (!clean.length) return null
  const sorted = clean.slice().sort((a, b) => a - b)
  const count = sorted.length
  const mean = sorted.reduce((sum, value) => sum + value, 0) / count
  const variance = count > 1
    ? sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (count - 1)
    : 0
  const stddev = Math.sqrt(variance)
  return {
    count,
    p50: round(percentile(sorted, 0.5), digits),
    p95: round(percentile(sorted, 0.95), digits),
    min: round(sorted[0], digits),
    max: round(sorted[count - 1], digits),
    mean: round(mean, digits),
    stddev: round(stddev, digits),
    cvPct: round(mean > 0 ? (stddev / mean) * 100 : 0, 1),
  }
}

const METRIC_KEYS = [
  'firstFrameMs',
  'updateMs',
  'updateLatencyMs',
  'hoverMs',
  'resizeMs',
  'firstDrawCalls',
  'projectionMs',
  'drawMs',
  'directRenderMs',
]

function collectMetricSamples(samples) {
  const scalar = (picker) => samples.map(picker).filter((value) => typeof value === 'number' && Number.isFinite(value))
  const arrays = (key) => samples.flatMap((sample) => (Array.isArray(sample[key]) ? sample[key] : []))
  const direct = (picker) => samples
    .map((sample) => (sample.direct3d ? picker(sample.direct3d) : null))
    .filter((value) => typeof value === 'number' && Number.isFinite(value))
  return {
    firstFrameMs: scalar((sample) => sample.firstFrameMs),
    updateMs: scalar((sample) => sample.updateMs),
    updateLatencyMs: scalar((sample) => sample.updateLatencyMs),
    hoverMs: arrays('hoverMs'),
    resizeMs: arrays('resizeMs'),
    firstDrawCalls: scalar((sample) => sample.firstDrawCalls),
    projectionMs: direct((item) => item.projectionMs),
    drawMs: direct((item) => item.drawMs),
    directRenderMs: direct((item) => item.renderMs),
    directDrawCalls: direct((item) => item.drawCalls),
  }
}

export function aggregateScenario(meta, samples) {
  const rawByMetric = collectMetricSamples(samples)
  const metrics = {}
  for (const key of METRIC_KEYS) {
    metrics[key] = summarize(rawByMetric[key])
  }
  const directItems = samples.map((sample) => sample.direct3d).filter(Boolean)
  const direct3d = directItems.length
    ? {
        projectionMs: metrics.projectionMs,
        drawMs: metrics.drawMs,
        renderMs: metrics.directRenderMs,
        drawCalls: summarize(rawByMetric.directDrawCalls, 1),
        items: directItems[0].items != null ? summarize(directItems.map((item) => item.items), 0) : null,
        pickable: directItems[0].pickable != null ? summarize(directItems.map((item) => item.pickable), 0) : null,
      }
    : null
  delete metrics.projectionMs
  delete metrics.drawMs
  delete metrics.directRenderMs

  const cleanupIssues = []
  samples.forEach((sample, index) => {
    const cleanup = sample.cleanup
    if (!cleanup || !cleanup.clean) {
      cleanupIssues.push({
        sample: index,
        rafDelta: cleanup?.rafDelta ?? null,
        timerDelta: cleanup?.timerDelta ?? null,
        observerDelta: cleanup?.observerDelta ?? null,
        listenerDelta: cleanup?.listenerDelta ?? null,
        postDestroyDraws: cleanup?.postDestroyDraws ?? null,
        postDestroyErrors: cleanup?.postDestroyErrors ?? null,
        canvasCleared: cleanup?.canvasCleared ?? null,
        leaks: cleanup?.leaks ?? null,
        activeAfter: cleanup?.activeAfter ?? null,
      })
    }
  })

  return {
    id: meta.id,
    label: meta.label,
    chartType: meta.chartType,
    engine: meta.engine,
    dataScale: meta.dataScale,
    decimatedPoints: meta.decimatedPoints,
    sampleCount: samples.length,
    metrics,
    direct3d,
    cleanup: {
      allClean: cleanupIssues.length === 0,
      cleanSamples: samples.length - cleanupIssues.length,
      totalSamples: samples.length,
      issues: cleanupIssues,
    },
  }
}

export function buildReport({ meta, scenarioMetas, samplesById }) {
  const scenarios = scenarioMetas.map((scenarioMeta) => (
    aggregateScenario(scenarioMeta, samplesById[scenarioMeta.id] || [])
  ))
  return {
    schemaVersion: 1,
    meta,
    scenarios,
  }
}

function pickMetricValue(scenario, metricName) {
  if (!scenario) return null
  if (metricName.startsWith('direct3d.')) {
    return scenario.direct3d ? scenario.direct3d[metricName.slice('direct3d.'.length)] || null : null
  }
  return scenario.metrics[metricName] || null
}

function deltaPct(current, baseline) {
  if (current == null || baseline == null || !Number.isFinite(current) || !Number.isFinite(baseline) || baseline === 0) return null
  return round(((current - baseline) / baseline) * 100, 1)
}

const COMPARE_METRICS = [
  { key: 'firstFrameMs', label: '首帧 (ms)' },
  { key: 'updateMs', label: '更新 (ms)' },
  { key: 'hoverMs', label: 'hover (ms)' },
  { key: 'resizeMs', label: 'resize (ms)' },
  { key: 'direct3d.projectionMs', label: '3D 投影 (ms)' },
  { key: 'direct3d.drawMs', label: '3D 绘制 (ms)' },
  { key: 'firstDrawCalls', label: '首帧绘制调用' },
]

export function compareWithBaseline(report, baseline) {
  if (!baseline || !Array.isArray(baseline.scenarios)) return []
  const rows = []
  for (const scenario of report.scenarios) {
    const baseScenario = baseline.scenarios.find((item) => item.id === scenario.id)
    for (const metric of COMPARE_METRICS) {
      const baseMetric = pickMetricValue(baseScenario, metric.key)
      const curMetric = pickMetricValue(scenario, metric.key)
      if (!baseMetric && !curMetric) continue
      if (!baseMetric || !curMetric) {
        if (metric.key === 'firstDrawCalls' && !baseMetric && !curMetric) continue
        rows.push({
          scenarioId: scenario.id,
          metric: metric.label,
          key: metric.key,
          baselineP50: baseMetric?.p50 ?? null,
          currentP50: curMetric?.p50 ?? null,
          deltaP50Pct: null,
          baselineP95: baseMetric?.p95 ?? null,
          currentP95: curMetric?.p95 ?? null,
          deltaP95Pct: null,
        })
        continue
      }
      rows.push({
        scenarioId: scenario.id,
        metric: metric.label,
        key: metric.key,
        baselineP50: baseMetric.p50,
        currentP50: curMetric.p50,
        deltaP50Pct: deltaPct(curMetric.p50, baseMetric.p50),
        baselineP95: baseMetric.p95,
        currentP95: curMetric.p95,
        deltaP95Pct: deltaPct(curMetric.p95, baseMetric.p95),
      })
    }
  }
  return rows
}

const fmt = (value, digits = 2) => (value === null || value === undefined ? '—' : Number(value).toFixed(digits))
const fmtScale = (dataScale) => Object.entries(dataScale || {}).map(([key, value]) => `${key}=${value}`).join(', ') || '—'

function metricPair(summary) {
  if (!summary) return '—'
  return `${fmt(summary.p50)} / ${fmt(summary.p95)}`
}

function metricP95(summary) {
  return summary ? `${fmt(summary.p95)} (n=${summary.count})` : '—'
}

function dispersion(summary) {
  if (!summary) return '—'
  if (summary.count <= 1) return `${fmt(summary.min)}–${fmt(summary.max)} (σ=${fmt(summary.stddev)}, CV=${summary.cvPct}%)`
  return `${fmt(summary.min)}–${fmt(summary.max)} (σ=${fmt(summary.stddev)}, CV=${summary.cvPct}%)`
}

export function formatMarkdownReport(report, comparison = []) {
  const { meta, scenarios } = report
  const lines = []
  lines.push('# Evoke Charts 性能报告')
  lines.push('')
  lines.push(`- 生成时间：${meta.generatedAt}`)
  lines.push(`- 提交：\`${meta.git.commit}\`${meta.git.dirty ? '（工作树未干净）' : ''}${meta.git.branch ? ` @ ${meta.git.branch}` : ''}`)
  lines.push(`- 浏览器：${meta.browser.name} ${meta.browser.version}（Playwright ${meta.playwrightVersion}）`)
  lines.push(`- 机器：${meta.os.platform}/${meta.os.arch} ${meta.os.release} · ${meta.cpu.model} × ${meta.cpu.cores} · ${meta.memory.totalGb} GB`)
  lines.push(`- 运行环境：viewport ${meta.environment.viewport} · DPR ${meta.environment.dpr} · ${meta.environment.locale} · ${meta.environment.timezone} · reducedMotion=${meta.environment.reducedMotion} · 图表容器 ${meta.environment.chartBox}`)
  lines.push(`- 采样：预热 ${meta.sampling.warmup} 次，记录 ${meta.sampling.samples} 次；每个指标汇总全部样本（hover/resize 汇总全部帧）；百分位线性插值，σ 为样本标准差`)
  lines.push('- 阶段：**仅报告，不设门禁**（连续收集基线、确认离散度稳定后再设预算；本命令始终返回 0）')
  lines.push('')
  lines.push('## 指标定义')
  lines.push('')
  lines.push('- **首帧**：`app.mount()` 开始到首帧完成的挂载耗时（动画关闭，含 Vue 挂载与首次 `renderChart` / `render3d`）。')
  lines.push('- **更新**：2D 为 `update()` 并经 16ms 防抖触发的渲染帧耗时（不含防抖等待）；3D 为 `update()` 到新投影完成。')
  lines.push('- **hover / resize**：单帧渲染耗时；2D 用 Canvas 顶层 `save()`→`restore()` 圈定 `renderChart`，resize 经 ResizeObserver 触发。')
  lines.push('- **绘制调用**：首帧内被统计的 Canvas 2D 绘制/路径/文本 API 调用次数。')
  lines.push('- **抽稀后代表点**：折线/面积按 `dataZoom` 可见切片与列预算（`floor(plotArea.width)`）经 `minMaxDecimatePoints` 计算；其余图型为 `—`。')
  lines.push('- **3D 投影 / 绘制**：直接调用 `render3d` 单帧测量；`drawMs` 为 Canvas 2D API 调用耗时之和（含计时包装开销），`projectionMs` = 帧总耗时 − `drawMs`（含建景、投影与绘制循环控制）。')
  lines.push('- **destroy 清理**：对比挂载前资源快照，检查新增且仍存活的 rAF、定时器、ResizeObserver/MutationObserver、window/document/已连接节点监听，以及 destroy 后事件不再产生绘制。Vue Transition 的 `whenTransitionEnds` 180ms 兜底定时器不计入泄漏。')
  lines.push('')

  lines.push('## 核心指标（p50 / p95，单位 ms）')
  lines.push('')
  lines.push('| 场景 | 数据规模 | 首帧 p50/p95 | 更新 p50/p95 | hover p95 | resize p95 | 首帧绘制调用 | 抽稀代表点 | destroy 清理 |')
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |')
  for (const scenario of scenarios) {
    const m = scenario.metrics
    const decimated = scenario.decimatedPoints
      ? `${scenario.decimatedPoints.decimatedPoints} / ${scenario.decimatedPoints.visiblePoints}`
      : '—'
    const cleanup = scenario.cleanup.allClean
      ? `✓ ${scenario.cleanup.cleanSamples}/${scenario.cleanup.totalSamples}`
      : `✗ ${scenario.cleanup.cleanSamples}/${scenario.cleanup.totalSamples}`
    lines.push(`| ${scenario.label} | ${fmtScale(scenario.dataScale)} | ${metricPair(m.firstFrameMs)} | ${metricPair(m.updateMs)} | ${metricP95(m.hoverMs)} | ${metricP95(m.resizeMs)} | ${fmt(m.firstDrawCalls?.p50, 0)} | ${decimated} | ${cleanup} |`)
  }
  lines.push('')
  lines.push('> 抽稀代表点列：`代表点 / 可见点数`；抽稀列预算与输入规模见 JSON `decimatedPoints`。')
  lines.push('')

  lines.push('## 离散程度与 3D 拆分')
  lines.push('')
  lines.push('| 场景 | 首帧 min–max (σ, CV) | 更新 min–max (σ, CV) | hover min–max (σ, CV) | resize min–max (σ, CV) | 3D 投影 p50/p95 | 3D 绘制 p50/p95 | 3D 绘制调用 |')
  lines.push('| --- | --- | --- | --- | --- | ---: | ---: | ---: |')
  for (const scenario of scenarios) {
    const m = scenario.metrics
    const d3 = scenario.direct3d
    lines.push(`| ${scenario.label} | ${dispersion(m.firstFrameMs)} | ${dispersion(m.updateMs)} | ${dispersion(m.hoverMs)} | ${dispersion(m.resizeMs)} | ${d3 ? metricPair(d3.projectionMs) : '—'} | ${d3 ? metricPair(d3.drawMs) : '—'} | ${d3 ? fmt(d3.drawCalls?.p50, 0) : '—'} |`)
  }
  lines.push('')

  if (comparison.length) {
    lines.push('## 基线对照')
    lines.push('')
    lines.push('> 正值为相对基线上升（变慢），负值为下降（变快）；⚠ 表示 |Δ| ≥ 20%，仅提示不阻断。')
    lines.push('')
    lines.push('| 场景 | 指标 | 基线 p50 | 当前 p50 | Δp50 | 基线 p95 | 当前 p95 | Δp95 |')
    lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const row of comparison) {
      const flag = (value) => {
        if (value === null || value === undefined) return '—'
        const warn = Math.abs(value) >= 20 ? ' ⚠' : ''
        return `${value > 0 ? '+' : ''}${value.toFixed(1)}%${warn}`
      }
      lines.push(`| ${row.scenarioId} | ${row.metric} | ${fmt(row.baselineP50)} | ${fmt(row.currentP50)} | ${flag(row.deltaP50Pct)} | ${fmt(row.baselineP95)} | ${fmt(row.currentP95)} | ${flag(row.deltaP95Pct)} |`)
    }
    lines.push('')
  } else {
    lines.push('## 基线对照')
    lines.push('')
    lines.push('未提供基线文件（默认 `bench/charts/baseline.json`）；运行 `node bench/charts/run.mjs --save-baseline` 可写入当前基线或使用 `--baseline <path>` 对比 before/after。')
    lines.push('')
  }

  return `${lines.join('\n')}\n`
}
