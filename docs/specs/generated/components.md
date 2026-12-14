# NG 组件注册表

契约版本：`ng-0.3` · 组件：36 个 · 状态：`stable`

覆盖组合骨架、看板与挂件、订单审批配方用到的基础组件，以及少量通用的数据展示组件；后续按迁移顺序扩展。

| 组件 | 分类 | 状态 | 用途 |
| --- | --- | --- | --- |
| `EbAppShell` | composition | stable | 提供应用壳结构：浮层窗口、分组侧栏、顶栏与内容区，不拥有业务数据。 |
| `EbDataWorkspace` | composition | stable | 组织页头、挂件区、视图切换、筛选、选择、主内容和 Inspector，统一任务页结构。桌面宽度下 Inspector 停靠在右侧，页头到主内容整体让位重排。 |
| `EbInspector` | composition | stable | 承载当前项上下文，桌面停靠在内容区右侧，窄屏转为抽屉。 |
| `EbInspectorSection` | composition | stable | 上下文面板正文里的一个分区：可选标题与一句说明、一组内容、一组就地动作，分区之间只靠留白分隔。 |
| `EbWidget` | composition | stable | 任务页挂件卡：图标标题、可选说明与右上角工具位，正文由使用方填充。 |
| `EbBoard` | composition | stable | 按阶段分列的任务看板：列头、列体，以及窄容器下按容器宽度自动折行。每排列数由容器宽度决定，超出自动换行排布，无需横向拖拽。 |
| `EbBoardCard` | composition | stable | 看板卡片：编号与优先级、标题与补充信息、上级、截止、负责人与评论日期，一张卡讲清一件事。 |
| `EbCommandPalette` | navigation | stable | 通过键盘检索和执行页面命令。 |
| `EbDataTable` | data | stable | 展示高密度业务数据，处理选择、排序、分页与行操作。 |
| `EbChart` | data | stable | 在挂件与面板内呈现趋势、占比和分布，随主题令牌换色。 |
| `EbButton` | action | stable | 触发单一动作，表达操作层级。 |
| `EbInput` | form | stable | 录入单行文本或数值。 |
| `EbTextarea` | form | stable | 录入多行文本。 |
| `EbSelect` | form | stable | 从固定选项中选择一个或多个值。 |
| `EbCheckbox` | form | stable | 表达可多选的布尔项。 |
| `EbCheckboxGroup` | form | stable | 把一组勾选框收成一个值，统一读写与校验。 |
| `EbRadio` | form | stable | 在一组互斥选项里选一个。 |
| `EbRadioGroup` | form | stable | 把一组单选项收成一个值。 |
| `EbSegmented` | navigation | stable | 在两到五个互斥视图或筛选之间切换。 |
| `EbDropdown` | overlay | stable | 把低频操作收进点击展开的菜单。 |
| `EbDropdownMenu` | overlay | stable | 下拉菜单的列表容器。 |
| `EbDropdownItem` | overlay | stable | 下拉菜单里的单个命令。 |
| `EbMenuItem` | navigation | stable | 表达应用主导航中的单个入口。 |
| `EbSubMenu` | navigation | stable | 承载可展开的二级导航，父级表达分组，子级表达具体页面。 |
| `EbMenuItemGroup` | navigation | stable | 把主导航条目按职能分组，组标题可折叠，长菜单保持可扫读。 |
| `EbDialog` | overlay | stable | 承载需要聚焦完成的短任务。 |
| `EbPopover` | overlay | stable | 在触发元素旁展开一块轻量面板，承载筛选或勾选。 |
| `EbPopconfirm` | overlay | stable | 对单一动作做轻量二次确认。 |
| `EbEmptyState` | feedback | stable | 说明当前没有内容，并给出下一步。 |
| `EbAvatar` | data | stable | 表达用户或对象身份。 |
| `EbIcon` | data | stable | 提供成套、单色的界面图标。 |
| `EbMessage` | feedback | stable | 对动作结果提供非阻塞反馈。 |
| `EbTag` | data | stable | 标记分类、状态或轻量元信息。 |
| `EbStack` | data | stable | 把一组同级对象摞成一叠，逐张查看或取出。 |
| `EbStatistic` | data | stable | 展示单个核心数值与单位、可选涨跌徽标。 |
| `EbProgress` | feedback | stable | 展示单个指标的完成百分比（线性或环形）。 |

