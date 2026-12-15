<template>
  <div
    ref="containerRef"
    class="ev-chart"
    :style="[containerStyle, { cursor: cursorStyle }]"
  >
    <canvas
      v-if="!isEmpty && !internalError"
      ref="canvasRef"
      class="ev-chart__canvas"
      role="img"
      :tabindex="canvasFocusable ? 0 : -1"
      :aria-label="props.options.ariaLabel || ariaLabelText"
      @keydown="handleChartKeydown"
      @focusout="handleFocusOut"
      :style="canvasStyle"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerUp"
      @dblclick="handleDblClick"
      @pointerleave="handlePointerLeave"
    />

    <!-- HTML 覆盖层：富文本旁白 / 自定义标记（默认不拦截鼠标，内容可自行开启） -->
    <div v-if="!isEmpty && !props.options.loading && !internalError && $slots.overlay" class="ev-chart__overlay">
      <slot name="overlay" :plot-area="overlayInfo.plotArea" :theme="overlayInfo.theme" :options="props.options" />
    </div>

    <!-- 空数据占位 -->
    <Transition name="ev-chart-fade">
      <div v-if="isEmpty && !props.options.loading && !internalError" class="ev-chart__empty">
        <div class="ev-chart__empty-icon-wrap">
          <component :is="DataLine" class="ev-chart__empty-img" />
        </div>
        <span class="ev-chart__empty-text">{{ emptyTextI18n }}</span>
      </div>
    </Transition>

    <!-- 加载中骨架 -->
    <Transition name="ev-chart-fade">
      <div v-if="props.options.loading && !internalError" class="ev-chart__loading">
        <div class="ev-chart__loading-bars">
          <div v-for="i in 6" :key="i" class="ev-chart__loading-bar" :style="{ animationDelay: `${i * 80}ms` }" />
        </div>
      </div>
    </Transition>

    <!-- 错误边界 -->
    <Transition name="ev-chart-fade">
      <div v-if="internalError" class="ev-chart__error">
        <span class="ev-chart__error-icon">
          <!-- 形状取自 Remix Icon v4.9.1 error-warning-line（Remix Icon License v1.0）。
               图表包 peer 里没有组件库，拿不到 EbIcon，因此内联同一份 path 数据而不是自绘 -->
          <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="currentColor">
            <path d="M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20ZM11 15H13V17H11V15ZM11 7H13V13H11V7Z" />
          </svg>
        </span>
        <span class="ev-chart__error-text">{{ internalError }}</span>
      </div>
    </Transition>

    <Transition name="ev-chart-tooltip">
      <div
        v-if="tooltipVisible && tooltipContent"
        ref="tooltipRef"
        class="ev-chart__tooltip ec-tooltip"
        :class="`ev-chart__tooltip--${tooltipPlacement}`"
        :style="tooltipStyle"
        role="tooltip"
        v-html="tooltipContent"
      />
    </Transition>

    <!-- aria-live 区域，供屏幕阅读器读出hover信息 -->
    <div class="ev-chart__sr-only" role="status" aria-live="polite">
      {{ ariaLiveText }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, h } from "vue";
import { INTERACTION, applyWheelZoom, applyPinchZoom, resolveCursor, pickTooltipRows } from "./interactions";
import { maxOf, minOf } from "./extent";
import { prefersReducedMotion, staggerProgress } from "./motion";
import {
  renderChart,
  createAnimation,
  updateAnimation,
  getTheme,
  getLegendBounds,
  getPadding,
  resolveTickExtendedRange,
  computeBins,
  squarifyTreemap,
  getHeatmapCategories,
  xToCategoryIndex,
  zoomToSlice,
  getDataZoomConfig,
  getSliderGeometry,
  windowToX,
  xToPercent,
  computeSunburstGeometry,
  sunburstValue,
  funnelStepColor,
  buildPieSlices,
  collectLegendItems,
  pieHitTest,
  getToolboxBounds,
  createSvgRecorder,
  isMissingValue,
  sankeyHitTest,
  computeSankeyLayout,
  vennHitTest,
  chordHitTest,
  arcHitTest,
  ganttHitTest,
  computeGanttLayout,
  boxplotHitTest,
  computeBoxplotGeometry,
  computeFacetGrids,
  computeMatrixCells,
  matrixFieldExtent,
  scatterPointPositions,
  scatterGroupColors,
  calendarHitTest,
  computeCalendarLayout,
  computeChordLayout,
  computeArcLayout,
  computeVennLayout,
  computeBumpRanks,
  computeKeyNavTargets,
  resetTimeAxisCache
} from "./renderer";
import { DEFAULT_I18N_ZH, UP_COLOR, DOWN_COLOR } from "./types";
import { waterfallSteps } from "./renderer/core";
import { registerConnector, broadcastConnect } from "./connect";
import { validateOptions } from "./schema";
// 空态占位图标（折线）— 内联 SVG，保持本库零跨库依赖
const DataLine = () =>
  h("svg", { viewBox: "0 0 24 24", width: "1em", height: "1em", "aria-hidden": "true" }, [
    h("path", {
      fill: "currentColor",
      d: "M5 3V19H21V21H3V3H5ZM20.2929 6.29289L21.7071 7.70711L16 13.4142L13 10.415L8.70711 14.7071L7.29289 13.2929L13 7.58579L16 10.585L20.2929 6.29289Z"
    })
  ]);
