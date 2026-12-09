# NG 档

图表在 Evoke Business UI 1.0 默认外观下的取值：8 槽数据色、1 个网格色，明暗各一套。离开业务库时写 `palette: 'ng'` 即可。

> 规划中，尚未发布，目标版本 1.0.0。要做什么见[需求](/ng/requirements)，取值与取舍见[设计](/ng/design)，分批与验收见[迁移计划](/ng/migration)。

## 现状

| 能力 | 怎么用 | 状态 |
| --- | --- | --- |
| NG 外观下不写配置 | `<eb-chart :options="options" />`，不设 `color`、`gridColor` | 已实现 |
| 色系 `ng` | `palette: 'ng'` | 已实现 |
| 挂件预设 | `ngWidgetOptions(options)` | 未实现 |
| tooltip 的圆角与投影 | 不用配置 | 未实现 |

## 色板

按槽位顺序取色，第 8 槽是中性色。

<script setup>
const NG_SLOTS = [
  { name: '浅色', colors: ['#5A5BDC', '#F28A2E', '#11A4BC', '#C73CCB', '#3D8EE0', '#7FAE2B', '#EC7FA3', '#8A909B'] },
  { name: '暗色', colors: ['#7C7CF2', '#F59A4A', '#2FB6CC', '#CF5FDF', '#6AA8EC', '#A9D25E', '#F8A6C0', '#9BA2AE'] },
]
</script>

<div style="display: flex; flex-direction: column; gap: 10px; margin: 4px 0 12px;">
  <div v-for="row in NG_SLOTS" :key="row.name" style="display: flex; align-items: center; gap: 12px;">
    <span style="min-width: 32px; font-size: 13px; color: var(--cd-text-secondary);">{{ row.name }}</span>
    <span style="display: inline-flex; gap: 4px;">
      <span v-for="(c, i) in row.colors" :key="i" :style="{ width: '18px', height: '18px', borderRadius: '4px', background: c, display: 'inline-block' }" />
    </span>
  </div>
</div>

| 槽 | 名称 | 浅色 | 暗色 |
| --- | --- | --- | --- |
| 1 | 紫 | `#5A5BDC` | `#7C7CF2` |
| 2 | 橙 | `#F28A2E` | `#F59A4A` |
| 3 | 青 | `#11A4BC` | `#2FB6CC` |
| 4 | 品红 | `#C73CCB` | `#CF5FDF` |
| 5 | 蓝 | `#3D8EE0` | `#6AA8EC` |
| 6 | 黄绿 | `#7FAE2B` | `#A9D25E` |
| 7 | 浅玫粉 | `#EC7FA3` | `#F8A6C0` |
| 8 | 石板灰 | `#8A909B` | `#9BA2AE` |

## 效果

下面两张图用上表的取值画出，三个系列取前三槽。

<DemoBlock>
  <div class="demo-row">
    <div style="flex: 1 1 300px; min-width: 0; border: 1px solid #e4e4e9; border-radius: 8px; overflow: hidden;">
      <ev-chart
        :options="{
          type: 'line',
          title: '浅色',
          smooth: true,
          labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
          series: [
            { name: '小程序', data: [312, 334, 301, 378, 390, 432, 418] },
            { name: '门店', data: [268, 251, 279, 265, 301, 312, 298] },
            { name: '直播', data: [96, 142, 120, 175, 163, 210, 236] }
          ],
          theme: {
            backgroundColor: '#FFFFFF',
            textColor: '#1A1A1C',
            textColorSecondary: '#6B6B71',
            gridColor: '#E6E6EC',
            borderColor: '#E4E4E9',
            colors: ['#5A5BDC', '#F28A2E', '#11A4BC']
          }
        }"
        :height="250"
      />
    </div>
    <div style="flex: 1 1 300px; min-width: 0; border: 1px solid #2d2d32; border-radius: 8px; overflow: hidden;">
      <ev-chart
        :options="{
          type: 'line',
          title: '暗色',
          smooth: true,
          labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
          series: [
            { name: '小程序', data: [312, 334, 301, 378, 390, 432, 418] },
            { name: '门店', data: [268, 251, 279, 265, 301, 312, 298] },
            { name: '直播', data: [96, 142, 120, 175, 163, 210, 236] }
          ],
          theme: {
            backgroundColor: '#222124',
            textColor: '#F5F5F6',
            textColorSecondary: '#A6A7AB',
            gridColor: '#2D2D32',
            borderColor: '#2D2D32',
            colors: ['#7C7CF2', '#F59A4A', '#2FB6CC']
          }
        }"
        :height="250"
      />
    </div>
  </div>
</DemoBlock>

## 用法

### 在 business-ui 里

不设 `color` 与 `gridColor`，图表从当前外观取色。

```vue
<eb-chart :options="options" />
```

`<html>` 加 `eb-old-theme` 后，图表回到旧版的取值。

要固定成某一内置色系，写 `palette`，可选的 8 套见[主题配色](/guide/palette)。图表的配色以色系为准，不要求和页面里其他元素的颜色一致。

### 挂件里的图

留白、刻度数、网格样式由预设给出。

```js
import { ngWidgetOptions } from '@wil-works/evoke-charts'

const options = ngWidgetOptions({
  type: 'line',
  labels: ['周一', '周二', '周三'],
  series: [{ name: '成交额', data: [320, 356, 401] }],
})
```

### 离开 business-ui

```js
const options = {
  type: 'bar',
  palette: 'ng',
  labels: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: '线上', data: [320, 402, 361, 490] },
    { name: '线下', data: [280, 302, 346, 331] },
  ],
}
```

`palette` 只定系列色，网格与文字仍随宿主。

## 规划文档

| 文档 | 内容 |
| --- | --- |
| [需求](/ng/requirements) | 要做什么、做到什么算完成、已经定下的事项 |
| [设计](/ng/design) | 色值与像素取值、两种接入方式、新图型的取舍 |
| [迁移计划](/ng/migration) | 15 个批次的改动与验收、回归命令、发版步骤 |
