# 组件注册表

契约版本：`ng-0.3` · 组件：158 个 · 状态：`stable`

覆盖全部对外导出的组件，含结构性子件；每条 useWhen / avoidWhen 指向具体替代，供选型判断。

| 组件 | 分类 | 状态 | 用途 |
| --- | --- | --- | --- |
| `EbAppLayout` | composition | stable | 空白应用底架：侧栏、顶栏与内容区，菜单与顶栏内容全部由插槽注入，移动端侧栏转为抽屉。 |
| `EbAppShell` | composition | stable | 提供应用壳结构：浮层窗口、分组侧栏、顶栏与内容区，不拥有业务数据。 |
| `EbAppToolbar` | composition | stable | 列表页顶部的标准工具栏：内置搜索框，左侧筛选插槽与右侧动作插槽。 |
| `EbAside` | composition | stable | 应用布局的侧边栏区块：宽度可调，通常与顶栏、主内容、底栏搭配。 |
| `EbAuth` | composition | stable | 权限判定的组件形态：按权限码决定渲染默认内容还是回退内容，与权限指令和组合式函数同源。 |
| `EbBoard` | composition | stable | 按阶段分列的任务看板：列头、列体，以及窄容器下按容器宽度自动折行。每排列数由容器宽度决定，超出自动换行排布，无需横向拖拽。 |
| `EbBoardCard` | composition | stable | 看板卡片：编号与优先级、标题与补充信息、上级、截止、负责人与评论日期，一张卡讲清一件事。 |
| `EbBorderBeam` | composition | stable | 装饰性流光边框：光带沿边框旋转，纯样式动画，用于告警卡片与大屏聚焦。 |
| `EbCard` | composition | stable | 信息聚合的卡片容器：头部、内容区与底部插入区，悬浮时边框微深并浮现投影，适合仪表盘、列表与详情等信息块。 |
| `EbCol` | composition | stable | 24 栅格的列容器：须配合行使用，控制占比、偏移与断点表现。 |
| `EbConfigProvider` | composition | stable | 为组件树提供全局默认配置：尺寸、运行时主题色、语义色、密度、语言包与权限集合。 |
| `EbContainer` | composition | stable | 应用布局的 flex 容器：与顶栏、侧栏、主内容、底栏区块搭配搭建后台框架。 |
| `EbDataWorkspace` | composition | stable | 组织页头、挂件区、视图切换、筛选、选择、主内容和 Inspector，统一任务页结构。挂件区为四列换行栅格（可整槽省略）；Inspector 默认浮层覆盖，传 inspector-mode="push" 时作为流内右栏与主内容并排占宽。 |
| `EbDivider` | composition | stable | 区隔内容的分割线，渲染为 role=separator 的容器，支持水平与垂直方向及带文案的分割。 |
| `EbFooter` | composition | stable | 应用布局的底栏区块：高度可调，通常与顶栏、侧栏、主内容搭配。 |
| `EbHeader` | composition | stable | 应用布局的顶栏区块：高度可调，通常与侧栏、主内容、底栏搭配。 |
| `EbInspector` | composition | stable | 承载当前项上下文，桌面停靠在内容区右侧，窄屏转为抽屉。 |
| `EbInspectorSection` | composition | stable | 上下文面板正文里的一个分区：可选标题与一句说明、一组内容、一组就地动作，分区之间只靠留白分隔。 |
| `EbMain` | composition | stable | 应用布局的主内容区块：自身不限定尺寸，弹性空间交给外层布局分配。 |
| `EbPageHeader` | composition | stable | 页面顶部标准头：返回入口、面包屑、主标题、状态标签、副标题、右侧动作与底部附加区。 |
| `EbParagraph` | composition | stable | 排版段落：控制行数与省略、行间距与复制，用于成段正文。 |
| `EbRow` | composition | stable | 24 栅格的行容器：与列搭配使用，栏距通过提供值下发给列生成左右内距。 |
| `EbScrollbar` | composition | stable | 自绘滚动条容器：细滚动条与页面观感一致，支持横向与纵向，可用 native 退回系统滚动条。 |
| `EbSectionCard` | composition | stable | 带标题头的区块容器：标题加右侧操作区加内容体，用于在页内框定一块内容（图表区、表单组、列表段）。 |
| `EbSpace` | composition | stable | 间距组件：基于 gap 为子元素插入统一间隔，避免逐个写外边距，子节点自动包裹为独立项。 |
| `EbSplitter` | composition | stable | 可拖拽的分栏容器：子面板自渲染拖拽条，尺寸在最小与最大之间互不越界，支持面板折叠。 |
| `EbSplitterPanel` | composition | stable | 分栏的单面板：声明初始尺寸、最小最大限制与可折叠性。 |
| `EbTablePage` | composition | stable | CRUD 列表页的整页封装：页头、查询区、工具栏、表格与分页四区一体，由 request 数据代理驱动翻页与查询。 |
| `EbText` | composition | stable | 基础文本排版组件：type 提供语义配色，size 控制字号，truncated 控制截断，支持复制。 |
| `EbTitle` | composition | stable | 排版标题：按级别渲染对应层级的标题元素，支持可复制文本。 |
| `EbWatermark` | composition | stable | 内容保护：在容器上平铺文字或图片水印，默认覆盖整个父容器区域，用于防止敏感页面截图外泄。 |
| `EbWidget` | composition | stable | 任务页与看板挂件卡：统一图标标题、说明、工具/动作位与 footer，并内建 default/loading/empty/error 状态及 refreshing 后台刷新提示。 |
| `EbAffix` | navigation | stable | 把元素钉在可视区间：滚动越过后固定在指定距顶或距底位置，常用于工具栏与操作条常驻。 |
| `EbAnchor` | navigation | stable | 长页面区块导航：滚动时自动高亮当前区块，点击平滑滚动到目标位置，带滑动轴线指示。 |
| `EbAnchorLink` | navigation | stable | 锚点的单项：声明目标区块与显示标题。 |
| `EbBacktop` | navigation | stable | 返回顶部按钮：滚动超过阈值后出现在右下角，可指定滚动容器。 |
| `EbBreadcrumb` | navigation | stable | 层级导航链：展示当前位置到根的路径，支持字符或图标分隔。 |
| `EbBreadcrumbItem` | navigation | stable | 面包屑的单层：承载一层路径的文本与跳转。 |
| `EbCollapse` | navigation | stable | 折叠面板容器：把内容收进可展开的区域，支持手风琴模式与单项禁用，展开状态可受控。 |
| `EbCollapseItem` | navigation | stable | 折叠面板的单面板：标题可点击切换，内容位于默认插槽。 |
| `EbCommandPalette` | navigation | stable | 通过键盘检索和执行页面命令。 |
| `EbLoadMore` | navigation | stable | 移动端加载更多：滚动到底部自动加载或点击加载，管理加载中与没有更多两种文本状态。 |
| `EbMenu` | navigation | stable | 导航菜单容器：纵向或横向排布，支持子菜单、分组、折叠与唯一展开，可接管路由跳转。 |
| `EbMenuItem` | navigation | stable | 表达应用主导航中的单个入口。 |
| `EbMenuItemGroup` | navigation | stable | 把主导航条目按职能分组，组标题可折叠，长菜单保持可扫读。 |
| `EbNavBar` | navigation | stable | 移动端顶部导航栏：返回入口、标题与右侧动作，替代面包屑承担层级回退。 |
| `EbPagination` | navigation | stable | 分页器：展示页码与总数，支持每页条数切换与省略折叠。 |
| `EbPullRefresh` | navigation | stable | 移动端下拉刷新：在触屏上向下拖动触发刷新，带拉动与释放两段文案与成功停留。 |
| `EbSegmented` | navigation | stable | 在两到五个互斥视图或筛选之间切换。 |
| `EbStep` | navigation | stable | 步骤条的单步：声明标题、描述与图标，状态由父级按当前索引推算。 |
| `EbSteps` | navigation | stable | 按步骤完成任务的导航条：由 eb-step 声明各步，容器按当前索引推算每步的完成与进行中状态。 |
| `EbSubMenu` | navigation | stable | 承载可展开的二级导航，父级表达分组，子级表达具体页面。 |
| `EbTabPane` | navigation | stable | 标签页的单页容器：只在 EbTabs 内使用，承载一个标签对应的内容。 |
| `EbTabbar` | navigation | stable | 移动端底部标签栏：固定底部切换几个主要页面，支持徽标与安全区内距。 |
| `EbTabbarItem` | navigation | stable | 底部标签栏的单项：声明图标、文案、徽标与禁用状态。 |
| `EbTabs` | navigation | stable | 标签页容器：在同一区域内切换多块并列内容，支持可关闭、可增删与懒加载。 |
| `EbAuditTimeline` | data | stable | 面向操作审计的时间线：操作者头像按名字稳定取色，时间放轴对侧，字段级 diff 可展开查看变更前后值。 |
| `EbAvatar` | data | stable | 表达用户或对象身份。 |
| `EbAvatarGroup` | data | stable | 头像组容器：统一注入尺寸与形状，并把相邻头像叠压排列，超出数量时折叠。 |
| `EbBadge` | data | stable | 出现在按钮、图标、头像等元素右上角的徽标：value 展示数字或文本，max 超限显示 max+，可退化为小红点。 |
| `EbBarList` | data | stable | 标签后带占比条的排行形态：排名序号、名称、条与数值，条长以最大值为基准，适合热门页面与来源占比。 |
| `EbCalendar` | data | stable | 月与年双模式日历面板：支持事件标记、禁用日期、周起始日切换与范围限制，可用于日程概览或轻量排期。 |
| `EbCarousel` | data | stable | 轮播容器：自动播放、指示器、悬停箭头、垂直方向与手动控制，子项必须使用 eb-carousel-item。 |
| `EbCarouselItem` | data | stable | 轮播的单页容器：只在父级 EbCarousel 内使用，自身承载一屏内容。 |
| `EbCellStack` | data | stable | 表格单元格的双行排版：主行加粗、副行浅灰省略，多数场景可直接用 DataTable 列的 stack 函数。 |
| `EbChart` | data | stable | 在挂件与面板内呈现趋势、占比和分布，随主题令牌换色。 |
| `EbColumnSettings` | data | stable | 表格列设置触发器：列显隐复选与拖拽排序，提供存储键时自动持久化，列定义变化后自动收敛。 |
| `EbComment` | data | stable | 审批意见与工单回复：作者、头像、时间、内容与操作区，回复插槽可嵌套自身形成缩进层级。 |
| `EbCountdown` | data | stable | 目标时刻倒计时：到点停在零值并触发结束事件，与数值展示同族排版，可并排使用。 |
| `EbCreditsProgress` | data | stable | 额度条形进度：栅格细条墙按容器宽度自适应根数，配合刷新周期头与用量剩余脚注，适合席位、Credits、存储等配额展示。 |
| `EbDataTable` | data | stable | 展示高密度业务数据，处理选择、排序、分页与行操作。 |
| `EbDescriptions` | data | stable | 以表格化列表展示成组的只读字段，常用于详情页与审计信息等只读场景。 |
| `EbDescriptionsItem` | data | stable | 描述列表的字段声明：结构性子件，自身不渲染 DOM，只把标签与值交给父级 EbDescriptions 渲染。 |
| `EbDetailDescriptions` | data | stable | items 配置式的详情描述：值从 data 对象按路径自动取，支持 formatter 与按名分发插槽，基于 EbDescriptions 渲染。 |
| `EbGanttProgress` | data | stable | 甘特式阶段进度柱：各阶段按已完成、进行中与待开始呈现不同高度与配色，贯穿连接线表达整体推进比例。 |
| `EbIcon` | data | stable | 提供成套、单色的界面图标。 |
| `EbImage` | data | stable | 图片容器：填充模式、加载占位、懒加载、加载失败占位与圆角，传入预览列表后点击可全屏预览。 |
| `EbJsonViewer` | data | stable | JSON 结构化展示：语法着色、层级折叠与一键复制，适合接口调试面板与配置回显。 |
| `EbQrcode` | data | stable | 纯前端生成的二维码：字节模式编码与自动版本选择，可指定尺寸与纠错级别。 |
| `EbStack` | data | stable | 把一组同级对象摞成一叠，逐张查看或取出。 |
| `EbStatCard` | data | stable | 单指标数据卡：图标、标签、数值与涨跌趋势，数值按位翻动，适合看板顶部与列表页头部的关键指标。 |
| `EbStatRow` | data | stable | EbStatCard 的批量编排：items 配置式一次渲染一排指标卡，cols 控制栅格列数。 |
| `EbStatistic` | data | stable | 展示单个核心数值与单位、可选涨跌徽标。 |
| `EbStatusTag` | data | stable | 语义枚举到预设色的状态标签：statuses 声明值到文本与颜色的映射，未命中自动回退兜底色，基于 EbTag 渲染。 |
| `EbTable` | data | stable | 表格基座：列由 eb-table-column 声明并注册到父表格，内置客户端排序、列筛选、多选、展开行与固定列。 |
| `EbTableColumn` | data | stable | 表格的列声明：结构性子件，自身不渲染 DOM，只把列配置注册给父级 EbTable。 |
| `EbTag` | data | stable | 标记分类、状态或轻量元信息。 |
| `EbTimeline` | data | stable | 垂直时间轴，按时间顺序展示一系列节点，支持左右交替、时间戳定位、语义色圆点与自定义节点。 |
| `EbTimelineItem` | data | stable | 时间轴的单个节点：声明时间戳、位置、颜色与自定义圆点。 |
| `EbTracker` | data | stable | 状态页的 uptime 形态：一段一格，颜色表示该周期正常、降级、故障或维护，自旧到新排布。 |
| `EbTree` | data | stable | 层级数据的展示与交互：展开收起、勾选并可选父子联动、选中高亮、搜索过滤与懒加载。 |
| `EbVirtualList` | data | stable | 只渲染可视窗口的长列表基元，支撑万级数据浏览，也被 EbSelect 的虚拟化复用。 |
| `EbButton` | action | stable | 触发单一动作，表达操作层级。 |
| `EbButtonGroup` | action | stable | 按钮组容器：把相邻按钮收成一体，消除组内重复描边与间距。 |
| `EbFloatButton` | action | stable | 固定悬浮操作按钮：可展开子项、带徽标与提示，支持固定在视口或容器内。 |
| `EbFloatButtonGroup` | action | stable | 悬浮按钮组：一个触发器展开一组子按钮，可配置展开方向与位置。 |
| `EbLink` | action | stable | 文字链接：underlined 与语义色控制呈现，disabled 控制可用性，可承载跳转或点击。 |
| `EbAutoComplete` | form | stable | 输入联想：静态候选按前缀过滤，或经异步取数并内置防抖与过期响应丢弃，支持键盘选择。 |
| `EbCascader` | form | stable | 多级层级数据的逐级选择器：按列展开选择，支持搜索、清空、多选标签与自定义字段映射。 |
| `EbCascaderPanel` | form | stable | EbCascader 的面板本体：不带输入框触发器，适合嵌在弹窗、表单空白区或自定义触发器里。 |
| `EbCheckbox` | form | stable | 表达可多选的布尔项。 |
| `EbCheckboxButton` | form | stable | 按钮形态的复选项：与 EbCheckboxGroup 搭配，把多选呈现为分段按钮。 |
| `EbCheckboxGroup` | form | stable | 把一组勾选框收成一个值，统一读写与校验。 |
| `EbColorPicker` | form | stable | 取色器：饱和度与色相面板加预设色板，支持透明度通道与多种色彩格式。 |
| `EbColorPickerPanel` | form | stable | EbColorPicker 的面板本体：不带触发器，用于把取色面板直接摊在页面或弹层里。 |
| `EbDatePicker` | form | stable | 日期选择器：按日、周、月、年或区间选择日期，面板基于日历本体，支持格式化与可清空。 |
| `EbForm` | form | stable | 表单容器：以 model 与 rules 驱动整组校验，统一标签位置、宽度、尺寸与禁用状态。 |
| `EbFormItem` | form | stable | 表单字段容器：承载标签、必填标记、校验状态与错误提示，通过 prop 绑定到 model 上的字段。 |
| `EbImportExportPanel` | form | stable | 批量导入与数据导出的双分区面板：组件本身不做网络请求，选择文件与点击导出都交由消费方处理。 |
| `EbInput` | form | stable | 录入单行文本或数值。 |
| `EbInputNumber` | form | stable | 数值输入：带步进按钮与加减控制，支持精度、范围限制与严格步进。 |
| `EbMention` | form | stable | 在文本域中输入前缀唤起候选面板，选中后插入提及标记，支持键盘导航。 |
| `EbOption` | form | stable | 下拉选项：在 EbSelect 内声明一个可选值，携带标签与禁用状态。 |
| `EbOptionGroup` | form | stable | 下拉选项分组：在 EbSelect 内为一组 eb-option 提供分组标题。 |
| `EbOtpInput` | form | stable | 方框式验证码输入：逐位自动前进与回退，粘贴整段验证码自动分配，支持掩码与数字键盘唤起。 |
| `EbRadio` | form | stable | 在一组互斥选项里选一个。 |
| `EbRadioButton` | form | stable | 按钮形态的单选项：与 EbRadioGroup 搭配，把单选呈现为分段按钮。 |
| `EbRadioGroup` | form | stable | 把一组单选项收成一个值。 |
| `EbRate` | form | stable | 评分：以图标表达等级选择，支持半星、阈值变色与只读展示。 |
| `EbSearchFilter` | form | stable | 查询与重置二合一的筛选表单：按配置声明字段，支持输入框与下拉，内置查询与重置并支持回车触发。 |
| `EbSelect` | form | stable | 从固定选项中选择一个或多个值。 |
| `EbSlider` | form | stable | 滑块：拖动选择区间内的数值，支持双端范围、垂直方向与自定义提示格式。 |
| `EbSwitch` | form | stable | 开关：在两态之间即时切换，支持加载中、激活文案与自定义值。 |
| `EbTextarea` | form | stable | 录入多行文本：用于说明、原因或备注等可能超过一行的字段。 |
| `EbTimePicker` | form | stable | 时间选择器：时、分、秒各为一列滚轮，支持范围选择与任意格式。 |
| `EbTimeSelect` | form | stable | 下拉式固定时间点选择：由起止与步长生成等间隔选项，适合会议安排与班次选择这类离散时间。 |
| `EbTransfer` | form | stable | 双栏数据搬运：勾选左侧候选后移入右侧，支持搜索过滤与单向右移。 |
| `EbTreeSelect` | form | stable | 下拉树选择器：Tree 与选择器的组合，支持单选、多选、过滤与懒加载，触发器可显示已选标签。 |
| `EbUpload` | form | stable | 文件上传：支持点击与拖拽、多选、数量限制、自动或手动上传，并回传进度与结果。 |
| `EbActionSheet` | overlay | stable | 移动端底部动作面板：从底部升起一组操作项，带取消入口与点击后自动收起。 |
| `EbContextMenu` | overlay | stable | 在光标处弹出的上下文菜单：区域内右键即弹出并阻止浏览器默认菜单，支持配置驱动或命令式打开。 |
| `EbDialog` | overlay | stable | 承载需要聚焦完成的短任务。 |
| `EbDrawer` | overlay | stable | 侧滑抽屉：从侧边或底部推入的面板，保留背景上下文，适合详情查看与就地编辑。 |
| `EbDropdown` | overlay | stable | 把低频操作收进点击展开的菜单。 |
| `EbDropdownItem` | overlay | stable | 下拉菜单里的单个命令。 |
| `EbDropdownMenu` | overlay | stable | 下拉菜单的列表容器。 |
| `EbImageViewer` | overlay | stable | 全屏图片预览：多图切换、缩放与旋转，EbImage 的放大预览即由它承载，也可独立挂在自己的触发器上。 |
| `EbPopconfirm` | overlay | stable | 对单一动作做轻量二次确认。 |
| `EbPopover` | overlay | stable | 在触发元素旁展开一块轻量面板，承载筛选或勾选。 |
| `EbPopper` | overlay | stable | 所有浮层共用的定位底座：floating-ui 定位、多种触发方式、延迟显露与自动翻转，业务一般不直接使用。 |
| `EbTooltip` | overlay | stable | 悬停或聚焦后出现的轻量文字提示：十二个方位自适应、空间不足自动翻转、箭头自动锚定。 |
| `EbTour` | overlay | stable | 分步引导：聚光遮罩高亮目标元素，卡片自动避让定位，滚动与缩放时跟随，支持键盘跳过。 |
| `EbAlert` | feedback | stable | 页内提示条：按语义等级展示标题与说明，可带图标与关闭按钮。 |
| `EbEmpty` | feedback | stable | 列表、表格与搜索结果无数据时的占位提示，内置主题变量驱动的插画与暂无数据文案，可自定义插画与描述。 |
| `EbEmptyState` | feedback | stable | 说明当前没有内容，并给出下一步。 |
| `EbMessage` | feedback | stable | 对动作结果提供非阻塞反馈。 |
| `EbProgress` | feedback | stable | 展示单个指标的完成百分比（线性或环形）。 |
| `EbResult` | feedback | stable | 流程终态反馈：成功、失败、警告与 403/404/500 等状态，自带图标与默认文案，操作放在额外区。 |
| `EbSkeleton` | feedback | stable | 骨架屏：在内容到位前用结构占位，支持模板插槽与预设形态，减少加载时的布局跳动。 |
| `EbSkeletonAvatar` | feedback | stable | 头像形态的骨架占位：用于自定义骨架里预留头像尺寸。 |
| `EbSkeletonButton` | feedback | stable | 按钮形态的骨架占位：用于自定义骨架里预留操作区尺寸。 |
| `EbSkeletonImage` | feedback | stable | 图片形态的骨架占位：用于自定义骨架里预留图片区域。 |
| `EbSkeletonInput` | feedback | stable | 输入框形态的骨架占位：用于自定义骨架里预留表单控件尺寸。 |
| `EbSkeletonItem` | feedback | stable | 骨架屏的单个占位块：按形态渲染文本行、图片或按钮轮廓。 |
| `EbSpin` | feedback | stable | 加载指示器：独立指示、包裹内容并加半透明遮罩、或全屏遮罩三种形态，支持延迟显示与进度百分比。 |
| `EbGateAction` | action | proposed | 带行动前提与解锁条件的门控按钮，把未满足的原因与当前状态同屏交代清楚，而不是只给一个禁用态。 |
| `EbProvenance` | data | proposed | 口径与可信来源展示：同屏呈现数值、分母、同比/变化、更新时间与风险口径 caveat。 |
| `EbCompositionBar` | data | proposed | 构成条：展示总量各分段占比，并可单独标出未知/未上报占比与 hatch 纹理。 |