defineOptions({ name: "EvChart" });
// 运行时 props 由 EvChartProps 接口手工还原（esbuild 剥泛型时一并剥掉；默认值并入声明，替代 withDefaults）
const props = defineProps({
  options: { type: Object, required: true },
  width: { type: [String, Number], default: "100%" },
  height: { type: [String, Number], default: 400 },
  responsive: { type: Boolean, default: true },
  devicePixelRatio: { type: Number, default: undefined },
});
const emit = defineEmits([
  "ready",
  "click",
  "legend-click",
  "hover",
  "unhover",
  "animation-end",
  "data-update",
  "brush-select",
  "zoom",
  "scene-change",
]);
const i18n = computed(() => ({
  ...DEFAULT_I18N_ZH,
  ...props.options?.i18n || {}
}));
const emptyTextI18n = computed(() => props.options?.emptyText || i18n.value.noData || "\u6682\u65E0\u6570\u636E");
const TYPE_LABELS = { line: "折线图", area: "面积图", bar: "柱状图", "stacked-bar": "堆叠柱状图", "horizontal-bar": "条形图", pie: "饼图", doughnut: "环形图", rose: "玫瑰图", radar: "雷达图", scatter: "散点图", "scatter-matrix": "散点矩阵", funnel: "漏斗图", gauge: "仪表盘", heatmap: "热力图", "calendar-heatmap": "日历热力图", candle: "K 线图", bin: "直方图", bullet: "子弹图", treemap: "矩形树图", sparkline: "迷你趋势图", waterfall: "瀑布图", boxplot: "箱线图", sunburst: "旭日图", mixed: "混合双轴图", sankey: "桑基图", venn: "韦恩图", chord: "弦图", arc: "弧长连接图", gantt: "甘特图", bump: "排名变化图", streamgraph: "河流图", violin: "小提琴图" };
const NAME_KEYS = ["series", "pieData", "funnelData", "vennData", "bulletData", "treemapData", "boxData", "sunburstData", "radarSeries", "ganttData", "scatterData", "heatmapData", "calendarData", "candleData", "matrixData", "chordData", "arcData", "violinData"];
function collectAltNames(o, acc) {
  NAME_KEYS.forEach((key) => {
    const rows = o[key];
    if (!Array.isArray(rows)) return;
    rows.forEach((row) => {
      const n = row && (row.name || row.label);
      if (n) acc.add(String(n));
      if (row && Array.isArray(row.sets)) row.sets.forEach((s) => acc.add(String(s)));
    });
  });
  if (Array.isArray(o.radarIndicators)) o.radarIndicators.forEach((r) => r && r.name && acc.add(String(r.name)));
  // 桑基 / 弦 / 弧长的节点藏在对象节点的 nodes 数组里（不是顶层数组），单独收集
  ["sankeyData", "chordData", "arcData"].forEach((key) => {
    const nodes = o[key]?.nodes;
    if (Array.isArray(nodes)) nodes.forEach((n) => n && n.name && acc.add(String(n.name)));
  });
  (o.labels || []).forEach((l) => l != null && acc.add(String(l)));
}
const ariaLabelText = computed(() => {
  if (props.options?.ariaLabel) return props.options.ariaLabel;
  const o = props.options || {};
  const typeLabel = TYPE_LABELS[o.type] || "图表";
  const title = o.title ? `《${o.title}》` : "";
  const names = new Set();
  collectAltNames(o, names);
  const nameList = [...names].slice(0, 6).join("、");
  const namePart = nameList ? `，包含 ${nameList}${names.size > 6 ? " 等" : ""}` : "";
  return `${typeLabel}${title}${namePart}`;
});
/** 只有具备键盘巡历的图型才可聚焦（tabindex=0）——聚焦后按键无反应比不可聚焦更伤 */
const canvasFocusable = computed(() => !isEmpty.value && !internalError.value && KEYNAV_TYPES.has(props.options.type));
const ariaLiveText = ref("");
const isEmpty = computed(() => {
  if (props.options.loading) return false;
  const opt = props.options;
  switch (opt.type) {
    case "pie":
    case "doughnut":
    case "rose":
      // 无非正值（全 0 / 负值）画不出扇区，直接走空态占位而不是留白画布
      return !opt.pieData || opt.pieData.length === 0 || opt.pieData.every((d) => !(d.value > 0));
    case "scatter":
      return !opt.scatterData || opt.scatterData.length === 0;
    case "funnel":
      return !opt.funnelData || opt.funnelData.length === 0;
    case "gauge":
      return !opt.gauge;
    case "heatmap":
      return !opt.heatmapData || opt.heatmapData.length === 0;
    case "calendar-heatmap":
      return !opt.calendarData || opt.calendarData.length === 0;
    case "candle":
      return !opt.candleData || opt.candleData.length === 0;
    case "bump":
    case "streamgraph":
      return !opt.labels || opt.labels.length === 0 || !opt.series || opt.series.length === 0;
    case "violin":
      return !opt.violinData || opt.violinData.length === 0;
    case "bullet":
      return !opt.bulletData || opt.bulletData.length === 0;
    case "treemap":
      return !opt.treemapData || opt.treemapData.length === 0;
    case "sunburst":
      return !opt.sunburstData || opt.sunburstData.length === 0;
    case "boxplot":
      return !opt.boxData || opt.boxData.length === 0;
    case "waterfall":
    case "mixed":
      return !opt.labels?.length || !opt.series?.length;
    case "bin":
      return !opt.series || opt.series.length === 0 || opt.series.every((s) => !s.data || s.data.length === 0);
    case "sparkline":
      return !opt.series || opt.series.length === 0 || !opt.series[0]?.data?.length;
    case "radar":
      return !opt.radarIndicators?.length || !opt.radarSeries?.length;
    case "sankey":
    case "chord":
    case "arc":
      return !((opt.sankeyData || opt.chordData || opt.arcData)?.nodes?.length);
    case "venn":
      // 韦恩布局只支持 1–3 个单集合（超出无闭合解），与 computeVennLayout 同一口径
      if (!opt.vennData || opt.vennData.length === 0) return true;
      {
        const circles = opt.vennData.filter((d) => !d.sets || d.sets.length === 1);
        return circles.length === 0 || circles.length > 3;
      }
    case "gantt":
      return !opt.ganttData || opt.ganttData.length === 0;
    case "scatter-matrix":
      return !opt.matrixFields?.length || !opt.matrixData?.length;
    default:
      return !opt.labels?.length || !opt.series?.length;
  }
});
const internalError = ref(null);
const containerRef = ref();
const canvasRef = ref();
const tooltipRef = ref();
const tooltipVisible = ref(false);
const tooltipContent = ref("");
const tooltipX = ref(0);
const tooltipY = ref(0);
const tooltipPlacement = ref("top");
let tooltipRafId = null;
let destroyed = false;
let lastMouseClientX = 0;
let lastMouseClientY = 0;
let lastWidth = 0;
let lastHeight = 0;
let isEnterAnimating = false;
// 层级图型切换过渡（矩形树图 ↔ 旭日图）：切换前抓一帧旧画布，新图入场期间旧帧淡出
let pendingHierarchySnapshot = null;
let hierarchySwitchFade = null;
let animationState = createAnimation();
let animationFrameId = null;
let hoverIndex = -1;
let hoverAnimProgress = 0;
// 饼族逐扇区悬浮量（sourceIndex → 0..1）：逐扇区独立计时，切换时旧扇区缓退、新扇区缓进
let pieHoverAmounts = /* @__PURE__ */ new Map();
// 悬浮图例项对应的饼扇区源下标（图例悬浮时同步抽出对应扇区，离开即收回）
let legendPieKey = null;
// 非饼族逐元素悬浮量（索引 → 0..1）：与饼族同一套逐键插值机制
let hoverAmounts = /* @__PURE__ */ new Map();
// 系列图例点选补间：隐藏项数值缓缩到 0 / 显示项从 0 缓长回原位，不重放 1200ms 整图入场
let seriesLegendTween = null;
let seriesLegendTweenFrameId = null;
// 工具箱按钮悬浮量（feature → 0..1）：按钮底色与图标色随量缓动，不再瞬切
let toolboxHoverAmounts = /* @__PURE__ */ new Map();
// 图例点选补间（饼族）：隐藏项缓缩到 0、显示项缓长回原位；不重放整图入场动画
let legendTweenState = null;
let legendTweenFrameId = null;
const EMPTY_HIDDEN = /* @__PURE__ */ new Set();
const hiddenSeries = ref(/* @__PURE__ */ new Set());
const focusSeries = ref(null);
// 显式 emphasis 焦点（系列名或索引）：优先于图例悬浮强调
const emphasisSeriesName = computed(() => {
  const em = props.options.emphasis;
  if (!em || em.series === undefined || em.dimOthers === false) return null;
  const isPieFamily = ["pie", "doughnut", "rose"].includes(props.options.type);
  if (typeof em.series === "number") {
    if (isPieFamily) {
      const d = (props.options.pieData || [])[em.series];
      return d ? (d.name ?? d.label ?? null) : null;
    }
    return props.options.series?.[em.series]?.name ?? null;
  }
  return em.series || null;
});
// 逐系列淡化档位（系列名 → 0..1，1 = 全淡化）：图例悬浮从 A 切到 B 时 A 缓退、B 缓进
let focusDim = { base: 0, overrides: /* @__PURE__ */ new Map() };
const hoveredToolbox = ref(null);
let mouseX = -1;
let mouseY = -1;
let tweenFrameId = null;
let tweenState = null;
let darkModeObserver = null;
let lastIsDark = false;
const initialZoom = getDataZoomConfig(props.options);
const zoomRange = ref({
  start: initialZoom?.start ?? 0,
  end: initialZoom?.end ?? 100
});
let lastZoomKey = initialZoom ? JSON.stringify({
  e: initialZoom.enabled,
  s: initialZoom.start,
  e2: initialZoom.end,
  p: initialZoom.position,
  h: initialZoom.height
}) : "";
let dragMode = "none";
let dragStartX = 0;
let dragStartY = 0;
let dragStartRange = { start: 0, end: 100 };
const brushRect = ref(null);
let suppressClick = false;
let brushDragged = false;
// spec 版本号：宿主可能传非响应式普通对象，computed 需要一个可失效的依赖
const specVersion = ref(0);
// overlay 作用域插槽的入参（render 时刷新）
const overlayInfo = ref({
  plotArea: { x: 0, y: 0, width: 0, height: 0 },
  theme: getTheme(false, undefined),
  options: null,
});
const effectiveOptions = computed(() => {
  specVersion.value;
  const opt = props.options;
  // scenes：当前幕 patch 浅合并（顶层键替换），再走缩放切片
  const scene = opt.scenes?.items?.[sceneIndex.value];
  const base = scene?.patch ? { ...opt, ...scene.patch } : opt;
  const zoom = getDataZoomConfig(base);
  if (!zoom) return base;
  const range = zoomRange.value;
  if (range.start <= 0 && range.end >= 100) return base;
  const sliced = { ...base };
  const n = (base.labels || []).length;
  if (n > 0) {
    const { startIdx, endIdx } = zoomToSlice(range, n);
    sliced.labels = (base.labels || []).slice(startIdx, endIdx);
    if (base.series) {
      sliced.series = base.series.map((s) => ({ ...s, data: s.data.slice(startIdx, endIdx) }));
    }
    if (base.candleData) {
      sliced.candleData = base.candleData.slice(startIdx, endIdx);
    }
    if (base.volumeData) {
      sliced.volumeData = base.volumeData.slice(startIdx, endIdx);
    }
    ;
    sliced.__sliceStart = startIdx;
  } else if (base.candleData) {
    // K 线无 labels 基线：按 candleData 长度切片，volumeData 同步（长度不等长时量带会静默关闭）
    const cn = base.candleData.length;
    if (cn > 0) {
      const { startIdx, endIdx } = zoomToSlice(range, cn);
      sliced.candleData = base.candleData.slice(startIdx, endIdx);
      if (base.volumeData) {
        sliced.volumeData = base.volumeData.slice(startIdx, endIdx);
      }
      sliced.__sliceStart = startIdx;
    }
  } else if (base.scatterData && base.scatterData.length > 0) {
    const xs = base.scatterData.map((d) => d.x);
    const xMin = minOf(xs);
    const xMax = maxOf(xs);
    const span = xMax - xMin || 1;
    const lo = xMin + range.start / 100 * span;
    const hi = xMin + range.end / 100 * span;
    const filtered = base.scatterData.filter((d) => d.x >= lo && d.x <= hi);
    sliced.scatterData = filtered.length > 0 ? filtered : base.scatterData;
  }
  return sliced;
});
// ─── scenes 编排：分幕 reveal（duration 幕过渡时长 / hold 过渡后停留） ───
const sceneIndex = ref(0);
let sceneTimer = null;
let sceneAnimOverride = null;
function stopSceneTimer() {
  if (sceneTimer !== null) {
    clearTimeout(sceneTimer);
    sceneTimer = null;
  }
}
function applyScene(i, opts = {}) {
  const items = props.options.scenes?.items || [];
  if (items.length === 0) return;
  const next = Math.max(0, Math.min(i, items.length - 1));
  if (next === sceneIndex.value && !opts.force) return;
  sceneIndex.value = next;
  const item = items[next];
  sceneAnimOverride = item?.duration
    ? { ...(props.options.animation || {}), duration: item.duration }
    : null;
  emit("scene-change", { index: next, total: items.length });
  render(true, sceneAnimOverride);
  scheduleSceneAdvance();
}
function scheduleSceneAdvance() {
  stopSceneTimer();
  const scenes = props.options.scenes;
  if (!scenes?.autoplay) return;
  const item = scenes.items?.[sceneIndex.value];
  if (!item) return;
  const wait = Math.max(0, (item.duration ?? 1200) + (item.hold ?? 0));
  sceneTimer = setTimeout(() => {
    const total = props.options.scenes?.items?.length ?? 0;
    if (total === 0) return;
    if (sceneIndex.value >= total - 1) {
      if (props.options.scenes?.loop) applyScene(0, { force: true });
    } else {
      applyScene(sceneIndex.value + 1);
    }
  }, wait);
}
function syncScenes() {
  const total = props.options.scenes?.items?.length ?? 0;
  if (total === 0) {
    stopSceneTimer();
    if (sceneIndex.value !== 0) sceneIndex.value = 0;
    return;
  }
  if (sceneIndex.value >= total) sceneIndex.value = 0;
  scheduleSceneAdvance();
}
function sliceStartOffset() {
  return effectiveOptions.value.__sliceStart || 0;
}
function isZoomEnabled() {
  return getDataZoomConfig(props.options) !== null;
}
const containerStyle = computed(() => {
  const width = typeof props.width === "number" ? `${props.width}px` : props.width;
  let height;
  if (typeof props.height === "number") {
    height = `${props.height}px`;
  } else if (/^\d+$/.test(props.height)) {
    height = `${props.height}px`;
  } else {
    height = props.height;
  }
  return {
    width,
    height,
    // 交互常量经 CSS 变量下发（DESIGN 交互规范：单一事实源 interactions.js）
    "--ev-tooltip-pos-transition": INTERACTION.tooltip.posTransition,
    "--ev-tooltip-fade-transition": INTERACTION.tooltip.fadeTransition,
  };
});
const cursorStyle = ref("default");
const dpr = computed(() => props.devicePixelRatio || window.devicePixelRatio || 1);
const tooltipStyle = computed(() => ({
  left: `${tooltipX.value}px`,
  top: `${tooltipY.value}px`
}));
function updateTooltipPosition(clientX, clientY) {
  const container = containerRef.value;
  if (!container) return;
  const containerRect = container.getBoundingClientRect();
  const relX = clientX - containerRect.left;
  const relY = clientY - containerRect.top;
  const el = tooltipRef.value;
  const tw = el?.offsetWidth || 120;
  const th = el?.offsetHeight || 40;
  const gap = INTERACTION.tooltip.cursorGap;
  const margin = 2;
  let legendBottom = margin;
  const legend = props.options.legend || {};
  if (legend.show !== false && (legend.position || "bottom") === "top") {
    legendBottom = paddingFor(props.options, containerRect.width).top;
  }
  const spaceRight = containerRect.width - relX - gap;
  const spaceLeft = relX - gap;
  let left;
  if (spaceRight >= tw) {
    left = relX + gap;
  } else if (spaceLeft >= tw) {
    left = relX - gap - tw;
  } else {
    left = Math.max(margin, Math.min(relX - tw / 2, containerRect.width - tw - margin));
  }
  const spaceBelow = containerRect.height - relY - gap;
  const spaceAbove = relY - gap - legendBottom;
  let top;
  // 容器高度装得下 tooltip：在容器内翻转并钳制；
  // 装不下（监控长条等矮容器）：允许溢出容器边界，按视口剩余空间选边，杜绝被裁切
  const fitsInside = th + margin * 2 <= containerRect.height;
  if (fitsInside) {
    if (spaceBelow >= th) {
      top = relY + gap;
    } else if (spaceAbove >= th) {
      top = relY - gap - th;
    } else {
      top = spaceBelow >= spaceAbove ? containerRect.height - th - margin : legendBottom;
    }
    top = Math.max(legendBottom, Math.min(top, containerRect.height - th - margin));
  } else {
    const pointViewportY = containerRect.top + relY;
    const belowInViewport = pointViewportY + gap + th <= window.innerHeight - 8;
    const aboveInViewport = pointViewportY - gap - th >= 8;
    top = belowInViewport || !aboveInViewport ? relY + gap : relY - gap - th;
  }
  left = Math.max(margin, Math.min(left, containerRect.width - tw - margin));
  tooltipPlacement.value = "top";
  tooltipX.value = left;
  tooltipY.value = top;
}
const canvasStyle = computed(() => ({
  cursor: hoverIndex >= 0 ? "pointer" : "default"
}));
/** 层级同族图型：矩形树图 ↔ 旭日图，数据同构（{ name, value?, children? }），切换做跨型过渡 */
function isHierarchyType(type) {
  return type === "treemap" || type === "sunburst";
}
/** 抓当前画布一帧（层级图型切换的旧态底片）；无画布 / 不可用环境返回 null */
function captureCanvasSnapshot() {
  const canvas = canvasRef.value;
  if (!canvas || !canvas.width || !canvas.height) return null;
  try {
    const snap = document.createElement("canvas");
    snap.width = canvas.width;
    snap.height = canvas.height;
    const c = snap.getContext("2d");
    if (!c) return null;
    c.drawImage(canvas, 0, 0);
    return snap;
  } catch (err) {
    return null;
  }
}
/** 新图入场帧上叠旧帧并按进度淡出：矩形树图 ↔ 旭日图切换不再是「旧图瞬间消失、新图重长」 */
function drawHierarchySwitchFade(canvas, progress) {
  if (!hierarchySwitchFade) return;
  const alpha = Math.max(0, 1 - Math.min(1, Math.max(0, progress)));
  if (alpha <= 0.004) {
    hierarchySwitchFade = null;
    return;
  }
  try {
    const c = canvas.getContext("2d");
    if (!c) return;
    const w = canvas.width / dpr.value;
    const h = canvas.height / dpr.value;
    c.save();
    c.setTransform(dpr.value, 0, 0, dpr.value, 0, 0);
    c.globalAlpha = alpha;
    c.drawImage(hierarchySwitchFade, 0, 0, w, h);
    c.restore();
  } catch (err) {
    hierarchySwitchFade = null;
  }
}
function render(animate = true, animOverride = null) {
  if (destroyed) return;
  const canvas = canvasRef.value;
  if (!canvas) return;
  const container = containerRef.value;
  if (!container) return;
  const rect = container.getBoundingClientRect();
  const width = Math.floor(rect.width);
  const height = Math.floor(rect.height);
  if (width === lastWidth && height === lastHeight && !animate) return;
  if (width <= 0 || height <= 0) return;
  internalError.value = null;
  if (isEmpty.value) {
    canvas.width = 0;
    canvas.height = 0;
    lastWidth = width;
    lastHeight = height;
    return;
  }
  try {
    // 本次渲染要消化的图型切换底片（watcher 在改 options 当下抓的旧画布帧）
    const pendingFade = pendingHierarchySnapshot;
    pendingHierarchySnapshot = null;
    hierarchySwitchFade = null;
    let animateFrame = function() {
      const isAnimating = updateAnimation(animationState);
      try {
        renderChart(canvas, buildRenderParams(animationState.progress));
      } catch (err) {
        handleRenderError(err);
        return;
      }
      drawHierarchySwitchFade(canvas, animationState.progress);
      if (isAnimating) {
        animationFrameId = requestAnimationFrame(animateFrame);
      } else {
        isEnterAnimating = false;
        emit("animation-end");
        emit("ready");
      }
    };
    stopAnimation();
    stopHoverAnimation();
    pieHoverTween.reset();
    hoverTween.reset();
    stopLegendTween();
    stopSeriesLegendTween();
    toolboxHoverTween.reset();
    stopTweenAnimation();
    isEnterAnimating = false;
    hoverAnimProgress = 0;
    legendPieKey = null;
    pieHoverAmounts = new Map();
    hoverAmounts = new Map();
    toolboxHoverAmounts = new Map();
    lastWidth = width;
    lastHeight = height;
    canvas.width = width * dpr.value;
    canvas.height = height * dpr.value;
    const overlayPadding = paddingFor(effectiveOptions.value, width);
    overlayInfo.value = {
      plotArea: {
        x: overlayPadding.left,
        y: overlayPadding.top,
        width: width - overlayPadding.left - overlayPadding.right,
        height: height - overlayPadding.top - overlayPadding.bottom,
      },
      theme: getTheme(document.documentElement.classList.contains("dark"), effectiveOptions.value.theme, effectiveOptions.value.palette),
      options: props.options,
    };
    const animCfg = animOverride || props.options.animation;
    // 系统「减弱动态效果」：跳过进场动画，直接出终态
    const animEnabled = animate && animCfg?.enabled !== false && !prefersReducedMotion();
    // 层级图型切换的跨型过渡：仅入场动画开启时叠旧帧淡出（禁用动画则直接出终态）
    if (animEnabled && pendingFade && isHierarchyType(effectiveOptions.value.type)) {
      hierarchySwitchFade = pendingFade;
    }
    const stagger = staggerOf(effectiveOptions.value);
    animationState = createAnimation(animCfg);
    animationState.isAnimating = animEnabled;
    if (animEnabled && stagger > 0 && hasInterpolatable(effectiveOptions.value)) {
      // 分段进场：数据从零按类目错峰长到目标值，取代统一 progress 的整体成长
      isEnterAnimating = true;
      runDataTween(zeroSnapshot(effectiveOptions.value), animCfg, stagger, () => {
        isEnterAnimating = false;
        emit("animation-end");
        emit("ready");
      });
    } else if (animEnabled) {
      isEnterAnimating = true;
      animateFrame();
    } else {
      try {
        renderChart(canvas, buildRenderParams(1));
      } catch (err) {
        handleRenderError(err);
        return;
      }
      emit("animation-end");
      emit("ready");
    }
  } catch (err) {
    handleRenderError(err);
  }
}
function buildRenderParams(progress, optionsOverride) {
  const pieLike = isPieFamilyType(props.options.type);
  // 图例点选补间进行中：数据按补间值渲染、隐藏集暂按空（草稿项随值缩到 0 自然消失），
  // 图例自身仍按目标隐藏态显示；其余重绘路径（指针移动等）因此无需各自绕开补间
  if (legendTweenState && !optionsOverride) {
    return {
      options: legendTweenOverride(),
      dpr: dpr.value,
      progress,
      hoverIndex: -1,
      hiddenSeries: EMPTY_HIDDEN,
      legendHiddenSeries: legendTweenState.nextHidden,
      mouseX,
      mouseY,
      showCrosshair: false,
      hoverAnimProgress: 0,
      focusAnimProgress,
      focusDim,
      pieHoverAmounts: null,
      hoverAmounts: null,
      toolboxHoverAmounts: null,
      zoomRange: isZoomEnabled() ? zoomRange.value : void 0,
      brushRect: brushRect.value,
      focusSeries: focusSeries.value,
      hoveredToolbox: hoveredToolbox.value
    };
  }
  if (seriesLegendTween && !optionsOverride) {
    // 系列图例点选补间进行中：数据为补间值；隐藏集按补间方向钉住（隐藏中仍画出缓缩，显示中已放出缓长）
    return {
      options: seriesLegendTween.options,
      dpr: dpr.value,
      progress: 1,
      hoverIndex: -1,
      hiddenSeries: seriesLegendTween.hiddenOverride,
      legendHiddenSeries: seriesLegendTween.nextHidden,
      mouseX,
      mouseY,
      showCrosshair: false,
      hoverAnimProgress: 0,
      focusAnimProgress,
      focusDim,
      pieHoverAmounts: null,
      hoverAmounts: null,
      toolboxHoverAmounts: null,
      zoomRange: isZoomEnabled() ? zoomRange.value : void 0,
      brushRect: brushRect.value,
      focusSeries: focusSeries.value,
      hoveredToolbox: hoveredToolbox.value
    };
  }
  return {
    options: optionsOverride || effectiveOptions.value,
    dpr: dpr.value,
    progress,
    hoverIndex,
    hiddenSeries: hiddenSeries.value,
    mouseX,
    mouseY,
    showCrosshair: hoverIndex >= 0,
    hoverAnimProgress,
    focusAnimProgress,
    focusDim,
    pieHoverAmounts: pieLike ? pieHoverAmounts : null,
    // 逐元素悬浮量（索引 → 0..1）：非饼族渲染器经 hoverAmountAt 读取
    hoverAmounts: pieLike ? null : hoverAmounts,
    toolboxHoverAmounts,
    zoomRange: isZoomEnabled() ? zoomRange.value : void 0,
    brushRect: brushRect.value,
    focusSeries: focusSeries.value,
    hoveredToolbox: hoveredToolbox.value
  };
}
/** 补间中的 options：用 legendTweenState.values 的当前值替换 pieData[].value */
function legendTweenOverride() {
  const opt = effectiveOptions.value;
  const data = Array.isArray(opt.pieData) ? opt.pieData : [];
  const values = legendTweenState.values;
  const keyOf = (d, i) => d.name ?? d.label ?? `#${i}`;
  const pieData = data.map((d, i) => {
    const v = values.get(keyOf(d, i));
    return { ...d, value: v !== undefined ? v : Number(d.value) || 0 };
  });
  return { ...opt, pieData };
}
function isPieFamilyType(t) {
  return t === "pie" || t === "doughnut" || t === "rose";
}
// ─── 焦点淡化缓动：图例悬浮 / emphasis 的 22% 淡化（DESIGN §13.2）───
// 逐系列档位交叉过渡：图例从 A 切到 B 时 A 缓退、B 缓进（各自从当前档位出发），
// 不再出现「A 瞬间复原、B 瞬间压暗」的硬切。focusAnimProgress 保留为最大档位（兼容旧读法）。
let focusAnimProgress = emphasisSeriesName.value ? 1 : 0;
let focusAnimFrameId = null;
function focusSeriesNames() {
  const opt = effectiveOptions.value;
  const isDark = document.documentElement.classList.contains("dark");
  const theme = getTheme(isDark, opt.theme, opt.palette);
  try {
    const names = collectLegendItems(opt, theme, hiddenSeries.value).map((it) => it.name);
    if (names.length) return names;
  } catch { /* 落回数据名 */ }
  return [
    ...(opt.series || []).map((s) => s.name),
    ...(opt.pieData || []).map((d) => d.name ?? d.label),
    ...(opt.funnelData || []).map((d) => d.label),
  ].filter((n) => n !== undefined && n !== null);
}
function focusDimAt(name) {
  return focusDim.overrides.has(name) ? focusDim.overrides.get(name) : focusDim.base;
}
/** 直接落到目标焦点态（挂载首帧 / setSpec / 关闭动画时） */
function snapFocusDim(targetName) {
  const names = new Set(focusSeriesNames());
  if (targetName) names.add(targetName);
  const overrides = /* @__PURE__ */ new Map();
  names.forEach((n) => overrides.set(n, targetName ? (n === targetName ? 0 : 1) : 0));
  focusDim = { base: targetName ? 1 : 0, overrides };
  focusAnimProgress = targetName ? 1 : 0;
  focusTween.prime(targetName ?? null);
}

/**
 * 逐键「单选强调」缓动器：全库悬浮量 / 焦点淡化 / 工具箱按钮共用。
 * - active 键目标 activeValue，其余键 idleValue；active=null 时全部收回 0；
 * - 每个键独立记录 { from, to, start, dur } 并各自计时：切换目标时旧键按自己的时钟退场，
 *   新键立刻从当前值起步，互不等待；
 * - 同一目标重复调用直接返回、不重置计时——指针在同一元素上移动不会把动画反复打回起点
 *   （旧实现每次 pointermove 都重启 220ms 计时，导致「像在等着鼠标停下」）。
 */
