# Widget 挂件卡

工作台与任务页顶部使用的指标 / 图表容器：自带图标、标题、说明文字与右上角工具位（放大切换与溢出菜单），并内建挂件级的加载、空态、错误重试与后台刷新编排，正文区域交给业务填充。

与通用 [Card](/components/card) 相比，`Widget` 默认保留 `--eb-border-container` 外框，并按内容智能分配高度：正文含迷你图/图表或无 `min-height` 覆盖的挂件取 `--eb-widget-h`（默认 152px）并由末尾图表伸展贴底；纯文字内容不硬撑高度、按内容紧凑排列，被同行卡片撑高时自动垂直居中吸收空间（可用 `min-height` 显式指定，展开态 360px）。同时具备标题栏窄宽下自动隐藏 `caption`（标题容器 ≤ 130px 时收起）、根 `section` 的 `aria-labelledby` 关联以及贴底绘制的 `flush` 模式，直接放进 [DataWorkspace](/components/data-workspace) 的 `#widgets` 即可齐行排布。

## 选型分工：Widget、StatCard 与 Card

- **EbWidget**：工作台 / 工作区顶部的业务挂件容器。需要统一头部动作（放大、菜单）、独立四态与后台刷新（`refreshing`）时选它；3–4 个同维度可比 KPI 也可以组成同构 `Widget` 卡条（见 [Agent 配方说明](/guide/agent) 中的 `kpi-card` 等挂件配方）。
- **EbStatCard / EbStatRow**：纯静态指标陈列（图标 + 数值 + 环比），没有挂件级请求状态与工具位编排时更轻。
- **EbCard / EbSectionCard**：通用内容分组容器，不承担工作台挂件行高、工具位与挂件四态约定。
- 标准业务组合（KPI 卡、进度环、排行榜、迷你趋势卡）优先复用**配方骨架**而不是新造薄壳组件：`kpi-card`、`progress-ring`、`ranking`、`trend-widget` 均已内置 `EbWidget` 四态并转发 `retry` 事件。

## 四态编排与后台刷新

用 `state` 管理挂件正文状态：`loading`（首次加载）渲染骨架与状态文案并卸载正文/图表；`empty` 显示空态；`error` 显示 `role="alert"` 局部错误与「重试」按钮（点击触发 `retry`，设 `retryable=false` 可隐藏按钮）。

`refreshing` 专门用于 `state="default"` 下的**后台轮询 / 刷新**：保留当前正文与图表不清空，只在卡片顶部显示 2px 进度条并设置 `aria-busy="true"`，避免闪烁。请不要在已有旧数据的后台刷新时把 `state` 切回 `loading` 清空内容。

四组默认文案来自当前语言包（`widget.loading` 等），也可分别用 `loading-text`、`empty-text`、`error-text`、`retry-text` 覆盖；各态正文可通过同名插槽 `#loading` / `#empty` / `#error` 完全自定义。

<DemoBlock>
  <div style="margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center">
    <eb-segmented v-model="demoState" :options="widgetStateOptions" />
    <eb-button size="small" :disabled="demoState !== 'default'" @click="toggleDemoRefresh">{{ demoRefreshing ? '停止后台刷新' : '模拟后台刷新' }}</eb-button>
    <span v-if="retryCount" style="font-size: 12px; color: var(--eb-text-muted)">已触发重试 {{ retryCount }} 次</span>
  </div>
  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px">
    <eb-widget
      title="近 7 日成交趋势"
      description="按自然日汇总已确认订单成交额"
      caption="万元"
      icon="line-chart"
      :state="demoState"
      :refreshing="demoRefreshing"
      loading-text="正在加载走势…"
      empty-text="当前周期暂无成交记录"
      error-text="走势数据加载失败，请稍后重试。"
      flush
      :style="{ minHeight: '190px' }"
      @retry="onWidgetRetry"
    >
      <eb-chart :options="trendOptions" height="108px" />
      <template #footer>
        <span>统计周期：近 7 日</span>
        <eb-button text size="small" type="primary" @click="demoState = 'default'; demoRefreshing = false">恢复默认</eb-button>
      </template>
    </eb-widget>
  </div>
</DemoBlock>

## 指标与贴底图表

图表类挂件开启 `flush` 会去掉正文底部内边距，让绘图区延伸到卡片底缘。配合内建的 `.eb-widget__metric`、`.eb-widget__value`、`.eb-widget__unit` 与 `.eb-widget__trend` 可以直接排出指标卡；趋势色同时提供涨跌（`is-up` / `is-down`）与好坏（`is-good` / `is-bad`）两组语义，例如「用时缩短」属于好转，可用 `is-good` 配向下箭头。

