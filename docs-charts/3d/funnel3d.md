# 三维漏斗 funnel3d

逐层圆盘自上而下叠放，半径按值等比（面积即数值），颜色一色到底逐层向背景方向提亮。适合看转化率或流程逐级递减。

<DemoBlock>
  <ev-chart3d
    :options="{
      type: 'funnel3d',
      title: '购物车转化漏斗',
      funnelData: [
        { name: '浏览', value: 5000 },
        { name: '加购', value: 2400 },
        { name: '下单', value: 1200 },
        { name: '支付', value: 800 }
      ],
      animation: { enabled: false }
    }"
    :height="360"
  />
</DemoBlock>

## 数据要点

- 半径按 √(value/maxValue) 等比（面积即数值）；
- 颜色一色到底，逐层向背景方向提亮，相邻两层色值不同；
- 悬浮该层上浮，离开后回到原位；
- 层名与百分比标在盘沿外侧。

## 相关

- 二维漏斗：[漏斗图](/chart/funnel)
