<script setup>
import OperationsConsole from '@example-page/dashboard'
import dashboardSource from '@example-page/dashboard?raw'
</script>

# 运营中台

一家家居品牌的运营后台，示例里叫「云眠家居」。五个模块挂在同一个应用壳里：运营工作台、订单管理、商品与库存、营销活动、分类概览，每个模块都是可以实际操作的页面。

运营工作台是主视角：顶部四个经营挂件，下方在「实时订单」「待办与预警」「渠道洞察」三个视角之间切换。订单、商品、待办、活动、公告点开之后，详情与操作都在右侧停靠面板里完成。

<a class="bd-live-link" href="/examples/live/dashboard">在全屏示例中心打开「运营中台」</a>

## 在线预览

- 左侧菜单切换五个模块，面包屑与页头跟着变；
- 运营工作台的「视角」切换：实时订单可以搜索、按渠道与状态筛选、翻页，勾选后批量发货；待办与预警是紧急待办、库存预警、平台公告三列看板；渠道洞察是各渠道占比的环形图，点某个渠道就只看这个渠道的订单；
- 点一行订单、一件商品、一条待办或一场活动，右侧面板给出对应的动作：订单可以标记发货、确认签收、取消，商品可以上下架与补货，待办可以标记完成，活动可以上线或提前结束；
- 顶栏「异常态」切到加载失败状态，页面给出「重新加载」；「视图」菜单里有刷新数据、紧凑排版、叠纸卡片、明暗主题与导出订单 CSV。

<DocExample :code="dashboardSource">
  <OperationsConsole />
</DocExample>

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| [AppShell](/components/app-shell) | 应用壳：品牌区、分组侧栏导航、账户区、顶栏「视图」菜单与主操作（新建活动 / 新建商品，随模块变） |
| [DataWorkspace](/components/data-workspace) | 五个模块共用的任务页骨架：页头说明、挂件区（只在运营工作台出现）、视角切换、筛选条、批量条、主内容与右侧面板；表格类内容包卡片边框，看板不包 |
| [Widget](/components/widget) | 四个经营挂件：今日 GMV、有效订单（带渠道占比）、活跃会员、近 7 日 GMV 与退款趋势（跨两格的贴底图表） |
| [Board](/components/board) + [BoardCard](/components/board-card) | 待办与预警看板、营销活动看板（进行中 / 未开始 / 已结束） |
| DataTable + Tag | 订单表（单号、买家、金额、状态；前端分页、多选）与商品表（名称、价格、库存、上架状态） |
| Chart | 近 7 日 GMV 与退款趋势折线图、渠道占比环形图 |
| Segmented | 视角切换，订单状态与商品范围的快筛 |
| Popover + Input + CheckboxGroup / RadioGroup | 挂件显隐，订单的关键词与渠道筛选 |
| Dialog + Input / Select | 新建营销活动、新建商品 |
| Inspector（DataWorkspace 的 `inspector` 插槽） | 订单、商品、待办、活动、公告的详情与动作 |
| Popconfirm | 取消订单、提前结束活动前确认 |
| CommandPalette | `⌘K` 命令面板：切换模块、新建活动 / 商品、导出订单 CSV、直达最近订单 |
| EmptyState | 筛选无结果、空数据、加载失败三种占位 |

## 关键实现说明

**一套骨架承接五个模块**。`activeModule` 决定页头、挂件区和主内容；`MODULES` 是菜单与面包屑共用的字典：

```js
const MODULES = {
  dashboard: { label: '运营工作台', icon: 'dashboard' },
  orders: { label: '订单管理', icon: 'bill' },
  // 商品与库存、营销活动、分类概览同理
}
```

**订单表写一次，出现在两处**。同一段表格模板，既在运营工作台的「实时订单」视角里，也在「订单管理」模块里：

```js
const showOrderTable = computed(
  () => activeModule.value === 'orders' || (activeModule.value === 'dashboard' && subView.value === 'orders'),
)
```

**停靠面板按对象类型给内容**。打开面板时记下对象的类型（订单、商品、待办、活动、公告），面板按类型渲染详情和底部动作，关闭时清空：

```js
function inspectOrder(row) {
  openInspector({ kind: 'order', data: row })
}

function openInspector(payload) {
  inspected.value = payload
  workspaceRef.value?.openInspector()
}
```

## 本地运行

```bash
pnpm example:ebui-dashboard   # 启动后打开 http://localhost:8621/app.html
```

```text
examples/ebui-example-dashboard/
  app.html                    # 1.0 新版页面入口（index.html 是 0.x 旧版的工作台）
  src/
    app-main.js
    pages/
      app/
        DashboardPage.vue      # 本页预览的源码
      mock.js                # KPI、趋势、渠道、订单、待办、公告、商品、类目、活动数据（新旧两版共用）
```

## 接入真实业务

- `mock.js` 的各数据源换成接口返回，`eb-chart` 的 `options` 是响应式的，数据到达后自动重绘；
- 批量发货、补货、上下架、活动上线与结束换成各自的业务接口；
- 渠道洞察里点渠道筛选订单，换成带渠道参数的路由跳转后可以直接分享地址。
