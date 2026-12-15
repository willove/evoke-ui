import { CHART_COLORS, UP_COLOR, DOWN_COLOR, VOLUME_SERIES_NAME } from "../types";
import { roundRect, getContrastText, isLightColor, mixColor, hoverAmountAt, fitTextInBlock, drawHierarchyLabel } from "./core";
import { maxOf, minOf } from "../extent";
import { parseDateLike } from "../dates";

// 漏斗是同一个流程的逐层收窄（不是并列类目）：段色按层序向背景方向混合，
// 与旭日图「分支同色系」同一机制（旭日按深度、漏斗按层序）
const FUNNEL_LIGHT_STEP = 0.15;
const FUNNEL_LIGHT_MAX = 0.6;
const FUNNEL_DARK_STEP = 0.12;
const FUNNEL_DARK_MAX = 0.45;

/** 段色：显式 color 即定色，否则主题首色按层序向背景方向混合 */
export function funnelStepColor(data, index, theme) {
  if (data?.color) return data.color;
  const base = theme.colors?.[0] || CHART_COLORS[0];
  if (index <= 0) return base;
  const darker = !isLightColor(theme.backgroundColor);
  const step = darker ? FUNNEL_DARK_STEP : FUNNEL_LIGHT_STEP;
  const cap = darker ? FUNNEL_DARK_MAX : FUNNEL_LIGHT_MAX;
  return mixColor(base, Math.min(cap, index * step), darker ? "#000000" : "#ffffff");
}

/**
 * 漏斗几何：渲染、图例与悬浮命中共用一份口径。
 * 宽度即数值（末层下宽取自身宽度，底部收成平边而不是针尖）；
 * funnelMinRatio 压缩尾段（0 = 严格等比，单调性不变）。
 */
export function computeFunnelGeometry(plotArea, options, theme) {
  const all = options.funnelData || [];
  const drawn = options.pyramid === true ? [...all].reverse() : all;
  const maxValue = drawn.length ? maxOf(drawn.map((d) => d.value)) : 0;
  const maxWidth = plotArea.width * 0.8;
  const centerX = plotArea.x + plotArea.width / 2;
  const topY = plotArea.y + 8;
  const totalHeight = plotArea.height - 16;
  const stepHeight = drawn.length ? totalHeight / drawn.length : 0;
  const rawMin = Number(options.funnelMinRatio);
  const minRatio = Number.isFinite(rawMin) ? Math.max(0, Math.min(0.5, rawMin)) : 0;
  const widthOf = (value) => {
    if (!maxValue) return maxWidth;
    return maxWidth * (minRatio + (1 - minRatio) * (value / maxValue));
  };
  const steps = drawn.map((data, slot) => {
    const found = all.indexOf(data);
    const index = found < 0 ? slot : found;
    const next = drawn[slot + 1];
    const topWidth = widthOf(data.value);
    const bottomWidth = next ? widthOf(next.value) : topWidth;
    return {
      data,
      index,
      slot,
      color: funnelStepColor(data, index, theme),
      y: topY + slot * stepHeight,
      height: stepHeight,
      topWidth,
      bottomWidth,
    };
  });
  return { steps, maxValue, maxWidth, centerX, topY, totalHeight, stepHeight };
}

/** 占比文本：按最大值（漏斗首层）折算，整数不补小数位 */
function funnelPercent(value, maxValue) {
  if (!maxValue) return "0%";
  return `${Math.round((value / maxValue) * 1000) / 10}%`;
}

// 段内两行标签的排版口径：名称 13 / 数值 11，行中线上下各让 9px；
// 梯形斜边随高度收窄，必须按每行文字实际占据的垂直区间校验可用宽，
// 不能用层平均宽度（窄层会出现文字顶到分隔线 / 压住斜边）
const FUNNEL_LABEL_SIZE = 13;
const FUNNEL_VALUE_SIZE = 11;
const FUNNEL_LABEL_DY = 9;
const FUNNEL_LABEL_PAD_X = 18;
const FUNNEL_LABEL_PAD_Y = 5;
const FUNNEL_LABEL_BLOCK = FUNNEL_LABEL_SIZE + FUNNEL_VALUE_SIZE + 6; // 30：两行字形高 + 行距
const FUNNEL_LABEL_MIN_SCALE = 0.9;

function renderFunnelChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hiddenSeries } = ctx;
  const allData = options.funnelData || [];
  const funnelData = allData.filter((d) => !hiddenSeries.has(d.label || ""));
  if (funnelData.length === 0) return;
  const geo = computeFunnelGeometry(plotArea, { ...options, funnelData }, theme);
  const { centerX, stepHeight } = geo;
  // 标签在进度后段平滑淡入，不硬蹦
  const labelAlpha = Math.min(1, Math.max(0, (progress - 0.72) / 0.28));
  const easedWidth = 1 - Math.pow(1 - progress, 3);
  const outsideLabels = [];
  // 层高不足时按比例收字号与行距（不低于 0.9），仍放不下就转外侧引线
  const rawScale = (stepHeight - FUNNEL_LABEL_PAD_Y * 2) / FUNNEL_LABEL_BLOCK;
  const textScale = Math.max(FUNNEL_LABEL_MIN_SCALE, Math.min(1, rawScale));
  const verticalFit = rawScale >= FUNNEL_LABEL_MIN_SCALE;
  const labelFont = `bold ${FUNNEL_LABEL_SIZE * textScale}px Inter, sans-serif`;
  const valueFont = `${FUNNEL_VALUE_SIZE * textScale}px Inter, sans-serif`;
  const labelDy = FUNNEL_LABEL_DY * textScale;
  const labelHalf = (FUNNEL_LABEL_SIZE * textScale) / 2;
  const valueHalf = (FUNNEL_VALUE_SIZE * textScale) / 2;
  geo.steps.forEach((step, i) => {
    const topW = step.topWidth * easedWidth;
    const bottomW = step.bottomWidth * easedWidth;
    const y = step.y;
    canvasCtx.save();
    canvasCtx.beginPath();
    canvasCtx.moveTo(centerX - topW / 2, y);
    canvasCtx.lineTo(centerX + topW / 2, y);
    canvasCtx.lineTo(centerX + bottomW / 2, y + stepHeight);
    canvasCtx.lineTo(centerX - bottomW / 2, y + stepHeight);
    canvasCtx.closePath();
    // 逐层悬浮量（同色向黑 8%，不位移、不引强调色）：切换层时旧层缓退、新层缓进
    const hoverAmt = hoverAmountAt(ctx, i);
    canvasCtx.fillStyle = hoverAmt > 0.01 ? mixColor(step.color, 0.08 * hoverAmt, "#000000") : step.color;
    canvasCtx.fill();
    canvasCtx.strokeStyle = theme.backgroundColor;
    canvasCtx.lineWidth = 2;
    canvasCtx.stroke();
    canvasCtx.restore();
    if (labelAlpha <= 0) return;
    const labelY = y + stepHeight / 2;
    const label = `${step.data.label}`;
    const valueText = `${step.data.value} (${funnelPercent(step.data.value, geo.maxValue)})`;
    canvasCtx.save();
    canvasCtx.font = labelFont;
    const labelWidth = canvasCtx.measureText(label).width;
    canvasCtx.font = valueFont;
    const valueWidth = canvasCtx.measureText(valueText).width;
    // 梯形在任意高度的宽度：上宽到下宽线性收放（金字塔反转时同样成立），
    // 每行按自身字宽 + 两侧安全距离校验，且取该行上下沿较窄的一端
    const widthAt = (relY) => {
      const frac = Math.max(0, Math.min(1, relY / stepHeight));
      return topW + (bottomW - topW) * frac;
    };
    const lineFits = (textWidth, relTop, relBottom) =>
      Math.min(widthAt(relTop), widthAt(relBottom)) >= textWidth + FUNNEL_LABEL_PAD_X * 2;
    const mid = stepHeight / 2;
    const labelTop = mid - labelDy - labelHalf;
    const labelBottom = mid - labelDy + labelHalf;
    const valueTop = mid + labelDy - valueHalf;
    const valueBottom = mid + labelDy + valueHalf;
    const inside =
      verticalFit &&
      lineFits(labelWidth, labelTop, labelBottom) &&
      lineFits(valueWidth, valueTop, valueBottom);
    if (inside) {
      // 段内叠加文字与旭日 / 树图 / 韦恩同一套：统一白字 + 深色描边（浅色主题提亮段色上仍清晰，
      // 不再按底色在黑白之间切换造成同图混搭）
      canvasCtx.globalAlpha = labelAlpha;
      canvasCtx.textAlign = "center";
      canvasCtx.textBaseline = "middle";
      canvasCtx.font = labelFont;
      drawHierarchyLabel(canvasCtx, label, centerX, labelY - labelDy);
      canvasCtx.font = valueFont;
      drawHierarchyLabel(canvasCtx, valueText, centerX, labelY + labelDy);
    } else {
      outsideLabels.push({
        labelY,
        // 引线从该层中线处的斜边起笔（不是上沿角点，避免线与色块脱开一截）
        lineEndX: centerX + (topW + bottomW) / 4,
        label,
        valueText,
        labelTextWidth: Math.max(labelWidth, valueWidth),
        color: step.color,
      });
    }
    canvasCtx.restore();
  });
  // 外侧引线标签：右对齐两行，纵向最小间距 36px 防重叠；超宽按绘图区可用宽
  // 省略号截断（名称可截断，数值完整放得下才画），必要时整体略过不叠画
  outsideLabels.sort((a, b) => a.labelY - b.labelY);
  const textX = plotArea.x + plotArea.width - 4;
  const maxOuterW = Math.max(0, plotArea.width - 12);
  let lastBottom = -Infinity;
  const placed = outsideLabels.map((o) => {
    const top = Math.max(o.labelY - 13, lastBottom + 2);
    lastBottom = top + 36;
    return { ...o, top };
  });
  placed.forEach((o) => {
    canvasCtx.save();
    canvasCtx.globalAlpha = labelAlpha;
    canvasCtx.font = "bold 12px Inter, sans-serif";
    const label = fitTextInBlock(canvasCtx, o.label, maxOuterW);
    const labelW = label ? canvasCtx.measureText(label).width : 0;
    canvasCtx.font = "11px Inter, sans-serif";
    const hasValue = canvasCtx.measureText(o.valueText).width <= maxOuterW;
    const valueW = hasValue ? canvasCtx.measureText(o.valueText).width : 0;
    const textWidth = Math.max(labelW, valueW);
    if (!label && !hasValue) {
      canvasCtx.restore();
      return;
    }
    // 外侧引线跟该层漏斗同色（与图例色块一致），不再统一灰虚线
    canvasCtx.strokeStyle = o.color || theme.textColorSecondary;
    canvasCtx.lineWidth = 1.2;
    canvasCtx.setLineDash([3, 3]);
    canvasCtx.beginPath();
    canvasCtx.moveTo(o.lineEndX, o.labelY);
    canvasCtx.lineTo(textX - textWidth - 10, o.top + 12);
    canvasCtx.stroke();
    canvasCtx.setLineDash([]);
    const nameY = o.top + 12;
    if (label) {
      canvasCtx.fillStyle = theme.textColor;
      canvasCtx.font = "bold 12px Inter, sans-serif";
      canvasCtx.textAlign = "right";
      canvasCtx.textBaseline = "bottom";
      canvasCtx.fillText(label, textX, nameY);
    }
    if (hasValue) {
      canvasCtx.font = "11px Inter, sans-serif";
      canvasCtx.fillStyle = theme.textColorSecondary;
      canvasCtx.textAlign = "right";
      canvasCtx.textBaseline = "top";
      canvasCtx.fillText(o.valueText, textX, nameY + 2);
    }
    canvasCtx.restore();
  });
}
/**
 * 仪表盘（DESIGN §3.11）：指针 opt-in（gauge.pointer.show），外观定制面
 * axisWidth / tickCount / showTicks / valueFontSize / progressDim；默认值
 * 维持既有形态。指针开启时进度环默认淡化 @60%，中心数值下移避让针根。
 * 角度为数学角约定（同 ECharts，0° 在右、逆时针为正）：220→-40 呈经典
 * 「进度弧走上方、开口朝下」形态——canvas y 轴朝下，取负号换算。
 */
function renderGaugeChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress } = ctx;
  const rawGauge = options.gauge;
  // schema 允许 number 简写（gauge: 75 即值为 75 的默认表盘）
  const gauge = typeof rawGauge === "number" ? { value: rawGauge } : rawGauge;
  if (!gauge || typeof gauge !== "object") return;
  const min = gauge.min ?? 0;
  const max = gauge.max ?? 100;
  const value = typeof gauge.value === "number" && Number.isFinite(gauge.value)
    ? Math.max(min, Math.min(max, gauge.value))
    : min;
  const toRad = (deg) => -deg * Math.PI / 180;
  const startAngle = toRad(gauge.startAngle ?? 220);
  let normalizedEnd = toRad(gauge.endAngle ?? -40);
  while (normalizedEnd <= startAngle) normalizedEnd += Math.PI * 2;
  const centerX = plotArea.x + plotArea.width / 2;
  const centerY = plotArea.y + plotArea.height / 2 + 20;
  const radius = Math.max(40, Math.min(plotArea.width, plotArea.height) / 2 - 20);
  // 仪表盘整体单元素：悬浮量 0..1 驱动光晕与中心数值强调（缓动不再瞬切）
  const hoverAmt = hoverAmountAt(ctx, 0);
  const pointer = gauge.pointer;
  const pointerOn = !!(pointer && pointer.show);
  const axisWidth = Math.max(4, Math.min(60, gauge.axisWidth ?? 20));
  // 指针开启时进度环默认淡化 @60%，progressDim: false 保持原样（DESIGN §3.11）
  const progressDim = pointerOn && gauge.progressDim !== false ? 0.6 : 1;
  canvasCtx.save();
  canvasCtx.beginPath();
  canvasCtx.arc(centerX, centerY, radius, startAngle, normalizedEnd, false);
  canvasCtx.strokeStyle = theme.gridColor;
  canvasCtx.lineWidth = axisWidth;
  canvasCtx.lineCap = gauge.cornerRadius === "butt" ? "butt" : "round";
  canvasCtx.stroke();
  canvasCtx.restore();
  // min === max（区间为零）时量程退化，进度按 0 处理避免除零
  const valueRatio = max - min !== 0 ? (value - min) / (max - min) : 0;
  const animatedRatio = valueRatio * progress;
  const valueAngle = startAngle + (normalizedEnd - startAngle) * animatedRatio;
  let progressColor = theme.colors[0];
  if (Array.isArray(gauge.color)) {
    for (const seg of gauge.color) {
      if (value >= seg.from && value <= seg.to) {
        progressColor = seg.color;
        break;
      }
    }
  } else if (typeof gauge.color === "string") {
    progressColor = gauge.color;
  }
  if (gauge.showProgress !== false && animatedRatio > 0) {
    canvasCtx.save();
    canvasCtx.globalAlpha = progressDim;
    canvasCtx.beginPath();
    canvasCtx.arc(centerX, centerY, radius, startAngle, valueAngle, false);
    canvasCtx.strokeStyle = progressColor;
    canvasCtx.lineWidth = axisWidth;
    canvasCtx.lineCap = gauge.cornerRadius === "butt" ? "butt" : "round";
    canvasCtx.stroke();
    if (hoverAmt > 0.01) {
      canvasCtx.shadowColor = progressColor;
      canvasCtx.shadowBlur = 12 * hoverAmt;
      canvasCtx.stroke();
    }
    canvasCtx.restore();
  }
  // 数字刻度沿用既有形态（showTicks: false 可关）；短刻度线伴随指针出现
  if (gauge.showTicks !== false) {
    drawGaugeTickNumbers(canvasCtx, gauge, theme, centerX, centerY, radius, startAngle, normalizedEnd, min, max);
  }
  if (pointerOn || gauge.tickMarks === true) {
    drawGaugeTickMarks(canvasCtx, gauge, theme, centerX, centerY, radius, startAngle, normalizedEnd);
  }
  if (pointerOn) {
    drawGaugePointer(canvasCtx, gauge, theme, progressColor, centerX, centerY, radius, axisWidth, valueAngle, progress);
  }
  const valueFont = Math.max(12, Math.min(72, gauge.valueFontSize ?? 32));
  canvasCtx.save();
  canvasCtx.fillStyle = hoverAmt > 0.01 ? mixColor(theme.textColor, progressColor, hoverAmt) : theme.textColor;
  canvasCtx.font = `bold ${Math.round(valueFont + 4 * hoverAmt)}px Inter, sans-serif`;
  canvasCtx.textAlign = "center";
  canvasCtx.textBaseline = "middle";
  const animatedValue = min + (value - min) * progress;
  // 指针开启时数值下移到盘心下方空档（随半径走），避让针根与针身
  const valueY = pointerOn ? centerY + Math.max(26, radius * 0.45) : centerY - 5;
  canvasCtx.fillText(Math.round(animatedValue).toString(), centerX, valueY);
  if (gauge.unit) {
    canvasCtx.font = "14px Inter, sans-serif";
    canvasCtx.fillStyle = theme.textColorSecondary;
    canvasCtx.fillText(gauge.unit, centerX, valueY + Math.max(27, valueFont * 0.75));
  }
  canvasCtx.restore();
}

/** 刻度数字（指针模式下刻度线照画、数字照标） */
function drawGaugeTickNumbers(canvasCtx, gauge, theme, centerX, centerY, radius, startAngle, normalizedEnd, min, max) {
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "11px Inter, sans-serif";
  canvasCtx.textAlign = "center";
  canvasCtx.textBaseline = "middle";
  const ticks = gauge.tickCount ?? 5;
  for (let i = 0; i <= ticks; i++) {
    const ratio = i / ticks;
    const angle = startAngle + (normalizedEnd - startAngle) * ratio;
    const tickValue = min + (max - min) * ratio;
    const labelRadius = radius + 20;
    const x = centerX + Math.cos(angle) * labelRadius;
    const y = centerY + Math.sin(angle) * labelRadius;
    const display = Number.isInteger(tickValue) ? tickValue.toString() : parseFloat(tickValue.toFixed(2)).toString();
    canvasCtx.fillText(display, x, y);
  }
  canvasCtx.restore();
}

/** 短刻度线：主刻度 + 半程小刻度（指针模式下伴生，tickMarks: true 可单独开启） */
function drawGaugeTickMarks(canvasCtx, gauge, theme, centerX, centerY, radius, startAngle, normalizedEnd) {
  canvasCtx.save();
  canvasCtx.strokeStyle = theme.textColorSecondary;
  canvasCtx.lineWidth = 1;
  const ticks = gauge.tickCount ?? 5;
  const tickLen = Math.min(8, radius * 0.08);
  for (let i = 0; i <= ticks * 2; i++) {
    const ratio = i / (ticks * 2);
    const angle = startAngle + (normalizedEnd - startAngle) * ratio;
    const inner = radius - 4;
    const outer = radius - 4 - (i % 2 === 0 ? tickLen : tickLen * 0.5);
    canvasCtx.globalAlpha = i % 2 === 0 ? 0.8 : 0.4;
    canvasCtx.beginPath();
    canvasCtx.moveTo(centerX + Math.cos(angle) * inner, centerY + Math.sin(angle) * inner);
    canvasCtx.lineTo(centerX + Math.cos(angle) * outer, centerY + Math.sin(angle) * outer);
    canvasCtx.stroke();
  }
  canvasCtx.restore();
}

