// ─── 统计图型（NG 内容方向一）：排名变化图 bump ───
// 名次轴在左（第 1 名在最上），每个名次一条横向网格线；直线段 + 实心圆点；
// 恰好两个时期时两端标系列名。名次矩阵按系列数 × 时期数线性扫描。

import { categoryToX, renderXAxis } from "./axes";
import { focusAlpha } from "./core";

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