## 槽位、状态与约束

### EbAppLayout

- 用途：空白应用底架：侧栏、顶栏与内容区，菜单与顶栏内容全部由插槽注入，移动端侧栏转为抽屉。
- 适用：需要一个空白侧栏加顶栏的底架；侧栏与顶栏结构需要完全自定义
- 不适用：标准中后台系统需要品牌区、分组菜单、辅助入口、面包屑与页面主操作分区，改用 EbAppShell；局部页面的框架，改用 EbDataWorkspace
- 槽位：`sidebar-logo`、`menu`、`sidebar-footer`、`topbar-left`、`topbar-right`、`default`
- 状态：default、collapsed
- 令牌：`--eb-sidebar-w`、`--eb-header-h`、`--eb-content-pad`
- 禁止：用它替代 AppShell 再手写一套顶栏分区；侧栏放非导航内容

### EbAppShell

- 用途：提供应用壳结构：浮层窗口、分组侧栏、顶栏与内容区，不拥有业务数据。
- 适用：中后台整页入口；需要统一侧栏、顶栏和内容区边界
- 不适用：嵌入式页面或对话框内容；只需要局部布局
- 槽位：`sidebar-logo`、`menu`、`sidebar-utility`、`sidebar-footer`、`topbar-left`、`theme-toggle`、`topbar-search`、`topbar-actions`、`topbar-primary`、`default`
- 状态：default、collapsed
- 令牌：`--eb-sidebar-w`、`--eb-header-h`、`--eb-content-pad`、`--eb-topbar`、`--eb-control-h`、`--eb-shell-gap`、`--eb-sidebar-border`
- 禁止：顶栏放一个以上的强调主操作；把与当前页面主任务无关的操作放进顶栏；在菜单槽位塞非导航内容；用分隔线切分侧栏的品牌、导航与账户区

### EbAppToolbar

- 用途：列表页顶部的标准工具栏：内置搜索框，左侧筛选插槽与右侧动作插槽。
- 适用：列表页需要一条搜索加筛选加动作的工具栏；需要统一搜索框的位置与宽度
- 不适用：页面已经有 EbDataWorkspace 的筛选行，用其 filters 与 filters-actions 槽；需要完整查询表单，改用 EbSearchFilter
- 槽位：`filters`、`actions`
- 状态：default、searchable
- 令牌：`--eb-control-h`、`--eb-space-3`
- 禁止：工具栏里塞超过三个动作；把批量操作放进工具栏而不随选择浮现

### EbAside

- 用途：应用布局的侧边栏区块：宽度可调，通常与顶栏、主内容、底栏搭配。
- 适用：自行搭建框架时需要侧栏区块
- 不适用：标准中后台侧栏，改用 EbAppShell 的侧栏槽位；详情页的临时侧栏，改用 EbDrawer 或 EbInspector
- 槽位：`default`
- 状态：default
- 令牌：`--eb-sidebar-w`、`--eb-surface`、`--eb-border`
- 禁止：用分隔线切分品牌、导航与账户区

### EbAuth

- 用途：权限判定的组件形态：按权限码决定渲染默认内容还是回退内容，与权限指令和组合式函数同源。
- 适用：按钮或操作需要按权限显示；整块区域需要按权限替换为提示
- 不适用：需要的是数据级过滤而非显示控制；权限只是接口返回的字段，直接用条件渲染更直白
- 槽位：`default`、`fallback`
- 状态：granted、denied
- 令牌：`--eb-text-secondary`
- 禁止：用显示控制替代后端鉴权；无权限时静默移除导致布局跳动

### EbBoard

- 用途：按阶段分列的任务看板：列头、列体，以及窄容器下按容器宽度自动折行。每排列数由容器宽度决定，超出自动换行排布，无需横向拖拽。
- 适用：任务按阶段或归属流转；需要同屏比较各列数量与内容
- 不适用：列数少于两个；需要精确对齐数值的比较
- 槽位：`column-header`、`default`
- 状态：default、stacked、wrapping、empty-column
- 令牌：`--eb-surface-subtle`、`--eb-surface-hover`、`--eb-radius-panel`、`--eb-radius-small`、`--eb-stack-h`
- 禁止：看板列内放置非卡片内容；把拖拽与数据逻辑写进看板骨架；窄容器下压扁卡片；让半截列留在视野里

### EbBoardCard

- 用途：看板卡片：编号与优先级、标题与补充信息、上级、截止、负责人与评论日期，一张卡讲清一件事。
- 适用：看板列内的任务、订单或工单；点击后在同屏查看上下文
- 不适用：需要三个以上行内操作；纯展示且不可点击
- 槽位：`meta`、`title`、`aside`、`sub`、`chips`、`footer`
- 状态：default、stacked、hover、focus、selected
- 令牌：`--eb-card-pad`、`--eb-surface`、`--eb-border`、`--eb-surface-subtle`、`--eb-border-strong`、`--eb-primary`、`--eb-stack-h`、`--eb-shadow-card`、`--eb-danger`、`--eb-warning`、`--eb-success`
- 禁止：卡片内放三个以上操作按钮；优先级用底色胶囊与截止胶囊抢视觉；用分隔线切分卡片内部区域；选中时用位移或缩放表达

### EbBorderBeam

- 用途：装饰性流光边框：光带沿边框旋转，纯样式动画，用于告警卡片与大屏聚焦。
- 适用：需要在众多卡片中突出一个正在告警或重点关注的块
- 不适用：普通信息卡片，装饰会稀释层级；同屏需要突出两个以上目标，重点会失效；用户开启了减少动效偏好时不应依赖它传达信息
- 槽位：`default`
- 状态：default、active
- 令牌：`--eb-primary`、`--eb-danger`、`--eb-radius-panel`
- 禁止：同屏多处使用；用它替代真正的状态表达

### EbCard

- 用途：信息聚合的卡片容器：头部、内容区与底部插入区，悬浮时边框微深并浮现投影，适合仪表盘、列表与详情等信息块。
- 适用：多条相关信息需要聚成一个可扫读单元；卡片自身可点击、可拖拽或可悬浮反馈
- 不适用：需要标准标题加右侧操作的分组，改用 EbSectionCard；一屏出现六个以上等大卡片，改用 EbDataTable 或列表；卡片内再放一层卡片
- 槽位：`header`、`default`、`footer`、`title`、`description`
- 状态：default、hoverable、selected
- 令牌：`--eb-bg-color`、`--eb-border`、`--eb-border-color-dark`、`--eb-border-container`、`--eb-card-bg-color`、`--eb-card-border-color`、`--eb-card-border-radius`、`--eb-card-padding`、`--eb-card-shadow`、`--eb-card-shadow-hover`、`--eb-duration-base`、`--eb-ease-out`、`--eb-font-small`、`--eb-font-weight-medium`、`--eb-glass-bg`、`--eb-glass-blur`、`--eb-glass-saturate`、`--eb-radius-lg`、`--eb-space-1`、`--eb-space-4`、`--eb-text-color-primary`、`--eb-text-muted`
- 禁止：等大卡片阵列；卡片里再套卡片；用投影叠加边框表达同一层级的深度