/** 指针：针身三角形（根宽 8）+ 针尾圆帽 r5；随进度动画同步扫动 */
function drawGaugePointer(canvasCtx, gauge, theme, progressColor, centerX, centerY, radius, axisWidth, valueAngle, progress) {
  const pointer = gauge.pointer || {};
  const color = pointer.color || progressColor;
  const length = Math.min(pointer.length ?? radius - axisWidth / 2 - 14, radius - axisWidth / 2 - 6);
  const baseHalf = Math.max(2, Math.min(10, pointer.width ? pointer.width / 2 : 4));
  const tipX = centerX + Math.cos(valueAngle) * length;
  const tipY = centerY + Math.sin(valueAngle) * length;
  const perpX = Math.cos(valueAngle + Math.PI / 2);
  const perpY = Math.sin(valueAngle + Math.PI / 2);
  canvasCtx.save();
  canvasCtx.fillStyle = color;
  canvasCtx.beginPath();
  canvasCtx.moveTo(tipX, tipY);
  canvasCtx.lineTo(centerX + perpX * baseHalf, centerY + perpY * baseHalf);
  canvasCtx.lineTo(centerX - perpX * baseHalf, centerY - perpY * baseHalf);
  canvasCtx.closePath();
  canvasCtx.fill();
  // 针尾圆帽：底色填充 + 针色描边
  canvasCtx.beginPath();
  canvasCtx.arc(centerX, centerY, 5, 0, Math.PI * 2);
  canvasCtx.fillStyle = theme.backgroundColor;
  canvasCtx.fill();
  canvasCtx.strokeStyle = color;
  canvasCtx.lineWidth = 2;
  canvasCtx.stroke();
  canvasCtx.restore();
  void progress;
}
// ─── 日历热力图（DESIGN §3.12）：GitHub 活动热力同款——列=周、行=星期，
// 顶部月份标签、左侧星期标签、今日主色描边、右下「少—多」色阶。───
const CALENDAR_RAMP_LIGHT = ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"];
const CALENDAR_RAMP_DARK = ["#1f2937", "#0e4429", "#006d32", "#26a641", "#39d353"];
const CALENDAR_DAY = 864e5;

function calendarNoon(ts) {
  const d = new Date(ts);
  d.setHours(12, 0, 0, 0);
  return d.getTime();
}

function calendarPad(n) {
  return n.toString().padStart(2, "0");
}

/**
 * 日历热力布局：start/end 缺省取数据极值并对齐周边界（weekStart 默认周一）；
 * 数值等宽分 4 档色阶（0/缺测为空档）；granularity: 'day'（列=周 行=星期，
 * 默认）/ 'week'（按月分列、每周一块纵向排列，求和）/ 'month'（单行月合计，求和）；
 * 格子为方块，边长受可用空间与方形上限约束并居中（整年 53 周同款）。
 */
