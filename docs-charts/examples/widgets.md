<script setup>
import { ngWidgetOptions } from '@wil-works/evoke-charts'
</script>

# 看板配方

看板挂件里图表的标准写法：不写图表颜色（走 NG 绑定或预设），配置通过 `ngWidgetOptions` 预设包装。以下四个配方覆盖看板首屏最常见的图表形态。

## KPI 指标卡

大数字 + 涨跌徽标 + 迷你趋势图。图表用 sparkline 不带轴。

<DemoBlock>
  <div style="display: flex; gap: 16px; flex-wrap: wrap;">
    <div style="flex: 1; min-width: 200px; border: 1px solid var(--ev-border-color, #e2e8f0); border-radius: 8px; padding: 16px; background: var(--ev-bg-color, #fff);">
      <div style="font-size: 12px; color: var(--ev-text-color-secondary, #6b7280);">今日 GMV</div>
      <div style="font-size: 28px; font-weight: 700; margin: 4px 0;">152.0 <span style="font-size: 14px; font-weight: 400;">万元</span></div>
      <div style="font-size: 12px; color: #16a34a;">↑ 较昨日 +12.6%</div>
    </div>
    <div style="flex: 1; min-width: 200px; border: 1px solid var(--ev-border-color, #e2e8f0); border-radius: 8px; padding: 16px; background: var(--ev-bg-color, #fff);">
      <div style="font-size: 12px; color: var(--ev-text-color-secondary, #6b7280);">活跃会员</div>
      <div style="font-size: 28px; font-weight: 700; margin: 4px 0;">28,617 <span style="font-size: 14px; font-weight: 400;">人</span></div>
      <ev-chart :options="{ type: 'sparkline', series: [{ name: '活跃', data: [180, 220, 260, 310, 280, 320, 350] }] }" :height="48" />
    </div>
  </div>
</DemoBlock>

## 排行榜

横向条形图，类目按值从大到小排列。

<DemoBlock>
  <ev-chart
    :options="ngWidgetOptions({
      type: 'horizontal-bar',
      labels: ['华东', '华南', '华北', '西南'],
      series: [{ name: '销售额（万）', data: [480, 360, 290, 180] }]
    })"
    :height="200"
  />
</DemoBlock>

## 进度环

单个指标的完成百分比，进度色走主题色。

<DemoBlock>
  <div style="display: flex; gap: 24px; justify-content: center;">
    <div style="text-align: center;">
      <ev-progress type="circle" :percentage="72" :width="96" />
      <div style="font-size: 12px; color: var(--ev-text-color-secondary, #6b7280); margin-top: 8px;">支付转化率</div>
    </div>
    <div style="text-align: center;">
      <ev-progress type="circle" :percentage="45" :width="96" />
      <div style="font-size: 12px; color: var(--ev-text-color-secondary, #6b7280); margin-top: 8px;">库存周转率</div>
    </div>
  </div>
</DemoBlock>

## 迷你趋势卡

折线或柱状走势，通过 `ngWidgetOptions` 预设包装——图例关、进场动画关、底色透明、留白紧凑。

<DemoBlock>
  <ev-chart
    :options="ngWidgetOptions({
      type: 'line',
      smooth: true,
      labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      series: [{ name: '成交额', data: [320, 356, 401, 388, 520, 560, 610] }]
    })"
    :height="120"
  />
</DemoBlock>

