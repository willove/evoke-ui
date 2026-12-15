// ─── 统计图型（默认外观档内容方向一）：排名变化图 bump ───
// 名次轴在左（第 1 名在最上），每个名次一条横向网格线；直线段 + 实心圆点；
// 恰好两个时期时两端标系列名。名次矩阵按系列数 × 时期数线性扫描。

import { categoryToX, renderXAxis, renderYAxis } from "./axes";
import { focusAlpha, hoverAmountAt } from "./core";
import { traceSmoothSegment } from "./charts-basic";

/** 竞赛排名：每期按值从大到小，并列同名次（1、2、2、4），缺失值该期无名次（NaN） */
export function computeBumpRanks(seriesList, labels, maxRank) {
  const ranks = seriesList.map(() => new Array(labels.length).fill(NaN));
  for (let i = 0; i < labels.length; i++) {
    const pairs = [];
    for (let s = 0; s < seriesList.length; s++) {
      const v = seriesList[s].data[i];
      if (typeof v === "number" && Number.isFinite(v)) pairs.push([v, s]);
    }
    pairs.sort((a, b) => b[0] - a[0]);
    pairs.forEach(([v, s], pos) => {
      if (pos > 0 && v === pairs[pos - 1][0]) {
        ranks[s][i] = ranks[pairs[pos - 1][1]][i];
      } else {
        const r = pos + 1;
        ranks[s][i] = r > maxRank ? NaN : r;
      }
    });
  }
  return ranks;
}

/** 纯布局：名次矩阵 + 两端标签策略。endLabels: true 恒画（首末两点）/ false 恒不画 / 缺省仅两期画 */
export function computeBumpLayout(labels, seriesList, bumpCfg = {}) {
  const maxRank = Math.max(1, Math.min(bumpCfg.maxRank || seriesList.length, seriesList.length));
  const ranks = computeBumpRanks(seriesList, labels, maxRank);
  let endLabels;
  if (bumpCfg.endLabels === undefined) endLabels = labels.length === 2;
  else endLabels = !!bumpCfg.endLabels;
  return { ranks, maxRank, endLabels };
}