function computeCalendarLayout(plotArea, options, theme) {
  const data = options.calendarData || [];
  if (data.length === 0) return null;
  const cal = options.calendar || {};
  const toTs = (v) => {
    const t = parseDateLike(v);
    return t === null ? null : calendarNoon(t);
  };
  const gran = cal.granularity === "week" || cal.granularity === "month" ? cal.granularity : "day";
  const weekStart = cal.weekStart ?? 1;
  const valueMap = /* @__PURE__ */ new Map();
  let minTs = Infinity;
  let maxTs = -Infinity;
  data.forEach((d) => {
    const ts = toTs(d.date);
    if (ts === null) return;
    valueMap.set(ts, d.value);
    if (ts < minTs) minTs = ts;
    if (ts > maxTs) maxTs = ts;
  });
  if (valueMap.size === 0) return null;
  let startTs = toTs(cal.start) ?? minTs;
  let endTs = toTs(cal.end) ?? maxTs;
  if (endTs < startTs) [startTs, endTs] = [endTs, startTs];
  const ramps = cal.colors || (!isLightColor(theme.backgroundColor) ? CALENDAR_RAMP_DARK : CALENDAR_RAMP_LIGHT);
  const todayTs = calendarNoon(cal.today !== undefined ? (toTs(cal.today) ?? Date.now()) : Date.now());
  // 聚合桶：day = 每天一格（列=周）；week = 每周一格求和；month = 每月一格求和
  const buckets = [];
  const pushBucket = (label, tsList, col, row) => {
    let value = null;
    for (const ts of tsList) {
      if (valueMap.has(ts)) {
        const v = valueMap.get(ts);
        value = typeof value === "number" ? value + v : v;
      }
    }
    buckets.push({ label, col, row, value: typeof value === "number" ? value : null, today: tsList.includes(todayTs) });
  };
  let bucketLabels = [];
  let rows = 1;
  let multiYear = false;
  if (gran === "day") {
    const shift = (new Date(startTs).getDay() - weekStart + 7) % 7;
    const firstWeek = startTs - shift * CALENDAR_DAY;
    const tailShift = (new Date(endTs).getDay() - weekStart + 7) % 7;
    const lastWeek = endTs + (6 - tailShift) * CALENDAR_DAY;
    const cols = Math.round((lastWeek - firstWeek) / CALENDAR_DAY / 7);
    if (cols <= 0) return null;
    rows = 7;
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < 7; row++) {
        const ts = firstWeek + (col * 7 + row) * CALENDAR_DAY;
        if (ts < startTs || ts > endTs) continue;
        const d = new Date(ts);
        pushBucket(`${d.getFullYear()}-${calendarPad(d.getMonth() + 1)}-${calendarPad(d.getDate())}`, [ts], col, row);
      }
    }
    // 月份标签按区间内实际出现的月份、在其首格所在列标注（不看列首的周一起点，
    // 避免整年从 1 月 1 日（非周一）起步时在首列误标上一年 12 月）
    const months = [];
    const seenMonth = /* @__PURE__ */ new Set();
    buckets.forEach((b) => {
      const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(b.label);
      if (!m) return;
      const key = `${m[1]}-${m[2]}`;
      if (seenMonth.has(key)) return;
      seenMonth.add(key);
      months.push({ col: b.col, year: Number(m[1]), month: Number(m[2]) });
    });
    multiYear = new Set(months.map((m) => m.year)).size > 1;
    bucketLabels = months.map((m) => ({
      label: multiYear && m.month === 1 ? `${m.year}年1月` : `${m.month}月`,
      col: m.col,
      year: m.year,
      month: m.month,
    }));
  } else if (gran === "week") {
    // 周粒度：按月分列、每周一块纵向排列——每列 = 一个自然月，块 = 该月内各周合计；
    // 周归属取该周在区间内首个实际日期所在月份（整年 1 月从含 1 月 1 日的那周起算）
    const weeks = /* @__PURE__ */ new Map();
    const months = [];
    const monthIndex = /* @__PURE__ */ new Map();
    for (let ts = startTs; ts <= endTs; ts += CALENDAR_DAY) {
      const d = new Date(ts);
      const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
      if (!monthIndex.has(monthKey)) {
        monthIndex.set(monthKey, months.length);
        months.push({ col: months.length, year: d.getFullYear(), month: d.getMonth() + 1, weeks: 0 });
      }
      const mIdx = monthIndex.get(monthKey);
      const shift2 = (d.getDay() - weekStart + 7) % 7;
      const weekTs = ts - shift2 * CALENDAR_DAY;
      let wk = weeks.get(weekTs);
      if (!wk) {
        const mo = months[mIdx];
        wk = { sum: null, anchor: d, col: mIdx, row: mo.weeks++ };
        weeks.set(weekTs, wk);
      }
      const v = valueMap.get(ts);
      if (v !== undefined) {
        wk.sum = typeof wk.sum === "number" ? wk.sum + v : v;
      }
    }
    weeks.forEach((wk) => {
      buckets.push({
        label: `${wk.anchor.getFullYear()}年${wk.anchor.getMonth() + 1}月${wk.anchor.getDate()}日 当周`,
        col: wk.col,
        row: wk.row,
        value: typeof wk.sum === "number" ? wk.sum : null,
        today: false,
      });
    });
    rows = Math.max(1, ...months.map((m) => m.weeks));
    multiYear = new Set(months.map((m) => m.year)).size > 1;
    // 顶部月份标签即列名：同年「N月」，跨年时 1 月带年份区分
    bucketLabels = months.map((m) => ({
      label: multiYear && m.month === 1 ? `${m.year}年1月` : `${m.month}月`,
      col: m.col,
      year: m.year,
      month: m.month,
    }));
  } else {
    // 月粒度：单行月合计（求和口径）
    const order = [];
    const sums = /* @__PURE__ */ new Map();
    for (let ts = startTs; ts <= endTs; ts += CALENDAR_DAY) {
      const d = new Date(ts);
      const key = `m${d.getFullYear()}-${d.getMonth()}`;
      if (!sums.has(key)) {
        sums.set(key, null);
        order.push({ key, label: `${d.getFullYear()}-${calendarPad(d.getMonth() + 1)}` });
      }
      const v = valueMap.get(ts);
      if (v !== undefined) {
        const prev = sums.get(key);
        sums.set(key, typeof prev === "number" ? prev + v : v);
      }
    }
    order.forEach((b, i) => {
      const value = sums.get(b.key);
      buckets.push({ label: b.label, col: i, row: 0, value: typeof value === "number" ? value : null, today: false });
    });
    const months = order.map((b, i) => {
      const [ys, ms] = b.label.split("-");
      return { col: i, year: Number(ys), month: Number(ms) };
    });
    multiYear = new Set(months.map((m) => m.year)).size > 1;
    // 同年内月桶用「N月」短标签，避免 12 列整年时 "2026-01" 叠字；跨年时 1 月带年份
    bucketLabels = months.map((m) => ({
      label: multiYear && m.month === 1 ? `${m.year}年1月` : `${m.month}月`,
      col: m.col,
      year: m.year,
      month: m.month,
    }));
  }
  let vMax = 0;
  buckets.forEach((b) => {
    if (typeof b.value === "number" && b.value > vMax) vMax = b.value;
  });
  const levelOf = (v) => {
    if (typeof v !== "number" || !(v > 0) || !(vMax > 0)) return 0;
    return Math.max(1, Math.min(4, Math.ceil(v / (vMax / 4))));
  };
  const labelTop = 18;
  const leftBand = gran === "day" ? 28 : 6;
  const gap = Math.max(1, Math.min(8, cal.cellGap ?? 3));
  const scaleH = cal.showScale === false ? 0 : 22;
  const cols = Math.max(1, maxOf(buckets.map((b) => b.col + 1)));
  const availW = plotArea.width - leftBand;
  const availH = plotArea.height - labelTop - scaleH;
  // 方块格（ECharts 日历 / GitHub 贡献图同款）：边长取可用宽高与方形上限（默认 26）的较小值，
  // 网格在可用区内居中——宽画布上不再拉成细长条，周/月粒度也不会大到笨重
  const maxCell = Number.isFinite(cal.cellSize) && cal.cellSize > 0 ? cal.cellSize : 26;
  const fitCell = Math.min(
    (availW - gap * (cols - 1)) / cols,
    (availH - gap * (rows - 1)) / rows,
    maxCell
  );
  const cellSize = Math.max(6, fitCell);
  const gridW = cols * cellSize + gap * (cols - 1);
  const gridH = rows * cellSize + gap * (rows - 1);
  // 水平以整个绘图区为基准居中（左侧星期标签带只是下限，不把网格整体挤偏）
  const originX = plotArea.x + Math.max(leftBand, (plotArea.width - gridW) / 2);
  const originY = plotArea.y + labelTop + Math.max(0, (availH - gridH) / 2);
  const cellW = cellSize;
  const cellH = cellSize;
  const cells = buckets.map((b, i) => ({
    ...b,
    x: originX + b.col * (cellW + gap),
    y: originY + b.row * (cellH + gap),
    w: cellW,
    h: cellH,
    color: ramps[levelOf(b.value)],
    index: i,
  }));
  const weekdayLabels = cal.weekdayLabels || ["日", "一", "二", "三", "四", "五", "六"];
  const showRows = [];
  if (gran === "day") {
    for (let row = 0; row < 7; row++) {
      const name = weekdayLabels[(weekStart + row) % 7];
      if (name === "一" || name === "三" || name === "五" || cal.showAllWeekdays === true) {
        showRows.push({ row, name, y: originY + row * (cellH + gap) + cellH / 2 });
      }
    }
  }
  // 月份标签按文字估算宽度避让：前一个标签放不下就跳过当前标签（窄画布/密集列不叠字）；
  // 周/月视图列距很窄（< 23px）时同年份只标月份数字（1…12），保证 12 列都能读出月份
  const labelStep = cellW + gap;
  const compactMonths = gran !== "day" && labelStep < 23 && !multiYear;
  const labelTextWidth = (text) => {
    let w = 0;
    for (const ch of String(text)) w += ch.charCodeAt(0) > 255 ? 11 : 6.2;
    return w;
  };
  const monthLabels = [];
  let labelRight = -Infinity;
  bucketLabels.forEach((m) => {
    const text = compactMonths ? String(m.month) : m.label;
    const x = originX + m.col * labelStep;
    if (x < labelRight + 4) return;
    monthLabels.push({ label: text, x });
    labelRight = x + labelTextWidth(text);
  });
  return {
    cells,
    cols,
    rows,
    cellW,
    cellH,
    gap,
    granularity: gran,
    monthLabels,
    showRows,
    ramps,
    originX,
    originY,
    scaleH,
  };
}

function renderCalendarHeatmapChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress } = ctx;
  const layout = computeCalendarLayout(plotArea, options, theme);
  if (!layout) return;
  const cal = options.calendar || {};
  // 入场：格子按列序缩放弹出
  layout.cells.forEach((c, i) => {
    const colT = Math.max(0, Math.min(1, progress * 1.8 - (c.col / Math.max(1, layout.cols)) * 0.8));
    const w = c.w * colT;
    const h = c.h * colT;
    // 逐格悬浮量：切换日期时旧格缓退、新格缓进
    const hoverAmt = hoverAmountAt(ctx, i);
    canvasCtx.save();
    roundRect(canvasCtx, c.x + (c.w - w) / 2, c.y + (c.h - h) / 2, w, h, Math.min(3, w / 4, h / 4));
    canvasCtx.fillStyle = hoverAmt > 0.01 ? mixColor(c.color, 0.18 * hoverAmt, "#000000") : c.color;
    canvasCtx.fill();
    if (c.today) {
      canvasCtx.strokeStyle = theme.colors[0];
      canvasCtx.lineWidth = 1.5;
      roundRect(canvasCtx, c.x - 1.5, c.y - 1.5, c.w + 3, c.h + 3, 4);
      canvasCtx.stroke();
    }
    canvasCtx.restore();
  });
  // 月份标签（顶部）与星期标签（贴网格左缘，随网格起点）
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "11px Inter, sans-serif";
  canvasCtx.textAlign = "left";
  canvasCtx.textBaseline = "bottom";
  layout.monthLabels.forEach((m) => canvasCtx.fillText(m.label, m.x, plotArea.y + 15));
  canvasCtx.textAlign = "right";
  canvasCtx.textBaseline = "middle";
  layout.showRows.forEach((r) => canvasCtx.fillText(r.name, layout.originX - 6, r.y));
  canvasCtx.restore();
  // 右下「少 — 多」色阶
  if (cal.showScale !== false && progress > 0.9) {
    canvasCtx.save();
    canvasCtx.font = "10px Inter, sans-serif";
    canvasCtx.fillStyle = theme.textColorSecondary;
    canvasCtx.textBaseline = "middle";
    const swatch = 10;
    let x = plotArea.x + plotArea.width - (swatch + 4) * 5 - 30;
    canvasCtx.textAlign = "right";
    canvasCtx.fillText("少", x - 6, plotArea.y + plotArea.height - 8);
    layout.ramps.forEach((color) => {
      roundRect(canvasCtx, x, plotArea.y + plotArea.height - 13, swatch, swatch, 2);
      canvasCtx.fillStyle = color;
      canvasCtx.fill();
      x += swatch + 4;
    });
    canvasCtx.textAlign = "left";
    canvasCtx.fillText("多", x + 2, plotArea.y + plotArea.height - 8);
    canvasCtx.restore();
  }
}

function calendarHitTest(canvasX, canvasY, plotArea, options, theme, layoutOverride = null) {
  const layout = layoutOverride || computeCalendarLayout(plotArea, options, theme);
  if (!layout) return null;
  for (const c of layout.cells) {
    if (c.placeholder) continue;
    if (canvasX >= c.x && canvasX <= c.x + c.w && canvasY >= c.y && canvasY <= c.y + c.h) {
      return {
        index: c.index,
        params: {
          seriesName: c.label,
          name: c.label,
          value: c.value,
          color: c.color,
          dataIndex: c.index,
          seriesIndex: 0
        }
      };
    }
  }
  return null;
}

