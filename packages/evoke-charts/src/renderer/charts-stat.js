// ─── 统计图型（NG 内容方向一）：排名变化图 bump ───
// 名次轴在左（第 1 名在最上），每个名次一条横向网格线；直线段 + 实心圆点；
// 恰好两个时期时两端标系列名。名次矩阵按系列数 × 时期数线性扫描。

import { categoryToX, renderXAxis } from "./axes";
import { focusAlpha } from "./core";
import { monotoneTangents } from "./charts-basic";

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
    if (hoverIndex >= 0 && hoverIndex < labels.length && Number.isFinite(pts[hoverIndex]?.[0])) {
      const p = pts[hoverIndex];
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.fillStyle = theme.backgroundColor;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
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

let streamNegWarned = false;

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

/** 单调三次插值路径段（与折线图 smooth 同一算法） */
function pathSmoothSegment(canvasCtx, pts) {
  const m = monotoneTangents(pts);
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = (pts[i + 1][0] - pts[i][0]) / 3;
    canvasCtx.bezierCurveTo(
      pts[i][0] + dx, pts[i][1] + m[i] * dx,
      pts[i + 1][0] - dx, pts[i + 1][1] - m[i + 1] * dx,
      pts[i + 1][0], pts[i + 1][1],
    );
  }
}

export function renderStreamChart(renderCtx) {
  const { ctx, theme, plotArea, options, hiddenSeries, hoverIndex, progress, mouseY } = renderCtx;
  const labels = options.labels || [];
  const allSeries = options.series || [];
  const { layers, totals } = computeStreamLayout(labels, allSeries, plotArea);
  const xFor = (i) => categoryToX(options, plotArea, labels, i);
  const slot = plotArea.width / (labels.length || 1);

  // 负值提示一次（数据契约：值应当不小于 0）
  if (!streamNegWarned) {
    for (const s of allSeries) {
      if ((s.data || []).some((v) => typeof v === "number" && Number.isFinite(v) && v < 0)) {
        console.warn("[ev-chart] streamgraph 的值应当不小于 0，负值与缺失一样按断开处理");
        streamNegWarned = true;
        break;
      }
    }
  }

  renderXAxis(renderCtx);

  // 指针所在层：悬浮列上 mouseY 落进谁的竖向区间
  let hoverLayer = -1;
  if (hoverIndex >= 0 && Number.isFinite(mouseY)) {
    let best = -1;
    allSeries.forEach((s, si) => {
      if (hiddenSeries.has(s.name)) return;
      const l = layers[si][hoverIndex];
      if (!l) return;
      if (mouseY >= Math.min(l.y0, l.y1) - 0.5 && mouseY <= Math.max(l.y0, l.y1) + 0.5) best = si;
    });
    hoverLayer = best;
  }

  const isDark = theme.isDark === true;
  const baseAlpha = isDark ? 0.85 : 0.8;
  const allPoints = [];
  allSeries.forEach((s, si) => {
    if (hiddenSeries.has(s.name)) return;
    const color = s.color || theme.colors[si % theme.colors.length];
    const alpha = focusAlpha(renderCtx, s.name || "") * (progress === undefined ? 1 : progress);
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
    const layerAlpha = hoverLayer >= 0 ? (si === hoverLayer ? 1 : 0.22) : 1;
    ctx.globalAlpha = alpha * layerAlpha * baseAlpha;
    ctx.fillStyle = color;
    segs.forEach((seg) => {
      if (seg.length === 1) {
        // 单列层：以该列为中心画一个窄带
        const half = Math.min(slot * 0.3, 15);
        ctx.fillRect(seg[0].x - half, seg[0].top, half * 2, seg[0].bottom - seg[0].top);
        return;
      }
      const topPts = seg.map((p) => [p.x, p.top]);
      const botPts = seg.map((p) => [p.x, p.bottom]).reverse();
      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      if (options.smooth === true) pathSmoothSegment(ctx, topPts);
      else topPts.forEach((p) => ctx.lineTo(p[0], p[1]));
      if (options.smooth === true) pathSmoothSegment(ctx, botPts);
      else botPts.forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
    // 管线点：层中点 [x, yMid]，缺失 [NaN, NaN]（准线 / 高亮带 / tooltip 同折线图结构）
    allPoints.push(layers[si].map((l, i) => (l ? [xFor(i), (l.y0 + l.y1) / 2] : [NaN, NaN])));
  });
  return allPoints;
}