### EbCol

- 用途：24 栅格的列容器：须配合行使用，控制占比、偏移与断点表现。
- 适用：在 EbRow 内声明一列
- 不适用：脱离 EbRow 单独使用；需要固定像素宽度，改用布局令牌
- 槽位：`default`
- 状态：default
- 令牌：`--eb-space-4`
- 禁止：同一行内各列占比之和超过 24 却不换行

### EbConfigProvider

- 用途：为组件树提供全局默认配置：尺寸、运行时主题色、语义色、密度、语言包与权限集合。
- 适用：需要整站统一尺寸或密度；需要注入权限集合供权限指令使用；需要切换语言包
- 不适用：只在个别组件上调整尺寸，用组件自身的 size；需要切换明暗外观，改用主题切换能力而非配置
- 槽位：`default`
- 状态：default
- 令牌：`--eb-primary`、`--eb-control-h`
- 禁止：在一个页面里嵌套多个配置源导致取值不可预测；用配置覆盖单个组件的局部需求

### EbContainer

- 用途：应用布局的 flex 容器：与顶栏、侧栏、主内容、底栏区块搭配搭建后台框架。
- 适用：需要自定义一套布局骨架；需要控制主轴的排布方向
- 不适用：标准中后台框架，改用 EbAppShell；只需要空白侧栏加顶栏的底架，改用 EbAppLayout；只是页面内的分栏，改用 EbSplitter 或栅格
- 槽位：`default`
- 状态：horizontal、vertical
- 令牌：`--eb-header-h`、`--eb-sidebar-w`
- 禁止：用它替代整页框架再手写侧栏与顶栏；嵌套三层以上布局容器

### EbDataWorkspace

- 用途：组织页头、挂件区、视图切换、筛选、选择、主内容和 Inspector，统一任务页结构。挂件区为四列换行栅格（可整槽省略）；Inspector 默认浮层覆盖，传 inspector-mode="push" 时作为流内右栏与主内容并排占宽。
- 适用：列表、审批、工单等数据任务页；需要同屏列表与上下文
- 不适用：纯展示页；单表单流程
- 槽位：`aside`、`actions`、`widgets`、`views`、`views-actions`、`filters`、`selection-actions`、`default`、`loading`、`empty`、`empty-actions`、`error`、`inspector-header`、`inspector`、`inspector-footer`
- 状态：default、inspected、loading、empty、error
- 令牌：`--eb-surface`、`--eb-border`、`--eb-radius-panel`、`--eb-inspector-w`、`--eb-content-pad-x`、`--eb-workspace-max`、`--eb-widget-h`、`--eb-stack-h`
- 禁止：在骨架内硬编码业务请求；默认态同时出现多个强调主按钮；省略 loading / empty / error；页头与挂件区各用一套左右边界；默认 overlay 模式让面板改变主内容宽度；需要并排让位必须显式传 inspector-mode="push"（≤1220px 自动回落模态抽屉）

### EbDivider

- 用途：区隔内容的分割线，渲染为 role=separator 的容器，支持水平与垂直方向及带文案的分割。
- 适用：同组内容之间需要视觉区隔但不换容器；垂直排列的操作之间需要分隔
- 不适用：两块内容本可以分成两个 EbSectionCard；用分割线替代间距能解决的问题
- 槽位：`default`
- 状态：horizontal、vertical
- 令牌：`--eb-border`、`--eb-text-secondary`
- 禁止：用分割线切分侧栏的品牌、导航与账户区；一屏出现大量分割线代替留白

### EbFooter

- 用途：应用布局的底栏区块：高度可调，通常与顶栏、侧栏、主内容搭配。
- 适用：自行搭建框架时需要底栏区块
- 不适用：页面内的表单吸底操作，改用 EbAppToolbar 或固定操作条
- 槽位：`default`
- 状态：default
- 令牌：`--eb-surface`、`--eb-border`
- 禁止：把主操作藏在底栏角落

### EbHeader

- 用途：应用布局的顶栏区块：高度可调，通常与侧栏、主内容、底栏搭配。
- 适用：自行搭建框架时需要顶栏区块
- 不适用：标准中后台顶栏，改用 EbAppShell 的顶栏槽位；页面级标题区，改用 EbPageHeader
- 槽位：`default`
- 状态：default
- 令牌：`--eb-header-h`、`--eb-surface`、`--eb-border`
- 禁止：在顶栏放一个以上的强调主操作

### EbInspector

- 用途：承载当前项上下文，桌面停靠在内容区右侧，窄屏转为抽屉。
- 适用：列表行或卡片需要查看并处理详情；不希望跳页丢失列表状态
- 不适用：需要复杂多级页面；内容与当前项无关
- 槽位：`header`、`default`、`footer`
- 状态：open、closed、docked
- 令牌：`--eb-inspector-w`、`--eb-header-h`、`--eb-shadow-overlay`、`--eb-inspector-modal-blur`、`--eb-mask-bg`
- 禁止：同时打开多个 Inspector；在 Inspector 内再嵌套抽屉；停靠态盖住主内容而不让工作区让位

### EbInspectorSection

- 用途：上下文面板正文里的一个分区：可选标题与一句说明、一组内容、一组就地动作，分区之间只靠留白分隔。
- 适用：面板正文要分成说明、字段、记录、能做什么几段；同一份详情在不同页面复用，需要一致的段落节奏；某一段末尾有就地操作（领取、标记、查看证据）
- 不适用：正文只有一段内容，直接放进面板即可；需要可折叠的整块内容，用 EbSectionCard；整块面板的主操作——那属于 EbInspector 的 footer
- 槽位：`title`、`meta`、`default`、`actions`
- 状态：default
- 令牌：`--eb-text`、`--eb-text-secondary`、`--eb-text-muted`、`--eb-font-body`、`--eb-font-small`、`--eb-space-2`、`--eb-space-3`
- 禁止：分区之间加分隔线或描边——面板本身已经是一个面；给分区加底色或圆角，做出卡片套卡片；把对象名放进分区标题——那是面板头的事；在分区里右对齐一排按钮抢占面板主操作的位置

### EbMain

- 用途：应用布局的主内容区块：自身不限定尺寸，弹性空间交给外层布局分配。
- 适用：自行搭建框架时需要主内容区域
- 不适用：标准中后台内容区，改用 EbAppShell 或 EbDataWorkspace
- 槽位：`default`
- 状态：default
- 令牌：`--eb-content-pad`
- 禁止：在主内容区里再手写一层容器内距与页面框架重复

### EbPageHeader

- 用途：页面顶部标准头：返回入口、面包屑、主标题、状态标签、副标题、右侧动作与底部附加区。
- 适用：列表页或详情页需要统一的顶部结构；需要返回入口与标题同行
- 不适用：整页已经有 EbDataWorkspace 或 EbAppShell 的页头，不要重复；只需要一个标题，直接写标题元素
- 槽位：`breadcrumb`、`title`、`tags`、`actions`、`default`
- 状态：default、with-back、border
- 令牌：`--eb-text`、`--eb-text-secondary`、`--eb-space-4`
- 禁止：与工作区页头同时出现；在动作区放一个以上的主操作

### EbParagraph

- 用途：排版段落：控制行数与省略、行间距与复制，用于成段正文。
- 适用：需要展示大段说明或协议正文；需要控制展示行数并可展开
- 不适用：一句话说明，改用 EbText；字段值展示，改用 EbDescriptions
- 槽位：`default`
- 状态：default、ellipsis、copyable
- 令牌：`--eb-font-body`、`--eb-text`、`--eb-text-secondary`
- 禁止：用省略隐藏必须阅读的条款；段落宽度超出阅读舒适区

### EbRow

- 用途：24 栅格的行容器：与列搭配使用，栏距通过提供值下发给列生成左右内距。
- 适用：表单或看板需要按栅格列宽排布；需要响应式断点控制列数
- 不适用：只是给一组元素加间距，改用 EbSpace；两栏固定比例分栏，改用 EbSplitter；等宽卡片阵列，直接用布局且避免三等分等大卡
- 槽位：`default`
- 状态：default
- 令牌：`--eb-space-4`
- 禁止：用栅格微调单个元素的像素位置；嵌套三层以上栅格

### EbScrollbar

- 用途：自绘滚动条容器：细滚动条与页面观感一致，支持横向与纵向，可用 native 退回系统滚动条。
- 适用：内部滚动区域需要与整体观感统一；需要限制最大高度并在内部滚动
- 不适用：整页滚动，直接用浏览器滚动条；内容不需要滚动，不要预设高度
- 槽位：`default`
- 状态：default、native
- 令牌：`--eb-border`、`--eb-surface-active`
- 禁止：嵌套三层滚动区域；用自绘滚动条承载必须整宽阅读的内容

### EbSectionCard

- 用途：带标题头的区块容器：标题加右侧操作区加内容体，用于在页内框定一块内容（图表区、表单组、列表段）。
- 适用：页内需要把一块内容框成有标题的分组；分组需要标题与其右侧的局部操作；分组内要放表格并希望表格首末列退进内距
- 不适用：整页骨架，改用 EbDataWorkspace 或 EbAppShell；独立可点击或可拖拽的信息块，改用 EbCard；要通栏表格却打算自己把内距清零——用 padding=false 让框架补边缘内距
- 槽位：`header`、`extra`、`default`
- 状态：default、loading
- 令牌：`--eb-surface`、`--eb-border`、`--eb-radius-panel`、`--eb-table-edge-pad`
- 禁止：用边框加投影同时表达容器层级；同屏出现三层以上嵌套分区；在 extra 里放一个以上的主操作

### EbSpace

- 用途：间距组件：基于 gap 为子元素插入统一间隔，避免逐个写外边距，子节点自动包裹为独立项。
- 适用：一组按钮或标签需要统一间距；需要横向或纵向排列并控制间隔
- 不适用：需要两端对齐或按比例分配，改用 flex 布局或栅格；只有两个元素，用一个间距令牌即可
- 槽位：`default`
- 状态：horizontal、vertical、wrap
- 令牌：`--eb-space-2`、`--eb-space-3`、`--eb-space-4`
- 禁止：用间距组件替代布局容器；在同一组里混用两套间距

### EbSplitter

- 用途：可拖拽的分栏容器：子面板自渲染拖拽条，尺寸在最小与最大之间互不越界，支持面板折叠。
- 适用：两侧内容需要用户自行调整占比；需要可折叠的辅助面板
- 不适用：固定比例分栏，直接用布局或栅格；内容本身需要整宽阅读，不要横向切分；主从关系明确且主区应占绝对多数，改用 EbDataWorkspace 的详情侧栏
- 槽位：`default`
- 状态：default、dragging、collapsed
- 令牌：`--eb-border`、`--eb-surface`
- 禁止：分栏超过三块；不设最小宽度导致内容被压到不可读

### EbSplitterPanel

- 用途：分栏的单面板：声明初始尺寸、最小最大限制与可折叠性。
- 适用：在 EbSplitter 内声明一块面板
- 不适用：脱离 EbSplitter 单独使用
- 槽位：`default`
- 状态：default、collapsed
- 令牌：无
- 禁止：不给最小尺寸导致内容不可读

### EbTablePage

- 用途：CRUD 列表页的整页封装：页头、查询区、工具栏、表格与分页四区一体，由 request 数据代理驱动翻页与查询。
- 适用：标准增删改查列表页；需要请求代理统一处理分页、查询与刷新；页面结构可以按四区标准落地
- 不适用：需要挂件区、详情侧栏或看板视图，改用 EbDataWorkspace；页面结构非标准，用 EbTable 自行组装；数据已在客户端内存中，无请求代理需求
- 槽位：`header`、`extra`、`search`、`toolbar`、`operations`、`empty`、`default`
- 状态：default、loading、empty、error
- 令牌：`--eb-content-pad`、`--eb-row-h`、`--eb-border`
- 禁止：在一个页面里堆两个 TablePage；绕开 request 代理自己再写一套分页逻辑

### EbText

- 用途：基础文本排版组件：type 提供语义配色，size 控制字号，truncated 控制截断，支持复制。
- 适用：一段需要语义色或截断的文本；需要可复制的标识类文本
- 不适用：整块正文排版，改用 EbTypography；需要多层级标题结构，改用 EbTitle 与 EbParagraph
- 槽位：`default`
- 状态：default、truncated、copyable
- 令牌：`--eb-text`、`--eb-text-secondary`、`--eb-text-muted`
- 禁止：用文本组件堆整页正文结构；用颜色表达语义而不给文字说明

### EbTitle

- 用途：排版标题：按级别渲染对应层级的标题元素，支持可复制文本。
- 适用：正文区块需要结构化标题；需要保持标题层级与视觉层级一致
- 不适用：页面主标题，改用 EbPageHeader；只为视觉加粗，直接用文本强调
- 槽位：`default`
- 状态：default、copyable
- 令牌：`--eb-font-title`、`--eb-text`
- 禁止：为字号跳级导致文档大纲错乱；一屏多个同级标题竞争

### EbWatermark

- 用途：内容保护：在容器上平铺文字或图片水印，默认覆盖整个父容器区域，用于防止敏感页面截图外泄。
- 适用：敏感数据页面需要标记来源；需要标识内部或机密内容
- 不适用：普通页面，水印只会干扰阅读；需要真正的访问控制，水印不是权限手段
- 槽位：`default`
- 状态：default
- 令牌：`--eb-text-muted`
- 禁止：把水印当作权限或脱敏手段；水印浓度高到影响正文阅读

### EbWidget

