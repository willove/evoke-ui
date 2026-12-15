# 热力图 heatmap

在二维网格上按数值着色：哪里密度高、什么时段有规律，颜色深浅一眼呈现。"星期 × 时段"活跃度是最经典的用法。

## 何时使用

- 两个维度交叉的**密度/强度**表达（时段 × 品类、地区 × 指标）；
- 数据量大到散点互相重叠、看不出形态时，热力是散点的密度化替代；
- 周期性规律（按天/小时）的展示效果极佳。

## 示例

专属数据字段 `heatmapData`（`{ x, y, value }`），色阶取默认蓝阶，数值越大颜色越深。

<DemoBlock>
  <ev-chart
    :options="{
      type: 'heatmap',
      title: '活跃热力（星期 × 时段）',
      heatmapData: [
        { x: '周一', y: '9 点', value: 32 }, { x: '周一', y: '15 点', value: 56 },
        { x: '周三', y: '9 点', value: 48 }, { x: '周三', y: '15 点', value: 82 },
        { x: '周五', y: '9 点', value: 38 }, { x: '周五', y: '15 点', value: 66 },
        { x: '周日', y: '9 点', value: 12 }, { x: '周日', y: '15 点', value: 24 },
      ],
    }"
    :height="280"
  />
</DemoBlock>

### 考勤与工时热力

行政与项目管理的真实用法：工作日早高峰 9-10 点打卡最密、周五下午骤降——排班、工位资源、加班审批的依据一图拿全。

<DemoBlock>
  <ev-chart
    :options="{
      type: 'heatmap',
      title: '全员打卡热力（周 × 时段）',
      heatmapData: [
        { x: '周一', y: '9 点', value: 214 }, { x: '周一', y: '10 点', value: 36 }, { x: '周一', y: '18 点', value: 88 }, { x: '周一', y: '21 点', value: 24 },
        { x: '周二', y: '9 点', value: 206 }, { x: '周二', y: '10 点', value: 28 }, { x: '周二', y: '18 点', value: 92 }, { x: '周二', y: '21 点', value: 31 },
        { x: '周三', y: '9 点', value: 198 }, { x: '周三', y: '10 点', value: 42 }, { x: '周三', y: '18 点', value: 85 }, { x: '周三', y: '21 点', value: 18 },
        { x: '周四', y: '9 点', value: 210 }, { x: '周四', y: '10 点', value: 33 }, { x: '周四', y: '18 点', value: 96 }, { x: '周四', y: '21 点', value: 36 },
        { x: '周五', y: '9 点', value: 188 }, { x: '周五', y: '10 点', value: 25 }, { x: '周五', y: '18 点', value: 160 }, { x: '周五', y: '21 点', value: 8 },
      ],
    }"
    :height="300"
  />
</DemoBlock>

### 财务对账差异热力

月度结算的对账复盘：门店 × 科目交叉看差异笔数——颜色集中的格子就是制度漏洞，比翻流水表快得多。

<DemoBlock>
  <ev-chart
    :options="{
      type: 'heatmap',
      title: '门店对账差异（笔 / 月）',
      heatmapData: [
        { x: '华东旗舰', y: '现金', value: 2 }, { x: '华东旗舰', y: '刷卡', value: 1 }, { x: '华东旗舰', y: '扫码', value: 6 },
        { x: '华南万象', y: '现金', value: 9 }, { x: '华南万象', y: '刷卡', value: 2 }, { x: '华南万象', y: '扫码', value: 3 },
        { x: '北京朝阳', y: '现金', value: 1 }, { x: '北京朝阳', y: '刷卡', value: 4 }, { x: '北京朝阳', y: '扫码', value: 2 },
        { x: '成都春熙', y: '现金', value: 3 }, { x: '成都春熙', y: '刷卡', value: 1 }, { x: '成都春熙', y: '扫码', value: 12 },
      ],
    }"
    :height="300"
  />
</DemoBlock>

## 日历热力：年月日周激活热度

