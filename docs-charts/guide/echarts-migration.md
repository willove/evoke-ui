---
title: 从 ECharts 迁移
---
# 从 ECharts 迁移

对象式声明与 ECharts 相近，多数图改个引入就能画。下表第二列全部是本库真实键名，均可查 API 参考与对应图型页。

## 引入

```js
import { createApp } from 'vue'
import EvokeCharts from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'

app.use(EvokeCharts) // 全局注册 <ev-chart>
```

## 写法对照

| ECharts | 本库 |
| --- | --- |
| `option` 对象 | `options` prop，对象式声明直接换名 |
| 类目轴 + `series[].data` 对齐 | `labels` 数组 + `series[].data`，按下标对齐；时间轴用 `xAxis.type: 'time'` |
| `series[].type` | 顶层 `type` 指定图型；组合形态用 `type: 'mixed'` + 每系列 `chartType: 'bar' / 'line'` |
| `dataset` | `labels + series`，列式传入 |
| `grid` | `padding` 控制留白 |
| `markLine` | `markLines: [{ y, label, style: 'dashed' }]`，标注文本自动附刻度值 |
| `dataZoom` | `dataZoom`，`enabled / start / end` 同名 |
| `tooltip` / `legend` | 同名对象；`tooltip.trigger: 'hover' / 'click'`，`legend.position` 四向 |
| 双 y 轴 | 每系列 `yAxis: 'left' / 'right'`，右轴样式走 `yAxisRight` |
| `emphasis` | `emphasis: { series: '系列名', dimOthers: true }`，开发模式校验系列名存在 |
| 颜色 | 内置色系 `palette` 一键固定，或走主题令牌跟随宿主换肤 |

## TypeScript

包自带类型声明：`options.type` 是全部图型的字面量联合，写错图型名编译期报错；`EvChartOptions` 可直接标注配置对象。

开发模式（dev）下错键名在控制台告警并给近似建议（如 `seriez` → 提示「是否想写 series」）；生产构建零告警开销。

## 边界

本库 Canvas 自绘（非 SVG，无 WebGL）。ECharts 的 custom series 拼装不映射，组合形态走 `mixed`；跨图联动用 `connectGroup`，框选缩放形态见[交互与联动](/chart/interaction)。

## 相关

- [安装与引入](/guide/install)
- [API 参考](/chart/api)