- 用途：任务页与看板挂件卡：统一图标标题、说明、工具/动作位与 footer，并内建 default/loading/empty/error 状态及 refreshing 后台刷新提示。
- 适用：看板或工作区中的指标、迷你趋势、进度环、排行等内容挂件；需要统一卡片头部工具位（放大/菜单）或挂件级四态与重试编排的内容块；3–4 个同维度可比 KPI 组成的指标条（同一行内的同构指标排列）
- 不适用：纯静态的紧凑数值横排且不需要卡片头部或挂件状态（改用 stat-card / stat-row）；应用级左右分栏窗格或跨挂件共享筛选（用 app-shell / data-workspace 槽位承载）
- 槽位：`actions`、`title`、`caption`、`default`、`loading`、`empty`、`error`、`footer`、`description`
- 状态：default、loading、empty、error、refreshing、stacked、expanded
- 令牌：`--eb-border`、`--eb-border-container`、`--eb-card-pad`、`--eb-danger`、`--eb-duration-fast`、`--eb-ease`、`--eb-font-metric`、`--eb-font-metric-line`、`--eb-font-metric-track`、`--eb-font-small`、`--eb-primary`、`--eb-primary-soft`、`--eb-radius-control`、`--eb-radius-panel`、`--eb-radius-small`、`--eb-space-1`、`--eb-space-12`、`--eb-space-2`、`--eb-space-3`、`--eb-space-4`、`--eb-stack-h`、`--eb-success`、`--eb-surface`、`--eb-surface-active`、`--eb-surface-subtle`、`--eb-text`、`--eb-text-muted`、`--eb-warning`、`--eb-widget-body-pad`、`--eb-widget-h`、`--eb-widget-head-pad`、`--eb-widget-tool-h`
- 禁止：一个挂件塞三个以上核心指标；无关指标、宽图与筛选控件硬塞进同一行挤压（宽图放 is-wide 下一行）；放大后只把常驻内容横向拉散；密度切换时裁掉挂件内容；后台刷新时用 loading 清空已有数据造成闪烁（改用 refreshing）

### EbAffix

- 用途：把元素钉在可视区间：滚动越过后固定在指定距顶或距底位置，常用于工具栏与操作条常驻。
- 适用：工具栏需要在长内容中保持可见；操作条需要常驻
- 不适用：用 sticky 定位一行 CSS 就能解决，不必引入组件；页面已有固定顶栏，钉住区会与它叠压
- 槽位：`default`
- 状态：default、affixed
- 令牌：`--eb-header-h`、`--eb-shadow-overlay`
- 禁止：在同一视口钉住两层内容；钉住区高度超过视口三分之一

### EbAnchor

- 用途：长页面区块导航：滚动时自动高亮当前区块，点击平滑滚动到目标位置，带滑动轴线指示。
- 适用：详情页或文档页区块较多，需要快速定位；页面有右侧留白可承载导航
- 不适用：区块少于三个，直接顺序阅读；页面主体是可滚动的表格或列表，锚点会失准
- 槽位：`default`
- 状态：default
- 令牌：`--eb-primary`、`--eb-border`、`--eb-text-secondary`
- 禁止：把锚点当作页面主导航；区块标题与锚点文案不一致

### EbAnchorLink

- 用途：锚点的单项：声明目标区块与显示标题。
- 适用：在 EbAnchor 内声明一个区块入口
- 不适用：目标区块不存在或 id 不稳定
- 槽位：`default`
- 状态：default、active
- 令牌：无
- 禁止：指向不存在的锚点

### EbBacktop

- 用途：返回顶部按钮：滚动超过阈值后出现在右下角，可指定滚动容器。
- 适用：长页面滚动后需要快速回到顶部
- 不适用：页面本身不需要滚动；已有固定在底部的操作条会与它重叠；移动端任务流，滚动本身很短
- 槽位：`default`
- 状态：hidden、visible
- 令牌：`--eb-shadow-overlay`、`--eb-surface`
- 禁止：与浮动操作按钮占用同一角落；在短页面上也常驻

### EbBreadcrumb

- 用途：层级导航链：展示当前位置到根的路径，支持字符或图标分隔。
- 适用：层级深度超过两层、需要回上级；详情页需要标明所处位置
- 不适用：层级只有一层，改用 EbPageHeader 的标题即可；移动端层级链改为返回栏，改用 EbNavBar
- 槽位：`default`
- 状态：default
- 令牌：`--eb-text-secondary`、`--eb-text-muted`
- 禁止：层级深到需要横向换行；把操作放进去当按钮

### EbBreadcrumbItem

- 用途：面包屑的单层：承载一层路径的文本与跳转。
- 适用：在 EbBreadcrumb 内声明一层路径
- 不适用：最后一层是当前页，不要给它链接
- 槽位：`default`
- 状态：default、current
- 令牌：无
- 禁止：给当前页也加可点击跳转

### EbCollapse

- 用途：折叠面板容器：把内容收进可展开的区域，支持手风琴模式与单项禁用，展开状态可受控。
- 适用：页面信息需要分层披露；次要内容默认收起以缩短首屏；字段分组需要可折叠
- 不适用：需要并列切换而非叠加，改用 EbTabs；内容只在浮层短暂出现，改用 EbPopover 或 EbDrawer；收起后用户几乎不会展开，直接删掉
- 槽位：`default`
- 状态：default、expanded、accordion
- 令牌：`--eb-border`、`--eb-surface`、`--eb-text`
- 禁止：把它当作隐藏重要内容的收纳箱；同屏三组以上折叠区

### EbCollapseItem

- 用途：折叠面板的单面板：标题可点击切换，内容位于默认插槽。
- 适用：在 EbCollapse 内声明一个可折叠区块
- 不适用：脱离 EbCollapse 单独使用
- 槽位：`title`、`default`
- 状态：default、expanded、disabled
- 令牌：`--eb-border`、`--eb-text-secondary`
- 禁止：标题里塞操作按钮与切换点击抢事件

### EbCommandPalette

- 用途：通过键盘检索和执行页面命令。
- 适用：页面命令超过 5 个；需要快速导航或操作
- 不适用：命令结果依赖模糊猜测且无法确认
- 槽位：无
- 状态：closed、open、empty
- 令牌：`--eb-shadow-overlay`、`--eb-duration-fast`
- 禁止：无权限命令仍可执行；命令不展示影响对象

### EbLoadMore

- 用途：移动端加载更多：滚动到底部自动加载或点击加载，管理加载中与没有更多两种文本状态。
- 适用：移动端长列表分页加载；需要替代页码分页
- 不适用：需要跳转到指定页，改用 EbPagination；数据总量很小，可一次性展示
- 槽位：`loading`、`default`
- 状态：loading、no-more、error
- 令牌：`--eb-text-secondary`、`--eb-primary`
- 禁止：没有更多时仍显示加载中；加载失败不给重试入口

### EbMenu

- 用途：导航菜单容器：纵向或横向排布，支持子菜单、分组、折叠与唯一展开，可接管路由跳转。
- 适用：应用主导航或模块内二级导航
- 不适用：整页框架尚未搭建，改用 EbAppShell 的 menu 槽直接注入菜单项；选项用于切换当前视图而非跳转地址，改用 EbTabs 或 EbSegmented；在浮层里的动作列表，改用 EbDropdown
- 槽位：`default`
- 状态：default、collapsed、horizontal
- 令牌：`--eb-sidebar-w`、`--eb-text`、`--eb-primary`
- 禁止：在 AppShell 的 menu 槽里再包一层 EbMenu；同一菜单里混用跳转与就地切换两种语义

### EbMenuItem

- 用途：表达应用主导航中的单个入口。
- 适用：全局导航；当前路径识别
- 不适用：页面内筛选；临时操作列表
- 槽位：`default`
- 状态：default、hover、active、disabled
- 令牌：`--eb-sidebar-w`、`--eb-menu-item-height`
- 禁止：菜单项承担页面主操作；计数只有数字而没有可访问名称

### EbMenuItemGroup

- 用途：把主导航条目按职能分组，组标题可折叠，长菜单保持可扫读。
- 适用：侧栏条目超过七个；需要按职能分区
- 不适用：条目少于五个；分组超过五个
- 槽位：`title`、`default`
- 状态：expanded、collapsed
- 令牌：`--eb-text-muted`、`--eb-text-secondary`
- 禁止：用分组替代子菜单层级；组标题承担跳转

### EbNavBar

- 用途：移动端顶部导航栏：返回入口、标题与右侧动作，替代面包屑承担层级回退。
- 适用：移动端二级页面需要返回入口；需要固定顶部的标题栏
- 不适用：桌面端，改用 EbPageHeader 与面包屑；页面是底部标签的一级页，不需要返回
- 槽位：`left`、`title`、`right`
- 状态：default、fixed、bordered
- 令牌：`--eb-header-h`、`--eb-surface`、`--eb-border`
- 禁止：一级页面显示返回箭头；标题过长挤压右侧动作

### EbPagination