function getHeatmapCategories(options) {
  const heatmapData = options.heatmapData || [];
  let xCategories = Array.from(new Set(heatmapData.map((d) => d.x)));
  let yCategories = Array.from(new Set(heatmapData.map((d) => d.y)));
  const sortBy = options.heatmapSortBy;
  if (sortBy === "name") {
    xCategories = [...xCategories].sort((a, b) => a.localeCompare(b));
    yCategories = [...yCategories].sort((a, b) => a.localeCompare(b));
  } else if (sortBy === "value") {
    const yTotals = /* @__PURE__ */ new Map();
    heatmapData.forEach((d) => yTotals.set(d.y, (yTotals.get(d.y) || 0) + d.value));
    yCategories = [...yCategories].sort((a, b) => (yTotals.get(b) || 0) - (yTotals.get(a) || 0));
  }
  return { xCategories, yCategories };
}
function renderHeatmapChart(ctx) {
  const { ctx: canvasCtx, theme, plotArea, options, progress } = ctx;
  const heatmapData = options.heatmapData || [];
  if (heatmapData.length === 0) return;
  const heatmapConfig = options.heatmap || {};
  const colorScale = heatmapConfig.colorScale || [...CHART_COLORS.heatmapScale];
  const { xCategories, yCategories } = getHeatmapCategories(options);
  // 脏数据含 NaN 时极值会变 NaN：配色比例失效，fillStyle 落空沿用上一帧——求极值前过滤
  const values = heatmapData.map((d) => d.value).filter((v) => typeof v === "number" && Number.isFinite(v));
  const minValue = values.length ? minOf(values) : 0;
  const maxValue = values.length ? maxOf(values) : 1;
  const valueRange = maxValue - minValue || 1;
  const cellWidth = plotArea.width / xCategories.length;
  const cellHeight = plotArea.height / yCategories.length;
  function getColor(value, customColor) {
    if (customColor) return customColor;
    // 单元格值本身非有限：取色阶底色，避免 fillStyle 拿到 undefined
    if (typeof value !== "number" || !Number.isFinite(value)) return colorScale[0];
    const ratio = (value - minValue) / valueRange;
    const index = Math.min(colorScale.length - 1, Math.floor(ratio * colorScale.length));
    return colorScale[index];
  }
  heatmapData.forEach((point, i) => {
    const xIndex = xCategories.indexOf(point.x);
    const yIndex = yCategories.indexOf(point.y);
    if (xIndex < 0 || yIndex < 0) return;
    const x = plotArea.x + xIndex * cellWidth;
    const y = plotArea.y + yIndex * cellHeight;
    // 逐格悬浮量：切换格子时旧格描边缓退、新格缓进
    const hoverAmt = hoverAmountAt(ctx, i);
    canvasCtx.save();
    const color = getColor(point.value, point.color);
    canvasCtx.fillStyle = color;
    const padding = 1;
    roundRect(canvasCtx, x + padding, y + padding, cellWidth - padding * 2, cellHeight - padding * 2, 3);
    canvasCtx.fill();
    if (hoverAmt > 0.01) {
      canvasCtx.globalAlpha = hoverAmt;
      canvasCtx.strokeStyle = theme.textColor;
      canvasCtx.lineWidth = 2;
      canvasCtx.stroke();
    }
    if (heatmapConfig.showValues && progress > 0.8) {
      const formatter = heatmapConfig.formatter || ((v) => Number.isInteger(v) ? v.toString() : parseFloat(v.toFixed(2)).toString());
      const text = formatter(point.value);
      // 格内数值完整放得下才画：窄格/矮格直接留白（tooltip 仍有值），不溢出邻格
      canvasCtx.font = "11px Inter, sans-serif";
      if (cellWidth >= 24 && cellHeight >= 16 && canvasCtx.measureText(text).width <= cellWidth - 8) {
        canvasCtx.fillStyle = getContrastText(color);
        canvasCtx.textAlign = "center";
        canvasCtx.textBaseline = "middle";
        canvasCtx.fillText(text, x + cellWidth / 2, y + cellHeight / 2);
      }
    }
    canvasCtx.restore();
  });
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "11px Inter, sans-serif";
  canvasCtx.textAlign = "center";
  canvasCtx.textBaseline = "top";
  xCategories.forEach((cat, i) => {
    canvasCtx.fillText(cat, plotArea.x + (i + 0.5) * cellWidth, plotArea.y + plotArea.height + 8);
  });
  canvasCtx.restore();
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "11px Inter, sans-serif";
  canvasCtx.textAlign = "right";
  canvasCtx.textBaseline = "middle";
  yCategories.forEach((cat, i) => {
    canvasCtx.fillText(cat, plotArea.x - 8, plotArea.y + (i + 0.5) * cellHeight);
  });
  canvasCtx.restore();
  const colorBarEnabled = heatmapConfig.colorBar === true || options.heatmapColorBar === true;
  if (colorBarEnabled) {
    const barWidth = 12;
    const barX = plotArea.x + plotArea.width + 18;
    const barY = plotArea.y;
    const barHeight = Math.min(plotArea.height, 200);
    const gradient = canvasCtx.createLinearGradient(0, barY + barHeight, 0, barY);
    colorScale.forEach((c, i) => gradient.addColorStop(colorScale.length === 1 ? 0 : i / (colorScale.length - 1), c));
    canvasCtx.save();
    roundRect(canvasCtx, barX, barY, barWidth, barHeight, 3);
    canvasCtx.fillStyle = gradient;
    canvasCtx.fill();
    canvasCtx.fillStyle = theme.textColorSecondary;
    canvasCtx.font = "10px Inter, sans-serif";
    canvasCtx.textAlign = "left";
    canvasCtx.textBaseline = "middle";
    canvasCtx.fillText(formatterOrPlain(maxValue), barX + barWidth + 4, barY + 5);
    canvasCtx.fillText(formatterOrPlain(minValue), barX + barWidth + 4, barY + barHeight - 5);
    canvasCtx.restore();
  }
  function formatterOrPlain(v) {
    return heatmapConfig.formatter ? heatmapConfig.formatter(v) : Number.isInteger(v) ? v.toString() : parseFloat(v.toFixed(2)).toString();
  }
}
/** K线+成交量布局口径：渲染与 y 轴绘制共用（价格区上、量带下） */
function candleVolumeLayout(plotArea, options, hiddenSeries) {
  const candleData = options.candleData || [];
  const volumeData = options.volumeData || [];
  const on = candleData.length > 0
    && volumeData.length === candleData.length
    && !(hiddenSeries && hiddenSeries.has(VOLUME_SERIES_NAME));
  const ratio = Math.max(0.15, Math.min(0.4, options.volumeHeight ?? 0.24));
  const priceArea = on
    ? { x: plotArea.x, y: plotArea.y, width: plotArea.width, height: plotArea.height * (1 - ratio) }
    : { x: plotArea.x, y: plotArea.y, width: plotArea.width, height: plotArea.height };
  const bandTop = on ? plotArea.y + priceArea.height + 1 : null;
  return { on, ratio, priceArea, bandTop };
}

/**
 * 量带绘制（K 线 / 折线分时共用）：flags 为每根的涨跌布尔（决定颜色），
 * baseY 为量带底、bandTop 为量带顶；不画轴（量纲从属），最高柱顶标 compact max。
 */
function renderVolumeBand(ctx, volumeData, flags, baseY, bandTop, barWidth, slotWidth, plotWidth, plotX, theme, progress, upColor = UP_COLOR, downColor = DOWN_COLOR) {
  const { ctx: canvasCtx, hiddenSeries } = ctx;
  if (hiddenSeries && hiddenSeries.has(VOLUME_SERIES_NAME)) return;
  const volMax = maxOf(volumeData.filter((v) => Number.isFinite(v)), 1);
  const bandHeight = Math.max(4, baseY - bandTop);
  volumeData.forEach((vol, i) => {
    if (!Number.isFinite(vol)) return;
    const color = flags[i] ? upColor : downColor;
    const h = Math.max(1, vol / volMax * bandHeight * 0.92 * progress);
    const x = plotX + (i + 0.5) * slotWidth;
    canvasCtx.save();
    // 逐量柱悬浮量：0.55 基准 → 0.85 强调，随量缓动
    canvasCtx.globalAlpha = 0.55 + 0.3 * hoverAmountAt(ctx, i);
    canvasCtx.fillStyle = color;
    canvasCtx.fillRect(x - barWidth / 2, baseY - 1 - h, barWidth, h);
    canvasCtx.restore();
  });
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "10px Inter, sans-serif";
  canvasCtx.textAlign = "right";
  canvasCtx.textBaseline = "bottom";
  canvasCtx.fillText(formatCompact(volMax), plotX + plotWidth - 2, bandTop + 12);
  canvasCtx.restore();
  // 价格/量带分界线
  canvasCtx.save();
  canvasCtx.strokeStyle = theme.gridColor;
  canvasCtx.lineWidth = 1;
  canvasCtx.beginPath();
  canvasCtx.moveTo(plotX, bandTop);
  canvasCtx.lineTo(plotX + plotWidth, bandTop);
  canvasCtx.stroke();
  canvasCtx.restore();
}

