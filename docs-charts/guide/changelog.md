# 更新记录

evoke-charts 的版本演进，最新在上。完整的变更明细（含行为变化与升级注意事项）
见仓库根目录 CHANGELOG，或 [GitHub Releases](https://github.com/willove/evoke-ui/releases)。

<EvTimeline :items="releases">
  <template #description="{ item }">
    <ul class="cl-list">
      <li v-for="b in item.bullets" :key="b">{{ b }}</li>
    </ul>
  </template>
</EvTimeline>

<script setup>
const releases = [
  {
    tag: 'v2.5.0',
    date: '2026-12-15',
    title: '图表主体尺寸适配 · 色块叠加文本统一截断与避让',
    bullets: [
      '雷达、韦恩、饼 / 环 / 玫瑰、旭日、弦图按标签包围盒撑满绘图区，扣除图例与文字占位后尽量放大主体，不再整体缩在画布中央一角',
      '矩形树图由横向条带改为 Bruls squarify 正方形优先切分，面积仍严格按数值比例；韦恩按 √value 保持面积语义后按标签包围盒整体缩放',
      '新增统一块内文字工具 fitTextInBlock：超宽二分截断补省略号、一字加省略号都放不下则不绘制；完整名称与数值由 tooltip 承接',
      '树图 / 旭日 / 韦恩 / 热力 / 漏斗 / 甘特色块标签逐一对齐该口径：韦恩填充形态白字描边、集合标签与交集值互相避让，热力 / 漏斗 / 甘特数值完整放得下才画',
      '新增 chart-sizing 9 例与 block-text-fit 15 例，更新 hover-contract 与 sunburst 断言；全量 3173/3173 通过',
    ],
  },
  {
    tag: 'v2.4.1',
    date: '2026-12-15',
    title: '触屏手势专项优化 · 双指捏合缩放与长按框选',
    bullets: [
      '双指捏合缩放：dataZoom 开启时按两指距离比缩放窗口，起始中心对应数据点在缩放与双指平移后保持锚定；窗口下限 zoom.minSpan（2%）、边界钳制 0–100，双指手势不触发 click',
      '单指横向拖拽画窗保持（纵向拖拽留给页面滚动）；触屏轻点仍等同悬浮 / 点击',
      '触及 brush.enabled 时改为长按框选：按住 500ms 且移动不超 8px 后拖动出选区，抬起派发 brush-select；长按前移动超过阈值取消长按（同时开 dataZoom 则转单指平移），短按仍是点击',
      '新增 INTERACTION.touch（longPressMs / moveSlop）与 applyPinchZoom 纯函数；手势计时 / 多指状态在抬指、卸载与 destroy 时统一清理',
      '新增 touch-interactions.test.js 8 例与 applyPinchZoom 4 例；全量 3150/3150 通过',
    ],
  },
  {
    tag: 'v2.4.0',
    date: '2026-12-15',
    title: '全部 32 种图型支持键盘巡历 · 时区安全日期解析与命中缓存等 review 修复',
    bullets: [
      '新增几何落点表 renderer/keynav.js：饼 / 环形 / 玫瑰、散点（含分面与矩阵）、漏斗、仪表盘、热力 / 日历、K 线、直方、子弹、树图、旭日、桑基、韦恩、弦 / 弧长、甘特等均可方向键逐项巡历；→/↓ 下一项、←/↑ 上一项，Home/End 首末，Enter/Space 触发 click，Esc/失焦清态',
      '键盘游标与 hoverIndex 解耦：重叠点、同格多记录仍逐项可达；弦与弧长连接带逐采样点过命中测试校验，多条关系带交叠不漏项；树图父块取内缘边带避免被子块抢占命中',
      '时区安全日期解析（dates.js parseDateLike）：纯日期按本地日历日解析，number 时间戳与 Date 原样接受；日历热力 / 甘特 / 时间轴统一接入，ganttToday 支持字符串 / 时间戳 / Date，UTC 负偏移时区不再整体偏一天',
      '饼图长尾聚合与图例同源：buildPieSlices 产出的「其他」成为标准扇区，图例由同一函数派生并保留隐藏项；highlightSeries 未知系列名不再隐藏全部系列；getSpec/setSpec 深拷贝保留 Date / Map / Set',
      'destroy() 真正失效（拦截渲染、watch 与画布事件并清空状态）；时间轴与日历 / 树图 / 旭日 / 箱线 / 关系图族命中几何缓存补齐；子弹图与散点趋势线改取主题色槽；CI 增加美东时区回归',
      '新增 keynav-targets.test.js 32 例及 dates / 饼图 / Spec / 销毁等回归断言；全量 3138/3138 通过',
    ],
  },
  {
    tag: 'v2.3.2',
    date: '2026-12-15',
    title: '日历热力周视图重做 · 按月份分列、每周一块纵向排列',
    bullets: [
      '周粒度不再压成单行横条也不按 7 行周列：按自然月分列（1月…12月），每列内自上而下排列该月各周，每周一块方块；整年 53 周呈 12 列最多 5 行',
      '周归属取该周在区间内首个实际日期所在月份（跨月周归首日所在月），每块取当周合计并按合计分 4 档色阶；悬浮块显示「……日 当周」与当周合计',
      '周/月聚合视图列距过窄（<23px）且同年份时，顶部月份标签改用数字 1…12 防叠字/漏标；列距充足仍用「N月」，跨年 1 月带年份',
      '文档日历热力示例周视图高度调为 300，方块保持 26px、月份标签完整显示；日/月视图仍 200',
    ],
  },
  {
    tag: 'v2.3.1',
    date: '2026-12-15',
    title: '日历热力整年视图 · 月份标签按实际月份标注并自动避让',
    bullets: [
      '月份标签改为按区间内各月首个实际日期所在列标注（此前看列首周一，整年从 1 月 1 日非周一起步时首列会误标成上一年 12 月）；整年稳定输出 1月…12月，跨年时 1 月带年份',
      '月份标签按 11px 字号估算宽度自动跳过放不下的项，修复整年「每月」视角下 12 列贴得近时长标签互相压字；同年月粒度与周/月顶部标记统一用「N月」短标签（周桶悬浮仍显示具体日期）',
      '文档日历热力示例改为 2025 全年 365 天（53 周、12 个月份标签，GitHub 贡献图同款），叠加季节波让每周/每月视角也看出起伏；按钮改称「每日 / 每周 / 每月」',
    ],
  },
  {
    tag: 'v2.3.0',
    date: '2026-12-15',
    title: '悬浮跟手修复 · 引线取扇区色 · 日历方块格 · 树图↔旭日跨型过渡',
    bullets: [
      '悬浮强调改为逐元素独立计时（createOneHotTween）：同一元素上连续 pointermove 不再重启动画，切换时旧元素按自己的时钟缓退、新元素立刻从当前值缓进，不再等着鼠标停下',
      '饼族（pie / doughnut / rose）悬浮图例项同步抽出对应扇区，图例项之间切换各自计时互不阻塞；clearHover 立即复位准线与 tooltip',
      '饼族外置标签引线与漏斗外侧虚线引线改取对应扇区/层段色（与图例色块一致），不再统一灰线',
      '日历热力图改为方块格并居中（边长默认上限 26px，calendar.cellSize 可调），宽画布不再拉成长条',
      '矩形树图改为与旭日图同口径的同色系逐层配色；旭日与树图标签统一白字+深色细描边，消除黑白混搭',
      '矩形树图 ↔ 旭日图 type 切换新增跨型过渡：旧图按帧淡出、新图入场展开；3D 安装文档厘清子入口与单包安装关系',
    ],
  },
  {
    tag: 'v2.2.0',
    date: '2026-12-15',
    title: '全图型悬浮强调统一逐元素缓动 · 图例点选补间不重放入场',
    bullets: [
      '全图型统一「逐元素悬浮量」（hoverAmounts，220ms easeOutCubic 同帧插值，旧元素缓退、新元素缓进，中途换目标从当前中间值改向）：柱族/散点/雷达/层级/关系/甘特/3D 等不再瞬间弹回或从 0.35 起跳',
      '补齐原无缓动的图型：仪表盘、直方图、子弹图、漏斗、热力/日历、K 线与成交量带、瀑布、箱线、迷你趋势、排名图、河流图、小提琴、散点矩阵/分面均接入同一通道',
      '系列图例点选改为 240ms 数值补间（隐藏项缓缩到 0、显示项从 0 缓长回原位，量程与坐标轴平滑伸缩），不再重放 1200ms 整图入场动画',
      '3D 绘制层按 hoverAmounts 连续插值描边/提亮/放大，修复中途换目标不转向；工具箱按钮悬浮底色与图标色随量缓动',
      '时长统一收在 INTERACTION.motion（hover 220 / focus 180 / legend 240 毫秒），准线与 tooltip 显隐保持即时',
    ],
  },
  {
    tag: 'v2.1.1',
    date: '2026-12-15',
    title: '饼族与三维饼/漏斗的悬浮与图例切换动效打磨',
    bullets: [
      '饼族切扇区改为逐扇区抽出量表（220ms 缓动同帧插值）：旧扇区缓退、新扇区缓进，不再瞬间弹回或起跳',
      '图例悬浮焦点改为逐系列交叉过渡（180ms）：从一项移到另一项时旧项缓退、新项缓进，不再瞬间复原与压暗',
      '饼族点图例显隐改为值补间（240ms）：隐藏项缓缩到 0、显示项缓长回原位，不再重放整图入场动画（ready 不重发）',
      '3D 饼与三维漏斗的悬浮上浮改为逐项缓动（220ms）；补间期间跳过零值扇区，避免零角度描边与 0.0% 引线标签',
    ],
  },
  {
    tag: 'v2.1.0',
    date: '2026-12-15',
    title: '移除旧色系 id 兼容层 · 饼族与三维饼/漏斗交互修复',
    bullets: [
      '破坏性（兼容期结束）：旧色系 id `ng` 移除——`palette: \'ng\'` / `surface.ramp: \'ng\'` / `scatter.colorScale: \'ng\'` 不再取色，校验判为未知；请改用 `appearance`',
      '`validateOptions` / `validateOptions3d` 返回对象去掉 `deprecations` 字段，旧的改名提示随兼容层一起删除',
      '修复饼族（pie / doughnut / rose）悬浮命中与扇区抽出错位：渲染与命中同源，抽出后的扇区按抽出位置判定并对原位保留并集防抖',
      '修复隐藏图例项后整盘换色：色槽按 `sourceIndex` 固定，不再随可见下标前移',
      '修复 `emphasis` 在饼族不生效且误告警：按 `pieData` 名称解析，其余扇区降到 22%',
      '修复外置引线不随抽出扇区移动',
      '修复 3D 饼图上浮后 hover 振荡（静态拾取几何 `pickPoints`）；3D 饼图图例保留隐藏项可点回；3D 漏斗补上悬浮上浮',
    ],
  },
  {
    tag: 'v2.0.0',
    date: '2026-12-15',
    title: '代号「NG」全面改名：widgetOptions 与色系 appearance',
    bullets: [
      '破坏性改名：`ngWidgetOptions` → `widgetOptions`，profile `ng-widget` → `widget`，色系 / 色带 id `ng` → `appearance`（`CHART_PALETTES` 第 8 项 name 改「默认外观」）',
      '设计章程附录 `NG.1–NG.7` 重编号为 `A.1–A.7`，正文交叉引用同步',
      '兼容期（本版）：旧 id `ng` 仍能取到 `appearance` 的色值，校验通过 `deprecations` 给迁移提示；2.1.0 移除',
    ],
  },
  {
    tag: 'v1.2.0',
    date: '2026-12-11',
    title: '堆叠面积缝隙 · gantt / sankey 悬浮命中 · 无障碍收尾',
    bullets: [
      '修复堆叠面积图开启平滑后相邻带间的白色缝隙（含缺值数据，带间基线逐边贴合）',
      '修复散点图数值 x 模式 x 轴刻度与点位对不上（与 y 轴同一套 nice 取档）',
      '修复 gantt 悬浮命中报错（渲染正常但 tooltip 永不出现）',
      '无障碍：键盘巡历图型的画布可聚焦并自动汇总中文替代文本；播报区移出画布；非巡历图型不再进 Tab 序列',
      '主入口 AI 导出标记弃用（2.0 移除，改从 @wil-works/evoke-charts/ai 引入）',
      'README 发布生产可用声明与体积同类对比',
    ],
  },
  {
    tag: 'v1.1.0',
    date: '2026-12-11',
    title: 'TypeScript 类型声明 · 开发期纠错 · sankey 悬浮修复',
    bullets: [
      '包自带 TypeScript 类型声明（构建期从 schema 契约生成），options.type 字面量联合编译期纠错',
      '开发模式配置纠错：未知字段近似建议、ECharts 习惯键对应写法、emphasis.series 系列名校验',
      '修复 sankey 悬浮命中 ReferenceError（渲染正常但 tooltip 永不出现）',
      'markLine 标注文本垫底色衬底，横穿柱体时可读',
      '「从 ECharts 迁移」指南、安装页体积口径、SSR/Nuxt 接入说明',
    ],
  },
  {
    tag: 'v1.0.0',
    date: '2026-12-10',
    title: '首发：32 种二维 + 6 种三维图型，8 套色系',
    bullets: [
      '默认外观档：32 种二维 + 6 种三维图型，8 套色系',
      '新增排名变化图 bump、河流图 streamgraph、小提琴图 violin',
      '新增三维堆叠柱林 bar3d+stack、散点尺寸通道 scatter.sizeRange、三维漏斗 funnel3d',
      '挂件预设 widgetOptions、AI 面同步、tooltip 钩子类 ec-tooltip',
      '内置色系、tooltip 占比与名次列、图表配色以色系为准',
    ],
  },

  {
    tag: 'v0.7.0',
    date: '2026-09-20',
    title: '三维篇章（原 charts-3d 并入）· 纵深增强 · 动画收口',
    bullets: [
      '三维篇章并入本包，以 @wil-works/evoke-charts/3d 子入口提供（原 charts-3d 不再独立发包）：自研透视投影管线（向量矩阵数学 → 轨道相机 → 图元 → 画家算法 → Canvas 2D），不引入 WebGL 封装库；只用二维的消费方不背三维包体',
      '五图型：bar3d 柱林 / line3d 空间折线（落地投影 + 面带）/ scatter3d 散点（三元组或类目双模式，色带编码第四维）/ surface3d 曲面高度场（连续色带 + 逐格线框）/ pie3d 三维饼与环形（悬浮扇区上浮）',
      '轨道相机：拖拽环绕 / 滚轮与捏合缩放 / Shift 平移 / 双击复位 / 方向键环绕 / 自动旋转 / 拖拽惯性（damping，滑行距离与帧率无关），相机状态经 camera-change 外抛，getCamera / setCamera / resetCamera 可用',
      '三维坐标框：轴线与刻度跟随相机取边（贴最近底边、Z 轴立最远立柱），背景面钉在固定侧（背墙 +Y / 侧墙 −X）并在相机绕到背面时短淡出；棱线与轴线按真实遮挡分层，不再切过柱身',
      '纵深增强 depth 三件套（默认开启）：景深雾化 0.3（远景向背景色混合）/ 实体面描边 0.06 / 面内渐变 0.08（顶亮底暗假 AO）；柱体投影与盘底投影的深浅、落点可调；SVG 导出支持线性渐变',
      '动画收口：进场分段错峰（柱林沿类目依次长起、饼图扇区依次扫入、曲面按行抬升）、数据更新走补间过渡而非重放进场、拖拽惯性；系统开启「减弱动态效果」时二维 / 三维一并退化为直接出图',
      'AI 生成接入三维：需求意图（三维 / 立体 / 3D）或数据天然三维才进三维选型（完整数值网格透视成曲面、稀疏三元组产散点），buildChartPrompt 加 mode: "3d"，lintChartSpec 对 *3d 委托三维 Schema；evoke-mcp 新增 get_chart3d_spec_schema / lint_chart3d_spec',
      '与二维共用一套配置：系列色槽位、内置色系注册表、--ev-* 令牌读取、ev-theme-change 换肤、html.dark 暗色全部同源；exportSVG 矢量导出、toDataURL 位图导出、aria 标注与 aria-live 播报齐备',
      '文档站新增三维篇章（/3d/：总览选型 / 安装 / 相机与交互 / 主题接入 / 设计规范 / 五图型各页 / API 参考），视觉回归基线含三维页与暗色轮次；示例 examples/charts-3d-playground 源码级 alias 可直接跑',
    ],
  },
  {
    tag: 'v0.6.0',
    date: '2026-09-15',
    title: 'AI 面五层收口 · 命中链路收口 · 大数据抽稀 · 键盘巡历',
    bullets: [
      'AI 生成面五层收口：SPEC_RULES 补齐散点 / 雷达 / K 线 / 桑基 / 箱线 / 折线增强等能力规则词（模型不再「看得见字段但不会用」），few-shot 新增散点四象限 + 趋势线示例，MCP 目录收录 10 个案例页',
      'hover 命中链路缓存收口：图例 bounds（每次 move 全量重排）与甘特 / 桑基命中布局（Date.parse / 拓扑迭代）按输入键控缓存',
      '键盘 Enter / Space 在巡历落点触发数据点 click（与指针点击同一载荷）；exportSVG 修复旋转文本横排（雷达维度标签等导出保真）',
      '折线 / 面积大数据自动抽稀（DESIGN §16）：点数超像素列 2 倍时按列 min-max 抽稀，峰谷像素级不丢、绘制调用降到 O(宽度)，命中与悬浮仍走全量数据',
      '悬浮重绘合帧：同一帧至多一次全绘，指针高速扫过大图不逐事件重绘',
      '键盘巡历落地（DESIGN §13.7 期 1–2）：容器可聚焦 + 贴内缘焦点环；直角系类目图 ←/→（横向图 ↑/↓）步进悬浮、Home/End 跳首末，准线 / tooltip / 读屏播报与指针同通道',
      'hover 链路缓存：getPadding（每次 mousemove 2–3 次全量扫数据）与散点命中点位按引用键控缓存，悬浮期间零重算',
      '静默边界改空态占位：饼族全 0 / 负值、韦恩超 3 集合不再留白画布；散点量程过滤 NaN 不再静默空白',
      '实现收敛（行为不变）：涨跌色默认值单一出处、标签截断 6 份副本合一、瀑布累计口径 3 处合一（渲染 / 轴量程 / 命中共用 waterfallSteps）、环形内半径公式合一',
      'K 线 dataZoom 区间选择修复：纯 candleData 图纳入切片、volumeData 同步（此前滑块动了图不变、量带静默消失）',
      '日历热力格子矩形横向铺满；新增 calendar.granularity 周 / 月求和聚合视角（每日 / 每周 / 累计切换）',
      '弧形环状连接图归位弧长连接图：type arc + arcCircular: true，连线锚到节点圆点；文档章节迁移至弧长连接图页',
      '雷达环底色改同心圆环带（AntV 示例同款）；韦恩图主体按集合数分档放大；旭日图标签正文色优先（能用黑就用黑）',
      '悬浮强调全面缓动化：柱族 / 箱线 / K 线 / 漏斗 / 热力 / 日历 / 甘特随 220ms 缓动淡入淡出，仅准线与 tooltip 即时',
      '安全与健壮性：tooltip 默认模板转义（labels 带富文本不再可注入）、10 万点以上大数据不再栈溢出、缺 data 系列按空系列渲染不卡更新、实例 destroy() 清理补齐、emphasis 挂载即生效且运行中可切换、桑基图不再回写用户数据、gauge 数字简写与边界修正、sankey.nodeAlign 落地',
      'AI / MCP 面：generate_chart_spec 的 requirement 参数生效；schema 补齐已实现字段（radarRingFill / candleMaColors / quadrant / facet / valueFormat / calendar 系列等）；MCP 目录收录指南页与 0.5.0 新图型页',
      '文档口径对齐：设计页缓动 / 刻度密度 / 监控带与 DESIGN 一致，api 表补 palette 行与 legend 左右位，README 补 0.5.0 图型与 scene-change',
    ],
  },
  {
    tag: 'v0.5.0',
    date: '2026-09-14',
    title: '关系与流动图族 · 日历热力 · 体验回访',
    bullets: [
      '四个新图型：桑基图（能源流动 / 用户旅程）、韦恩图（群体重叠，基础+空心）、弦图与弧长连接图（两两关系强弱）、甘特图（排期进度 / 里程碑 / 依赖 / 今日线）',
      '新增日历热力图 calendar-heatmap：年月日周激活热度（GitHub 活动热力同款，今日描边 + 少多色阶）；弦图新增弧形环状形态（该形态现归位为弧长连接图的 arcCircular，见 Unreleased）',
      '散点图大版本：四象限参考线、点标注、group 颜色通道分组、回归线 R²、防重叠抖动、分面小倍数、散点矩阵看多变量相关性',
      'K 线量副图 + MA 均线（candleMa）+ dataZoom 区间选择；量副图扩展到折线/面积（分时图）；仪表盘指针形态与外观定制面；箱线图分组 / 横向 / 隐藏异常点',
      '雷达图环底色、轴线悬浮点亮；悬浮聚焦与图例焦点淡化全面缓动化；仪表盘弧向修正为经典形态；x 轴拥挤自动抽稀与截断',
    ],
  },
  {
    tag: 'v0.4.0',
    date: '2026-09-13',
    title: '内置色系 · 双轴 · 交互规范',
    bullets: [
      '七套现代色系 options.palette 一键固定：classic / aurora / sunset / morandi / forest / ink / candy，生效后不再跟随宿主换色',
      '双轴成为一等用法：series 逐系列 chartType + yAxis，右轴 yAxisRight；AI 生成面同步支持',
      '统一交互规范落地：Esc 清态、光标语义分级、tooltip 空值行不渲染',
      'AI 生成引擎认年份维度：裸年份自动归时间列；趋势数据量级悬殊时自动切双轴',
    ],
  },
  {
    tag: 'v0.3.1',
    date: '2026-09-13',
    title: '图型视觉精修',
    bullets: [
      '旭日图重做：子扇区收敛父扇区、分支同色系、标签分层与引线外置',
      '漏斗图标签与动效精修；雷达图渐变填充与环刻度标注；散点图点图例',
      '旭日图与矩形树图统一「聚焦子树」悬浮强调',
    ],
  },
  {
    tag: 'v0.3.0',
    date: '2026-09-12',
    title: 'AI 生成引擎与编排',
    bullets: [
      '数据直生图：generateChartSpec 从 CSV / 对象数组自动推断并选型生成图表',
      '叙述注解 annotations[]（callout / delta / region 等五类型）与 emphasis 焦点强调',
      'scenes 分幕编排：自动播放、循环、受控推进可挂滚动叙事',
      'layers 绘制钩子与 #overlay 插槽；lintChartSpec 自检与 buildChartPrompt 提示词契约',
      '行为变化：容器默认去边框、显式 ticks 升级为硬上限、y 轴刻度密度自适应',
    ],
  },
  {
    tag: 'v0.2.0',
    date: '2026-09-12',
    title: '渲染设计升级与配色方案',
    bullets: [
      '数据系列色板与语义色解耦（--ev-color-series-1..8），applySeriesPalette 一键换肤',
      '折线渲染对齐云控制台观感：数据点圆点默认不绘、线宽 1.5、标题左对齐',
      '左留白按刻度标签宽度自适应；新增平滑曲线与 padding 覆写',
    ],
  },
  {
    tag: 'v0.1.x',
    date: '2026-09',
    title: '首个公开版本',
    bullets: ['20+ 图表类型，Canvas 自绘零依赖，主题与暗色跟随宿主，交互与导出内建'],
  },
]
</script>

<style scoped>
.cl-list {
  margin: 6px 0 0;
  padding-left: 18px;
  font-size: 13.5px;
  color: var(--ev-text-secondary);
}
.cl-list li {
  margin: 3px 0;
}
</style>
