# @wil-works/evoke-business-ui

> **3.0.0 升级说明**：核心交互原语（Dialog/Drawer/Tabs/Checkbox/Radio/Switch/Slider/ConfigProvider）升级至 Reka UI 2.12 原语底座，Select/Dropdown/Popover/Tooltip/ContextMenu 保留上游自绘契约并统一接入全局 Esc 层栈（`registerOverlayLayer`），保留 `Eb*` API、`eb-*` 类名与 `EbChart` 别名桥接。要求宿主 `vue >= 3.5.22`，新增运行时依赖 `reka-ui`。新增 `EbGateAction`、`EbProvenance`、`EbCompositionBar` 三个组件（组件契约共 158 项），`EbForm` 支持服务端 `errors` 自动清除、首错聚焦与失败后变更复验，并修复 D1–D8 层栈/非模态/焦点/语言包继承问题。详见仓库根 `CHANGELOG.md` 与 `docs/guide/changelog.md`。


面向中后台管理界面的 Vue 3 组件库：120+ 基础与业务组件（含应用壳、任务工作区、分列看板、上下文面板、筛选表单、数据表格、状态标签、双行单元格、详情描述、导入导出面板、审计时间线、列设置等），内置图标与明暗双主题。图表能力由独立包 `@wil-works/evoke-charts` 提供，两库样式已打通主题适配。

