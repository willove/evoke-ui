<template>
  <div class="case-structure">
    <header class="case-structure__header">
      <div>
        <h3 class="case-structure__title">组织结构与集合关系</h3>
        <div class="case-structure__sub">成本树图 · 组织旭日 · 渠道集合重叠 · 跨端协作弦图</div>
      </div>
      <span class="case-structure__tag">树图 squarify 面积 + 白字描边 + 交集避让</span>
    </header>

    <div class="case-structure__grid">
      <EvChart :options="treemapOptions" :height="280" />
      <EvChart :options="sunburstOptions" :height="280" />
      <EvChart :options="vennOptions" :height="300" />
      <EvChart :options="chordOptions" :height="300" />
    </div>

    <div class="case-structure__notes">
      <p><b>矩形树图</b>：squarify 沿短边成行铺开，同级大块尽量接近正方形；叶块放不下完整标签时省略号截断，数值行完整放得下才绘制，完整层级路径看悬浮提示。</p>
      <p><b>旭日图</b>：与树图同源，换成 <code>sunburstData</code> 即为环层表达；层厚决定标签可用宽度，长名称不挤成半个字。</p>
      <p><b>韦恩图</b>：按 √value 等面积映射，圆距按交集值反解并整体撑满绘图区；三集合交集值优先保留，集合标签避让已占位置，放不下即不画，避免文字重叠。</p>
      <p><b>弦图</b>：连接带继承源节点色，节点与连线一一对应；悬浮节点高亮相连关系，读协作密度不用追色。</p>
    </div>
  </div>
</template>

<script setup>
import { EvChart } from '@wil-works/evoke-charts'

const treemapOptions = {
  type: 'treemap',
  title: '年度成本结构拆解（万元）',
  treemapData: [
    {
      name: '人力',
      children: [
        { name: '平台研发', value: 420 },
        { name: '业务研发', value: 260 },
        { name: '运营与客服', value: 180 },
      ],
    },
    {
      name: '市场',
      children: [
        { name: '投放', value: 260 },
        { name: '活动', value: 120 },
        { name: '内容', value: 70 },
      ],
    },
    {
      name: '云资源',
      children: [
        { name: '计算', value: 150 },
        { name: '存储', value: 60 },
      ],
    },
  ],
}

const sunburstOptions = {
  type: 'sunburst',
  title: '组织投入层级（万元）',
  sunburstData: [
    {
      name: '平台研发',
      children: [
        { name: '基础架构', value: 86 },
        { name: '数据平台', value: 64 },
      ],
    },
    {
      name: '产品设计',
      children: [
        { name: '体验设计', value: 42 },
        { name: '用户研究', value: 28 },
      ],
    },
    {
      name: '市场增长',
      children: [
        { name: '品牌', value: 34 },
        { name: '渠道', value: 52 },
      ],
    },
  ],
}

const vennOptions = {
  type: 'venn',
  title: '渠道用户资产交叉（万人）',
  vennData: [
    { name: 'App', value: 120 },
    { name: '小程序', value: 96 },
    { name: '官网', value: 54 },
    { sets: ['App', '小程序'], value: 45 },
    { sets: ['App', '官网'], value: 22 },
    { sets: ['小程序', '官网'], value: 16 },
  ],
}

const chordOptions = {
  type: 'chord',
  title: '跨端渠道协作密度（次 / 季度）',
  chordData: {
    nodes: [{ name: 'App' }, { name: '小程序' }, { name: '官网' }, { name: '门店' }],
    links: [
      { source: 'App', target: '小程序', value: 28 },
      { source: '小程序', target: '官网', value: 12 },
      { source: '官网', target: '门店', value: 16 },
      { source: '门店', target: 'App', value: 20 },
      { source: 'App', target: '官网', value: 10 },
      { source: '小程序', target: '门店', value: 8 },
    ],
  },
}
</script>

<style scoped>
.case-structure {
  padding: 4px 0 0;
}
.case-structure :deep(.ev-chart) {
  background: transparent;
}
.case-structure__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}
.case-structure__title {
  margin: 0;
  font-size: 17px;
  color: var(--ev-text-color-primary);
}
.case-structure__sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--ev-text-color-secondary);
}
.case-structure__tag {
  font-size: 11px;
  color: var(--ev-text-color-tertiary);
  font-family: var(--ev-font-family-code, monospace);
}
.case-structure__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 8px;
}
.case-structure__notes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 10px 20px;
  margin-top: 14px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--ev-text-color-secondary);
}
.case-structure__notes p {
  margin: 0;
}
.case-structure__notes b {
  color: var(--ev-text-color-primary);
  font-weight: 600;
}
</style>
