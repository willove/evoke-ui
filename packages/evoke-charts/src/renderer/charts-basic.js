import { CHART_COLORS, getSeriesColors } from "../types";
import {
  drawLabelWithBg,
  estimateTextWidth,
  mixColor,
  resolveStackGroups,
  buildSeriesColorIndex,
  isMissingValue,
  resolveConnectNulls,
  focusAlpha,
  hoverAmountAt,
  drawSymbol,
  resolveLineDash,
  layoutLabelsAvoidOverlap,
  truncateLabel,
  minMaxDecimatePoints
} from "./core";
import { categoryToX } from "./axes";
import { maxOf, minOf } from "../extent";
import {
  CALLOUT_RADIAL_LEN as PIE_RADIAL_LEN,
  CALLOUT_STUB_LEN as PIE_STUB_LEN,
  CALLOUT_TEXT_GAP as PIE_TEXT_GAP,
  drawCalloutLabels
} from "./calloutLabels";
function computePieMaxRadius(pieData, options, plotArea) {
  const total = pieData.reduce((sum, d) => sum + d.value, 0);
  if (total <= 0) return 30;
  const percentMode = options.piePercentMode === true;
  const halfW = plotArea.width / 2;
  const halfH = plotArea.height / 2;
  // 半径按真实扇区中角的外置标签包围盒反推：饼图引线标签在半径外 14px 起步，
  // 只有落向上下 / 左右极轴的扇区才需要收半径（旧口径按最坏方向统一扣 20+整列文本宽，
  // 四等分等常见数据被白白压小 30%+）；隐藏扇区变化后自动重算，命中与渲染同源。
  let radius = Math.max(30, Math.min(plotArea.width, plotArea.height) / 2 - 6);
  let start = -Math.PI / 2;
  pieData.forEach((d) => {
    const value = Number.isFinite(d.value) ? d.value : 0;
    const sweep = value > 0 ? value / total * Math.PI * 2 : 0;
    const mid = start + sweep / 2;
    start += sweep;
    if (sweep <= 1e-6) return;
    const pct = (value / total * 100).toFixed(1);
    const text = percentMode ? `${pct}%` : `${d.label || ""} (${pct}%)`;
    const textWidth = estimateTextWidth(text, 12);
    const cos = Math.cos(mid);
    const sin = Math.sin(mid);
    if (Math.abs(cos) > 1e-6) {
      const rMax = (halfW - (PIE_STUB_LEN + PIE_TEXT_GAP + textWidth)) / Math.abs(cos) - PIE_RADIAL_LEN;
      if (rMax < radius) radius = rMax;
    }
    if (Math.abs(sin) > 1e-6) {
      // 标签纵向半高 6px；其余让位逻辑（纵向避让最多上移 10）由 drawCalloutLabels 裁剪兜底
      const rMax = (halfH - 6) / Math.abs(sin) - PIE_RADIAL_LEN;
      if (rMax < radius) radius = rMax;
    }
  });
  return Math.max(30, radius);
}
function alphaHex(opacity) {
  return Math.round(Math.max(0, Math.min(1, opacity)) * 255).toString(16).padStart(2, "0");
}
/** 单调三次插值切线（Fritsch–Carlson 限幅）：平滑但不过冲，曲线必过每个数据点 */
/** 单调三次插值描线：从当前点继续，逐段 bezierCurveTo（统计图型 bump/stream 使用；折线图为内联同算法） */
export function traceSmoothSegment(canvasCtx, pts) {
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
function monotoneTangents(pts) {
  const n = pts.length;
  const m = new Array(n).fill(0);
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tk = 3 / Math.sqrt(s);
      m[i] = tk * a * d[i];
      m[i + 1] = tk * b * d[i];
    }
  }
  return m;
}
function renderLineChart(ctx, yRange, side = "left") {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hoverIndex, hiddenSeries, valueFormatter } = ctx;
  const allPoints = [];
  const isStackedArea = options.type === "area" && options.stackAreas === true;
  const stackedSeries = isStackedArea ? options.series.filter(
    (series) => !hiddenSeries.has(series.name) && (series.yAxis === side || side === "left" && series.yAxis !== "right")
  ) : [];
  const entries = options.series.map((series, gi) => ({ series, gi })).filter((e) => {
    const { series } = e;
    if (options.type === "mixed" && (series.chartType || "line") !== "line") return false;
    return !hiddenSeries.has(series.name) && (series.yAxis === side || side === "left" && series.yAxis !== "right");
  }).sort((a, b) => isStackedArea ? 0 : (a.series.z ?? 0) - (b.series.z ?? 0));
  // 堆叠带上缘的实际几何（x 升序，每条 { x0, rev }，rev 为反向命令列），
  // 供下一条带的基线回程反向重放（DESIGN §2.3 同规）
  let stackedEdges = null;
  entries.forEach((e, filteredIndex) => {
    const { series, gi } = e;
    const color = series.color || theme.colors[gi % theme.colors.length];
    const alpha = focusAlpha(ctx, series.name);
    const points = [];
    const cumulative = isStackedArea ? stackedSeries.slice(0, filteredIndex + 1).map((s) => s.data) : null;
    series.data.forEach((value, i) => {
      const x = categoryToX(options, plotArea, options.labels || [], i);
      if (isMissingValue(value)) {
        points.push(null);
        return;
      }
      let valueForY = value;
      if (cumulative) {
        valueForY = cumulative.reduce((sum, data) => sum + (data[i] || 0), 0);
      }
      const delta = (valueForY - yRange.min) * (isStackedArea ? progress : 1);
      const animatedValue = isStackedArea ? yRange.min + delta : yRange.min + (value - yRange.min) * progress;
      const y = plotArea.y + plotArea.height - (animatedValue - yRange.min) / (yRange.max - yRange.min) * plotArea.height;
      points.push([x, y]);
    });
    allPoints.push(points.map((p) => p || [NaN, NaN]));
    // 大数据抽稀（DESIGN §16）：点数超像素列 2 倍才启用；命中 / 悬浮 / tooltip 仍走全量数据
    let drawPoints = points;
    let drawIdxs = points.map((_, i) => i);
    const columnBudget = Math.max(2, Math.floor(plotArea.width));
    if (points.length > columnBudget * 2) {
      const decimated = minMaxDecimatePoints(points, columnBudget);
      drawPoints = decimated.map((e) => e.p);
      drawIdxs = decimated.map((e) => e.i);
    }
    const connect = resolveConnectNulls(options, series);
    const segments = [];
    let currentPts = [];
    let currentIdxs = [];
    drawPoints.forEach((p, k) => {
      if (p) {
        currentPts.push(p);
        currentIdxs.push(drawIdxs[k]);
      } else if (currentPts.length > 0 && !connect) {
        segments.push({ pts: currentPts, idxs: currentIdxs });
        currentPts = [];
        currentIdxs = [];
      }
    });
    if (currentPts.length > 0) segments.push({ pts: currentPts, idxs: currentIdxs });
    if (segments.length === 0) return;
    // 本带基线的 y（下层可见带累计值，缺值按 0 计入的同一口径）
    const stackedBaseY = isStackedArea && filteredIndex > 0 ? (di) => {
      const baseVal = stackedSeries.slice(0, filteredIndex).reduce((sum, s) => sum + (s.data[di] || 0), 0);
      return plotArea.y + plotArea.height - (baseVal - yRange.min) * progress / (yRange.max - yRange.min) * plotArea.height;
    } : null;
    const lowerEdges = isStackedArea && filteredIndex > 0 ? stackedEdges : null;
    const myEdges = isStackedArea ? [] : null;
    const onEdge = myEdges ? (i, rev, x0) => myEdges.push({ x0, rev }) : undefined;
    const step = series.step || options.step;
    const smooth = !!(series.smooth ?? options.smooth);
    const tracePath = (pts, startMove, onEdge) => {
      startMove(canvasCtx, pts[0]);
      if (smooth && pts.length > 2) {
        // 单调三次插值：过点、无过冲；控制点横向各取 1/3 段长
        const m = monotoneTangents(pts);
        for (let i = 0; i < pts.length - 1; i++) {
          const x0 = pts[i][0];
          const y0 = pts[i][1];
          const x1 = pts[i + 1][0];
          const y1 = pts[i + 1][1];
          const h = (x1 - x0) / 3;
          canvasCtx.bezierCurveTo(x0 + h, y0 + h * m[i], x1 - h, y1 - h * m[i + 1], x1, y1);
          if (onEdge) onEdge(i, [["B", x1 - h, y1 - h * m[i + 1], x0 + h, y0 + h * m[i], x0, y0]], x0);
        }
        return;
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const curr = pts[i];
        const next = pts[i + 1];
        if (step) {
          if (step === "start") {
            canvasCtx.lineTo(next[0], curr[1]);
            canvasCtx.lineTo(next[0], next[1]);
            if (onEdge) onEdge(i, [["L", next[0], curr[1]], ["L", curr[0], curr[1]]], curr[0]);
          } else if (step === "end") {
            canvasCtx.lineTo(curr[0], next[1]);
            canvasCtx.lineTo(next[0], next[1]);
            if (onEdge) onEdge(i, [["L", curr[0], next[1]], ["L", curr[0], curr[1]]], curr[0]);
          } else {
            const midX = (curr[0] + next[0]) / 2;
            canvasCtx.lineTo(midX, curr[1]);
            canvasCtx.lineTo(midX, next[1]);
            canvasCtx.lineTo(next[0], next[1]);
            if (onEdge) onEdge(i, [["L", midX, next[1]], ["L", midX, curr[1]], ["L", curr[0], curr[1]]], curr[0]);
          }
        } else {
          canvasCtx.lineTo(next[0], next[1]);
          if (onEdge) onEdge(i, [["L", curr[0], curr[1]]], curr[0]);
        }
      }
    };
    canvasCtx.save();
    canvasCtx.globalAlpha = alpha;
    if (series.area || options.type === "area") {
      const clipWidth = plotArea.width * progress;
      canvasCtx.save();
      canvasCtx.beginPath();
      canvasCtx.rect(plotArea.x, plotArea.y - 10, clipWidth, plotArea.height + 20);
      canvasCtx.clip();
      segments.forEach(({ pts: seg, idxs }) => {
        canvasCtx.beginPath();
        // 断段基线取段首原始索引（与回程逐点同口径），不能恒用索引 0：
        // 前置 null 的段起点会锚到错误基线，多边形闭合边错位
        const baseY = isStackedArea && filteredIndex > 0 ? stackedBaseY(idxs[0]) : plotArea.y + plotArea.height;
        canvasCtx.moveTo(seg[0][0], baseY);
        canvasCtx.lineTo(seg[0][0], seg[0][1]);
        tracePath(seg, (c, p) => c.lineTo(p[0], p[1]), onEdge);
        if (isStackedArea && filteredIndex > 0) {
          // 基线回程复用下层带上缘的实际几何（DESIGN §2.3 同规）：反向逐边重放——
          // 平滑边发同一段贝塞尔的反向（控制点对调），直线/阶梯边重放其折线；
          // 下层带缺席的索引对（缺值断段、抽稀后未保留）两点直连。
          // 自建样条会在两层缺值位置不同时切线不同，带间白缝/叠色由此而来。
          let cursor = lowerEdges ? lowerEdges.length - 1 : -1;
          canvasCtx.lineTo(seg[seg.length - 1][0], stackedBaseY(idxs[idxs.length - 1]));
          for (let i = seg.length - 1; i >= 1; i--) {
            const lo = seg[i - 1][0];
            const hi = seg[i][0];
            while (cursor >= 0 && lowerEdges[cursor].x0 >= hi - 1e-9) cursor--;
            while (cursor >= 0 && lowerEdges[cursor].x0 >= lo - 1e-9) {
              const r = lowerEdges[cursor].rev;
              for (let k = 0; k < r.length; k++) {
                if (r[k][0] === "B") canvasCtx.bezierCurveTo(r[k][1], r[k][2], r[k][3], r[k][4], r[k][5], r[k][6]);
                else canvasCtx.lineTo(r[k][1], r[k][2]);
              }
              cursor--;
            }
            canvasCtx.lineTo(lo, stackedBaseY(idxs[i - 1]));
          }
        } else {
          canvasCtx.lineTo(seg[seg.length - 1][0], plotArea.y + plotArea.height);
        }
        canvasCtx.closePath();
        // 面积填充用纯色降到约 30%，不用垂直渐变：上深下浅会被读成「置信区间」
        // 或第二组数据，而它只是同一组数据的填充。要更强调请显式给 areaOpacity。
        if (series.areaOpacity !== void 0) {
          canvasCtx.fillStyle = color + alphaHex(series.areaOpacity);
        } else {
          canvasCtx.fillStyle = color + alphaHex(isStackedArea ? 0.33 : 0.3);
        }
        canvasCtx.fill();
      });
      if (myEdges && myEdges.length) stackedEdges = myEdges;
      canvasCtx.restore();
    }
    if (!series.area && options.type !== "area") {
      canvasCtx.save();
      const clipWidth = plotArea.width * progress;
      canvasCtx.beginPath();
      canvasCtx.rect(plotArea.x, plotArea.y - 10, clipWidth, plotArea.height + 20);
      canvasCtx.clip();
    }
    canvasCtx.beginPath();
    canvasCtx.strokeStyle = color;
    canvasCtx.lineWidth = series.lineWidth || 1.5;
    canvasCtx.lineJoin = "round";
    canvasCtx.lineCap = "round";
    canvasCtx.setLineDash(resolveLineDash(series));
    segments.forEach(({ pts: seg }) => tracePath(seg, (c, p) => c.moveTo(p[0], p[1])));
    canvasCtx.stroke();
    canvasCtx.setLineDash([]);
    if (!series.area && options.type !== "area") {
      canvasCtx.restore();
    }
    // 数据点圆点默认不绘制（大平台折线惯例：平时纯线条，hover 才有反馈），showSymbol: true 显式打开
    if (series.showSymbol === true && series.symbol !== "none") {
      const baseR = series.symbolSize ?? 4;
      drawPoints.forEach((p, k) => {
        if (!p) return;
        // 逐点悬浮量：进入/离开按 220ms 缓动，放大与外环随量淡入（不再瞬间出现/消失）
        const h = hoverAmountAt(ctx, drawIdxs[k]);
        const radius = baseR + 2 * h;
        canvasCtx.beginPath();
        drawSymbol(canvasCtx, series.symbol, p[0], p[1], radius);
        canvasCtx.fillStyle = h > 0.01 ? mixColor(theme.backgroundColor, h, color) : theme.backgroundColor;
        canvasCtx.fill();
        canvasCtx.strokeStyle = color;
        canvasCtx.lineWidth = 2;
        canvasCtx.stroke();
        if (h > 0.01) {
          canvasCtx.save();
          canvasCtx.globalAlpha *= h;
          canvasCtx.beginPath();
          canvasCtx.arc(p[0], p[1], radius + 2 + 4 * h, 0, Math.PI * 2);
          canvasCtx.strokeStyle = color + "40";
          canvasCtx.lineWidth = 2;
          canvasCtx.stroke();
          canvasCtx.restore();
        }
      });
    } else {
      // showSymbol 关闭时不画常驻圆点，悬浮点仍以空心圆环标注位置（实时监控小图依赖此反馈）
      // 逐点悬浮量：环半径与透明度随量缓动，切换类目时旧环缓退、新环缓进
      const maxIdx = Math.min(points.length, 1024);
      for (let hi = 0; hi < maxIdx; hi++) {
        if (!points[hi]) continue;
        const h = hoverAmountAt(ctx, hi);
        if (h <= 0.01) continue;
        const p = points[hi];
        canvasCtx.save();
        canvasCtx.globalAlpha *= h;
        canvasCtx.beginPath();
        canvasCtx.arc(p[0], p[1], 2.5 + 2 * h, 0, Math.PI * 2);
        canvasCtx.fillStyle = theme.backgroundColor;
        canvasCtx.fill();
        canvasCtx.strokeStyle = color;
        canvasCtx.lineWidth = 2;
        canvasCtx.stroke();
        canvasCtx.restore();
      }
    }
    const showValues = series.showValues !== void 0 ? series.showValues : options.showValues;
    if (showValues && progress > 0.9) {
      canvasCtx.save();
      canvasCtx.fillStyle = theme.textColor;
      canvasCtx.font = "11px Inter, sans-serif";
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "bottom";
      const rects = [];
      const texts = [];
      drawPoints.forEach((p, k) => {
        if (!p) {
          rects.push({ x: 0, y: 0, width: 0, height: 0 });
          texts.push("");
          return;
        }
        const text = valueFormatter(series.data[drawIdxs[k]]);
        const w = canvasCtx.measureText(text).width;
        rects.push({ x: p[0] - w / 2 - 2, y: p[1] - 20, width: w + 4, height: 13 });
        texts.push(text);
      });
      const visible = layoutLabelsAvoidOverlap(rects);
      drawPoints.forEach((p, k) => {
        if (p && visible[k]) canvasCtx.fillText(texts[k], p[0], p[1] - 8);
      });
      canvasCtx.restore();
    }
    canvasCtx.restore();
  });
  return allPoints;
}
function renderBarChart(ctx, yRange, stacked = false) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hiddenSeries, valueFormatter } = ctx;
  const visibleSeries = (options.series || []).filter((s) => !hiddenSeries.has(s.name));
  if (visibleSeries.length === 0) return;
  const labels = options.labels || [];
  const categoryWidth = plotArea.width / (labels.length || 1);
  const barCategoryGap = 0.3;
  const rawZeroY = plotArea.y + plotArea.height - (0 - yRange.min) / (yRange.max - yRange.min) * plotArea.height;
  const zeroY = Math.min(Math.max(rawZeroY, plotArea.y), plotArea.y + plotArea.height);
  const valueLabels = [];
  if (stacked) {
    const groups = resolveStackGroups(visibleSeries);
    const colorIdx = buildSeriesColorIndex(options.series || []);
    const groupWidth = categoryWidth * (1 - barCategoryGap);
    const barWidth = groupWidth / groups.length * 0.8;
    groups.forEach((group, groupIndex) => {
      const groupOffset = (categoryWidth - groupWidth) / 2;
      const seriesOffset = groupIndex * (groupWidth / groups.length) + (groupWidth / groups.length - barWidth) / 2;
      labels.forEach((_, labelIndex) => {
        // 逐类目悬浮量：切换柱时旧柱缓退、新柱缓进（不再瞬间弹回 / 从 0.35 起跳）
        const labelHover = hoverAmountAt(ctx, labelIndex);
        const isHover = labelHover > 0.01;
        const barX = plotArea.x + labelIndex * categoryWidth + groupOffset + seriesOffset;
        const br = options.borderRadius || 2;
        let positiveCursor = zeroY;
        let negativeCursor = zeroY;
        let positiveTotal = 0;
        let negativeTotal = 0;
        const segments = [];
        group.series.forEach((series) => {
          const raw = series.data[labelIndex];
          if (isMissingValue(raw)) return;
          const value = raw;
          const rawHeight = Math.abs((value - 0) / (yRange.max - yRange.min) * plotArea.height) * progress;
          if (rawHeight < 0.5) return;
          const color = series.color || theme.colors[(colorIdx.get(series) ?? 0) % theme.colors.length];
          const alpha = focusAlpha(ctx, series.name);
          if (value >= 0) {
            const y = positiveCursor - rawHeight;
            segments.push({ value, y, height: rawHeight, color, alpha, isTopPositive: false, isBottomNegative: false });
            positiveCursor = y;
            positiveTotal += value;
          } else {
            segments.push({
              value,
              y: negativeCursor,
              height: rawHeight,
              color,
              alpha,
              isTopPositive: false,
              isBottomNegative: false
            });
            negativeCursor += rawHeight;
            negativeTotal += value;
          }
        });
        const lastPositiveIdx = findLastIndex(segments, (s) => s.value >= 0);
        const lastNegativeIdx = findLastIndex(segments, (s) => s.value < 0);
        if (lastPositiveIdx >= 0) segments[lastPositiveIdx].isTopPositive = true;
        if (lastNegativeIdx >= 0) segments[lastNegativeIdx].isBottomNegative = true;
        segments.forEach((seg) => {
          canvasCtx.save();
          canvasCtx.globalAlpha = seg.alpha;
          if (seg.isTopPositive || seg.isBottomNegative) {
            drawRoundedBarEnd(canvasCtx, barX, seg.y, barWidth, seg.height, br, seg.value >= 0 ? "top" : "bottom");
          } else {
            canvasCtx.beginPath();
            canvasCtx.rect(barX, seg.y, barWidth, seg.height);
          }
          // 悬浮强调随该柱的悬浮量缓动（同色加深一档，不位移）
          canvasCtx.fillStyle = isHover ? mixColor(seg.color, 0.12 * labelHover, "#000000") : seg.color;
          canvasCtx.fill();
          if (isHover && (seg.isTopPositive || seg.isBottomNegative)) {
            canvasCtx.globalAlpha = seg.alpha * 0.3 * labelHover;
            canvasCtx.fillStyle = "#ffffff";
            const stripY = seg.value >= 0 ? seg.y : seg.y + seg.height - Math.min(6, seg.height);
            canvasCtx.fillRect(barX, stripY, barWidth, Math.min(6, seg.height));
          }
          canvasCtx.restore();
        });
        if (options.showValues && progress > 0.9) {
          const cx = barX + barWidth / 2;
          if (positiveTotal > 0) {
            const topY = zeroY - positiveTotal * progress / (yRange.max - yRange.min) * plotArea.height;
            valueLabels.push({ text: valueFormatter(positiveTotal), cx, anchorY: topY - 4, below: false });
          }
          if (negativeTotal < 0) {
            const bottomY = zeroY + -negativeTotal * progress / (yRange.max - yRange.min) * plotArea.height;
            valueLabels.push({ text: valueFormatter(negativeTotal), cx, anchorY: bottomY + 14, below: true });
          }
        }
      });
    });
  } else {
    const groupWidth = categoryWidth * (1 - barCategoryGap);
    const groupOffset = (categoryWidth - groupWidth) / 2;
    const seriesColorIdx = buildSeriesColorIndex(options.series || []);
    visibleSeries.forEach((series) => {
      const color = series.color || theme.colors[(seriesColorIdx.get(series) ?? 0) % theme.colors.length];
      const alpha = focusAlpha(ctx, series.name);
      const slotWidth = groupWidth / visibleSeries.length;
      const barWidth = slotWidth * (series.barWidth ?? options.series[0]?.barWidth ?? 0.8);
      const seriesOffset = visibleSeries.indexOf(series) * slotWidth + (slotWidth - barWidth) / 2;
      series.data.forEach((raw, i) => {
        if (isMissingValue(raw)) return;
        const value = raw;
        const x = plotArea.x + i * categoryWidth + groupOffset + seriesOffset;
        const valueY = plotArea.y + plotArea.height - (value - yRange.min) / (yRange.max - yRange.min) * plotArea.height * progress;
        const barTop = Math.min(zeroY, valueY);
        const barHeight = Math.abs(zeroY - valueY);
        // 逐类目悬浮量：切换柱时旧柱缓退、新柱缓进
        const barHover = hoverAmountAt(ctx, i);
        const isHover = barHover > 0.01;
        const borderRadius = options.borderRadius || 4;
        canvasCtx.save();
        canvasCtx.globalAlpha = alpha;
        if (barHeight > 0.5) {
          drawRoundedBarEnd(canvasCtx, x, barTop, barWidth, barHeight, borderRadius, value >= 0 ? "top" : "bottom");
          // 悬浮强调随该柱的悬浮量缓动（同色加深一档，不位移）
          canvasCtx.fillStyle = isHover ? mixColor(color, 0.12 * barHover, "#000000") : color;
          canvasCtx.fill();
          if (isHover) {
            canvasCtx.globalAlpha = 0.3 * barHover;
            canvasCtx.fillStyle = "#ffffff";
            const stripY = value >= 0 ? barTop : barTop + barHeight - Math.min(10, barHeight);
            canvasCtx.fillRect(x, stripY, barWidth, Math.min(10, barHeight));
          }
        }
        if (options.showValues && progress > 0.9) {
          const labelY = value >= 0 ? barTop - 4 : barTop + barHeight + 14;
          valueLabels.push({ text: valueFormatter(value), cx: x + barWidth / 2, anchorY: labelY, below: value < 0 });
        }
        canvasCtx.restore();
      });
    });
  }
  if (valueLabels.length > 0) {
    canvasCtx.save();
    canvasCtx.font = "11px Inter, sans-serif";
    const rects = valueLabels.map((l) => {
      const w = canvasCtx.measureText(l.text).width;
      return { x: l.cx - w / 2 - 4, y: l.below ? l.anchorY - 12 : l.anchorY - 14, width: w + 8, height: 16 };
    });
    const visible = layoutLabelsAvoidOverlap(rects);
    valueLabels.forEach((l, i) => {
      if (!visible[i]) return;
      drawLabelWithBg(canvasCtx, l.text, l.cx, l.anchorY, theme);
    });
    canvasCtx.restore();
  }
}
function findLastIndex(arr, pred) {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (pred(arr[i])) return i;
  }
  return -1;
}
function drawRoundedBarEnd(canvasCtx, x, y, width, height, radius, end) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  canvasCtx.beginPath();
  if (end === "top") {
    canvasCtx.moveTo(x, y + height);
    canvasCtx.lineTo(x, y + r);
    canvasCtx.quadraticCurveTo(x, y, x + r, y);
    canvasCtx.lineTo(x + width - r, y);
    canvasCtx.quadraticCurveTo(x + width, y, x + width, y + r);
    canvasCtx.lineTo(x + width, y + height);
  } else {
    canvasCtx.moveTo(x, y);
    canvasCtx.lineTo(x, y + height - r);
    canvasCtx.quadraticCurveTo(x, y + height, x + r, y + height);
    canvasCtx.lineTo(x + width - r, y + height);
    canvasCtx.quadraticCurveTo(x + width, y + height, x + width, y + height - r);
    canvasCtx.lineTo(x + width, y);
  }
  canvasCtx.closePath();
}
function renderHorizontalBarChart(ctx, xRange) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hoverIndex, hoverAnimProgress = 1, hiddenSeries, valueFormatter } = ctx;
  const visibleSeries = (options.series || []).filter((s) => !hiddenSeries.has(s.name));
  if (visibleSeries.length === 0) return;
  const seriesCount = visibleSeries.length;
  const barCategoryGap = 0.3;
  const categoryWidth = plotArea.height / (options.labels?.length || 1);
  const groupWidth = categoryWidth * (1 - barCategoryGap);
  const barHeight = groupWidth / seriesCount * 0.8;
  const groupOffset = (categoryWidth - groupWidth) / 2;
  const rawZeroX = plotArea.x + (0 - xRange.min) / (xRange.max - xRange.min) * plotArea.width;
  const zeroX = Math.min(Math.max(rawZeroX, plotArea.x), plotArea.x + plotArea.width);
  const seriesColorIdx = buildSeriesColorIndex(options.series || []);
  visibleSeries.forEach((series) => {
    const color = series.color || theme.colors[(seriesColorIdx.get(series) ?? 0) % theme.colors.length];
    const alpha = focusAlpha(ctx, series.name);
    const seriesOffset = visibleSeries.indexOf(series) * (groupWidth / seriesCount) + (groupWidth / seriesCount - barHeight) / 2;
    series.data.forEach((raw, i) => {
      if (isMissingValue(raw)) return;
      const value = raw;
      const y = plotArea.y + plotArea.height - (i + 1) * categoryWidth + groupOffset + seriesOffset;
      const valueX = zeroX + value / (xRange.max - xRange.min) * plotArea.width * progress;
      const barLeft = Math.min(zeroX, valueX);
      const barWidth = Math.abs(valueX - zeroX);
      // 逐类目悬浮量：切换条时旧条缓退、新条缓进
      const barHover = hoverAmountAt(ctx, i);
      const isHover = barHover > 0.01;
      const br = options.borderRadius || 4;
      canvasCtx.save();
      canvasCtx.globalAlpha = alpha;
      if (barWidth > 0.5) {
        canvasCtx.beginPath();
        const r = Math.max(0, Math.min(br, barHeight / 2, barWidth / 2));
        if (value >= 0) {
          canvasCtx.moveTo(barLeft, y);
          canvasCtx.lineTo(barLeft + barWidth - r, y);
          canvasCtx.quadraticCurveTo(barLeft + barWidth, y, barLeft + barWidth, y + r);
          canvasCtx.lineTo(barLeft + barWidth, y + barHeight - r);
          canvasCtx.quadraticCurveTo(barLeft + barWidth, y + barHeight, barLeft + barWidth - r, y + barHeight);
          canvasCtx.lineTo(barLeft, y + barHeight);
        } else {
          canvasCtx.moveTo(barLeft + barWidth, y);
          canvasCtx.lineTo(barLeft + r, y);
          canvasCtx.quadraticCurveTo(barLeft, y, barLeft, y + r);
          canvasCtx.lineTo(barLeft, y + barHeight - r);
          canvasCtx.quadraticCurveTo(barLeft, y + barHeight, barLeft + r, y + barHeight);
          canvasCtx.lineTo(barLeft + barWidth, y + barHeight);
        }
        canvasCtx.closePath();
        // 悬浮强调随该条的悬浮量缓动（同色加深一档，不位移）
        canvasCtx.fillStyle = isHover ? mixColor(color, 0.12 * barHover, "#000000") : color;
        canvasCtx.fill();
        if (isHover) {
          canvasCtx.globalAlpha = 0.3 * barHover;
          canvasCtx.fillStyle = "#ffffff";
          const stripX = value >= 0 ? barLeft + barWidth - Math.min(10, barWidth) : barLeft;
          canvasCtx.fillRect(stripX, y, Math.min(10, barWidth), barHeight);
        }
      }
      if (options.showValues && progress > 0.9) {
        const labelX = value >= 0 ? barLeft + barWidth + 6 : barLeft - 6;
        drawLabelWithBg(
          canvasCtx,
          valueFormatter(value),
          labelX,
          y + barHeight / 2,
          theme,
          value >= 0 ? "left" : "right"
        );
      }
      canvasCtx.restore();
    });
  });
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "12px Inter, sans-serif";
  canvasCtx.textAlign = "right";
  canvasCtx.textBaseline = "middle";
  const maxCatWidth = plotArea.x - 12;
  const labels = options.labels || [];
  labels.forEach((label, i) => {
    const y = plotArea.y + plotArea.height - (i + 0.5) * categoryWidth;
    let formattedLabel = options.yAxis?.formatter ? options.yAxis.formatter(label) : label;
    formattedLabel = truncateLabel(canvasCtx, formattedLabel, maxCatWidth);
    canvasCtx.fillText(formattedLabel, plotArea.x - 10, y);
  });
  canvasCtx.restore();
}
function buildPieSlices(options, hiddenSeries, includeHidden = false, theme = null) {
  const rawData = options.pieData || [];
  const hidden = hiddenSeries || new Set();
  // pieData 支持 { label, value } 与 { name, value } 两种写法，统一归一为 label
  const entries = rawData.map((d, i) => ({
    label: d.label ?? d.name,
    value: d.value,
    color: d.color,
    sourceIndex: i,
    members: [{ label: d.label ?? d.name, value: d.value, color: d.color, sourceIndex: i }],
  }));
  if (entries.length === 0) return [];
  const threshold = options.pieHideThreshold;
  let groups;
  if (threshold && threshold > 0) {
    // 长尾归并分组以完整数据为口径（不受隐藏项影响，避免显隐切换改变阈值边界）；
    // 归并后的「其他」是一等扇区：有自己的 sourceIndex 键、聚合 members 与主题色
    const total = entries.reduce((s, d) => s + d.value, 0);
    const big = entries.filter((d) => d.value / total * 100 >= threshold);
    const small = entries.filter((d) => d.value / total * 100 < threshold);
    groups = big.map((d) => ({ ...d, isAggregated: false }));
    if (small.length > 0) {
      const palette = theme?.colors || getSeriesColors(CHART_COLORS.primary);
      groups.push({
        label: "\u5176\u4ED6",
        value: small.reduce((s, d) => s + d.value, 0),
        color: palette[big.length % palette.length],
        sourceIndex: small[0].sourceIndex,
        isAggregated: true,
        members: small,
      });
    }
  } else {
    groups = entries.map((d) => ({ ...d, isAggregated: false }));
  }
  const result = [];
  for (const g of groups) {
    const activeMembers = g.members.filter((m) => !hidden.has(m.label || ""));
    const groupHidden = hidden.has(g.label || "") || activeMembers.length === 0;
    if (groupHidden && !includeHidden) continue;
    if (g.isAggregated) {
      const visibleValue = activeMembers.reduce((s, m) => s + m.value, 0);
      result.push({
        label: g.label,
        value: visibleValue,
        color: g.color,
        sourceIndex: g.sourceIndex,
        isAggregated: true,
        ...(includeHidden ? { hidden: groupHidden } : {}),
      });
    } else {
      result.push({
        label: g.label,
        value: g.value,
        color: g.color,
        sourceIndex: g.sourceIndex,
        ...(includeHidden ? { hidden: groupHidden } : {}),
      });
    }
  }
  return result;
}
/**
 * 饼族色槽：隐藏某项后其余扇区保持自己的颜色，不因下标前移而整盘换色。
 * 有 sourceIndex 用 sourceIndex（原始数据下标，图例按它取色）；「其他」聚合项
 * 自带 color 或按可见序取槽。图例（collectLegendItems）用同一口径，两边不会各算各的。
 */