## 槽位、状态与约束

### EbAppShell

- 用途：提供应用壳结构：浮层窗口、分组侧栏、顶栏与内容区，不拥有业务数据。
- 适用：中后台整页入口；需要统一侧栏、顶栏和内容区边界
- 不适用：嵌入式页面或对话框内容；只需要局部布局
- 槽位：`sidebar-logo`、`menu`、`sidebar-utility`、`sidebar-footer`、`topbar-left`、`theme-toggle`、`topbar-search`、`topbar-actions`、`topbar-primary`、`default`
- 状态：default、collapsed
- 令牌：`--eb-sidebar-w`、`--eb-header-h`、`--eb-content-pad`、`--eb-topbar`、`--eb-control-h`、`--eb-shell-gap`
- 禁止：顶栏放一个以上的强调主操作；把与当前页面主任务无关的操作放进顶栏；在菜单槽位塞非导航内容；用分隔线切分侧栏的品牌、导航与账户区

### EbDataWorkspace

- 用途：组织页头、挂件区、视图切换、筛选、选择、主内容和 Inspector，统一任务页结构。桌面宽度下 Inspector 停靠在右侧，页头到主内容整体让位重排。
- 适用：列表、审批、工单等数据任务页；需要同屏列表与上下文
- 不适用：纯展示页；单表单流程
- 槽位：`aside`、`actions`、`widgets`、`views`、`views-actions`、`filters`、`selection-actions`、`default`、`loading`、`empty`、`empty-actions`、`error`、`inspector-header`、`inspector`、`inspector-footer`
- 状态：default、inspected、loading、empty、error
- 令牌：`--eb-surface`、`--eb-border`、`--eb-radius-panel`、`--eb-inspector-w`、`--eb-content-pad-x`、`--eb-workspace-max`、`--eb-widget-h`、`--eb-stack-h`
- 禁止：在骨架内硬编码业务请求；默认态同时出现多个强调主按钮；省略 loading / empty / error；页头与挂件区各用一套左右边界；让面板改变主内容的宽度或位置

### EbInspector

- 用途：承载当前项上下文，桌面停靠在内容区右侧，窄屏转为抽屉。
- 适用：列表行或卡片需要查看并处理详情；不希望跳页丢失列表状态
- 不适用：需要复杂多级页面；内容与当前项无关
- 槽位：`header`、`default`、`footer`
- 状态：open、closed、docked
- 令牌：`--eb-inspector-w`、`--eb-header-h`、`--eb-shadow-overlay`、`--eb-duration-slow`
- 禁止：同时打开多个 Inspector；在 Inspector 内再嵌套抽屉；停靠态盖住主内容而不让工作区让位

### EbInspectorSection

- 用途：上下文面板正文里的一个分区：可选标题与一句说明、一组内容、一组就地动作，分区之间只靠留白分隔。
- 适用：面板正文要分成说明、字段、记录、能做什么几段；同一份详情在不同页面复用，需要一致的段落节奏；某一段末尾有就地操作（领取、标记、查看证据）
- 不适用：正文只有一段内容，直接放进面板即可；需要可折叠的整块内容，用 EbSectionCard；整块面板的主操作——那属于 EbInspector 的 footer
- 槽位：`title`、`meta`、`default`、`actions`
- 状态：default
- 令牌：`--eb-text`、`--eb-text-secondary`、`--eb-text-muted`、`--eb-font-body`、`--eb-font-small`、`--eb-space-2`、`--eb-space-3`
- 禁止：分区之间加分隔线或描边——面板本身已经是一个面；给分区加底色或圆角，做出卡片套卡片；把对象名放进分区标题——那是面板头的事；在分区里右对齐一排按钮抢占面板主操作的位置

### EbWidget

- 用途：任务页挂件卡：图标标题、可选说明与右上角工具位，正文由使用方填充。
- 适用：页头下方的一行概览挂件；一个数值配一个微图形
- 不适用：三张以上只剩数值的同构指标卡；挂件内再嵌面板
- 槽位：`actions`、`default`
- 状态：default、stacked、expanded
- 令牌：`--eb-widget-h`、`--eb-widget-head-pad`、`--eb-widget-tool-h`、`--eb-widget-body-pad`、`--eb-surface`、`--eb-surface-subtle`、`--eb-border`、`--eb-radius-panel`、`--eb-radius-small`、`--eb-card-pad`、`--eb-stack-h`、`--eb-font-number`
- 禁止：一个挂件塞三个以上指标；整行挂件同构（版式相同只换数值）；放大后只把常驻内容横向拉散；密度切换时裁掉挂件内容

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