function createOneHotTween({ duration, activeValue, idleValue, keysOf, isDisabled, onUpdate }) {
  let current = /* @__PURE__ */ new Map();
  const tracks = /* @__PURE__ */ new Map();
  let frameId = null;
  let activeKey;
  let settled = true;
  let settleCb = null;
  const desiredFor = (key, k) => {
    if (key === null || key === undefined) return 0;
    return k === key ? activeValue : idleValue;
  };
  const cancelFrame = () => {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  };
  const buildValues = (key) => {
    const next = /* @__PURE__ */ new Map();
    const keys = new Set([...keysOf(), ...current.keys(), ...tracks.keys()]);
    if (key !== null && key !== undefined) keys.add(key);
    keys.forEach((k) => {
      const v = desiredFor(key, k);
      if (v > 0.0005) next.set(k, v);
    });
    return next;
  };
  const snapTo = (key, notify = true) => {
    cancelFrame();
    tracks.clear();
    activeKey = key;
    settled = true;
    current = buildValues(key);
    settleCb = null;
    if (notify) onUpdate(current, activeKey);
  };
  function setTarget(rawKey, { onDone = null } = {}) {
    const key = rawKey === undefined || rawKey === null ? null : rawKey;
    // 同一目标：动画进行中就让它自然播完，不重置任何键的计时；已落位则无事发生
    if (activeKey === key && (tracks.size > 0 || frameId !== null)) {
      if (onDone) settleCb = onDone;
      return;
    }
    if (activeKey === key && settled) {
      if (onDone) onDone();
      return;
    }
    if (isDisabled()) {
      snapTo(key, false);
      onUpdate(current, activeKey);
      if (onDone) onDone();
      return;
    }
    cancelFrame();
    activeKey = key;
    const now = performance.now();
    const dur = typeof duration === "function" ? duration() : duration;
    const keys = new Set([...keysOf(), ...current.keys(), ...tracks.keys()]);
    if (key !== null) keys.add(key);
    keys.forEach((k) => {
      const target = desiredFor(key, k);
      const cur = current.get(k) ?? 0;
      const running = tracks.get(k);
      // 该键正朝同一目标缓动：保留它自己的时钟（不因别的键切换而重来）
      if (running && Math.abs(running.to - target) < 1e-3) return;
      if (Math.abs(cur - target) <= 1e-3) {
        tracks.delete(k);
        if (target > 0.0005) current.set(k, target);
        else current.delete(k);
        return;
      }
      tracks.set(k, { from: cur, to: target, start: now, dur });
    });
    settleCb = onDone || null;
    if (tracks.size === 0) {
      settled = true;
      current = buildValues(key);
      onUpdate(current, activeKey);
      const cb = settleCb;
      settleCb = null;
      if (cb) cb();
      return;
    }
    settled = false;
    const tick = (nowMs) => {
      frameId = null;
      const next = new Map(current);
      let remaining = false;
      for (const [k, tr] of tracks) {
        const raw = tr.dur > 0 ? (nowMs - tr.start) / tr.dur : 1;
        const p = Math.max(0, Math.min(1, raw));
        const eased = 1 - Math.pow(1 - p, 3);
        const v = tr.from + (tr.to - tr.from) * eased;
        if (p >= 1) {
          if (tr.to > 0.0005) next.set(k, tr.to);
          else next.delete(k);
          tracks.delete(k);
        } else {
          remaining = true;
          if (v > 0.0005) next.set(k, v);
          else next.delete(k);
        }
      }
      current = next;
      onUpdate(current, activeKey);
      if (remaining) {
        frameId = requestAnimationFrame(tick);
      } else {
        settled = true;
        const cb = settleCb;
        settleCb = null;
        if (cb) cb();
      }
    };
    frameId = requestAnimationFrame(tick);
  }
  return {
    setTarget,
    prime: (key) => snapTo(key === undefined ? null : key, false),
    reset: () => snapTo(null, false),
    stop: () => {
      cancelFrame();
      settleCb = null;
    },
    values: () => current
  };
}
function animateFocusProgress() {
  animateFocusDim(focusSeries.value);
}
const focusTween = createOneHotTween({
  duration: () => INTERACTION.motion.focus,
  activeValue: 0,
  idleValue: 1,
  keysOf: focusSeriesNames,
  isDisabled: () => props.options.animation?.enabled === false || prefersReducedMotion(),
  onUpdate: (values, activeKey) => {
    const names = new Set(focusSeriesNames());
    if (activeKey !== null && activeKey !== undefined) names.add(activeKey);
    const overrides = /* @__PURE__ */ new Map();
    names.forEach((n) => overrides.set(n, values.get(n) ?? 0));
    if (activeKey !== null && activeKey !== undefined && !overrides.has(activeKey)) overrides.set(activeKey, 0);
    focusDim = { base: activeKey !== null && activeKey !== undefined ? 1 : 0, overrides };
    focusAnimProgress = Math.max(focusDim.base, ...overrides.values());
    redraw();
  }
});
function animateFocusDim(targetName) {
  focusTween.setTarget(targetName ?? null);
}
function stopFocusAnimation() {
  focusTween.stop();
}
function snapshotSeriesData(opt) {
  const series = /* @__PURE__ */ new Map();
  (opt.series || []).forEach(
    (s) => series.set(
      s.name,
      (s.data || []).map((v) => isMissingValue(v) ? 0 : v)
    )
  );
  const pieData = /* @__PURE__ */ new Map();
  (opt.pieData || []).forEach(
    (d) => pieData.set(d && d.name, Number.isFinite(Number(d && d.value)) ? Number(d.value) : 0)
  );
  return { series, pieData };
}
/** 有没有可插值的数值面（series / pieData 任一），都没有就不该走数据级补间 */
function hasInterpolatable(opt) {
  if ((opt.series || []).some((s) => Array.isArray(s.data) && s.data.length)) return true;
  return (opt.pieData || []).length > 0;
}
function sameStructure(a, b) {
  const la = a.labels || [];
  const lb = b.labels || [];
  if (la.length !== lb.length || la.some((v, i) => v !== lb[i])) return false;
  const sa = (a.series || []).map((s) => s.name).join("|");
  const sb = (b.series || []).map((s) => s.name).join("|");
  if (sa !== sb) return false;
  const pa = (a.pieData || []).map((d) => d && d.name).join("|");
  const pb = (b.pieData || []).map((d) => d && d.name).join("|");
  return pa === pb;
}
function interpolateOptions(prev, next, t, stagger = 0) {
  const offset = next.__sliceStart || 0;
  const cols = Math.max(1, (next.labels || []).length);
  const series = (next.series || []).map((s) => {
    const old = prev.series.get(s.name);
    if (!old) return s;
    const data = (s.data || []).map((v, i) => {
      if (isMissingValue(v)) return v;
      const from = old[i + offset] ?? 0;
      const ti = staggerProgress(t, i, cols, stagger);
      return from + (v - from) * ti;
    });
    return { ...s, data };
  });
  const out = { ...next, series };
  // 饼族（pie / doughnut / rose）的数值走在 pieData 上，逐项插值才能随进度长出
  if (Array.isArray(next.pieData)) {
    const sliceCount = Math.max(1, next.pieData.length);
    out.pieData = next.pieData.map((d, i) => {
      const to = Number(d && d.value);
      if (!Number.isFinite(to)) return d;
      const from = prev.pieData.get(d && d.name) ?? 0;
      const ti = staggerProgress(t, i, sliceCount, stagger);
      return { ...d, value: from + (to - from) * ti };
    });
  }
  return out;
}
function dataSignature(opt) {
  const seriesTotal = (opt.series || []).reduce(
    (sum, s) => sum + (s.data || []).reduce((acc, v) => acc + (isMissingValue(v) ? 0 : v), 0),
    0
  );
  const pieTotal = (opt.pieData || []).reduce(
    (sum, d) => sum + (Number.isFinite(Number(d && d.value)) ? Math.abs(Number(d.value)) : 0),
    0
  );
  const pieCount = (opt.pieData || []).length;
  return `${(opt.series || []).length}\u7CFB\u5217/${pieCount}\u997C\u9879/${(opt.labels || []).length}\u7C7B\u76EE/\u03A3${Math.round(seriesTotal + pieTotal)}`;
}
function stopTweenAnimation() {
  if (tweenFrameId !== null) {
    cancelAnimationFrame(tweenFrameId);
    tweenFrameId = null;
  }
  tweenState = null;
}
/** 错峰占比（0 = 关闭，沿用统一 progress 的进场动画） */
function staggerOf(opt) {
  const v = opt && opt.animation ? opt.animation.stagger : undefined;
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
}
/** 全零数据快照 — 分段进场的起点（逐条长到目标值） */
function zeroSnapshot(opt) {
  const series = new Map();
  (opt.series || []).forEach((s) => series.set(s.name, (s.data || []).map(() => 0)));
  const pieData = new Map();
  (opt.pieData || []).forEach((d) => pieData.set(d && d.name, 0));
  return { series, pieData };
}
/** 数据补间主循环 — 更新补间与分段进场共用，按类目错峰插值后以 progress = 1 重绘 */
function runDataTween(fromSnapshot, cfg, stagger, onDone) {
  stopAnimation();
  stopHoverAnimation();
  stopTweenAnimation();
  tweenState = createAnimation(cfg);
  function frame() {
    if (!tweenState) return;
    const isAnimating = updateAnimation(tweenState);
    const tweened = interpolateOptions(fromSnapshot, effectiveOptions.value, tweenState.progress, stagger);
    try {
      renderChart(canvasRef.value, buildRenderParams(1, tweened));
    } catch (err) {
      handleRenderError(err);
      return;
    }
    if (isAnimating) {
      tweenFrameId = requestAnimationFrame(frame);
    } else {
      tweenFrameId = null;
      tweenState = null;
      if (onDone) onDone();
    }
  }
  tweenFrameId = requestAnimationFrame(frame);
  return true;
}
function startTweenIfNeeded(prevOptions) {
  const nextOptions = props.options;
  if (nextOptions.animation?.enabled === false) return false;
  // 系统「减弱动态效果」：直接出终态，不补间
  if (prefersReducedMotion()) return false;
  if (!hasInterpolatable(nextOptions) || !sameStructure(prevOptions, nextOptions)) return false;
  const prevSnapshot = snapshotSeriesData(prevOptions);
  const seriesChanged = (nextOptions.series || []).some((s) => {
    const old = prevSnapshot.series.get(s.name);
    if (!old) return false;
    return (s.data || []).some((v, i) => (isMissingValue(v) ? 0 : v) !== (old[i] ?? 0));
  });
  const pieChanged = (nextOptions.pieData || []).some((d) => {
    const old = prevSnapshot.pieData.get(d && d.name);
    const v = Number(d && d.value);
    return old !== undefined && Number.isFinite(v) && v !== old;
  });
  if (!seriesChanged && !pieChanged) return false;
  isEnterAnimating = false;
  const fromSig = dataSignature(prevOptions);
  const toSig = dataSignature(nextOptions);
  return runDataTween(prevSnapshot, nextOptions.animation, staggerOf(nextOptions), () => {
    emit("data-update", { from: fromSig, to: toSig });
    emit("animation-end");
  });
}
function handleRenderError(err) {
  const msg = err instanceof Error ? err.message : "Chart render error";
  internalError.value = msg;
  console.error("[EvChart] render error:", err);
}
function redraw() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  if (isEnterAnimating) {
    stopAnimation();
    isEnterAnimating = false;
  }
  if (tweenState) stopTweenAnimation();
  if (isEmpty.value) return;
  try {
    renderChart(canvas, buildRenderParams(1));
  } catch (err) {
    handleRenderError(err);
  }
}
function stopAnimation() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}
function stopHoverAnimation() {
  if (hoverRedrawFrameId !== null) {
    cancelAnimationFrame(hoverRedrawFrameId);
    hoverRedrawFrameId = null;
  }
}
// 悬浮重绘合帧：指针高速扫过时一帧至多一次全绘（DESIGN §13.2），
// 动画帧本身已是 rAF 驱动，这里只兜住「改索引即同步重绘」的分支
let hoverRedrawFrameId = null;
function scheduleHoverRedraw() {
  if (hoverRedrawFrameId !== null) return;
  hoverRedrawFrameId = requestAnimationFrame(() => {
    hoverRedrawFrameId = null;
    redraw();
  });
}
// 清空悬浮焦点：悬浮索引立即复位（准线 / tooltip 不等动画），强调量各自缓退到 0
function clearHover() {
  const had = hoverIndex !== -1 || legendPieKey !== null;
  hoverIndex = -1;
  legendPieKey = null;
  if (isPieFamilyType(props.options.type)) {
    pieHoverTween.setTarget(null);
  } else {
    hoverTween.setTarget(null);
  }
  return had;
}
const toolboxHoverTween = createOneHotTween({
  duration: () => INTERACTION.motion.hover,
  activeValue: 1,
  idleValue: 0,
  keysOf: () => props.options.toolbox?.features || ["saveAsImage"],
  isDisabled: () => props.options.animation?.enabled === false || prefersReducedMotion(),
  onUpdate: (values) => {
    toolboxHoverAmounts = new Map(values);
    try {
      renderChart(canvasRef.value, buildRenderParams(1));
    } catch (err) {
      handleRenderError(err);
    }
  }
});
function stopToolboxHoverAnimation() {
  toolboxHoverTween.stop();
}
function animateToolboxHover(targetFeature) {
  toolboxHoverTween.setTarget(targetFeature ?? null);
}
const hoverTween = createOneHotTween({
  duration: () => INTERACTION.motion.hover,
  activeValue: 1,
  idleValue: 0,
  keysOf: () => [],
  isDisabled: () => props.options.animation?.enabled === false || prefersReducedMotion(),
  onUpdate: (values) => {
    hoverAmounts = new Map(values);
    hoverAnimProgress = Math.max(0, ...values.values());
    if (isEnterAnimating) {
      stopAnimation();
      isEnterAnimating = false;
    }
    try {
      renderChart(canvasRef.value, buildRenderParams(1));
    } catch (err) {
      handleRenderError(err);
    }
  }
});
function stopHoverAmountsAnimation() {
  hoverTween.stop();
}
function animateHoverAmounts(targetIndex, onDone) {
  hoverTween.setTarget(targetIndex === -1 || targetIndex === undefined ? null : targetIndex, { onDone });
}
const pieHoverTween = createOneHotTween({
  duration: () => INTERACTION.motion.hover,
  activeValue: 1,
  idleValue: 0,
  keysOf: () => buildPieSlices(effectiveOptions.value, hiddenSeries.value).map((s) => s.sourceIndex),
  isDisabled: () => props.options.animation?.enabled === false || prefersReducedMotion(),
  onUpdate: (values) => {
    pieHoverAmounts = new Map(values);
    hoverAnimProgress = Math.max(0, ...values.values());
    if (isEnterAnimating) {
      stopAnimation();
      isEnterAnimating = false;
    }
    try {
      renderChart(canvasRef.value, buildRenderParams(1));
    } catch (err) {
      handleRenderError(err);
    }
  }
});
function stopPieHoverAnimation() {
  pieHoverTween.stop();
}
function pieHoverKeyForSlice(targetIndex) {
  if (targetIndex === null || targetIndex === undefined || targetIndex < 0) return null;
  const slices = buildPieSlices(effectiveOptions.value, hiddenSeries.value);
  const s = slices[targetIndex];
  return s && s.sourceIndex !== undefined ? s.sourceIndex : null;
}
function pieHoverKeyForLegendName(name) {
  if (!name) return null;
  // 图例名与扇区同源（含长尾归并后的「其他」）：直接按图例名找扇区键，
  // 不再只查原始 pieData 名称（聚合项在原始数据里不存在）
  const slices = buildPieSlices(effectiveOptions.value, hiddenSeries.value, true);
  const s = slices.find((d) => d.label === name);
  return s && s.sourceIndex !== undefined ? s.sourceIndex : null;
}
function animatePieHover(targetIndex, onDone) {
  pieHoverTween.setTarget(pieHoverKeyForSlice(targetIndex), { onDone });
}
function animatePieHoverByKey(key, onDone) {
  pieHoverTween.setTarget(key ?? null, { onDone });
}
function stopLegendTween() {
  if (legendTweenFrameId !== null) {
    cancelAnimationFrame(legendTweenFrameId);
    legendTweenFrameId = null;
  }
  legendTweenState = null;
}
/**
 * 饼族图例点选补间：隐藏项缓缩到 0、显示项缓长回原位；不重放整图入场动画。
 * prevHidden 为变更前的隐藏集（取当前显示值的起点），nextHidden 为变更后的目标。
 */
function startLegendTween(prevHidden, nextHidden) {
  const opt = effectiveOptions.value;
  if (!isPieFamilyType(opt.type)) return false;
  const data = Array.isArray(opt.pieData) ? opt.pieData : [];
  if (data.length === 0) return false;
  const keyOf = (d, i) => d.name ?? d.label ?? `#${i}`;
  const prevTween = legendTweenState;
  stopLegendTween();
  pieHoverTween.reset();
  hoverTween.reset();
  hoverIndex = -1;
  legendPieKey = null;
  pieHoverAmounts = /* @__PURE__ */ new Map();
  hoverAmounts = /* @__PURE__ */ new Map();
  const from = /* @__PURE__ */ new Map();
  const to = /* @__PURE__ */ new Map();
  data.forEach((d, i) => {
    const key = keyOf(d, i);
    const base = Number(d.value);
    const value = Number.isFinite(base) ? base : 0;
    const startValue = prevTween && prevTween.values.has(key) ? prevTween.values.get(key) : (prevHidden.has(key) ? 0 : value);
    from.set(key, startValue);
    to.set(key, nextHidden.has(key) ? 0 : value);
  });
  let changed = false;
  from.forEach((v, k) => {
    if (Math.abs(v - to.get(k)) > 1e-3) changed = true;
  });
  if (!changed) {
    legendTweenState = null;
    redraw();
    return true;
  }
  const snap = () => {
    legendTweenState = null;
    redraw();
  };
  if (props.options.animation?.enabled === false || prefersReducedMotion()) {
    snap();
    return true;
  }
  const tween = { values: from, nextHidden };
  legendTweenState = tween;
  const startTime = performance.now();
  const duration = INTERACTION.motion.legend;
  function frame(now) {
    const tRaw = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - tRaw, 3);
    const values = /* @__PURE__ */ new Map();
    data.forEach((d, i) => {
      const key = keyOf(d, i);
      values.set(key, from.get(key) + (to.get(key) - from.get(key)) * eased);
    });
    tween.values = values;
    if (isEnterAnimating) {
      stopAnimation();
      isEnterAnimating = false;
    }
    try {
      renderChart(canvasRef.value, buildRenderParams(1));
    } catch (err) {
      handleRenderError(err);
      legendTweenState = null;
      return;
    }
    if (tRaw < 1) {
      legendTweenFrameId = requestAnimationFrame(frame);
    } else {
      legendTweenFrameId = null;
      legendTweenState = null;
      redraw();
    }
  }
  legendTweenFrameId = requestAnimationFrame(frame);
  return true;
}
function stopSeriesLegendTween() {
  if (seriesLegendTweenFrameId !== null) {
    cancelAnimationFrame(seriesLegendTweenFrameId);
    seriesLegendTweenFrameId = null;
  }
  seriesLegendTween = null;
}
/**
 * 系列类图例点选补间：隐藏项数值缓缩到 0、显示项从 0 缓长回原位（easeOutCubic），
 * 不重放 1200ms 整图入场动画；量程随数据实时重算，坐标轴一起平滑伸缩。
 * 只处理 options.series 驱动的图型，其余图型由 applyHiddenToggle 走无动画重绘。
 */
