# 小提琴图

看每组样本的**分布形状**：外形宽窄反映密度高低，内嵌箱线标注中位数与四分位。每个类目一组样本（`violinData`），密度与箱线由库自动计算。

<DemoBlock>
  <ev-chart
    :options="{
      type: 'violin',
      title: '响应时间分布',
      violinData: [
        { label: '早班', values: [120, 130, 118, 125, 140, 122, 135, 128, 119, 132, 126, 131] },
        { label: '晚班', values: [180, 195, 170, 205, 188, 175, 210, 192, 178, 200, 195, 182] },
        { label: '夜班', values: [90, 100, 95, 105, 88, 112, 98, 102, 96, 108] }
      ]
    }"
    :height="300"
  />
</DemoBlock>

样本较少时只画箱线不画密度外形：

<DemoBlock>
  <ev-chart
    :options="{
      type: 'violin',
      title: '版本发布耗时',
      violinData: [
        { label: 'v1.0', values: [3, 5, 4, 6, 2, 7, 5, 4] },
        { label: 'v1.1', values: [4, 2] },
        { label: 'v1.2', values: [5, 7, 6, 8, 9, 6, 7] }
      ]
    }"
    :height="260"
  />
</DemoBlock>

## 数据要点

- 密度由库自动计算（高斯核估计），带宽缺省 `1.06 × 标准差 × n^(−1/5)`；
- 样本少于 3 个或标准差为 0 时只画箱线；
- 悬浮给出样本数、中位数、均值、Q1、Q3；
- 不做离群点、分组并排、横向形态。

## 相关

- 看名次而不是分布：[排名变化图](/chart/bump)
- 看构成而不是分布：[河流图](/chart/streamgraph)
