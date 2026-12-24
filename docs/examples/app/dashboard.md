<script setup>
import OperationsConsole from '@example-page/dashboard'
import dashboardSource from '@example-page/dashboard?raw'
</script>

# 运营中台

云眠数科「运营中台」是一套面向电商运营团队的多模块经营后台，页面源码位于 `examples/ebui-example-dashboard/src/pages/app/DashboardPage.vue`。整个页面由同一个应用壳承载，五个真实业务模块（运营工作台、订单管理、商品与库存、营销活动、分类概览）共享品牌、导航与主操作规则，不再各自为政。

## 在线预览

<a class="bd-live-link" href="/examples/live/dashboard">在全屏实时预览中打开「运营中台」</a>

<DocExample :code="dashboardSource">
  <OperationsConsole />
</DocExample>

## 真实使用场景

适合作为品牌自营电商、家居零售或多渠道 DTC 业务的日常运营工作台：早班运营先看成交额、有效订单、客单价与库存预警四块核心指标和近 7 日趋势，再进入订单队列处理收款与发货；库存异常集中在商品页补货，营销排期在看板里推进，类目负责人按分类核查在售商品。

## 交互与组合要点

- **统一应用壳**：`EbAppShell` 品牌固定为「云眠数科」，副标题为产品域「运营中台」；面包屑固定为「云眠数科 / 运营中台」，下方 `DataWorkspace` 的 `<h1>` 显示当前具体模块名，两者不逐字重复。
- **4 块等高 KPI 一行排满**：只在运营工作台总览显示，4 个 `EbWidget` 规格完全一致（标题 + 主数值与单位 + 一句业务趋势），由订单与库存数据实时计算；窄桌面下也保持单行四列、不留右侧空洞。
- **主区 2:1 图表卡**：趋势折线（成交额主色实线面积 + 目标中性灰虚线）与渠道占比环形图（主色同色相明度阶 + 中性灰）放在主内容区顶部独立 `EbCard` 中，标题时间粒度与实际数据点一致，不设置图表内重复标题；图表色值通过计算样式读取 `--eb-*` 令牌，主题切换后自动重取色。
- **表格 / 看板真实切换**：`viewMode` 决定渲染 `EbDataTable` 还是按订单状态分列的 `EbBoard`，两者共用同一筛选结果；订单支持关键词、状态筛选，勾选已支付订单后可批量发货。
- **随模块变化的主按钮**：运营工作台与订单管理的顶栏主按钮是「新建订单」（真实弹窗表单，提交后 `orders` 数组新增一条并立即更新表格、KPI 与导航计数）；商品与库存、分类概览为「新建商品」，营销活动为「新建活动」，全部写入本地响应式数据并给出成功提示。
- **筛选状态一致**：`hasFilter` 覆盖关键词、渠道、订单状态、商品库存范围与类目筛选；点击「清空筛选」或筛选为空态里的按钮即可一次清空全部条件。顶栏右侧的「导出 CSV」直接下载当前筛选结果。
- **上下文与全局检索**：点击订单、商品或活动打开右侧停靠 Inspector 完成履约推进、上下架补货、活动上线或结束；顶栏搜索框与 `⌘K` 打开 `EbCommandPalette`，可搜索任意订单号或买家并直达该订单详情，也可切换模块或执行新建。侧栏底部「操作指南」打开业务内说明弹窗，不跳出应用壳。
- **唯一明暗入口**：只有侧栏底部头像旁的明暗按钮可切换主题，仅切换文档根节点的 `dark` 类，不触碰全局紧凑排版或叠纸样式。

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| [AppShell](/components/app-shell) | 应用壳：云眠数科品牌区、分组菜单、操作指南与刷新入口、账户与唯一明暗切换、顶栏搜索与模块主按钮 |
| [DataWorkspace](/components/data-workspace) | 任务工作区：页头说明、4 KPI 挂件区、表格/看板视图切换、状态筛选条、批量条、主内容与 Inspector |
| [Widget](/components/widget) | 4 个等高 KPI 卡：订单成交额、有效订单、客单价、库存预警 |
| [Card](/components/card) | 总览顶部的趋势折线卡与渠道占比卡（统一卡片容器，不再自写面板样式） |
| [Board](/components/board) + [BoardCard](/components/board-card) | 订单状态看板与营销活动三列看板（关闭列级假菜单，列图标统一中性色） |
| [DataTable](/components/data-table) + [Tag](/components/tag) | 订单表、商品表、类目商品表；正常库存与在售状态用普通文字，仅低库存和状态异常贴浅色标签 |
| [Segmented](/components/segmented) + [Input](/components/input) + [Select](/components/select) | 表格/看板切换、订单状态与商品库存范围筛选、关键词实时搜索 |
| Inspector（DataWorkspace 插槽） | 订单履约链路、商品库存与上下架、活动进度详情及对应动作 |
| [Dialog](/components/dialog) + [Input](/components/input) | 新建订单、新建商品、新建活动与操作指南弹窗 |
| [CommandPalette](/components/command-palette) | 全局命令面板：模块切换、新建入口、CSV 导出与全量订单检索直达 |

## 本地运行

```bash
pnpm example:ebui-dashboard   # 默认 Vite 开发服务，端口 8621
```

启动后直接打开 `http://localhost:8621/`（默认 `index.html` 入口）即为当前页面，与在线 `/examples/live/dashboard` 完全一致；`/app.html` 渲染的也是同一个组件，不需要手动切换路径。

```text
examples/ebui-example-dashboard/
  index.html                  # 默认入口 → src/main.js → src/App.vue → DashboardPage.vue
  app.html                    # 同样挂载 src/pages/app/DashboardPage.vue（与根路径一致）
  src/
    App.vue                   # 直接挂载新版 DashboardPage，无额外演示顶栏
    pages/
      app/
        DashboardPage.vue     # 本页预览的源码（AppShell + DataWorkspace）
      mock.js                 # 本地内存订单、商品、类目与活动数据
```

## 数据边界与接入真实业务

- **本地内存状态流转**：新建、发货、签收、取消、补货、活动上线等操作只修改当前会话的响应式数组并实时联动视图；刷新浏览器即恢复初始数据，不写入后端或持久化存储。
- **四态骨架预览**：在地址后追加 `?state=loading`、`?state=empty` 或 `?state=error` 可预览工作区的加载、空数据与失败重试状态（`@retry` 接真实刷新函数）；不传参数即为正常业务界面，无状态切换调试按钮。
- 接入真实后端时，将 `src/pages/mock.js` 的数据源替换为接口返回；`exportOrdersCsv` 可保留在前端处理当前页结果，或改为请求服务端导出接口。
