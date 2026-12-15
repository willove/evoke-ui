import { maxOf, minOf } from "../extent";
import { resolveTickExtendedRange } from "./core";
import {
  pieGeometry,
  computeFacetGrids,
  computeMatrixCells,
  matrixFieldExtent,
  scatterPointPositions
} from "./charts-basic";
import {
  computeFunnelGeometry,
  computeCalendarLayout,
  getHeatmapCategories
} from "./charts-advanced";
import { computeBins, squarifyTreemap } from "./charts-special";
import { computeBoxplotGeometry, computeSunburstGeometry } from "./charts-extra";
import {
  computeSankeyLayout,
  computeVennLayout,
  computeChordLayout,
  computeArcLayout,
  chordHitTest,
  arcHitTest
} from "./charts-relation";
import { computeGanttLayout } from "./charts-gantt";

/**
 * 非直角系图型的键盘巡历落点：每个可巡历数据项给出一个画布坐标（命中必中该项）。
 * 全部复用渲染 / 命中同一份几何口径（饼族 pieGeometry、日历 computeCalendarLayout、
 * 树图 squarifyTreemap、旭日 / 箱线 / 韦恩 / 弦 / 弧长 / 桑基 / 甘特各自布局），
 * 键盘步进只是把合成坐标交给指针悬浮同一管线，不另写命中规则。
 */
