/**
 * 三维漏斗 — 逐层圆盘自上而下叠放，半径按值等比（面积即数值）
 *
 * 每层是完整圆盘（非扇区），圆心共享 x/y、z 逐层降低。
 * 半径 = maxRadius × √(value/maxValue)（与韦恩图同一条面积即数值规矩）。
 * 颜色一色到底：取首层色相，按层序向背景方向提亮。
 * 层间留 2px（世界坐标微调）。悬浮该层上浮（z 平移）。
 */
import { addFace, addText, createScene } from '../../core/scene.js'
import { Z_HEIGHT, WORLD_HALF, buildFrame, valueAxis, isMissing } from '../../frame.js'
import { buildAxes3d, valueTicks } from '../axes3d.js'
import { resolveStagger } from '../shared.js'
import { staggerProgress } from '../../../motion.js'

const TAU = Math.PI * 2

function clampNum(v, min, max, fallback) {
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback
}

function arcPoints(cx, cy, r, segments, z) {
  const pts = []
  for (let k = 0; k <= segments; k++) {
    const a = (k / segments) * TAU
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z])
  }
  return pts
}

export function buildFunnel3dScene(rc) {
  const { options, theme, hiddenSeries, progress, hoverKey, hoverAmounts } = rc
  const scene = createScene()

  const funnelData = Array.isArray(options.funnelData)
    ? options.funnelData.filter((d) => d && Number.isFinite(Number(d.value)) && Number(d.value) > 0)
    : []

  if (!funnelData.length) return { scene, frame: null, colorScale: null }

  const funnelCfg = options.funnel && typeof options.funnel === 'object' ? options.funnel : {}
  const maxRadius = clampNum(funnelCfg.radius, 0.12, 0.48, 0.38)
  const thickness = clampNum(funnelCfg.thickness, 0.02, 0.2, 0.06)
  const lift = 0.04
  const stagger = resolveStagger(options)
  const layerCount = funnelData.length

  // 半径：面积即数值 → r = maxR × √(v / maxV)
  const maxValue = Math.max(...funnelData.map((d) => Number(d.value)))
  const values = funnelData.map((d) => Number(d.value))

  // z 轴框架（展示总高度）
  const totalHeight = layerCount * thickness + (layerCount - 1) * 0.004
  const frame = buildFrame(
    valueAxis([0], [-WORLD_HALF, WORLD_HALF]),
    valueAxis([0], [-WORLD_HALF, WORLD_HALF]),
    valueAxis([0, totalHeight], [0, Z_HEIGHT], { includeZero: true, ...(options.zAxis || {}) }),
  )
  buildAxes3d(scene, frame, rc)

  // 圆盘/侧壁/层名的 z 一律过标架（与 bar3d 同一规矩：先 map 再叠动画进度）。
  // 曾漏映射：整摞盘压在世界盒下方 40%，层间距小于半径，视觉上塌成一团。
  const zMap = (v) => frame.z.scale.map(v)

  // 颜色：一色到底，按层序向背景方向提亮
  const baseColor = funnelCfg.color || theme.colors[0]
  function layerColor(index) {
    // 简易向白提亮（暗色向黑）
    const t = layerCount > 1 ? index / (layerCount - 1) : 0
    const isDark = theme.isDark === true
    const target = isDark ? [30, 30, 34] : [255, 255, 255]
    const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
    const [r, g, b] = hex2rgb(baseColor)
    const mix = (c, tg, ratio) => Math.round(c + (tg - c) * ratio * 0.4)
    return `rgb(${mix(r, target[0], t)},${mix(g, target[1], t)},${mix(b, target[2], t)})`
  }

  // 逐层叠放（自上而下 = index 0 在最高处）
  funnelData.forEach((d, di) => {
    const p = staggerProgress(progress, di, layerCount, stagger)
    const v = Number(d.value)
    const ratio = maxValue > 0 ? Math.sqrt(v / maxValue) : 0.3
    const r = maxRadius * ratio
    const key = `funnel:${di}`
    const isHover = hoverKey === key
    // 悬浮上浮（文档承诺「悬浮该层上浮，离开后回到原位」）：整层沿 z 抬 lift，
    // 用拾取几何 pickPoints 锁定「未上浮」的位置——上浮只做视觉强调，不改变命中区，
    // 否则上浮后指针原地可能被相邻层接管，层与层之间来回跳（同 3D 饼图）。
    // 上浮量按帧插值（hoverAmounts 逐键 0..1），单帧直接调用未传表时按命中即满量
    const amount = hoverAmounts
      ? Math.max(0, Math.min(1, hoverAmounts.get(key) ?? 0))
      : (isHover ? 1 : 0)
    const liftDz = amount * lift
    const zTop = totalHeight - di * (thickness + 0.004)
    const zBot = zTop - thickness * p
    const zMid = (zTop + zBot) / 2
    const segments = 48
    const pickLift = isHover ? lift : 0
    const addLayerFace = (pts, opts) => addFace(scene, pts.map(([x, y, z]) => [x, y, z + liftDz]), pickLift > 0 || liftDz > 0
      ? { ...opts, pickPoints: pts }
      : opts)
    const layerMeta = {
      key: `funnel:${di}`,
      type: 'funnel3d',
      seriesName: d.name || `层 ${di + 1}`,
      seriesIndex: di,
      dataIndex: di,
      name: d.name || String(di + 1),
      value: v,
      percent: maxValue > 0 ? ((v / maxValue) * 100).toFixed(1) + '%' : '',
      color: layerColor(di),
    }

    // 上圆盘
    addLayerFace(arcPoints(0, 0, r, segments, zMap(zTop) * p + 0.001), {
      color: layerColor(di),
      cull: true,
      flat: true,
      alpha: p,
      pickable: true,
      meta: layerMeta,
    })
    // 下圆盘（不拾取——命中只认上圆盘与外侧壁，底面从任何视角都看不到）
    addLayerFace(arcPoints(0, 0, r, segments, zMap(zBot) + 0.001).reverse(), {
      color: layerColor(di),
      cull: true,
      flat: true,
      alpha: p,
      pickable: false,
    })
    // 外侧弧面
    const outer = arcPoints(0, 0, r, segments, zMap(zTop) * p + 0.001)
    const outerBot = arcPoints(0, 0, r, segments, zMap(zBot) + 0.001)
    for (let k = 0; k < segments; k++) {
      addLayerFace([
        outer[k], outer[k + 1],
        [outerBot[k + 1][0], outerBot[k + 1][1], outerBot[k + 1][2]],
        [outerBot[k][0], outerBot[k][1], outerBot[k][2]],
      ], {
        color: layerColor(di),
        cull: true,
        alpha: p * 0.8,
        pickable: true,
        meta: layerMeta,
      })
    }

    // 层名与百分比
    if (d.name) {
      addText(scene, [r + 0.06, 0, zMap(zMid) + liftDz], d.name, {
        color: theme.textColor,
        font: '11px Inter, sans-serif',
        align: 'left',
      })
    }
  })

  return { scene, frame, colorScale: null }
}