function pieSliceColor(slice, index, theme) {
  const slot = Number.isInteger(slice.sourceIndex) ? slice.sourceIndex : index;
  return slice.color || theme.colors[slot % theme.colors.length];
}
/**
 * 饼族几何：渲染与命中测试共用同一份口径（中心、半径、起止角、扇区中角）。
 * - 圆心固定在 plotArea 中心；
 * - 环/玫瑰扇区的角度恒为完整终态（只有 progress<1 的进场动画才随 progress 扫开），
 *   命中测试的 progress 恒为 1，因此点到的位置就是画出来的位置；
 * - hover 抽出：每个扇区的偏移量由 isHover 决定，命中侧必须用同一份计算公式，
 *   否则扇区抽出 12px 后指针落在哪儿都可能判成别的扇区。
 */
function pieGeometry(options, hiddenSeries, theme, plotArea, progress = 1, hoverIndex = -1, hoverAnimProgress = 1, hoverAmounts = null) {
  const pieData = buildPieSlices(options, hiddenSeries, false, theme);
  if (pieData.length === 0) return null;
  const total = pieData.reduce((sum, d) => sum + d.value, 0);
  if (!(total > 0)) return null;
  const isDoughnut = options.type === "doughnut";
  const isRose = options.type === "rose";
  const centerX = plotArea.x + plotArea.width / 2;
  const centerY = plotArea.y + plotArea.height / 2;
  const maxRadius = computePieMaxRadius(pieData, options, plotArea);
  const innerRadius = isDoughnut ? doughnutInnerRadius(maxRadius, options) : 0;
  const maxVal = maxOf(pieData.map((d) => d.value));
  let startAngle = -Math.PI / 2;
  const slices = [];
  pieData.forEach((data, index) => {
    const color = pieSliceColor(data, index, theme);
    const sliceAngle = data.value / total * Math.PI * 2 * progress;
    const endAngle = startAngle + sliceAngle;
    const isHover = index === hoverIndex;
    const roseRadius = isRose ? maxRadius * Math.sqrt(data.value / maxVal) : maxRadius;
    const hoverDistance = isRose ? Math.max(10, roseRadius * 0.15) : 12;
    // 悬浮抽出量：优先逐扇区表（按 sourceIndex，切换时新旧扇区各自缓动），
    // 未传表时退回旧的单值口径（hoverIndex + hoverAnimProgress）
    const hoverAmount = hoverAmounts
      ? Math.max(0, Math.min(1, hoverAmounts.get(data.sourceIndex) ?? 0))
      : (isHover ? Math.max(0, Math.min(1, hoverAnimProgress)) : 0);
    const offset = hoverDistance * hoverAmount;
    const radius = isRose ? roseRadius * progress : maxRadius;
    const midAngle = startAngle + sliceAngle / 2;
    slices.push({
      index, data, color, startAngle, endAngle, midAngle, radius, roseRadius,
      innerRadius, offset, hoverAmount,
      offsetX: Math.cos(midAngle) * offset,
      offsetY: Math.sin(midAngle) * offset,
      isHover
    });
    startAngle = endAngle;
  });
  return { centerX, centerY, maxRadius, innerRadius, total, slices, isDoughnut, isRose };
}
function renderPieChart(ctx, isDoughnut, isRose = false) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hoverIndex, hoverAnimProgress, hiddenSeries, pieHoverAmounts } = ctx;
  const geo = pieGeometry(options, hiddenSeries, theme, plotArea, progress, hoverIndex, hoverAnimProgress ?? 1, pieHoverAmounts ?? null);
  if (!geo) return;
  const { centerX, centerY, slices, maxRadius, innerRadius } = geo;
  const percentMode = options.piePercentMode === true;
  const total = geo.total;
  const labelItems = [];
  slices.forEach((s) => {
    const { data, color, startAngle, endAngle, midAngle, radius, roseRadius, offsetX, offsetY, hoverAmount } = s;
    // 图例点选补间里归零的扇区不画也不标注，避免零角度描边残影与「0.0%」标签
    if (!(data.value > 0) || endAngle - startAngle < 1e-6) return;
    // 焦点淡化（图例悬浮 / emphasis）：焦点扇区保持原样，其余降到 22%，与其它图型同一通道
    const alpha = focusAlpha(ctx, data.label || "");
    canvasCtx.save();
    canvasCtx.globalAlpha = alpha;
    canvasCtx.beginPath();
    if (isDoughnut) {
      const outerStartX = centerX + offsetX + Math.cos(startAngle) * radius;
      const outerStartY = centerY + offsetY + Math.sin(startAngle) * radius;
      canvasCtx.moveTo(outerStartX, outerStartY);
      canvasCtx.arc(centerX + offsetX, centerY + offsetY, radius, startAngle, endAngle);
      canvasCtx.arc(centerX + offsetX, centerY + offsetY, innerRadius, endAngle, startAngle, true);
      canvasCtx.closePath();
    } else {
      canvasCtx.moveTo(centerX + offsetX, centerY + offsetY);
      canvasCtx.arc(centerX + offsetX, centerY + offsetY, radius, startAngle, endAngle);
      canvasCtx.closePath();
    }
    canvasCtx.fillStyle = color;
    canvasCtx.fill();
    canvasCtx.strokeStyle = theme.backgroundColor;
    canvasCtx.lineWidth = 2;
    canvasCtx.stroke();
    if (hoverAmount > 0.01) {
      canvasCtx.strokeStyle = color;
      canvasCtx.lineWidth = 2 + 2 * hoverAmount;
      canvasCtx.globalAlpha = alpha * 0.5 * hoverAmount;
      canvasCtx.stroke();
    }
    canvasCtx.restore();
    if (progress > 0.9) {
      const percentage = (data.value / total * 100).toFixed(1);
      const text = percentMode ? `${percentage}%` : `${data.label || ""} (${percentage}%)`;
      labelItems.push({
        angle: midAngle,
        r: geo.isRose ? roseRadius : maxRadius,
        text,
        cx: centerX + offsetX,
        cy: centerY + offsetY,
        // 引线与图例/扇区同色，不再是统一黑灰线
        lineColor: color,
      });
    }
  });
  if (labelItems.length > 0 && progress > 0.9) {
    drawCalloutLabels(labelItems, { canvasCtx, centerX, centerY, plotArea, theme });
  }
  if (isDoughnut && options.gauge?.value !== void 0) {
    canvasCtx.save();
    canvasCtx.fillStyle = theme.textColor;
    canvasCtx.font = "bold 24px Inter, sans-serif";
    canvasCtx.textAlign = "center";
    canvasCtx.textBaseline = "middle";
    canvasCtx.fillText(options.gauge.value.toString(), centerX, centerY - 8);
    if (options.gauge.unit) {
      canvasCtx.font = "13px Inter, sans-serif";
      canvasCtx.fillStyle = theme.textColorSecondary;
      canvasCtx.fillText(options.gauge.unit, centerX, centerY + 14);
    }
    canvasCtx.restore();
  }
}
// 环形内半径口径（渲染与命中测试共用）：innerRadius 占比，缺省 0.6，顶到外缘留 5px
function doughnutInnerRadius(maxRadius, options) {
  return Math.max(0, Math.min(maxRadius - 5, maxRadius * (options.innerRadius || 0.6)));
}
/**
 * 饼族命中：几何与渲染共用 pieGeometry 一份口径（圆心、半径、起止角、抽出偏移）。
 * - 未悬浮的扇区按未抽出的几何判——画在哪就在哪命中；
 * - 当前已悬浮的扇区额外认它的「抽出后」几何（与未抽出几何取并集）：
 *   指针从扇区内缘被抽走后留下的空隙滑过不掉悬浮，顺着原外缘继续外移也仍命中它，
 *   不会在相邻扇区之间来回跳。旧实现只认未抽出几何，指针移到被抽出的扇区上反而
 *   落到别的扇区或落空，就是这个原因。
 */
