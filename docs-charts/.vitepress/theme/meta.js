/**
 * 站点目录 — 侧边栏 / 站内搜索共用
 */
export const GUIDE_NAV = [
  {
    name: '指南',
    key: 'guide',
    components: [
      { name: '安装与引入', zh: '', path: '/guide/install' },
      { name: '主题接入', zh: '', path: '/guide/theme' },
      { name: '主题配色', zh: '', path: '/guide/palette' },
      { name: 'AI 生成', zh: '', path: '/guide/ai' },
      { name: '设计规范', zh: '', path: '/guide/design' },
      { name: '内嵌于组件库', zh: 'eb-chart', path: '/guide/integration' },
      { name: '更新记录', zh: '', path: '/guide/changelog' },
    ],
  },
]

/** 图表分区导航 — 侧栏在 /chart 路由下展示（按图表类型细分，参考 G2 风格） */
export const CHART_NAV = [
  {
    name: '图表',
    key: 'chart-basics',
    components: [
      { name: '总览与快速上手', zh: '', path: '/chart' },
      { name: 'API 参考', zh: '', path: '/chart/api' },
    ],
  },
  {
    name: '折线与面积',
    key: 'chart-line',
    components: [
      { name: '河流图', zh: 'streamgraph', path: '/chart/streamgraph' },
      { name: '折线图', zh: 'line', path: '/chart/line' },
      { name: '面积图', zh: 'area', path: '/chart/area' },
      { name: '迷你趋势图', zh: 'sparkline', path: '/chart/sparkline' },
    ],
  },
  {
    name: '柱状与条形',
    key: 'chart-bar',
    components: [
      { name: '柱状图', zh: 'bar', path: '/chart/bar' },
      { name: '堆叠柱状图', zh: 'stacked-bar', path: '/chart/stacked-bar' },
      { name: '条形图', zh: 'horizontal-bar', path: '/chart/horizontal-bar' },
      { name: '瀑布图', zh: 'waterfall', path: '/chart/waterfall' },
    ],
  },
  {
    name: '占比与转化',
    key: 'chart-pie',
    components: [
      { name: '饼图', zh: 'pie', path: '/chart/pie' },
      { name: '环形图', zh: 'doughnut', path: '/chart/doughnut' },
      { name: '玫瑰图', zh: 'rose', path: '/chart/rose' },
      { name: '漏斗图', zh: 'funnel', path: '/chart/funnel' },
    ],
  },
  {
    name: '指标与目标',
    key: 'chart-kpi',
    components: [
      { name: '排名变化图', zh: 'bump', path: '/chart/bump' },
      { name: '仪表盘', zh: 'gauge', path: '/chart/gauge' },
      { name: '子弹图', zh: 'bullet', path: '/chart/bullet' },
    ],
  },
  {
    name: '分布与关系',
    key: 'chart-distribution',
    components: [
      { name: '小提琴图', zh: 'violin', path: '/chart/violin' },
      { name: '散点图', zh: 'scatter', path: '/chart/scatter' },
      { name: '直方图', zh: 'bin', path: '/chart/bin' },
      { name: '热力图', zh: 'heatmap', path: '/chart/heatmap' },
      { name: '箱线图', zh: 'boxplot', path: '/chart/boxplot' },
      { name: 'K 线图', zh: 'candle', path: '/chart/candle' },
      { name: '韦恩图', zh: 'venn', path: '/chart/venn' },
    ],
  },
  {
    name: '层级与多维',
    key: 'chart-hierarchy',
    components: [
      { name: '矩形树图', zh: 'treemap', path: '/chart/treemap' },
      { name: '旭日图', zh: 'sunburst', path: '/chart/sunburst' },
      { name: '雷达图', zh: 'radar', path: '/chart/radar' },
    ],
  },
  {
    name: '关系与流动',
    key: 'chart-relation',
    components: [
      { name: '桑基图', zh: 'sankey', path: '/chart/sankey' },
      { name: '弦图', zh: 'chord', path: '/chart/chord' },
      { name: '弧长连接图', zh: 'arc', path: '/chart/arc' },
    ],
  },
  {
    name: '组合与进阶',
    key: 'chart-advanced',
    components: [
      { name: '混合图 · 双轴', zh: 'mixed', path: '/chart/mixed' },
      { name: '甘特图', zh: 'gantt', path: '/chart/gantt' },
      { name: '交互与联动', zh: '', path: '/chart/interaction' },
    ],
  },
]