- 用途：分页器：展示页码与总数，支持每页条数切换与省略折叠。
- 适用：长列表需要分页浏览；需要让用户切每页条数
- 不适用：数据在客户端且总量不大，改用 EbLoadMore 或全部展示；移动端主任务，改用 EbLoadMore；已经使用 EbDataTable 或 EbTablePage 自带的分页
- 槽位：无
- 状态：default、disabled
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-primary`
- 禁止：同一页面出现两个分页器；翻页后不回到结果区顶部或首行

### EbPullRefresh

- 用途：移动端下拉刷新：在触屏上向下拖动触发刷新，带拉动与释放两段文案与成功停留。
- 适用：移动端列表需要手动刷新最新数据
- 不适用：桌面端，改用显式的刷新按钮；数据实时推送，下拉刷新没有必要
- 槽位：`head`、`default`
- 状态：pulling、loosing、loading、success
- 令牌：`--eb-text-secondary`、`--eb-primary`
- 禁止：桌面端启用下拉刷新；刷新中仍可重复触发

### EbSegmented

- 用途：在两到五个互斥视图或筛选之间切换。
- 适用：表格与看板等视图切换；两个到五个高频筛选
- 不适用：选项超过五个；选项需要说明文字
- 槽位：无
- 状态：default、disabled
- 令牌：`--eb-surface`、`--eb-surface-subtle`、`--eb-segmented-bg`、`--eb-border`
- 禁止：用它表达提交类动作；同屏叠放三组以上分段控件

### EbStep

- 用途：步骤条的单步：声明标题、描述与图标，状态由父级按当前索引推算。
- 适用：在 EbSteps 内声明一个步骤
- 不适用：脱离 EbSteps 单独使用
- 槽位：`icon`、`title`、`description`
- 状态：wait、process、finish、error
- 令牌：无
- 禁止：在步骤标题里塞操作按钮

### EbSteps

- 用途：按步骤完成任务的导航条：由 eb-step 声明各步，容器按当前索引推算每步的完成与进行中状态。
- 适用：有明确先后顺序的多步任务；需要让用户知道当前处于第几步、还剩几步
- 不适用：只是并列内容分区，改用 EbTabs；需要展示历史记录，改用 EbTimeline；步骤之间可回退且无严格顺序，用分区标题即可
- 槽位：`default`
- 状态：default、vertical、finish、error
- 令牌：`--eb-primary`、`--eb-success`、`--eb-text-secondary`、`--eb-border`
- 禁止：步骤超过七步不做分组；把可跳转的任意导航做成步骤条

### EbSubMenu

- 用途：承载可展开的二级导航，父级表达分组，子级表达具体页面。
- 适用：同一分组下有二到六个页面；父级需要显示各级计数
- 不适用：只有单个入口；层级超过两级
- 槽位：`title`、`default`
- 状态：open、closed、current
- 令牌：`--eb-surface-active`、`--eb-menu-item-height`
- 禁止：父级本身承担跳转；用子菜单替代分组标题

### EbTabPane

- 用途：标签页的单页容器：只在 EbTabs 内使用，承载一个标签对应的内容。
- 适用：在 EbTabs 内声明一个标签页
- 不适用：需要并行对照两块内容，不要用标签页把它们藏起来
- 槽位：`default`
- 状态：default、active、lazy
- 令牌：无
- 禁止：在标签页里再套一层标签页；标签数量超过七个仍不分组

### EbTabbar

- 用途：移动端底部标签栏：固定底部切换几个主要页面，支持徽标与安全区内距。
- 适用：移动端有三到五个平级主页面；需要常驻可达的一级导航
- 不适用：标签超过五个，改用更多页或抽屉导航；桌面端，改用 EbMenu；层级有从属关系，底部标签不表达层级
- 槽位：`default`
- 状态：default、fixed
- 令牌：`--eb-surface`、`--eb-border`、`--eb-primary`
- 禁止：标签超过五个；在同一层级里既用底部标签又用二级导航表达同层

### EbTabbarItem

- 用途：底部标签栏的单项：声明图标、文案、徽标与禁用状态。
- 适用：在 EbTabbar 内声明一个标签
- 不适用：脱离 EbTabbar 单独使用
- 槽位：`icon`、`default`
- 状态：default、active、disabled
- 令牌：无
- 禁止：只有图标没有文案

### EbTabs

- 用途：标签页容器：在同一区域内切换多块并列内容，支持可关闭、可增删与懒加载。
- 适用：同一区域存在多块并列内容，用户一次只看其一；需要在几块内容间频繁来回切换
- 不适用：内容需要并行对照，不要把其中一块藏进标签页；整页或模块级导航，改用 EbMenu；切换的是同一份数据的视图形态（表格与看板），改用 EbSegmented；有先后顺序的流程步骤，改用 EbSteps；标签超过七个，改用二级导航或左侧导航
- 槽位：`default`
- 状态：default、closable、editable、lazy
- 令牌：`--eb-border`、`--eb-primary`、`--eb-text-secondary`
- 禁止：用标签页承载必须对照的数据；在标签页里再嵌一层标签页

### EbAuditTimeline

- 用途：面向操作审计的时间线：操作者头像按名字稳定取色，时间放轴对侧，字段级 diff 可展开查看变更前后值。
- 适用：展示谁在何时改了什么；需要字段级变更前后对比；审批、权限、配置变更留痕
- 不适用：只展示过程节点、无变更明细，改用 EbTimeline；需要完整操作日志检索，改用 EbDataTable
- 槽位：无
- 状态：default、collapsed、expanded
- 令牌：`--eb-border`、`--eb-text-secondary`、`--eb-surface-subtle`
- 禁止：把无 diff 的普通动态塞进审计时间线；默认全部展开导致首屏过长

### EbAvatar

- 用途：表达用户或对象身份。
- 适用：账户菜单；客户或负责人标识；页头的参与成员
- 不适用：需要区分状态
- 槽位：`default`
- 状态：default、image、fallback
- 令牌：`--eb-surface-hover`、`--eb-text-secondary`
- 禁止：仅靠头像颜色区分用户；浅底上用白字压浅色头像

### EbAvatarGroup

- 用途：头像组容器：统一注入尺寸与形状，并把相邻头像叠压排列，超出数量时折叠。
- 适用：需要并列展示多位参与者且空间有限；需要表达协作成员的存在而非具体身份
- 不适用：成员身份本身是信息，应逐个列出并带姓名；需要精确展示人数统计，改用文字加计数；成员与当前内容无关，不要放装饰性头像
- 槽位：`default`
- 状态：default、collapsed
- 令牌：`--eb-surface`、`--eb-border`
- 禁止：手写容器类名冒充本组件；只显示姓氏而不给全名提示；头像组与页面数据无关

### EbBadge

- 用途：出现在按钮、图标、头像等元素右上角的徽标：value 展示数字或文本，max 超限显示 max+，可退化为小红点。
- 适用：未读数量或待处理数量需要提示；需要在图标上叠加轻量状态点
- 不适用：承载文字状态，改用 EbTag 或 EbStatusTag；需要独立展示一块计数，改用 EbStatistic
- 槽位：`default`
- 状态：default、dot、hidden
- 令牌：`--eb-danger`
- 禁止：在同一图标上叠两个徽标；用徽标展示非计数的长文本

### EbBarList

- 用途：标签后带占比条的排行形态：排名序号、名称、条与数值，条长以最大值为基准，适合热门页面与来源占比。
- 适用：需要一眼看出量级差异的排行；条目在五到十条之间
- 不适用：需要精确比较多个维度，改用 EbDataTable；条目只有两三条，直接用数字加说明
- 槽位：无
- 状态：default、ranked
- 令牌：`--eb-primary`、`--eb-text-secondary`、`--eb-border`
- 禁止：条目超过十条不做截断；条长与数值不同源导致观感不符

### EbCalendar

- 用途：月与年双模式日历面板：支持事件标记、禁用日期、周起始日切换与范围限制，可用于日程概览或轻量排期。
- 适用：需要在月视图里看到事件分布；轻量日程或排期概览
- 不适用：只需要选一个日期，改用 EbDatePicker；日程需要按小时精确排布，需要专业甘特或日历视图
- 槽位：`header`、`date-cell`
- 状态：month、year
- 令牌：`--eb-surface`、`--eb-border`、`--eb-primary`
- 禁止：在月视图里塞超过三条事件而不聚合；用它替代日期选择器

### EbCarousel

- 用途：轮播容器：自动播放、指示器、悬停箭头、垂直方向与手动控制，子项必须使用 eb-carousel-item。
- 适用：少量视觉内容需要轮播呈现；首屏需要一屏一主题的介绍
- 不适用：内容需要并行比较，不要藏进轮播；图片数量很多，改用列表或画廊；关键信息需要用户一定看到，轮播会漏读
- 槽位：`default`
- 状态：default、autoplay
- 令牌：`--eb-surface`、`--eb-border`
- 禁止：用轮播承载必须读取的业务信息；自动播放间隔短于三秒

### EbCarouselItem

- 用途：轮播的单页容器：只在父级 EbCarousel 内使用，自身承载一屏内容。
- 适用：在 EbCarousel 内声明一屏内容
- 不适用：脱离 EbCarousel 单独使用
- 槽位：`default`
- 状态：default
- 令牌：无
- 禁止：在轮播项里放需要滚动才能读完的长内容

### EbCellStack

- 用途：表格单元格的双行排版：主行加粗、副行浅灰省略，多数场景可直接用 DataTable 列的 stack 函数。
- 适用：单元格需要主副两行信息；需要插槽控制副行的渲染
- 不适用：只是主副两行文本，直接用 DataTable 列的 stack 函数；需要三行以上信息，改用独立面板
- 槽位：`main`、`sub`
- 状态：default
- 令牌：`--eb-text`、`--eb-text-secondary`
- 禁止：在单元格里堆三行以上；副行省略掉关键信息

### EbChart

- 用途：在挂件与面板内呈现趋势、占比和分布，随主题令牌换色。
- 适用：挂件里的趋势或燃尽图；需要与主题同步换色的数据图形
- 不适用：一个挂件里塞三条以上序列；数据只有一两个点
- 槽位：`default`
- 状态：default
- 令牌：`--eb-chart-1`、`--eb-chart-2`、`--eb-chart-3`、`--eb-chart-4`、`--eb-chart-5`、`--eb-chart-6`、`--eb-chart-7`、`--eb-chart-8`、`--eb-chart-grid`、`--eb-text-secondary`
- 禁止：图表色绕过令牌硬编码；挂件行高被图表撑开

### EbColumnSettings

- 用途：表格列设置触发器：列显隐复选与拖拽排序，提供存储键时自动持久化，列定义变化后自动收敛。
- 适用：表格列较多需要用户自行取舍；需要记住用户的列偏好
- 不适用：列数很少且都必要，不需要设置；需要按角色固定列，配置反而让结果不可预期
- 槽位：无
- 状态：default、open
- 令牌：`--eb-control-h`、`--eb-surface`、`--eb-border`
- 禁止：允许把所有列都关掉；持久化键在不同表格间复用

### EbComment

- 用途：审批意见与工单回复：作者、头像、时间、内容与操作区，回复插槽可嵌套自身形成缩进层级。
- 适用：审批意见与工单沟通记录；需要保留作者与时间上下文
- 不适用：需要字段级变更对比，改用 EbAuditTimeline；只是操作日志，改用 EbTimeline；回复层级需要无限嵌套，改用独立讨论页
- 槽位：`avatar`、`author`、`datetime`、`default`、`actions`、`replies`
- 状态：default、resolved
- 令牌：`--eb-text-secondary`、`--eb-border`、`--eb-surface-subtle`
- 禁止：嵌套超过两层；把操作按钮塞进正文

### EbCountdown

- 用途：目标时刻倒计时：到点停在零值并触发结束事件，与数值展示同族排版，可并排使用。
- 适用：支付剩余时间、活动截止等有时限的任务；需要在标题旁展示剩余时长
- 不适用：只是展示一个时长而非倒计时，改用 EbStatistic；需要按天累计的运行时长，用正计时展示
- 槽位：`title`、`prefix`、`suffix`
- 状态：running、paused、finished
- 令牌：`--eb-text`、`--eb-danger`、`--eb-font-metric`
- 禁止：用倒计时制造紧迫感却无真实截止；每秒都触发朗读

### EbCreditsProgress

- 用途：额度条形进度：栅格细条墙按容器宽度自适应根数，配合刷新周期头与用量剩余脚注，适合席位、Credits、存储等配额展示。
- 适用：配额型资源已用与总量展示；需要标注刷新周期
- 不适用：普通任务进度，改用 EbProgress；需要历史曲线，改用 EbChart
- 槽位：无
- 状态：default、over、near-limit
- 令牌：`--eb-primary`、`--eb-warning`、`--eb-danger`、`--eb-border`
- 禁止：把非配额型数据套进额度进度；超额只靠转红而不写字

### EbDataTable

- 用途：展示高密度业务数据，处理选择、排序、分页与行操作。
- 适用：同构字段超过 4 个；需要比较和对齐数值
- 不适用：移动端主任务不适合横向表格；每行信息差异极大
- 槽位：`[column.prop]`、`operations`、`toolbar`
- 状态：default、loading、empty、selected
- 令牌：`--eb-space-1`、`--eb-table-header-bg-color`、`--eb-table-row-hover-bg-color`、`--eb-table-font-size`、`--eb-row-h`、`--eb-cell-pad-x`、`--eb-cell-pad-y`
- 禁止：每行都堆满操作按钮；同屏同时使用斑马纹和选中整行底色；用私有 DOM 选择器改核心布局

### EbDescriptions

- 用途：以表格化列表展示成组的只读字段，常用于详情页与审计信息等只读场景。
- 适用：一组字段名与值的只读展示；详情页的基础信息区；字段较多、需要用多列压缩纵向长度
- 不适用：只有两三个字段，改用 EbText 内联排版更轻；字段可编辑，改用 EbForm；需要按时间顺序的过程记录，改用 EbTimeline；字段值本身是长段落，改用 EbTypography 或分区正文
- 槽位：`title`、`extra`
- 状态：default、border
- 令牌：`--eb-surface-subtle`、`--eb-border`、`--eb-text-secondary`
- 禁止：承载可编辑表单；单个字段值里塞大段正文；列数与字段数不匹配导致末行大面积空洞

### EbDescriptionsItem

- 用途：描述列表的字段声明：结构性子件，自身不渲染 DOM，只把标签与值交给父级 EbDescriptions 渲染。
- 适用：在 EbDescriptions 内声明一个字段
- 不适用：脱离 EbDescriptions 单独使用；字段布局需要整体自定义，改用 EbDetailDescriptions 的插槽分发
- 槽位：无
- 状态：default
- 令牌：无
- 禁止：在子件上写样式期望生效；用空标签占位凑列

### EbDetailDescriptions

- 用途：items 配置式的详情描述：值从 data 对象按路径自动取，支持 formatter 与按名分发插槽，基于 EbDescriptions 渲染。
- 适用：详情字段以数据驱动、无需手写每个字段标签；字段值需要按路径从对象取；少数字段需要自定义渲染
- 不适用：字段少且完全静态，改用 EbDescriptions 直接写 item；字段需要逐项定制布局，改用 EbDescriptions
- 槽位：`title`、`extra`、`item.slot`
- 状态：default、border、vertical
- 令牌：`--eb-surface-subtle`、`--eb-border`、`--eb-text-secondary`
- 禁止：用 items 配置去表达逐字段差异极大的布局；在 formatter 里拼接整段 HTML

### EbGanttProgress

- 用途：甘特式阶段进度柱：各阶段按已完成、进行中与待开始呈现不同高度与配色，贯穿连接线表达整体推进比例。
- 适用：多阶段流程的推进情况；需要同时表达阶段顺序与当前所处阶段
- 不适用：只需要一个总体百分比，改用 EbProgress；阶段之间有分支或回退，改用 EbSteps 或 EbTimeline
- 槽位：无
- 状态：completed、active、pending
- 令牌：`--eb-success`、`--eb-primary`、`--eb-border`
- 禁止：阶段数超过七个导致柱体不可读；用颜色区分而无可读状态

### EbIcon

- 用途：提供成套、单色的界面图标。
- 适用：辅助识别动作或状态
- 不适用：图标含义不明确且没有文本
- 槽位：无
- 状态：default
- 令牌：`--eb-text-secondary`
- 禁止：emoji 与图标混排；用图标替代关键状态文本

### EbImage

- 用途：图片容器：填充模式、加载占位、懒加载、加载失败占位与圆角，传入预览列表后点击可全屏预览。
- 适用：页面需要展示单张或一组图片；需要加载失败与占位处理
- 不适用：需要直接操作缩放旋转，改用 EbImageViewer；图片是纯装饰装饰且无信息，用背景或图标即可
- 槽位：`placeholder`、`error`
- 状态：loading、loaded、error
- 令牌：`--eb-surface-subtle`、`--eb-radius-control`
- 禁止：拉伸变形代替裁切；省略加载失败态

### EbJsonViewer

- 用途：JSON 结构化展示：语法着色、层级折叠与一键复制，适合接口调试面板与配置回显。
- 适用：需要查看原始 JSON 结构；配置或响应体需要逐层展开
- 不适用：面向业务用户的字段展示，改用 EbDescriptions；结构化键值需要可编辑，改用 EbForm
- 槽位：无
- 状态：default、collapsed、expanded
- 令牌：`--eb-surface-subtle`、`--eb-text`
- 禁止：把 JSON 当作正式的数据展示形态交给业务用户；默认展开全部层级

### EbQrcode

- 用途：纯前端生成的二维码：字节模式编码与自动版本选择，可指定尺寸与纠错级别。
- 适用：需要展示可扫描的链接或凭证；移动端与桌面端之间传递内容
- 不适用：内容超长导致二维码过密不可扫；需要可点击跳转，直接用链接
- 槽位：无
- 状态：default、loading
- 令牌：`--eb-text`、`--eb-surface`
- 禁止：把长文本直接编码进二维码；省略等价的文本替代

### EbStack

- 用途：把一组同级对象摞成一叠，逐张查看或取出。
- 适用：待办池、牌组这类一摞东西的界面；成员或相关对象的紧凑展示；空间有限、允许逐张翻看
- 不适用：需要同时比对全部内容；内容需要选择或复制；一叠超过十来张
- 槽位：`card`、`item`
- 状态：default、peeled、leaving、entering、empty、focus
- 令牌：`--eb-bg-color`、`--eb-border-color-light`、`--eb-border-color-dark`、`--eb-radius-md`、`--eb-shadow-1`、`--eb-shadow-2`
- 禁止：放进会裁切的容器却不给离开的卡片留 padding；用 item 插槽重画一套卡片皮肤；同一屏放多叠主操作

### EbStatCard

- 用途：单指标数据卡：图标、标签、数值与涨跌趋势，数值按位翻动，适合看板顶部与列表页头部的关键指标。
- 适用：单个关键指标的数值展示；需要同时表达涨跌方向
- 不适用：一排指标，改用 EbStatRow 批量编排；指标还需要趋势曲线，改用 EbWidget 图表挂件；指标只是表格里的一列，不必单独成卡
- 槽位：`icon`、`label`、`value`、`trend`
- 状态：default、up、down、flat
- 令牌：`--eb-surface`、`--eb-text`、`--eb-text-secondary`、`--eb-success`、`--eb-danger`
- 禁止：一屏铺开八个以上同级指标卡；在一个指标卡里塞两个不相关数值

### EbStatRow

- 用途：EbStatCard 的批量编排：items 配置式一次渲染一排指标卡，cols 控制栅格列数。
- 适用：一排指标需要统一间距与列数；指标项由数据驱动而非手写
- 不适用：只有一两个指标，直接用 EbStatCard；指标需要各自不同结构，逐个写 EbStatCard
- 槽位：无
- 状态：default
- 令牌：`--eb-surface`、`--eb-space-4`
- 禁止：一排放超过五个指标；在 items 里混入非指标型内容

### EbStatistic

- 用途：展示单个核心数值与单位、可选涨跌徽标。
- 适用：看板首屏的核心数值
- 不适用：一屏放多个同级数值
- 槽位：`default`
- 状态：default
- 令牌：`--eb-text`、`--eb-text-secondary`
- 禁止：一个卡片放两个核心数值

### EbStatusTag

- 用途：语义枚举到预设色的状态标签：statuses 声明值到文本与颜色的映射，未命中自动回退兜底色，基于 EbTag 渲染。
- 适用：状态值来自枚举，需要统一配色；同一状态在多处出现，需要一致表达
- 不适用：状态只有两三种且不重复，直接用 EbTag；需要展示数值而非状态，改用 EbBadge
- 槽位：无
- 状态：default、custom
- 令牌：`--eb-success-soft`、`--eb-warning-soft`、`--eb-danger-soft`、`--eb-text-secondary`
- 禁止：把 statuses 当主题色板使用；未命中值静默显示为空

### EbTable

- 用途：表格基座：列由 eb-table-column 声明并注册到父表格，内置客户端排序、列筛选、多选、展开行与固定列。
- 适用：需要列级控制与自定义单元格；数据在客户端已就绪；需要固定列或展开行
- 不适用：常规业务列表页，改用 EbDataTable（已封装分页与选择）；整页 CRUD 需要查询区与工具栏，改用 EbTablePage；每行信息差异极大，改用 EbBoard 或卡片列表；移动端主任务，改用列表或 EbCellStack
- 槽位：`default`、`empty`
- 状态：default、stripe、border、fixed-header
- 令牌：`--eb-row-h`、`--eb-cell-pad-x`、`--eb-cell-pad-y`、`--eb-border`、`--eb-surface-subtle`
- 禁止：用原生 table 重写；在一个表格里同时开排序、筛选与展开三套交互图标挤满表头

### EbTableColumn

- 用途：表格的列声明：结构性子件，自身不渲染 DOM，只把列配置注册给父级 EbTable。
- 适用：在 EbTable 内声明一列
- 不适用：脱离 EbTable 单独使用；需要完全自定义表格行布局，改用插槽或 EbBoard
- 槽位：`default`
- 状态：default
- 令牌：无
- 禁止：在列组件的式样里写死宽度以外的布局；用列插槽渲染整行而非单格

### EbTag

- 用途：标记分类、状态或轻量元信息。
- 适用：表格单元格与详情里的状态；状态或分类需要快速扫读
- 不适用：看板卡片的优先级，改用图标加彩色字；标签数量超过行信息本身
- 槽位：`default`
- 状态：default、success、warning、danger、info
- 令牌：`--eb-success-soft`、`--eb-warning-soft`、`--eb-danger-soft`
- 禁止：同屏滥用五种以上标签色；一张卡片里叠三个以上标签

### EbTimeline

- 用途：垂直时间轴，按时间顺序展示一系列节点，支持左右交替、时间戳定位、语义色圆点与自定义节点。
- 适用：按时间顺序展示过程节点；需要强调先后与当前节点；节点数量在十余条以内
- 不适用：节点带操作者、字段级变更对比，改用 EbAuditTimeline；节点超过几十条，改用 EbDataTable 加时间列；只是并列的步骤而非历史，改用 EbSteps
- 槽位：`default`
- 状态：default、pending
- 令牌：`--eb-border`、`--eb-text-secondary`
- 禁止：用时间轴承载可排序的任务列表；同屏混用两套轴线方向

### EbTimelineItem

- 用途：时间轴的单个节点：声明时间戳、位置、颜色与自定义圆点。
- 适用：在 EbTimeline 内声明一个节点
- 不适用：脱离 EbTimeline 单独使用
- 槽位：`label`、`default`、`dot`
- 状态：default、hollow、pending
- 令牌：`--eb-border`、`--eb-primary`
- 禁止：用自定义圆点承载状态文字

### EbTracker

- 用途：状态页的 uptime 形态：一段一格，颜色表示该周期正常、降级、故障或维护，自旧到新排布。
- 适用：服务在线历史的一览；任务批次成败的逐格呈现
- 不适用：需要精确到时间点的趋势，改用 EbChart；需要逐条记录详情，改用 EbDataTable
- 槽位：无
- 状态：up、degraded、down、maintenance、unknown
- 令牌：`--eb-success`、`--eb-warning`、`--eb-danger`、`--eb-border`
- 禁止：每格数量过少导致误读趋势；缺少图例直接交给用户猜颜色

### EbTree

- 用途：层级数据的展示与交互：展开收起、勾选并可选父子联动、选中高亮、搜索过滤与懒加载。
- 适用：层级数据需要常驻展示；需要勾选多个节点并控制父子联动；组织架构、目录、权限树
- 不适用：层级选择放在下拉里以省空间，改用 EbTreeSelect；需要逐级确定路径，改用 EbCascader；数据是扁平的，改用 EbDataTable 或列表
- 槽位：`default`
- 状态：default、checked、expanded、loading、empty
- 令牌：`--eb-border`、`--eb-surface-active`、`--eb-primary`
- 禁止：层级超过五级仍不做搜索；父子联动与独立勾选两种语义混在同一棵树

### EbVirtualList

- 用途：只渲染可视窗口的长列表基元，支撑万级数据浏览，也被 EbSelect 的虚拟化复用。
- 适用：列表条目数达上千；滚动需要保持流畅
- 不适用：条目数在百条以内，直接用普通列表；需要表格列对齐，改用 EbTable 的固定高度滚动；行高不可预估且差异极大，虚拟化会错位
- 槽位：`default`
- 状态：default、scrolling
- 令牌：`--eb-surface`
- 禁止：用虚拟列表承载行高不定的富内容；不提供总数或已加载范围

### EbButton

- 用途：触发单一动作，表达操作层级。
- 适用：提交、确认、取消或打开下一层；柔色强调或轻量次要操作优先用 variant="soft"（浅底深字）或 variant="subtle"（浅底+浅描边），避免整块高饱和彩色按钮堆砌
- 不适用：导航优先使用链接；多个同权重动作并列
- 槽位：`default`
- 状态：default、hover、active、focus、loading、disabled
- 令牌：`--eb-border-color`、`--eb-border-color-dark`、`--eb-border-color-light`、`--eb-border-hover`、`--eb-button-active-bg-color`、`--eb-button-active-border-color`、`--eb-button-active-text-color`、`--eb-button-bg-color`、`--eb-button-border-color`、`--eb-button-disabled-bg-color`、`--eb-button-disabled-border-color`、`--eb-button-disabled-text-color`、`--eb-button-hover-bg-color`、`--eb-button-hover-border-color`、`--eb-button-hover-text-color`、`--eb-button-text-color`、`--eb-color-danger`、`--eb-color-danger-dark-2`、`--eb-color-danger-light-3`、`--eb-color-danger-light-5`、`--eb-color-danger-light-7`、`--eb-color-danger-light-8`、`--eb-color-danger-light-9`、`--eb-color-info`、`--eb-color-info-dark-2`、`--eb-color-info-light-3`、`--eb-color-info-light-5`、`--eb-color-info-light-7`、`--eb-color-info-light-8`、`--eb-color-info-light-9`、`--eb-color-primary`、`--eb-color-primary-dark-2`、`--eb-color-primary-light-3`、`--eb-color-primary-light-5`、`--eb-color-primary-light-7`、`--eb-color-primary-light-8`、`--eb-color-primary-light-9`、`--eb-color-success`、`--eb-color-success-dark-2`、`--eb-color-success-light-3`、`--eb-color-success-light-5`、`--eb-color-success-light-7`、`--eb-color-success-light-8`、`--eb-color-success-light-9`、`--eb-color-warning`、`--eb-color-warning-dark-2`、`--eb-color-warning-light-3`、`--eb-color-warning-light-5`、`--eb-color-warning-light-7`、`--eb-color-warning-light-8`、`--eb-color-warning-light-9`、`--eb-component-size`、`--eb-component-size-large`、`--eb-component-size-small`、`--eb-duration-base`、`--eb-ease-out`、`--eb-fill-color-blank`、`--eb-fill-color-light`、`--eb-focus-ring`、`--eb-font-size-base`、`--eb-font-size-xs`、`--eb-font-weight-medium`、`--eb-motion-duration-hover`、`--eb-motion-ease-standard`、`--eb-radius-circle`、`--eb-radius-full`、`--eb-radius-md`、`--eb-space-1`、`--eb-surface-active`、`--eb-surface-hover`、`--eb-surface-subtle`、`--eb-text`、`--eb-text-color-placeholder`、`--eb-text-color-primary`、`--eb-text-color-regular`、`--eb-text-muted`
- 禁止：一屏多个强调主操作；按钮文案使用“点击这里”；用禁用代替解释

### EbButtonGroup

- 用途：按钮组容器：把相邻按钮收成一体，消除组内重复描边与间距。
- 适用：几个按钮语义上属于同一组操作；需要把主次操作并排呈现
- 不适用：按钮是互斥选项的切换，改用 EbSegmented；按钮超过三个且含次要操作，收进 EbDropdown
- 槽位：`default`
- 状态：default
- 令牌：`--eb-border`、`--eb-radius-control`
- 禁止：组内出现两个强调主操作；把无关操作凑成一组

### EbFloatButton

- 用途：固定悬浮操作按钮：可展开子项、带徽标与提示，支持固定在视口或容器内。
- 适用：页面需要一个始终可达的主动作；移动端需要拇指可达的主操作
- 不适用：主操作已固定在顶栏，不要重复；同屏还有其他悬浮层，会互相遮挡；桌面端页面本身有充足操作位置
- 槽位：`default`
- 状态：collapsed、expanded
- 令牌：`--eb-primary`、`--eb-shadow-overlay`、`--eb-radius-panel`
- 禁止：与返回顶部按钮占用同一角落；悬浮按钮遮挡表格操作列

### EbFloatButtonGroup

- 用途：悬浮按钮组：一个触发器展开一组子按钮，可配置展开方向与位置。
- 适用：需要把多个悬浮动作收在一个入口下；移动端有多个可选的次要操作
- 不适用：只需一个动作，改用 EbFloatButton；动作超过五个，改用 EbActionSheet
- 槽位：`default`、`trigger`
- 状态：collapsed、expanded
- 令牌：`--eb-primary`、`--eb-shadow-overlay`
- 禁止：子项超过五个；展开后遮挡主内容的关键区域

### EbLink

- 用途：文字链接：underlined 与语义色控制呈现，disabled 控制可用性，可承载跳转或点击。
- 适用：行内需要跳转入口；次级操作需要以文字形式出现
- 不适用：页面主操作，改用 EbButton；同屏出现大量链接导致层级混乱
- 槽位：`default`
- 状态：default、hover、visited、disabled
- 令牌：`--eb-primary`、`--eb-text-secondary`
- 禁止：用链接样式承载按钮行为却不提供键盘语义；把链接当主操作

### EbAutoComplete

- 用途：输入联想：静态候选按前缀过滤，或经异步取数并内置防抖与过期响应丢弃，支持键盘选择。
- 适用：选项数量大且用户知道自己要找什么；候选需要远程搜索
- 不适用：选项固定且数量少，改用 EbSelect；用户不需要输入而只需浏览候选，改用 EbSelect 或列表；需要多选并回显标签，改用 EbSelect 的 multiple
- 槽位：`option`
- 状态：default、open、loading、disabled
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-surface`
- 禁止：异步联想不给加载反馈；允许自由输入但校验时静默丢弃