### EbCommandPalette

- 用途：通过键盘检索和执行页面命令。
- 适用：页面命令超过 5 个；需要快速导航或操作
- 不适用：命令结果依赖模糊猜测且无法确认
- 槽位：无
- 状态：closed、open、empty
- 令牌：`--eb-shadow-overlay`、`--eb-duration-fast`
- 禁止：无权限命令仍可执行；命令不展示影响对象

### EbDataTable

- 用途：展示高密度业务数据，处理选择、排序、分页与行操作。
- 适用：同构字段超过 4 个；需要比较和对齐数值
- 不适用：移动端主任务不适合横向表格；每行信息差异极大
- 槽位：`[column.prop]`、`operations`、`toolbar`
- 状态：default、loading、empty、selected
- 令牌：`--eb-table-header-bg-color`、`--eb-table-row-hover-bg-color`、`--eb-table-font-size`、`--eb-row-h`、`--eb-cell-pad-x`、`--eb-cell-pad-y`
- 禁止：每行都堆满操作按钮；同屏同时使用斑马纹和选中整行底色；用私有 DOM 选择器改核心布局

### EbChart

- 用途：在挂件与面板内呈现趋势、占比和分布，随主题令牌换色。
- 适用：挂件里的趋势或燃尽图；需要与主题同步换色的数据图形
- 不适用：一个挂件里塞三条以上序列；数据只有一两个点
- 槽位：`default`
- 状态：default
- 令牌：`--eb-chart-1`、`--eb-chart-2`、`--eb-chart-3`、`--eb-chart-4`、`--eb-chart-5`、`--eb-chart-6`、`--eb-chart-7`、`--eb-chart-8`、`--eb-chart-grid`、`--eb-text-secondary`
- 禁止：图表色绕过令牌硬编码；挂件行高被图表撑开

### EbButton

- 用途：触发单一动作，表达操作层级。
- 适用：提交、确认、取消或打开下一层
- 不适用：导航优先使用链接；多个同权重动作并列
- 槽位：`default`
- 状态：default、hover、active、focus、loading、disabled
- 令牌：`--eb-control-h`、`--eb-radius-control`、`--eb-action`、`--eb-primary`
- 禁止：一屏多个强调主操作；按钮文案使用“点击这里”；用禁用代替解释

### EbInput

