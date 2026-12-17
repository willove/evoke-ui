/**
 * 图表配方固定数据夹具（仅 harness 使用）。
 *
 * 与产品配方分离，避免发布包携带测试数据；键为配方 id，值为传给对应骨架的 props。
 * 数据形态遵循各配方 dataShape，时间、数值全部固定，不依赖当前时间或网络。
 */
export const chartFixtures = {
  'trend-panel': {
    title: '营收趋势（万元）',
    subtitle: '近 6 个月',
    labels: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '营收', data: [120, 150, 138, 178, 196, 220] },
      { name: '目标', data: [100, 130, 150, 170, 190, 210] },
    ],
  },
  'comparison-panel': {
    title: '区域渠道对比（万元）',
    categories: ['华东', '华南', '华北', '西南'],
    series: [
      { name: '线上', data: [320, 280, 210, 150] },
      { name: '门店', data: [180, 220, 160, 110] },
    ],
  },
  'composition-panel': {
    title: '收入构成（%）',
    labels: ['会员费', '交易服务', '增值服务', '广告'],
    series: [{ name: '收入构成', data: [52, 28, 14, 6] }],
  },
  'bump-panel': {
    title: '季度排名变化',
    labels: ['一季度', '二季度', '三季度', '四季度'],
    series: [
      { name: '产品A', data: [3, 2, 1, 1] },
      { name: '产品B', data: [2, 1, 3, 2] },
      { name: '产品C', data: [1, 3, 2, 3] },
    ],
  },
  'waterfall-panel': {
    title: '收入增减拆解（万元）',
    labels: ['期初', '新签', '续费', '流失', '期末'],
    series: [{ name: '收入变动', data: [100, 30, 25, -18, 137] }],
  },
  'relation-panel': {
    title: '用户转化流向',
    nodes: [{ name: '访问' }, { name: '注册' }, { name: '付费' }, { name: '流失' }],
    links: [
      { source: '访问', target: '注册', value: 800 },
      { source: '访问', target: '流失', value: 200 },
      { source: '注册', target: '付费', value: 260 },
    ],
  },
  'distribution-panel': {
    title: '区域客单价分布（元）',
    groups: [
      { label: '华东', values: [12, 18, 25, 31, 40, 52] },
      { label: '华南', values: [8, 15, 22, 28, 35, 44] },
      { label: '华北', values: [10, 16, 21, 27, 33] },
    ],
  },
  'funnel-panel': {
    title: '新用户转化漏斗',
    stages: [
      { label: '访问', value: 1000 },
      { label: '注册', value: 620 },
      { label: '试用', value: 340 },
      { label: '付费', value: 180 },
    ],
  },
  'gantt-panel': {
    title: '版本排期甘特',
    today: '2026-12-10',
    tasks: [
      { name: '需求评审', start: '2026-12-01', end: '2026-12-05', progress: 1 },
      { name: '开发', start: '2026-12-03', end: '2026-12-14', progress: 0.6 },
      { name: '测试', start: '2026-12-12', end: '2026-12-18', progress: 0.2 },
    ],
  },
  'heatmap-panel': {
    title: '时段活跃热力',
    points: [
      { x: '周一', y: '上午', value: 5 },
      { x: '周一', y: '下午', value: 8 },
      { x: '周二', y: '上午', value: 6 },
      { x: '周二', y: '下午', value: 9 },
      { x: '周三', y: '上午', value: 4 },
      { x: '周三', y: '下午', value: 7 },
    ],
  },
  'calendar-heatmap-panel': {
    title: '每日提交记录',
    days: [
      { date: '2026-12-01', value: 3 },
      { date: '2026-12-02', value: 7 },
      { date: '2026-12-03', value: 5 },
      { date: '2026-12-04', value: 9 },
      { date: '2026-12-05', value: 4 },
      { date: '2026-12-06', value: 8 },
      { date: '2026-12-07', value: 6 },
    ],
  },
  'hierarchy-panel': {
    title: '投入构成',
    treeData: [
      { name: '产品', children: [{ name: '研发', value: 420 }, { name: '设计', value: 180 }] },
      { name: '运营', children: [{ name: '市场', value: 260 }, { name: '内容', value: 140 }] },
    ],
  },
  'histogram-panel': {
    title: '接口响应耗时分布',
    measureLabel: '响应耗时（ms）',
    samples: [12, 14, 15, 18, 19, 21, 22, 23, 25, 27, 29, 31, 33, 35, 38, 42],
  },
  'kpi-status-panel': {
    title: '季度营收达成',
    metrics: [{ name: '季度营收', value: 680, max: 1000, unit: '万元' }],
  },
  'mixed-panel': {
    title: '营收与增长',
    labels: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '营收', data: [120, 150, 138, 178, 196, 220], chartType: 'bar' },
      { name: '增长率', data: [8, 12, 9, 15, 11, 14], chartType: 'line', yAxis: 'right' },
    ],
  },
  'scatter-matrix-panel': {
    title: '房源指标矩阵',
    fields: ['面积', '总价', '单价'],
    rows: [
      { label: '房源A', 面积: 58, 总价: 305, 单价: 5.3 },
      { label: '房源B', 面积: 76, 总价: 420, 单价: 5.5 },
      { label: '房源C', 面积: 92, 总价: 540, 单价: 5.9 },
      { label: '房源D', 面积: 110, 总价: 690, 单价: 6.3 },
    ],
  },
  'scatter-panel': {
    title: '投放消耗与转化',
    points: [
      { x: 12, y: 32, label: '计划A', group: '搜索' },
      { x: 30, y: 58, label: '计划B', group: '搜索' },
      { x: 55, y: 71, label: '计划C', group: '信息流' },
      { x: 78, y: 44, label: '计划D', group: '信息流' },
    ],
  },
  'venn-panel': {
    title: '会员与社群重叠',
    items: [
      { name: '会员', value: 86 },
      { name: '社群', value: 62 },
      { sets: ['会员', '社群'], value: 28 },
    ],
  },
}
