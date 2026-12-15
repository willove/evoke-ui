import { estimateTextWidth, mixColor, truncateLabel, fitTextInBlock, hoverAmountAt, drawHierarchyLabel } from "./core";
import { maxOf } from "../extent";

// ─── 关系图族（桑基 / 韦恩 / 弦图 / 弧长连接图）───
// 共同纪律（DESIGN §3.5–3.7）：连接色按「源节点」槽位继承；悬浮走焦点单一通道
// （强调自身 / 相连，淡化其余），不做位移、不做阴影；渲染与命中共用一份布局口径。

const NODE_WIDTH = 14;
const NODE_GAP = 12;
const NODE_RADIUS = 3;
const SANKEY_LINK_ALPHA = 0.35;
const SANKEY_LINK_HOVER = 0.65;
const SANKEY_LINK_DIM = 0.12;
const VENN_FILL_ALPHA = 0.45;
const CHORD_RIBBON_ALPHA = 0.3;
const CHORD_RIBBON_HOVER = 0.7;
const CHORD_RIBBON_DIM = 0.1;
const ARC_LINK_ALPHA = 0.35;
const ARC_LINK_HOVER = 0.75;
const ARC_LINK_DIM = 0.12;

function isHidden(hiddenSeries, name) {
  return !!name && hiddenSeries.has(name);
}

/** 平滑步进（两端控制 y 相同的三次贝塞尔的精确 y 解）：桑基流带命中测试用 */
function smoothstep(t, a, b) {
  const s = t * t * (3 - 2 * t);
  return a + (b - a) * s;
}

/**
 * 桑基布局：节点按拓扑深度分列、列内垂直均分；节点高 = max(入流, 出流) 按全图
 * 最大值等比；流带宽度 = 流量 × 同一比例。渲染、图例与命中测试共用本口径。
 */
function computeSankeyLayout(plotArea, options, theme, hiddenSeries) {
  const data = options.sankeyData || {};
  const allNodes = (data.nodes || []).filter((n) => !isHidden(hiddenSeries, n.name));
  const nameSet = new Set(allNodes.map((n) => n.name));
  const links = (data.links || []).filter(
    (l) => nameSet.has(l.source) && nameSet.has(l.target) && Number.isFinite(l.value) && l.value > 0
  );
  if (allNodes.length === 0) return null;
  // 节点值缺省时由链接汇总：max(入流, 出流)，源/汇退到单侧。
  // 汇总结果进局部 Map，不回写用户传入的 sankeyData（props 只读纪律）
  const inSum = /* @__PURE__ */ new Map();
  const outSum = /* @__PURE__ */ new Map();
  links.forEach((l) => {
    outSum.set(l.source, (outSum.get(l.source) || 0) + l.value);
    inSum.set(l.target, (inSum.get(l.target) || 0) + l.value);
  });
  const nodeValues = new Map(
    allNodes.map((n) => [
      n.name,
      typeof n.value === "number" && n.value > 0 ? n.value : Math.max(inSum.get(n.name) || 0, outSum.get(n.name) || 0)
    ])
  );
  // 拓扑深度（最长路）：迭代松弛，循环图天然收敛（深度封顶节点数）
  const depth = new Map(allNodes.map((n) => [n.name, 0]));
  for (let round = 0; round < allNodes.length; round++) {
    let changed = false;
    links.forEach((l) => {
      const d = depth.get(l.source) + 1;
      if (d > depth.get(l.target)) {
        depth.set(l.target, d);
        changed = true;
      }
    });
    if (!changed) break;
  }
  const maxDepth = maxOf([...depth.values()]);
  // nodeAlign（DESIGN §3.5）：justify 末端节点（无出流）右移到末列贴右缘；
  // left 保持原始拓扑深度（深者靠右、汇点不强制对齐）
  if ((options.sankey?.nodeAlign ?? "justify") === "justify") {
    const hasOut = new Set(links.map((l) => l.source));
    allNodes.forEach((n) => {
      if (!hasOut.has(n.name)) depth.set(n.name, maxDepth);
    });
  }
  const valueMax = Math.max(1, maxOf([...nodeValues.values()]), maxOf(links.map((l) => l.value)));
  const columnCount = maxDepth + 1;
  const scale = (plotArea.height * 0.82 - NODE_GAP * Math.max(0, columnCount - 1)) / valueMax;
  const xOfColumn = (col) =>
    plotArea.x + (col * (plotArea.width - NODE_WIDTH)) / Math.max(1, columnCount - 1);
  const nodes = allNodes.map((n, i) => ({
    node: n,
    name: n.name,
    color: n.color || theme.colors[i % theme.colors.length],
    col: depth.get(n.name) || 0,
    x: xOfColumn(depth.get(n.name) || 0),
    value: nodeValues.get(n.name) || 0,
    height: Math.max(2, (nodeValues.get(n.name) || 0) * scale),
  }));
  // 列内布局：总高 + 间隙居中
  const byCol = new Map();
  nodes.forEach((n) => {
    if (!byCol.has(n.col)) byCol.set(n.col, []);
    byCol.get(n.col).push(n);
  });
  byCol.forEach((list) => {
    const total = list.reduce((s, n) => s + n.height, 0) + NODE_GAP * (list.length - 1);
    let y = plotArea.y + Math.max(0, (plotArea.height - total) / 2);
    list.sort((a, b) => a.name.localeCompare(b.name));
    list.forEach((n) => {
      n.y = y;
      y += n.height + NODE_GAP;
    });
  });
  const nodeByName = new Map(nodes.map((n) => [n.name, n]));
  // 流带两端偏移：源端按目标 y 排序、宿端按源 y 排序，减少交叉
  const outOffset = new Map(nodes.map((n) => [n.name, 0]));
  const inOffset = new Map(nodes.map((n) => [n.name, 0]));
  const sorted = [...links].sort(
    (a, b) => (nodeByName.get(a.source).y - nodeByName.get(b.source).y) || (nodeByName.get(a.target).y - nodeByName.get(b.target).y)
  );
  const ribbons = sorted.map((link, i) => {
    const src = nodeByName.get(link.source);
    const tgt = nodeByName.get(link.target);
    const w = Math.max(1, link.value * scale);
    const sy0 = src.y + (outOffset.get(src.name) || 0);
    const ty0 = tgt.y + (inOffset.get(tgt.name) || 0);
    outOffset.set(src.name, (outOffset.get(src.name) || 0) + w);
    inOffset.set(tgt.name, (inOffset.get(tgt.name) || 0) + w);
    return {
      link,
      index: i,
      source: src,
      target: tgt,
      color: src.color,
      width: w,
      x1: src.x + NODE_WIDTH,
      x2: tgt.x,
      sy0,
      sy1: sy0 + w,
      ty0,
      ty1: ty0 + w,
    };
  });
  // 节点总流量：优先出流，无出流（汇）用入流
  nodes.forEach((n) => {
    const out = ribbons.filter((r) => r.source === n).reduce((s, r) => s + r.link.value, 0);
    const inn = ribbons.filter((r) => r.target === n).reduce((s, r) => s + r.link.value, 0);
    n.total = out > 0 ? out : inn;
  });
  return { nodes, ribbons, columnCount, nodeWidth: NODE_WIDTH };
}

function renderSankeyChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hiddenSeries } = ctx;
  const layout = computeSankeyLayout(plotArea, options, theme, hiddenSeries);
  if (!layout) return;
  const { nodes, ribbons } = layout;
  // 逐节点 / 逐流带悬浮量（同一通道）：切换焦点时旧焦点缓退、新焦点缓进（DESIGN §13.2）
  const activeNodes = [];
  const activeRibbons = [];
  nodes.forEach((n, i) => {
    const a = hoverAmountAt(ctx, i);
    if (a > 0.001) activeNodes.push([n, a]);
  });
  ribbons.forEach((r, j) => {
    const a = hoverAmountAt(ctx, nodes.length + j);
    if (a > 0.001) activeRibbons.push([r, a]);
  });
  const blend = (base, target, amt) => base + (target - base) * amt;
  const ribbonAlphaAt = (r) => {
    let emp = 0;
    let dim = 0;
    for (const [n, a] of activeNodes) {
      if (r.source === n || r.target === n) { if (a > emp) emp = a; }
      else if (a > dim) dim = a;
    }
    for (const [hr, a] of activeRibbons) {
      if (r === hr || r.source === hr.source || r.target === hr.target) { if (a > emp) emp = a; }
      else if (a > dim) dim = a;
    }
    let out = SANKEY_LINK_ALPHA;
    if (emp > 0) out = blend(out, SANKEY_LINK_HOVER, emp);
    if (dim > 0) out = blend(out, SANKEY_LINK_DIM, dim);
    return out;
  };
  const nodeAlphaAt = (n) => {
    let dim = 0;
    for (const [hn, a] of activeNodes) {
      if (hn === n) continue;
      const connected = ribbons.some((r) => (r.source === hn || r.target === hn) && (r.source === n || r.target === n));
      if (!connected && a > dim) dim = a;
    }
    return blend(1, 0.55, dim);
  };
  // 流带：水平三次贝塞尔带，宽度随 progress 展开
  const grow = progress;
  ribbons.forEach((r) => {
    const w = r.width * grow;
    const midX = (r.x1 + r.x2) / 2;
    canvasCtx.save();
    canvasCtx.globalAlpha = ribbonAlphaAt(r);
    canvasCtx.beginPath();
    canvasCtx.moveTo(r.x1, r.sy0);
    canvasCtx.bezierCurveTo(midX, r.sy0, midX, r.ty0, r.x2, r.ty0);
    canvasCtx.lineTo(r.x2, r.ty0 + w);
    canvasCtx.bezierCurveTo(midX, r.ty0 + w, midX, r.sy0 + w, r.x1, r.sy0 + w);
    canvasCtx.closePath();
    canvasCtx.fillStyle = r.color;
    canvasCtx.fill();
    canvasCtx.restore();
  });
  // 节点：圆角短柱 + 标签（首列右侧对齐节点右缘、末列左侧对齐、中间列居中节点上方）
  nodes.forEach((n, ni) => {
    const h = n.height * grow;
    const nodeHover = hoverAmountAt(ctx, ni);
    canvasCtx.save();
    canvasCtx.globalAlpha = nodeAlphaAt(n);
    canvasCtx.beginPath();
    const r = Math.min(NODE_RADIUS, NODE_WIDTH / 2, h / 2);
    canvasCtx.moveTo(n.x, n.y);
    canvasCtx.lineTo(n.x + NODE_WIDTH - r, n.y);
    canvasCtx.quadraticCurveTo(n.x + NODE_WIDTH, n.y, n.x + NODE_WIDTH, n.y + r);
    canvasCtx.lineTo(n.x + NODE_WIDTH, n.y + h - r);
    canvasCtx.quadraticCurveTo(n.x + NODE_WIDTH, n.y + h, n.x + NODE_WIDTH - r, n.y + h);
    canvasCtx.lineTo(n.x, n.y + h);
    if (r > 0) {
      canvasCtx.quadraticCurveTo(n.x, n.y + h, n.x, n.y + h - r);
      canvasCtx.lineTo(n.x, n.y + r);
      canvasCtx.quadraticCurveTo(n.x, n.y, n.x + r, n.y);
    }
    canvasCtx.closePath();
    canvasCtx.fillStyle = nodeHover > 0.01 ? mixColor(n.color, 0.1 * nodeHover, "#000000") : n.color;
    canvasCtx.fill();
    canvasCtx.restore();
    if (progress < 0.9) return;
    const label = n.name;
    canvasCtx.save();
    canvasCtx.font = "12px Inter, sans-serif";
    canvasCtx.fillStyle = theme.textColorSecondary;
    const isFirst = n.col === 0;
    const isLast = n.col === layout.columnCount - 1;
    const cy = n.y + h * grow / 2;
    if (isFirst && !isLast) {
      canvasCtx.textAlign = "left";
      canvasCtx.textBaseline = "middle";
      canvasCtx.fillText(label, n.x + NODE_WIDTH + 6, cy);
    } else if (isLast && !isFirst) {
      canvasCtx.textAlign = "right";
      canvasCtx.textBaseline = "middle";
      canvasCtx.fillText(label, n.x - 6, cy);
    } else {
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "bottom";
      canvasCtx.fillText(label, n.x + NODE_WIDTH / 2, n.y - 4);
    }
    canvasCtx.restore();
  });
}