function pieHitTest(plotArea, options, theme, hiddenSeries, x, y, hoverIndex = -1, hoverAnimProgress = 1, hoverAmounts = null) {
  const geo = pieGeometry(options, hiddenSeries, theme, plotArea, 1, hoverIndex, hoverAnimProgress, hoverAmounts);
  if (!geo) return null;
  const at = (slice, ox, oy) => {
    const dx = x - (geo.centerX + ox);
    const dy = y - (geo.centerY + oy);
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < slice.innerRadius || dist > slice.radius) return false;
    let a = Math.atan2(dy, dx) + Math.PI / 2;
    if (a < 0) a += Math.PI * 2;
    if (slice.endAngle - slice.startAngle < 1e-6) return false;
    return a >= slice.startAngle + Math.PI / 2 && a <= slice.endAngle + Math.PI / 2;
  };
  if (hoverIndex >= 0 && hoverIndex < geo.slices.length) {
    const s = geo.slices[hoverIndex];
    if (at(s, s.offsetX, s.offsetY) || at(s, 0, 0)) return { index: hoverIndex, slice: s };
  }
  // 从后往前找：与绘制顺序（后画的压在上）反序，重叠时命中最上层。
  // 正在抽出（悬浮量未归零）的扇区也认它当前抽出位置，指针跟着走不会掉悬停
  for (let i = geo.slices.length - 1; i >= 0; i--) {
    if (i === hoverIndex) continue;
    const s = geo.slices[i];
    if (s.hoverAmount > 0.05 && at(s, s.offsetX, s.offsetY)) return { index: i, slice: s };
    if (at(s, 0, 0)) return { index: i, slice: s };
  }
  return null;
}
function createScatterScale(scatterData, yRange, plotArea, axisOpts = {}) {
  // 非有限 x/y 不参与量程（NaN 会让轴刻度全 NaN、整图静默空白）
  const xValues = scatterData.map((d) => d.x).filter((v) => typeof v === "number" && Number.isFinite(v));
  const dMin = xValues.length ? minOf(xValues) : 0;
  const dMax = xValues.length ? maxOf(xValues) : 1;
  const range0 = dMax - dMin || 1;
  const pad = range0 * 0.05;
  const yPadding = (yRange.max - yRange.min) * 0.05;
  // xAxis.min/max 显式钉住对应边（不留留白），未提供的边保持数据域 + 5% 留白；
  // 刻度与点映射共用这一个标度（DESIGN §3.9 同源口径），min >= max 时兜底 +1 防除零
  const xMin = axisOpts.min != null ? axisOpts.min : dMin - pad;
  let xMax = axisOpts.max != null ? axisOpts.max : dMax + pad;
  if (!(xMax > xMin)) xMax = xMin + 1;
  return {
    xMin,
    xMax,
    toX(x) {
      return plotArea.x + (x - xMin) / (xMax - xMin) * plotArea.width;
    },
    toY(y) {
      const normalizedY = (y - yRange.min + yPadding) / (yRange.max - yRange.min + yPadding * 2);
      return plotArea.y + plotArea.height - normalizedY * plotArea.height;
    }
  };
}

