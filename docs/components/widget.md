# Widget 挂件卡

工作台与任务页顶部使用的指标 / 图表容器：自带图标、标题、说明文字与右上角工具位（放大切换与溢出菜单），正文区域交给业务填充。

与通用 [Card](/components/card) 相比，`Widget` 约定好了最小高度（默认 152px，放大态 360px）、标题栏窄宽下自动隐藏 `caption`（标题容器 ≤ 130px 时收起）以及贴底绘制的 `flush` 模式，直接放进 [DataWorkspace](/components/data-workspace) 的 `#widgets` 即可齐行排布。

## 指标与贴底图表

图表类挂件开启 `flush` 会去掉正文底部内边距，让绘图区延伸到卡片底缘。配合内建的 `.eb-ng-widget__metric`、`.eb-ng-widget__value`、`.eb-ng-widget__unit` 与 `.eb-ng-widget__trend` 可以直接排出指标卡；趋势色同时提供涨跌（`is-up` / `is-down`）与好坏（`is-good` / `is-bad`）两组语义，例如「用时缩短」属于好转，可用 `is-good` 配向下箭头。

<DemoBlock>
  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px">
    <eb-widget title="待审批" caption="今日" icon="file-list">
      <div class="eb-ng-widget__metric">
        <span class="eb-ng-widget__value">12</span>
        <span class="eb-ng-widget__unit">笔</span>
      </div>
      <span class="eb-ng-widget__trend is-bad">其中 2 笔待风险核对</span>
    </eb-widget>
    <eb-widget title="平均用时" caption="近 7 日" icon="clock">
      <div class="eb-ng-widget__metric">
        <span class="eb-ng-widget__value">1.8</span>
        <span class="eb-ng-widget__unit">天</span>
      </div>
      <span class="eb-ng-widget__trend is-good">较上周缩短 0.4 天</span>
    </eb-widget>
    <eb-widget title="近两周走势" icon="line-chart" flush style="grid-column: 1 / -1">
      <eb-chart :options="trendOptions" height="108px" />
    </eb-widget>
  </div>
</DemoBlock>

## 放大切换与溢出菜单

开启 `expandable` 会在右上角渲染放大 / 还原图标按钮（触发 `expand` 事件，由外部控制 `expanded` 布尔值与容器高度）；传入 `menu` 数组会在按钮旁出现下拉菜单，选中后触发 `menu-command` 并回传对应项的 `command`。

<DemoBlock>
  <div :style="{ display: 'grid', gridTemplateColumns: isMax ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: '14px' }">
    <eb-widget
      title="渠道转化率"
      caption="本月"
      icon="bar-chart-h"
      expandable
      :expanded="isMax"
      :menu="widgetMenu"
      :style="isMax ? '--eb-ng-widget-h: 240px' : ''"
      @expand="isMax = !isMax"
      @menu-command="onMenuCommand"
    >
      <div class="eb-ng-widget__metric">
        <span class="eb-ng-widget__value">36.4%</span>
        <span class="eb-ng-widget__unit">已签约 / 已提交</span>
      </div>
      <span class="eb-ng-widget__trend is-up">+4.1%<span class="eb-ng-widget__trend-period"> · 较上月同期</span></span>
    </eb-widget>
    <eb-widget
      v-if="!isMax"
      title="回款达成"
      caption="Q4 目标"
      icon="check-circle"
      :menu="widgetMenu"
      @menu-command="onMenuCommand"
    >
      <div class="eb-ng-widget__metric">
        <span class="eb-ng-widget__value">¥186</span>
        <span class="eb-ng-widget__unit">万 / 220 万</span>
      </div>
      <span class="eb-ng-widget__trend is-good">达成率 84.5%</span>
    </eb-widget>
  </div>
</DemoBlock>

## 自定义右上角动作与叠纸边

传入 `#actions` 插槽可以整体替换默认的放大钮与溢出菜单。`stacked` 控制卡底探出的叠纸边，它支持三态：`true` 强制开启、`false` 强制关闭、不传时跟随外层容器（如 `DataWorkspace` 的 `stacked` 或祖先元素上的 `data-eb-ng-stack="on"`）。