/** 桑基命中：先节点矩形、后流带（平滑步进插值带内即命中） */
function sankeyHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries, layout = computeSankeyLayout(plotArea, options, theme, hiddenSeries)) {
  if (!layout) return null;
  const { nodes, ribbons } = layout;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (canvasX >= n.x - 2 && canvasX <= n.x + NODE_WIDTH + 2 && canvasY >= n.y - 2 && canvasY <= n.y + n.height + 2) {
      return {
        index: i,
        params: {
          seriesName: n.name,
          name: n.name,
          value: n.total || n.value,
          color: n.color,
          dataIndex: i,
          seriesIndex: 0
        }
      };
    }
  }
  for (let i = 0; i < ribbons.length; i++) {
    const r = ribbons[i];
    if (canvasX < Math.min(r.x1, r.x2) || canvasX > Math.max(r.x1, r.x2)) continue;
    const t = (canvasX - r.x1) / ((r.x2 - r.x1) || 1);
    const yTop = smoothstep(t, r.sy0, r.ty0);
    if (canvasY >= yTop - 2 && canvasY <= yTop + r.width + 2) {
      return {
        index: nodes.length + i,
        params: {
          seriesName: `${r.source.name} → ${r.target.name}`,
          name: `${r.source.name} → ${r.target.name}`,
          value: r.link.value,
          color: r.color,
          dataIndex: i,
          seriesIndex: 0
        }
      };
    }
  }
  return null;
}

/**
 * 韦恩布局：集合半径按 √value 等面积映射（r 比例 = √(v / vmax)，最大集合占满半径预算）；
 * 圆距按交集面积数值反解（二分，交集目标面积 = π × inter / vmax）。先按单位半径
 * 求相对几何，再把整体按包围盒等比缩放、质心居中于绘图区——1/2/3 集合都尽可能撑满
 * 可用空间（旧口径半径额外多乘了 1/√π，且预算仅 30%–46%，主体只有应有的一半）。
 * 渲染与命中共用本口径。
 */