/** 确定性抖动：同数据同偏移（重渲染不跳），只在绘制/命中坐标上散开重叠点 */
function jitterOffset(index, amount) {
  const s1 = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(index * 269.5 + 183.3) * 28001.8384;
  const fx = s1 - Math.floor(s1);
  const fy = s2 - Math.floor(s2);
  return [(fx - 0.5) * 2 * amount, (fy - 0.5) * 2 * amount];
}

/** 颜色通道分组：group 字段出现即按组聚合取系列色（首现顺序） */
function scatterGroupColors(scatterData, theme) {
  const map = /* @__PURE__ */ new Map();
  scatterData.forEach((d) => {
    if (!d.group || map.has(d.group)) return;
    map.set(d.group, theme.colors[map.size % theme.colors.length]);
  });
  return map;
}

function scatterPointColor(point, index, groupColors, theme) {
  if (point.color) return point.color;
  if (point.group && groupColors.has(point.group)) return groupColors.get(point.group);
  return theme.colors[index % theme.colors.length];
}

/**
 * 散点全量点位（含隐藏点，索引与 scatterData 对齐）：渲染与命中测试共用，
 * 抖动在这一层叠加，保证看到的和命中的是同一批坐标。
 */
function scatterPointPositions(scatterData, yRange, plotArea, options) {
  const scale = createScatterScale(scatterData, yRange, plotArea, options.xAxis || {});
  const jitter = Math.max(0, Math.min(20, Number(options.jitter) || 0));
  return scatterData.map((d, i) => {
    const [dx, dy] = jitter > 0 ? jitterOffset(i, jitter) : [0, 0];
    return [scale.toX(d.x) + dx, scale.toY(d.y) + dy];
  });
}