### EbCascader

- 用途：多级层级数据的逐级选择器：按列展开选择，支持搜索、清空、多选标签与自定义字段映射。
- 适用：选项本身是多层级的，且必须逐级确定；需要同时看到每一级的当前选择
- 不适用：层级很深但不要求逐级展示，改用 EbTreeSelect；只有两级且选项少，改用两个联动的 EbSelect；选项是扁平列表，改用 EbSelect；需要在面板里勾选父子联动，改用 EbTree
- 槽位：无
- 状态：default、open、multiple、disabled、clearable
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-surface`、`--eb-primary`
- 禁止：层级超过四级仍用级联而不给搜索；用级联承载扁平枚举

### EbCascaderPanel

- 用途：EbCascader 的面板本体：不带输入框触发器，适合嵌在弹窗、表单空白区或自定义触发器里。
- 适用：需要把级联面板直接摊在页面或弹窗里；触发器要自定义
- 不适用：常规下拉选择，直接用 EbCascader；面板需要多选并跨级勾选，改用 EbTree
- 槽位：无
- 状态：default、multiple
- 令牌：`--eb-surface`、`--eb-border`
- 禁止：脱离触发器后不提供明确的确定入口

### EbCheckbox

- 用途：表达可多选的布尔项。
- 适用：可独立或成组多选；挂件显隐、列设置等开关集合
- 不适用：选项互斥；只有一个开关且即时生效
- 槽位：`default`
- 状态：default、focus、checked、disabled
- 令牌：`--eb-primary`、`--eb-border-strong`
- 禁止：一行塞下超过六个选项而不分组；用勾选框表达立即生效的单一开关

### EbCheckboxButton

- 用途：按钮形态的复选项：与 EbCheckboxGroup 搭配，把多选呈现为分段按钮。
- 适用：多选项很少且需要按钮形态；并排的多选切换
- 不适用：选项需要逐行说明，改用 EbCheckbox；选项超过五个，改用 EbSelect 的 multiple
- 槽位：`default`
- 状态：default、checked、disabled
- 令牌：`--eb-primary`、`--eb-border`、`--eb-control-h`
- 禁止：把复选按钮当操作按钮；与单选按钮在同一组里混用

### EbCheckboxGroup

- 用途：把一组勾选框收成一个值，统一读写与校验。
- 适用：多选集合超过两项；挂件显隐、权限勾选
- 不适用：选项互斥；选项之间有层级依赖
- 槽位：`default`
- 状态：default、disabled
- 令牌：`--eb-primary`
- 禁止：组内混放非勾选框内容；全选与反选没有文字入口

### EbColorPicker

- 用途：取色器：饱和度与色相面板加预设色板，支持透明度通道与多种色彩格式。
- 适用：需要精确指定一个颜色；主题定制或标签配色
- 不适用：只允许从品牌色里选，改用预设色块加 EbRadioGroup；颜色是系统语义而非用户可调，不要开放取色
- 槽位：无
- 状态：default、open、disabled
- 令牌：`--eb-border`、`--eb-surface`、`--eb-control-h`
- 禁止：让用户自由取色却在校验时限制到白名单；不提供十六进制文本入口

### EbColorPickerPanel

- 用途：EbColorPicker 的面板本体：不带触发器，用于把取色面板直接摊在页面或弹层里。
- 适用：需要常驻展示取色面板；触发器样式需要完全自定义
- 不适用：常规下拉取色，直接用 EbColorPicker
- 槽位：无
- 状态：default
- 令牌：`--eb-border`、`--eb-surface`
- 禁止：摊开面板却不给当前值文本

### EbDatePicker

- 用途：日期选择器：按日、周、月、年或区间选择日期，面板基于日历本体，支持格式化与可清空。
- 适用：需要选择具体某一天或日期区间；日期需要按固定格式回填
- 不适用：只需要选择固定间隔的时间点，改用 EbTimeSelect；需要选择时刻而非日期，改用 EbTimePicker；需要在日历上展示事件标记，改用 EbCalendar
- 槽位：无
- 状态：default、open、range、disabled、clearable
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-primary`、`--eb-surface`
- 禁止：用纯文本输入替代日期选择而不做格式校验；区间选择两个独立输入框且不联动

### EbForm

- 用途：表单容器：以 model 与 rules 驱动整组校验，统一标签位置、宽度、尺寸与禁用状态。
- 适用：多个字段需要在提交前统一校验；字段标签需要统一对齐与宽度；需要整体禁用或整体控制尺寸
- 不适用：只有一两个字段且无校验，直接用 EbInput 加 EbButton；查询与重置型筛选表单，改用 EbSearchFilter；字段超过八个且必须连续填写，改用 EbSteps 分步
- 槽位：`default`
- 状态：default、inline、disabled、validating
- 令牌：`--eb-space-4`、`--eb-control-h`、`--eb-danger`
- 禁止：同屏出现两个以上并列表单；在标签位置与宽度上逐字段手写样式；把不可编辑信息塞进表单只为对齐