function startSeriesLegendTween(prevHidden, nextHidden) {
  const opt = effectiveOptions.value;
  const series = opt.series || [];
  if (!Array.isArray(series) || series.length === 0) return false;
  const toggled = series.filter((s) => prevHidden.has(s.name) !== nextHidden.has(s.name));
  if (toggled.length === 0) return false;
  const hasHide = toggled.some((s) => nextHidden.has(s.name));
  const hasShow = toggled.some((s) => !nextHidden.has(s.name));
  if (hasHide && hasShow) return false;
  const prevTween = seriesLegendTween;
  stopSeriesLegendTween();
  hoverTween.reset();
  pieHoverTween.reset();
  stopHoverAnimation();
  hoverIndex = -1;
  legendPieKey = null;
  hoverAmounts = /* @__PURE__ */ new Map();
  pieHoverAmounts = /* @__PURE__ */ new Map();
  const from = /* @__PURE__ */ new Map();
  const to = /* @__PURE__ */ new Map();
  series.forEach((s) => {
    const raw = s.data || [];
    const target = raw.map((v) => (isMissingValue(v) ? 0 : Number(v) || 0));
    let start;
    if (prevTween && prevTween.data.has(s.name)) {
      const cur = prevTween.data.get(s.name);
      start = target.map((_, i) => cur[i] ?? 0);
    } else if (prevHidden.has(s.name)) {
      start = target.map(() => 0);
    } else {
      start = target.slice();
    }
    from.set(s.name, start);
    to.set(s.name, nextHidden.has(s.name) ? target.map(() => 0) : target);
  });
  let changed = false;
  series.forEach((s) => {
    const f = from.get(s.name);
    const t = to.get(s.name);
    for (let i = 0; i < t.length; i++) {
      if (Math.abs((f[i] ?? 0) - t[i]) > 1e-3) {
        changed = true;
        break;
      }
    }
  });
  if (!changed) {
    seriesLegendTween = null;
    redraw();
    return true;
  }
  const buildOptions = (values) => ({
    ...opt,
    series: series.map((s) => {
      const vals = values.get(s.name);
      if (!vals) return s;
      const raw = s.data || [];
      return { ...s, data: raw.map((v, i) => (isMissingValue(v) ? v : vals[i] ?? 0)) };
    })
  });
  const hiddenOverride = hasHide ? prevHidden : nextHidden;
  const tween = { options: opt, data: from, nextHidden, hiddenOverride };
  seriesLegendTween = tween;
  const disabled = props.options.animation?.enabled === false || prefersReducedMotion();
  if (disabled) {
    seriesLegendTween = null;
    hiddenSeries.value = nextHidden;
    redraw();
    return true;
  }
  const startTime = performance.now();
  const duration = INTERACTION.motion.legend;
  function frame(now) {
    const tRaw = Math.min(now - startTime > 0 ? (now - startTime) / duration : 0, 1);
    const eased = 1 - Math.pow(1 - tRaw, 3);
    const values = /* @__PURE__ */ new Map();
    series.forEach((s) => {
      const f = from.get(s.name);
      const t = to.get(s.name);
      values.set(s.name, t.map((tv, i) => (f[i] ?? 0) + (tv - (f[i] ?? 0)) * eased));
    });
    tween.data = values;
    tween.options = buildOptions(values);
    if (isEnterAnimating) {
      stopAnimation();
      isEnterAnimating = false;
    }
    try {
      renderChart(canvasRef.value, buildRenderParams(1));
    } catch (err) {
      handleRenderError(err);
      seriesLegendTween = null;
      return;
    }
    if (tRaw < 1) {
      seriesLegendTweenFrameId = requestAnimationFrame(frame);
    } else {
      seriesLegendTweenFrameId = null;
      seriesLegendTween = null;
      hiddenSeries.value = nextHidden;
      redraw();
    }
  }
  seriesLegendTweenFrameId = requestAnimationFrame(frame);
  return true;
}
/** 切换隐藏集并按类型选择过渡：饼族走值补间，系列图型走数值补间，其余无动画重绘（不重播入场） */
function applyHiddenToggle(newSet, animate = true) {
  const prev = hiddenSeries.value;
  hiddenSeries.value = newSet;
  const type = effectiveOptions.value.type;
  if (animate && isPieFamilyType(type) && startLegendTween(prev, newSet)) return;
  if (animate && startSeriesLegendTween(prev, newSet)) return;
  render(false);
}
let renderTimer = null;
function debouncedRender(animate = true) {
  if (destroyed) return;
  if (renderTimer) clearTimeout(renderTimer);
  renderTimer = setTimeout(() => {
    renderTimer = null;
    render(animate);
  }, 16);
}
const LEGEND_INTERACTIVE_TYPES = [
  "line",
  "bar",
  "area",
  "stacked-bar",
  "horizontal-bar",
  "pie",
  "doughnut",
  "rose",
  "radar",
  "funnel",
  "scatter",
  "sankey",
  "chord",
  "arc",
  "venn",
  "candle",
  "bump",
  "streamgraph"
];
function checkLegendHit(x, y) {
  const canvas = canvasRef.value;
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const canvasX = x - rect.left;
  const canvasY = y - rect.top;
  const isDark = document.documentElement.classList.contains("dark");
  const theme = getTheme(isDark, props.options.theme, props.options.palette);
  const width = rect.width;
  const height = rect.height;
  const padding = paddingFor(effectiveOptions.value, width);
  const plotArea = {
    x: padding.left,
    y: padding.top,
    width: width - padding.left - padding.right,
    height: height - padding.top - padding.bottom
  };
  const ctx2d = canvas.getContext("2d");
  const bounds = legendBoundsFor(ctx2d, effectiveOptions.value, plotArea, width, height, theme, hiddenSeries.value, isDark);
  for (const bound of bounds) {
    if (canvasX >= bound.x && canvasX <= bound.x + bound.width && canvasY >= bound.y && canvasY <= bound.y + bound.height) {
      return bound.name;
    }
  }
  return null;
}
function checkToolboxHit(clientX, clientY) {
  if (!props.options.toolbox?.show) return null;
  const canvas = canvasRef.value;
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const buttons = getToolboxBounds(props.options, rect.width);
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) return b.feature;
  }
  return null;
}
function runToolboxFeature(feature) {
  if (feature === "saveAsImage") {
    const canvas = canvasRef.value;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `${props.options.toolbox?.filename || "chart"}.png`;
    link.href = url;
    link.click();
  } else if (feature === "restore") {
    stopTweenAnimation();
    if (isZoomEnabled()) setZoomRange({ start: 0, end: 100 });
    if (hiddenSeries.value.size > 0) {
      hiddenSeries.value = /* @__PURE__ */ new Set();
      render(true);
    } else {
      redraw();
    }
  }
}
function getHoveredData(x, y) {
  const canvas = canvasRef.value;
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const canvasX = x - rect.left;
  const canvasY = y - rect.top;
  const options = effectiveOptions.value;
  const width = rect.width;
  const height = rect.height;
  const padding = paddingFor(options, width);
  const plotArea = {
    x: padding.left,
    y: padding.top,
    width: width - padding.left - padding.right,
    height: height - padding.top - padding.bottom
  };
  const isPieLike = options.type === "pie" || options.type === "doughnut" || options.type === "rose";
  if (!isPieLike) {
    if (canvasX < plotArea.x || canvasX > plotArea.x + plotArea.width || canvasY < plotArea.y || canvasY > plotArea.y + plotArea.height) {
      return null;
    }
  }
  const isDark = document.documentElement.classList.contains("dark");
  const theme = getTheme(isDark, options.theme, options.palette);
  if (isPieLike) {
    // 图例点选补间期间不命中：补间值来自完整数据、隐藏集与索引不在同一口径
    if (legendTweenState) return null;
    const hit = pieHitTest(plotArea, options, theme, hiddenSeries.value, canvasX, canvasY, hoverIndex, hoverAnimProgress, pieHoverAmounts);
    if (!hit) return null;
    const slice = hit.slice.data;
    return {
      index: hit.index,
      params: {
        seriesName: slice.label,
        name: slice.label,
        value: slice.value,
        color: hit.slice.color,
        dataIndex: slice.sourceIndex,
        seriesIndex: 0
      }
    };
  }
  if (options.type === "funnel") {
    const allFunnel = (options.funnelData || []).filter((d) => !hiddenSeries.value.has(d.label || ""));
    if (allFunnel.length === 0) return null;
    const drawData = options.pyramid === true ? [...allFunnel].reverse() : allFunnel;
    const topY = plotArea.y + 8;
    const bottomY = plotArea.y + plotArea.height - 8;
    const totalHeight = bottomY - topY;
    const stepHeight = totalHeight / drawData.length;
    const relativeY = canvasY - topY;
    if (relativeY < 0 || relativeY > totalHeight) return null;
    const i = Math.floor(relativeY / stepHeight);
    if (i < 0 || i >= drawData.length) return null;
    const data = drawData[i];
    const color = funnelStepColor(data, allFunnel.indexOf(data) < 0 ? i : allFunnel.indexOf(data), theme);
    return {
      index: i,
      params: {
        seriesName: data.label,
        name: data.label,
        value: data.value,
        color,
        dataIndex: allFunnel.indexOf(data),
        seriesIndex: 0
      }
    };
  }
  if (options.type === "waterfall") {
    const labels2 = options.labels || [];
    const deltas = (options.series || []).filter((s) => !hiddenSeries.value.has(s.name))[0]?.data || [];
    if (labels2.length === 0 || deltas.length === 0) return null;
    const categoryWidth = plotArea.width / labels2.length;
    const i = Math.floor((canvasX - plotArea.x) / categoryWidth);
    if (i < 0 || i >= labels2.length) return null;
    const wf = options.waterfall || {};
    const step = waterfallSteps(deltas, wf.totalIndices)[i];
    const v = step.value;
    const cumulative = step.to;
    const isTotal = step.isTotal;
    const color = isTotal ? wf.totalColor || theme.colors[0] : v >= 0 ? wf.increaseColor || UP_COLOR : wf.decreaseColor || DOWN_COLOR;
    return {
      index: i,
      params: {
        seriesName: options.series?.[0]?.name || "Waterfall",
        name: isTotal ? `${labels2[i]}\uFF08\u5408\u8BA1 ${cumulative}\uFF09` : `${labels2[i]}\uFF08\u7D2F\u8BA1 ${cumulative}\uFF09`,
        value: v,
        color,
        dataIndex: i + sliceStartOffset(),
        seriesIndex: 0
      }
    };
  }
  if (options.type === "boxplot") {
    const visible = (options.boxData || []).filter(
      (b) => !(b.group && hiddenSeries.value.has(b.group)) && !hiddenSeries.value.has(b.label)
    );
    if (visible.length === 0) return null;
    const showOutliers = options.showOutliers !== false;
    // 离群点常含 NaN（脏数据）：极值前过滤，否则量程为 NaN、箱体几何全 NaN（渲染/命中皆失效）
    const allValues = visible
      .flatMap((b) => [b.min, b.max, ...(showOutliers ? b.outliers || [] : [])])
      .filter((v) => typeof v === "number" && Number.isFinite(v));
    const axisCfg = options.boxHorizontal ? options.xAxis || {} : options.yAxis || {};
    const ext = resolveTickExtendedRange(
      axisCfg.min ?? (allValues.length ? minOf(allValues) : 0),
      axisCfg.max ?? (allValues.length ? maxOf(allValues) : 1),
      axisCfg.ticks || 5
    );
    const valueRange = { min: ext.min, max: ext.max };
    const geo = boxplotGeoFor(plotArea, options, theme, hiddenSeries.value, valueRange, isDark);
    return boxplotHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries.value, valueRange, geo);
  }
  if (options.type === "calendar-heatmap") {
    const layout = calendarLayoutFor(plotArea, options, theme, isDark);
    return calendarHitTest(canvasX, canvasY, plotArea, options, theme, layout);
  }
  if (options.type === "sankey") {
    return sankeyHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries.value, sankeyLayoutFor(plotArea, options, theme, hiddenSeries.value, isDark));
  }
  if (options.type === "venn") {
    const layout = vennLayoutFor(plotArea, options, theme, isDark);
    return vennHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries.value, layout);
  }
  if (options.type === "chord") {
    const layout = chordLayoutFor(plotArea, options, theme, hiddenSeries.value, isDark);
    return chordHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries.value, layout);
  }
  if (options.type === "arc") {
    if (options.arcCircular === true) {
      const mapped = chordMappedOptionsFor(options);
      const layout = chordLayoutFor(plotArea, mapped, theme, hiddenSeries.value, isDark);
      return chordHitTest(
        canvasX, canvasY, plotArea,
        mapped,
        theme, hiddenSeries.value, layout
      );
    }
    const layout = arcLayoutFor(plotArea, options, theme, hiddenSeries.value, isDark);
    return arcHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries.value, layout);
  }
  if (options.type === "gantt") {
    return ganttHitTest(canvasX, canvasY, plotArea, options, theme, hiddenSeries.value, ganttLayoutFor(plotArea, options, theme, hiddenSeries.value, isDark));
  }
  if (options.type === "scatter-matrix") {
    const fields = options.matrixFields || [];
    const records = options.matrixData || [];
    if (fields.length === 0 || records.length === 0) return null;
    const cells = computeMatrixCells(plotArea, fields);
    const cell = cells.find(
      (c) => canvasX >= c.x && canvasX <= c.x + c.width && canvasY >= c.y && canvasY <= c.y + c.height
    );
    if (!cell || cell.row === cell.col) return null;
    const extX = matrixFieldExtent(records, cell.xField);
    const extY = matrixFieldExtent(records, cell.yField);
    const px = (v) => cell.x + 5 + (v - extX.min) / (extX.max - extX.min) * (cell.width - 10);
    const py = (v) => cell.y + cell.height - 5 - (v - extY.min) / (extY.max - extY.min) * (cell.height - 10);
    let nearest = -1;
    let minDist = Infinity;
    records.forEach((record, ri) => {
      const xv = record[cell.xField];
      const yv = record[cell.yField];
      if (typeof xv !== "number" || typeof yv !== "number") return;
      const dist = Math.sqrt((canvasX - px(xv)) ** 2 + (canvasY - py(yv)) ** 2);
      if (dist < minDist) {
        minDist = dist;
        nearest = ri;
      }
    });
    if (nearest < 0 || minDist > 18) return null;
    const record = records[nearest];
    const cellIndex = cells.indexOf(cell);
    return {
      index: cellIndex,
      params: {
        seriesName: record.label || `${cell.yField} × ${cell.xField}`,
        name: `${cell.xField}=${record[cell.xField]}, ${cell.yField}=${record[cell.yField]}`,
        value: record[cell.yField],
        color: record.color || theme.colors[0],
        dataIndex: cellIndex,
        seriesIndex: 0
      }
    };
  }
  if (options.type === "sunburst") {
    // 命中共用渲染口径的几何（环厚/留白一致），否则外环会点不中；缓存后悬浮不重算布局
    const geo = sunburstGeoFor(plotArea, options, theme, isDark);
    if (!geo) return null;
    const { centerX, centerY, segments } = geo;
    const dx = canvasX - centerX;
    const dy = canvasY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    let hoverAngle = Math.atan2(dy, dx);
    if (hoverAngle < -Math.PI / 2) hoverAngle += Math.PI * 2;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (distance >= seg.r0 && distance <= seg.r1 && hoverAngle >= seg.startAngle && hoverAngle < seg.endAngle) {
        return {
          index: i,
          params: {
            seriesName: seg.node.name,
            name: seg.node.name,
            value: sunburstValue(seg.node),
            color: seg.color,
            dataIndex: i,
            seriesIndex: 0
          }
        };
      }
    }
    return null;
  }
  if (options.type === "gauge") {
    const gauge = options.gauge;
    if (!gauge) return null;
    return {
      index: 0,
      params: {
        seriesName: options.title || "Gauge",
        name: options.title || "Gauge",
        value: gauge.value,
        color: typeof gauge.color === "string" ? gauge.color : theme.colors[0],
        dataIndex: 0,
        seriesIndex: 0
      }
    };
  }
  if (options.type === "heatmap") {
    const heatmapData = options.heatmapData || [];
    if (heatmapData.length === 0) return null;
    const { xCategories, yCategories } = getHeatmapCategories(options);
    const cellWidth = plotArea.width / xCategories.length;
    const cellHeight = plotArea.height / yCategories.length;
    const xIndex = Math.floor((canvasX - plotArea.x) / cellWidth);
    const yIndex = Math.floor((canvasY - plotArea.y) / cellHeight);
    if (xIndex < 0 || xIndex >= xCategories.length || yIndex < 0 || yIndex >= yCategories.length) return null;
    const point = heatmapData.find((d) => d.x === xCategories[xIndex] && d.y === yCategories[yIndex]);
    if (!point) return null;
    const dataIndex2 = heatmapData.indexOf(point);
    return {
      index: dataIndex2,
      params: {
        seriesName: `${point.x}, ${point.y}`,
        name: `${point.x} / ${point.y}`,
        value: point.value,
        color: point.color || theme.colors[0],
        dataIndex: dataIndex2,
        seriesIndex: 0
      }
    };
  }
  if (options.type === "scatter") {
    const scatterData = options.scatterData || [];
    if (scatterData.length === 0) return null;
    // 分面：先定位所在格，再在格内找最近点
    if (options.facet === true) {
      const grid = computeFacetGrids(scatterData, plotArea, options);
      if (!grid) return null;
      for (const facet of grid.facets) {
        const a = facet.area;
        if (canvasX < a.x || canvasX > a.x + a.width || canvasY < a.y || canvasY > a.y + a.height) continue;
        let nearestLocal = -1;
        let minDistance = Infinity;
        facet.data.forEach((point, i) => {
          const ppx = facet.toX(point.x);
          const ppy = facet.toY(point.y);
          const dist = Math.sqrt((canvasX - ppx) ** 2 + (canvasY - ppy) ** 2);
          if (dist < minDistance) {
            minDistance = dist;
            nearestLocal = i;
          }
        });
        if (nearestLocal < 0 || minDistance > 24) return null;
        const point = facet.data[nearestLocal];
        const globalIdx = scatterData.indexOf(point);
        const color = point.color || theme.colors[globalIdx % theme.colors.length];
        return {
          index: globalIdx,
          params: {
            seriesName: point.group || point.label || `Point ${globalIdx + 1}`,
            name: `(${point.x}, ${point.y})`,
            value: point.y,
            color,
            dataIndex: globalIdx,
            seriesIndex: 0
          }
        };
      }
      return null;
    }
    const yValues = scatterData.map((d) => d.y).filter((v) => typeof v === "number" && Number.isFinite(v));
    const axisConfig = options.yAxis || {};
    const rawMin = axisConfig.min ?? (yValues.length ? minOf(yValues) : 0);
    const rawMax = axisConfig.max ?? (yValues.length ? maxOf(yValues) : 1);
    const yExt = resolveTickExtendedRange(rawMin, rawMax, axisConfig.ticks || 5);
    // 点位与渲染同一口径（含抖动），看到的和命中的是同一批坐标（悬浮期走缓存）
    const positions = scatterPositionsFor(scatterData, { min: yExt.min, max: yExt.max }, plotArea, options);
    const groupColors = scatterGroupColors(scatterData, theme);
    let nearestIndex = -1;
    let minDistance = Infinity;
    scatterData.forEach((point, i) => {
      if (hiddenSeries.value.has(point.label || `P${i + 1}`) || (point.group && hiddenSeries.value.has(point.group))) return;
      const [px, py] = positions[i];
      const dist = Math.sqrt((canvasX - px) ** 2 + (canvasY - py) ** 2);
      if (dist < minDistance) {
        minDistance = dist;
        nearestIndex = i;
      }
    });
    if (nearestIndex >= 0 && minDistance < 30) {
      const point = scatterData[nearestIndex];
      const color = point.color
        || (point.group && groupColors.has(point.group) ? groupColors.get(point.group) : theme.colors[nearestIndex % theme.colors.length]);
      return {
        index: nearestIndex,
        params: {
          seriesName: point.label || point.group || `Point ${nearestIndex + 1}`,
          name: `(${point.x}, ${point.y})`,
          value: point.y,
          color,
          dataIndex: nearestIndex,
          seriesIndex: 0
        }
      };
    }
    return null;
  }
  if (options.type === "candle") {
    const candleData = options.candleData || [];
    if (candleData.length === 0) return null;
    const categoryWidth = plotArea.width / candleData.length;
    const i = Math.floor((canvasX - plotArea.x) / categoryWidth);
    if (i < 0 || i >= candleData.length) return null;
    const candle = candleData[i];
    const isUp = candle.close >= candle.open;
    const color = isUp ? props.options.candleUpColor || UP_COLOR : props.options.candleDownColor || DOWN_COLOR;
    return {
      index: i,
      params: {
        seriesName: candle.label,
        name: candle.label,
        value: [candle.open, candle.close, candle.high, candle.low],
        volume: (options.volumeData || [])[i],
        color,
        dataIndex: i,
        seriesIndex: 0
      }
    };
  }
  if (options.type === "bullet") {
    const bulletData = options.bulletData || [];
    if (bulletData.length === 0) return null;
    const rowHeight = plotArea.height / bulletData.length;
    const i = Math.floor((canvasY - plotArea.y) / rowHeight);
    if (i < 0 || i >= bulletData.length) return null;
    const b = bulletData[i];
    return {
      index: i,
      params: {
        seriesName: b.name,
        name: b.name,
        value: b.value,
        color: b.color || theme.colors[0],
        dataIndex: i,
        seriesIndex: 0
      }
    };
  }
  if (options.type === "bin") {
    const result = computeBins(options, hiddenSeries.value);
    if (!result) return null;
    const { bins, frequencies } = result;
    const binCount = bins.length - 1;
    const step = (bins[binCount] - bins[0]) / binCount || 1;
    const relativeX = canvasX - plotArea.x;
    if (relativeX < 0 || relativeX > plotArea.width) return null;
    const i = Math.min(binCount - 1, Math.floor(relativeX / (plotArea.width / binCount)));
    const fmt = (v) => {
      const decimals = Math.max(0, Math.min(6, Math.ceil(-Math.log10(step))));
      return v.toFixed(decimals);
    };
    return {
      index: i,
      params: {
        seriesName: "\u9891\u6570",
        name: `${fmt(bins[i])} ~ ${fmt(bins[i + 1])}`,
        // 修复：原来恒为 0，tooltip 应显示该箱的真实频数
        value: frequencies[i],
        color: theme.colors[0],
        dataIndex: i,
        seriesIndex: 0
      }
    };
  }
  if (options.type === "treemap") {
    const treemapData = options.treemapData || [];
    if (treemapData.length === 0) return null;
    const rects = treemapRectsFor(plotArea, options);
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      if (canvasX >= r.x && canvasX <= r.x + r.w && canvasY >= r.y && canvasY <= r.y + r.h) {
        return {
          index: i,
          params: {
            seriesName: r.node.name,
            name: r.node.name,
            value: r.node.value,
            color: r.node.color || theme.colors[r.depth % theme.colors.length],
            dataIndex: i,
            seriesIndex: 0
          }
        };
      }
    }
    return null;
  }
  if (options.type === "sparkline") {
    const labels2 = options.labels || [];
    const visibleSeries2 = (options.series || []).filter((s) => !hiddenSeries.value.has(s.name));
    if (visibleSeries2.length === 0) return null;
    const count = labels2.length > 0 ? labels2.length : visibleSeries2[0]?.data.length || 0;
    if (count === 0) return null;
    const step = plotArea.width / (count - 1 || 1);
    const i = Math.round((canvasX - plotArea.x) / step);
    if (i < 0 || i >= count) return null;
    const params = visibleSeries2.map((s, sIdx) => ({
      seriesName: s.name,
      name: labels2[i] || `Point ${i + 1}`,
      value: (s.data || [])[i],
      color: s.color || theme.colors[options.series.indexOf(s) % theme.colors.length],
      dataIndex: i,
      seriesIndex: sIdx
    }));
    return { index: i, params };
  }
  if (options.type === "horizontal-bar") {
    const labels2 = options.labels || [];
    const visibleSeries2 = (options.series || []).filter((s) => !hiddenSeries.value.has(s.name));
    if (labels2.length === 0 || visibleSeries2.length === 0) return null;
    const categoryWidth = plotArea.height / labels2.length;
    const i = Math.floor((plotArea.y + plotArea.height - canvasY) / categoryWidth);
    if (i < 0 || i >= labels2.length) return null;
    const params = visibleSeries2.map((s, sIdx) => ({
      seriesName: s.name,
      name: labels2[i],
      value: (s.data || [])[i],
      color: s.color || theme.colors[options.series.indexOf(s) % theme.colors.length],
      dataIndex: i,
      seriesIndex: sIdx
    }));
    return { index: i, params };
  }
  if (options.type === "radar") {
    const indicators = options.radarIndicators || [];
    const series = (options.radarSeries || []).filter((s) => !hiddenSeries.value.has(s.name));
    if (indicators.length === 0 || series.length === 0) return null;
    const centerX = plotArea.x + plotArea.width / 2;
    const centerY = plotArea.y + plotArea.height / 2;
    const radius = Math.max(40, Math.min(plotArea.width, plotArea.height) / 2 - 30);
    const angleStep = Math.PI * 2 / indicators.length;
    // 维度标签命中：悬到标签上同样激活该轴（DESIGN §3.1 轴线悬浮高亮）
    const labelOffset = options.radarLabelOffset ?? 12;
    let labelHit = -1;
    indicators.forEach((indicator, i) => {
      if (labelHit >= 0) return;
      const angle = i * angleStep - Math.PI / 2;
      const lx = centerX + Math.cos(angle) * (radius + labelOffset);
      const ly = centerY + Math.sin(angle) * (radius + labelOffset);
      if (Math.sqrt((canvasX - lx) ** 2 + (canvasY - ly) ** 2) <= 18) labelHit = i;
    });
    if (labelHit >= 0) {
      return radarAxisHover(labelHit, indicators, series, options, theme);
    }
    let nearestIndex = -1;
    let minDist = Infinity;
    indicators.forEach((_, i) => {
      const angle = i * angleStep - Math.PI / 2;
      const ind = indicators[i];
      const span = ind.max - (ind.min || 0);
      const maxR = span > 0 ? maxOf(series.map((s) => radius * (Math.max(0, (s.data[i] || 0) - (ind.min || 0)) / span))) : 0;
      const px = centerX + Math.cos(angle) * maxR;
      const py = centerY + Math.sin(angle) * maxR;
      const dist = Math.sqrt((canvasX - px) ** 2 + (canvasY - py) ** 2);
      if (dist < minDist) {
        minDist = dist;
        nearestIndex = i;
      }
    });
    if (nearestIndex < 0 || minDist > 30) return null;
    return radarAxisHover(nearestIndex, indicators, series, options, theme);
  }
  // 小提琴图：violinData[].label 为类目，无顶层 series——按列命中并返回对应样本统计
  if (options.type === "violin" && Array.isArray(options.violinData) && options.violinData.length > 0) {
    const vd = options.violinData;
    const slot = plotArea.width / vd.length;
    const idx = Math.floor((canvasX - plotArea.x) / slot);
    if (idx < 0 || idx >= vd.length) return null;
    const d = vd[idx];
    const sorted = Array.isArray(d.values) ? [...d.values].sort((a, b) => a - b) : [];
    if (!sorted.length) return null;
    const color = theme.colors[idx % theme.colors.length];
    return {
      index: idx,
      params: [{
        name: d.label || String(idx + 1),
        seriesName: d.label || String(idx + 1),
        dataIndex: idx,
        seriesIndex: idx,
        value: sorted[Math.floor(sorted.length / 2)],
        color,
      }],
    };
  }
  const labels = options.labels || [];
  if (labels.length === 0) return null;
  const dataIndex = xToCategoryIndex(options, plotArea, labels, canvasX);
  if (dataIndex < 0 || dataIndex >= labels.length) return null;
  const visibleSeries = (options.series || []).filter((s) => !hiddenSeries.value.has(s.name));
  if (visibleSeries.length === 0) return null;
  const volume = (options.volumeData || [])[dataIndex];
  const showAllSeries = props.options.tooltip?.showAllSeries !== false;
  if (showAllSeries && visibleSeries.length > 1) {
    if (visibleSeries.every((s) => isMissingValue((s.data || [])[dataIndex]))) return null;
    const params = visibleSeries.map((s, sIdx) => ({
      seriesName: s.name,
      name: labels[dataIndex],
      value: (s.data || [])[dataIndex],
      volume,
      color: s.color || theme.colors[options.series.indexOf(s) % theme.colors.length],
      dataIndex: dataIndex + sliceStartOffset(),
      seriesIndex: sIdx
    }));
    return { index: dataIndex, params };
  } else {
    const series = visibleSeries[0];
    if (isMissingValue((series.data || [])[dataIndex])) return null;
    const color = series.color || theme.colors[0];
    return {
      index: dataIndex,
      params: {
        seriesName: series.name,
        name: labels[dataIndex],
        value: (series.data || [])[dataIndex],
        volume,
        color,
        dataIndex: dataIndex + sliceStartOffset(),
        seriesIndex: 0
      }
    };
  }
}
/** 雷达轴悬浮：返回该维度上全部可见系列的 tooltip 行 */
function radarAxisHover(axisIndex, indicators, series, options, theme) {
  const params = series.map((s, sIdx) => ({
    seriesName: s.name,
    name: indicators[axisIndex].name,
    value: s.data[axisIndex],
    color: s.color || theme.colors[(options.radarSeries || []).indexOf(s) % theme.colors.length],
    dataIndex: axisIndex,
    seriesIndex: sIdx
  }));
  return { index: axisIndex, params };
}
function setZoomRange(next) {
  const minSpan = INTERACTION.zoom.minSpan;
  let { start, end } = next;
  if (end - start < minSpan) {
    end = start + minSpan;
    if (end > 100) {
      end = 100;
      start = 100 - minSpan;
    }
  }
  zoomRange.value = { start: Math.max(0, start), end: Math.min(100, end) };
  emit("zoom", { ...zoomRange.value });
  const group = props.options.connectGroup;
  if (group) {
    const r = zoomRange.value;
    broadcastConnect(group, connectorSelf, (t) => t.setZoomRange(r.start, r.end));
  }
  redraw();
}
function getSliderGeo() {
  const canvas = canvasRef.value;
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const padding = paddingFor(effectiveOptions.value, rect.width);
  const plotArea = {
    x: padding.left,
    y: padding.top,
    width: rect.width - padding.left - padding.right,
    height: rect.height - padding.top - padding.bottom
  };
  return getSliderGeometry(effectiveOptions.value, plotArea);
}
let pointerDownTime = 0;
let pointerDownX = 0;
let pointerDownY = 0;
let touchPanStartX = 0;
let touchPanStartRange = { start: 0, end: 100 };
let touchPanning = false;
// 触屏多指 / 长按状态：activeTouches 记录当前按在画布上的触点（pointerId → 画布局部坐标）
const activeTouches = new Map();
let touchLongPressTimer = null;
let touchLongPress = null;
let pinchState = null;
let touchMultiTouch = false;
let touchSuppressClick = false;
function clearTouchLongPress() {
  if (touchLongPressTimer !== null) {
    clearTimeout(touchLongPressTimer);
    touchLongPressTimer = null;
  }
  touchLongPress = null;
}
function resetTouchInteraction() {
  clearTouchLongPress();
  activeTouches.clear();
  pinchState = null;
  touchPanning = false;
  touchMultiTouch = false;
  touchSuppressClick = false;
}
// 双指进入捏合：记录起始窗口、起始中心（绘图区横向比例）与两指距离；
// 若此时单指正在框选 / 平移或长按计时中，一并收起，手势期间不派发 click
function beginTouchPinch() {
  touchPanning = false;
  clearTouchLongPress();
  if (dragMode === "brush" || brushRect.value) {
    dragMode = "none";
    brushDragged = false;
    brushRect.value = null;
    redraw();
  }
  clearTransientState();
  pinchState = null;
  const canvas = canvasRef.value;
  if (!canvas || !isZoomEnabled() || activeTouches.size !== 2) return;
  const rect = canvas.getBoundingClientRect();
  const padding = paddingFor(effectiveOptions.value, rect.width);
  const plotArea = {
    x: padding.left,
    y: padding.top,
    width: rect.width - padding.left - padding.right,
    height: rect.height - padding.top - padding.bottom
  };
  if (!(plotArea.width > 0)) return;
  const pts = [...activeTouches.values()].slice(0, 2);
  const centerX = (pts[0].x + pts[1].x) / 2;
  pinchState = {
    startRange: { ...zoomRange.value },
    startCenterRatio: Math.max(0, Math.min(1, (centerX - plotArea.x) / plotArea.width)),
    plotArea,
    startDist: Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y))
  };
}
function updateTouchPinch() {
  if (!pinchState || activeTouches.size < 2) return;
  const pts = [...activeTouches.values()].slice(0, 2);
  const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  const centerX = (pts[0].x + pts[1].x) / 2;
  const ratio = Math.max(
    0,
    Math.min(1, (centerX - pinchState.plotArea.x) / pinchState.plotArea.width)
  );
  const next = applyPinchZoom(
    pinchState.startRange,
    pinchState.startCenterRatio,
    ratio,
    dist / pinchState.startDist
  );
  if (next.start !== zoomRange.value.start || next.end !== zoomRange.value.end) {
    setZoomRange(next);
  }
}
function handleClickCore(clientX, clientY) {
  if (destroyed) return;
  const feature = checkToolboxHit(clientX, clientY);
  if (feature) {
    runToolboxFeature(feature);
    return;
  }
  const legendName = checkLegendHit(clientX, clientY);
  if (legendName) {
    if (LEGEND_INTERACTIVE_TYPES.includes(props.options.type) && props.options.legend?.interactive !== false) {
      const newSet = new Set(hiddenSeries.value);
      if (newSet.has(legendName)) {
        newSet.delete(legendName);
      } else {
        newSet.add(legendName);
      }
      emit("legend-click", legendName, newSet.has(legendName));
      const group = props.options.connectGroup;
      if (group) broadcastConnect(group, connectorSelf, (t) => t.toggleSeries(legendName, newSet.has(legendName)));
      applyHiddenToggle(newSet);
    }
    return;
  }
  const result = getHoveredData(clientX, clientY);
  if (result) {
    const params = Array.isArray(result.params) ? result.params[0] : result.params;
    emit("click", params);
    if (props.options.tooltip?.trigger === "click" && props.options.tooltip?.show !== false) {
      applyTooltipContent(result.params);
      lastMouseClientX = clientX;
      lastMouseClientY = clientY;
      if (tooltipRafId === null) {
        tooltipRafId = requestAnimationFrame(() => {
          tooltipRafId = null;
          updateTooltipPosition(lastMouseClientX, lastMouseClientY);
        });
      }
      tooltipVisible.value = true;
    }
  } else if (props.options.tooltip?.trigger === "click") {
    tooltipVisible.value = false;
  }
}
function handlePointerDown(e) {
  if (destroyed) return;
  pointerDownTime = performance.now();
  pointerDownX = e.clientX;
  pointerDownY = e.clientY;
  if (e.pointerType === "touch") {
    const canvas = canvasRef.value;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = e.pointerId ?? 0;
    activeTouches.set(id, { x, y });
    if (activeTouches.size >= 2) {
      // 第二指落下：进入双指捏合（缩放 / 平移由同一公式处理），抑制 tap 与长按
      touchMultiTouch = true;
      touchSuppressClick = true;
      beginTouchPinch();
      e.preventDefault();
      return;
    }
    const padding = paddingFor(effectiveOptions.value, rect.width);
    const plotArea = {
      x: padding.left,
      y: padding.top,
      width: rect.width - padding.left - padding.right,
      height: rect.height - padding.top - padding.bottom
    };
    const inPlot = x >= plotArea.x && x <= plotArea.x + plotArea.width &&
      y >= plotArea.y && y <= plotArea.y + plotArea.height;
    touchPanStartX = x;
    touchPanStartRange = { ...zoomRange.value };
    const brushEnabled = props.options.brush?.enabled === true;
    if (inPlot && brushEnabled) {
      // 触屏长按框选：按住超过阈值且未移动才进入 brush；提前移动则取消
      touchLongPress = { pointerId: id, x, y };
      touchLongPressTimer = setTimeout(() => {
        touchLongPressTimer = null;
        if (destroyed || !touchLongPress || activeTouches.size !== 1) return;
        const t = activeTouches.get(touchLongPress.pointerId);
        if (!t) return;
        touchLongPress = null;
        touchSuppressClick = true;
        touchPanning = false;
        clearTransientState();
        dragMode = "brush";
        brushDragged = false;
        dragStartX = t.x;
        dragStartY = t.y;
        brushRect.value = { x1: t.x, y1: t.y, x2: t.x, y2: t.y };
        redraw();
      }, INTERACTION.touch.longPressMs);
    } else if (inPlot && isZoomEnabled()) {
      // 单指横向拖动画窗（纵向留给页面滚动）
      touchPanning = true;
    }
    showTooltipAt(e.clientX, e.clientY);
    if (inPlot && brushEnabled) {
      e.preventDefault();
      return;
    }
    if (touchPanning) {
      e.preventDefault();
      return;
    }
    handleZoomMouseDown(e);
    return;
  }
  handleZoomMouseDown(e);
}
function handleZoomMouseDown(e) {
  if (!isZoomEnabled() && props.options.brush?.enabled !== true) return;
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  if (props.options.brush?.enabled === true) {
    const padding = paddingFor(effectiveOptions.value, rect.width);
    const plotArea = {
      x: padding.left,
      y: padding.top,
      width: rect.width - padding.left - padding.right,
      height: rect.height - padding.top - padding.bottom
    };
    if (x >= plotArea.x && x <= plotArea.x + plotArea.width && y >= plotArea.y && y <= plotArea.y + plotArea.height) {
      dragMode = "brush";
      brushDragged = false;
      dragStartX = x;
      dragStartY = y;
      brushRect.value = { x1: x, y1: y, x2: x, y2: y };
      e.preventDefault();
      return;
    }
  }
  if (!isZoomEnabled()) return;
  const geo = getSliderGeo();
  if (!geo) return;
  const handleW = 10;
  const { xStart, xEnd } = windowToX(zoomRange.value, geo);
  const withinY = y >= geo.y && y <= geo.y + geo.height;
  if (withinY && x >= xStart - handleW && x <= xStart + handleW) {
    dragMode = "handle-left";
  } else if (withinY && x >= xEnd - handleW && x <= xEnd + handleW) {
    dragMode = "handle-right";
  } else if (withinY && x >= xStart && x <= xEnd) {
    dragMode = "window";
    dragStartX = x;
    dragStartRange = { ...zoomRange.value };
  } else if (withinY && x >= geo.x && x <= geo.x + geo.width) {
    const center = xToPercent(x, geo);
    const span = zoomRange.value.end - zoomRange.value.start;
    setZoomRange({ start: center - span / 2, end: center + span / 2 });
    dragMode = "window";
    dragStartX = x;
    dragStartRange = { ...zoomRange.value };
  }
  if (dragMode !== "none") {
    e.preventDefault();
  }
}
function handleMouseMoveDrag(x, y) {
  if (dragMode === "brush") {
    if (!brushDragged && (Math.abs(x - dragStartX) > 3 || Math.abs(y - dragStartY) > 3)) {
      brushDragged = true;
    }
    if (brushDragged) {
      brushRect.value = { x1: dragStartX, y1: dragStartY, x2: x, y2: y };
      redraw();
    }
    return;
  }
  const geo = getSliderGeo();
  if (!geo) return;
  if (dragMode === "handle-left") {
    setZoomRange({ start: Math.min(xToPercent(x, geo), zoomRange.value.end - 2), end: zoomRange.value.end });
  } else if (dragMode === "handle-right") {
    setZoomRange({ start: zoomRange.value.start, end: Math.max(xToPercent(x, geo), zoomRange.value.start + 2) });
  } else if (dragMode === "window") {
    const dxPercent = (x - dragStartX) / geo.width * 100;
    const span = dragStartRange.end - dragStartRange.start;
    let start = dragStartRange.start + dxPercent;
    if (start < 0) start = 0;
    if (start + span > 100) start = 100 - span;
    setZoomRange({ start, end: start + span });
  }
}
function handlePointerUp(e) {
  if (destroyed) return;
  const isTouch = e.pointerType === "touch";
  if (isTouch) {
    const id = e.pointerId ?? 0;
    activeTouches.delete(id);
    if (touchMultiTouch) {
      // 双指手势：等所有手指抬起即复位，不触发 click / 框选收尾
      if (activeTouches.size === 0) {
        resetTouchInteraction();
      } else if (activeTouches.size < 2) {
        pinchState = null;
        touchPanning = false;
        clearTouchLongPress();
      }
      return;
    }
    clearTouchLongPress();
  }
  const moved = Math.abs(e.clientX - pointerDownX) > 8 || Math.abs(e.clientY - pointerDownY) > 8;
  const longPress = performance.now() - pointerDownTime > 500;
  if (touchPanning) {
    touchPanning = false;
  }
  if (dragMode === "brush") {
    if (brushDragged && brushRect.value) {
      const r = brushRect.value;
      const canvas = canvasRef.value;
      const options = effectiveOptions.value;
      const labels = options.labels || [];
      if (canvas && labels.length > 0) {
        const rect = canvas.getBoundingClientRect();
        const padding = paddingFor(options, rect.width);
        const plotArea = {
          x: padding.left,
          y: padding.top,
          width: rect.width - padding.left - padding.right,
          height: rect.height - padding.top - padding.bottom
        };
        const offset = sliceStartOffset();
        let startIdx = xToCategoryIndex(options, plotArea, labels, Math.min(r.x1, r.x2));
        let endIdx = xToCategoryIndex(options, plotArea, labels, Math.max(r.x1, r.x2));
        startIdx = Math.max(0, Math.min(labels.length - 1, startIdx));
        endIdx = Math.max(0, Math.min(labels.length - 1, endIdx));
        emit("brush-select", { startIndex: startIdx + offset, endIndex: endIdx + offset });
      }
      suppressClick = true;
    }
    brushRect.value = null;
    redraw();
  }
  dragMode = "none";
  if (isTouch) {
    if (!touchSuppressClick && !suppressClick && !moved && !longPress) {
      handleClickCore(e.clientX, e.clientY);
    }
    touchSuppressClick = false;
    suppressClick = false;
  } else if (e.pointerType === "mouse") {
    if (!suppressClick && !moved) handleClickCore(e.clientX, e.clientY);
    suppressClick = false;
  }
}
function handleDblClick() {
  if (destroyed) return;
  if (isZoomEnabled()) {
    setZoomRange({ start: 0, end: 100 });
  }
}
function handleWheel(e) {
  if (destroyed) return;
  const zoom = getDataZoomConfig(props.options);
  if (!zoom || zoom.mouseWheel === false) return;
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const padding = paddingFor(effectiveOptions.value, rect.width);
  const plotArea = {
    x: padding.left,
    y: padding.top,
    width: rect.width - padding.left - padding.right,
    height: rect.height - padding.top - padding.bottom
  };
  if (x < plotArea.x || x > plotArea.x + plotArea.width || y < plotArea.y || y > plotArea.y + plotArea.height) return;
  e.preventDefault();
  const anchor = (x - plotArea.x) / plotArea.width * 100;
  setZoomRange(applyWheelZoom(zoomRange.value, anchor, e.deltaY));
}
function showTooltipAt(clientX, clientY) {
  if (destroyed) return;
  tooltipVisible.value = false;
  if (props.options.tooltip?.show === false) return;
  const result = getHoveredData(clientX, clientY);
  if (!result) return;
  const prevIndex = hoverIndex;
  hoverIndex = result.index;
  if (prevIndex !== result.index) {
    legendPieKey = null;
    if (isPieFamilyType(props.options.type)) animatePieHover(result.index);
    else animateHoverAmounts(result.index);
  }
  applyTooltipContent(result.params);
  lastMouseClientX = clientX;
  lastMouseClientY = clientY;
  if (tooltipRafId === null) {
    tooltipRafId = requestAnimationFrame(() => {
      tooltipRafId = null;
      updateTooltipPosition(lastMouseClientX, lastMouseClientY);
    });
  }
  tooltipVisible.value = true;
  redraw();
}
function handlePointerMove(e, fromKeyboard = false) {
  if (destroyed) return;
  // 真实指针接管后键盘游标失效，下次方向键从当前项重新步进
  if (!fromKeyboard) keyNavIndex = -1;
  const canvas = canvasRef.value;
  if (canvas) {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  }
  updateCursor(e);
  if (e.pointerType === "touch") {
    const id = e.pointerId ?? 0;
    const tracked = activeTouches.get(id);
    if (tracked) {
      tracked.x = mouseX;
      tracked.y = mouseY;
    }
    if (touchMultiTouch) {
      if (pinchState) updateTouchPinch();
      e.preventDefault();
      return;
    }
    if (touchLongPress && tracked) {
      const dx = mouseX - touchLongPress.x;
      const dy = mouseY - touchLongPress.y;
      if (Math.hypot(dx, dy) > INTERACTION.touch.moveSlop) {
        const startX = touchLongPress.x;
        clearTouchLongPress();
        // 长按前就移动：取消框选计时；若同时开启 dataZoom，转为单指平移
        if (isZoomEnabled()) {
          touchPanning = true;
          touchPanStartX = startX;
        }
      }
    }
  }
  if (touchPanning && e.pointerType === "touch" && isZoomEnabled()) {
    const geo = getSliderGeo();
    if (geo) {
      const dxPercent = (mouseX - touchPanStartX) / geo.width * 100;
      const span = touchPanStartRange.end - touchPanStartRange.start;
      let start = touchPanStartRange.start - dxPercent;
      if (start < 0) start = 0;
      if (start + span > 100) start = 100 - span;
      setZoomRange({ start, end: start + span });
    }
    return;
  }
  if (dragMode !== "none") {
    const rect = canvas?.getBoundingClientRect();
    if (rect) {
      handleMouseMoveDrag(e.clientX - rect.left, e.clientY - rect.top);
    }
    return;
  }
  const feature = checkToolboxHit(e.clientX, e.clientY);
  if (feature !== hoveredToolbox.value) {
    hoveredToolbox.value = feature;
    animateToolboxHover(feature);
  }
  const legendName = checkLegendHit(e.clientX, e.clientY);
  const pieType = isPieFamilyType(props.options.type);
  if (emphasisSeriesName.value) {
    // 显式 emphasis 生效期间，图例悬浮不得抢占或清除焦点
  } else {
    const hoverEmphasis = props.options.legend?.hoverEmphasis !== false;
    // 悬浮在已隐藏的图例项上不设焦点：焦点项本身不画，其余全被淡化会整盘发灰
    const legendVisible = legendName && !hiddenSeries.value.has(legendName) && !(legendTweenState && legendTweenState.nextHidden.has(legendName));
    const nextFocus = hoverEmphasis && legendVisible ? legendName : null;
    if (nextFocus !== focusSeries.value) {
      focusSeries.value = nextFocus;
      animateFocusDim(nextFocus);
    }
    if (pieType && legendName) {
      // 饼族：悬浮图例项同步抽出对应扇区（与图例强调同步）；逐扇区独立计时——
      // 从 A 直接滑到 B 时 A 按自己的时钟收回、B 立刻抽出，互不等待
      const key = hoverEmphasis && legendVisible ? pieHoverKeyForLegendName(legendName) : null;
      legendPieKey = key;
      pieHoverTween.setTarget(key);
    }
  }
  if (legendName) {
    if (pieType) {
      if (legendPieKey === null) pieHoverTween.setTarget(null);
    } else {
      hoverTween.setTarget(null);
    }
    hoverIndex = -1;
    tooltipVisible.value = false;
    return;
  }
  if (e.pointerType === "touch") return;
  const result = getHoveredData(e.clientX, e.clientY);
  if (result && props.options.tooltip?.show !== false) {
    const newIndex = result.index;
    if (newIndex !== hoverIndex) {
      const prevIndex = hoverIndex;
      hoverIndex = newIndex;
      legendPieKey = null;
      if (pieType) {
        // 饼族：逐扇区缓动（各扇区独立计时，旧扇区继续缓退、新扇区立即缓进）
        animatePieHover(newIndex);
      } else {
        // 全图型统一：逐元素悬浮量缓动（旧元素缓退、新元素缓进）
        animateHoverAmounts(newIndex);
      }
      if (prevIndex === -1 || fromKeyboard) {
        const emitParams = Array.isArray(result.params) ? result.params[0] : result.params;
        if (prevIndex === -1) {
          emit("hover", {
            seriesName: emitParams.seriesName,
            dataIndex: emitParams.dataIndex,
            value: emitParams.value,
            x: emitParams.x ?? e.clientX,
            y: emitParams.y ?? e.clientY,
            color: emitParams.color
          });
        }
        // aria-live 播报：首次进入悬浮，或键盘步进的每次索引变化都要重播
        // （指针移动驱动的后续变化不刷，避免读屏噪音）
        ariaLiveText.value = `${emitParams.seriesName}: ${formatTooltipValue(emitParams.value)}`;
      }
    }
    // 同一元素上的后续 pointermove 不再重启缓动：动画按自己的时钟走完（跟手的关键）
    // 河流图：同列内竖向移动会换命中层，必须每次指针移动都重绘层强调
    if (props.options.type === "streamgraph") scheduleHoverRedraw();
    applyTooltipContent(result.params);
    if (props.options.tooltip?.trigger === "click") return;
    lastMouseClientX = e.clientX;
    lastMouseClientY = e.clientY;
    if (tooltipRafId === null) {
      tooltipRafId = requestAnimationFrame(() => {
        tooltipRafId = null;
        updateTooltipPosition(lastMouseClientX, lastMouseClientY);
      });
    }
    tooltipVisible.value = true;
  } else {
    if (clearHover()) {
      emit("unhover");
      ariaLiveText.value = "";
    }
    tooltipVisible.value = false;
  }
}
function formatTooltipValue(value) {
  if (value === null || value === void 0) return "-";
  if (Array.isArray(value)) {
    const fmtNum = (v) => {
      if (props.options.valueFormatter) return props.options.valueFormatter(v, props.options.valueFormat);
      const f = props.options.valueFormat;
      if (f) {
        const { decimals = 0 } = f;
        return v.toFixed(decimals);
      }
      return v.toString();
    };
    if (value.length === 5) {
      const [min, q1, med, q3, max] = value;
      return `\u6700\u5C0F ${fmtNum(min)}  Q1 ${fmtNum(q1)}  \u4E2D\u4F4D\u6570 ${fmtNum(med)}  Q3 ${fmtNum(q3)}  \u6700\u5927 ${fmtNum(max)}`;
    }
    const [open, close, high, low] = value;
    const i = i18n.value.tooltip;
    return `${i.open} ${fmtNum(open)}  ${i.close} ${fmtNum(close)}  ${i.high} ${fmtNum(high)}  ${i.low} ${fmtNum(low)}`;
  }
  if (props.options.valueFormatter) {
    return props.options.valueFormatter(value, props.options.valueFormat);
  }
  const fmt = props.options.valueFormat;
  if (fmt) {
    const { decimals = 0, thousandSeparator = ",", prefix = "", suffix = "" } = fmt;
    const fixed = value.toFixed(decimals);
    const formatted = thousandSeparator ? fixed.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSeparator) : fixed;
    return prefix + formatted + suffix;
  }
  return Number.isInteger(value) ? value.toString() : parseFloat(value.toFixed(4)).toString();
}
// 默认模板整体走 v-html，类目名/系列名等用户数据必须转义后才能进 HTML；
// tooltip.formatter 的返回值是约定好的 HTML 出口（同 ECharts 语义），不做二次转义
function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
// 统计图型的 tooltip 附加列：bump 给名次、streamgraph 给占比（保留一位小数）
function statTooltipExtras(params) {
  const opt = props.options;
  if (opt.type === "bump" && Array.isArray(opt.series) && Array.isArray(opt.labels)) {
    const maxRank = Math.max(1, Math.min(opt.bump?.maxRank || opt.series.length, opt.series.length));
    const ranks = computeBumpRanks(opt.series, opt.labels, maxRank);
    // p.seriesIndex 是可见序号，名次按全量系列算——按系列名取原下标
    return params.map((p) => {
      const si = opt.series.findIndex((s) => s.name === p.seriesName);
      if (si < 0) return "";
      const r = ranks[si]?.[p.dataIndex];
      return Number.isFinite(r) ? `第 ${r} 名` : "";
    });
  }
  if (opt.type === "violin" && Array.isArray(opt.violinData)) {
    const i = params[0]?.dataIndex ?? -1;
    const d = opt.violinData[i];
    if (!d || !Array.isArray(d.values) || !d.values.length) return params.map(() => "");
    const sorted = [...d.values].sort((a, b) => a - b);
    const mean = d.values.reduce((a, b) => a + b, 0) / d.values.length;
    return params.map((_, ri) => {
      if (ri > 0) return "";
      return `n=${d.values.length}  中位数=${sorted[Math.floor(sorted.length / 2)]}  均值=${mean.toFixed(1)}  Q1=${sorted[Math.floor(sorted.length * 0.25)]}  Q3=${sorted[Math.min(Math.floor(sorted.length * 0.75), sorted.length - 1)]}`;
    });
  }
  if (opt.type === "streamgraph") {
    // 占比与行同源：直接对 picked 行的值求列合计（隐藏系列让位后口径一致）
    let total = 0;
    params.forEach((p) => {
      if (typeof p.value === "number" && Number.isFinite(p.value) && p.value >= 0) total += p.value;
    });
    return params.map((p) => {
      const v = p.value;
      if (typeof total !== "number" || total <= 0 || typeof v !== "number" || !Number.isFinite(v) || v < 0) return "";
      return `${((v / total) * 100).toFixed(1)}%`;
    });
  }
  return null;
}

