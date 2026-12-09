/**
 * 三维柱状图 — 类目 × 系列 的柱林
 *
 * X 类目、Y 系列（进深）、Z 数值。柱体是封闭长方体：顶面受主光最亮、
 * 侧面随法线背光渐暗；柱体标记为 solid，纵深增强（描边 / 面内渐变 / 远景雾化）
 * 只作用于实体面，斜切面与曲面不参与。
 * 缺失值跳过（不占位、不出零高柱），零值柱保留（高度为 0 时仍画顶面封口，
 * 避免出现「看穿地面」的破面）。
 */
import { boxFaces } from '../../core/camera.js'
import { addBox, addFace, createScene } from '../../core/scene.js'
import { Z_HEIGHT, WORLD_HALF, buildFrame, categoryAxis, valueAxis, isMissing } from '../../frame.js'
import { buildAxes3d, categoryTicks, valueTicks } from '../axes3d.js'
import { normalizeSeries, resolveStagger } from '../shared.js'
import { staggerProgress } from '../../../motion.js'

function clamp01(v) {
  return Number.isFinite(v) ? Math.max(0.02, Math.min(1, v)) : 0.62
}

export function buildBar3dScene(rc) {
  const { options, theme, hiddenSeries, progress } = rc
  const scene = createScene()

  const labels = Array.isArray(options.labels) ? options.labels.map(String) : []
  const series = normalizeSeries(options, theme, hiddenSeries)
  const bar = options.bar && typeof options.bar === 'object' ? options.bar : {}
  const isStack = bar.stack === true

  // z 轴量程：堆叠时按各列合计的最大值
  let values = []
  if (isStack) {
    const colTotals = labels.map((_, i) => {
      let sum = 0
      for (const s of series) {
        const n = Number(s.data[i])
        if (Number.isFinite(n)) sum += n
      }
      return sum
    })
    values = colTotals
  } else {
    for (const s of series) {
      for (const v of s.data) {
        const n = Number(v)
        if (Number.isFinite(n)) values.push(n)
      }
    }
  }

  const frame = buildFrame(
    categoryAxis(labels, [-WORLD_HALF, WORLD_HALF], { ...(options.xAxis || {}), padding: 0.24 }),
    isStack
      ? categoryAxis(['合计'], [-WORLD_HALF, WORLD_HALF], { padding: 0.24 })
      : categoryAxis(series.map((s) => s.name), [-WORLD_HALF, WORLD_HALF], { ...(options.yAxis || {}), padding: 0.24 }),
    valueAxis(values, [0, Z_HEIGHT], { includeZero: true, ...(options.zAxis || {}) }),
  )
  frame.x.ticks = categoryTicks(frame.x)
  frame.y.ticks = categoryTicks(frame.y)
  frame.z.ticks = valueTicks(frame.z)

  buildAxes3d(scene, frame, rc)

  const xBand = frame.x.scale.bandwidth || 0.1
  const yBand = frame.y.scale.bandwidth || 0.1
  const w = xBand * clamp01(bar.width)
  const d = yBand * clamp01(bar.depth)
  const shadow = bar.shadow !== false
  const shadowStrength = Number.isFinite(bar.shadowStrength) ? Math.max(0, Math.min(1, bar.shadowStrength)) : 0.1
  const shadowOffset = Array.isArray(bar.shadowOffset)
    ? [Number(bar.shadowOffset[0]) || 0, Number(bar.shadowOffset[1]) || 0]
    : [0, 0]
  // 进场错峰：按类目序依次生长（同一类目的各系列同步）
  const stagger = resolveStagger(options)
  const cols = frame.x.scale.count

  if (isStack) {
    // ── 堆叠柱林：所有系列共享同一进深带（柱体占满），自下而上按声明顺序叠放 ──
    const yStart = frame.y.scale.start(0)
    const y0 = yStart
    const y1 = yStart + yBand
    series.forEach((s, si) => {
      for (let i = 0; i < frame.x.scale.count; i++) {
        const v = Number(s.data[i])
        if (isMissing(v)) continue
        const p = staggerProgress(progress, i, cols, stagger)
        const xStart = frame.x.scale.start(i)
        const x0 = xStart + (xBand - w) / 2
        const x1 = x0 + w
        // 累计底 = 前面各可见系列的和
        const cum = series.slice(0, si).reduce((sum, prev) => {
          const pv = Number(prev.data[i])
          return Number.isFinite(pv) && pv > 0 ? sum + pv : sum
        }, 0)
        const zBottom = frame.z.scale.map(cum) * p
        const zTop = frame.z.scale.map(cum + v) * p
        if (shadow && shadowStrength > 0) {
          const [ox, oy] = shadowOffset
          addFace(scene, [
            [x0 - yBand * 0.12 + ox, y0 - yBand * 0.12 + oy, 0.0012],
            [x1 + yBand * 0.12 + ox, y0 - yBand * 0.12 + oy, 0.0012],
            [x1 + yBand * 0.12 + ox, y1 + yBand * 0.12 + oy, 0.0012],
            [x0 - yBand * 0.12 + ox, y1 + yBand * 0.12 + oy, 0.0012],
          ], {
            color: '#000000',
            alpha: shadowStrength * p,
            layer: 'back',
            flat: true,
            pickable: false,
          })
        }
        addBox(scene, boxFaces([x0, y0, zBottom], [x1, y1, zTop]), {
          color: s.color,
          cull: true,
          solid: true,
          meta: {
            key: `bar:${s.__index}:${i}`,
            type: 'bar3d',
            seriesName: s.name,
            seriesIndex: s.__index,
            dataIndex: i,
            name: labels[i] !== undefined ? labels[i] : String(i + 1),
            value: v,
            cumulative: cum + v,
            color: s.color,
          },
        })
      }
    })
  } else {
  series.forEach((s, si) => {
    const yStart = frame.y.scale.start(s.__index)
    const y0 = yStart + (yBand - d) / 2
    const y1 = y0 + d

    for (let i = 0; i < frame.x.scale.count; i++) {
      const v = Number(s.data[i])
      if (isMissing(v)) continue
      const p = staggerProgress(progress, i, cols, stagger)
      const xStart = frame.x.scale.start(i)
      const x0 = xStart + (xBand - w) / 2
      const x1 = x0 + w
      const h = Math.max(0.0004, frame.z.scale.map(v) * p)

      if (shadow && shadowStrength > 0) {
        const [ox, oy] = shadowOffset
        addFace(scene, [
          [x0 - d * 0.12 + ox, y0 - d * 0.12 + oy, 0.0012],
          [x1 + d * 0.12 + ox, y0 - d * 0.12 + oy, 0.0012],
          [x1 + d * 0.12 + ox, y1 + d * 0.12 + oy, 0.0012],
          [x0 - d * 0.12 + ox, y1 + d * 0.12 + oy, 0.0012],
        ], {
          color: '#000000',
          alpha: shadowStrength * p,
          layer: 'back',
          flat: true,
          pickable: false,
        })
      }

      addBox(scene, boxFaces([x0, y0, 0], [x1, y1, h]), {
        color: s.color,
        cull: true,
        solid: true,
        meta: {
          key: `bar:${s.__index}:${i}`,
          type: 'bar3d',
          seriesName: s.name,
          seriesIndex: s.__index,
          dataIndex: i,
          name: labels[i] !== undefined ? labels[i] : String(i + 1),
          value: v,
          color: s.color,
        },
      })
    }
    void si
  })
  } // end else (non-stacked)

  return { scene, frame }
}