<DemoBlock>
  <div data-eb-ng-stack="on" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; padding-bottom: 10px">
    <eb-widget title="审批通过率" icon="shield">
      <template #actions>
        <eb-tag type="success" effect="light" size="small">正常</eb-tag>
      </template>
      <div class="eb-ng-widget__metric">
        <span class="eb-ng-widget__value">94.2%</span>
      </div>
      <span class="eb-ng-widget__trend is-good">继承外层叠纸边</span>
    </eb-widget>
    <eb-widget title="异常拦截" icon="alert" :stacked="false">
      <template #actions>
        <eb-button text size="small" @click="onInspectRisk">查看记录</eb-button>
      </template>
      <div class="eb-ng-widget__metric">
        <span class="eb-ng-widget__value">3</span>
        <span class="eb-ng-widget__unit">次</span>
      </div>
      <span class="eb-ng-widget__trend is-bad">单卡设 stacked=false 单独关闭</span>
    </eb-widget>
  </div>
</DemoBlock>

## 辅助类名

| 类名 | 用途 |
| --- | --- |
| `eb-ng-widget__metric` | 主数值与单位的基线对齐行 |
| `eb-ng-widget__value` | 等宽数字主值（24px） |
| `eb-ng-widget__unit` | 主值后的弱化单位文字 |
| `eb-ng-widget__trend` | 数值下方的趋势说明行，可搭配 `is-up` / `is-down` / `is-good` / `is-bad` 着色 |
| `eb-ng-widget__trend-period` | 趋势行内保持弱化灰色的统计周期文字 |

## API

<ApiTable title="Widget Props" :rows="[
  { name: 'title', desc: '挂件标题（必填）', type: 'string', default: '—' },
  { name: 'caption', desc: '标题右侧的弱化说明文字，标题区窄于 130px 时自动隐藏', type: 'string', default: '空字符串' },
  { name: 'icon', desc: '标题左侧的图标名', type: 'string', default: '空字符串' },
  { name: 'flush', desc: '去掉正文底部内边距，适合图表延伸到卡片底缘', type: 'boolean', default: 'false' },
  { name: 'expandable', desc: '是否显示右上角放大 / 还原图标按钮', type: 'boolean', default: 'false' },
  { name: 'expanded', desc: '当前是否处于放大态，控制按钮图标与 aria-pressed', type: 'boolean', default: 'false' },
  { name: 'stacked', desc: '叠纸边三态：true 强制开启，false 强制关闭，不传时跟随外层开关', type: 'boolean | undefined', default: 'undefined' },
  { name: 'menu', desc: '右上角溢出菜单项数组：{ command, label, icon?, divided? }', type: 'Array', default: '[]' },
]" />

<ApiTable title="Widget Slots" :rows="[
  { name: 'default', desc: '挂件正文内容（数值、列表或图表）', type: '—', default: '—' },
  { name: 'actions', desc: '自定义右上角区域，传入后会整体替换默认的放大按钮与溢出菜单', type: '—', default: '—' },
]" />

<ApiTable title="Widget Events" :rows="[
  { name: 'expand', desc: '点击放大 / 还原按钮时触发', type: '() => void', default: '—' },
  { name: 'menu-command', desc: '选中溢出菜单项时触发，回传对应项的 command', type: '(command: string) => void', default: '—' },
]" />

<script setup>
import { ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const trendOptions = {
  type: 'line',
  smooth: true,
  labels: ['12-01', '12-03', '12-05', '12-07', '12-09', '12-11', '12-13'],
  series: [
    { name: '提交', data: [6, 9, 11, 8, 12, 9, 13], color: '#5a5bdc', lineWidth: 1.5, showSymbol: false },
    { name: '通过', data: [5, 7, 9, 7, 11, 8, 12], color: '#f28a2e', lineWidth: 1.5, showSymbol: false, area: true },
  ],
  legend: { show: false },
  animation: { enabled: false },
  xAxis: { show: true, grid: { show: false } },
  yAxis: { min: 0, max: 14, ticks: 3, axisLine: { show: false }, grid: { show: true, style: 'dashed' } },
  padding: { top: 8, right: 16, bottom: 22, left: 26 },
  ariaLabel: '近两周提交与通过走势',
}

const isMax = ref(false)
const widgetMenu = [
  { command: 'refresh', label: '刷新数据', icon: 'refresh-right' },
  { command: 'export', label: '导出明细', icon: 'download', divided: true },
]

function onMenuCommand(command) {
  EbMessage.info(`执行挂件操作：${command}`)
}
function onInspectRisk() {
  EbMessage.info('查看异常拦截记录')
}
</script>