function applyTooltipContent(params) {
  const formatter = props.options.tooltip?.formatter;
  if (formatter) {
    tooltipContent.value = formatter(params);
    return;
  }
  if (Array.isArray(params)) {
    const title = params[0]?.name || "";
    // extras 与行必须同源：先过空值行过滤，再算附加列（否则缺失行导致错位）
    const picked = pickTooltipRows(params);
    const extras = statTooltipExtras(picked);
    const rows = picked.map(
      (p, ri) => `
      <div class="ev-chart__tooltip-item">
        <span class="ev-chart__tooltip-dot" style="background: ${escapeHtml(p.color)}"></span>
        <span class="ev-chart__tooltip-name">${escapeHtml(p.seriesName)}</span>
        <span class="ev-chart__tooltip-value">${escapeHtml(formatTooltipValue(p.value))}${extras && extras[ri] ? ` <span class="ev-chart__tooltip-extra">${escapeHtml(extras[ri])}</span>` : ""}</span>
      </div>
    `
    ).join("");
    tooltipContent.value = `
      <div class="ev-chart__tooltip-title">${escapeHtml(title)}</div>
      ${rows}
    `;
  } else {
    const p = params;
    tooltipContent.value = `
      <div class="ev-chart__tooltip-title">${escapeHtml(p.name)}</div>
      <div class="ev-chart__tooltip-item">
        <span class="ev-chart__tooltip-dot" style="background: ${escapeHtml(p.color)}"></span>
        <span class="ev-chart__tooltip-name">${escapeHtml(p.seriesName)}</span>
        <span class="ev-chart__tooltip-value">${escapeHtml(formatTooltipValue(p.value))}</span>
      </div>
    `;
  }
}
// 光标语义（DESIGN 交互规范 13.1）：绘图区 crosshair、图例/工具箱 pointer、滑块 grab
function updateCursor(e) {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  let zone = "other";
  if (dragMode === "handle-left" || dragMode === "handle-right" || dragMode === "window") {
    zone = "slider";
  } else if (dragMode === "brush") {
    zone = "plot";
  } else if (checkToolboxHit(e.clientX, e.clientY)) {
    zone = "toolbox";
  } else if (checkLegendHit(e.clientX, e.clientY)) {
    zone = "legend";
  } else {
    const padding = paddingFor(effectiveOptions.value, rect.width);
    const inPlot =
      x >= padding.left && x <= rect.width - padding.right &&
      y >= padding.top && y <= rect.height - padding.bottom;
    if (inPlot) {
      zone = "plot";
    } else {
      const slider = getSliderGeo();
      if (slider && y >= slider.y && y <= slider.y + slider.height && x >= slider.x && x <= slider.x + slider.width) {
        zone = "slider";
      }
    }
  }
  const next = resolveCursor(zone, zone === "slider" && dragMode !== "none");
  if (next !== cursorStyle.value) cursorStyle.value = next;
}
function clearTransientState() {
  clearTouchLongPress();
  keyNavIndex = -1;
  keyboardClientX = -1;
  keyboardClientY = -1;
  if (tooltipRafId !== null) {
    cancelAnimationFrame(tooltipRafId);
    tooltipRafId = null;
  }
  tooltipVisible.value = false;
  mouseX = -1;
  mouseY = -1;
  if (focusSeries.value !== null && !emphasisSeriesName.value) {
    focusSeries.value = null;
    animateFocusDim(null);
  }
  if (hoveredToolbox.value !== null) {
    hoveredToolbox.value = null;
    animateToolboxHover(null);
  }
  if (dragMode === "brush") {
    brushRect.value = null;
    redraw();
  }
  dragMode = "none";
  cursorStyle.value = "default";
  return clearHover();
}
function handlePointerLeave() {
  if (destroyed) return;
  if (clearTransientState()) {
    emit("unhover");
    ariaLiveText.value = "";
  }
}
// Esc 清态（DESIGN 交互规范 13.3）：清除悬浮 / tooltip / 框选拖拽
function handleEscapeKey(e) {
  if (e.key !== "Escape") return;
  if (clearTransientState()) {
    emit("unhover");
    ariaLiveText.value = "";
  }
}
// 键盘巡历（DESIGN §13.7 期 1–4）：画布聚焦后，直角系类目图用方向键在类目间
// 步进悬浮（横向图 ↑/↓，其余 ←/→），Home / End 跳首末；合成坐标直接走指针
// 悬浮同一管线——准线、tooltip、aria-live 播报与 hover 事件全通道一致
const KEYNAV_TYPES = /* @__PURE__ */ new Set([
  // 直角系类目图（按 labels 类目步进）
  "line", "area", "bar", "stacked-bar", "waterfall", "mixed",
  "horizontal-bar", "bump", "streamgraph", "violin",
  // 其余图型（按数据项几何落点步进，见 renderer/keynav.js）
  "pie", "doughnut", "rose", "radar", "scatter", "scatter-matrix",
  "funnel", "gauge", "heatmap", "calendar-heatmap", "candle", "bin",
  "bullet", "treemap", "sparkline", "boxplot", "sunburst", "sankey",
  "venn", "chord", "arc", "gantt"
]);
const CATEGORY_KEYNAV_TYPES = /* @__PURE__ */ new Set([
  "line", "area", "bar", "stacked-bar", "waterfall", "mixed",
  "horizontal-bar", "bump", "streamgraph", "violin"
]);
// 键盘巡历的合成坐标（供 Enter / Space 触发 click 时复用同一次命中）
let keyboardClientX = -1;
let keyboardClientY = -1;
// 几何落点图型的键盘游标（与 hoverIndex 解耦：重叠点 / 同格多记录时仍能逐项推进）
let keyNavIndex = -1;
let keyNavTargetsCache = null;
function keyNavTargetsFor(plotArea, options, theme, isDark) {
  const c = keyNavTargetsCache;
  if (
    c && c.options === options && c.dark === isDark && c.hidden === hiddenSeries.value &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height
  ) {
    return c.targets;
  }
  const targets = computeKeyNavTargets(plotArea, options, theme, hiddenSeries.value);
  keyNavTargetsCache = {
    options, dark: isDark, hidden: hiddenSeries.value,
    px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height,
    targets
  };
  return targets;
}
function handleChartKeydown(e) {
  if (destroyed) return;
  const options = props.options;
  if (!KEYNAV_TYPES.has(options.type)) return;
  if (!CATEGORY_KEYNAV_TYPES.has(options.type)) {
    handleTargetKeyNav(e, effectiveOptions.value);
    return;
  }
  // dataZoom 缩窗时悬浮命中共用切片后的 effectiveOptions，hoverIndex 是切片内索引：
  // 巡历的 count 与坐标合成必须用切片 labels，否则步进越过窗口末端丢悬浮、Home/End 落窗口外
  const labels = effectiveOptions.value.labels || [];
  const count = labels.length;
  if (count === 0) return;
  // Enter / Space：在键盘巡历落点上触发数据点 click（§13.7 期 3）
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    if (hoverIndex < 0 || keyboardClientX < 0) return;
    const result = getHoveredData(keyboardClientX, keyboardClientY);
    if (result) {
      const params = Array.isArray(result.params) ? result.params[0] : result.params;
      emit("click", params);
    }
    return;
  }
  const horizontal = options.type === "horizontal-bar";
  // 横向条形图第一个类目在最下方：↑ 即索引 +1（视觉向上）；其余 ←/→ 增减
  let i = hoverIndex;
  if (e.key === "Home") i = 0;
  else if (e.key === "End") i = count - 1;
  else if (horizontal && e.key === "ArrowUp") i = hoverIndex < 0 ? 0 : Math.min(count - 1, hoverIndex + 1);
  else if (horizontal && e.key === "ArrowDown") i = hoverIndex < 0 ? 0 : Math.max(0, hoverIndex - 1);
  else if (!horizontal && e.key === "ArrowRight") i = hoverIndex < 0 ? 0 : Math.min(count - 1, hoverIndex + 1);
  else if (!horizontal && e.key === "ArrowLeft") i = hoverIndex < 0 ? 0 : Math.max(0, hoverIndex - 1);
  else return;
  e.preventDefault();
  if (i === hoverIndex) return;
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const padding = paddingFor(effectiveOptions.value, rect.width);
  const plotWidth = rect.width - padding.left - padding.right;
  const plotHeight = rect.height - padding.top - padding.bottom;
  const clientX = horizontal
    ? rect.left + padding.left + plotWidth / 2
    : rect.left + padding.left + (i + 0.5) * (plotWidth / count);
  const clientY = horizontal
    ? rect.top + padding.top + plotHeight - (i + 0.5) * (plotHeight / count)
    : rect.top + padding.top + plotHeight / 2;
  keyboardClientX = clientX;
  keyboardClientY = clientY;
  mouseX = clientX - rect.left;
  mouseY = clientY - rect.top;
  // fromKeyboard：步进后的每次索引变化都重播 aria-live（指针悬浮不刷）
  handlePointerMove({ clientX, clientY, pointerType: "mouse" }, true);
}
// 非直角系图型：方向键在几何落点间步进（→/↓ 下一项、←/↑ 上一项），Home/End 首末，
// Enter / Space 在当前落点触发 click；←/→ 与 ↑/↓ 等价，便于各图型统一操作
function handleTargetKeyNav(e, options) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    if (keyNavIndex < 0 || keyboardClientX < 0) return;
    const result = getHoveredData(keyboardClientX, keyboardClientY);
    if (result) {
      const params = Array.isArray(result.params) ? result.params[0] : result.params;
      emit("click", params);
    }
    return;
  }
  const isNext = e.key === "ArrowRight" || e.key === "ArrowDown";
  const isPrev = e.key === "ArrowLeft" || e.key === "ArrowUp";
  const isEdge = e.key === "Home" || e.key === "End";
  if (!isNext && !isPrev && !isEdge) return;
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const padding = paddingFor(options, rect.width);
  const plotArea = {
    x: padding.left,
    y: padding.top,
    width: rect.width - padding.left - padding.right,
    height: rect.height - padding.top - padding.bottom
  };
  const isDark = document.documentElement.classList.contains("dark");
  const theme = getTheme(isDark, options.theme, options.palette);
  const targets = keyNavTargetsFor(plotArea, options, theme, isDark);
  if (targets.length === 0) return;
  e.preventDefault();
  const base = keyNavIndex >= targets.length ? -1 : keyNavIndex;
  let i = base;
  if (e.key === "Home") i = 0;
  else if (e.key === "End") i = targets.length - 1;
  else if (isNext) i = base < 0 ? 0 : Math.min(targets.length - 1, base + 1);
  else if (isPrev) i = base < 0 ? 0 : Math.max(0, base - 1);
  if (i === base && base >= 0) return;
  keyNavIndex = i;
  const target = targets[i];
  const clientX = rect.left + target.x;
  const clientY = rect.top + target.y;
  keyboardClientX = clientX;
  keyboardClientY = clientY;
  mouseX = target.x;
  mouseY = target.y;
  handlePointerMove({ clientX, clientY, pointerType: "mouse" }, true);
}
// 焦点离开即清态：不留键盘悬浮残留（与指针离开画布同一出口）
function handleFocusOut() {
  if (destroyed) return;
  if (clearTransientState()) {
    emit("unhover");
    ariaLiveText.value = "";
  }
}
let resizeObserver = null;
function setupResizeObserver() {
  if (!props.responsive) return;
  if (!containerRef.value) return;
  // jsdom 等无 ResizeObserver 环境降级跳过（Electron file:// 有）
  if (typeof ResizeObserver === "undefined") return;
  resizeObserver = new ResizeObserver(() => {
    debouncedRender(false);
  });
  resizeObserver.observe(containerRef.value);
}
function cleanupResizeObserver() {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
}
function setupDarkModeObserver() {
  lastIsDark = document.documentElement.classList.contains("dark");
  darkModeObserver = new MutationObserver(() => {
    const isDark = document.documentElement.classList.contains("dark");
    if (isDark !== lastIsDark) {
      lastIsDark = isDark;
      redraw();
    }
  });
  darkModeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"]
  });
  // 运行时换肤派发的全局事件 — 图表重绘以拾取新令牌
  document.addEventListener("ev-theme-change", handleThemeChange);
}
function handleThemeChange() {
  redraw();
}
function cleanupDarkModeObserver() {
  if (darkModeObserver) {
    darkModeObserver.disconnect();
    darkModeObserver = null;
  }
  document.removeEventListener("ev-theme-change", handleThemeChange);
}
function cloneOptionsSnapshot(opt) {
  return {
    ...opt,
    labels: [...opt.labels || []],
    series: (opt.series || []).map((s) => ({ ...s, data: [...(s.data || [])] }))
  };
}
function cloneSpec(value) {
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (value instanceof Map) return new Map([...value.entries()].map(([k, v]) => [cloneSpec(k), cloneSpec(v)]));
  if (value instanceof Set) return new Set([...value].map(cloneSpec));
  if (Array.isArray(value)) return value.map(cloneSpec);
  const out = {};
  Object.keys(value).forEach((k) => {
    // 原型链防护：__proto__ 键一律丢弃——宿主可能把不可信 JSON.parse 的产物传进 setSpec/getSpec，
    // out[k] = ... 的赋值会命中 Object.prototype 的 __proto__ setter，把克隆对象的原型替换为攻击者对象
    if (k === "__proto__") return;
    out[k] = cloneSpec(value[k]);
  });
  return out;
}
// 同类防护的就地合并入口：跳过 __proto__ 自有键（Object.assign 对该键走 [[Set]]，同样触发原型 setter）
function assignSpec(target, source) {
  Object.keys(source).forEach((k) => {
    if (k === "__proto__") return;
    target[k] = source[k];
  });
  return target;
}
// dev 模式下对 options 做轻量校验，非法配置去重告警（不阻断渲染）
const IS_DEV = typeof import.meta !== "undefined" && !!import.meta.env?.DEV;
const devWarned = new Set();
function runDevValidation() {
  if (!IS_DEV) return;
  const { warnings } = validateOptions(props.options);
  warnings.slice(0, 8).forEach((w) => {
    const key = `${w.path}:${w.message}`;
    if (devWarned.has(key)) return;
    devWarned.add(key);
    console.warn(`[EvChart] ${w.path} ${w.message}`);
  });
}
let prevOptionsSnapshot = null;
watch(
  () => props.options,
  (next) => {
    if (destroyed) return;
    invalidateHitCaches();
    internalError.value = null;
    runDevValidation();
    // 运行中通过 options 增删 emphasis 时补播淡化缓动（无变化不重绘）
    if (focusSeries.value !== emphasisSeriesName.value) {
      focusSeries.value = emphasisSeriesName.value;
      animateFocusDim(emphasisSeriesName.value);
    }
    // 图例补间是按「当前数据」做的：宿主改了 options 立即收尾，不让旧补间值残留
    if (legendTweenState) stopLegendTween();
    if (seriesLegendTween) stopSeriesLegendTween();
    syncScenes();
    const zoom = getDataZoomConfig(props.options);
    const zoomKey = zoom ? JSON.stringify({ e: zoom.enabled, s: zoom.start, e2: zoom.end, p: zoom.position, h: zoom.height }) : "";
    if (zoomKey !== lastZoomKey) {
      lastZoomKey = zoomKey;
      zoomRange.value = { start: zoom?.start ?? 0, end: zoom?.end ?? 100 };
    }
    const before = prevOptionsSnapshot;
    prevOptionsSnapshot = cloneOptionsSnapshot(next);
    if (before && before.type !== next.type && isHierarchyType(before.type) && isHierarchyType(next.type)) {
      // 矩形树图 ↔ 旭日图：切换前抓一帧旧画布，新图入场时旧帧淡出（完整跨型过渡）
      pendingHierarchySnapshot = captureCanvasSnapshot();
    } else if (!isHierarchyType(next.type)) {
      pendingHierarchySnapshot = null;
      hierarchySwitchFade = null;
    }
    if (before && startTweenIfNeeded(before)) return;
    debouncedRender(true);
  },
  { deep: true }
);
watch(
  () => [props.width, props.height],
  () => {
    if (destroyed) return;
    cachedPlotArea = null;
    nextTick(() => debouncedRender(false));
  }
);
watch(
  () => props.options.loading,
  () => {
    if (destroyed) return;
    internalError.value = null;
    if (!props.options.loading) {
      debouncedRender(false);
    }
  }
);
function onWindowPointerUp(e) {
  if (destroyed) return;
  if (dragMode !== "none" || touchPanning || activeTouches.has(e.pointerId ?? 0)) handlePointerUp(e);
}
const connectorSelf = {
  setZoomRange(start, end) {
    if (!isZoomEnabled()) return;
    if (zoomRange.value.start === start && zoomRange.value.end === end) return;
    zoomRange.value = { start, end };
    redraw();
  },
  toggleSeries(name, hidden) {
    const newSet = new Set(hiddenSeries.value);
    if (hidden) newSet.add(name);
    else newSet.delete(name);
    if (newSet.size === hiddenSeries.value.size) return;
    applyHiddenToggle(newSet);
  }
};
let unregisterConnector = null;
onMounted(() => {
  destroyed = false;
  // options.emphasis 挂载即生效（watch 非 immediate，首帧前手动对齐一次）
  focusSeries.value = emphasisSeriesName.value;
  snapFocusDim(emphasisSeriesName.value);
  render(true);
  // 记录首帧 options 快照：之后第一次 options 变更（含首次图型切换）才有 before 可比
  prevOptionsSnapshot = cloneOptionsSnapshot(props.options);
  syncScenes();
  setupResizeObserver();
  setupDarkModeObserver();
  window.addEventListener("pointerup", onWindowPointerUp);
  window.addEventListener("keydown", handleEscapeKey);
  containerRef.value?.addEventListener("wheel", handleWheel, { passive: false });
  const group = props.options.connectGroup;
  if (group) unregisterConnector = registerConnector(group, connectorSelf);
});
onUnmounted(() => {
  destroyed = true;
  resetTouchInteraction();
  cleanupResizeObserver();
  cleanupDarkModeObserver();
  window.removeEventListener("pointerup", onWindowPointerUp);
  window.removeEventListener("keydown", handleEscapeKey);
  containerRef.value?.removeEventListener("wheel", handleWheel);
  if (unregisterConnector) {
    unregisterConnector();
    unregisterConnector = null;
  }
  stopAnimation();
  stopHoverAnimation();
  pieHoverTween.stop();
  hoverTween.stop();
  stopLegendTween();
  stopSeriesLegendTween();
  toolboxHoverTween.stop();
  stopTweenAnimation();
  stopSceneTimer();
  stopFocusAnimation();
  if (tooltipRafId !== null) {
    cancelAnimationFrame(tooltipRafId);
    tooltipRafId = null;
  }
  if (renderTimer) clearTimeout(renderTimer);
});
let cachedDataExtent = null;
let cachedPlotArea = null;
// getPadding 按帧缓存：hover 链路一次 move 会对同一 (options, width) 求 3 次 padding，
// 每次都经 estimateYAxisLeft → calculateRange 全量扫数据；键为引用，computed/切片
// 引用变化即自然失效，就地 mutation 由 deep watch（2016 行）与 update() 显式清空
let cachedPadding = null;
function paddingFor(options, width) {
  if (cachedPadding && cachedPadding.options === options && cachedPadding.width === width) {
    return cachedPadding.value;
  }
  const value = getPadding(options, width);
  cachedPadding = { options, width, value };
  return value;
}
// 散点命中点位缓存：positions 含抖动偏移，一次 move 全点重算 + 全点距离扫描，
// 以 (数据引用, 量程, 绘图区, options 引用) 为键，悬浮期间零重算
let scatterHitCache = null;
function scatterPositionsFor(scatterData, yRange, plotArea, options) {
  const c = scatterHitCache;
  if (
    c && c.scatterData === scatterData && c.options === options &&
    c.yMin === yRange.min && c.yMax === yRange.max &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height
  ) {
    return c.positions;
  }
  const positions = scatterPointPositions(scatterData, yRange, plotArea, options);
  scatterHitCache = {
    scatterData, options,
    yMin: yRange.min, yMax: yRange.max,
    px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height,
    positions
  };
  return positions;
}
// 图例 bounds 缓存：checkLegendHit 每次 move 全量 measureText 重排；键同 paddingFor
let legendBoundsCache = null;
function legendBoundsFor(ctx2d, options, plotArea, width, height, theme, hiddenSeries, isDark) {
  const c = legendBoundsCache;
  if (
    c && c.options === options && c.width === width && c.height === height && c.dark === isDark &&
    c.hidden === hiddenSeries &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height
  ) {
    return c.bounds;
  }
  const bounds = getLegendBounds(ctx2d, options, plotArea, width, height, theme, hiddenSeries);
  legendBoundsCache = {
    options, width, height, dark: isDark, hidden: hiddenSeries,
    px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height,
    bounds
  };
  return bounds;
}
// 甘特 / 桑基命中布局缓存：布局含逐任务 Date.parse / 拓扑松弛迭代，
// 悬浮期间按输入键控复用（渲染路径的自算布局不受影响）
let ganttLayoutCache = null;
function ganttLayoutFor(plotArea, options, theme, hiddenSeries, isDark) {
  const c = ganttLayoutCache;
  if (
    c && c.options === options && c.dark === isDark && c.hidden === hiddenSeries &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height
  ) {
    return c.layout;
  }
  const layout = computeGanttLayout(plotArea, options, theme, hiddenSeries);
  ganttLayoutCache = { options, dark: isDark, hidden: hiddenSeries, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, layout };
  return layout;
}
let sankeyLayoutCache = null;
function sankeyLayoutFor(plotArea, options, theme, hiddenSeries, isDark) {
  const c = sankeyLayoutCache;
  if (
    c && c.options === options && c.dark === isDark && c.hidden === hiddenSeries &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height
  ) {
    return c.layout;
  }
  const layout = computeSankeyLayout(plotArea, options, theme, hiddenSeries);
  sankeyLayoutCache = { options, dark: isDark, hidden: hiddenSeries, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, layout };
  return layout;
}
// 其余重布局图型的命中几何缓存：日历 / 矩形树图 / 旭日 / 箱线 / 韦恩 / 弦 / 弧长。
// 与甘特 / 桑基同一套键控口径（options 引用 + 明暗 + 隐藏集 + 绘图区），
// 悬浮期间复用，不再每次 pointermove 重建整棵布局（日历 365+ 格、树图递归切分、旭日/关系环形几何）
let calendarLayoutCache = null;
function calendarLayoutFor(plotArea, options, theme, isDark) {
  const c = calendarLayoutCache;
  if (c && c.options === options && c.dark === isDark &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height) {
    return c.layout;
  }
  const layout = computeCalendarLayout(plotArea, options, theme);
  calendarLayoutCache = { options, dark: isDark, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, layout };
  return layout;
}
let treemapRectsCache = null;
function treemapRectsFor(plotArea, options) {
  const c = treemapRectsCache;
  if (c && c.options === options &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height) {
    return c.rects;
  }
  const rects = squarifyTreemap(options.treemapData || [], plotArea.x, plotArea.y, plotArea.width, plotArea.height, 0, []);
  treemapRectsCache = { options, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, rects };
  return rects;
}
let sunburstGeoCache = null;
function sunburstGeoFor(plotArea, options, theme, isDark) {
  const c = sunburstGeoCache;
  if (c && c.options === options && c.dark === isDark &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height) {
    return c.geo;
  }
  const geo = computeSunburstGeometry(plotArea, options, theme, formatTooltipValue);
  sunburstGeoCache = { options, dark: isDark, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, geo };
  return geo;
}
let boxplotGeoCache = null;
function boxplotGeoFor(plotArea, options, theme, hiddenSeries, valueRange, isDark) {
  const c = boxplotGeoCache;
  if (c && c.options === options && c.dark === isDark && c.hidden === hiddenSeries &&
    c.min === valueRange.min && c.max === valueRange.max &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height) {
    return c.geo;
  }
  const geo = computeBoxplotGeometry(plotArea, options, theme, hiddenSeries, valueRange);
  boxplotGeoCache = { options, dark: isDark, hidden: hiddenSeries, min: valueRange.min, max: valueRange.max, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, geo };
  return geo;
}
let vennLayoutCache = null;
function vennLayoutFor(plotArea, options, theme, isDark) {
  const c = vennLayoutCache;
  if (c && c.options === options && c.dark === isDark &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height) {
    return c.layout;
  }
  const layout = computeVennLayout(plotArea, options, theme);
  vennLayoutCache = { options, dark: isDark, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, layout };
  return layout;
}
let chordLayoutCache = null;
function chordLayoutFor(plotArea, options, theme, hiddenSeries, isDark) {
  const c = chordLayoutCache;
  if (c && c.options === options && c.dark === isDark && c.hidden === hiddenSeries &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height) {
    return c.layout;
  }
  const layout = computeChordLayout(plotArea, options, theme, hiddenSeries);
  chordLayoutCache = { options, dark: isDark, hidden: hiddenSeries, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, layout };
  return layout;
}
let arcLayoutCache = null;
function arcLayoutFor(plotArea, options, theme, hiddenSeries, isDark) {
  const c = arcLayoutCache;
  if (c && c.options === options && c.dark === isDark && c.hidden === hiddenSeries &&
    c.px === plotArea.x && c.py === plotArea.y && c.pw === plotArea.width && c.ph === plotArea.height) {
    return c.layout;
  }
  const layout = computeArcLayout(plotArea, options, theme, hiddenSeries);
  arcLayoutCache = { options, dark: isDark, hidden: hiddenSeries, px: plotArea.x, py: plotArea.y, pw: plotArea.width, ph: plotArea.height, layout };
  return layout;
}
// 弧长图环形形态复用弦图布局：把 arcData 映射为 chordData 的临时 options 引用保持稳定，
// 否则每次悬浮新建对象会让 chord 布局缓存的引用键永远失效
let chordMappedCache = null;
function chordMappedOptionsFor(options) {
  if (chordMappedCache && chordMappedCache.source === options) return chordMappedCache.mapped;
  const mapped = { ...options, chordData: options.arcData, chordMode: "curve" };
  chordMappedCache = { source: options, mapped };
  return mapped;
}
// 命中 / 布局缓存统一失效：update 就地合并、setSpec 整体替换都不换 options 引用，
// 引用键缓存（padding / 图例命中区 / 甘特 / 桑基布局等）会继续服务旧数据，必须显式清空
function invalidateHitCaches() {
  cachedDataExtent = null;
  cachedPlotArea = null;
  cachedPadding = null;
  scatterHitCache = null;
  legendBoundsCache = null;
  ganttLayoutCache = null;
  sankeyLayoutCache = null;
  calendarLayoutCache = null;
  treemapRectsCache = null;
  sunburstGeoCache = null;
  boxplotGeoCache = null;
  vennLayoutCache = null;
  chordLayoutCache = null;
  arcLayoutCache = null;
  chordMappedCache = null;
  keyNavTargetsCache = null;
  keyNavIndex = -1;
  keyboardClientX = -1;
  keyboardClientY = -1;
  resetTimeAxisCache();
}
defineExpose({
  refresh: () => render(true),
  update(newOptions) {
    assignSpec(props.options, newOptions);
    invalidateHitCaches();
    specVersion.value++;
    debouncedRender(true);
  },
  toDataURL(type = "image/png", quality = 1) {
    return canvasRef.value?.toDataURL(type, quality) || "";
  },
  destroy() {
    if (destroyed) return;
    destroyed = true;
    resetTouchInteraction();
    // 清理面与 onUnmounted 保持一致：window 监听、连接组、全部 rAF/timer
    cleanupResizeObserver();
    cleanupDarkModeObserver();
    window.removeEventListener("pointerup", onWindowPointerUp);
    window.removeEventListener("keydown", handleEscapeKey);
    containerRef.value?.removeEventListener("wheel", handleWheel);
    if (unregisterConnector) {
      unregisterConnector();
      unregisterConnector = null;
    }
    stopAnimation();
    stopHoverAnimation();
    stopPieHoverAnimation();
    stopHoverAmountsAnimation();
    stopLegendTween();
    stopSeriesLegendTween();
    stopToolboxHoverAnimation();
    stopTweenAnimation();
    stopSceneTimer();
    stopFocusAnimation();
    if (tooltipRafId !== null) {
      cancelAnimationFrame(tooltipRafId);
      tooltipRafId = null;
    }
    if (renderTimer) {
      clearTimeout(renderTimer);
      renderTimer = null;
    }
    tooltipVisible.value = false;
    tooltipContent.value = "";
    hoveredToolbox.value = null;
    ariaLiveText.value = "";
    const canvas = canvasRef.value;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  },
  getCanvas() {
    return canvasRef.value;
  },
  toggleSeries(name) {
    const newSet = new Set(hiddenSeries.value);
    if (newSet.has(name)) {
      newSet.delete(name);
    } else {
      newSet.add(name);
    }
    applyHiddenToggle(newSet);
  },
  getHiddenSeries() {
    return Array.from(hiddenSeries.value);
  },
  // @since v0.1 — 手动触发尺寸更新
  resize() {
    lastWidth = 0;
    lastHeight = 0;
    debouncedRender(false);
  },
  // @since v0.1 — 高亮某个系列（通过给该系列添加特殊样式）
  highlightSeries(name) {
    const opt = props.options;
    const series = opt.series;
    // 仅系列驱动图型支持：无 series 的图型（饼族/漏斗等）安全返回；空名/未命中不隐藏任何系列
    if (!Array.isArray(series) || series.length === 0) return;
    if (!name || !series.some((s) => s.name === name)) return;
    const newSet = /* @__PURE__ */ new Set();
    series.forEach((s) => {
      if (s.name !== name) newSet.add(s.name);
    });
    applyHiddenToggle(newSet);
  },
  // @since v0.1 — 清除系列高亮
  clearHighlight() {
    applyHiddenToggle(/* @__PURE__ */ new Set());
  },
  // @since v0.1 — 获取数据极值
  getDataExtent() {
    if (cachedDataExtent) return cachedDataExtent;
    const opt = props.options;
    let min = Infinity;
    let max = -Infinity;
    const consider = (v) => {
      if (v < min) min = v;
      if (v > max) max = v;
    };
    if (opt.series) {
      opt.series.forEach((s) => (s.data || []).forEach((v) => !isMissingValue(v) && consider(v)));
    }
    if (opt.scatterData) {
      opt.scatterData.forEach((p) => consider(p.y));
    }
    if (opt.candleData) {
      opt.candleData.forEach((c) => {
        consider(c.high);
        consider(c.low);
      });
    }
    if (min === Infinity) {
      min = 0;
      max = 0;
    }
    cachedDataExtent = { min, max };
    return cachedDataExtent;
  },
  // @since v0.1 — 获取实际绘图区域（基于当前 canvas 尺寸与 padding）
  getPlotArea() {
    if (cachedPlotArea) return cachedPlotArea;
    const canvas = canvasRef.value;
    if (!canvas) return { x: 0, y: 0, width: 0, height: 0 };
    const width = canvas.width / dpr.value;
    const height = canvas.height / dpr.value;
    const padding = paddingFor(effectiveOptions.value, width);
    cachedPlotArea = {
      x: padding.left,
      y: padding.top,
      width: width - padding.left - padding.right,
      height: height - padding.top - padding.bottom
    };
    return cachedPlotArea;
  },
  // @since v0.1 — 运行时切换主题
  setTheme(theme) {
    props.options.theme = { ...props.options.theme, ...theme };
    specVersion.value++;
    redraw();
  },
  // @since v0.1 — 导出真 SVG（录制渲染指令重放，非 PNG 嵌入）
  exportSVG(options = {}) {
    const canvas = canvasRef.value;
    if (!canvas) return "";
    const { backgroundColor, includeLegend = true } = options;
    const isDark = document.documentElement.classList.contains("dark");
    const bg = backgroundColor || getTheme(isDark, props.options.theme).backgroundColor;
    const width = options.width || canvas.width / dpr.value;
    const height = options.height || canvas.height / dpr.value;
    try {
      const real = canvas.getContext("2d");
      const recorder = createSvgRecorder(real);
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = Math.round(width);
      exportCanvas.height = Math.round(height);
      const exportOptions = includeLegend ? effectiveOptions.value : { ...effectiveOptions.value, legend: { ...effectiveOptions.value.legend, show: false } };
      renderChart(exportCanvas, {
        ...buildRenderParams(1, exportOptions),
        ctx: recorder.ctx,
        dpr: 1,
        hoverIndex: -1,
        mouseX: -1,
        mouseY: -1,
        showCrosshair: false,
        // 导出数据已是缩放切片后的内容：满窗口滑块与内容不符，剔除不导
        zoomRange: undefined,
        brushRect: null,
        hoveredToolbox: null,
        focusSeries: null
      });
      return recorder.toSvg(Math.round(width), Math.round(height), bg);
    } catch (err) {
      handleRenderError(err);
      return "";
    }
  },
  // @since v0.1 — 获取当前 options
  getOption() {
    return props.options;
  },
  // 获取当前 Spec 的深拷贝（可安全存储 / diff / 回传 setSpec；函数字段按引用保留）
  getSpec() {
    return cloneSpec(props.options);
  },
  // 整体替换 Spec：清掉旧键与交互状态后重绘（区别于 update 的增量合并）
  setSpec(spec) {
    if (spec === null || typeof spec !== "object") return;
    const next = cloneSpec(spec);
    Object.keys(props.options).forEach((k) => delete props.options[k]);
    assignSpec(props.options, next);
    hiddenSeries.value = new Set();
    focusSeries.value = null;
    snapFocusDim(emphasisSeriesName.value);
    pieHoverTween.reset();
    hoverTween.reset();
    stopLegendTween();
    stopSeriesLegendTween();
    toolboxHoverTween.reset();
    pieHoverAmounts = new Map();
    hoverAmounts = new Map();
    toolboxHoverAmounts = new Map();
    legendPieKey = null;
    brushRect.value = null;
    hoverIndex = -1;
    mouseX = -1;
    mouseY = -1;
    stopSceneTimer();
    sceneIndex.value = 0;
    sceneAnimOverride = null;
    const zoom = getDataZoomConfig(next);
    zoomRange.value = { start: zoom?.start ?? 0, end: zoom?.end ?? 100 };
    lastZoomKey = zoom ? JSON.stringify({ e: zoom.enabled, s: zoom.start, e2: zoom.end, p: zoom.position, h: zoom.height }) : "";
    invalidateHitCaches();
    // options 可能是非响应式普通对象（computed 无依赖会永久缓存旧值）：
    // 版本号失效 + 显式重绘双兜底
    specVersion.value++;
    debouncedRender(true);
  },
  // ─── scenes 编排 ───
  nextScene() {
    applyScene(sceneIndex.value + 1);
  },
  prevScene() {
    applyScene(sceneIndex.value - 1);
  },
  gotoScene(i) {
    applyScene(i);
  },
  getSceneIndex() {
    return sceneIndex.value;
  },
  // 当前实际生效的 Spec（含缩放切片与场景补丁；剔除 __ 内部键）
  getEffectiveSpec() {
    const spec = cloneSpec(effectiveOptions.value);
    Object.keys(spec).forEach((k) => {
      if (k.startsWith("__")) delete spec[k];
    });
    return spec;
  },
  // @since v0.1 — data zoom 范围
  setDataZoomRange(start, end) {
    if (!isZoomEnabled()) {
      console.warn("[EvChart] setDataZoomRange: dataZoom is not enabled");
      return;
    }
    setZoomRange({ start, end });
  },
  getDataZoomRange() {
    if (!isZoomEnabled()) return null;
    return { ...zoomRange.value };
  }
});