function renderScatterChart(ctx, yRange) {
  const { ctx: canvasCtx, theme, plotArea, options, hoverIndex, progress } = ctx;
  const scatterData = options.scatterData || [];
  if (scatterData.length === 0) return [];
  const groupColors = scatterGroupColors(scatterData, theme);
  const hiddenByLabel = (point, i) =>
    ctx.hiddenSeries.has(point.label || `P${i + 1}`) || (point.group && ctx.hiddenSeries.has(point.group));
  // 四象限参考线（DESIGN §3.9）：十字虚线 + 角标签，先于数据绘制
  const quadrant = options.quadrant;
  if (quadrant && quadrant.show !== false) {
    const scale = createScatterScale(scatterData, yRange, plotArea, options.xAxis || {});
    const xs = scatterData.map((d) => d.x);
    const ys = scatterData.map((d) => d.y);
    const xMid = quadrant.xMid ?? xs.reduce((s, v) => s + v, 0) / xs.length;
    const yMid = quadrant.yMid ?? ys.reduce((s, v) => s + v, 0) / ys.length;
    const midX = scale.toX(xMid);
    const midY = scale.toY(yMid);
    canvasCtx.save();
    canvasCtx.strokeStyle = theme.textColorSecondary;
    canvasCtx.globalAlpha = 0.55;
    canvasCtx.lineWidth = 1;
    canvasCtx.setLineDash([4, 4]);
    canvasCtx.beginPath();
    canvasCtx.moveTo(midX, plotArea.y);
    canvasCtx.lineTo(midX, plotArea.y + plotArea.height);
    canvasCtx.moveTo(plotArea.x, midY);
    canvasCtx.lineTo(plotArea.x + plotArea.width, midY);
    canvasCtx.stroke();
    canvasCtx.setLineDash([]);
    if (Array.isArray(quadrant.labels)) {
      canvasCtx.font = "italic 11px Inter, sans-serif";
      canvasCtx.fillStyle = theme.textColorSecondary;
      const inset = 8;
      const spots = [
        [plotArea.x + inset, plotArea.y + 14, "left"],
        [plotArea.x + plotArea.width - inset, plotArea.y + 14, "right"],
        [plotArea.x + inset, plotArea.y + plotArea.height - 6, "left"],
        [plotArea.x + plotArea.width - inset, plotArea.y + plotArea.height - 6, "right"],
      ];
      spots.forEach(([x, y, align], li) => {
        const text = quadrant.labels[li];
        if (!text) return;
        canvasCtx.textAlign = align;
        canvasCtx.textBaseline = li < 2 ? "top" : "bottom";
        canvasCtx.fillText(text, x, y);
      });
    }
    canvasCtx.restore();
  }
  const positions = scatterPointPositions(scatterData, yRange, plotArea, options);
  const points = [];
  const yFactor = Math.min(progress * 1.2, 1);
  scatterData.forEach((point, i) => {
    // 图例点选按 label / group 隐藏；占位 NaN 保持返回点数组与 scatterData 索引对齐（命中测试自动跳过）
    if (hiddenByLabel(point, i)) {
      points.push([NaN, NaN]);
      return;
    }
    const [x, finalY] = positions[i];
    const animatedY = plotArea.y + plotArea.height - (plotArea.y + plotArea.height - finalY) * yFactor;
    points.push([x, animatedY]);
    const size = (point.size || 6) * Math.min(yFactor * 1.5, 1);
    const color = scatterPointColor(point, i, groupColors, theme);
    // 逐点悬浮量：进入/离开按 220ms 缓动，半径/描边/外环随量渐变（不再瞬间跳大）
    const h = hoverAmountAt(ctx, i);
    const isHover = h > 0.01;
    canvasCtx.save();
    canvasCtx.globalAlpha = focusAlpha(ctx, point.group || point.label || "");
    canvasCtx.beginPath();
    canvasCtx.arc(x, animatedY, size + 2 * h, 0, Math.PI * 2);
    canvasCtx.fillStyle = color + alphaHex(0.5 + 0.3 * h);
    canvasCtx.fill();
    canvasCtx.strokeStyle = color;
    canvasCtx.lineWidth = 1.5 + 0.5 * h;
    canvasCtx.stroke();
    if (isHover) {
      canvasCtx.save();
      canvasCtx.globalAlpha *= h;
      canvasCtx.beginPath();
      canvasCtx.arc(x, animatedY, size + 2 + 4 * h, 0, Math.PI * 2);
      canvasCtx.strokeStyle = color + "40";
      canvasCtx.lineWidth = 2;
      canvasCtx.stroke();
      canvasCtx.restore();
    }
    canvasCtx.restore();
  });
  // 点标注（DESIGN §3.9）：11px 次要色右上偏移，重叠的让位不画
  if (options.pointLabels === true && progress > 0.9) {
    canvasCtx.save();
    canvasCtx.font = "11px Inter, sans-serif";
    canvasCtx.fillStyle = theme.textColorSecondary;
    const rects = [];
    scatterData.forEach((point, i) => {
      if (hiddenByLabel(point, i) || !point.label) {
        rects.push({ x: 0, y: 0, width: 0, height: 0 });
        return;
      }
      const [x, y] = positions[i];
      const w = canvasCtx.measureText(point.label).width;
      rects.push({ x: x + 4, y: y - 20, width: w + 4, height: 13 });
    });
    const visible = layoutLabelsAvoidOverlap(rects);
    scatterData.forEach((point, i) => {
      if (!visible[i] || hiddenByLabel(point, i) || !point.label) return;
      const [x, y] = positions[i];
      canvasCtx.textAlign = "left";
      canvasCtx.textBaseline = "bottom";
      canvasCtx.fillText(point.label, x + 6, y - 6);
    });
    canvasCtx.restore();
  }
  return [points];
}

