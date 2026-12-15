import {
  roundRect,
  drawLabelWithBg,
  calculateTicks,
  getContrastText,
  mixColor,
  buildSeriesColorIndex,
  isMissingValue,
  hoverAmountAt,
  hierarchyDepthColor,
  drawHierarchyLabel,
  fitTextInBlock
} from "./core";
import { INTERACTION } from "../interactions";
import { maxOf, minOf } from "../extent";
function sturgesBinCount(n) {
  return Math.max(3, Math.ceil(Math.log2(n) + 1));
}
function computeBins(options, hiddenSeries) {
  const binConfig = options.binConfig || {};
  const visibleSeries = (options.series || []).filter((s) => !hiddenSeries.has(s.name));
  const allValues = [];
  visibleSeries.forEach((s) => {
    // 循环 push：push(...arr) 展开大数组（10 万+ 样本）会触发 RangeError
    const data = s.data || [];
    for (let i = 0; i < data.length; i++) {
      if (!isMissingValue(data[i])) allValues.push(data[i]);
    }
  });
  if (allValues.length === 0) return null;
  const dataMin = minOf(allValues);
  const dataMax = maxOf(allValues);
  const range = dataMax - dataMin || 1;
  let bins;
  if (binConfig.bins && binConfig.bins.length > 1) {
    bins = binConfig.bins;
  } else {
    const count = binConfig.binCount || sturgesBinCount(allValues.length);
    const step = range / count;
    bins = [];
    for (let i = 0; i <= count; i++) bins.push(dataMin + i * step);
  }
  const frequencies = new Array(bins.length - 1).fill(0);
  allValues.forEach((v) => {
    for (let i = 0; i < bins.length - 1; i++) {
      if (v >= bins[i] && (v < bins[i + 1] || i === bins.length - 2 && v <= bins[i + 1])) {
        frequencies[i]++;
        break;
      }
    }
  });
  const density = binConfig.density;
  const displayValues = density ? frequencies.map((f, i) => f / (bins[i + 1] - bins[i])) : frequencies;
  return { bins, frequencies, displayValues };
}
function renderBinChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, valueFormatter } = ctx;
  const result = computeBins(options, ctx.hiddenSeries);
  if (!result) return;
  const { bins, frequencies, displayValues } = result;
  const dataMin = bins[0];
  const dataMax = bins[bins.length - 1];
  const range = dataMax - dataMin || 1;
  const maxFreq = maxOf(displayValues, 1);
  const binCount = bins.length - 1;
  const barGap = 2;
  const barWidth = (plotArea.width - barGap * (binCount - 1)) / binCount;
  const yTicks = calculateTicks(0, maxFreq, 5);
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "12px Inter, sans-serif";
  canvasCtx.textAlign = "right";
  canvasCtx.textBaseline = "middle";
  canvasCtx.strokeStyle = theme.gridColor;
  yTicks.forEach((tick) => {
    const y = plotArea.y + plotArea.height - tick / maxFreq * plotArea.height;
    canvasCtx.setLineDash([4, 4]);
    canvasCtx.beginPath();
    canvasCtx.moveTo(plotArea.x, y);
    canvasCtx.lineTo(plotArea.x + plotArea.width, y);
    canvasCtx.stroke();
    canvasCtx.fillText(
      Number.isInteger(tick) ? tick.toString() : parseFloat(tick.toFixed(2)).toString(),
      plotArea.x - 10,
      y
    );
  });
  canvasCtx.setLineDash([]);
  canvasCtx.restore();
  displayValues.forEach((freq, i) => {
    const x = plotArea.x + i * (barWidth + barGap);
    const barHeight = freq / maxFreq * plotArea.height * progress;
    const y = plotArea.y + plotArea.height - barHeight;
    // 逐柱悬浮量：切换柱时旧柱缓退、新柱缓进
    const hoverAmt = hoverAmountAt(ctx, i);
    const color = theme.colors[0];
    canvasCtx.save();
    roundRect(canvasCtx, x, y, barWidth, Math.max(0, barHeight), 2);
    canvasCtx.fillStyle = color;
    canvasCtx.globalAlpha = 0.87 + 0.13 * hoverAmt;
    canvasCtx.fill();
    if (hoverAmt > 0.01) {
      canvasCtx.globalAlpha = 0.3 * hoverAmt;
      canvasCtx.fillStyle = "#ffffff";
      canvasCtx.fillRect(x, y, barWidth, Math.min(6, barHeight));
    }
    canvasCtx.restore();
    if (i % Math.max(1, Math.floor(binCount / 10)) === 0 || i === binCount - 1) {
      canvasCtx.save();
      canvasCtx.fillStyle = theme.textColorSecondary;
      canvasCtx.font = "11px Inter, sans-serif";
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "top";
      const labelDecimals = Math.max(0, Math.min(4, Math.ceil(-Math.log10(range / binCount))));
      canvasCtx.fillText(bins[i].toFixed(labelDecimals), x, plotArea.y + plotArea.height + 6);
      if (i === binCount - 1) {
        canvasCtx.fillText(bins[i + 1].toFixed(labelDecimals), x + barWidth, plotArea.y + plotArea.height + 6);
      }
      canvasCtx.restore();
    }
    if (hoverAmt > 0.01 && progress > 0.9) {
      canvasCtx.save();
      canvasCtx.globalAlpha = hoverAmt;
      drawLabelWithBg(canvasCtx, valueFormatter(frequencies[i]), x + barWidth / 2, y, theme);
      canvasCtx.restore();
    }
  });
}
function renderBulletChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, valueFormatter } = ctx;
  const bulletData = options.bulletData || [];
  if (bulletData.length === 0) return;
  const allValues = [];
  bulletData.forEach((b) => {
    allValues.push(b.value);
    if (b.target !== void 0) allValues.push(b.target);
    b.ranges?.forEach((r) => {
      allValues.push(r.from, r.to);
    });
  });
  const maxVal = maxOf(allValues, 0);
  const minVal = minOf(allValues, 0);
  const range = maxVal - minVal || 1;
  const padMin = minVal >= 0 ? 0 : minVal - range * 0.1;
  const padMax = maxVal + range * 0.1;
  const rowHeight = plotArea.height / bulletData.length;
  const bulletHeight = Math.min(40, rowHeight * 0.45);
  const labelWidth = 80;
  bulletData.forEach((bullet, idx) => {
    const yCenter = plotArea.y + (idx + 0.5) * rowHeight;
    // 逐行悬浮量：切换行时旧行缓退、新行缓进
    const hoverAmt = hoverAmountAt(ctx, idx);
    const isHover = hoverAmt > 0.5;
    const drawLeft = plotArea.x + labelWidth;
    const drawWidth = plotArea.width - labelWidth - 20;
    if (bullet.ranges && bullet.ranges.length > 0) {
      // 分段底色跟随主题主色向画布底色混合（浅/暗/自定义 palette 同源，不再写死浅蓝）
      const baseColor = theme.colors[0] || "#175DFF";
      const rangeTints = [0.86, 0.76, 0.66];
      bullet.ranges.forEach((r, ri) => {
        const x1 = drawLeft + (r.from - padMin) / (padMax - padMin) * drawWidth;
        const x2 = drawLeft + (r.to - padMin) / (padMax - padMin) * drawWidth;
        canvasCtx.save();
        canvasCtx.fillStyle = r.color || mixColor(baseColor, rangeTints[ri % rangeTints.length], theme.backgroundColor);
        roundRect(canvasCtx, x1, yCenter - bulletHeight / 2, Math.max(0, x2 - x1), bulletHeight, 3);
        canvasCtx.fill();
        canvasCtx.restore();
      });
    } else {
      canvasCtx.save();
      canvasCtx.fillStyle = theme.gridColor;
      roundRect(canvasCtx, drawLeft, yCenter - bulletHeight / 2, drawWidth, bulletHeight, 3);
      canvasCtx.fill();
      canvasCtx.restore();
    }
    const valueWidth = (bullet.value - padMin) / (padMax - padMin) * drawWidth * progress;
    const barH = bulletHeight * 0.4;
    canvasCtx.save();
    const valueColor = bullet.color || theme.colors[0];
    canvasCtx.fillStyle = valueColor;
    canvasCtx.globalAlpha = 0.87 + 0.13 * hoverAmt;
    roundRect(canvasCtx, drawLeft, yCenter - barH / 2, Math.max(0, valueWidth), barH, 2);
    canvasCtx.fill();
    canvasCtx.restore();
    if (bullet.target !== void 0) {
      const targetX = drawLeft + (bullet.target - padMin) / (padMax - padMin) * drawWidth * Math.min(progress * 1.5, 1);
      canvasCtx.save();
      canvasCtx.strokeStyle = theme.colors[4] || theme.colors[0] || "#dc2626";
      canvasCtx.lineWidth = 2;
      canvasCtx.beginPath();
      canvasCtx.moveTo(targetX, yCenter - bulletHeight / 2 - 4);
      canvasCtx.lineTo(targetX, yCenter + bulletHeight / 2 + 4);
      canvasCtx.stroke();
      canvasCtx.restore();
    }
    canvasCtx.save();
    canvasCtx.fillStyle = hoverAmt > 0.01 ? mixColor(theme.textColorSecondary, hoverAmt, theme.textColor) : theme.textColorSecondary;
    canvasCtx.font = isHover ? "bold 12px Inter, sans-serif" : "12px Inter, sans-serif";
    canvasCtx.textAlign = "right";
    canvasCtx.textBaseline = "middle";
    canvasCtx.fillText(bullet.name, drawLeft - 8, yCenter);
    canvasCtx.restore();
    if (progress > 0.8) {
      canvasCtx.save();
      canvasCtx.fillStyle = theme.textColor;
      canvasCtx.font = "bold 12px Inter, sans-serif";
      canvasCtx.textAlign = "left";
      const valText = valueFormatter(bullet.value) + (bullet.target !== void 0 ? ` / ${valueFormatter(bullet.target)}` : "");
      canvasCtx.fillText(valText, drawLeft + drawWidth + 8, yCenter);
      canvasCtx.restore();
    }
    if (idx === bulletData.length - 1) {
      canvasCtx.save();
      canvasCtx.fillStyle = theme.textColorSecondary;
      canvasCtx.font = "11px Inter, sans-serif";
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "top";
      const ticks = calculateTicks(padMin, padMax, 5);
      ticks.forEach((tick) => {
        const x = drawLeft + (tick - padMin) / (padMax - padMin) * drawWidth;
        canvasCtx.fillText(valueFormatter(tick), x, plotArea.y + plotArea.height + 4);
      });
      canvasCtx.restore();
    }
  });
}
/** 父节点 value 缺省时由子节点（递归）汇总 */
function treemapValueOf(node) {
  if (typeof node.value === "number" && Number.isFinite(node.value)) return node.value;
  if (Array.isArray(node.children) && node.children.length > 0) {
    return node.children.reduce((s, c) => s + treemapValueOf(c), 0);
  }
  return 0;
}
function normalizeTreemapNode(node) {
  const children = Array.isArray(node.children) && node.children.length > 0
    ? node.children.map(normalizeTreemapNode)
    : node.children;
  return { ...node, value: treemapValueOf(node), ...(children ? { children } : {}) };
}
/**
 * 分组头带：有子节点的父块在顶部保留一条标题带，子块从标题带下方开始铺。
 * 不留头带时子块会盖满父块，父级名称只剩悬浮淡出时从缝隙里透出的幽灵字。
 * 只在父块够宽高时启用：宽度放得下名称、扣掉头带后子块仍有 28px 起步。
 */
