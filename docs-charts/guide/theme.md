# 主题接入

图表的颜色在渲染时从宿主页面的 `--ev-*` 令牌取值（`document.documentElement` 上读取）。改这些令牌就是改图表主题，不需要给图表传任何颜色配置。

<DemoBlock>
  <ev-chart
    :options="{
      type: 'doughnut',
      title: '令牌取色演示',
      pieData: [
        { name: '直达', value: 335 },
        { name: '营销', value: 254 },
        { name: '搜索', value: 210 },
      ],
      legend: { show: true },
    }"
    :height="240"
  />
</DemoBlock>

## 令牌清单

图表按槽位读取以下令牌，未定义的槽位逐槽回落到内置成套色板：

| 令牌组 | 令牌 | 用途 |
| --- | --- | --- |
| 系列色 | `--ev-color-series-1` … `--ev-color-series-8` | 数据系列专用色板（与状态语义色解耦；槽 1 未定义时回读 `--ev-color-primary`） |
| 表面 | `--ev-bg-color`、`--ev-bg-color-overlay` | 画布底、浮层底 |
| 文字 | `--ev-text-color-primary` / `-secondary` / `-danger` | 标题、轴标签、图例文字 |
| 边线 | `--ev-border-color` / `-light` / `-dark` | 轴线、网格线 |
| 填充 | `--ev-fill-color-light` / `-dark` | 背景 band、悬停带 |
| 主色 RGB | `--ev-color-primary-rgb` | 高亮、十字准线等需要透明度叠加的场景 |

宿主只需要定义用到的组；一个令牌都不定义时图表整体使用内置色板，开箱即可用。

## 暗色模式

暗色跟随约定：在 `html.dark` 选择器下重映射上述令牌。图表内部监听 `<html>` 的 `class` 变化，暗色类挂上时自动取新值重绘，本站顶栏的暗色开关就是这个机制——切换后所有演示图即时跟随。

与 evoke-ui 同用时，其主题系统已带 `html.dark` 令牌重映射，图表自动跟随，无需额外代码。

## 运行时换肤

宿主在运行时改令牌（暗色切换、换肤）后，图表在下一次绘制时取到新值。与 evoke-business-ui 同用时，其换肤流程会派发 `ev-theme-change` 事件，图表收到事件立即重绘；默认外观下系列色走 NG 绑定，改主色不改变系列色，换配色用 `palette`。

## 固定配色

不想跟随宿主主题时，`options.palette` 一键应用内置色系——应用后这张图的系列色不再读令牌，换肤、换主色都不影响。八套现代色系与一键试色见[主题配色](/guide/palette)。

## 挂件预设

看板挂件里的图有一套缺省观感（窄留白、少刻度、虚线网格、图例与进场动画关、底色透明），`ngWidgetOptions` 一次套上：

```js
import { ngWidgetOptions } from '@wil-works/evoke-charts'

const options = ngWidgetOptions({
  type: 'line',
  labels: ['周一', '周二', '周三'],
  series: [{ name: '成交额', data: [320, 356, 401] }],
})
```

预设只给缺省，逐字段仍可覆写；与 `palette` 可同用（挂件图固定色系见[主题配色](/guide/palette)）。真实组合效果见[看板配方](/examples/widgets)。

## 相关

- 令牌的完整清单与暗色示例值：evoke-ui 的 [主题与颜色](https://evoke-ui.wil-works.com/utils/theme-color)
- 组件库内的跟随约定：[内嵌于组件库](/guide/integration)
- 不想跟随主题：[主题配色](/guide/palette)

## 图表悬浮面板的宿主覆写

Evoke Business UI 1.0 默认外观下，tooltip 自动换成不描边、面板圆角与面板投影。只装图表库、要同样观感的宿主按钩子类 `ec-tooltip` 覆写：

```css
.ec-tooltip.ec-tooltip {
  border-color: transparent;
  border-radius: 8px;
  box-shadow: 0 16px 40px rgba(26, 22, 44, 0.14), 0 2px 8px rgba(26, 22, 44, 0.06);
}
html.dark .ec-tooltip.ec-tooltip {
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.32);
}
```
