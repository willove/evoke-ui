// ─── 统计图型（NG 内容方向一）：排名变化图 bump ───
// 名次轴在左（第 1 名在最上），每个名次一条横向网格线；直线段 + 实心圆点；
// 恰好两个时期时两端标系列名。布局计算不得两两比较（requirements §6.2）。

import { categoryToX, renderXAxis } from "./axes";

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

/** 纯布局：名次矩阵 + 是否展示两端标签，供渲染与单测共用 */
export function computeBumpLayout(labels, seriesList, bumpCfg = {}) {
  const maxRank = Math.max(1, Math.min(bumpCfg.maxRank || seriesList.length, seriesList.length));
  const ranks = computeBumpRanks(seriesList, labels, maxRank);
  const endLabels = bumpCfg.endLabels === true || (bumpCfg.endLabels !== false && labels.length === 2);
  return { ranks, maxRank, endLabels: endLabels && labels.length === 2 };
}

export function renderBumpChart(renderCtx) {
  const { ctx, theme, plotArea, options, hiddenSeries, progress, width } = renderCtx;
  const labels = options.labels || [];
  const allSeries = options.series || [];
  const { ranks, maxRank, endLabels } = computeBumpLayout(labels, allSeries, options.bump);
  const yForRank = (r) =>
    plotArea.y + (maxRank > 1 ? ((r - 1) / (maxRank - 1)) * plotArea.height : plotArea.height / 2);
  const xFor = (i) => categoryToX(options, plotArea, labels, i);

  ctx.save();
  ctx.globalAlpha = progress;

  // 名次网格：每个名次一条横向线（网格色）
  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1;
  for (let r = 1; r <= maxRank; r++) {
    const y = yForRank(r);
    ctx.beginPath();
    ctx.moveTo(plotArea.x, y);
    ctx.lineTo(plotArea.x + plotArea.width, y);
    ctx.stroke();
  }

  // 名次标签：左侧 12px 次文字色，右对齐距绘图区 10px，第 1 名在最上
  ctx.fillStyle = theme.textColorSecondary;
  ctx.font = "12px Inter, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let r = 1; r <= maxRank; r++) {
    ctx.fillText(String(r), plotArea.x - 10, yForRank(r));
  }

  // x 轴（类目标签与折线图同一套）
  renderXAxis(renderCtx);

  const points = [];
  const endLabels2 = [];
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  allSeries.forEach((s, si) => {
    if (hiddenSeries.has(s.name)) return;
    const color = s.color || theme.colors[si % theme.colors.length];
    const pts = [];
    for (let i = 0; i < labels.length; i++) {
      const r = ranks[si][i];
      pts.push(r >= 1 ? [xFor(i), yForRank(r)] : null);
    }
    // 直线段，缺失断开
    ctx.strokeStyle = color;
    ctx.beginPath();
    let drawing = false;
    pts.forEach((p) => {
      if (!p) {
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
      if (!p) return;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 3, 0, Math.PI * 2);
      ctx.fill();
    });
    pts.forEach((p, i) => points.push(p));
    // 恰好两个时期：两端标系列名（11px 主文字色，名侧右对齐、末期左对齐）
    if (endLabels && s.name) {
      const a = pts[0];
      const b = pts[pts.length - 1];
      // 标签画在点的绘图区内侧，避免越出画布被裁（外缘是画布边）
      // 左端标签上移 9px：线从该点向右延伸，正对会压住文字
      if (a) endLabels2.push({ text: s.name, color, x: a[0] + 14, y: a[1] - 9, align: "left", dot: a[0] + 6, dotY: a[1] });
      if (b) endLabels2.push({ text: s.name, color, x: b[0] - 14, y: b[1], align: "right", dot: b[0] - 6, dotY: b[1] });
    }
  });

  // 两端系列名：纵向夹进绘图区，简单避让（同侧 14px 步进下移）
  if (endLabels2.length) {
    ctx.font = "11px Inter, sans-serif";
    ctx.textBaseline = "middle";
    const seen = { left: [], right: [] };
    endLabels2.forEach((l) => {
      const side = l.align === "right" ? "left" : "right";
      let y = Math.min(Math.max(l.y, plotArea.y + 8), plotArea.y + plotArea.height - 8);
      while (seen[side].some((v) => Math.abs(v - y) < 13)) y += 14;
      seen[side].push(y);
      ctx.textAlign = l.align;
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.arc(l.dot, l.dotY !== undefined ? l.dotY : y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.textColorPrimary;
      ctx.fillText(l.text, l.x, y);
    });
  }
  ctx.restore();
  return points;
}