[![npm](https://img.shields.io/npm/v/@wil-works/evoke-business-ui.svg)](https://www.npmjs.com/package/@wil-works/evoke-business-ui) · **在线文档**：[evoke-business-ui.wil-works.com](https://evoke-business-ui.wil-works.com)

## 安装

```bash
pnpm add @wil-works/evoke-business-ui
# 或 npm i / yarn add
```

## 使用

### 全量注册

```js
import { createApp } from 'vue'
import EvokeBusinessUI from '@wil-works/evoke-business-ui'
import '@wil-works/evoke-business-ui/styles'

const app = createApp(App)
app.use(EvokeBusinessUI)
app.mount('#app')
```

### 按需取用命令式 API

`EbMessage` / `EbNotify` / `EbMsgbox` 等可单独引入，不必整包注册：

```js
import { EbMessage } from '@wil-works/evoke-business-ui'

EbMessage.success('保存成功')
```

### 按需导入单个组件

组件支持子路径直接引入（自带类型声明，与主入口共享同一组件实例），样式仍走全局一份：

```js
import EbButton from '@wil-works/evoke-business-ui/button'
import { EbMessage } from '@wil-works/evoke-business-ui/message'
import '@wil-works/evoke-business-ui/styles'
```

子路径名与组件名对应（`EbInputNumber` → `input-number`、`EbDataTable` → `data-table`），命令式 API 以其模块名为路径（`message` / `notify` / `msgbox` / `loading`）。

### 模板中直接使用

```vue
<template>
  <eb-button type="primary" icon="search">搜索</eb-button>
  <eb-input v-model="keyword" placeholder="请输入关键词" clearable />
  <eb-data-table title="订单列表" :columns="columns" :data="rows" :total="total" />
</template>
```

## 图标

内置 441 个常用单色图标（Remix 形状，`currentColor` 跟随文字色，覆盖商务/财务/品牌 Logo/开发/设备等类目）：

```vue
<eb-icon name="search" :size="16" />
<eb-icon name="wechat-pay" :size="20" />   <!-- 支付品牌：wechat-pay / alipay / mini-program… -->
<eb-icon name="file-excel" :size="20" />  <!-- 文件类型：xlsx / xls / excel 同一资源 -->
```

需要 Remix 全量 3229 个图标时按需预载（约 1.6MB，不进主包）：

```js
import { loadFullIcons } from '@wil-works/evoke-business-ui/full-icons'
loadFullIcons()
```

## 图表

图表组件来自独立包 `@wil-works/evoke-charts`，本库已内置依赖并以 `EbChart`（模板 `<eb-chart>`）注册，无需单独安装；图表样式需额外引入一行：

```js
import '@wil-works/evoke-charts/styles'
```

```vue
<eb-chart :options="options" :height="320" />
```

主题、暗色与运行时换肤自动跟随组件库，无需额外配置；完整图表类型与配置项见在线文档的图表分区。

## 主题与暗色

1.0 起默认采用新版外观：主按钮为石墨黑，强调主色为靛蓝 `#5a5bdc`（暗色 `#7c7cf2`）。在全局样式中覆盖变量或调用 `setPrimaryColor` 即可换肤，`html.dark` 类名切换暗色模式：

```js
import { setPrimaryColor } from '@wil-works/evoke-business-ui'

setPrimaryColor('#175dff')
```

0.x 旧版外观（蓝色主按钮与旧刻度）已在 1.1 下线：早期 `ng` 前缀的令牌与类名统一改为 `--eb-*` / `.eb-*`，不再提供回退开关。

迁移：把旧前缀的令牌改成 `--eb-space-4` 这样的现名、`.eb-widget` 这样的现类名。过渡期的令牌别名表（`--eb-ng-*`）已在本版删除，仍在用的地方必须改名；类名从一开始就没有别名（CSS 无法给选择器起别名）。

## 工作区与组合组件

1.0 提供六个只负责结构的组合组件，不替代基础组件，也不拥有业务数据：

- `EbAppShell`：应用壳。可分组可嵌套的侧栏导航、顶栏（返回 / 面包屑 / 搜索 / 页面动作 / 主操作）与内容区。
- `EbDataWorkspace`：任务工作区。页头、挂件区、视图切换、筛选、选择栏、加载 / 空 / 异常状态与上下文面板；桌面宽度下面板停靠在右侧，页头到主内容整体让位。
- `EbInspector`：上下文面板。桌面停靠在内容区右侧，窄屏转为抽屉；Esc 关闭后焦点回到触发元素。
- `EbWidget`：挂件卡。图标标题、可选说明与右上角的放大、更多，正文自行填充。
- `EbBoard`：分列看板。列头与列体；窄屏自动折行显示。
- `EbBoardCard`：看板卡片。编号与优先级、标题与补充信息、上级、截止、负责人与评论日期；根节点为原生按钮，点击事件与选中态由业务控制。

安装并引入 `@wil-works/evoke-business-ui/styles` 后直接可用，明暗主题与紧凑密度照常切换：

```vue
<eb-app-shell
  title="Evoke Business"
  subtitle="积云数合"
  active-menu="/orders"
  active-title="订单审批"
  show-back
  @search="commandVisible = true"
>
  <template #topbar-primary>
    <eb-button type="primary" @click="createVisible = true">新建订单</eb-button>
  </template>

  <eb-data-workspace
    ref="workspace"
    title="订单审批"
    :state="state"
    :widgets-expanded="expandedWidget !== ''"
    @retry="load"
  >
    <template #views>
      <eb-segmented v-model="view" :options="viewOptions" />
    </template>

    <template #widgets>
      <eb-widget
        class="is-wide"
        title="近两周走势"
        icon="line-chart"
        flush
        expandable
        :expanded="expandedWidget === 'trend'"
        @expand="expandedWidget = expandedWidget ? '' : 'trend'"
      >
        <eb-chart :options="trendOptions" height="100%" />
      </eb-widget>
    </template>

    <eb-board :columns="columns">
      <eb-board-card
        v-for="order in orders"
        :key="order.id"
        :title="order.customer"
        :aside="formatAmount(order.amount)"
        :priority="order.priority"
        :parent="order.project"
        :due="order.due"
        :assignees="order.assignees"
        :selected="order.id === currentId"
        @click="openOrder(order)"
      />
    </eb-board>

    <template #inspector>
      <order-detail :order="currentOrder" />
    </template>
  </eb-data-workspace>
</eb-app-shell>
```

```js
function openOrder(order) {
  currentId.value = order.id
  workspace.value.openInspector()
}
```

包还提供机器可读的组件契约与场景配方，可直接导入：

```js
import registry from '@wil-works/evoke-business-ui/contracts/components.json' with { type: 'json' }
import recipe from '@wil-works/evoke-business-ui/contracts/recipes/order-approval.json' with { type: 'json' }
```

契约覆盖组件用途、适用与不适用场景、槽位、事件、状态、令牌、无障碍要求与禁用搭配；配方给出页面结构、数据形状、状态矩阵、键盘路径与验收清单。

页面静态校验内核随包发布为 `@wil-works/evoke-business-ui/spec`（依赖的 `contracts/class-owners.json` 与令牌样式源一并包含），仅安装 npm 包的消费方项目运行 `evoke-agent verify` 即可执行组件级深度规则（原生控件、硬编码色、刻度闭合等），无需业务源码仓库。

挂件与看板卡片另有一种叠纸外观：挂件底部探出一截更窄的底纸，看板卡片顶部露出一截纸边。默认不带，开关不改动布局。

```js
import { setStacked, isStacked } from '@wil-works/evoke-business-ui'

setStacked(!isStacked()) // 全局：写入或移除 html[data-eb-stack="on"]
```

也可以只在一个范围内打开：给 `eb-data-workspace` 或 `eb-board` 传 `stacked`。单个 `eb-widget`、`eb-board-card` 的 `stacked` 是三态——传 `true` 强制开，传 `false` 强制关，不传时跟随外层。

叠纸只是一种外观。要一摞能翻、能抽的卡片，用 `EbStack`：顶卡可以点击，也可以用 `Tab` 聚焦后按 `Enter` 换下一张，支持悬停揭开与逐张移除。

## 浮起层与页面切换

下拉、选择器、Popover、Tooltip 等浮层统一 `Teleport` 到 `body`，`EbInspector` 则是固定在应用壳右缘的详情面板。两者都不受页面容器的 `v-show` / `keep-alive` 约束，所以换页面、换模块、换视图这类「页面语义变化」发生时，调用 `closeAllPoppers()` 一次性收起所有打开中的浮起层：

```js
import { closeAllPoppers, closeAllOverlays } from '@wil-works/evoke-business-ui'

router.afterEach(() => closeAllPoppers())          // 路由切换
function switchModule(mod) {
  closeAllPoppers()                                // 工作区换模块
  activeModule.value = mod
}
```

`closeAllOverlays` 是同一个函数的正式名（收的不只是 popper），`closeAllPoppers` 保留为别名。用 `watch` 监听切换源时保持默认 `flush: 'pre'`——它早于 `v-if` 的卸载执行，浮层不会与卸载同帧竞争，也就不会在 `body` 上留下白色空壳。`openPopperCount()` 返回当前打开中的层数，供调试与断言。

单个浮起层无需手动登记：`EbPopper` 与 `EbInspector` 显示时自动入栈、隐藏或卸载时自动出栈；`EbPopper` 卸载还会同步摘除自身节点，避免过渡动画被打断时残留空容器。

`EbInspector` 另有一条独立保护：**插槽没有实际内容时不显示**。详情面板是一块固定的白卡片，业务切页时若只清了数据（`inspected = null`）而没关开合状态，它会留下一块 360px 宽的空白壳——这条让「数据没了」直接等价于「面板不在了」，两个状态不必手工保持同步。

## 运行环境

- Vue `^3.5`，现代浏览器（Chrome / Edge / Safari / Firefox 近两年版本）
- 桌面 Electron 与 `file://` 场景可直接运行：无 CDN 请求、无顶层 window/document 访问

## 文档

组件 API、在线示例与场景工程见在线文档站：[evoke-business-ui.wil-works.com](https://evoke-business-ui.wil-works.com)。

## License

MIT