- 用途：录入单行文本或数值。
- 适用：字段值短且可直接输入
- 不适用：选项固定且超过 5 个；需要多行说明
- 槽位：无
- 状态：default、focus、error、disabled、readonly
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-focus-ring`
- 禁止：仅用 placeholder 代替标签；错误只显示在全局提示

### EbTextarea

- 用途：录入多行文本。
- 适用：说明、原因或备注可能超过一行
- 不适用：字段值是可枚举短选项
- 槽位：无
- 状态：default、focus、error、disabled
- 令牌：`--eb-border`、`--eb-focus-ring`
- 禁止：默认态展示长帮助段

### EbSelect

- 用途：从固定选项中选择一个或多个值。
- 适用：选项可枚举且多于三个
- 不适用：选项少于三个，用分段控件或单选更直接；选项需要自由输入
- 槽位：`default`
- 状态：default、focus、open、disabled
- 令牌：`--eb-control-h`、`--eb-border`、`--eb-focus-ring`
- 禁止：仅用 placeholder 代替标签；选项超过二十个而不提供搜索

### EbCheckbox

- 用途：表达可多选的布尔项。
- 适用：可独立或成组多选；挂件显隐、列设置等开关集合
- 不适用：选项互斥；只有一个开关且即时生效
- 槽位：`default`
- 状态：default、focus、checked、disabled
- 令牌：`--eb-primary`、`--eb-border-strong`
- 禁止：一行塞下超过六个选项而不分组；用勾选框表达立即生效的单一开关

### EbCheckboxGroup

- 用途：把一组勾选框收成一个值，统一读写与校验。
- 适用：多选集合超过两项；挂件显隐、权限勾选
- 不适用：选项互斥；选项之间有层级依赖
- 槽位：`default`
- 状态：default、disabled
- 令牌：`--eb-primary`
- 禁止：组内混放非勾选框内容；全选与反选没有文字入口

### EbRadio

- 用途：在一组互斥选项里选一个。
- 适用：选项二到五个且互斥；筛选气泡里的优先级、范围
- 不适用：选项超过七个；需要多选
- 槽位：`default`
- 状态：default、focus、checked、disabled
- 令牌：`--eb-primary`、`--eb-border-strong`
- 禁止：用单选表达可多选的需求；没有“全部”这类默认项

### EbRadioGroup

- 用途：把一组单选项收成一个值。
- 适用：互斥选项二到五个
- 不适用：选项超过七个；选项之间有层级依赖
- 槽位：`default`
- 状态：default、disabled
- 令牌：`--eb-primary`
- 禁止：组内混放非单选内容；默认不选中任何一项

### EbSegmented

- 用途：在两到五个互斥视图或筛选之间切换。
- 适用：表格与看板等视图切换；两个到五个高频筛选
- 不适用：选项超过五个；选项需要说明文字
- 槽位：无
- 状态：default、disabled
- 令牌：`--eb-surface`、`--eb-surface-subtle`、`--eb-border`
- 禁止：用它表达提交类动作；同屏叠放三组以上分段控件

### EbDropdown

- 用途：把低频操作收进点击展开的菜单。
- 适用：视图、导出、密度等低频操作；列级或挂件级的更多操作
- 不适用：高频主操作；选项需要常驻可见
- 槽位：`default`、`trigger`、`dropdown`
- 状态：closed、open、disabled
- 令牌：`--eb-shadow-overlay`、`--eb-surface`、`--eb-border`
- 禁止：把主操作藏进下拉；菜单项只有图标没有文字

### EbDropdownMenu

- 用途：下拉菜单的列表容器。
- 适用：作为 EbDropdown 的 dropdown 槽位内容
- 不适用：脱离下拉单独使用
- 槽位：`default`
- 状态：default
- 令牌：`--eb-surface`、`--eb-border`
- 禁止：菜单内混放表单控件而不分组

### EbDropdownItem

- 用途：下拉菜单里的单个命令。
- 适用：下拉菜单的选项
- 不适用：需要二级确认的动作，改用对话框
- 槽位：`default`
- 状态：default、hover、disabled
- 令牌：`--eb-surface-hover`、`--eb-text`
- 禁止：用图标代替文字；危险动作与普通动作之间没有分隔

### EbMenuItem

- 用途：表达应用主导航中的单个入口。
- 适用：全局导航；当前路径识别
- 不适用：页面内筛选；临时操作列表
- 槽位：`default`
- 状态：default、hover、active、disabled
- 令牌：`--eb-sidebar-w`、`--eb-menu-item-height`
- 禁止：菜单项承担页面主操作；计数只有数字而没有可访问名称

### EbSubMenu

- 用途：承载可展开的二级导航，父级表达分组，子级表达具体页面。
- 适用：同一分组下有二到六个页面；父级需要显示各级计数
- 不适用：只有单个入口；层级超过两级
- 槽位：`title`、`default`
- 状态：open、closed、current
- 令牌：`--eb-surface-active`、`--eb-menu-item-height`
- 禁止：父级本身承担跳转；用子菜单替代分组标题

### EbMenuItemGroup

- 用途：把主导航条目按职能分组，组标题可折叠，长菜单保持可扫读。
- 适用：侧栏条目超过七个；需要按职能分区
- 不适用：条目少于五个；分组超过五个
- 槽位：`title`、`default`
- 状态：expanded、collapsed
- 令牌：`--eb-text-muted`、`--eb-text-secondary`
- 禁止：用分组替代子菜单层级；组标题承担跳转

### EbDialog

- 用途：承载需要聚焦完成的短任务。
- 适用：新建、确认或少量字段编辑
- 不适用：超过 8 个字段；需要与页面数据持续对照
- 槽位：`default`、`footer`
- 状态：closed、open
- 令牌：`--eb-shadow-overlay`、`--eb-radius-panel`
- 禁止：对话框内再开对话框；用对话框承载完整业务流程

### EbPopover

- 用途：在触发元素旁展开一块轻量面板，承载筛选或勾选。
- 适用：挂件显隐、二到五项筛选；内容少于一个对话框的信息量
- 不适用：需要填写并提交的表单；内容需要与页面持续对照
- 槽位：`default`、`title`、`content`
- 状态：closed、open
- 令牌：`--eb-surface`、`--eb-border`、`--eb-shadow-overlay`
- 禁止：把主操作放进气泡；气泡里塞超过六个控件

### EbPopconfirm

- 用途：对单一动作做轻量二次确认。
- 适用：动作有明确后果但不需要完整表单
- 不适用：不可逆且影响面大；需要填写原因
- 槽位：`default`
- 状态：closed、open
- 令牌：`--eb-shadow-overlay`
- 禁止：使用泛化“确定吗”；确认按钮无对象上下文

### EbEmptyState

- 用途：说明当前没有内容，并给出下一步。
- 适用：无数据、无结果、异常或权限不足
- 不适用：数据只是加载中
- 槽位：`title`、`description`、`actions`
- 状态：default、compact
- 令牌：`--eb-text-secondary`、`--eb-surface-hover`
- 禁止：空态连续三张零值卡；空态写长段产品介绍；空态里出现两个以上下一步

### EbAvatar

- 用途：表达用户或对象身份。
- 适用：账户菜单；客户或负责人标识；页头的参与成员
- 不适用：需要区分状态
- 槽位：`default`
- 状态：default、image、fallback
- 令牌：`--eb-surface-hover`、`--eb-text-secondary`
- 禁止：仅靠头像颜色区分用户；浅底上用白字压浅色头像

### EbIcon

- 用途：提供成套、单色的界面图标。
- 适用：辅助识别动作或状态
- 不适用：图标含义不明确且没有文本
- 槽位：无
- 状态：default
- 令牌：`--eb-text-secondary`
- 禁止：emoji 与图标混排；用图标替代关键状态文本

### EbMessage

- 用途：对动作结果提供非阻塞反馈。
- 适用：保存、审批、复制等动作完成
- 不适用：需要用户立即决策；错误需要就地修正
- 槽位：无
- 状态：success、info、warning、error
- 令牌：`--eb-success`、`--eb-warning`、`--eb-danger`
- 禁止：用 Toast 替代字段错误；连续堆叠多条相同消息

### EbTag

- 用途：标记分类、状态或轻量元信息。
- 适用：表格单元格与详情里的状态；状态或分类需要快速扫读
- 不适用：看板卡片的优先级，改用图标加彩色字；标签数量超过行信息本身
- 槽位：`default`
- 状态：default、success、warning、danger、info
- 令牌：`--eb-success-soft`、`--eb-warning-soft`、`--eb-danger-soft`
- 禁止：同屏滥用五种以上标签色；一张卡片里叠三个以上标签

### EbStack

- 用途：把一组同级对象摞成一叠，逐张查看或取出。
- 适用：待办池、牌组这类一摞东西的界面；成员或相关对象的紧凑展示；空间有限、允许逐张翻看
- 不适用：需要同时比对全部内容；内容需要选择或复制；一叠超过十来张
- 槽位：`card`、`item`
- 状态：default、peeled、leaving、entering、empty、focus
- 令牌：`--eb-bg-color`、`--eb-border-color-light`、`--eb-border-color-dark`、`--eb-radius-md`、`--eb-shadow-1`、`--eb-shadow-2`
- 禁止：放进会裁切的容器却不给离开的卡片留 padding；用 item 插槽重画一套卡片皮肤；同一屏放多叠主操作

### EbStatistic

- 用途：展示单个核心数值与单位、可选涨跌徽标。
- 适用：看板首屏的核心数值
- 不适用：一屏放多个同级数值
- 槽位：`default`
- 状态：default
- 令牌：`--eb-text`、`--eb-text-secondary`
- 禁止：一个卡片放两个核心数值

### EbProgress

- 用途：展示单个指标的完成百分比（线性或环形）。
- 适用：看板挂件的进度环
- 不适用：多个进度条同屏竞争
- 槽位：`default`
- 状态：default
- 令牌：`--eb-primary`、`--eb-border`
- 禁止：进度色写死不走主题