<DemoBlock>
  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px">
    <eb-widget title="待审批" caption="今日" icon="file-list">
      <div class="eb-widget__metric">
        <span class="eb-widget__value">12</span>
        <span class="eb-widget__unit">笔</span>
      </div>
      <span class="eb-widget__trend is-bad">其中 2 笔待风险核对</span>
    </eb-widget>
    <eb-widget title="平均用时" caption="近 7 日" icon="clock">
      <div class="eb-widget__metric">
        <span class="eb-widget__value">1.8</span>
        <span class="eb-widget__unit">天</span>
      </div>
      <span class="eb-widget__trend is-good">较上周缩短 0.4 天</span>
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
      :style="isMax ? '--eb-widget-h: 240px' : ''"
      @expand="isMax = !isMax"
      @menu-command="onMenuCommand"
    >
      <div class="eb-widget__metric">
        <span class="eb-widget__value">36.4%</span>
        <span class="eb-widget__unit">已签约 / 已提交</span>
      </div>
      <span class="eb-widget__trend is-up">+4.1%<span class="eb-widget__trend-period"> · 较上月同期</span></span>
    </eb-widget>
    <eb-widget
      v-if="!isMax"
      title="回款达成"
      caption="Q4 目标"
      icon="check-circle"
      :menu="widgetMenu"
      @menu-command="onMenuCommand"
    >
      <div class="eb-widget__metric">
        <span class="eb-widget__value">¥186</span>
        <span class="eb-widget__unit">万 / 220 万</span>
      </div>
      <span class="eb-widget__trend is-good">达成率 84.5%</span>
    </eb-widget>
  </div>
</DemoBlock>

## 自定义右上角动作与叠纸边

传入 `#actions` 插槽可以整体替换默认的放大钮与溢出菜单。`stacked` 控制卡底探出的叠纸边，它支持三态：`true` 强制开启、`false` 强制关闭、不传时跟随外层容器（如 `DataWorkspace` 的 `stacked` 或祖先元素上的 `data-eb-stack="on"`）。

<DemoBlock>
  <div data-eb-stack="on" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; padding-bottom: 10px">
    <eb-widget title="审批通过率" icon="shield">
      <template #actions>
        <eb-tag type="success" effect="light" size="small">正常</eb-tag>
      </template>
      <div class="eb-widget__metric">
        <span class="eb-widget__value">94.2%</span>
      </div>
      <span class="eb-widget__trend is-good">继承外层叠纸边</span>
    </eb-widget>
    <eb-widget title="异常拦截" icon="alert" :stacked="false">
      <template #actions>
        <eb-button text size="small" @click="onInspectRisk">查看记录</eb-button>
      </template>
      <div class="eb-widget__metric">
        <span class="eb-widget__value">3</span>
        <span class="eb-widget__unit">次</span>
      </div>
      <span class="eb-widget__trend is-bad">单卡设 stacked=false 单独关闭</span>
    </eb-widget>
  </div>
</DemoBlock>

## 辅助类名

| 类名 | 用途 |
| --- | --- |
| `eb-widget__metric` | 主数值与单位的基线对齐行 |
| `eb-widget__value` | 等宽数字主值（字号取 `--eb-font-metric`，默认 28px） |
| `eb-widget__unit` | 主值后的弱化单位文字 |
| `eb-widget__trend` | 数值下方的趋势说明行，可搭配 `is-up` / `is-down` / `is-good` / `is-bad` 着色 |
| `eb-widget__trend-period` | 趋势行内保持弱化灰色的统计周期文字 |

## API

