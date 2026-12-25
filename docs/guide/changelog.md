# 更新记录

evoke-business-ui 的版本演进，最新在上。完整的变更明细（含行为变化与升级注意事项）
见仓库根目录 CHANGELOG，或 [GitHub Releases](https://github.com/willove/evoke-ui/releases)。

<EbTimeline>
  <EbTimelineItem
    v-for="r in releases"
    :key="r.version"
    :timestamp="r.date"
    :type="r.latest ? 'primary' : undefined"
  >
    <h4 class="cl-title">{{ r.version }} · {{ r.title }}</h4>
    <ul class="cl-list">
      <li v-for="b in r.bullets" :key="b">{{ b }}</li>
    </ul>
  </EbTimelineItem>
</EbTimeline>

<script setup>
const releases = [
  {
    version: 'v3.0.0',
    date: '2026-12-25',
    title: '核心原语升级至 Reka UI · 浮层栈 Esc 仲裁 · 表单服务端错误与首错聚焦 · 新增行动门控/口径/构成条组件',
    latest: true,
    bullets: [
      'Dialog/Drawer/Select/Dropdown/Tabs/Popover/Tooltip/Popconfirm/ContextMenu/Segmented/Checkbox/Radio/Switch/Slider/ConfigProvider 底层升级至 Reka UI 2.12，保留 Eb* API 与 eb-* 类名契约；peerDependencies.vue 调整为 >=3.5.22，新增运行时依赖 reka-ui',
      '修复非模态 Dialog/Drawer 误标 aria-modal=true 与圈禁 Tab（D1）、嵌套浮层一次 Esc 关闭多层（D2，自绘选择器面板统一接入全局层栈 registerOverlayLayer）、焦点可见性误判（D3）、嵌套语言包局部覆盖掉回中文（D6）',
      'EbForm 新增服务端 errors 按字段注入并在编辑后自动清除、提交失败默认聚焦首个无效字段、validationMode 与失败后变更复验；EbFormItem 兼容 name 别名与 description 描述区；Drawer 支持 modal=trap-focus、snapPoints 与带 reason 的关闭拦截',
      '新增 EbGateAction（行动门控与解锁原因）、EbProvenance（口径与可信来源）、EbCompositionBar（未知占比独立编码构成条）三个组件；Agent Bridge 导出 confirmMark/secretMark/hiddenMark/createEvokeAgent 等',
      '契约 components.json 扩展至 158 项（155 stable + 3 proposed），同步 selection、class-owners 与生成文档；Table/Pagination/Tree/Upload/Transfer/formatNumber/v-copy/Qrcode 等实测缺陷一并修复',
    ],
  },
  {
    version: 'v2.3.0',
    date: '2026-12-25',
    title: '按钮柔色变体与表单富标签 · 壳层白底灰突出与收起态 · Widget 边框与智能高度 · 12 配方与模板重构',
    bullets: [
      'EbButton 新增 variant（soft/subtle/outline 等柔色与线框族），Card/Widget 新增 description、Switch 新增 label/description 富标签，输入框聚焦 3px 柔光环、进度环双行等宽数字',
      '浅色画布 #f6f7f9 与白卡明度分层（Card/SectionCard/StatCard 默认无外框，Widget 保留默认外框），Widget 纯文字内容自适应高度、带迷你图自动伸展贴底（新增 min-height prop）',
      '侧栏改为白底灰突出（与顶栏连成 L 形白壳），--eb-sidebar-* 令牌集中可在 html:root 自定义；修复收起态品牌区顶死与底部文字溢出，收起态保留头像与明暗切换',
      'Segmented 浅色轨道独立令牌清晰可辨、表格分页不贴底边且单页隐藏规则配套示例修正；12 个业务配方骨架、9 个场景模板与 admin 脚手架统一重构，contracts 与骨架随包发布',
    ],
  },
  {
    version: 'v2.2.0',
    date: '2026-12-16',
    title: '随包校验内核 · AST 结构与槽位 · 条件必需与偏离 · 存量迁移',
    bullets: [
      '新增 @wil-works/evoke-business-ui/spec 导出（scripts/spec）、contracts/class-owners.json 与令牌样式源随 npm 包发布，安装态项目即可执行原生控件 / 硬编码色 / 刻度等深度静态规则',
      'verify 结构检查改用 Vue AST（注释/字符串标签不算数）并补必需槽位校验；Pug 模板明确报 pug-template；配方支持 requiredWhen 条件必需与 plan/页面偏离 warning，summary 标明 scope / partial / unchecked',
      '修复三个工作区骨架 Inspector 打不开的运行时问题；settings-form 无枚举字段不再强制 EbSelect；order-approval 配方角色与骨架对齐',
      '新增存量页面迁移 adopt、旧版包 legacy-package 升级提示与 migrate-tokens 命名迁移命令；文档与生成契约文档同步更新',
    ],
  },
  {
    version: 'v2.1.0',
    date: '2026-12-16',
    title: 'Agent 配方契约与治理 · 业务页面配方补齐到 12 组',
    bullets: [
      '新增 contracts/agent.json 并从包路径可解析，contracts 随 npm 包发布；配方成为框架内可发现、可校验、可治理的一等资产',
      '业务配方补齐到 12 组：workspace-list / workspace-detail / workspace-board / dashboard-overview / order-approval / step-form / settings-form / audit-log / kpi-card / progress-ring / ranking / trend-widget，均配专属骨架与选型表',
      '修复旧配方骨架缺失、共享骨架与配方重叠问题；schema 增加 version / updatedAt / status / replacedBy 元数据与陈旧、漂移、重叠、废弃、覆盖率审计规则',
      '覆盖观测：配方直接覆盖 32/155 组件（约 21%），叠加 selection 选型表后合计约 68%；文档站新增设置表单、审计日志示例与全屏实时示例',
    ],
  },
  {
    version: 'v2.0.0',
    date: '2026-12-15',
    title: '代号「NG」全面改名：默认外观与 appearance、契约迁至 contracts',
    bullets: [
      '破坏性命名：旧代号「NG」从代码、契约与文档退场，统一称「默认外观」、机器标识符为 appearance；--eb-ng-* 过渡别名表删除（1.2.0 立的「一个 minor 后删」到期），类名 eb-* 与令牌 --eb-* 为现名',
      '路径收敛：ng/ 契约目录改名 contracts/（scale.json / schema / recipes / skeletons），spec:check / spec:contract / spec:verify / spec:docs 取代旧脚本名；页面标记改 <!-- recipe: x -->',
      '令牌与视觉：浅色边框拆四档（行线 / 容器外框 / 控件描边 / 悬停），减法清掉描边+投影叠用等六类装饰，密度开关合并入 data-eb-density',
      '浮层与动效：Popper / Dialog / Drawer / Inspector 统一「半透明底 + 高斯模糊」遮罩与一套时长曲线令牌，浮层按打开顺序取 z-index 层级',
      '新组件 EbTracker 状态历史条 / EbBarList 排名条列表；机器契约组件数扩至 155 条并新增 16 组选型表',
    ],
  },
  {
    version: 'v1.4.0',
    date: '2026-12-15',
    title: '浮层遮罩与动效统一、页面头与描述列表修复、线令牌五档',
    bullets: [
      'EbPopover / EbPopper 新增 modal（默认关）与 modal-blur，EbDialog / EbMessageBox 默认带模糊遮罩；EbInspector 支持 modal 压暗、锁滚动与从右滑入',
      '加载遮罩、图片查看器、操作表、移动端面板统一为「半透明底 + 2px 模糊」，Tour 保持挖洞不模糊',
      '修复「有些组件没有动效」的根因：--eb-duration-base / -slow 被写成自引用导致过渡静默失效；新增 --eb-motion-* 五令牌与 .eb-fade / .eb-zoom 预设',
      'EbDescriptions 按容器宽度自动降档、label 列去灰底；线令牌补齐第五档 --eb-border-on-fill；EbPageHeader 标题不再被宿主样式撑开',
    ],
  },
  {
    version: 'v1.3.1',
    date: '2026-12-14',
    title: '契约导出收口：selection.json 与 skeletons 登记进 exports',
    bullets: [
      '修复 1.3.0 的打包遗漏：selection.json 进了包但 exports 未登记，按包路径导入报 MODULE_NOT_FOUND',
      'exports 补 ./contracts/selection.json 与 ./contracts/skeletons/*；新增 contracts-exports.test.js 15 项逐个解析包内契约路径',
    ],
  },
  {
    version: 'v1.3.0',
    date: '2026-12-14',
    title: '契约全量 155 与选型表、浮起层生命周期、布局收口',
    bullets: [
      '机器契约组件可见范围 36 → 155，与 src/index.js 导出双向零差；新增 contracts/selection.json 16 组选型表（rule + misuse）',
      '新增 closeAllOverlays() / openOverlayCount() 统一收起浮起层；EbInspector 无内容不显示，新增 v-model:inspector-open',
      '布局修复：空插槽不再占位、新增 #filters-actions 槽、通栏表格补 --eb-table-edge-pad、操作列宽度按操作数量推算（默认 auto）',
      '检查器新增 flush-table / hand-rolled 两条规则（共 25 条）；文档站版本号改为直接读 package.json',
    ],
  },
  {
    version: 'v1.2.0',
    date: '2026-12-14',
    title: '令牌契约化：去 ng 层级、路径收敛 contracts、密度与边框四档',
    bullets: [
      '破坏性：类名 eb-ng-* → eb-*（无别名，CSS 无法给选择器起别名），eb-old-theme 回退开关删除；令牌旧名保留 --eb-ng-* 别名一个 minor（2.0.0 删除）',
      'ng/ 契约目录改名 contracts/，脚本改名 spec:check / spec:contract / spec:verify / spec:docs，页面标记改 <!-- recipe: x -->',
      '新增 EbInspectorSection 正文排版组件；刻度闭合表 contracts/scale.json、三份页面骨架与 7 条结构断言',
      '边框拆四档并统一表格行高走 --eb-row-h；清掉浮层描边+投影叠用、卡片阴影、Rate 悬停缩放等六类装饰',
    ],
  },
  {
    version: 'v1.1.2',
    date: '2026-12-14',
    title: '浮层层级统一：一套队列，后打开的在上',
    bullets: [
      'EbPopper（Popover/Tooltip 基座）打开时改走全局层级队列取号，不再用随机号——浮层里打开的下拉约八成概率被浮层自身压住的问题修复',
      'EbDrawer / EbDialog / EbActionSheet / EbImageViewer 改为每次打开取号，此前层级由挂载顺序决定，先开着的抽屉会压住随后打开的对话框',
      'EbCommandPalette 不再写死 2400、EbTable 列筛选浮层不再写死 2100，均改为打开时取号',
      '新增 zindex.test.js 锁定规则：对话框/抽屉/动作面板/图片查看器/命令面板每次打开层级递增，后打开的压住此前打开的',
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-12-10',
    title: '图表接入默认外观档：数据图形 8 槽令牌、悬浮面板接管与看板配方',
    bullets: [
      '数据图形令牌扩到 8 槽（明暗双色）：--ev-color-series-1..8 经 :where(html:root) 绑定默认外观色系对应槽位，默认外观下图表配色以色系为准，运行时换主色不再牵动图表',
      'chart-3 槽位由蓝改青（#11a4bc），与图表库色系 registry 做等值测试把守',
      '图表悬浮面板按默认外观规格接管：透明描边、面板圆角与投影（.ec-tooltip.ec-tooltip 覆盖）',
      '机器契约 33→35 组件：statistic 与 progress 登记；EbChart tokens 对齐 8 槽',
      '新增看板配方四则：kpi-card / ranking / progress-ring / trend-widget（contracts/recipes/），图表案例站配套 widgets 演示页',
    ],
  },
  {
    version: 'v1.0.0',
    date: '2026-12-09',
    title: 'v1.0 正式版：设计体系转正为默认主题，原版降级为 old',

    bullets: [
      '设计体系转正为 1.0 默认外观：引入 @wil-works/evoke-business-ui/styles 即生效，石墨黑主按钮、靛蓝强调色、收紧的圆角与描边层级、明暗双色覆盖全部组件；如需保留 0.x 旧版外观，在 <html> 添加 eb-old-theme 类即可完整退回（**该开关已在 1.1 下线**）',
      '新增六个中后台组合骨架组件：EbAppShell、EbDataWorkspace、EbInspector、EbWidget、EbBoard、EbBoardCard，支持窄屏自动折行、停靠上下文面板、可选叠纸外观（setStacked）与机器可读组件契约',
      '大版本历史负债清理：移除废弃别名与旧兼容属性（EbListy、EvChart 双注册、EbLoading.fullscreen、EbMessage/EbNotify.closeAll、Pagination/Tabs/Table/Checkbox/Link/Tree/Icon/Carousel 等旧接口），全站水合告警清零',
      '多轮交互与细节修复：Table 普通对象勾选高亮、DataTable 默认操作列 136px、Textarea 涟漪外包、Select/DatePicker 移动端底部面板 appendToBody 与退出交互、Drawer 默认外框与遮罩虚化、AppLayout/Menu 窄屏抽屉展开与桌面折叠对齐',
      '文档站主入口升级为 v1.0 新版（活体演示首页、⌘K 键盘搜索、右侧本页目录、面包屑与上下篇），0.x 旧版外观与示例保留在 /old/ 存档入口',
    ],
  },
  {
    version: 'v0.14.2',
    date: '2026-12-06',
    title: '折叠菜单：图标落到中轴，文案写法不再残留',
    bullets: [
      '折叠态图标按 (容器宽 − 图标宽) / 2 定位，图标宽由组件实测：16/18/20/24px 都对准中轴，侧栏 64/80/自定义宽度无需配置',
      '不用 justify-content:center——切换是瞬时的，实测折叠第一帧图标位移约 88px；padding 可过渡，收起全程与中轴漂移 ≤0.01px',
      '菜单项文本节点（含 v-for 片段）统一归一化为 span：<eb-menu-item>文案</eb-menu-item> 与 <eb-sub-menu title="…"> 折叠后不再残留',
      'EbAppLayout 折叠态清除菜单/logo/底部收起按钮的 10px 左右内缩，三个位置落同一条中轴；折叠态隐藏分组标题',
    ],
  },
  {
    version: 'v0.14.1',
    date: '2026-12-01',
    title: '激活项不响应 hover：交互状态契约成文',
    bullets: [
      '激活/选中项不再接受指针 hover 的底色与字色改写：分段控制器、时间选择、纵向菜单、下拉选项统一收口',
      'Select 的键盘高亮仍保留底色（键盘用户的位置提示），仅在「指针悬浮 + 已选中」时抑制',
      'Cascader 的 in-active-path 由 hover 驱动展开，不属于持久选中态，hover 反馈保留',
      'hover 排除条件用 :where() 包裹，选择器权重不变；宿主自定义 hover 底色（如侧栏 --eb-sidebar-hover-bg）不受影响',
    ],
  },
  {
    version: 'v0.14.0',
    date: '2026-11-30',
    title: '暗色模式记住选择，未选择时跟随系统',
    bullets: [
      'useDarkMode 记住选择：切换写入 localStorage（默认键 eb-theme），刷新后保留；从未选择过时跟随系统 prefers-color-scheme，系统主题变化实时生效',
      '初始值优先级：localStorage 记忆 → 宿主预置 html.dark → 系统偏好 → 浅色；外部脚本改 html.dark 仍会同步内部状态',
      '新增 useDarkMode({ storageKey, followSystem }) 选项，storageKey: null 可关闭落盘；新增 initDarkMode() 供挂载前应用',
      '升级提示：0.x 的 caret 不会自动跨 minor，依赖方需把 @wil-works/evoke-business-ui 显式升到 ^0.14.0',
    ],
  },
  {
    version: 'v0.13.0',
    date: '2026-11-28',
    title: '消费方反馈批：tabs 选中条跟随 / 权限隐藏语义 / 对话框内滚 / 相对时间方向',
    bullets: [
      'tabs 选中条现在跟随标签内容：改为逐项观察 .eb-tabs__item，异步数值（「开发中 3」）到达后自动对齐，内容撑到溢出也会及时进入横向滚动；新增 updateActiveBar() 方法作手动出口',
      'v-permission 默认从「移除元素」改为「隐藏元素」：移除会拿走 Vue 的插入锚点，旁边有 v-if 兄弟节点时下一次更新抛 NotFoundError；mode: \'remove\' 仍保留。顺带修好 ConfigProvider 权限对指令不生效、动态权限码不重算两处问题，隐藏模式下权限回来可恢复',
      'EbDialog 改为三段式弹性布局：内容超高时只有正文滚动，标题与底部按钮常驻视口（实测 800px 视口下 footer 从 2024px 回到 665px），不再需要消费方自己包 max-height',
      'formatRelativeTime 支持将来时间（「3 分钟后」），跨天改按日历日差判断，47 小时前不再被写成「昨天」',
      'tabs 补全 APG tab pattern：tablist / aria-controls / aria-labelledby / aria-disabled，tabindex 改 roving，补 Space 激活——Tab 键不再逐个穿过所有标签',
      'select 的受控契约写进文档：显示值全部由 modelValue 派生，只写 :model-value 不写回时界面停在旧值，属设计行为',
    ],
  },
  {
    version: 'v0.12.0',
    date: '2026-10-11',
    title: 'Splitter resize 来源标记 + 菜单收起图标漂移修复',
    bullets: [
      'EbSplitter 的 resize 载荷扩为 [占比数组, { source }]：user（拖拽/键盘/折叠）与 system（挂载初始化、容器重分摊的合成值）——需要把尺寸写回持久化的消费方必须过滤 system，否则慢加载下会把量测固化成声明尺寸写坏布局',
      '修复菜单收起动画期间图标被残余文字宽度推着漂移、动画末尾才落位的问题：折叠态宽度改 width:100% 跟随侧栏过渡，菜单项改 flex-start + 固定 padding-left，图标全程不动',
    ],
  },
  {
    version: 'v0.11.0',
    date: '2026-09-26',
    title: 'Splitter 拖拽条键盘 resize',
    bullets: [
      '拖拽条增加键盘语义：role="separator" + tabindex + aria-valuenow/min/max，方向键按 keyboardStep（新 prop，默认 8px）调整，Home/End 到 min/max，与拖拽共用同一套夹角；组字中不响应',
    ],
  },
  {
    version: 'v0.10.0',
    date: '2026-09-26',
    title: '语义图标集 438 → 441 + 文档计数守卫',
    bullets: [
      'Remix 语义图标集新增 3 个（441），hero 徽标、图标页正文与总览页的计数一并对齐源数据',
      '新增 docs-theme-icons 守卫：文档里写死的图标计数必须等于生成集实际键数，模板与 md 用到的名字必须能解析，防止改名后渲染成空白',
    ],
  },
  {
    version: 'v0.9.0',
    date: '2026-09-22',
    title: '对话家族独立成包 + 文档独立分区',
    bullets: [
      'AI 对话家族（对话窗口 / 消息体 / 各类卡片 / 工具调用 / 沙箱预览等 35 个组件）整族迁出到新包 @wil-works/evoke-chat，按需安装——不用对话能力的项目不再带 marked 与 highlight.js',
      '底座补 ./locale 子路径导出与 useLocale / usePlatform / isImeComposing / inBrowser 四个公共接缝；注册组件 182 → 147',
      '对话文档从组件侧栏独立成顶栏「AI 对话」分区（/chat/*），旧地址留跳转桩；子组件页补齐 17 个示例',
      '一批交互修复：消息控制行并排、时间戳移到消息下方且悬浮显示、头像昵称可分侧隐藏、输入区 130 → 96px、工作台撑满容器、回底按钮固定可视区底部、长会话虚拟滚动不再叠压、附件图标按类型匹配并配色',
    ],
  },
  {
    version: 'v0.8.0',
    date: '2026-09-17',
    title: 'EbContextMenu 右键菜单',
    bullets: [
      '新增 EbContextMenu：区域右键在光标处弹出，items 配置驱动，支持图标、禁用、分隔线、危险色与一级子菜单',
      '子菜单独立挂载不被父菜单裁切，视口边缘自动翻边并钳位，超长菜单内部滚动',
      '命令式 open(event | {x,y}, itemsOverride?) 按目标复用同一菜单实例，close / visible 程序化控制显隐',
    ],
  },
  {
    version: 'v0.7.0',
    date: '2026-09-16',
    title: 'EbOtpInput 验证码输入框 + EbTablePage 表格页',
    bullets: [
      '新增 EbOtpInput：方框式逐位输入自动前进，任意框粘贴整段验证码自动分配，masked 掩码与 number/text 双类型，iOS one-time-code 自动填充',
      '新增 EbTablePage 表格页：页头 / 查询区 / 工具栏 / 表格分页四区一体，request 数据代理驱动分页排序筛选与查询重置联动',
      'EbDataTable 新增 fit 高度自适应：撑满剩余空间、表格内部滚动，与 virtual 组合承载万级满屏表格',
      'utils / composables / directives / 命令式 API 全量迁移 TypeScript，公共类型（MessageOptions / TableData 等）随 d.ts 分发',
    ],
  },
  {
    version: 'v0.6.0',
    date: '2026-09-15',
    title: '类型声明、按需导出与键盘可达性收口',
    bullets: [
      '153 个组件 + 4 个命令式 API 全量 d.ts 类型（vue-tsc 产物），主入口与子路径导入均有编辑器补全',
      '按需子路径导出：import EbButton from .../button 只解析该组件与其依赖，不触达其余组件',
      '运行时依赖全量外置，主入口从 2.4MB 降至 72KB（gzip 17KB），消除双份 dayjs/highlight.js',
      '键盘与读屏收口：menu/tabs/select/table 方向键导航 + combobox/listbox 语义 + focus trap 圈闭六例回归',
      'rate / radio / tag 默认色跟随明暗主题；组件文档 112/112 全覆盖',
    ],
  },
  {
    version: 'v0.5.0',
    date: '2026-09-13',
    title: '磨砂参数化与稳定性',
    bullets: [
      '磨砂组件新增 saturate / tint 参数，与 blur 一致按组件独立调节质感',
      '磨砂开关支持 global:false 局部作用域，多个局部演示互不干扰',
      '弹层滚动锁定升级：经典滚动条环境下，弹层打开时固定顶栏与横幅不再横跳',
      '修复通知（EbNotify）同列堆叠在特定渲染场景下偏移失效的问题',
    ],
  },
  {
    version: 'v0.4.1',
    date: '2026-09-13',
    title: 'README 开发中警示',
    bullets: ['README 头部加「开发迭代中，请勿用于生产环境」警示，无代码变化'],
  },
  {
    version: 'v0.4.0',
    date: '2026-09-12',
    title: '图表配色接入主题体系',
    bullets: [
      '主题工具新增 setSeriesPalette / clearSeriesPalette：整体切换图表数据系列配色，图表即时重绘',
      'EbConfigProvider 新增 series prop（≤8 色数组），支持持久化联动',
      '图表模板同时支持 <ev-chart> / <eb-chart> 双注册名',
    ],
  },
  {
    version: 'v0.3.2',
    date: '2026-09-11',
    title: '交互细节修复',
    bullets: [
      '修复 Tooltip 箭头亚像素渲染下的菱形残角，与暗色模式气泡白底白字不可读的问题',
      'card / dialog / drawer / section-card 新增 blur 磨砂强度 prop',
      'Card 悬浮反馈降噪：边框不再用强调色、移除位移动效',
    ],
  },
  {
    version: 'v0.3.1',
    date: '2026-09-11',
    title: 'README 更名同步',
    bullets: ['随 0.3.0 更名的 README 修正（仅文档，无代码变化）'],
  },
  {
    version: 'v0.3.0',
    date: '2026-09-11',
    title: '全线更名 eb-*（破坏性）',
    bullets: [
      '组件名、类名、令牌、事件与持久化键整体 Ev* → Eb* / ev-* → eb-*',
      '图表改为依赖独立包 @wil-works/evoke-charts，对外以 EbChart 提供，与业务主题、暗色、运行时换肤自动联动',
      '主题切换移至顶栏；输入涟漪升级为实体色层',
    ],
  },
  {
    version: 'v0.2.0',
    date: '2026-09-11',
    title: '主题动态配置体系',
    bullets: ['主题动态配置、预设与持久化，暗色感知梯度与语义色'],
  },
]
</script>

<style scoped>
.cl-title {
  margin: 0 0 4px;
  font-size: 14.5px;
  font-weight: 600;
}
.cl-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13.5px;
  color: var(--eb-text-color-regular);
}
.cl-list li {
  margin: 3px 0;
}
</style>