function computeVennLayout(plotArea, options, theme) {
  const rows = options.vennData || [];
  const circles = rows
    .map((d) => ({ ...d, sets: d.sets && d.sets.length ? d.sets : [d.name] }))
    .filter((d) => d.sets.length === 1);
  if (circles.length === 0 || circles.length > 3) return null;
  const interRows = rows.filter((d) => d.sets && d.sets.length === 2);
  const valueMax = maxOf(circles.map((d) => d.value || 0));
  if (!(valueMax > 0)) return null;
  const setCount = circles.length;
  circles.forEach((c, i) => {
    c.rUnit = Math.sqrt(Math.max(0, c.value || 0) / valueMax);
    c.color = c.color || theme.colors[i % theme.colors.length];
  });
  const byName = new Map(circles.map((c) => [c.name, c]));
  const interValue = (a, b) => {
    const row = interRows.find((d) => {
      const [x, y] = d.sets;
      return (x === a && y === b) || (x === b && y === a);
    });
    return row ? row.value || 0 : 0;
  };
  function distanceFor(a, b) {
    const r1 = a.rUnit;
    const r2 = b.rUnit;
    // 单位尺度下最大圆面积为 π；交集目标面积按值占比映射
    const target = Math.PI * Math.max(0, interValue(a.name, b.name)) / valueMax;
    const areaAt = (d) => {
      if (d >= r1 + r2) return 0;
      if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
      const p1 = r1 * r1 * Math.acos(Math.max(-1, Math.min(1, (d * d + r1 * r1 - r2 * r2) / (2 * d * r1))));
      const p2 = r2 * r2 * Math.acos(Math.max(-1, Math.min(1, (d * d + r2 * r2 - r1 * r1) / (2 * d * r2))));
      const tri = -0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
      return p1 + p2 + tri;
    };
    if (target <= 0) return r1 + r2;
    if (target >= Math.PI * Math.min(r1, r2) ** 2) return Math.abs(r1 - r2);
    let lo = Math.abs(r1 - r2);
    let hi = r1 + r2;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (areaAt(mid) > target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  if (setCount === 1) {
    circles[0].xUnit = 0;
    circles[0].yUnit = 0;
  } else if (setCount === 2) {
    const d = distanceFor(circles[0], circles[1]);
    circles[0].xUnit = -d / 2;
    circles[0].yUnit = 0;
    circles[1].xUnit = d / 2;
    circles[1].yUnit = 0;
  } else {
    const [c1, c2, c3] = circles;
    const d12 = distanceFor(c1, c2);
    let d13 = distanceFor(c1, c3);
    let d23 = distanceFor(c2, c3);
    // 三角不等式钳制：两两独立反解可能无解，收缩到可构三角形
    d13 = Math.min(Math.max(d13, Math.abs(d12 - d23) || 0), d12 + d23);
    d23 = Math.min(d23, d12 + d13);
    c1.xUnit = 0; c1.yUnit = 0;
    c2.xUnit = d12; c2.yUnit = 0;
    const ex = d12 > 1e-9 ? (d12 * d12 + d13 * d13 - d23 * d23) / (2 * d12) : 0;
    const ey = Math.sqrt(Math.max(0, d13 * d13 - ex * ex));
    c3.xUnit = ex; c3.yUnit = -ey; // 第三圆放上方，交叠区居中
  }
  // 质心归零（渲染 / 命中与测试的统一锚点：整体质心落绘图区中心）
  const mx = circles.reduce((s, c) => s + c.xUnit, 0) / setCount;
  const my = circles.reduce((s, c) => s + c.yUnit, 0) / setCount;
  circles.forEach((c) => { c.xUnit -= mx; c.yUnit -= my; });
  // 包围盒等比缩放：主体四边贴绘图区（留 4px 呼吸），宽高任一维都不溢出
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  circles.forEach((c) => {
    minX = Math.min(minX, c.xUnit - c.rUnit);
    maxX = Math.max(maxX, c.xUnit + c.rUnit);
    minY = Math.min(minY, c.yUnit - c.rUnit);
    maxY = Math.max(maxY, c.yUnit + c.rUnit);
  });
  const inset = 4;
  const reachX = Math.max(Math.abs(minX), Math.abs(maxX)) || 1;
  const reachY = Math.max(Math.abs(minY), Math.abs(maxY)) || 1;
  const scale = Math.max(0, Math.min(
    (plotArea.width / 2 - inset) / reachX,
    (plotArea.height / 2 - inset) / reachY
  ));
  const cx0 = plotArea.x + plotArea.width / 2;
  const cy0 = plotArea.y + plotArea.height / 2;
  circles.forEach((c) => {
    c.x = cx0 + c.xUnit * scale;
    c.y = cy0 + c.yUnit * scale;
    c.r = c.rUnit * scale;
  });
  const intersections = interRows
    .filter((d) => byName.has(d.sets[0]) && byName.has(d.sets[1]))
    .map((d, i) => {
      const a = byName.get(d.sets[0]);
      const b = byName.get(d.sets[1]);
      return { ...d, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, color: a.color, index: i };
    });
  return { circles, intersections, hollow: options.vennHollow === true };
}

function renderVennChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hiddenSeries } = ctx;
  const layout = computeVennLayout(plotArea, options, theme);
  if (!layout) return;
  const visible = layout.circles.filter((c) => !isHidden(hiddenSeries, c.name));
  const grow = 0.6 + 0.4 * progress;
  // 逐圆 / 逐交集悬浮量：切换焦点时旧焦点缓退、新焦点缓进（DESIGN §13.2）
  const circleAmts = visible.map((_, i) => hoverAmountAt(ctx, i));
  const pairAmts = layout.intersections.map((_, j) => hoverAmountAt(ctx, visible.length + j));
  visible.forEach((c, i) => {
    let emp = circleAmts[i];
    let dim = 0;
    layout.intersections.forEach((it, j) => {
      if (it.sets.includes(c.name)) { if (pairAmts[j] > emp) emp = pairAmts[j]; }
      else if (pairAmts[j] > dim) dim = pairAmts[j];
    });
    visible.forEach((o, k) => {
      if (k !== i && circleAmts[k] > dim) dim = circleAmts[k];
    });
    if (emp > 1) emp = 1;
    if (dim > 1) dim = 1;
    canvasCtx.save();
    canvasCtx.beginPath();
    canvasCtx.arc(c.x, c.y, c.r * grow, 0, Math.PI * 2);
    if (layout.hollow) {
      canvasCtx.globalAlpha = 1 - 0.55 * dim;
      canvasCtx.strokeStyle = c.color;
      canvasCtx.lineWidth = 2 + emp;
      canvasCtx.stroke();
    } else {
      canvasCtx.globalAlpha = (VENN_FILL_ALPHA + 0.15 * emp) * (1 - 0.55 * dim);
      canvasCtx.fillStyle = c.color;
      canvasCtx.fill();
      canvasCtx.globalAlpha = 1;
      canvasCtx.strokeStyle = c.color;
      canvasCtx.lineWidth = 1.5;
      canvasCtx.stroke();
    }
    canvasCtx.restore();
  });
  const overlap = (box, b, padX = 4, padY = 2) =>
    box.x < b.x + b.w + padX && box.x + box.w + padX > b.x &&
    box.y < b.y + b.h + padY && box.y + box.h + padY > b.y;
  // 交集数值先定量（透镜包围盒适配、隐藏圆不标值），作为集合标签的避让障碍：
  // 集合标签撞上交集值时先试另一侧锚点，而不是把交集值挤掉——交叠人数是重点读数
  const valueEntries = [];
  layout.intersections.forEach((it) => {
    if (progress < 0.9 || it.value === undefined) return;
    const a = visible.find((c) => c.name === it.sets[0]);
    const b = visible.find((c) => c.name === it.sets[1]);
    if (!a || !b) return;
    const lensW = Math.min(a.x + a.r, b.x + b.r) - Math.max(a.x - a.r, b.x - b.r);
    const lensH = Math.min(a.y + a.r, b.y + b.r) - Math.max(a.y - a.r, b.y - b.r);
    const text = String(it.value);
    canvasCtx.save();
    canvasCtx.font = "11px Inter, sans-serif";
    const width = canvasCtx.measureText(text).width;
    canvasCtx.restore();
    if (lensW - 8 < width || lensH < 16) return;
    valueEntries.push({
      it,
      text,
      width,
      box: { x: it.x - width / 2 - 2, y: it.y - 8, w: width + 4, h: 16 },
    });
  });
  // 集合标签：圆心上方 r×0.4；与矩形树图 / 旭日同套块内文本口径——
  // 填充形态统一白字 + 深色细描边，空心形态无底色块用正文色；
  // 按圆心该高度的弦宽省略号截断，放不下隐藏；上方锚点与已落位标签 / 交集值
  // 相撞时退到圆心下方 r×0.4，仍相撞则不画（标签可读性优先，绝不叠字）。
  const labelBoxes = [];
  visible.forEach((c) => {
    if (progress < 0.9) return;
    canvasCtx.save();
    canvasCtx.font = "600 12px Inter, sans-serif";
    // r×0.4 高度处圆的半弦宽 ≈ 0.9165r，两侧各留 5px 呼吸
    const halfChord = c.r * Math.sqrt(1 - 0.4 * 0.4);
    const maxW = Math.max(0, halfChord * 2 - 10);
    const text = fitTextInBlock(canvasCtx, c.name, maxW);
    if (!text) {
      canvasCtx.restore();
      return;
    }
    const width = canvasCtx.measureText(text).width;
    const offsets = [-c.r * 0.4, c.r * 0.4];
    let placedY = null;
    for (const dy of offsets) {
      const box = { x: c.x - width / 2 - 4, y: c.y + dy - 8, w: width + 8, h: 16 };
      if (!labelBoxes.some((b) => overlap(box, b)) && !valueEntries.some((v) => overlap(box, v.box))) {
        labelBoxes.push(box);
        placedY = c.y + dy;
        break;
      }
    }
    if (placedY !== null) {
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "middle";
      if (layout.hollow) {
        canvasCtx.fillStyle = theme.textColor;
        canvasCtx.fillText(text, c.x, placedY);
      } else {
        drawHierarchyLabel(canvasCtx, text, c.x, placedY);
      }
    }
    canvasCtx.restore();
  });
  // 交集数值：透镜中心；按两圆交叠区的包围盒适配，透镜过小不画（tooltip 仍有完整值）；
  // 填充形态同套白字描边，空心形态用次要色
  valueEntries.forEach(({ it, text }) => {
    canvasCtx.save();
    canvasCtx.font = "11px Inter, sans-serif";
    canvasCtx.textAlign = "center";
    canvasCtx.textBaseline = "middle";
    if (layout.hollow) {
      canvasCtx.fillStyle = theme.textColorSecondary;
      canvasCtx.fillText(text, it.x, it.y);
    } else {
      drawHierarchyLabel(canvasCtx, text, it.x, it.y);
    }
    canvasCtx.restore();
  });
}

function vennHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries, layoutOverride = null) {
  const layout = layoutOverride || computeVennLayout(plotArea, options, theme);
  if (!layout) return null;
  const visible = layout.circles.filter((c) => !isHidden(hiddenSeries, c.name));
  // 命中交集：两圆都含该点的最小圆对
  const containing = visible.filter((c) => (canvasX - c.x) ** 2 + (canvasY - c.y) ** 2 <= c.r * c.r);
  if (containing.length >= 2) {
    const pair = layout.intersections.find(
      (it) => containing.some((c) => c.name === it.sets[0]) && containing.some((c) => c.name === it.sets[1])
    );
    if (pair) {
      const idx = layout.intersections.indexOf(pair);
      return {
        index: visible.length + idx,
        params: {
          seriesName: `${pair.sets[0]} ∩ ${pair.sets[1]}`,
          name: `${pair.sets[0]} ∩ ${pair.sets[1]}`,
          value: pair.value,
          color: pair.color,
          dataIndex: idx,
          seriesIndex: 0
        }
      };
    }
  }
  if (containing.length === 1) {
    const c = containing[0];
    const idx = visible.indexOf(c);
    return {
      index: idx,
      params: {
        seriesName: c.name,
        name: c.name,
        value: c.value,
        color: c.color,
        dataIndex: idx,
        seriesIndex: 0
      }
    };
  }
  return null;
}

/** 弦图/弧长图共用的数据归一：隐藏节点后只留两端可见的关系 */
function normalizeRelation(data, hiddenSeries) {
  const nodes = ((data && data.nodes) || []).filter((n) => !isHidden(hiddenSeries, n.name));
  const nameSet = new Set(nodes.map((n) => n.name));
  const links = ((data && data.links) || []).filter(
    (l) => nameSet.has(l.source) && nameSet.has(l.target) && Number.isFinite(l.value) && l.value > 0
  );
  return { nodes, links };
}

/**
 * 弦图布局：节点弧长默认均布（chordByValue 时按值占比），连接带过圆心；
 * 带宽 = 关系值 / 最大值 × R×0.14；采样折线随布局预计算供命中测试。
 * chordMode: 'curve' 切弧形环状形态——节点为圆点、关系为过圆心弧线（描边）。
 */
function computeChordRadius(plotArea, nodeArcs) {
  const cx = plotArea.x + plotArea.width / 2;
  const cy = plotArea.y + plotArea.height / 2;
  const labelOffset = 18;
  const inset = 3;
  const fontH = 12;
  const left = plotArea.x + inset;
  const right = plotArea.x + plotArea.width - inset;
  const top = plotArea.y + inset;
  const bottom = plotArea.y + plotArea.height - inset;
  let R = Math.max(40, Math.min(plotArea.width, plotArea.height) / 2 - 6);
  nodeArcs.forEach((n) => {
    const cos = Math.cos(n.midAngle);
    const sin = Math.sin(n.midAngle);
    const width = estimateTextWidth(String(n.name ?? ""), 12);
    const x0 = cos > 0.15 ? 0 : cos < -0.15 ? -width : -width / 2;
    const x1 = cos > 0.15 ? width : cos < -0.15 ? 0 : width / 2;
    const y0 = sin > 0.15 ? 0 : sin < -0.15 ? -fontH : -fontH / 2;
    const y1 = sin > 0.15 ? fontH : sin < -0.15 ? 0 : fontH / 2;
    if (cos > 1e-6) R = Math.min(R, (right - cx - x1) / cos - labelOffset);
    else if (cos < -1e-6) R = Math.min(R, (left - cx - x0) / cos - labelOffset);
    if (sin > 1e-6) R = Math.min(R, (bottom - cy - y1) / sin - labelOffset);
    else if (sin < -1e-6) R = Math.min(R, (top - cy - y0) / sin - labelOffset);
  });
  return Math.max(40, R);
}
function computeChordLayout(plotArea, options, theme, hiddenSeries) {
  const { nodes, links } = normalizeRelation(options.chordData, hiddenSeries);
  if (nodes.length === 0) return null;
  const cx = plotArea.x + plotArea.width / 2;
  const cy = plotArea.y + plotArea.height / 2;
  const mode = options.chordMode === "curve" ? "curve" : "band";
  // 半径预算在节点弧角排好后按标签文字包围盒反推（避免固定扣 30 造成主体偏小）
  let R = Math.max(40, Math.min(plotArea.width, plotArea.height) / 2 - 6);
  const valueMax = Math.max(1, maxOf(links.map((l) => l.value)));
  const byValue = options.chordByValue === true;
  const nodeValue = (n) => {
    if (byValue) {
      const own = links.filter((l) => l.source === n.name || l.target === n.name).reduce((s, l) => s + l.value, 0);
      return own > 0 ? own : 1;
    }
    return 1;
  };
  const GAP = 2 * Math.PI / 180;
  const totalValue = nodes.reduce((s, n) => s + nodeValue(n), 0);
  const arcTotal = Math.PI * 2 - GAP * nodes.length;
  const polar = (angle, r) => [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  let a = -Math.PI / 2;
  const nodeArcs = nodes.map((n, i) => {
    const span = arcTotal * nodeValue(n) / totalValue;
    const arc = {
      node: n,
      name: n.name,
      color: n.color || theme.colors[i % theme.colors.length],
      startAngle: a,
      endAngle: a + span,
      midAngle: a + span / 2,
      value: nodeValue(n),
    };
    a += span + GAP;
    return arc;
  });
  R = computeChordRadius(plotArea, nodeArcs);
  const arcByName = new Map(nodeArcs.map((n) => [n.name, n]));
  const outOffset = new Map(nodeArcs.map((n) => [n.name, 0]));
  const sorted = [...links].sort(
    (x, y) => arcByName.get(x.source).midAngle - arcByName.get(y.source).midAngle || arcByName.get(x.target).midAngle - arcByName.get(y.target).midAngle
  );
  const ribbons = sorted.map((link, i) => {
    const src = arcByName.get(link.source);
    const tgt = arcByName.get(link.target);
    const angularW = (link.value / valueMax) * (R * 0.14) / R;
    // curve 形态连线锚在节点圆点上（midAngle）；band 形态锚在弧段内按序偏移
    const s0 = mode === "curve" ? src.midAngle : src.startAngle + (outOffset.get(src.name) || 0);
    const t0 = mode === "curve" ? tgt.midAngle : tgt.startAngle + (outOffset.get(tgt.name) || 0);
    outOffset.set(src.name, (outOffset.get(src.name) || 0) + angularW);
    outOffset.set(tgt.name, (outOffset.get(tgt.name) || 0) + angularW);
    const [ax, ay] = polar(s0, R);
    const [bx, by] = polar(t0, R);
    const s1 = s0 + angularW;
    const t1 = t0 + angularW;
    // 采样过圆心的三次贝塞尔（渲染同形），折线供命中测试
    const samples = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const q = 1 - t;
      const [p0x, p0y] = polar(s0 + (s1 - s0) * t, R);
      const [p1x, p1y] = polar(t0 + (t1 - t0) * t, R);
      samples.push([
        q * q * q * p0x + 3 * q * q * t * cx + 3 * q * t * t * cx + t * t * t * p1x,
        q * q * q * p0y + 3 * q * q * t * cy + 3 * q * t * t * cy + t * t * t * p1y,
      ]);
    }
    return {
      link,
      index: i,
      source: src,
      target: tgt,
      color: src.color,
      halfWidth: (link.value / valueMax) * (R * 0.14) / 2,
      // curve 形态的描边宽（1.5–6 线性映射，同弧长连接图）
      lineWidth: 1.5 + (link.value / valueMax) * 4.5,
      samples,
      ax, ay, bx, by,
      s0, s1, t0, t1,
    };
  });
  return { cx, cy, R, nodeArcs, ribbons, mode };
}

function renderChordChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hiddenSeries } = ctx;
  const layout = computeChordLayout(plotArea, options, theme, hiddenSeries);
  if (!layout) return;
  const { cx, cy, R, nodeArcs, ribbons, mode } = layout;
  const sweep = Math.PI * 2 * progress;
  // 逐节点 / 逐连接带悬浮量：切换焦点时旧焦点缓退、新焦点缓进（DESIGN §13.2）
  const activeNodes = [];
  const activeRibbons = [];
  nodeArcs.forEach((n, i) => {
    const a = hoverAmountAt(ctx, i);
    if (a > 0.001) activeNodes.push([n, a]);
  });
  ribbons.forEach((r, j) => {
    const a = hoverAmountAt(ctx, nodeArcs.length + j);
    if (a > 0.001) activeRibbons.push([r, a]);
  });
  const blend = (base, target, amt) => base + (target - base) * amt;
  const ribbonAlphaAt = (r) => {
    let emp = 0;
    let dim = 0;
    for (const [hn, a] of activeNodes) {
      if (r.source === hn || r.target === hn) { if (a > emp) emp = a; }
      else if (a > dim) dim = a;
    }
    for (const [hr, a] of activeRibbons) {
      if (r === hr) { if (a > emp) emp = a; }
      else if (a > dim) dim = a;
    }
    let out = CHORD_RIBBON_ALPHA;
    if (emp > 0) out = blend(out, CHORD_RIBBON_HOVER, emp);
    if (dim > 0) out = blend(out, CHORD_RIBBON_DIM, dim);
    return out;
  };
  const nodeAlphaAt = (n) => {
    let dim = 0;
    for (const [hn, a] of activeNodes) {
      if (hn === n) continue;
      const connected = ribbons.some((r) => (r.source === hn || r.target === hn) && (r.source === n || r.target === n));
      if (!connected && a > dim) dim = a;
    }
    return blend(1, 0.35, dim);
  };
  if (mode === "curve") {
    // 弧形环状：节点圆点 + 过圆心弧线（描边，宽按关系值）
    ribbons.forEach((r) => {
      if (r.s0 > sweep && r.t0 > sweep) return;
      canvasCtx.save();
      canvasCtx.globalAlpha = ribbonAlphaAt(r);
      canvasCtx.strokeStyle = r.color;
      canvasCtx.lineWidth = r.lineWidth * progress;
      canvasCtx.lineCap = "round";
      canvasCtx.beginPath();
      canvasCtx.moveTo(r.samples[0][0], r.samples[0][1]);
      for (let k = 1; k < r.samples.length; k++) canvasCtx.lineTo(r.samples[k][0], r.samples[k][1]);
      canvasCtx.stroke();
      canvasCtx.restore();
    });
    nodeArcs.forEach((n, ni) => {
      if (n.startAngle > sweep) return;
      const [x, y] = [cx + Math.cos(n.midAngle) * R, cy + Math.sin(n.midAngle) * R];
      const nodeHover = hoverAmountAt(ctx, ni);
      canvasCtx.save();
      canvasCtx.globalAlpha = nodeAlphaAt(n);
      canvasCtx.beginPath();
      canvasCtx.arc(x, y, 6 + 1.5 * nodeHover, 0, Math.PI * 2);
      canvasCtx.fillStyle = nodeHover > 0.01 ? mixColor(n.color, 0.1 * nodeHover, "#000000") : n.color;
      canvasCtx.fill();
      canvasCtx.strokeStyle = theme.backgroundColor;
      canvasCtx.lineWidth = 2;
      canvasCtx.stroke();
      canvasCtx.restore();
    });
  } else {
    ribbons.forEach((r) => {
      if (r.s0 > sweep && r.t0 > sweep) return;
      canvasCtx.save();
      canvasCtx.globalAlpha = ribbonAlphaAt(r);
      canvasCtx.beginPath();
      const [p0x, p0y] = [cx + Math.cos(r.s0) * R, cy + Math.sin(r.s0) * R];
      const [p1x, p1y] = [cx + Math.cos(r.t0) * R, cy + Math.sin(r.t0) * R];
      const [p2x, p2y] = [cx + Math.cos(r.t1) * R, cy + Math.sin(r.t1) * R];
      const [p3x, p3y] = [cx + Math.cos(r.s1) * R, cy + Math.sin(r.s1) * R];
      canvasCtx.moveTo(p0x, p0y);
      canvasCtx.bezierCurveTo(cx, cy, cx, cy, p1x, p1y);
      canvasCtx.lineTo(p2x, p2y);
      canvasCtx.bezierCurveTo(cx, cy, cx, cy, p3x, p3y);
      canvasCtx.closePath();
      canvasCtx.fillStyle = r.color;
      canvasCtx.fill();
      canvasCtx.restore();
    });
    nodeArcs.forEach((n, ni) => {
      if (n.startAngle > sweep) return;
      const end = Math.min(n.endAngle, -Math.PI / 2 + sweep);
      const nodeHover = hoverAmountAt(ctx, ni);
      canvasCtx.save();
      canvasCtx.globalAlpha = nodeAlphaAt(n);
      canvasCtx.beginPath();
      canvasCtx.arc(cx, cy, R, n.startAngle, end);
      canvasCtx.strokeStyle = nodeHover > 0.01 ? mixColor(n.color, 0.1 * nodeHover, "#000000") : n.color;
      canvasCtx.lineWidth = 10;
      canvasCtx.lineCap = "round";
      canvasCtx.stroke();
      canvasCtx.restore();
    });
  }
  nodeArcs.forEach((n) => {
    if (progress < 0.9) return;
    const [lx, ly] = [cx + Math.cos(n.midAngle) * (R + 18), cy + Math.sin(n.midAngle) * (R + 18)];
    canvasCtx.save();
    canvasCtx.font = "12px Inter, sans-serif";
    canvasCtx.fillStyle = theme.textColorSecondary;
    const cos = Math.cos(n.midAngle);
    canvasCtx.textAlign = cos > 0.15 ? "left" : cos < -0.15 ? "right" : "center";
    canvasCtx.textBaseline = Math.sin(n.midAngle) > 0.15 ? "top" : Math.sin(n.midAngle) < -0.15 ? "bottom" : "middle";
    canvasCtx.fillText(n.name, lx, ly);
    canvasCtx.restore();
  });
}

function chordHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries, layoutOverride = null) {
  const layout = layoutOverride || computeChordLayout(plotArea, options, theme, hiddenSeries);
  if (!layout) return null;
  const { cx, cy, R, nodeArcs, ribbons } = layout;
  for (let i = 0; i < nodeArcs.length; i++) {
    const n = nodeArcs[i];
    const dx = canvasX - cx;
    const dy = canvasY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist >= R - 7 && dist <= R + 7) {
      let ang = Math.atan2(dy, dx);
      const base = n.startAngle;
      let rel = ang - base;
      while (rel < -Math.PI) rel += Math.PI * 2;
      while (rel > Math.PI) rel -= Math.PI * 2;
      if (rel >= -0.01 && rel <= n.endAngle - n.startAngle + 0.01) {
        return {
          index: i,
          params: {
            seriesName: n.name,
            name: n.name,
            value: n.value,
            color: n.color,
            dataIndex: i,
            seriesIndex: 0
          }
        };
      }
    }
  }
  for (let i = 0; i < ribbons.length; i++) {
    const r = ribbons[i];
    const limit = r.halfWidth + 4;
    for (let k = 0; k < r.samples.length; k++) {
      const [sx, sy] = r.samples[k];
      if ((canvasX - sx) ** 2 + (canvasY - sy) ** 2 <= limit * limit) {
        return {
          index: nodeArcs.length + i,
          params: {
            seriesName: `${r.source.name} ↔ ${r.target.name}`,
            name: `${r.source.name} ↔ ${r.target.name}`,
            value: r.link.value,
            color: r.color,
            dataIndex: i,
            seriesIndex: 0
          }
        };
      }
    }
  }
  return null;
}

/** 弧长连接图布局：节点均布水平轴，连接为上半椭圆弧，粗细按关系值线性映射 */
function computeArcLayout(plotArea, options, theme, hiddenSeries) {
  const { nodes, links } = normalizeRelation(options.arcData, hiddenSeries);
  if (nodes.length === 0) return null;
  // 构图（用户回访定则）：节点行 + 标签带贴绘图区底部，中部全高让给弧区，
  // 弧顶距绘图区顶 ≥ 24px（不压标题）——不再上浮居中留出大片底部死空间
  const labelBand = 30;
  const topGap = 24;
  const axisY = plotArea.y + Math.max(40, plotArea.height - labelBand);
  const step = plotArea.width / nodes.length;
  const valueMax = Math.max(1, maxOf(links.map((l) => l.value)));
  const nodePts = nodes.map((n, i) => ({
    node: n,
    name: n.name,
    color: n.color || theme.colors[i % theme.colors.length],
    x: plotArea.x + (i + 0.5) * step,
    y: axisY,
    value: links.filter((l) => l.source === n.name || l.target === n.name).reduce((s, l) => s + l.value, 0),
  }));
  const byName = new Map(nodePts.map((n) => [n.name, n]));
  const arcs = links.map((link, i) => {
    const a = byName.get(link.source);
    const b = byName.get(link.target);
    const dist = Math.abs(b.x - a.x);
    const left = a.x <= b.x ? a : b;
    const right = a.x <= b.x ? b : a;
    // 弧顶 = axisY - 0.75·cy，钳制后峰值距绘图区顶 ≥ topGap
    const cy = Math.min(dist * 0.45, (axisY - plotArea.y - topGap) / 0.75);
    const width = 1.5 + (link.value / valueMax) * 4.5;
    const samples = [];
    const x1 = left.x;
    const x2 = right.x;
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const q = 1 - t;
      samples.push([
        q * q * q * x1 + 3 * q * q * t * x1 + 3 * q * t * t * x2 + t * t * t * x2,
        q * q * q * axisY + 3 * q * q * t * (axisY - cy) + 3 * q * t * t * (axisY - cy) + t * t * t * axisY,
      ]);
    }
    return {
      link,
      index: i,
      source: a,
      target: b,
      color: a.color,
      width,
      cy,
      samples,
      x1, x2,
    };
  });
  return { nodes: nodePts, arcs, axisY };
}

function renderArcChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hiddenSeries } = ctx;
  const layout = computeArcLayout(plotArea, options, theme, hiddenSeries);
  if (!layout) return;
  const { nodes, arcs, axisY } = layout;
  // 逐节点 / 逐弧线悬浮量：切换焦点时旧焦点缓退、新焦点缓进（DESIGN §13.2）
  const activeNodes = [];
  const activeArcs = [];
  nodes.forEach((n, i) => {
    const a = hoverAmountAt(ctx, i);
    if (a > 0.001) activeNodes.push([n, a]);
  });
  arcs.forEach((a, j) => {
    const v = hoverAmountAt(ctx, nodes.length + j);
    if (v > 0.001) activeArcs.push([a, v]);
  });
  const blend = (base, target, amt) => base + (target - base) * amt;
  const alphaAt = (a) => {
    let emp = 0;
    let dim = 0;
    for (const [n, v] of activeNodes) {
      if (a.source === n || a.target === n) { if (v > emp) emp = v; }
      else if (v > dim) dim = v;
    }
    for (const [ha, v] of activeArcs) {
      if (a === ha) { if (v > emp) emp = v; }
      else if (v > dim) dim = v;
    }
    let out = ARC_LINK_ALPHA;
    if (emp > 0) out = blend(out, ARC_LINK_HOVER, emp);
    if (dim > 0) out = blend(out, ARC_LINK_DIM, dim);
    return out;
  };
  const nodeAlphaAt = (n) => {
    let dim = 0;
    for (const [hn, v] of activeNodes) {
      if (hn === n) continue;
      const connected = arcs.some((a) => (a.source === hn || a.target === hn) && (a.source === n || a.target === n));
      if (!connected && v > dim) dim = v;
    }
    return blend(1, 0.35, dim);
  };
  arcs.forEach((a) => {
    canvasCtx.save();
    canvasCtx.globalAlpha = alphaAt(a);
    canvasCtx.strokeStyle = a.color;
    canvasCtx.lineWidth = a.width * progress;
    canvasCtx.lineCap = "round";
    canvasCtx.beginPath();
    canvasCtx.moveTo(a.x1, axisY);
    canvasCtx.bezierCurveTo(a.x1, axisY - a.cy, a.x2, axisY - a.cy, a.x2, axisY);
    canvasCtx.stroke();
    canvasCtx.restore();
  });
  // 节点圆点 + 竖刻度 + 名称
  nodes.forEach((n, ni) => {
    const nodeHover = hoverAmountAt(ctx, ni);
    canvasCtx.save();
    canvasCtx.globalAlpha = nodeAlphaAt(n);
    canvasCtx.beginPath();
    canvasCtx.arc(n.x, axisY, 6 + 1.5 * nodeHover, 0, Math.PI * 2);
    canvasCtx.fillStyle = n.color;
    canvasCtx.fill();
    canvasCtx.strokeStyle = theme.backgroundColor;
    canvasCtx.lineWidth = 2;
    canvasCtx.stroke();
    canvasCtx.beginPath();
    canvasCtx.strokeStyle = theme.gridColor;
    canvasCtx.lineWidth = 1;
    canvasCtx.moveTo(n.x, axisY + 10);
    canvasCtx.lineTo(n.x, axisY + 16);
    canvasCtx.stroke();
    if (progress >= 0.9) {
      canvasCtx.font = "12px Inter, sans-serif";
      const maxW = (plotArea.width / nodes.length) - 6;
      const label = truncateLabel(canvasCtx, n.name, maxW);
      canvasCtx.fillStyle = theme.textColorSecondary;
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "top";
      canvasCtx.fillText(label, n.x, axisY + 20);
    }
    canvasCtx.restore();
  });
}

function arcHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries, layoutOverride = null) {
  const layout = layoutOverride || computeArcLayout(plotArea, options, theme, hiddenSeries);
  if (!layout) return null;
  const { nodes, arcs } = layout;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if ((canvasX - n.x) ** 2 + (canvasY - n.y) ** 2 <= 100) {
      return {
        index: i,
        params: {
          seriesName: n.name,
          name: n.name,
          value: n.value,
          color: n.color,
          dataIndex: i,
          seriesIndex: 0
        }
      };
    }
  }
  for (let i = 0; i < arcs.length; i++) {
    const a = arcs[i];
    const limit = a.width / 2 + 4;
    for (let k = 0; k < a.samples.length; k++) {
      const [sx, sy] = a.samples[k];
      if ((canvasX - sx) ** 2 + (canvasY - sy) ** 2 <= limit * limit) {
        return {
          index: nodes.length + i,
          params: {
            seriesName: `${a.source.name} ↔ ${a.target.name}`,
            name: `${a.source.name} ↔ ${a.target.name}`,
            value: a.link.value,
            color: a.color,
            dataIndex: i,
            seriesIndex: 0
          }
        };
      }
    }
  }
  return null;
}

export {
  ARC_LINK_ALPHA,
  CHORD_RIBBON_ALPHA,
  NODE_WIDTH,
  SANKEY_LINK_ALPHA,
  VENN_FILL_ALPHA,
  arcHitTest,
  computeArcLayout,
  computeChordLayout,
  computeSankeyLayout,
  computeVennLayout,
  chordHitTest,
  renderArcChart,
  renderChordChart,
  renderSankeyChart,
  renderVennChart,
  sankeyHitTest,
  vennHitTest,
  estimateTextWidth
};