/* ─── 分面散点：按 group 切小倍数网格，每格独立量程（DESIGN §3.9）─── */
function computeFacetGrids(scatterData, plotArea, options) {
  const grouped = /* @__PURE__ */ new Map();
  scatterData.forEach((d) => {
    const key = d.group || "全部";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(d);
  });
  const names = [...grouped.keys()];
  if (names.length <= 1) return null;
  const cols = Math.ceil(Math.sqrt(names.length));
  const rows = Math.ceil(names.length / cols);
  const cellW = plotArea.width / cols;
  const cellH = plotArea.height / rows;
  const pad = { left: 30, right: 8, top: 24, bottom: 22 };
  const facets = names.map((name, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const data = grouped.get(name);
    const xs = data.map((d) => d.x).filter((v) => typeof v === "number" && Number.isFinite(v));
    const ys = data.map((d) => d.y).filter((v) => typeof v === "number" && Number.isFinite(v));
    const xMin = xs.length ? minOf(xs) : 0;
    const xMax = xs.length ? maxOf(xs) : 1;
    const yMin = ys.length ? minOf(ys) : 0;
    const yMax = ys.length ? maxOf(ys) : 1;
    const xPad = (xMax - xMin || 1) * 0.08;
    const yPad = (yMax - yMin || 1) * 0.08;
    const outer = { x: plotArea.x + col * cellW, y: plotArea.y + row * cellH, width: cellW, height: cellH };
    const area = {
      x: outer.x + pad.left,
      y: outer.y + pad.top,
      width: Math.max(20, cellW - pad.left - pad.right),
      height: Math.max(20, cellH - pad.top - pad.bottom),
    };
    const toX = (v) => area.x + (v - xMin + xPad) / (xMax - xMin + xPad * 2) * area.width;
    const toY = (v) => area.y + area.height - (v - yMin + yPad) / (yMax - yMin + yPad * 2) * area.height;
    return { name, data, outer, area, xMin, xMax, yMin, yMax, toX, toY };
  });
  return { facets, cols, rows, cellW, cellH, options };
}

function renderScatterFacetChart(ctx, yRange) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hoverIndex } = ctx;
  const scatterData = options.scatterData || [];
  const grid = computeFacetGrids(scatterData, plotArea, options);
  if (!grid) return renderScatterChart(ctx, yRange);
  const yFactor = Math.min(progress * 1.2, 1);
  grid.facets.forEach((facet) => {
    const { area } = facet;
    canvasCtx.save();
    // 格边框 + 标题
    canvasCtx.strokeStyle = theme.gridColor;
    canvasCtx.lineWidth = 1;
    canvasCtx.strokeRect(area.x, area.y, area.width, area.height);
    canvasCtx.fillStyle = theme.textColor;
    canvasCtx.font = "600 11px Inter, sans-serif";
    canvasCtx.textAlign = "center";
    canvasCtx.textBaseline = "bottom";
    canvasCtx.fillText(facet.name, area.x + area.width / 2, area.y - 5);
    // 迷你刻度：x 3 档 + y 3 档（10px 次要色）
    canvasCtx.font = "10px Inter, sans-serif";
    canvasCtx.fillStyle = theme.textColorSecondary;
    for (let k = 0; k <= 2; k++) {
      const v = facet.yMin + (facet.yMax - facet.yMin) * k / 2;
      const y = facet.toY(v);
      canvasCtx.textAlign = "right";
      canvasCtx.textBaseline = "middle";
      canvasCtx.fillText(formatTickShort(v), area.x - 5, y);
      const xv = facet.xMin + (facet.xMax - facet.xMin) * k / 2;
      const x = facet.toX(xv);
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "top";
      canvasCtx.fillText(formatTickShort(xv), x, area.y + area.height + 5);
    }
    // 点
    facet.data.forEach((point, i) => {
      const x = facet.toX(point.x);
      const finalY = facet.toY(point.y);
      const y = area.y + area.height - (area.y + area.height - finalY) * yFactor;
      const globalIdx = scatterData.indexOf(point);
      const size = (point.size || 5) * Math.min(yFactor * 1.5, 1);
      // 取色与命中侧同一口径（全量索引）：tooltip 色块与渲染 fill 一致，同格内颜色仍多样
      const color = point.color || theme.colors[globalIdx % theme.colors.length];
      // 分面散点同样走逐点悬浮量（同分面/换分面切换都缓动）
      const h = hoverAmountAt(ctx, globalIdx);
      canvasCtx.beginPath();
      canvasCtx.arc(x, y, size + 2 * h, 0, Math.PI * 2);
      canvasCtx.fillStyle = color + alphaHex(0.6 + 0.2 * h);
      canvasCtx.fill();
      canvasCtx.strokeStyle = color;
      canvasCtx.lineWidth = 1;
      canvasCtx.stroke();
    });
    canvasCtx.restore();
  });
  // renderChart 会读返回的 points 数组做准线命中，分面必须回空数组（漏返回曾致整页报错）
  return [];
}