/**
 * K 线 + 成交量（DESIGN §3.10）：volumeData 与 candleData 等长时开启副图，
 * 绘图区下部 24% 为量带，K 线压缩到上部；量柱颜色跟随当日涨跌 @55%，
 * 带不画轴（量纲从属）。图例「成交量」点选后量带隐去、K 线回铺全高。
 */
function renderCandleChart(ctx, yRange) {
  const { ctx: canvasCtx, theme, plotArea, options, progress, hiddenSeries } = ctx;
  const candleData = options.candleData || [];
  if (candleData.length === 0) return;
  const upColor = options.candleUpColor || UP_COLOR;
  const downColor = options.candleDownColor || DOWN_COLOR;
  const volumeData = options.volumeData || [];
  const vol = candleVolumeLayout(plotArea, options, hiddenSeries);
  const volumeOn = vol.on;
  const priceArea = vol.priceArea;
  const categoryWidth = plotArea.width / candleData.length;
  const candleWidth = Math.min(categoryWidth * 0.6, 24);
  const yFor = (v) => priceArea.y + priceArea.height - (v - yRange.min) / (yRange.max - yRange.min) * priceArea.height * progress;
  candleData.forEach((candle, i) => {
    const x = plotArea.x + (i + 0.5) * categoryWidth;
    // 逐根悬浮量：切换 K 线时旧根缓退、新根缓进
    const hoverAmt = hoverAmountAt(ctx, i);
    const isUp = candle.close >= candle.open;
    const color = isUp ? upColor : downColor;
    const highY = yFor(candle.high);
    const lowY = yFor(candle.low);
    canvasCtx.save();
    canvasCtx.strokeStyle = color;
    canvasCtx.lineWidth = 1;
    canvasCtx.beginPath();
    canvasCtx.moveTo(x, highY);
    canvasCtx.lineTo(x, lowY);
    canvasCtx.stroke();
    const openY = yFor(candle.open);
    const closeY = yFor(candle.close);
    const bodyTop = Math.min(openY, closeY);
    const bodyHeight = Math.max(1, Math.abs(closeY - openY));
    // 悬浮强调随该根悬浮量缓动（同色加深一档 + 描边淡入，不位移）
    canvasCtx.fillStyle = hoverAmt > 0.01 ? mixColor(color, 0.12 * hoverAmt, "#000000") : color;
    canvasCtx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
    if (hoverAmt > 0.01) {
      canvasCtx.globalAlpha = hoverAmt;
      canvasCtx.strokeStyle = theme.textColor;
      canvasCtx.lineWidth = 1.5;
      canvasCtx.strokeRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
    }
    canvasCtx.restore();
  });
  // 量带：颜色跟随涨跌 @55%，不画轴；最高量柱顶标 max（10px 次要色）
  if (volumeOn) {
    renderVolumeBand(
      ctx, volumeData,
      candleData.map((c) => c.close >= c.open),
      plotArea.y + plotArea.height, vol.bandTop,
      candleWidth, categoryWidth, plotArea.width, plotArea.x,
      theme, progress, upColor, downColor
    );
  }
  // MA 均线（candleMa: [5, 10, …] 收盘价简单移动平均），图例可点选显隐
  drawCandleMaLines(ctx, candleData, yRange, priceArea, categoryWidth, progress);
  canvasCtx.save();
  canvasCtx.fillStyle = theme.textColorSecondary;
  canvasCtx.font = "11px Inter, sans-serif";
  canvasCtx.textAlign = "center";
  canvasCtx.textBaseline = "top";
  const interval = Math.ceil(candleData.length / 10);
  // 与类目轴同一规则：首末必留，离末位不足一个步长的网格标签让位
  const lastIndex = candleData.length - 1;
  candleData.forEach((candle, i) => {
    if (i !== 0 && i !== lastIndex && (i % interval !== 0 || lastIndex - i < interval)) return;
    const x = plotArea.x + (i + 0.5) * categoryWidth;
    canvasCtx.fillText(candle.label, x, plotArea.y + plotArea.height + 8);
  });
  canvasCtx.restore();
}

/**
 * MA 均线：candleMa 配置周期数组（如 [5, 10]），按收盘价画简单移动平均；
 * 颜色取系列色板顺序，图例项 MA5/MA10 走 hiddenSeries 点选显隐。
 */
function drawCandleMaLines(ctx, candleData, yRange, priceArea, categoryWidth, progress) {
  const { ctx: canvasCtx, theme, options, hiddenSeries } = ctx;
  const periods = Array.isArray(options.candleMa) ? options.candleMa : [];
  if (periods.length === 0 || candleData.length === 0) return;
  const closes = candleData.map((c) => c.close);
  const yFor = (v) => priceArea.y + priceArea.height - (v - yRange.min) / (yRange.max - yRange.min) * priceArea.height * progress;
  periods.forEach((days, pi) => {
    const name = `MA${days}`;
    if (hiddenSeries.has(name)) return;
    if (!(days >= 2) || closes.length < days) return;
    const color = options.candleMaColors?.[pi] || theme.colors[pi % theme.colors.length];
    canvasCtx.save();
    canvasCtx.strokeStyle = color;
    canvasCtx.lineWidth = 1.25;
    canvasCtx.globalAlpha = 0.9;
    canvasCtx.beginPath();
    let started = false;
    for (let i = days - 1; i < closes.length; i++) {
      let sum = 0;
      for (let k = i - days + 1; k <= i; k++) sum += closes[k];
      const x = priceArea.x + (i + 0.5) * categoryWidth;
      const y = yFor(sum / days);
      if (!started) {
        canvasCtx.moveTo(x, y);
        started = true;
      } else {
        canvasCtx.lineTo(x, y);
      }
    }
    canvasCtx.stroke();
    canvasCtx.restore();
  });
}

/** 量纲紧凑读法：1.2万 / 3.4亿 式（量带 max 标注用） */
function formatCompact(v) {
  if (v >= 1e8) return `${parseFloat((v / 1e8).toFixed(1))}亿`;
  if (v >= 1e4) return `${parseFloat((v / 1e4).toFixed(1))}万`;
  return Number.isInteger(v) ? String(v) : parseFloat(v.toFixed(2)).toString();
}
export {
  CALENDAR_RAMP_DARK,
  CALENDAR_RAMP_LIGHT,
  calendarHitTest,
  candleVolumeLayout,
  computeCalendarLayout,
  drawCandleMaLines,
  formatCompact,
  getHeatmapCategories,
  renderCalendarHeatmapChart,
  renderCandleChart,
  renderFunnelChart,
  renderGaugeChart,
  renderHeatmapChart,
  renderVolumeBand
};
