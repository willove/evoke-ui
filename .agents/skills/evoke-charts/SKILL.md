---
name: evoke-charts
description: 用 @wil-works/evoke-charts 写图表时的速查契约：引入注册、options 骨架、32 图型清单、三维/AI 子入口、调色与主题。要求"用 evoke-charts 画图/改图/排查图表问题"时使用。
---

# evoke-charts 图表速查

Vue3 图表库，Canvas 自绘、零第三方运行时依赖。ECharts 风格 options 式声明：
`<EvChart :options="{ type, labels, series }" />`。

## 引入

```js
import { createApp } from 'vue'
import EvokeCharts from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'
```

```js
app.use(EvokeCharts) // 全局 <ev-chart>；按需: import { EvChart } from '@wil-works/evoke-charts'
```

## options 骨架

```js
{
  type: 'bar' | 'line' | ...（32 图型字面量联合，TS 直接补全），
  labels: ['类目...'],
  series: [{ name, data }],
  tooltip: { show, trigger: 'hover'/'click' },
  legend: { show, position: 'top/bottom/left/right' },
  animation: { enabled, duration, easing, stagger },
}
```

## 图型选型与配方闭环

- 选型先读 `packages/evoke-charts/contracts/selection.json`（按数据形态与阅读任务分组的选项顺序）与 `chart-types.json`（32 图型 when / avoid / alternatives），不要凭习惯默认折线或饼图
- 图卡/页面任务走 CLI：`node tools/agent/cli.mjs recipes list --intent "趋势 看板"` → `plan --recipe trend-panel --task task.json --out plan.json`（content 写 `chartType` 与 `chartRationale`）→ `verify --plan plan.json` → `scaffold --plan plan.json --out <页面.vue>` → 只填 `@fill` → `verify <页面.vue> --plan plan.json --json` 直到 `ok:true`
- 禁止从空白页自由拼图表卡片、写死色值或绕过 `EvChart` 手绘

## 图型清单

折线/面积/迷你趋势/河流；柱/堆叠柱/条形/瀑布；饼/环/玫瑰/漏斗；排名变化/仪表盘/子弹图；
小提琴/散点/散点矩阵/直方图/热力/日历热力/箱线/K 线/韦恩；矩形树/旭日/雷达；
桑基/弦/弧长连接；混合双轴/甘特/交互联动。三维独立入口：柱/折线/散点/曲面/饼环/漏斗（@wil-works/evoke-charts/3d）。

## 调色与主题

- `options.palette` 一键固定内置色系（生效后不读令牌）；默认读宿主 `--ev-color-*` 令牌跟随换肤
- 开发模式自带纠错：未知字段/错系列名 console.warn 并给近似建议

## 深文档入口

- 全量 API：https://evoke-charts.wil-works.com/chart/api
- llms.txt：https://evoke-charts.wil-works.com/llms.txt
- 图型页配方：https://evoke-charts.wil-works.com/chart/line 等
- MCP 十工具（search/components/chart-catalog 等）走 evoke-mcp
