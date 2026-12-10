# BarList 排名条列表

标签后带占比条的排行形态：排名序号 + 名称 + 条 + 数值，条长以最大值为基准。适合热门页面、来源占比、销量排行等一眼看量级差的场景。

## 基础用法

<DemoBlock>
  <div style="width: 360px;">
    <eb-bar-list :items="blItems" />
  </div>
</DemoBlock>

<script setup>
const blItems = [
  { label: '华东', value: 4200, extra: '占比 42%' },
  { label: '华南', value: 2600, extra: '占比 26%' },
  { label: '华北', value: 1800, extra: '占比 18%' },
  { label: '西南', value: 1800, extra: '占比 18%' },
]

const blItems2 = [
  { label: 'A 部门', value: 128000 },
  { label: 'B 部门', value: 96000 },
  { label: 'C 部门', value: 45000 },
]
</script>

## 数值格式化

`format` 接收原始值返回展示文本；千分位、单位在函数里做。

<DemoBlock>
  <div style="width: 360px;">
    <eb-bar-list :items="blItems2" :format="(v) => (v / 10000).toFixed(1) + ' 万'" />
  </div>
</DemoBlock>


## 隐藏排名序号

<DemoBlock>
  <div style="width: 340px;">
    <eb-bar-list :items="blItems.slice(0, 3)" :show-rank="false" />
  </div>
</DemoBlock>

## 注意事项

- `items` 需按值降序传入，组件不做排序；条长基准是传入数据的最大值；
- 名称过长自动省略号截断，悬浮 title 可看全名；
- 纯展示组件；排序变化的滑动动画属后续增强。

## API

<ApiTable title="BarList Props" :rows="[
  { name: 'items', desc: '行数组（已按 value 降序）：{ label, value, extra? }', type: 'Array', default: '[]' },
  { name: 'format', desc: '数值格式化函数', type: 'Function', default: '—' },
  { name: 'showRank', desc: '是否显示排名序号', type: 'boolean', default: 'true' },
]" />
