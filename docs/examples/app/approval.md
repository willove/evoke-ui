<script setup>
import OrderApproval from '@example-page/approval'
import approvalSource from '@example-page/approval?raw'
</script>

# 订单审批

订单审批工作台。侧栏导航按业务分组，顶栏放返回、面包屑、搜索与主操作，内容区是一个任务工作区：同一批订单可以在表格与看板之间切换，点开任意一笔，详情与审批动作在右侧面板里完成。

订单按「待提交 → 待审批 → 风险核对 → 已通过」四个阶段流转。风险核对是审批中的一道独立关口，带风险提示的订单停在这一列，核对后才能通过。

<a class="bd-live-link" href="/examples/live/approval">在全屏示例中心打开「订单审批」</a>

## 在线预览

- 工作区上方「看板 / 表格」切换视图：看板按阶段分列，表格按阶段筛选；
- 点一张卡片或一行，右侧停靠面板展开订单详情，面板底部「通过审批」或「退回」：通过需二次确认，退回必须填写原因，订单回到「待提交」；
- 表格里勾选多行，顶部出现批量条，可以「批量通过」；
- 挂件右上角可以放大、隐藏；按 `⌘K`（Windows / Linux 为 `Ctrl K`）打开命令面板。

<DocExample :code="approvalSource">
  <OrderApproval />
</DocExample>

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| [AppShell](/components/app-shell) | 应用壳：品牌区、分组侧栏导航（各项带阶段计数，通知项带红点）、辅助入口、账户区、顶栏 |
| [DataWorkspace](/components/data-workspace) | 任务页骨架：页头、挂件区、视图切换、筛选条、批量选择条、主内容与右侧面板 |
| [Widget](/components/widget) | 四个指标挂件：待审批、待审金额、平均用时、近两周走势（走势图跨两格） |
| [Board](/components/board) + [BoardCard](/components/board-card) | 看板视图：四列对应四个阶段，卡片带编号、优先级、客户、金额、截止与负责人 |
| DataTable + Tag | 表格视图：客户、金额、优先级、状态列经插槽渲染，行点击打开详情 |
| Inspector（DataWorkspace 的 `inspector` 插槽） | 右侧停靠的订单详情：阶段、金额、联系人、审批进度与风险提示 |
| Segmented | 表格 / 看板切换、按阶段筛选 |
| Popover + Input + CheckboxGroup / RadioGroup | 顶栏的挂件显隐与订单筛选 |
| Dialog + Input / Select / Textarea | 新建订单、退回订单（原因必填）、邀请成员 |
| Popconfirm | 通过审批前二次确认 |
| CommandPalette | `⌘K` 命令面板：切换视图与阶段、刷新、导出、明暗与密度等偏好 |
| Dropdown | 顶栏「视图」菜单、列头的更多操作 |
| Chart | 「近两周走势」挂件里的折线图 |

## 关键实现说明

**筛选只有一处口径**。关键词与优先级的判断写在 `matchesFilter` 一个函数里，挂件数字、看板每列的计数、表格的行都从同一个 `scopedOrders` 派生，改了筛选条件三处一起变（下面省略了演示用的状态预览分支）：

```js
const scopedOrders = computed(() => orders.filter(matchesFilter))
const countOf = (key) => scopedOrders.value.filter((order) => order.status === key).length
```

**详情与动作放在停靠面板**。点卡片或行只做两件事：记下当前订单、让工作区打开面板。面板在宽屏停靠右侧、内容自动让位，窄屏转成抽屉，页面里不写断点判断：

```js
function openOrder(order) {
  selectedId.value = order.id
  workspaceRef.value?.openInspector()
}
```

**不能办的阶段不出灰按钮**。已通过的订单，面板底部直接写明「这笔订单已通过审批，财务归档中」，而不是放一个禁用的通过按钮：

```js
const canAct = computed(() => Boolean(selected.value) && ['pending', 'risk'].includes(selected.value.status))
```

**全局操作收进命令面板**。顶栏的搜索入口只负责打开命令面板；切换视图、刷新、导出 CSV、明暗、密度、叠纸都登记为命令，和顶栏「视图」菜单调用的是同一批函数。

## 本地运行

```bash
pnpm example:ebui-app   # 打开 http://localhost:8626/app.html
```

```text
examples/ebui-example-approval/
  app.html                    # 1.0 新版页面入口（index.html 是 0.x 旧版的报销审批页）
  src/
    app-main.js
    pages/app/
      OrderApprovalPage.vue    # 本页预览的源码
      orders.js              # 订单数据与阶段、优先级字典，审批操作直接改订单的状态
```

## 接入真实业务

- `orders.js` 换成接口返回；通过、退回、批量通过换成审批接口，成功后再改本地状态；
- 是否进入「风险核对」由风控结果决定，示例里对应订单的 `status` 与 `risk` 两个字段；
- 命令面板的命令可以按权限过滤，配合 `usePermission` 或 `v-permission` 使用。