function computeKeyNavTargets(plotArea, options, theme, hiddenSeries) {
  const hidden = hiddenSeries || /* @__PURE__ */ new Set();
  const targets = [];
  const push = (x, y) => {
    if (Number.isFinite(x) && Number.isFinite(y)) targets.push({ x, y });
  };
  const type = options.type;

  if (type === "pie" || type === "doughnut" || type === "rose") {
    const geo = pieGeometry(options, hidden, theme, plotArea, 1, -1, 1, null);
    if (!geo) return targets;
    geo.slices.forEach((s) => {
      if (!(s.data.value > 0) || s.endAngle - s.startAngle < 1e-6) return;
      const outer = type === "rose" ? s.roseRadius || s.radius : geo.maxRadius;
      const inner = type === "doughnut" ? geo.innerRadius : 0;
      // 环心 / 圆心是全部扇区公共边界，取半径中点保证唯一归属
      const r = inner > 0 ? (inner + outer) / 2 : outer * 0.62;
      push(geo.centerX + Math.cos(s.midAngle) * r, geo.centerY + Math.sin(s.midAngle) * r);
    });
    return targets;
  }

  if (type === "funnel") {
    const all = options.funnelData || [];
    const visible = all.filter((d) => !hidden.has(d.label || ""));
    if (visible.length === 0) return targets;
    const geo = computeFunnelGeometry(plotArea, { ...options, funnelData: visible }, theme);
    geo.steps.forEach((step) => push(geo.centerX, step.y + step.height / 2));
    return targets;
  }

  if (type === "gauge") {
    const raw = options.gauge;
    if (raw) push(plotArea.x + plotArea.width / 2, plotArea.y + plotArea.height / 2);
    return targets;
  }

  if (type === "heatmap") {
    const data = options.heatmapData || [];
    if (data.length === 0) return targets;
    const { xCategories, yCategories } = getHeatmapCategories(options);
    if (xCategories.length === 0 || yCategories.length === 0) return targets;
    const cellW = plotArea.width / xCategories.length;
    const cellH = plotArea.height / yCategories.length;
    data.forEach((d) => {
      const xi = xCategories.indexOf(d.x);
      const yi = yCategories.indexOf(d.y);
      if (xi < 0 || yi < 0) return;
      push(plotArea.x + (xi + 0.5) * cellW, plotArea.y + (yi + 0.5) * cellH);
    });
    return targets;
  }

  if (type === "calendar-heatmap") {
    const layout = computeCalendarLayout(plotArea, options, theme);
    if (!layout) return targets;
    layout.cells.forEach((c) => {
      if (c.placeholder) return;
      push(c.x + c.w / 2, c.y + c.h / 2);
    });
    return targets;
  }

  if (type === "candle") {
    const data = options.candleData || [];
    if (data.length === 0) return targets;
    const cw = plotArea.width / data.length;
    data.forEach((_, i) => push(plotArea.x + (i + 0.5) * cw, plotArea.y + plotArea.height / 2));
    return targets;
  }

  if (type === "bin") {
    const result = computeBins(options, hidden);
    if (!result) return targets;
    const binCount = result.bins.length - 1;
    if (binCount <= 0) return targets;
    const cw = plotArea.width / binCount;
    for (let i = 0; i < binCount; i++) {
      push(plotArea.x + (i + 0.5) * cw, plotArea.y + plotArea.height / 2);
    }
    return targets;
  }

  if (type === "bullet") {
    const data = options.bulletData || [];
    if (data.length === 0) return targets;
    const rowH = plotArea.height / data.length;
    data.forEach((_, i) => push(plotArea.x + plotArea.width / 2, plotArea.y + (i + 0.5) * rowH));
    return targets;
  }

  if (type === "treemap") {
    const rects = squarifyTreemap(
      options.treemapData || [],
      plotArea.x, plotArea.y, plotArea.width, plotArea.height, 0, []
    );
    rects.forEach((r) => {
      if (!(r.w > 0) || !(r.h > 0)) return;
      if (r.node.children && r.node.children.length > 0) {
        // 父块中心会被子块盖住（命中倒序取最深块）；取 2px 内缘边带命中父块自身
        push(r.x + 1, r.y + 1);
      } else {
        push(r.x + r.w / 2, r.y + r.h / 2);
      }
    });
    return targets;
  }

  if (type === "sparkline") {
    const labels = options.labels || [];
    const visible = (options.series || []).filter((s) => !hidden.has(s.name));
    if (visible.length === 0) return targets;
    const count = labels.length > 0 ? labels.length : (visible[0].data || []).length;
    if (count <= 0) return targets;
    const y = plotArea.y + plotArea.height / 2;
    if (count === 1) {
      push(plotArea.x + plotArea.width / 2, y);
      return targets;
    }
    const step = plotArea.width / (count - 1);
    for (let i = 0; i < count; i++) push(plotArea.x + i * step, y);
    return targets;
  }

  if (type === "scatter") {
    const scatterData = options.scatterData || [];
    if (scatterData.length === 0) return targets;
    const grid = options.facet === true ? computeFacetGrids(scatterData, plotArea, options) : null;
    if (grid) {
      grid.facets.forEach((facet) => {
        facet.data.forEach((point) => push(facet.toX(point.x), facet.toY(point.y)));
      });
      return targets;
    }
    const yValues = scatterData.map((d) => d.y).filter((v) => typeof v === "number" && Number.isFinite(v));
    const axisConfig = options.yAxis || {};
    const rawMin = axisConfig.min ?? (yValues.length ? minOf(yValues) : 0);
    const rawMax = axisConfig.max ?? (yValues.length ? maxOf(yValues) : 1);
    const yExt = resolveTickExtendedRange(rawMin, rawMax, axisConfig.ticks || 5);
    const positions = scatterPointPositions(scatterData, { min: yExt.min, max: yExt.max }, plotArea, options);
    scatterData.forEach((point, i) => {
      if (hidden.has(point.label || `P${i + 1}`) || (point.group && hidden.has(point.group))) return;
      const p = positions[i];
      if (p) push(p[0], p[1]);
    });
    return targets;
  }

  if (type === "scatter-matrix") {
    const fields = options.matrixFields || [];
    const records = options.matrixData || [];
    if (fields.length === 0 || records.length === 0) return targets;
    const cells = computeMatrixCells(plotArea, fields);
    cells.forEach((cell) => {
      if (cell.row === cell.col) return;
      const extX = matrixFieldExtent(records, cell.xField);
      const extY = matrixFieldExtent(records, cell.yField);
      const spanX = extX.max - extX.min || 1;
      const spanY = extY.max - extY.min || 1;
      records.forEach((record) => {
        const xv = record[cell.xField];
        const yv = record[cell.yField];
        if (typeof xv !== "number" || !Number.isFinite(xv)) return;
        if (typeof yv !== "number" || !Number.isFinite(yv)) return;
        const px = cell.x + 5 + (xv - extX.min) / spanX * (cell.width - 10);
        const py = cell.y + cell.height - 5 - (yv - extY.min) / spanY * (cell.height - 10);
        push(px, py);
      });
    });
    return targets;
  }

  if (type === "radar") {
    const indicators = options.radarIndicators || [];
    const series = (options.radarSeries || []).filter((s) => !hidden.has(s.name));
    if (indicators.length === 0 || series.length === 0) return targets;
    const centerX = plotArea.x + plotArea.width / 2;
    const centerY = plotArea.y + plotArea.height / 2;
    const radius = Math.max(40, Math.min(plotArea.width, plotArea.height) / 2 - 30);
    const angleStep = Math.PI * 2 / indicators.length;
    indicators.forEach((indicator, i) => {
      const angle = i * angleStep - Math.PI / 2;
      const span = indicator.max - (indicator.min || 0);
      const maxR = span > 0
        ? maxOf(series.map((s) => radius * (Math.max(0, (s.data[i] || 0) - (indicator.min || 0)) / span)))
        : 0;
      push(centerX + Math.cos(angle) * maxR, centerY + Math.sin(angle) * maxR);
    });
    return targets;
  }

  if (type === "boxplot") {
    const raw = options.boxData || [];
    const visible = raw.filter(
      (b) => !(b.group && hidden.has(b.group)) && !hidden.has(b.label)
    );
    if (visible.length === 0) return targets;
    const showOutliers = options.showOutliers !== false;
    const allValues = visible
      .flatMap((b) => [b.min, b.max, ...(showOutliers ? b.outliers || [] : [])])
      .filter((v) => typeof v === "number" && Number.isFinite(v));
    const horizontal = options.boxHorizontal === true;
    const axisCfg = horizontal ? options.xAxis || {} : options.yAxis || {};
    const ext = resolveTickExtendedRange(
      axisCfg.min ?? (allValues.length ? minOf(allValues) : 0),
      axisCfg.max ?? (allValues.length ? maxOf(allValues) : 1),
      axisCfg.ticks || 5
    );
    const geo = computeBoxplotGeometry(plotArea, options, theme, hidden, { min: ext.min, max: ext.max });
    if (!geo) return targets;
    geo.boxes.forEach((box) => push(box.cx, box.cy));
    return targets;
  }

  if (type === "sunburst") {
    const geo = computeSunburstGeometry(plotArea, options, theme, void 0);
    if (!geo) return targets;
    geo.segments.forEach((seg) => {
      if (!(seg.endAngle - seg.startAngle > 1e-6)) return;
      const r = (seg.r0 + seg.r1) / 2;
      push(
        geo.centerX + Math.cos(seg.midAngle) * r,
        geo.centerY + Math.sin(seg.midAngle) * r
      );
    });
    return targets;
  }

  if (type === "sankey") {
    const layout = computeSankeyLayout(plotArea, options, theme, hidden);
    if (!layout) return targets;
    layout.nodes.forEach((n) => push(n.x + 7, n.y + Math.max(2, n.height) / 2));
    layout.ribbons.forEach((r) => {
      // 命中按三次平滑插值求中段 yTop；取 x 中点、带宽中点保证落在带内
      const t = 0.5;
      const s = t * t * (3 - 2 * t);
      const yTop = r.sy0 + (r.ty0 - r.sy0) * s;
      push((r.x1 + r.x2) / 2, yTop + Math.max(1, r.width) / 2);
    });
    return targets;
  }

  if (type === "venn") {
    const layout = computeVennLayout(plotArea, options, theme);
    if (!layout) return targets;
    const visible = layout.circles.filter((c) => !hidden.has(c.name));
    const inside = (x, y, c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= c.r * c.r;
    const exclusivePoint = (c, others) => {
      const fracs = [0.85, 0.7, 0.55, 0.4, 0.25];
      for (const frac of fracs) {
        for (let k = 0; k < 24; k++) {
          const a = -Math.PI + k * Math.PI * 2 / 24;
          const x = c.x + Math.cos(a) * c.r * frac;
          const y = c.y + Math.sin(a) * c.r * frac;
          if (!others.some((o) => inside(x, y, o))) return [x, y];
        }
      }
      return [c.x, c.y];
    };
    visible.forEach((c) => {
      const [x, y] = exclusivePoint(c, visible.filter((o) => o !== c));
      push(x, y);
    });
    layout.intersections.forEach((it) => {
      const a = visible.find((c) => c.name === it.sets[0]);
      const b = visible.find((c) => c.name === it.sets[1]);
      if (!a || !b) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      const ux = dx / d;
      const uy = dy / d;
      // 两圆共弦方向：a 圆心起 [lo, hi] 同时落在两圆内
      const lo = Math.max(-a.r, d - b.r);
      const hi = Math.min(a.r, d);
      if (!(hi > lo)) return;
      const candidates = [];
      for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const t = lo + (hi - lo) * f;
        candidates.push([a.x + ux * t, a.y + uy * t]);
      }
      for (const f of [0.5, 0.3, 0.7]) {
        for (const off of [0.3, -0.3, 0.6, -0.6]) {
          const t = lo + (hi - lo) * f;
          const shift = off * Math.min(a.r, b.r);
          candidates.push([a.x + ux * t - uy * shift, a.y + uy * t + ux * shift]);
        }
      }
      const found = candidates.find(([x, y]) =>
        inside(x, y, a) && inside(x, y, b) &&
        !visible.some((c) => c !== a && c !== b && inside(x, y, c))
      );
      if (found) push(found[0], found[1]);
    });
    return targets;
  }

  if (type === "chord" || (type === "arc" && options.arcCircular === true)) {
    const mapped = type === "arc"
      ? { ...options, chordData: options.arcData, chordMode: "curve" }
      : options;
    const layout = computeChordLayout(plotArea, mapped, theme, hidden);
    if (!layout) return targets;
    const { cx, cy, R, nodeArcs, ribbons } = layout;
    nodeArcs.forEach((arc) => {
      push(cx + Math.cos(arc.midAngle) * R, cy + Math.sin(arc.midAngle) * R);
    });
    ribbons.forEach((r, i) => {
      // 关系带在圆心附近交叠、靠环处又可能误中节点环带：用同一命中测试逐个采样点
      // 校验，选出确实命中本连接带的落点（多条带同源/同宿时仍逐条可达）
      const want = nodeArcs.length + i;
      let pick = null;
      for (const [sx, sy] of r.samples) {
        const hit = chordHitTest(sx, sy, plotArea, mapped, theme, hidden, layout);
        if (hit && hit.index === want) {
          pick = [sx, sy];
          break;
        }
      }
      if (!pick) {
        pick = r.samples.find(([sx, sy]) => {
          const dist = Math.hypot(sx - cx, sy - cy);
          return dist <= R - 9 && dist >= R * 0.25;
        }) || r.samples[12] || r.samples[0];
      }
      if (pick) push(pick[0], pick[1]);
    });
    return targets;
  }

  if (type === "arc") {
    const layout = computeArcLayout(plotArea, options, theme, hidden);
    if (!layout) return targets;
    layout.nodes.forEach((n) => push(n.x, n.y));
    layout.arcs.forEach((a, i) => {
      // 弧线在轴附近可能相交：同样以命中测试校验，保证每条连接弧逐条可达
      const want = layout.nodes.length + i;
      let pick = null;
      for (const [sx, sy] of a.samples) {
        const hit = arcHitTest(sx, sy, plotArea, options, theme, hidden, layout);
        if (hit && hit.index === want) {
          pick = [sx, sy];
          break;
        }
      }
      if (!pick) pick = a.samples[12] || a.samples[0];
      if (pick) push(pick[0], pick[1]);
    });
    return targets;
  }

  if (type === "gantt") {
    const layout = computeGanttLayout(plotArea, options, theme, hidden);
    if (!layout) return targets;
    layout.rows.forEach((row) => {
      push(plotArea.x + plotArea.width / 2, row.cy);
    });
    return targets;
  }

  return targets;
}

export { computeKeyNavTargets };