### EbFormItem

- 用途：表单字段容器：承载标签、必填标记、校验状态与错误提示，通过 prop 绑定到 model 上的字段。
- 适用：在 EbForm 内声明一个字段；字段需要标签与错误提示的位置约束
- 不适用：脱离 EbForm 单独使用；自己手写标签加输入框加错误文案的三段结构
- 槽位：`label`、`default`
- 状态：default、error、validating、disabled、required
- 令牌：`--eb-danger`、`--eb-text-secondary`、`--eb-space-2`
- 禁止：用占位符替代标签；错误提示只靠边框变色而不给文案

### EbImportExportPanel

- 用途：批量导入与数据导出的双分区面板：组件本身不做网络请求，选择文件与点击导出都交由消费方处理。
- 适用：需要同时提供导入与导出两个入口；需要下载模板再上传的标准导入流程
- 不适用：只需要上传文件，改用 EbUpload；只需要下载文件，用一个按钮加链接即可
- 槽位：`export-extra`
- 状态：default、loading
- 令牌：`--eb-border`、`--eb-surface-subtle`、`--eb-primary`
- 禁止：不说明导入模板的字段要求；导入失败不给逐行错误反馈

### EbInput

- 用途：录入单行文本或数值。
- 适用：字段值短且可直接输入
- 不适用：选项固定且超过 5 个；需要多行说明
- 槽位：无
- 状态：default、focus、error、disabled、readonly
- 令牌：`--eb-border-color`、`--eb-border-color-hover`、`--eb-color-danger`、`--eb-color-danger-light-9`、`--eb-color-primary`、`--eb-component-size`、`--eb-component-size-large`、`--eb-component-size-small`、`--eb-disabled-bg-color`、`--eb-disabled-border-color`、`--eb-disabled-text-color`、`--eb-duration-fast`、`--eb-ease-out`、`--eb-fill-color-blank`、`--eb-font-size-base`、`--eb-font-size-xs`、`--eb-input-border-color`、`--eb-input-border-radius`、`--eb-input-focus-border-color`、`--eb-input-height`、`--eb-input-hover-border-color`、`--eb-input-icon-color`、`--eb-input-placeholder-color`、`--eb-input-text-color`、`--eb-line-height-base`、`--eb-motion-duration`、`--eb-motion-ease-out`、`--eb-primary-soft`、`--eb-radius-md`、`--eb-space-1`、`--eb-text-color-placeholder`、`--eb-text-color-regular`、`--eb-text-color-secondary`、`--eb-transition-duration-fast`
- 禁止：仅用 placeholder 代替标签；错误只显示在全局提示

### EbInputNumber

- 用途：数值输入：带步进按钮与加减控制，支持精度、范围限制与严格步进。
- 适用：输入的是数值且需要范围或精度约束；需要加减微调而非自由填写
- 不适用：取值在有限几个档位之间，改用 EbRadioGroup 或 EbSegmented；需要拖动调整且范围较大，改用 EbSlider；输入的是金额等需要格式化的长数字，改用 EbInput 加格式化
- 槽位：`addon-before`、`addon-after`
- 状态：default、focus、disabled、readonly、error
- 令牌：`--eb-border-color`、`--eb-border-color-hover`、`--eb-color-primary`、`--eb-component-size`、`--eb-component-size-large`、`--eb-component-size-small`、`--eb-disabled-bg-color`、`--eb-disabled-border-color`、`--eb-disabled-text-color`、`--eb-duration-fast`、`--eb-ease-out`、`--eb-fill-color-blank`、`--eb-fill-color-light`、`--eb-font-size-base`、`--eb-input-number-height`、`--eb-primary-soft`、`--eb-radius-md`、`--eb-radius-small`、`--eb-surface-hover`、`--eb-text-color-placeholder`、`--eb-text-color-primary`、`--eb-text-color-regular`、`--eb-text-color-secondary`、`--eb-transition-duration-fast`
- 禁止：让用户自由输入超出 min 与 max 的值再静默纠正；用数值输入承载枚举选择

### EbMention

- 用途：在文本域中输入前缀唤起候选面板，选中后插入提及标记，支持键盘导航。
- 适用：评论或工单里需要 @ 某人；需要在正文中插入结构化引用
- 不适用：选择对象与正文无关，改用 EbSelect 单独成字段；只需要展示已提及的人，改用 EbTag 列表
- 槽位：无
- 状态：default、open、disabled
- 令牌：`--eb-border`、`--eb-surface`、`--eb-primary`
- 禁止：候选里不显示可区分的身份信息（同名时）；不提示可 @ 的范围

### EbOption

- 用途：下拉选项：在 EbSelect 内声明一个可选值，携带标签与禁用状态。
- 适用：在 EbSelect 内声明一个选项
- 不适用：选项由接口返回且数量不定，改用 EbSelect 的 options 配置；选项需要分组，改用 EbOptionGroup
- 槽位：`default`
- 状态：default、selected、disabled
- 令牌：无
- 禁止：在同一 Select 里混用 option 子件与 options 配置；用空 label 的选项

### EbOptionGroup

- 用途：下拉选项分组：在 EbSelect 内为一组 eb-option 提供分组标题。
- 适用：选项需要按类别分组以加快定位
- 不适用：选项本身有层级从属关系，改用 EbCascader 或 EbTreeSelect
- 槽位：`default`
- 状态：default、disabled
- 令牌：无
- 禁止：分组标题与选项文案重复；分组层数超过一层

### EbOtpInput

- 用途：方框式验证码输入：逐位自动前进与回退，粘贴整段验证码自动分配，支持掩码与数字键盘唤起。
- 适用：短信或邮件的六位验证码输入；需要逐位明确的短码输入
- 不适用：输入的是密码，改用 EbInput 的 password 形态；位数可变或较长，改用 EbInput
- 槽位：无
- 状态：default、focus、error、disabled
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-danger`
- 禁止：位数与真实验证码不一致；输入完成后不自动聚焦到提交

### EbRadio

- 用途：在一组互斥选项里选一个。
- 适用：选项二到五个且互斥；筛选气泡里的优先级、范围
- 不适用：选项超过七个；需要多选
- 槽位：`default`
- 状态：default、focus、checked、disabled
- 令牌：`--eb-primary`、`--eb-border-strong`
- 禁止：用单选表达可多选的需求；没有“全部”这类默认项

### EbRadioButton

- 用途：按钮形态的单选项：与 EbRadioGroup 搭配，把单选呈现为分段按钮。
- 适用：单选项很少且需要按钮形态表达；并排的互斥切换
- 不适用：选项没有固定宽度且需要紧凑排列，改用 EbSegmented；选项超过五个，改用 EbSelect；需要多选，改用 EbCheckboxButton
- 槽位：`default`
- 状态：default、checked、disabled
- 令牌：`--eb-primary`、`--eb-border`、`--eb-control-h`
- 禁止：把按钮单选当主操作按钮用；选项宽度差异过大导致栅格错位

### EbRadioGroup

- 用途：把一组单选项收成一个值。
- 适用：互斥选项二到五个
- 不适用：选项超过七个；选项之间有层级依赖
- 槽位：`default`
- 状态：default、disabled
- 令牌：`--eb-primary`
- 禁止：组内混放非单选内容；默认不选中任何一项

### EbRate

- 用途：评分：以图标表达等级选择，支持半星、阈值变色与只读展示。
- 适用：用户对体验做等级评价；只读展示已有评分
- 不适用：维度需要文字说明，改用 EbRadioGroup；评分项超过七档，改用 EbSlider 或 EbSelect
- 槽位：无
- 状态：default、readonly、disabled、half
- 令牌：`--eb-warning`、`--eb-text-muted`
- 禁止：用评分表达非等级含义；只读评分与可编辑评分的观感无法区分

### EbSearchFilter

- 用途：查询与重置二合一的筛选表单：按配置声明字段，支持输入框与下拉，内置查询与重置并支持回车触发。
- 适用：列表页需要一条紧凑的查询条；筛选字段固定且以配置描述
- 不适用：筛选条件是高频快筛，改用 EbSegmented 直接常驻；字段需要复杂联动或高度定制，改用 EbForm 自行组装；工作台已有 filters 槽，直接用工作区筛选行
- 槽位：`actions`
- 状态：default、loading
- 令牌：`--eb-control-h`、`--eb-space-3`、`--eb-border`
- 禁止：筛选字段超过六个仍不折叠；查询与重置按钮位置在不同页面不一致

### EbSelect

- 用途：从固定选项中选择一个或多个值。
- 适用：选项可枚举且多于三个
- 不适用：选项少于三个，用分段控件或单选更直接；选项需要自由输入
- 槽位：`default`
- 状态：default、focus、open、disabled
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-focus-ring`
- 禁止：仅用 placeholder 代替标签；选项超过二十个而不提供搜索

### EbSlider

- 用途：滑块：拖动选择区间内的数值，支持双端范围、垂直方向与自定义提示格式。
- 适用：数值范围大且允许连续微调；需要直观表达所处区间位置；双端范围筛选
- 不适用：需要精确输入具体数值，改用 EbInputNumber；取值是离散枚举，改用 EbSegmented 或 EbRadioGroup；可选档位少且每档有名称，改用 EbRate 或分段
- 槽位：无
- 状态：default、dragging、disabled
- 令牌：`--eb-primary`、`--eb-border`、`--eb-surface-active`
- 禁止：用滑块承载需要输入精确数值的字段；不提供当前值文本

### EbSwitch

- 用途：开关：在两态之间即时切换，支持加载中、激活文案与自定义值。
- 适用：开关状态立即生效且无需确认；两项互斥且语义是开与关
- 不适用：切换需要提交后才生效，改用 EbCheckbox；选项超过两个，改用 EbRadioGroup 或 EbSegmented；改动影响范围大且需要二次确认，改用 EbPopconfirm 包裹
- 槽位：`description`
- 状态：default、checked、loading、disabled
- 令牌：`--eb-border-color`、`--eb-color-primary`、`--eb-color-white`、`--eb-component-size`、`--eb-duration-base`、`--eb-duration-fast`、`--eb-ease-out`、`--eb-font-size-base`、`--eb-font-size-xs`、`--eb-motion-ease-standard`、`--eb-primary-soft`、`--eb-radius-circle`、`--eb-radius-full`、`--eb-shadow-1`、`--eb-switch-core-height`、`--eb-switch-core-width`、`--eb-switch-off-color`、`--eb-switch-on-color`、`--eb-text-color-primary`、`--eb-text-color-regular`、`--eb-text-muted`
- 禁止：把开关用在需要点保存才生效的表单里而不说明；用开关承载三个以上状态

### EbTextarea

- 用途：录入多行文本：用于说明、原因或备注等可能超过一行的字段。
- 适用：说明、原因或备注可能超过一行
- 不适用：字段值是可枚举短选项
- 槽位：无
- 状态：default、focus、error、disabled
- 令牌：`--eb-border`、`--eb-focus-ring`
- 禁止：默认态展示长帮助段

### EbTimePicker

- 用途：时间选择器：时、分、秒各为一列滚轮，支持范围选择与任意格式。
- 适用：需要连续时间中的某一时刻；需要精确到秒
- 不适用：只需要从离散时间点里选，改用 EbTimeSelect；需要日期加时间，改用 EbDatePicker 的 datetime 形态
- 槽位：无
- 状态：default、open、range、disabled
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-primary`
- 禁止：让用户为固定班次手敲时间；范围两端格式不一致

### EbTimeSelect

- 用途：下拉式固定时间点选择：由起止与步长生成等间隔选项，适合会议安排与班次选择这类离散时间。
- 适用：可选时间点是等间隔的固定集合；需要快速选半小时或整点
- 不适用：需要任意时刻或精确到秒，改用 EbTimePicker；时间点数量很多且无规律，改用 EbSelect 配自定义选项
- 槽位：无
- 状态：default、open、disabled
- 令牌：`--eb-control-h`、`--eb-border`
- 禁止：用它承载需要自由输入的时间；步长过小导致选项上百条

### EbTransfer

- 用途：双栏数据搬运：勾选左侧候选后移入右侧，支持搜索过滤与单向右移。
- 适用：需要明确表达已选与未选两组；需要在两组之间反复调整；权限、成员、字段的分配
- 不适用：选项很少，改用 EbCheckboxGroup；只需要从一组长列表里多选，改用 EbSelect 的 multiple；选项超过数百且无搜索，改用带过滤的列表
- 槽位：`item`
- 状态：default、filtered、disabled
- 令牌：`--eb-surface`、`--eb-border`、`--eb-control-h`
- 禁止：两侧都不提供搜索；把搬运结果藏在左右列表之外再汇总一遍

### EbTreeSelect

- 用途：下拉树选择器：Tree 与选择器的组合，支持单选、多选、过滤与懒加载，触发器可显示已选标签。
- 适用：层级数据需要以紧凑的下拉方式选择；需要多选并回显标签；层级较深但要省出页面空间
- 不适用：需要同时看到每一级的当前选择路径，改用 EbCascader；树需要常驻可见以便反复勾选，改用 EbTree；数据是扁平的，改用 EbSelect；选项超过上千且需要搜索定位，改用 EbAutoComplete 配远程取数
- 槽位：`default`
- 状态：default、open、multiple、disabled、clearable
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-surface`、`--eb-primary`
- 禁止：用它承载扁平枚举；多选后不回显已选项

### EbUpload

- 用途：文件上传：支持点击与拖拽、多选、数量限制、自动或手动上传，并回传进度与结果。
- 适用：用户需要提交本地文件；需要上传进度与失败重试
- 不适用：批量导入业务数据并需要字段映射，改用 EbImportExportPanel；只是展示已有附件，改用列表加 EbLink
- 槽位：`trigger`
- 状态：default、dragging、uploading、success、error
- 令牌：`--eb-border`、`--eb-surface-subtle`、`--eb-primary`、`--eb-danger`
- 禁止：拖拽区之外没有可点击入口；失败后不提供重试；不给文件类型与大小限制提示

### EbActionSheet

- 用途：移动端底部动作面板：从底部升起一组操作项，带取消入口与点击后自动收起。
- 适用：移动端需要展示一组并列操作；需要替代右键菜单
- 不适用：桌面端，改用 EbDropdown 或 EbContextMenu；需要输入内容，改用 EbDialog 或 EbDrawer；操作项超过七条，改用独立页面
- 槽位：`title`、`default`
- 状态：closed、open
- 令牌：`--eb-bg-color-overlay`、`--eb-radius-panel`、`--eb-danger`
- 禁止：缺少取消入口；危险操作与普通操作样式无区分

### EbContextMenu

