<script setup>
import OrderApproval from '@example-page/approval'
import approvalSource from '@example-page/approval?raw'
</script>

# 订单审批

云眠数科「订单审批」是履约中心处理企业客户订单审批的工作台，页面源码位于 `examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue`，订单字典与数据定义在同目录的 `orders.js`。订单按「待提交、待审批、风险核对、已通过」四个阶段流转，列表筛选、视图切换与右侧审批面板围绕同一批订单数据闭环工作。

## 在线预览

<a class="bd-live-link" href="/examples/live/approval">在全屏实时预览中打开「订单审批」</a>

<DocExample :code="approvalSource">
  <OrderApproval />
</DocExample>

## 真实使用场景

适合 B2B 企业直销、渠道分销与合同订单履约审批：销售运营在「待审批」队列按优先级处理常规订单，财务或风控在「风险核对」队列核查账期、信用与合同附件异常，审批负责人通过右侧 Inspector 查看审批进度与风险提示后直接完成通过或退回，不丢失当前筛选条件。

## 交互与组合要点

- **单一品牌与克制导航**：侧栏品牌统一为「云眠数科」（副标「履约审批中心」），面包屑为「履约中心 / 审批流」，主标题为「订单审批」。去掉了返回上一页按钮（避免在全屏预览中退出示例页）、无业务响应的假菜单项以及打开外链的帮助中心。
- **受控菜单高亮与双向联动**：侧栏只保留「订单审批」一个子菜单，含「全部订单 + 四个阶段」共 5 个真实可点击叶子项；`:active-menu="activeMenuIndex"` 由 `activeFilter` 计算得到 `/orders/<stage>`，与叶子 `index` 严格一致，子菜单展开与高亮由菜单组件自身状态管理。点击侧栏项或主区状态 Segmented 修改的是同一个 `activeFilter`，高亮永远同步。
- **口径一致的 4 块 KPI 与独立趋势卡**：4 个普通等高 `EbWidget`（待审批、风险核对、已通过、平均处理时长）全部按当前筛选结果 `filteredOrders` 真实计算，平均处理时长取已提交订单 `durationHours` 均值；页头副标题明确写「待处理 X 笔（待审批 A 笔、风险核对 B 笔）」，两个口径不再混用。趋势折线放在主区独立 `EbCard` 内，主色面积实线突出「提交」，中性灰细线表现「通过」且不加面积，图例常驻显示。
- **筛选收口与统一空态**：`activeFilter` 纳入 `hasFilter` 与 `clearFilter`。状态 Segmented、关键词、优先级筛选任一非默认值时，筛选行显示小圆点「筛选已生效」与「清空筛选」按钮；「清空筛选」一次重置全部筛选。表格与看板两个视图在筛选为空时进入**同一个**带「清空筛选」按钮的空态分支，不再出现表格态筛选为空只显示空表的问题。
- **真实审批闭环**：点击看板卡片或表格行打开右侧 Inspector，可执行「通过审批」（二次确认后阶段变为已通过、风险提示清空、KPI 与卡片同步移动并弹出成功反馈）或「退回」（填写原因后回到待提交阶段并记录原因）。勾选表格多行后可批量通过；已处理完成的订单在面板底部显示状态说明而非禁用按钮。
- **入口去重与真实设置**：邀请成员只保留侧栏辅助区一处，页头 `#aside` 放协作成员头像组；侧栏「审批规则」打开真实的规则设置弹窗（超时提醒阈值、默认审批视图、风险核对优先提醒），保存后写入本地响应式状态并立即体现在页头说明、审批承诺时间与默认视图上。「导出 CSV」在顶栏次操作直接下载当前筛选结果。
- **命令面板与唯一明暗按钮**：顶栏搜索与 `⌘K` 打开命令面板，支持按订单号或客户名搜索并直接打开该订单 Inspector，也可执行新建、阶段筛选与视图切换；明暗切换只在侧栏底部账户区，只切换 `html.dark`。

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| [AppShell](/components/app-shell) | 应用壳：云眠数科品牌、受控高亮审批菜单、邀请成员/审批规则/刷新入口、账户与明暗切换、顶栏搜索与新建订单主按钮 |
| [DataWorkspace](/components/data-workspace) | 审批任务骨架：页头与头像组、4 KPI、看板/表格切换、统一阶段筛选行、批量通过条、独立趋势卡、主内容与筛选空态、Inspector |
| [Widget](/components/widget) | 4 个等高 KPI：待审批、风险核对、已通过、平均处理时长（全部由筛选结果派生） |
| [Card](/components/card) | 主区「近两周提交与通过趋势」折线卡（主色提交 + 中性通过，无双标题） |
| [Board](/components/board) + [BoardCard](/components/board-card) | 四阶段审批看板：列图标统一中性色，仅紧急订单显示紧急旗标 |
| [DataTable](/components/data-table) + [Tag](/components/tag) | 表格视图：优先级仅紧急贴标签、普通与低优先级用普通文字，阶段用浅色状态标签 |
| [Segmented](/components/segmented) + [Input](/components/input) + [Select](/components/select) | 看板/表格切换、审批阶段筛选、关键词与优先级实时过滤 |
| [Inspector](/components/inspector) + InspectorSection | 右侧停靠订单详情：状态金额、基础字段、风险说明与审批进度时间线 |
| [Dialog](/components/dialog) + [Switch](/components/switch) | 新建订单、退回原因、邀请成员、审批规则设置四类业务弹窗 |
| [CommandPalette](/components/command-palette) | 全量订单检索直达与常用审批操作 |

## 本地运行

```bash
pnpm example:ebui-approval   # 默认 Vite 开发服务，默认打开根路径（端口 8626）
```

启动后访问终端输出的地址（默认 `http://localhost:8626/`）即为当前页面，与在线 `/examples/live/approval` 完全相同。根路径 `index.html` 与 `/app.html` 挂载的是同一个 `OrderApprovalPage` 组件（`pnpm example:ebui-app` 命令会启动服务并打开 `/app.html`，看到的页面也一样）。

```text
examples/ebui-example-approval/
  index.html                  # 默认入口 → src/main.js → src/App.vue → OrderApprovalPage.vue
  app.html                    # 同样挂载 src/pages/app/OrderApprovalPage.vue
  src/
    App.vue                   # 直接挂载新版 OrderApprovalPage，无额外演示顶栏
    pages/
      app/
        OrderApprovalPage.vue # 本页预览的源码
        orders.js             # STAGES / PRIORITIES 字典、本地订单数组（含 durationHours）与 createOrder
```

## 数据边界与接入真实业务

- **本地内存状态流转**：新建订单写入 `orders.js` 的响应式 `orders` 数组，通过、退回、批量通过直接修改对应订单的阶段与风险字段并实时驱动 KPI、看板、表格与 Inspector 联动；刷新浏览器即恢复初始订单数据，不写入后端或本地持久化存储。审批规则设置同样保存在当前会话的响应式对象中。
- **四态骨架预览**：地址后追加 `?state=loading`、`?state=empty`、`?state=error` 可预览工作区加载、空数据与失败重试状态；业务界面本身不提供异常注入按钮。
- 接入真实服务时，将 `orders.js` 的静态数组与 `createOrder` 替换为接口数据与提交请求，审批动作改为先调用审批接口、成功返回后再更新本地订单阶段；命令面板项可按用户权限过滤。