<ApiTable title="Widget Props" :rows="[
  { name: 'title', desc: '挂件标题（必填）', type: 'string', default: '—' },
  { name: 'title-tag', desc: '标题语义标签（页面已有 h1/h2 时默认 h3，可按层级调为 h2/h4）', type: 'string', default: 'h3' },
  { name: 'caption', desc: '标题右侧的弱化短标签说明，标题区窄于 130px 时自动隐藏', type: 'string', default: '空字符串' },
  { name: 'description', desc: '标题下方的弱化说明句（适合解释口径或数据来源）', type: 'string', default: '空字符串' },
  { name: 'icon', desc: '标题左侧的图标名', type: 'string', default: '空字符串' },
  { name: 'min-height', desc: '最小高度（Number 按 px 计，String 传任意 CSS 长度）；不传时含迷你图/画布挂件取 --eb-widget-h，纯文字挂件按内容自适应', type: 'number | string', default: 'undefined（自适应）' },
  { name: 'state', desc: '挂件状态：default / loading / empty / error', type: 'string', default: 'default' },
  { name: 'refreshing', desc: '后台刷新中：仅 state=default 时生效，保留正文并显示顶部进度条与 aria-busy', type: 'boolean', default: 'false' },
  { name: 'retryable', desc: 'error 状态是否显示默认重试按钮（自定义 #error 插槽时不生效）', type: 'boolean', default: 'true' },
  { name: 'loading-text / empty-text / error-text / retry-text', desc: '对应状态默认文案，缺省使用当前语言包 widget.*', type: 'string', default: '空字符串（取语言包）' },
  { name: 'flush', desc: '去掉正文底部内边距，适合图表延伸到卡片底缘', type: 'boolean', default: 'false' },
  { name: 'expandable', desc: '是否显示右上角放大 / 还原图标按钮', type: 'boolean', default: 'false' },
  { name: 'expanded', desc: '当前是否处于放大态，控制按钮图标与 aria-pressed', type: 'boolean', default: 'false' },
  { name: 'stacked', desc: '叠纸边三态：true 强制开启，false 强制关闭，不传时跟随外层开关', type: 'boolean | undefined', default: 'undefined' },
  { name: 'menu', desc: '右上角溢出菜单项数组：{ command, label, icon?, divided? }', type: 'Array', default: '[]' },
]" />

<ApiTable title="Widget Slots" :rows="[
  { name: 'default', desc: '挂件正文内容（仅在 state=default 时挂载）', type: '—', default: '—' },
  { name: 'title / caption', desc: '自定义标题与右侧短标签内容（外框与标题标签仍由组件渲染）', type: '—', default: '—' },
  { name: 'description', desc: '标题下方弱化说明句的自定义内容', type: '—', default: '—' },
  { name: 'actions', desc: '自定义右上角区域；插槽实际有内容时才整体替换默认工具位（条件为假不留空壳）', type: '—', default: '—' },
  { name: 'loading / empty / error', desc: '分别覆盖首次加载骨架、空态与错误重试占位', type: '—', default: '—' },
  { name: 'footer', desc: '底部操作 / 统计口径栏，插槽实际有内容时才渲染', type: '—', default: '—' },
]" />

<ApiTable title="Widget Events" :rows="[
  { name: 'expand', desc: '点击放大 / 还原按钮时触发', type: '() => void', default: '—' },
  { name: 'menu-command', desc: '选中溢出菜单项时触发，回传对应项的 command', type: '(command: string | number | object) => void', default: '—' },
  { name: 'retry', desc: 'error 状态点击默认「重试」按钮时触发，由业务层重新拉取该挂件数据', type: '() => void', default: '—' },
]" />

<script setup>
import { ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { widgetOptions } from '@wil-works/evoke-charts'

const trendOptions = widgetOptions({
  type: 'line',
  smooth: true,
  labels: ['12-01', '12-03', '12-05', '12-07', '12-09', '12-11', '12-13'],
  series: [
    { name: '提交', data: [6, 9, 11, 8, 12, 9, 13], lineWidth: 1.5, showSymbol: false },
    { name: '通过', data: [5, 7, 9, 7, 11, 8, 12], lineWidth: 1.5, showSymbol: false, area: true },
  ],
  yAxis: { min: 0, max: 14 },
  ariaLabel: '近两周提交与通过走势',
})

const isMax = ref(false)
const widgetMenu = [
  { command: 'refresh', label: '刷新数据', icon: 'refresh-right' },
  { command: 'export', label: '导出明细', icon: 'download', divided: true },
]

const demoState = ref('default')
const demoRefreshing = ref(false)
const retryCount = ref(0)
const widgetStateOptions = [
  { label: '正常', value: 'default' },
  { label: '首次加载', value: 'loading' },
  { label: '空态', value: 'empty' },
  { label: '失败', value: 'error' },
]
let demoRefreshTimer = null
function toggleDemoRefresh() {
  demoRefreshing.value = !demoRefreshing.value
  clearTimeout(demoRefreshTimer)
  if (demoRefreshing.value) {
    demoRefreshTimer = setTimeout(() => { demoRefreshing.value = false }, 6000)
  }
}
function onWidgetRetry() {
  retryCount.value += 1
  demoState.value = 'loading'
  setTimeout(() => { demoState.value = 'default' }, 800)
}

function onMenuCommand(command) {
  EbMessage.info(`执行挂件操作：${command}`)
}
function onInspectRisk() {
  EbMessage.info('查看异常拦截记录')
}
</script>