function formatTickShort(v) {
  if (Number.isInteger(v)) return String(v);
  const abs = Math.abs(v);
  if (abs >= 1000) return `${(v / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return parseFloat(v.toFixed(1)).toString();
}

/* ─── 散点矩阵：matrixFields × matrixData 的 n×n 小倍数（DESIGN §3.9）─── */
function computeMatrixCells(plotArea, fields) {
  const n = fields.length;
  if (n === 0) return [];
  const gap = 8;
  const cellW = (plotArea.width - gap * (n - 1)) / n;
  const cellH = (plotArea.height - gap * (n - 1)) / n;
  const cells = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      cells.push({
        row: r,
        col: c,
        xField: fields[c],
        yField: fields[r],
        x: plotArea.x + c * (cellW + gap),
        y: plotArea.y + r * (cellH + gap),
        width: cellW,
        height: cellH,
      });
    }
  }
  return cells;
}

function matrixFieldExtent(records, field) {
  const values = records.map((r) => r[field]).filter((v) => typeof v === "number" && Number.isFinite(v));
  if (values.length === 0) return { min: 0, max: 1 };
  const min = minOf(values);
  const max = maxOf(values);
  const pad = (max - min || 1) * 0.08;
  return { min: min - pad, max: max + pad };
}

function renderScatterMatrixChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, hoverIndex, progress } = ctx;
  const fields = options.matrixFields || [];
  const records = options.matrixData || [];
  if (fields.length === 0 || records.length === 0) return;
  const cells = computeMatrixCells(plotArea, fields);
  const extents = /* @__PURE__ */ new Map();
  fields.forEach((f) => extents.set(f, matrixFieldExtent(records, f)));
  cells.forEach((cell, ci) => {
    // 逐格悬浮量：格子边框变深与点放大都随量缓动（切换格不再瞬切）
    const cellHover = hoverAmountAt(ctx, ci);
    canvasCtx.save();
    canvasCtx.strokeStyle = cellHover > 0.01 ? mixColor(theme.gridColor, cellHover, theme.textColorSecondary) : theme.gridColor;
    canvasCtx.lineWidth = 1 + 0.5 * cellHover;
    roundRectPath(canvasCtx, cell.x, cell.y, cell.width, cell.height, 3);
    canvasCtx.stroke();
    if (cell.row === cell.col) {
      // 对角格：字段名
      canvasCtx.fillStyle = theme.textColor;
      canvasCtx.font = "600 11px Inter, sans-serif";
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "middle";
      canvasCtx.fillText(cell.yField, cell.x + cell.width / 2, cell.y + cell.height / 2);
      canvasCtx.restore();
      return;
    }
    const ext = extents;
    const px = (v) => cell.x + 5 + (v - ext.get(cell.xField).min) / (ext.get(cell.xField).max - ext.get(cell.xField).min) * (cell.width - 10);
    const py = (v) => cell.y + cell.height - 5 - (v - ext.get(cell.yField).min) / (ext.get(cell.yField).max - ext.get(cell.yField).min) * (cell.height - 10);
    records.forEach((record) => {
      const xv = record[cell.xField];
      const yv = record[cell.yField];
      if (typeof xv !== "number" || typeof yv !== "number") return;
      canvasCtx.beginPath();
      canvasCtx.arc(px(xv), py(yv), 2.5 + cellHover, 0, Math.PI * 2);
      canvasCtx.fillStyle = record.color || theme.colors[0];
      canvasCtx.globalAlpha = Math.min(1, progress + 0.2) * 0.8;
      canvasCtx.fill();
      canvasCtx.globalAlpha = 1;
    });
    canvasCtx.restore();
  });
}

function roundRectPath(canvasCtx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  canvasCtx.beginPath();
  canvasCtx.moveTo(x + rr, y);
  canvasCtx.arcTo(x + w, y, x + w, y + h, rr);
  canvasCtx.arcTo(x + w, y + h, x, y + h, rr);
  canvasCtx.arcTo(x, y + h, x, y, rr);
  canvasCtx.arcTo(x, y, x + w, y, rr);
  canvasCtx.closePath();
}

/** 线性拟合：返回预测函数与 R²（趋势线标注与按组回归共用） */
function linearFit(xs, ys) {
  const n = xs.length;
  if (n < 2) return null;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (sxx < 1e-12) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = syy < 1e-12 ? 1 : (sxy * sxy) / (sxx * syy);
  return { predict: (x) => intercept + slope * x, r2 };
}

function renderScatterTrendline(ctx, yRange) {
  const { ctx: canvasCtx, plotArea, options, theme } = ctx;
  const trendType = options.scatterTrendline;
  if (!trendType) return;
  const scatterData = options.scatterData || [];
  if (scatterData.length < 2) return;
  const scale = createScatterScale(scatterData, yRange, plotArea);
  const xs = scatterData.map((d) => d.x);
  const ys = scatterData.map((d) => d.y);
  const n = xs.length;
  function solveLeastSquares(degree) {
    const size = degree + 1;
    const A = [];
    const b = [];
    for (let row = 0; row < size; row++) {
      A.push(new Array(size).fill(0));
      b.push(0);
    }
    for (let i = 0; i < n; i++) {
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          A[row][col] += Math.pow(xs[i], row + col);
        }
        b[row] += ys[i] * Math.pow(xs[i], row);
      }
    }
    for (let col = 0; col < size; col++) {
      let pivot = col;
      for (let row = col + 1; row < size; row++) {
        if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
      }
      if (Math.abs(A[pivot][col]) < 1e-12) return null;
      [A[col], A[pivot]] = [A[pivot], A[col]];
      [b[col], b[pivot]] = [b[pivot], b[col]];
      for (let row = col + 1; row < size; row++) {
        const factor = A[row][col] / A[col][col];
        for (let k = col; k < size; k++) A[row][k] -= factor * A[col][k];
        b[row] -= factor * b[col];
      }
    }
    const coeffs = new Array(size).fill(0);
    for (let row = size - 1; row >= 0; row--) {
      let sum = b[row];
      for (let k = row + 1; k < size; k++) sum -= A[row][k] * coeffs[k];
      coeffs[row] = sum / A[row][row];
    }
    return coeffs;
  }
  /** 按组回归（trendlinePerGroup）：每组一条线，颜色跟组色 */
  const groupColors = scatterGroupColors(scatterData, ctx.theme);
  const perGroup = options.trendlinePerGroup === true && groupColors.size > 1;
  const lines = [];
  if (trendType === "linear" && perGroup) {
    const groups = /* @__PURE__ */ new Map();
    scatterData.forEach((d) => {
      const key = d.group || "全部";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    });
    groups.forEach((pts, name) => {
      if (pts.length < 2) return;
      const fit = linearFit(pts.map((p) => p.x), pts.map((p) => p.y));
      if (fit) lines.push({ predict: fit.predict, r2: fit.r2, color: groupColors.get(name) || groupColors.get([...groups.keys()][0]), count: pts.length });
    });
  } else {
    let fitted = null;
    let r2 = null;
    if (trendType === "linear") {
      const fit = linearFit(xs, ys);
      if (fit) {
        fitted = fit.predict;
        r2 = fit.r2;
      } else {
        const c = solveLeastSquares(1);
        if (c) fitted = (x) => c[0] + c[1] * x;
      }
    } else if (trendType === "poly") {
      if (scatterData.length < 3) return;
      const c = solveLeastSquares(2);
      if (c) fitted = (x) => c[0] + c[1] * x + c[2] * x * x;
    } else if (trendType === "exp") {
      const positive = scatterData.filter((d) => d.y > 0);
      if (positive.length < 2) return;
      const lxs = positive.map((d) => d.x);
      const lys = positive.map((d) => Math.log(d.y));
      const m = lxs.length;
      const sumX = lxs.reduce((s, v) => s + v, 0);
      const sumY = lys.reduce((s, v) => s + v, 0);
      const sumXX = lxs.reduce((s, v) => s + v * v, 0);
      const sumXY = lxs.reduce((s, v, i) => s + v * lys[i], 0);
      const denom = m * sumXX - sumX * sumX;
      if (Math.abs(denom) < 1e-12) return;
      const b = (m * sumXY - sumX * sumY) / denom;
      const a = Math.exp((sumY - b * sumX) / m);
      fitted = (x) => a * Math.exp(b * x);
    }
    const trendColor = theme?.colors?.[5] || theme?.colors?.[0] || "#8b5cf6";
    if (fitted) lines.push({ predict: fitted, r2, color: trendColor });
  }
  if (lines.length === 0) return;
  const xStart = scale.xMin;
  const xEnd = scale.xMax;
  const steps = 60;
  const yFactor = Math.min(ctx.progress * 1.2, 1);
  canvasCtx.save();
  canvasCtx.setLineDash([6, 4]);
  lines.forEach((line) => {
    canvasCtx.strokeStyle = line.color;
    canvasCtx.globalAlpha = 0.9;
    canvasCtx.lineWidth = 1.5;
    canvasCtx.beginPath();
    let started = false;
    let lastX = 0;
    let lastY = 0;
    for (let s = 0; s <= steps; s++) {
      const x = xStart + (xEnd - xStart) * s / steps;
      const y = line.predict(x);
      if (!Number.isFinite(y)) continue;
      const px = scale.toX(x);
      const finalY = scale.toY(y);
      const py = plotArea.y + plotArea.height - (plotArea.y + plotArea.height - finalY) * yFactor;
      if (!started) {
        canvasCtx.moveTo(px, py);
        started = true;
      } else {
        canvasCtx.lineTo(px, py);
      }
      lastX = px;
      lastY = py;
    }
    canvasCtx.stroke();
    // R² 标注（DESIGN §3.9）：10px 次要色缀在线末端上方
    if (line.r2 != null && ctx.progress > 0.9) {
      canvasCtx.font = "10px Inter, sans-serif";
      canvasCtx.fillStyle = ctx.theme.textColorSecondary;
      canvasCtx.textAlign = "right";
      canvasCtx.textBaseline = "bottom";
      canvasCtx.fillText(`R²=${line.r2.toFixed(2)}`, Math.min(lastX, plotArea.x + plotArea.width - 4), Math.max(lastY - 6, plotArea.y + 10));
    }
  });
  canvasCtx.setLineDash([]);
  canvasCtx.restore();
}
/**
 * 雷达几何：圆心取绘图区中心；半径按各维度标签的真实文字包围盒反推（语义同雷达
 * 标签对齐 / baseline 规则），让六边形主体尽量撑满可用空间、同时标签不出绘图区。
 * 渲染、命中与键盘巡历共用这一份口径；旧实现固定扣 30px，窄高容器里主体偏小。
 */
function computeRadarGeometry(plotArea, options) {
  const indicators = options.radarIndicators || [];
  const centerX = plotArea.x + plotArea.width / 2;
  const centerY = plotArea.y + plotArea.height / 2;
  const labelOffset = options.radarLabelOffset ?? 12;
  if (indicators.length === 0) {
    return { centerX, centerY, radius: 0, angleStep: 0, labelOffset };
  }
  const angleStep = Math.PI * 2 / indicators.length;
  const inset = 2;
  const fontH = 12;
  let radius = Math.max(0, Math.min(plotArea.width, plotArea.height) / 2 - 4);
  const left = plotArea.x + inset;
  const right = plotArea.x + plotArea.width - inset;
  const top = plotArea.y + inset;
  const bottom = plotArea.y + plotArea.height - inset;
  indicators.forEach((ind, i) => {
    const angle = i * angleStep - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const width = estimateTextWidth(String(ind?.name ?? ""), 12);
    const x0 = cos > 0.1 ? 0 : cos < -0.1 ? -width : -width / 2;
    const x1 = cos > 0.1 ? width : cos < -0.1 ? 0 : width / 2;
    const y0 = sin > 0.1 ? 0 : sin < -0.1 ? -fontH : -fontH / 2;
    const y1 = sin > 0.1 ? fontH : sin < -0.1 ? 0 : fontH / 2;
    if (cos > 1e-6) radius = Math.min(radius, (right - centerX - x1) / cos - labelOffset);
    else if (cos < -1e-6) radius = Math.min(radius, (left - centerX - x0) / cos - labelOffset);
    if (sin > 1e-6) radius = Math.min(radius, (bottom - centerY - y1) / sin - labelOffset);
    else if (sin < -1e-6) radius = Math.min(radius, (top - centerY - y0) / sin - labelOffset);
  });
  radius = Math.max(24, radius);
  return { centerX, centerY, radius, angleStep, labelOffset };
}
function renderRadarChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress } = ctx;
  const indicators = options.radarIndicators || [];
  const series = options.radarSeries || [];
  if (indicators.length === 0 || series.length === 0) return;
  const { centerX, centerY, radius, angleStep, labelOffset } = computeRadarGeometry(plotArea, options);
  // 环底色（DESIGN §3.1）：同心圆环带交替浓淡（参考 AntV 雷达示例），由外向内叠画
  if (options.radarRingFill === true) {
    canvasCtx.save();
    canvasCtx.fillStyle = theme.gridColor;
    for (let level = 5; level >= 1; level--) {
      canvasCtx.globalAlpha = level % 2 === 1 ? 0.5 : 0.22;
      canvasCtx.beginPath();
      canvasCtx.arc(centerX, centerY, radius * level / 5, 0, Math.PI * 2);
      canvasCtx.fill();
    }
    canvasCtx.restore();
  }
  canvasCtx.save();
  canvasCtx.strokeStyle = theme.gridColor;
  canvasCtx.lineWidth = 1;
  for (let level = 1; level <= 5; level++) {
    const levelRadius = radius * level / 5;
    canvasCtx.beginPath();
    for (let i = 0; i <= indicators.length; i++) {
      const angle = i * angleStep - Math.PI / 2;
      const x = centerX + Math.cos(angle) * levelRadius;
      const y = centerY + Math.sin(angle) * levelRadius;
      if (i === 0) canvasCtx.moveTo(x, y);
      else canvasCtx.lineTo(x, y);
    }
    canvasCtx.closePath();
    canvasCtx.stroke();
  }
  for (let i = 0; i < indicators.length; i++) {
    const angle = i * angleStep - Math.PI / 2;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    canvasCtx.beginPath();
    canvasCtx.moveTo(centerX, centerY);
    canvasCtx.lineTo(x, y);
    canvasCtx.stroke();
  }
  // 轴线悬浮高亮（DESIGN §3.1）：被悬浮的维度轴升至主文字色，逐维度量缓动
  indicators.forEach((_, i) => {
    const h = hoverAmountAt(ctx, i);
    if (h <= 0.01) return;
    const angle = i * angleStep - Math.PI / 2;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    canvasCtx.save();
    canvasCtx.globalAlpha = 0.4 + 0.6 * h;
    canvasCtx.strokeStyle = theme.textColor;
    canvasCtx.lineWidth = 1.5;
    canvasCtx.beginPath();
    canvasCtx.moveTo(centerX, centerY);
    canvasCtx.lineTo(x, y);
    canvasCtx.stroke();
    canvasCtx.restore();
  });
  // 任一维度的悬浮量峰值：驱动面积渐变浓度与轮廓线宽平滑变化
  let radarHoverAny = 0;
  for (let i = 0; i < indicators.length; i++) {
    const h = hoverAmountAt(ctx, i);
    if (h > radarHoverAny) radarHoverAny = h;
  }
  canvasCtx.restore();
  // 所有维度同 max 时在最上轴旁标环刻度（各维度各自定 max 则省略，避免歧义）
  const sharedMax = indicators[0].max;
  const sharedMin = indicators[0].min || 0;
  const sameScale = sharedMax != null
    && indicators.every((ind) => (ind.max ?? sharedMax) === sharedMax && (ind.min || 0) === sharedMin);
  if (sameScale) {
    canvasCtx.save();
    canvasCtx.fillStyle = theme.textColorSecondary;
    canvasCtx.font = "10px Inter, sans-serif";
    canvasCtx.textAlign = "left";
    canvasCtx.textBaseline = "middle";
    for (let level = 1; level <= 5; level++) {
      const v = sharedMin + (sharedMax - sharedMin) * level / 5;
      canvasCtx.fillText(Number.isInteger(sharedMax) ? String(Math.round(v)) : v.toFixed(1), centerX + 5, centerY - radius * level / 5);
    }
    canvasCtx.restore();
  }
  canvasCtx.save();
  canvasCtx.font = "12px Inter, sans-serif";
  indicators.forEach((indicator, i) => {
    const angle = i * angleStep - Math.PI / 2;
    const labelRadius = radius + labelOffset;
    const x = centerX + Math.cos(angle) * labelRadius;
    const y = centerY + Math.sin(angle) * labelRadius;
    // 逐维度悬浮量：标签转主色/加粗随量缓动（切换维度时旧标签缓退、新标签缓进）
    const axisHover = hoverAmountAt(ctx, i);
    const isAxisHover = axisHover > 0.5;
    canvasCtx.fillStyle = axisHover > 0.01 ? mixColor(theme.textColorSecondary, axisHover, theme.textColor) : theme.textColorSecondary;
    canvasCtx.font = isAxisHover ? "600 12px Inter, sans-serif" : "12px Inter, sans-serif";
    canvasCtx.textAlign = Math.cos(angle) > 0.1 ? "left" : Math.cos(angle) < -0.1 ? "right" : "center";
    canvasCtx.textBaseline = Math.sin(angle) > 0.1 ? "top" : Math.sin(angle) < -0.1 ? "bottom" : "middle";
    canvasCtx.fillText(indicator.name, x, y);
  });
  canvasCtx.restore();
  const stacked = options.radarStacked === true;
  const cumulativeData = [];
  if (stacked) {
    series.forEach((s, si) => {
      cumulativeData.push(
        s.data.map((_, i) => {
          let sum = 0;
          for (let k = 0; k <= si; k++) {
            const sk = series[k];
            if (ctx.hiddenSeries.has(sk.name)) continue;
            const ind = indicators[i];
            const min = ind.min || 0;
            sum += Math.max(0, (sk.data[i] || 0) - min);
          }
          return sum;
        })
      );
    });
  }
  series.forEach((s, seriesIndex) => {
    if (ctx.hiddenSeries.has(s.name)) return;
    const color = s.color || theme.colors[seriesIndex % theme.colors.length];
    const alpha = focusAlpha(ctx, s.name);
    const points = [];
    s.data.forEach((value, i) => {
      const indicator = indicators[i];
      const min = indicator.min || 0;
      const max = indicator.max;
      const span = max - min;
      const angle = i * angleStep - Math.PI / 2;
      const targetValue = stacked ? cumulativeData[seriesIndex]?.[i] ?? 0 : value - min;
      const r = radius * Math.min(1, Math.max(0, span > 0 ? targetValue / span : 0)) * progress;
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;
      points.push([x, y]);
    });
    if (s.area !== false) {
      canvasCtx.save();
      canvasCtx.globalAlpha = alpha;
      canvasCtx.beginPath();
      points.forEach((p, i) => {
        if (i === 0) canvasCtx.moveTo(p[0], p[1]);
        else canvasCtx.lineTo(p[0], p[1]);
      });
      canvasCtx.closePath();
      // 与面积图同标准：纵向渐变 @25% → @3%，多系列叠加不糊
      if (/^#[0-9a-fA-F]{6}$/.test(color)) {
        const grad = canvasCtx.createLinearGradient(0, centerY - radius, 0, centerY + radius);
        grad.addColorStop(0, color + alphaHex(0.25 + 0.1 * radarHoverAny));
        grad.addColorStop(1, color + "08");
        canvasCtx.fillStyle = grad;
      } else {
        canvasCtx.fillStyle = color;
        canvasCtx.globalAlpha = alpha * 0.18;
      }
      canvasCtx.fill();
      canvasCtx.restore();
    }
    const isFocus = ctx.focusSeries === s.name;
    canvasCtx.save();
    canvasCtx.globalAlpha = alpha;
    canvasCtx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) canvasCtx.moveTo(p[0], p[1]);
      else canvasCtx.lineTo(p[0], p[1]);
    });
    canvasCtx.closePath();
    canvasCtx.strokeStyle = color;
    canvasCtx.lineWidth = isFocus ? 2.5 : 1.5 + radarHoverAny;
    canvasCtx.stroke();
    canvasCtx.restore();
    canvasCtx.save();
    canvasCtx.globalAlpha = alpha;
    const showSymbol = s.showSymbol === true;
    points.forEach((p, i) => {
      // 逐点悬浮量：外环淡入、实心点放大随量缓动（切换维度时旧点缓退、新点缓进）
      const h = hoverAmountAt(ctx, i);
      const isHover = h > 0.01;
      if (!showSymbol && !isHover) return;
      canvasCtx.beginPath();
      canvasCtx.arc(p[0], p[1], 3 + 3 * h, 0, Math.PI * 2);
      canvasCtx.fillStyle = isHover ? mixColor(color, h, theme.backgroundColor) : theme.backgroundColor;
      canvasCtx.fill();
      canvasCtx.strokeStyle = color;
      canvasCtx.lineWidth = 2;
      if (isHover) {
        canvasCtx.save();
        canvasCtx.globalAlpha *= h;
        canvasCtx.beginPath();
        canvasCtx.arc(p[0], p[1], 6 + 4 * h, 0, Math.PI * 2);
        canvasCtx.strokeStyle = color + "40";
        canvasCtx.lineWidth = 2;
        canvasCtx.stroke();
        canvasCtx.restore();
      }
    });
    canvasCtx.restore();
  });
  // 轴悬浮时的顶点强调（DESIGN §3.1）：各可见系列在该维度的顶点画实心点
  // 逐个已悬浮维度画（逐维度量 0..1）：切换维度时旧维度顶点缓退、新维度缓进
  indicators.forEach((indicator, hoverIdx) => {
    const t = hoverAmountAt(ctx, hoverIdx);
    if (t > 0.01) {
      series.forEach((s, seriesIndex) => {
        if (ctx.hiddenSeries.has(s.name)) return;
        const color = s.color || theme.colors[seriesIndex % theme.colors.length];
        const min = indicator.min || 0;
        const span = (indicator.max ?? 0) - min;
        const value = s.data[hoverIdx] || 0;
        const r = radius * Math.min(1, Math.max(0, span > 0 ? (value - min) / span : 0)) * progress;
        const angle = hoverIdx * angleStep - Math.PI / 2;
        const x = centerX + Math.cos(angle) * r;
        const y = centerY + Math.sin(angle) * r;
        canvasCtx.save();
        canvasCtx.globalAlpha = t;
        canvasCtx.beginPath();
        canvasCtx.arc(x, y, 3.5, 0, Math.PI * 2);
        canvasCtx.fillStyle = color;
        canvasCtx.fill();
        canvasCtx.strokeStyle = theme.backgroundColor;
        canvasCtx.lineWidth = 1.5;
        canvasCtx.stroke();
        canvasCtx.restore();
      });
    }
  });
}
export {
  buildPieSlices,
  pieGeometry,
  pieHitTest,
  pieSliceColor,
  monotoneTangents,
  computeFacetGrids,
  computeMatrixCells,
  computePieMaxRadius,
  computeRadarGeometry,
  createScatterScale,
  doughnutInnerRadius,
  linearFit,
  matrixFieldExtent,
  renderBarChart,
  renderHorizontalBarChart,
  renderLineChart,
  renderPieChart,
  renderRadarChart,
  renderScatterChart,
  renderScatterFacetChart,
  renderScatterMatrixChart,
  renderScatterTrendline,
  scatterGroupColors,
  scatterPointPositions
};