const TREEMAP_GROUP_HEADER = 20;
function treemapHeaderHeight(node, w, h) {
  if (!Array.isArray(node?.children) || node.children.length === 0) return 0;
  return w > 50 && h >= TREEMAP_GROUP_HEADER + 32 ? TREEMAP_GROUP_HEADER : 0;
}
function squarifyTreemap(nodes, x, y, w, h, depth, result) {
  if (!Array.isArray(nodes) || nodes.length === 0) return result;
  // 入口处归一化：父节点 value 缺省时按子节点汇总，否则 total 为 NaN、整图空白
  if (depth === 0) {
    nodes = nodes.map(normalizeTreemapNode);
  }
  if (!(w > 0) || !(h > 0)) return result;
  // 过滤零值 / 非数值节点后按面积降序排列；稳定排序保持同值顺序
  const items = nodes
    .map((node, order) => ({
      node,
      order,
      value: Number.isFinite(node.value) ? Math.max(0, node.value) : 0,
    }))
    .filter((it) => it.value > 0)
    .sort((a, b) => b.value - a.value || a.order - b.order);
  if (items.length === 0) return result;
  const total = items.reduce((sum, it) => sum + it.value, 0);
  if (!(total > 0)) return result;
  items.forEach((it, i) => { it.seed = i; });
  // 每一份 value 对应的面积（整棵子树共用同一缩放，逐层递归时按各自矩形重新归一）
  const areaPerValue = (w * h) / total;

  const emitRect = (item, rx, ry, rw, rh) => {
    const node = item.node;
    const colorSeed = depth === 0 ? item.seed : (node._colorSeed ?? 0);
    result.push({ x: rx, y: ry, w: rw, h: rh, node, depth, colorSeed });
    if (Array.isArray(node.children) && node.children.length > 0 && rw > 4 && rh > 4) {
      const headerH = treemapHeaderHeight(node, rw, rh);
      const childH = rh - 4 - headerH;
      if (childH > 0) {
        squarifyTreemap(
          node.children.map((c) => ({ ...c, _colorSeed: colorSeed })),
          rx + 2, ry + 2 + headerH, rw - 4, childH, depth + 1, result
        );
      }
    }
  };
  // Bruls squarify 长宽比代价：一行沿剩余矩形短边铺开时，条带厚度固定，
  // 逐个格子的长宽比取最大值；加入下一项只会让最坏长宽比不降时另起一行。
  const worstRatio = (row, rowValue, side) => {
    if (row.length === 0 || !(side > 0)) return Infinity;
    const thickness = rowValue * areaPerValue / side;
    if (!(thickness > 0)) return Infinity;
    let worst = 0;
    for (const it of row) {
      const other = it.value * areaPerValue / thickness;
      if (!(other > 0)) return Infinity;
      const ratio = Math.max(thickness / other, other / thickness);
      if (ratio > worst) worst = ratio;
    }
    return worst;
  };
  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;
  let row = [];
  let rowValue = 0;
  const flushRow = (isLast) => {
    if (row.length === 0) return;
    if (!(rw > 0) || !(rh > 0)) {
      row = [];
      rowValue = 0;
      return;
    }
    if (rw >= rh) {
      // 短边 = 高：本行竖条贴左，行内自上而下按值占比分高
      const stripW = isLast ? rw : Math.min(rw, rowValue * areaPerValue / rh);
      let cursorY = ry;
      row.forEach((it, i) => {
        const itemH = i === row.length - 1 ? ry + rh - cursorY : rh * it.value / rowValue;
        emitRect(it, rx, cursorY, stripW, itemH);
        cursorY += itemH;
      });
      rx += stripW;
      rw -= stripW;
    } else {
      // 短边 = 宽：本行横条贴上，行内自左向右按值占比分宽
      const stripH = isLast ? rh : rowValue * areaPerValue / rw;
      let cursorX = rx;
      row.forEach((it, i) => {
        const itemW = i === row.length - 1 ? rx + rw - cursorX : rw * it.value / rowValue;
        emitRect(it, cursorX, ry, itemW, stripH);
        cursorX += itemW;
      });
      ry += stripH;
      rh -= stripH;
    }
    row = [];
    rowValue = 0;
  };
  items.forEach((it) => {
    if (row.length === 0) {
      row = [it];
      rowValue = it.value;
      return;
    }
    const side = Math.min(rw, rh);
    const nextRow = [...row, it];
    const nextValue = rowValue + it.value;
    if (worstRatio(nextRow, nextValue, side) > worstRatio(row, rowValue, side)) {
      flushRow(false);
      row = [it];
      rowValue = it.value;
    } else {
      row = nextRow;
      rowValue = nextValue;
    }
  });
  flushRow(true);
  return result;
}
// 与旭日图同一套层级强调：悬浮时自身与子孙原色、其余淡出（档位见 interactions.js）
const TREEMAP_DIM_ALPHA = INTERACTION.hierarchyDimAlpha;
function isRectWithinFocus(rect, focus) {
  return (
    rect.depth >= focus.depth &&
    rect.x >= focus.x - 0.5 &&
    rect.y >= focus.y - 0.5 &&
    rect.x + rect.w <= focus.x + focus.w + 0.5 &&
    rect.y + rect.h <= focus.y + focus.h + 0.5
  );
}
function renderTreemapChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, valueFormatter } = ctx;
  const rootData = options.treemapData || [];
  if (rootData.length === 0) return;
  const rects = [];
  squarifyTreemap(rootData, plotArea.x, plotArea.y, plotArea.width, plotArea.height, 0, rects);
  const totalValue = rootData.reduce((s, n) => s + treemapValueOf(n), 0);
  const scale = progress;
  // 逐块悬浮量：聚焦子树原色、其余淡出；切换焦点时交叉过渡
  const activeRects = [];
  rects.forEach((rect, i) => {
    const a = hoverAmountAt(ctx, i);
    if (a > 0.001) activeRects.push([rect, a]);
  });
  const dimAt = (rect) => {
    let inFocus = 0;
    let outFocus = 0;
    for (const [focusRect, a] of activeRects) {
      if (isRectWithinFocus(rect, focusRect)) {
        if (a > inFocus) inFocus = a;
      } else if (a > outFocus) outFocus = a;
    }
    return 1 - (1 - TREEMAP_DIM_ALPHA) * outFocus * (1 - inFocus);
  };
  function drawRect(rect, selfAmount) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const aw = rect.w * scale;
    const ah = rect.h * scale;
    const ax = cx - aw / 2;
    const ay = cy - ah / 2;
    const base = rect.node.color || theme.colors[rect.colorSeed % theme.colors.length];
    // 同色系逐层变色（与旭日同一口径）：子块继承顶层色相、按深度向背景混合，
    // 不再按 (色槽 + 深度) 换色相平白增加配色复杂度；显式 node.color 视为定色
    const shaded = rect.node.color ? base : hierarchyDepthColor(base, rect.depth, theme);
    // 被悬浮块加深一档；非焦块淡出——不画阴影、不加描边
    const isFocusRoot = selfAmount > 0.01;
    const color = isFocusRoot ? mixColor(shaded, 0.08 * selfAmount, "#000000") : shaded;
    canvasCtx.save();
    canvasCtx.globalAlpha = dimAt(rect);
    canvasCtx.fillStyle = color;
    roundRect(canvasCtx, ax, ay, Math.max(0, aw), Math.max(0, ah), 3);
    canvasCtx.fill();
    canvasCtx.strokeStyle = theme.backgroundColor;
    canvasCtx.lineWidth = 2;
    canvasCtx.stroke();
    canvasCtx.restore();
    if (progress > 0.8 && aw > 50 && ah > 24) {
      canvasCtx.save();
      canvasCtx.globalAlpha = dimAt(rect);
      if (rect.node.children && rect.node.children.length > 0) {
        const headerH = treemapHeaderHeight(rect.node, rect.w, rect.h) * scale;
        if (headerH > 0) {
          // 头带保持该父块实色（不随非焦淡出），白字 + 深色描边始终清晰可读；
          // 超宽按头带可用宽省略号截断，放不下不画，绝不溢出到相邻色块
          canvasCtx.globalAlpha = 1;
          canvasCtx.fillStyle = color;
          roundRect(canvasCtx, ax + 1, ay + 1, Math.max(0, aw - 2), Math.max(0, headerH), 2);
          canvasCtx.fill();
          canvasCtx.font = "bold 11px Inter, sans-serif";
          canvasCtx.textAlign = "left";
          canvasCtx.textBaseline = "middle";
          const label = fitTextInBlock(canvasCtx, rect.node.name, aw - 16);
          if (label) drawHierarchyLabel(canvasCtx, label, ax + 8, ay + 1 + headerH / 2);
        }
      } else {
        // 大格保留 15px 层级字号；小格（含顶层叶）退一档 11px，避免大字号把名字挤成
        // 只剩省略号，也让窄条里能读全 2–4 个字
        const large = rect.depth === 0 && aw >= 96 && ah >= 48;
        const nameFont = large ? "15px Inter, sans-serif" : (rect.depth === 0 ? "bold 11px Inter, sans-serif" : "11px Inter, sans-serif");
        const valueFont = large ? "12px Inter, sans-serif" : "10px Inter, sans-serif";
        canvasCtx.textAlign = "center";
        canvasCtx.textBaseline = "middle";
        canvasCtx.font = nameFont;
        const label = fitTextInBlock(canvasCtx, rect.node.name, aw - 12);
        let valueText = null;
        if (label && ah > 36) {
          const percentage = (rect.node.value / totalValue * 100).toFixed(1);
          const candidate = `${valueFormatter(rect.node.value)} (${percentage}%)`;
          canvasCtx.font = valueFont;
          // 数值行不做截断：完整放得下才画，避免半截数字造成误读
          if (canvasCtx.measureText(candidate).width <= aw - 12) valueText = candidate;
        }
        if (label) {
          canvasCtx.font = nameFont;
          drawHierarchyLabel(canvasCtx, label, ax + aw / 2, ay + ah / 2 + (valueText ? -6 : 0));
          if (valueText) {
            canvasCtx.font = valueFont;
            drawHierarchyLabel(canvasCtx, valueText, ax + aw / 2, ay + ah / 2 + 10);
          }
        }
      }
      canvasCtx.restore();
    }
  }
  rects.forEach((rect, i) => drawRect(rect, hoverAmountAt(ctx, i)));
}
function renderSparklineChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress } = ctx;
  const visibleSeries = (options.series || []).filter((s) => !ctx.hiddenSeries.has(s.name));
  if (visibleSeries.length === 0) return [];
  const allPoints = [];
  const seriesColorIdx = buildSeriesColorIndex(options.series || []);
  visibleSeries.forEach((series) => {
    const color = series.color || theme.colors[(seriesColorIdx.get(series) ?? 0) % theme.colors.length];
    const data = series.data;
    if (data.length === 0) return;
    const valid = data.filter((v) => !isMissingValue(v));
    if (valid.length === 0) return;
    const min = minOf(valid);
    const max = maxOf(valid);
    const range = max - min || 1;
    const points = [];
    const pointByIndex = [];
    data.forEach((v, i) => {
      if (isMissingValue(v)) {
        pointByIndex.push(null);
        return;
      }
      const x = plotArea.x + i / (data.length - 1 || 1) * plotArea.width;
      const y = plotArea.y + plotArea.height - (v - min) / range * (plotArea.height - 10) - 5;
      const p = [x, y];
      points.push(p);
      pointByIndex.push(p);
    });
    if (points.length === 0) return;
    allPoints.push(pointByIndex.map((p) => p || [NaN, NaN]));
    canvasCtx.save();
    canvasCtx.beginPath();
    canvasCtx.rect(plotArea.x, plotArea.y, plotArea.width * progress, plotArea.height);
    canvasCtx.clip();
    const showArea = options.sparklineArea !== false;
    if (showArea) {
      canvasCtx.save();
      canvasCtx.beginPath();
      canvasCtx.moveTo(points[0][0], plotArea.y + plotArea.height);
      canvasCtx.lineTo(points[0][0], points[0][1]);
      if (options.sparklineSmooth && points.length > 2) {
        for (let i = 0; i < points.length - 1; i++) {
          const cp1x = points[i][0] + (points[i + 1][0] - points[i][0]) / 3;
          const cp1y = points[i][1];
          const cp2x = points[i + 1][0] - (points[i + 1][0] - points[i][0]) / 3;
          const cp2y = points[i + 1][1];
          canvasCtx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, points[i + 1][0], points[i + 1][1]);
        }
      } else {
        for (let i = 1; i < points.length; i++) {
          canvasCtx.lineTo(points[i][0], points[i][1]);
        }
      }
      canvasCtx.lineTo(points[points.length - 1][0], plotArea.y + plotArea.height);
      canvasCtx.closePath();
      const gradient = canvasCtx.createLinearGradient(0, plotArea.y, 0, plotArea.y + plotArea.height);
      gradient.addColorStop(0, color + "50");
      gradient.addColorStop(1, color + "05");
      canvasCtx.fillStyle = gradient;
      canvasCtx.fill();
      canvasCtx.restore();
    }
    canvasCtx.save();
    canvasCtx.beginPath();
    canvasCtx.strokeStyle = color;
    canvasCtx.lineWidth = series.lineWidth || 1.5;
    canvasCtx.lineJoin = "round";
    canvasCtx.lineCap = "round";
    if (options.sparklineSmooth && points.length > 2) {
      canvasCtx.moveTo(points[0][0], points[0][1]);
      for (let i = 0; i < points.length - 1; i++) {
        const cp1x = points[i][0] + (points[i + 1][0] - points[i][0]) / 3;
        const cp1y = points[i][1];
        const cp2x = points[i + 1][0] - (points[i + 1][0] - points[i][0]) / 3;
        const cp2y = points[i + 1][1];
        canvasCtx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, points[i + 1][0], points[i + 1][1]);
      }
    } else {
      points.forEach((p, i) => {
        if (i === 0) canvasCtx.moveTo(p[0], p[1]);
        else canvasCtx.lineTo(p[0], p[1]);
      });
    }
    canvasCtx.stroke();
    canvasCtx.restore();
    canvasCtx.restore();
    if (progress > 0.95) {
      const last = points[points.length - 1];
      canvasCtx.save();
      canvasCtx.beginPath();
      canvasCtx.arc(last[0], last[1], 3, 0, Math.PI * 2);
      canvasCtx.fillStyle = color;
      canvasCtx.fill();
      // 逐点悬浮量：切换指针点时旧准线/圆点缓退、新点缓进
      for (let hi = 0; hi < Math.min(pointByIndex.length, 512); hi++) {
        const h = hoverAmountAt(ctx, hi);
        if (h <= 0.01 || !pointByIndex[hi]) continue;
        const hp = pointByIndex[hi];
        canvasCtx.save();
        canvasCtx.globalAlpha = h;
        canvasCtx.beginPath();
        canvasCtx.strokeStyle = color + "60";
        canvasCtx.lineWidth = 1;
        canvasCtx.setLineDash([3, 3]);
        canvasCtx.moveTo(hp[0], plotArea.y);
        canvasCtx.lineTo(hp[0], plotArea.y + plotArea.height);
        canvasCtx.stroke();
        canvasCtx.setLineDash([]);
        canvasCtx.beginPath();
        canvasCtx.arc(hp[0], hp[1], 2.5 + 1.5 * h, 0, Math.PI * 2);
        canvasCtx.fillStyle = theme.backgroundColor;
        canvasCtx.strokeStyle = color;
        canvasCtx.lineWidth = 2;
        canvasCtx.fill();
        canvasCtx.stroke();
        canvasCtx.restore();
      }
      canvasCtx.restore();
    }
  });
  return allPoints;
}
export {
  computeBins,
  renderBinChart,
  renderBulletChart,
  renderSparklineChart,
  renderTreemapChart,
  squarifyTreemap,
  treemapHeaderHeight
};
