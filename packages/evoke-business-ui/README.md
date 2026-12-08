# @wil-works/evoke-business-ui

> **⚠️ 本包正在开发迭代中，尚未发布正式版：API、组件与视觉细节可能随版本调整，请勿用于生产环境。**

面向中后台管理界面的 Vue 3 组件库：150+ 通用组件与 8 个业务场景组件（筛选表单 / 数据表格 / 状态标签 / 双行单元格 / 详情描述 / 导入导出面板 / 审计时间线 / 列设置），内置图标体系与暗色模式。图表能力由独立包 `@wil-works/evoke-charts` 提供，两库样式已打通主题适配。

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

内置 433 个常用单色图标（Remix 形状，`currentColor` 跟随文字色，覆盖商务/财务/品牌 Logo/开发/设备等类目）：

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

默认主色为商务蓝 `#175DFF`。在全局样式中覆盖变量即可换肤，`html.dark` 类名切换暗色模式：

```css
:root {
  --eb-color-primary: #175dff;         /* 主色 */
  --eb-color-primary-light-3: #5c89ff; /* hover 等状态色一并覆盖 */
}
```

## NG 组合组件

NG 提供六个只负责结构的组合组件，不替代基础组件，也不拥有业务数据：

- `EbAppShell`：应用壳。浮层窗口、可分组可嵌套的侧栏导航、顶栏（返回 / 面包屑 / 搜索 / 页面动作 / 主操作）与内容区。
- `EbDataWorkspace`：任务工作区。页头、挂件区、视图切换、筛选、选择栏、加载 / 空 / 异常状态与上下文面板；桌面宽度下面板停靠在右侧，页头到主内容整体让位。
- `EbInspector`：上下文面板。桌面停靠在内容区右侧，窄屏转为抽屉；Esc 关闭后焦点回到触发元素。
- `EbWidget`：挂件卡。图标标题、可选说明与右上角的放大、更多，正文自行填充。
- `EbBoard`：分列看板。列头与列体；每排列数随容器宽度决定，放不下的列整列滚动。
- `EbBoardCard`：看板卡片。编号与优先级、标题与补充信息、上级、截止、负责人与评论日期，点击即选中。

在 `<html>` 上加 `eb-ng-theme` 类后，页面进入 NG 外观：主按钮为石墨黑，紫色只用于链接、焦点、选中与数据图形；字号、圆角、阴影、控件高度与动效时长整体换到 NG 刻度。明暗主题与紧凑密度照常切换，不加这个类时组件保持原样：

```js
document.documentElement.classList.add('eb-ng-theme')
```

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
import registry from '@wil-works/evoke-business-ui/ng/components.json' with { type: 'json' }
import recipe from '@wil-works/evoke-business-ui/ng/recipes/order-approval.json' with { type: 'json' }
```

契约覆盖组件用途、适用与不适用场景、槽位、事件、状态、令牌、无障碍要求与禁用搭配；配方给出页面结构、数据形状、状态矩阵、键盘路径与验收清单。

挂件与看板卡片另有一种叠纸外观：挂件底部探出一截更窄的底纸，看板卡片顶部露出一截纸边。默认不带，开关不改动布局。

```js
import { setStacked, isStacked } from '@wil-works/evoke-business-ui'

setStacked(!isStacked()) // 全局：写入或移除 html[data-eb-ng-stack="on"]
```

也可以只在一个范围内打开：给 `eb-data-workspace` 或 `eb-board` 传 `stacked`。单个 `eb-widget`、`eb-board-card` 的 `stacked` 是三态——传 `true` 强制开，传 `false` 强制关，不传时跟随外层。

叠纸只是一种外观。要一摞能翻、能抽的卡片，用 `EbStack`：顶卡可以点击，也可以用 `Tab` 聚焦后按 `Enter` 换下一张，支持悬停揭开与逐张移除。

## 运行环境

- Vue `^3.5`，现代浏览器（Chrome / Edge / Safari / Firefox 近两年版本）
- 桌面 Electron 与 `file://` 场景可直接运行：无 CDN 请求、无顶层 window/document 访问

## 文档

组件 API、在线示例与场景工程见在线文档站：[evoke-business-ui.wil-works.com](https://evoke-business-ui.wil-works.com)。

## License

MIT