- 用途：在光标处弹出的上下文菜单：区域内右键即弹出并阻止浏览器默认菜单，支持配置驱动或命令式打开。
- 适用：表格行或列表项需要就地操作；需要降低行内按钮密度的次级操作
- 不适用：操作必须能被发现，右键菜单是隐藏入口；移动端没有右键，改用 EbActionSheet；顶部固定位置的菜单，改用 EbDropdown
- 槽位：`default`
- 状态：hidden、visible
- 令牌：`--eb-bg-color-overlay`、`--eb-shadow-overlay`、`--eb-radius-panel`
- 禁止：把唯一入口放在右键菜单；菜单项超过十条不分隔

### EbDialog

- 用途：承载需要聚焦完成的短任务。
- 适用：新建、确认或少量字段编辑
- 不适用：超过 8 个字段；需要与页面数据持续对照
- 槽位：`default`、`footer`
- 状态：closed、open
- 令牌：`--eb-shadow-overlay`、`--eb-radius-panel`
- 禁止：对话框内再开对话框；用对话框承载完整业务流程

### EbDrawer

- 用途：侧滑抽屉：从侧边或底部推入的面板，保留背景上下文，适合详情查看与就地编辑。
- 适用：需要在不离开当前页面的前提下查看或编辑一条记录；表单字段较多但不需要整页跳转；需要保留背景作为参照
- 不适用：需要用户明确确认且不能同时看别的内容，改用 EbDialog；只是一句话说明，改用 EbTooltip 或 EbMessage；移动端的多项操作选择，改用 EbActionSheet；整页详情本身就是任务目标，改用独立页面
- 槽位：`header`、`default`、`footer`
- 状态：closed、open、loading
- 令牌：`--eb-bg-color-overlay`、`--eb-shadow-overlay`、`--eb-sidebar-w`
- 禁止：抽屉里再开抽屉；底部操作区放两个以上主操作；打开时不锁定背景滚动

### EbDropdown

- 用途：把低频操作收进点击展开的菜单。
- 适用：视图、导出、密度等低频操作；列级或挂件级的更多操作
- 不适用：高频主操作；选项需要常驻可见
- 槽位：`default`、`trigger`、`dropdown`
- 状态：closed、open、disabled
- 令牌：`--eb-shadow-overlay`、`--eb-surface`、`--eb-border`
- 禁止：把主操作藏进下拉；菜单项只有图标没有文字

### EbDropdownItem

- 用途：下拉菜单里的单个命令。
- 适用：下拉菜单的选项
- 不适用：需要二级确认的动作，改用对话框
- 槽位：`default`
- 状态：default、hover、disabled
- 令牌：`--eb-surface-hover`、`--eb-text`
- 禁止：用图标代替文字；危险动作与普通动作之间没有分隔

### EbDropdownMenu

- 用途：下拉菜单的列表容器。
- 适用：作为 EbDropdown 的 dropdown 槽位内容
- 不适用：脱离下拉单独使用
- 槽位：`default`
- 状态：default
- 令牌：`--eb-surface`、`--eb-border`
- 禁止：菜单内混放表单控件而不分组

### EbImageViewer

- 用途：全屏图片预览：多图切换、缩放与旋转，EbImage 的放大预览即由它承载，也可独立挂在自己的触发器上。
- 适用：需要全屏查看图片细节；多图之间需要切换浏览
- 不适用：只是展示缩略图，用 EbImage 即可；需要评论或标注图片，改用 EbDrawer 承载
- 槽位：无
- 状态：open、closed
- 令牌：`--eb-bg-color-overlay`
- 禁止：用预览器承载非图片内容；打开时不锁定背景滚动

### EbPopconfirm

- 用途：对单一动作做轻量二次确认。
- 适用：动作有明确后果但不需要完整表单
- 不适用：不可逆且影响面大；需要填写原因
- 槽位：`default`
- 状态：closed、open
- 令牌：`--eb-shadow-overlay`
- 禁止：使用泛化“确定吗”；确认按钮无对象上下文

### EbPopover

- 用途：在触发元素旁展开一块轻量面板，承载筛选或勾选。
- 适用：挂件显隐、二到五项筛选；内容少于一个对话框的信息量
- 不适用：需要填写并提交的表单；内容需要与页面持续对照
- 槽位：`default`、`title`、`content`
- 状态：closed、open
- 令牌：`--eb-surface`、`--eb-border`、`--eb-shadow-overlay`
- 禁止：把主操作放进气泡；气泡里塞超过六个控件

### EbPopper

- 用途：所有浮层共用的定位底座：floating-ui 定位、多种触发方式、延迟显露与自动翻转，业务一般不直接使用。
- 适用：需要自建一种新的浮层而不想重做定位与关闭逻辑；浮层内容完全自定义
- 不适用：只需要文字提示，改用 EbTooltip；点击后弹出小面板，改用 EbPopover；需要下拉动作列表，改用 EbDropdown；需要模态确认，改用 EbDialog
- 槽位：`trigger`、`default`
- 状态：hidden、visible
- 令牌：`--eb-bg-color-overlay`、`--eb-shadow-overlay`、`--eb-radius-panel`
- 禁止：用它替代已封装好的 Tooltip / Popover / Dropdown；页面切换时未收起打开中的浮层

### EbTooltip

- 用途：悬停或聚焦后出现的轻量文字提示：十二个方位自适应、空间不足自动翻转、箭头自动锚定。
- 适用：解释图标按钮的含义；展示被截断文本的完整内容；补充简短的操作说明
- 不适用：提示里需要按钮或链接，改用 EbPopover；信息是必须读到的，直接写在页面上；移动端没有悬停，改用长按面板或直接展示
- 槽位：`default`、`content`
- 状态：hidden、visible
- 令牌：`--eb-bg-color-overlay`、`--eb-radius-control`
- 禁止：把必须存在的信息只放进提示；提示文本长到需要换行阅读

### EbTour

- 用途：分步引导：聚光遮罩高亮目标元素，卡片自动避让定位，滚动与缩放时跟随，支持键盘跳过。
- 适用：新功能首次使用需要逐步说明；复杂流程需要就地指引
- 不适用：功能本身可以靠布局自解释，引导只会打断；步骤超过五步，改用文档或帮助中心；用户会反复进入的页面，每次引导都是干扰
- 槽位：`title`、`default`
- 状态：closed、active、finished
- 令牌：`--eb-bg-color-overlay`、`--eb-primary`、`--eb-shadow-overlay`
- 禁止：目标元素不可见时仍强制展示；步骤超过五步；不提供跳过入口

### EbAlert

- 用途：页内提示条：按语义等级展示标题与说明，可带图标与关闭按钮。
- 适用：页面内需要常驻一条需要注意的信息；操作前后需要就地说明规则或风险
- 不适用：只是一次性操作反馈，改用 EbMessage；需要用户确认后再继续，改用 EbDialog 或 EbPopconfirm；信息只与某个字段相关，用字段内提示更准确
- 槽位：`icon`、`title`、`default`、`close`
- 状态：info、success、warning、error、closable
- 令牌：`--eb-success-soft`、`--eb-warning-soft`、`--eb-danger-soft`、`--eb-surface-subtle`
- 禁止：同一页面堆三条以上提示条；把必须确认的操作只写成提示条

### EbEmpty

- 用途：列表、表格与搜索结果无数据时的占位提示，内置主题变量驱动的插画与暂无数据文案，可自定义插画与描述。
- 适用：区域无数据时的占位；筛选后无结果需要说明；首屏空态需要给出下一步
- 不适用：加载尚未结束，改用 EbSkeleton 或 EbSpin；整页错误，改用 EbResult；数据只是暂时为空且会自动刷新，用轻量一行文案即可
- 槽位：`image`、`description`、`default`
- 状态：default、compact
- 令牌：`--eb-text-secondary`、`--eb-surface-subtle`
- 禁止：空态里不给任何下一步；用空态承载错误信息

### EbEmptyState

- 用途：说明当前没有内容，并给出下一步。
- 适用：无数据、无结果、异常或权限不足
- 不适用：数据只是加载中
- 槽位：`title`、`description`、`actions`
- 状态：default、compact
- 令牌：`--eb-text-secondary`、`--eb-surface-hover`
- 禁止：空态连续三张零值卡；空态写长段产品介绍；空态里出现两个以上下一步

### EbMessage

- 用途：对动作结果提供非阻塞反馈。
- 适用：保存、审批、复制等动作完成
- 不适用：需要用户立即决策；错误需要就地修正
- 槽位：无
- 状态：success、info、warning、error
- 令牌：`--eb-success`、`--eb-warning`、`--eb-danger`
- 禁止：用 Toast 替代字段错误；连续堆叠多条相同消息

### EbProgress

- 用途：展示单个指标的完成百分比（线性或环形）。
- 适用：看板挂件的进度环
- 不适用：多个进度条同屏竞争
- 槽位：`default`
- 状态：default
- 令牌：`--eb-color-danger`、`--eb-color-primary`、`--eb-color-success`、`--eb-color-warning`、`--eb-color-white`、`--eb-duration-slow`、`--eb-fill-color`、`--eb-font-size-xs`、`--eb-motion-ease-standard`、`--eb-radius-full`、`--eb-space-2`、`--eb-text-color-regular`
- 禁止：进度色写死不走主题

### EbResult

- 用途：流程终态反馈：成功、失败、警告与 403/404/500 等状态，自带图标与默认文案，操作放在额外区。
- 适用：提交完成后的整块结果页；错误页与无权限页；异步任务结束后的结论
- 不适用：只需一行操作反馈，改用 EbMessage；区域无数据而非流程结束，改用 EbEmpty；用户还在流程中，不要提前给终态
- 槽位：`icon`、`title`、`subTitle`、`extra`、`default`
- 状态：success、error、warning、info、403、404、500
- 令牌：`--eb-success`、`--eb-danger`、`--eb-warning`、`--eb-text-secondary`
- 禁止：终态页不给任何下一步；用终态组件承载表单或列表

### EbSkeleton

- 用途：骨架屏：在内容到位前用结构占位，支持模板插槽与预设形态，减少加载时的布局跳动。
- 适用：首屏数据结构可预期；需要避免加载完成后的布局跳动
- 不适用：结构不可预期，改用 EbSpin；加载在百毫秒内结束，骨架闪烁反而更差；局部操作反馈，用按钮自身加载态
- 槽位：`template`、`default`
- 状态：loading、animated
- 令牌：`--eb-surface-active`、`--eb-border`
- 禁止：骨架形状与真实内容结构不一致；加载完成瞬间整体高度跳变

### EbSkeletonAvatar

- 用途：头像形态的骨架占位：用于自定义骨架里预留头像尺寸。
- 适用：需要为尚未加载的头像占位
- 不适用：直接用 EbSkeletonItem 的 avatar 形态更省事
- 槽位：无
- 状态：default、animated
- 令牌：`--eb-surface-active`
- 禁止：为不会出现的头像占位

### EbSkeletonButton

- 用途：按钮形态的骨架占位：用于自定义骨架里预留操作区尺寸。
- 适用：需要为尚未加载的操作按钮占位
- 不适用：直接用 EbSkeletonItem 的 button 形态更省事
- 槽位：无
- 状态：default、animated
- 令牌：`--eb-surface-active`、`--eb-control-h`
- 禁止：为不会出现的按钮占位

### EbSkeletonImage

- 用途：图片形态的骨架占位：用于自定义骨架里预留图片区域。
- 适用：需要为尚未加载的图片占位
- 不适用：图片加载失败需要占位，改用 EbImage 的 error 槽
- 槽位：无
- 状态：default、animated
- 令牌：`--eb-surface-active`
- 禁止：占位比例与真实图片比例不一致

### EbSkeletonInput

- 用途：输入框形态的骨架占位：用于自定义骨架里预留表单控件尺寸。
- 适用：需要为尚未加载的输入框占位
- 不适用：直接用 EbSkeleton 的表格或文本预设更省事
- 槽位：无
- 状态：default、animated
- 令牌：`--eb-surface-active`、`--eb-control-h`
- 禁止：在表单骨架里用输入框占位替代标签占位

### EbSkeletonItem

- 用途：骨架屏的单个占位块：按形态渲染文本行、图片或按钮轮廓。
- 适用：需要在自定义骨架模板里拼出与真实布局对应的结构
- 不适用：不需要精确还原结构，直接用 EbSkeleton 的预设
- 槽位：无
- 状态：text、image、button、avatar
- 令牌：`--eb-surface-active`
- 禁止：占位块数量与真实内容差距过大

### EbSpin

- 用途：加载指示器：独立指示、包裹内容并加半透明遮罩、或全屏遮罩三种形态，支持延迟显示与进度百分比。
- 适用：局部区域正在请求数据；需要在保留内容结构的同时表达加载
- 不适用：首屏结构未知，改用 EbSkeleton 占位；加载在百毫秒内结束，延迟显示即可，不必加遮罩；整页加载且无法交互，用顶栏进度条更轻
- 槽位：`indicator`、`description`、`default`
- 状态：default、wrapped、fullscreen、delayed
- 令牌：`--eb-primary`、`--eb-bg-color-overlay`
- 禁止：包裹整页内容导致所有交互失效；加载无任何文字说明

### EbGateAction

- 用途：带行动前提与解锁条件的门控按钮，把未满足的原因与当前状态同屏交代清楚，而不是只给一个禁用态。
- 适用：高风险操作需要前置条件、人工确认或证据齐备后才可执行；需要向用户与 AI Agent 解释按钮当前为何不可执行
- 不适用：普通无门控提交按钮，改用 EbButton
- 槽位：`default`、`icon`、`reason`
- 状态：locked、unlocked、loading、done
- 令牌：`--eb-action`、`--eb-border-strong`、`--eb-warning-soft`
- 禁止：只禁用按钮却不在界面说明解锁条件

### EbProvenance

- 用途：口径与可信来源展示：同屏呈现数值、分母、同比/变化、更新时间与风险口径 caveat。
- 适用：指标数值依赖统计口径、数据新鲜度或未知数据占比，需要交代判断依据
- 不适用：无需交代口径的简单装饰文本，改用 EbText 或 EbStatistic
- 槽位：无
- 状态：default
- 令牌：`--eb-unknown-soft`、`--eb-text-secondary`
- 禁止：把关键口径或风险 caveat 只藏进 tooltip

### EbCompositionBar

- 用途：构成条：展示总量各分段占比，并可单独标出未知/未上报占比与 hatch 纹理。
- 适用：需要展示构成比例且存在未知占比，不能把未知部分静默摊给其他分类
- 不适用：精确单值趋势对比，改用图表组件
- 槽位：无
- 状态：default、loading、empty
- 令牌：`--eb-unknown-soft`、`--eb-series-1`
- 禁止：用 100% 堆叠掩盖未知数据缺口