/** 案例分区导航 — 侧栏在 /examples 路由下展示 */
export const EXAMPLES_NAV = [
  {
    name: '案例',
    key: 'examples',
    components: [
      { name: '看板配方', zh: '', path: '/examples/widgets' },
      { name: '案例总览', zh: '', path: '/examples/' },
      { name: '运营数据看板', zh: '', path: '/examples/dashboard' },
      { name: '服务器指标监控', zh: '', path: '/examples/monitor' },
      { name: '报表嵌入', zh: '', path: '/examples/report' },
      { name: '财务月度结算', zh: '', path: '/examples/finance' },
      { name: '基金持仓体检', zh: '', path: '/examples/fund' },
      { name: '人力资源年度盘点', zh: '', path: '/examples/hr' },
      { name: '交付效能看板', zh: '', path: '/examples/delivery' },
      { name: '核心链路 SLO 看板', zh: '', path: '/examples/slo' },
      { name: '小学数学 · 统计表转统计图', zh: '', path: '/examples/classroom' },
    ],
  },
]

/** 三维篇章导航 — 侧栏在 /3d 路由下展示 */
export const THREED_NAV = [
  {
    name: '三维',
    key: '3d-basics',
    components: [
      { name: '三维总览与选型', zh: '', path: '/3d/' },
      { name: '安装与引入', zh: '', path: '/3d/install' },
      { name: '相机与交互', zh: '', path: '/3d/camera' },
      { name: '主题接入', zh: '', path: '/3d/theme' },
      { name: '设计规范', zh: '', path: '/3d/design' },
    ],
  },
  {
    name: '三维图型',
    key: '3d-charts',
    components: [
      { name: '三维柱状图', zh: 'bar3d', path: '/3d/bar3d' },
      { name: '三维折线图', zh: 'line3d', path: '/3d/line3d' },
      { name: '三维散点图', zh: 'scatter3d', path: '/3d/scatter3d' },
      { name: '三维曲面图', zh: 'surface3d', path: '/3d/surface3d' },
      { name: '三维饼图 / 环形图', zh: 'pie3d', path: '/3d/pie3d' },
      { name: '三维漏斗', zh: 'funnel3d', path: '/3d/funnel3d' },
      { name: 'API 参考', zh: '', path: '/3d/api' },
    ],
  },
]

/** NG 档篇章导航 — 侧栏在 /ng 路由下展示 */
export const NG_NAV = [
  {
    name: 'NG',
    key: 'ng-basics',
    components: [
      { name: 'NG 档总览', zh: '', path: '/ng/' },
    ],
  },
  {
    name: '规划文档',
    key: 'ng-docs',
    components: [
      { name: '需求', zh: '', path: '/ng/requirements' },
      { name: '设计', zh: '', path: '/ng/design' },
      { name: '迁移计划', zh: '', path: '/ng/migration' },
    ],
  },
]

/** 扁平指南清单（搜索用） */
export const ALL_GUIDE_PAGES = GUIDE_NAV.flatMap((c) =>
  c.components.map((comp) => ({ ...comp, category: '指南' })),
)

/** 扁平图表章节清单（搜索用） */
export const ALL_CHART_PAGES = CHART_NAV.flatMap((c) =>
  c.components.map((comp) => ({ ...comp, category: '图表' })),
)

/** 扁平三维篇章清单（搜索用） */
export const ALL_THREED_PAGES = THREED_NAV.flatMap((c) =>
  c.components.map((comp) => ({ ...comp, category: '三维' })),
)

/** 扁平 NG 篇章清单（搜索用） */
export const ALL_NG_PAGES = NG_NAV.flatMap((c) =>
  c.components.map((comp) => ({ ...comp, category: 'NG' })),
)

/** 扁平案例清单（搜索用） */
export const ALL_EXAMPLES = EXAMPLES_NAV.flatMap((c) =>
  c.components
    .filter((comp) => comp.path !== '/examples/')
    .map((comp) => ({ ...comp, category: '案例' })),
)

/** 主题色与品牌 */
export const BRAND = {
  name: 'Evoke Charts',
  primary: '#175DFF',
  version: '0.7.0',
}