`type: 'calendar-heatmap'` 是热力图的时间轴特化（GitHub 活动热力同款）：列 = 周、行 = 星期，一天一格，回答「**哪段时间活跃、活跃了多少天**」。数据字段 `calendarData`（`{ date, value }`），`calendar.start` / `end` 缺省取数据极值并对齐周边界；日期接受 `YYYY-MM-DD`、毫秒时间戳或 `Date`，纯日期字符串按本地日历日解析（跨时区不偏日）。

整年 365 天铺满 53 周、12 个月份标签一字排开：工作日密、周末疏的节律，整年的投入节奏直接可读；今日格主色描边，右下「少 — 多」色阶随明暗主题换挡。格子是 ECharts 日历同款**方块格**（边长取可用空间较小值、默认上限 26px，网格居中，宽画布上不会被拉成长条；`calendar.cellSize` 可调上限），`calendar.granularity` 支持 `day` / `week` / `month` 三档视角（周/月为求和聚合）：**周视图按自然月分列、每周一块上下排列**（每列一个月，列内自上而下排该月各周，块值取当周合计），既不压成单行横条，也不与日视图的 7 行周列同构；月视图压成单行 12 个月合计。月份标签按区间内实际月份的首列标注并自动避让防叠字（跨年时 1 月带年份）。

<script setup>
import { ref, computed } from 'vue'

// 整个自然年（2025-01-01 ～ 2025-12-31，365 天）的模拟活跃数据：
// 工作日密、周末疏，再叠加冬春低 / 夏秋高的季节波，切换周/月视角也能看出起伏
const calData = []
let seed = 11
const calStart = Date.parse('2025-01-01')
const calEnd = Date.parse('2025-12-31')
for (let ts = calStart; ts <= calEnd; ts += 864e5) {
  seed = (seed * 9301 + 49297) % 233280
  const r = seed / 233280
  const dow = new Date(ts).getDay()
  const wave = 0.5 + 0.5 * Math.sin(((ts - calStart) / (calEnd - calStart)) * Math.PI * 2 - 1.2)
  const base = dow === 0 || dow === 6 ? r * 6 : r * 30 + 4
  calData.push({ date: new Date(ts).toISOString().slice(0, 10), value: Math.round(base * (0.35 + 0.65 * wave)) })
}
const calGran = ref('day')
const calendarOptions = computed(() => ({
  type: 'calendar-heatmap',
  title: 'Token 活动（' + { day: '每日', week: '每周', month: '每月' }[calGran.value] + '）',
  calendarData: calData,
  calendar: { start: '2025-01-01', end: '2025-12-31', today: '2025-12-31', granularity: calGran.value },
}))
</script>

<DemoBlock>
<div style="margin-bottom:12px;">
  <ev-button size="small" :type="calGran === 'day' ? 'primary' : 'default'" @click="calGran = 'day'">每日</ev-button>
  <ev-button size="small" :type="calGran === 'week' ? 'primary' : 'default'" style="margin-left:8px;" @click="calGran = 'week'">每周</ev-button>
  <ev-button size="small" :type="calGran === 'month' ? 'primary' : 'default'" style="margin-left:8px;" @click="calGran = 'month'">每月</ev-button>
</div>
<ev-chart :options="calendarOptions" :height="calGran === 'week' ? 300 : 200" />
</DemoBlock>

悬浮任意格子读取日期与数值；`calendar.weekdayLabels` / `showAllWeekdays` 控制左列星期标签，`calendar.colors` 可整列替换色阶（5 色，第 1 位为空档色）。

## 配置要点

- 只传出现的组合即可，网格自动补齐坐标轴类目；
- 开 `heatmap.showValues` 时格内数值完整放得下才画（窄格 / 矮格自动留白，tooltip 仍有值），不溢出邻格；
- 悬浮读取格子坐标与数值；
- 想看点与点的相关关系而非密度时改用[散点图](/chart/scatter)；
- 按天粒度的时间热度用日历热力图（本页上节），交叉维度对比用 `heatmapData`。

## 相关

- [散点图](/chart/scatter) · [箱线图](/chart/boxplot)
- [API 参考](/chart/api)
