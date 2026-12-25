# CompositionBar 构成条

展示总量在各分段中的占比构成，并可将「未知 / 未上报」部分单独用斜线纹理（hatch）标出，避免用普通堆叠图把数据缺口静默摊给其他分类。分段占比同时通过轨道 `aria-label` 摘要与下方图例文本呈现。

## 基础用法

传入 `segments` 数组（元素包含 `key`、`label`、`value`、`tone`）。`tone` 支持 `positive`、`warning`、`negative`、`unknown`；其中 `unknown` 分段在轨道与图例色块中均使用斜线纹理。

<DemoBlock>
  <div style="max-width: 560px;">
    <eb-composition-bar :segments="[
      { key: 'healthy', label: '健康实例', value: 72, tone: 'positive' },
      { key: 'degraded', label: '性能降级', value: 14, tone: 'warning' },
      { key: 'failed', label: '检查失败', value: 6, tone: 'negative' },
      { key: 'unknown', label: '未上报', value: 8, tone: 'unknown' },
    ]" />
  </div>
</DemoBlock>

## 指定总量与分母口径

默认按所有分段 `value` 的非负值之和计算总量；当分段仅统计部分样本、需要以固定总量为分母时，显式传入 `total`。传入 `total` 后，各分段宽度按 `value / total` 计算，图例百分比同步变化。

<DemoBlock>
  <div style="display: grid; gap: 24px; max-width: 560px;">
    <eb-composition-bar
      :total="1000"
      :segments="[
        { key: 'confirmed', label: '已确认归属', value: 760, tone: 'positive' },
        { key: 'reviewing', label: '待复核', value: 120, tone: 'warning' },
        { key: 'unknown', label: '来源未知', value: 120, tone: 'unknown' },
      ]"
    />
  </div>
</DemoBlock>

## 图例、数值与高度

`show-legend` 控制底部图例是否显示（默认 `true`），`show-values` 控制图例中的四舍五入整数百分比是否显示（默认 `true`），`height` 设置轨道高度（CSS 长度，默认 `'18px'`）。

<DemoBlock>
  <div style="display: grid; gap: 24px; max-width: 560px;">
    <eb-composition-bar height="26px" :segments="[
      { key: 'a', label: '已授权席位', value: 860, tone: 'positive' },
      { key: 'b', label: '试用席位', value: 90, tone: 'warning' },
      { key: 'c', label: '待回收', value: 50, tone: 'unknown' },
    ]" />
    <eb-composition-bar height="10px" :show-values="false" :segments="[
      { key: 'a', label: '已授权席位', value: 860, tone: 'positive' },
      { key: 'b', label: '试用席位', value: 90, tone: 'warning' },
      { key: 'c', label: '待回收', value: 50, tone: 'unknown' },
    ]" />
    <eb-composition-bar :show-legend="false" :segments="[
      { key: 'a', label: '已完成', value: 640, tone: 'positive' },
      { key: 'b', label: '未知进度', value: 360, tone: 'unknown' },
    ]" />
  </div>
</DemoBlock>

## API

<ApiTable title="CompositionBar Props" :rows="[
  { name: 'segments', desc: '构成分段数组，每项含 key、label、value、tone（positive | warning | negative | unknown）', type: 'CompositionSegment[]', default: '[]' },
  { name: 'total', desc: '指定总量分母；不传时取各分段非负 value 之和', type: 'number', default: 'undefined' },
  { name: 'showLegend', desc: '是否显示底部分段图例', type: 'boolean', default: 'true' },
  { name: 'showValues', desc: '是否在图例中显示百分比数值（四舍五入取整）', type: 'boolean', default: 'true' },
  { name: 'height', desc: '构成轨道高度（CSS 长度值）', type: 'string', default: '18px' },
]" />