export function renderBumpChart(renderCtx) {
  const { ctx, theme, plotArea, options, hiddenSeries, hoverIndex, progress } = renderCtx;
  const labels = options.labels || [];
  const allSeries = options.series || [];
  const { ranks, maxRank, endLabels } = computeBumpLayout(labels, allSeries, options.bump);
  const yForRank = (r) =>
    plotArea.y + (maxRank > 1 ? ((r - 1) / (maxRank - 1)) * plotArea.height : plotArea.height / 2);
  const xFor = (i) => categoryToX(options, plotArea, labels, i);

  // 名次网格与名次标签不随入场动画淡入（折线图的轴与网格始终是 1）
  ctx.save();
  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1;
  for (let r = 1; r <= maxRank; r++) {
    const y = yForRank(r);
    ctx.beginPath();
    ctx.moveTo(plotArea.x, y);
    ctx.lineTo(plotArea.x + plotArea.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = theme.textColorSecondary;
  ctx.font = "12px Inter, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let r = 1; r <= maxRank; r++) {
    ctx.fillText(String(r), plotArea.x - 10, yForRank(r));
  }
  ctx.restore();

  renderXAxis(renderCtx);

  // 系列：每系列一个数组（缺失位 [NaN, NaN]，与折线图同形——悬浮高亮与准线按此结构取点）
  const allPoints = [];
  const endLabelItems = [];
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  allSeries.forEach((s, si) => {
    if (hiddenSeries.has(s.name)) {
      allPoints.push([]);
      return;
    }
    const color = s.color || theme.colors[si % theme.colors.length];
    // focusAlpha 收 renderCtx（focusSeries / focusAnimProgress 挂在渲染上下文，不是画布）
    const alpha = focusAlpha(renderCtx, s.name || "") * (progress === undefined ? 1 : progress);
    const pts = [];
    for (let i = 0; i < labels.length; i++) {
      const r = ranks[si][i];
      pts.push(r >= 1 ? [xFor(i), yForRank(r)] : [NaN, NaN]);
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let drawing = false;
    pts.forEach((p) => {
      if (!Number.isFinite(p[0])) {
        drawing = false;
        return;
      }
      if (!drawing) {
        ctx.moveTo(p[0], p[1]);
        drawing = true;
      } else {
        ctx.lineTo(p[0], p[1]);
      }
    });
    ctx.stroke();
    // 实心圆点 r3
    ctx.fillStyle = color;
    pts.forEach((p) => {
      if (!Number.isFinite(p[0])) return;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 3, 0, Math.PI * 2);
      ctx.fill();
    });
    // 悬浮列：该列各系列画空心圆环（底色填充 + 系列色描边，同折线图）
    // 逐列悬浮量：切换列时旧列圆环缓退、新列圆环缓进
    for (let hi = 0; hi < Math.min(labels.length, 256); hi++) {
      const h = hoverAmountAt(renderCtx, hi);
      if (h <= 0.01 || !Number.isFinite(pts[hi]?.[0])) continue;
      const p = pts[hi];
      ctx.save();
      ctx.globalAlpha = alpha * h;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 3.5 + 1.5 * h, 0, Math.PI * 2);
      ctx.fillStyle = theme.backgroundColor;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    allPoints.push(pts);
    if (endLabels && s.name) {
      const a = pts[0];
      const b = pts[pts.length - 1];
      // 标签画在点的绘图区内侧；左端文字上移 9px、右端下移 9px，避开自身延伸的线
      if (Number.isFinite(a?.[0])) endLabelItems.push({ text: s.name, color, x: a[0] + 14, y: a[1] - 9, dotX: a[0] + 6, dotY: a[1], align: "left", alpha });
      if (Number.isFinite(b?.[0])) endLabelItems.push({ text: s.name, color, x: b[0] - 14, y: b[1] + 9, dotX: b[0] - 6, dotY: b[1], align: "right", alpha });
    }
  });

  // 两端系列名：纵向夹进绘图区，14px 步进避让，放不下就不标
  if (endLabelItems.length) {
    ctx.save();
    ctx.font = "11px Inter, sans-serif";
    ctx.textBaseline = "middle";
    const seen = { left: [], right: [] };
    endLabelItems.forEach((l) => {
      const side = l.align === "left" ? "left" : "right";
      let y = Math.min(Math.max(l.y, plotArea.y + 8), plotArea.y + plotArea.height - 8);
      let room = false;
      for (let step = 0; step < 6; step++) {
        const cand = y + step * 14;
        if (cand > plotArea.y + plotArea.height - 8) break;
        if (!seen[side].some((v) => Math.abs(v - cand) < 13)) {
          y = cand;
          room = true;
          break;
        }
      }
      if (!room) return;
      seen[side].push(y);
      ctx.globalAlpha = l.alpha;
      ctx.textAlign = l.align;
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.arc(l.dotX, l.dotY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.textColor;
      ctx.fillText(l.text, l.x, y);
    });
    ctx.restore();
  }
  ctx.restore();
  return allPoints;
}


// ─── 河流图 streamgraph（DESIGN §3.14）───
// 每列自下而上按声明顺序叠放，整列沿绘图区垂直中线对齐；负值与缺失该层断开；
// 只画 x 轴类目标签；指针所在层保持原样、其余层降到 22%。

/** 河流布局：layers[si][i] = { y0（下缘）, y1（上缘） }（像素），totals[i] 列合计（像素） */
export function computeStreamLayout(labels, seriesList, plotArea) {
  const n = labels.length;
  const finite = seriesList.map((s) =>
    (s.data || []).map((v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : NaN)),
  );
  const totals = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (const col of finite) if (Number.isFinite(col[i])) totals[i] += col[i];
  }
  const maxTotal = Math.max(...totals, 0);
  const scale = maxTotal > 0 ? plotArea.height / maxTotal : 0;
  const mid = plotArea.y + plotArea.height / 2;
  const layers = seriesList.map(() => new Array(n).fill(null));
  for (let i = 0; i < n; i++) {
    const bottom = mid + (totals[i] * scale) / 2;
    let acc = 0;
    for (let si = 0; si < seriesList.length; si++) {
      const v = finite[si][i];
      if (!Number.isFinite(v)) continue;
      const h = v * scale;
      layers[si][i] = { y0: bottom - acc, y1: bottom - acc - h };
      acc += h;
    }
  }
  return { layers, totals, scale };
}

export function renderStreamChart(renderCtx) {
  const { ctx, theme, plotArea, options, hiddenSeries, hoverIndex, progress, mouseY, isDark } = renderCtx;
  const labels = options.labels || [];
  // 隐藏系列让位并按可见项重新归一（与堆叠面积图同一语义）
  // 保留原下标 gi：层色按全量系列槽位取（与图例、tooltip 圆点一致）
  const visible = (options.series || []).map((s, gi) => ({ ...s, gi })).filter((s) => !hiddenSeries.has(s.name));
  const { layers, totals } = computeStreamLayout(labels, visible, plotArea);
  const xFor = (i) => categoryToX(options, plotArea, labels, i);
  const slot = plotArea.width / (labels.length || 1);

  renderXAxis(renderCtx);

  const baseAlpha = isDark ? 0.85 : 0.8;
  const allPoints = [];
  visible.forEach((s, si) => {
    const color = s.color || theme.colors[s.gi % theme.colors.length];
    const alpha = focusAlpha(renderCtx, s.name || "") * (progress === undefined ? 1 : progress);
    // 逐列悬浮量：指针所在层保持原样、其余层降到 22%；换层/换列时交叉过渡
    let dimAmt = 0;
    for (let ci = 0; ci < Math.min(labels.length, 512); ci++) {
      const a = hoverAmountAt(renderCtx, ci);
      if (a <= 0.01) continue;
      const l = layers[si][ci];
      if (!l) continue;
      const hovered = ci === hoverIndex && Number.isFinite(mouseY) &&
        mouseY >= Math.min(l.y0, l.y1) - 0.5 && mouseY <= Math.max(l.y0, l.y1) + 0.5;
      if (!hovered && a > dimAmt) dimAmt = a;
    }
    // 连续段（缺失/负值断开）
    const segs = [];
    let cur = [];
    for (let i = 0; i < labels.length; i++) {
      const l = layers[si][i];
      if (!l) {
        if (cur.length) segs.push(cur);
        cur = [];
        continue;
      }
      cur.push({ x: xFor(i), top: l.y1, bottom: l.y0 });
    }
    if (cur.length) segs.push(cur);

    ctx.save();
    // 指针所在层保持原样，其余层降到 22%（DESIGN §13.2 焦点淡化档）
    const layerAlpha = 1 - 0.78 * dimAmt;
    ctx.globalAlpha = alpha * layerAlpha * baseAlpha;
    ctx.fillStyle = color;
    segs.forEach((seg) => {
      if (seg.length === 1) {
        // 单列层：以该列为中心画窄带，横向裁进绘图区
        const half = Math.min(slot * 0.3, 15);
        const x0 = Math.max(seg[0].x - half, plotArea.x);
        const x1 = Math.min(seg[0].x + half, plotArea.x + plotArea.width);
        ctx.fillRect(x0, seg[0].top, x1 - x0, seg[0].bottom - seg[0].top);
        return;
      }
      const topPts = seg.map((p) => [p.x, p.top]);
      const botPts = seg.map((p) => [p.x, p.bottom]).reverse();
      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      if (options.smooth === true) traceSmoothSegment(ctx, topPts);
      else topPts.forEach((p) => ctx.lineTo(p[0], p[1]));
      // 下边界：先落笔到右端再插值，否则首段 bezier 从右上角出发、末段缺口（批 8 评审 P0）
      if (options.smooth === true) {
        ctx.lineTo(botPts[0][0], botPts[0][1]);
        traceSmoothSegment(ctx, botPts);
      } else botPts.forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
    // 管线点：层中点 [x, yMid]，缺失 [NaN, NaN]（准线 / 高亮带 / tooltip 同折线图结构）
    allPoints.push(layers[si].map((l, i) => (l ? [xFor(i), (l.y0 + l.y1) / 2] : [NaN, NaN])));
  });
  return allPoints;
}


// ─── 小提琴图 violin（DESIGN §3.15）───
// 每个类目一组样本，高斯核密度估计 + 内嵌箱线；样本 <3 或标准差为 0 只画箱线。

/** 高斯核函数 */
function gaussianKernel(u) {
  return Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI)
}

/** Silverman 经验法则带宽：1.06 × 标准差 × n^(−1/5) */
export function computeViolinBandwidth(values) {
  const n = values.length
  const mean = values.reduce((a, b) => a + b, 0) / n
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / n
  const std = Math.sqrt(variance)
  return 1.06 * std * Math.pow(n, -1 / 5)
}

/** 高斯核密度估计：sampleCount 个采样点，范围截到 [min, max] */
export function computeViolinDensity(values, bandwidth, sampleCount = 64) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min
  if (range <= 0) return []
  const n = values.length
  const points = []
  for (let i = 0; i < sampleCount; i++) {
    const y = min + (i / (sampleCount - 1)) * range
    let density = 0
    for (const v of values) {
      density += gaussianKernel((y - v) / bandwidth)
    }
    points.push({ value: y, density: density / (n * bandwidth) })
  }
  return points
}

/** 五数概括 + 均值 + 样本数 */
export function computeViolinStats(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const n = sorted.length
  return {
    min: sorted[0],
    q1: sorted[Math.floor(n * 0.25)],
    median: sorted[Math.floor(n * 0.5)],
    q3: sorted[Math.min(Math.floor(n * 0.75), n - 1)],
    max: sorted[n - 1],
    mean: values.reduce((a, b) => a + b, 0) / n,
    count: n,
  }
}

export function renderViolinChart(renderCtx) {
  const { ctx, theme, plotArea, options, progress } = renderCtx
  const data = Array.isArray(options.violinData) ? options.violinData : []
  const cfg = options.violin && typeof options.violin === 'object' ? options.violin : {}
  const showBox = cfg.box !== false
  const labels = data.map((d) => d.label || '')
  const slot = plotArea.width / (data.length || 1)
  const halfSlot = slot * 0.2 // 密度最大处 = 槽宽的 40%（即半宽 = 槽宽 × 20%）

  // 全局值域（y 轴）
  const allValues = data.flatMap((d) => (Array.isArray(d.values) ? d.values : []).filter(Number.isFinite))
  if (!allValues.length) return []
  const vMin = Math.min(...allValues)
  const vMax = Math.max(...allValues)
  const vRange = vMax - vMin || 1
  const yFor = (v) => plotArea.y + plotArea.height - ((v - vMin) / vRange) * plotArea.height

  // 注入类目标签供 renderXAxis 读取（violin 用 violinData[].label，非顶层 labels）
  const axisCtx = { ...renderCtx, options: { ...options, labels } }
  renderYAxis(axisCtx, 'left')
  renderXAxis(axisCtx, true)

  const points = []
  data.forEach((d, di) => {
    const values = (Array.isArray(d.values) ? d.values : []).filter(Number.isFinite)
    if (!values.length) return
    const stats = computeViolinStats(values)
    const color = theme.colors[di % theme.colors.length]
    const cx = plotArea.x + slot * (di + 0.5)
    const canDrawDensity = values.length >= 3 && computeViolinBandwidth(values) > 0
    // 逐类目悬浮量：切换小提琴时轮廓线宽与填充透明度缓动
    const hoverAmt = hoverAmountAt(renderCtx, di)

    ctx.save()
    ctx.globalAlpha = progress

    // 密度外形
    if (canDrawDensity) {
      const bandwidth = cfg.bandwidth || computeViolinBandwidth(values)
      const density = computeViolinDensity(values, bandwidth)
      const maxDensity = Math.max(...density.map((p) => p.density))
      // 构建右半轮廓（从中线展开），再镜像到左侧
      const rightHalf = density.map((p) => ({
        x: cx + (p.density / maxDensity) * halfSlot,
        y: yFor(p.value),
      }))
      // 闭合路径：右半从下到上 + 左半从上到下
      ctx.beginPath()
      ctx.fillStyle = color + Math.round((0.25 + 0.15 * hoverAmt) * 255).toString(16).padStart(2, '0')
      ctx.strokeStyle = color
      ctx.lineWidth = 1 + hoverAmt
      ctx.moveTo(rightHalf[0].x, rightHalf[0].y)
      for (const p of rightHalf) ctx.lineTo(p.x, p.y)
      for (let i = rightHalf.length - 1; i >= 0; i--) {
        ctx.lineTo(2 * cx - rightHalf[i].x, rightHalf[i].y)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }

    // 内嵌箱线
    if (showBox) {
      const boxW = 12
      const q1y = yFor(stats.q1)
      const q3y = yFor(stats.q3)
      const medY = yFor(stats.median)
      const minY = yFor(stats.min)
      const maxY = yFor(stats.max)
      // 箱体
      ctx.fillStyle = color
      ctx.fillRect(cx - boxW / 2, Math.min(q1y, q3y), boxW, Math.abs(q3y - q1y))
      // 中位数线 2px 主文字色
      ctx.strokeStyle = theme.textColor
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx - boxW / 2, medY)
      ctx.lineTo(cx + boxW / 2, medY)
      ctx.stroke()
      // 须 1px 到 min/max
      ctx.strokeStyle = color
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(cx, minY)
      ctx.lineTo(cx, Math.min(q1y, q3y))
      ctx.moveTo(cx, Math.max(q1y, q3y))
      ctx.lineTo(cx, maxY)
      ctx.stroke()
    }
    ctx.restore()

    // 管线点：类目中点 [x, yMid]
    const yMid = yFor((vMin + vMax) / 2)
    for (let i = 0; i < data.length; i++) {
      points.push(i === di ? [cx, yMid] : [NaN, NaN])
    }
  })
  return points
}
