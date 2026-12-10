# Tracker 状态历史条

状态页 uptime 形态：一段一格，颜色表示该周期状态（正常 / 降级 / 故障 / 维护中 / 无数据），自旧到新排布。适合服务在线历史、任务批次成败一览。

## 基础用法

<DemoBlock>
  <eb-tracker :rows="tkRows" />
</DemoBlock>

<script setup>
const tkRows = Array.from({ length: 30 }, (_, i) => {
  const r = Math.random()
  const status = r > 0.94 ? 'down' : r > 0.88 ? 'degraded' : r > 0.85 ? 'maintenance' : 'up'
  return { date: `12-${String(i + 1).padStart(2, '0')}`, status }
})

const tkRows2 = Array.from({ length: 18 }, (_, i) => ({
  date: `批次 ${i + 1}`,
  status: i % 7 === 3 ? 'down' : 'up',
}))
</script>

## 自定义状态文案

`statusLabels` 覆盖默认文案，进悬浮提示与无障碍播报。

<DemoBlock>
  <eb-tracker :rows="tkRows2" :status-labels="{ up: '在线', down: '失联' }" />
</DemoBlock>


## 注意事项

- `rows` 自旧到新传入，悬浮每段有 `title` 提示（日期 + 状态文案）；
- 未知状态回退「无数据」灰段，不抛错；
- 纯展示组件，无事件；需要点击某段跳转时在业务侧自行包一层。

## API

<ApiTable title="Tracker Props" :rows="[
  { name: 'rows', desc: '状态行数组，自旧到新：{ date, status }，status 取值 up / degraded / down / maintenance / empty', type: 'Array', default: '[]' },
  { name: 'statusLabels', desc: '状态文案覆盖，key 同 status', type: 'Object', default: '{}' },
]" />