</script>

<style scoped>
.ev-chart {
  position: relative;
  /* 容器不带边框：是否加框、加多粗由宿主决定，图表只负责内容；
     圆角裁剪下沉到 canvas 与浮层自身（border-radius: inherit） */
  overflow: visible;
  border-radius: 8px;
  background: var(--ev-bg-color, #ffffff);
}

/* 键盘可达（DESIGN §13.7 期 1）：画布可聚焦，焦点环贴内缘不裁切。
   aria-live 区在画布（role=img）之外，读屏软件才可能播报其内容 */
.ev-chart__canvas:focus-visible {
  outline: 2px solid var(--ev-color-primary, #175dff);
  outline-offset: -2px;
}

/* 关键：canvas 必须能接收鼠标事件 */
.ev-chart__canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: block;
  border-radius: inherit;
  /* 触摸：纵向留给页面滚动，横向拖拽由图表接管（dataZoom 平移） */
  touch-action: pan-y;
}

/* HTML 覆盖层：只在内容层，不与 canvas 抢交互（子元素可自行 pointer-events:auto），
   也不压过 tooltip（z-index 100） */
.ev-chart__overlay {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  border-radius: inherit;
}

.ev-chart__tooltip {
  position: absolute;
  pointer-events: none;
  z-index: 100;
  padding: 9px 12px;
  background: var(--ev-bg-color-overlay, #ffffff);
  border: 1px solid var(--ev-border-color, #e2e8f0);
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.12);
  font-size: 13px;
  line-height: 1.6;
  white-space: nowrap;
  /* 定位由 left/top 精确计算（含水平 clamp 与垂直翻转） */
  /* 位置变化平滑过渡：鼠标停下后 tooltip 滑过去，而非实时紧跟（时长曲线见 interactions.js） */
  cursor: default;
  transition: var(--ev-tooltip-pos-transition);
  will-change: left, top;
}

/* tooltip 淡入淡出（仅 opacity，位置由 left/top transition 负责） */
.ev-chart-tooltip-enter-active,
.ev-chart-tooltip-leave-active {
  transition: var(--ev-tooltip-fade-transition);
}

/* 进入期间禁用位置 transition，避免首次出现时从旧位置滑入 */
.ev-chart-tooltip-enter-active {
  transition:
    var(--ev-tooltip-fade-transition),
    left 0s,
    top 0s;
}

.ev-chart-tooltip-enter-from,
.ev-chart-tooltip-leave-to {
  opacity: 0;
}

/* v-html 注入的内容不带 scoped 属性，需用 :deep() 穿透 */
:deep(.ev-chart__tooltip-title) {
  color: var(--ev-text-color-secondary, #6b7280);
  font-size: 12px;
  margin-bottom: 6px;
  font-weight: 500;
}

:deep(.ev-chart__tooltip-item) {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 0;
}

:deep(.ev-chart__tooltip-dot) {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-block;
}

:deep(.ev-chart__tooltip-name) {
  color: var(--ev-text-color-primary, #111827);
}

:deep(.ev-chart__tooltip-value) {
  color: var(--ev-text-color-primary, #111827);
  font-weight: 600;
  margin-left: auto;
  padding-left: 12px;
  font-variant-numeric: tabular-nums;
}
:deep(.ev-chart__tooltip-extra) {
  margin-left: 6px;
  font-weight: 400;
  color: var(--ev-text-color-secondary, #6b7280);
}

/* ══════ 空数据占位 ══════ */
.ev-chart__empty {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--ev-text-color-secondary, #9ca3af);
  font-size: 13px;
  gap: 14px;
  user-select: none;
}

.ev-chart__empty-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 16px;
  background: var(--ev-fill-color-light, #f5f7fa);
}

.ev-chart__empty-img {
  width: 32px;
  height: 32px;
  opacity: 0.4;
}

.ev-chart__empty-text {
  letter-spacing: 0.04em;
  font-weight: 500;
  font-size: 13px;
}

/* ══════ 加载中骨架 ══════ */
.ev-chart__loading {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ev-bg-color, #ffffff);
}

.ev-chart__loading-bars {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  height: 60px;
}

.ev-chart__loading-bar {
  width: 10px;
  height: 40px;
  border-radius: 4px;
  background: var(--ev-border-color, #e2e8f0);
  animation: ev-chart-shimmer 1.2s ease-in-out infinite;
}

@keyframes ev-chart-shimmer {
  0%,
  100% {
    transform: scaleY(0.4);
    opacity: 0.5;
  }
  50% {
    transform: scaleY(1);
    opacity: 1;
  }
}

/* ══════ 错误边界 ══════ */
.ev-chart__error {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--ev-text-color-danger, #dc2626);
  background: var(--ev-bg-color, #ffffff);
  gap: 8px;
  padding: 20px;
  text-align: center;
}

.ev-chart__error-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
}

.ev-chart__error-text {
  font-size: 12px;
  line-height: 1.5;
  max-width: 80%;
  word-break: break-word;
}

/* ══════ 进入/离开淡入淡出 ══════ */
.ev-chart-fade-enter-active,
.ev-chart-fade-leave-active {
  transition: opacity 0.2s ease;
}

.ev-chart-fade-enter-from,
.ev-chart-fade-leave-to {
  opacity: 0;
}

/* ══════ 无障碍：sr-only ══════ */
.ev-chart__sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
<style>
html.dark .ev-chart__tooltip {
  background: var(--ev-bg-color-overlay, #1f2937);
  border-color: var(--ev-border-color-dark, #374151);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  color: var(--ev-text-color-primary, #f3f4f6);
}

html.dark .ev-chart__loading {
  background: var(--ev-bg-color, #111827);
}

html.dark .ev-chart__loading-bar {
  background: var(--ev-border-color-dark, #374151);
}

html.dark .ev-chart__empty {
  color: var(--ev-text-color-secondary, #6b7280);
}

html.dark .ev-chart__empty-icon-wrap {
  background: var(--ev-fill-color-dark, #1f2937);
}

html.dark .ev-chart__error {
  background: var(--ev-bg-color, #111827);
  color: var(--ev-color-danger-light-3, #f87171);
}
</style>
