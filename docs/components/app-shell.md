# AppShell 应用壳

中后台整页的外层框架：左侧栏包含品牌区、分组菜单、辅助入口与账户区，顶栏包含返回按钮、面包屑、搜索入口、页面动作与主操作，中间承载业务内容区。

它基于 [AppLayout](/components/app-layout) 封装而来，把侧栏与顶栏的常见区域固化成具名插槽，适合多模块、带工作台与列表页的系统；如果只需要一个空白侧栏加顶栏的底架，直接用 `AppLayout` 即可。完整页面组合可参考[订单审批全屏示例](/examples/live/approval)。

## 基础用法

`#menu` 内部已经包了一层 `eb-menu`，直接放入 `eb-menu-item`、`eb-sub-menu` 与 `eb-menu-item-group` 即可，不要再外包一层 `eb-menu`。收起侧栏时，品牌副标题、导航计数与辅助入口文字会自动隐藏，底部 `#sidebar-utility` 与 `#sidebar-footer` 可通过作用域参数 `{ collapsed }` 感知状态。

<DemoBlock>
  <eb-app-shell
    v-model:collapsed="basicCollapsed"
    title="积云工作台"
    subtitle="积云数合 · 运营部"
    logo-text="云"
    :active-menu="activeNav"
    :active-title="navTitles[activeNav]"
    :default-openeds="['/orders']"
    search-placeholder="搜索订单或客户"
    style="--eb-app-layout-height: 480px"
    @search="onSearch"
  >
    <template #menu>
      <eb-menu-item-group title="概览">
        <eb-menu-item index="/dashboard" @click="activeNav = '/dashboard'">
          <eb-icon name="dashboard" :size="16" /><span>工作台</span>
        </eb-menu-item>
        <eb-menu-item index="/notifications" @click="activeNav = '/notifications'">
          <eb-icon name="bell" :size="16" /><span>通知</span>
          <span class="eb-ng-app-shell__nav-count eb-ng-app-shell__nav-count--dot">3</span>
        </eb-menu-item>
      </eb-menu-item-group>
      <eb-sub-menu index="/orders">
        <template #title><eb-icon name="inbox" :size="16" /><span>订单</span></template>
        <eb-menu-item index="/orders/pending" @click="activeNav = '/orders/pending'">
          <eb-icon name="clock" :size="16" /><span>待审批</span>
          <span class="eb-ng-app-shell__nav-count">6</span>
        </eb-menu-item>
        <eb-menu-item index="/orders/approved" @click="activeNav = '/orders/approved'">
          <eb-icon name="check-circle" :size="16" /><span>已通过</span>
          <span class="eb-ng-app-shell__nav-count">24</span>
        </eb-menu-item>
      </eb-sub-menu>
      <eb-menu-item index="/customers" @click="activeNav = '/customers'">
        <eb-icon name="team" :size="16" /><span>客户名单</span>
      </eb-menu-item>
    </template>
    <template #sidebar-utility>
      <a class="eb-ng-app-shell__utility-item" href="/guide/getting-started.html">
        <eb-icon name="question-circle" :size="16" /><span>使用文档</span>
        <eb-icon name="top-right" :size="14" />
      </a>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="onUtility">
        <eb-icon name="setting" :size="16" /><span>偏好设置</span>
      </button>
    </template>
    <template #sidebar-footer>
      <eb-avatar :size="32">蒋</eb-avatar>
      <span class="eb-ng-app-shell__account-copy">
        <strong class="eb-ng-app-shell__account-name">蒋老师</strong>
        <small class="eb-ng-app-shell__account-desc">jiang@cumubase.cn</small>
      </span>
    </template>
    <template #topbar-primary>
      <eb-button type="primary" @click="onCreate">
        <eb-icon name="plus" :size="14" />新建订单
      </eb-button>
    </template>
    <eb-data-table
      :data="shellOrders"
      :columns="[
        { prop: 'id', label: '单号', width: 136 },
        { prop: 'customer', label: '客户' },
        { prop: 'owner', label: '负责人', width: 96 },
        { prop: 'amount', label: '金额', align: 'right', width: 110 },
      ]"
    />
  </eb-app-shell>
</DemoBlock>

## 返回按钮、多级面包屑与顶栏动作

二级详情页或子流程页可以开启 `show-back` 显示返回按钮，配合 `breadcrumb-items` 指定完整路径；右侧通过 `#topbar-actions` 放次级页面动作（如视图切换、分享），再通过 `#topbar-primary` 放唯一主操作。搜索入口右侧快捷键提示默认显示 `⌘ K`，传空字符串 `""` 可隐藏，设置 `:searchable="false"` 可关闭默认搜索按钮。

<DemoBlock>
  <eb-app-shell
    title="积云工作台"
    logo-text="云"
    active-menu="/orders"
    active-title="订单详情"
    :breadcrumb-items="[
      { label: '订单', icon: 'folder' },
      { label: '待审批' },
      { label: 'EB-2026-1206' },
    ]"
    show-back
    :collapsible="false"
    search-hotkey=""
    style="--eb-app-layout-height: 300px"
    @back="onBack"
    @search="onSearch"
  >
    <template #menu>
      <eb-menu-item index="/orders">
        <eb-icon name="inbox" :size="16" /><span>订单审批</span>
      </eb-menu-item>
      <eb-menu-item index="/contracts">
        <eb-icon name="file-text" :size="16" /><span>合同台账</span>
      </eb-menu-item>
    </template>
    <template #sidebar-utility>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="onBack">
        <eb-icon name="arrow-left" :size="16" /><span>返回订单列表</span>
      </button>
    </template>
    <template #topbar-actions>
      <button class="eb-ng-app-shell__action" type="button" @click="onShare">
        <eb-icon name="link" :size="16" /><span>分享</span>
      </button>
      <button class="eb-ng-app-shell__icon-btn" type="button" aria-label="刷新" @click="onRefresh">
        <eb-icon name="refresh-right" :size="16" />
      </button>
    </template>
    <template #topbar-primary>
      <eb-button type="primary" @click="onApprove">审批通过</eb-button>
    </template>
    <eb-detail-descriptions
      title="EB-2026-1206 · 云杉科技"
      :column="2"
      :data="{ contact: '陈曦', channel: '企业直销', project: 'Q4 续约', amount: '¥12,800' }"
      :items="[
        { prop: 'contact', label: '联系人' },
        { prop: 'channel', label: '来源渠道' },
        { prop: 'project', label: '所属项目' },
        { prop: 'amount', label: '订单金额' },
      ]"
    />
  </eb-app-shell>
</DemoBlock>

## 响应式与明暗切换

- **侧栏抽屉**：视口宽度 ≤ 1024px 时侧栏自动收进抽屉，顶栏左侧出现菜单开关，抽屉打开后保持展开态而非图标栏；视口 ≤ 768px 时外壳贴边全屏，顶栏搜索按钮与带文字的 `.eb-ng-app-shell__action` 自动收为纯图标；视口 ≤ 480px 时面包屑只保留当前页名。
- **明暗切换位置**：`AppShell` 默认隐藏了 `AppLayout` 顶栏里的明暗切换按钮，推荐把切换按钮放在 `#sidebar-footer` 的账户行末尾（用 `.eb-ng-app-shell__icon-btn`），或需要放回顶栏时使用 `#theme-toggle` 插槽：

```vue
<template #sidebar-footer>
  <eb-avatar :size="34">蒋</eb-avatar>
  <span class="eb-ng-app-shell__account-copy">
    <strong class="eb-ng-app-shell__account-name">蒋老师</strong>
    <small class="eb-ng-app-shell__account-desc">jiang@cumubase.cn</small>
  </span>
  <button class="eb-ng-app-shell__icon-btn" type="button" aria-label="切换明暗主题" @click="toggleDark">
    <eb-icon :name="isDark ? 'sunny' : 'moon'" :size="16" />
  </button>
</template>
```

- **内容区高度**：作为整页根组件挂载在 `#app` 下时，`AppShell` 会占满视口并由内部内容区滚动；嵌入局部容器展示时，可在组件上通过 `--eb-app-layout-height` 指定高度。

## 辅助类名

放进各插槽的原生按钮与计数标签，可以直接使用组件内置的辅助类名，在折叠与窄屏下保持统一对齐：

| 类名 | 用途 |
| --- | --- |
| `eb-ng-app-shell__nav-count` | 菜单项右侧的纯文字计数，侧栏折叠时自动隐藏 |
| `eb-ng-app-shell__nav-count--dot` | 搭配上面类名使用，变成实心红色提醒数字 |
| `eb-ng-app-shell__nav-toggle` | 放在 `eb-menu-item-group` 的 `#title` 里，作为可折叠分组标题按钮 |
| `eb-ng-app-shell__utility-item` | `#sidebar-utility` 里的辅助链接或按钮，折叠时只保留图标 |
| `eb-ng-app-shell__account-copy` / `__account-name` / `__account-desc` | `#sidebar-footer` 的账户名称与副信息，折叠时自动隐藏 |
| `eb-ng-app-shell__action` / `__icon-btn` | `#topbar-actions` 里的文字动作按钮与纯图标按钮 |

## API

<ApiTable title="AppShell Props" :rows="[
  { name: 'title', desc: '品牌区主标题', type: 'string', default: 'Evoke' },
  { name: 'subtitle', desc: '品牌区第二行说明，如团队或工作空间名', type: 'string', default: '空字符串' },
  { name: 'logo-text', desc: '默认品牌标内的字标', type: 'string', default: 'E' },
  { name: 'active-menu', desc: '当前高亮菜单项的 index', type: 'string', default: '/' },
  { name: 'active-title', desc: '未传 breadcrumb-items 时面包屑末尾的当前页名', type: 'string', default: '首页' },
  { name: 'breadcrumb-items', desc: '面包屑数组，每项为 { label, icon, to }；为空时显示工作台与 active-title', type: 'Array', default: '[]' },
  { name: 'collapsed', desc: '侧栏是否折叠（支持 v-model:collapsed）', type: 'boolean', default: 'false' },
  { name: 'collapsible', desc: '是否显示品牌区右侧的收起 / 展开按钮', type: 'boolean', default: 'true' },
  { name: 'is-dark', desc: '向底层布局同步当前明暗态', type: 'boolean', default: 'false' },
  { name: 'default-openeds', desc: '初始展开的子菜单 index 数组', type: 'string[]', default: '[]' },
  { name: 'show-back', desc: '是否在顶栏左侧显示返回按钮', type: 'boolean', default: 'false' },
  { name: 'searchable', desc: '是否在顶栏右侧显示搜索入口按钮', type: 'boolean', default: 'true' },
  { name: 'search-placeholder', desc: '搜索入口按钮文案', type: 'string', default: '搜索' },
  { name: 'search-hotkey', desc: '搜索入口右侧快捷键提示，传空字符串隐藏', type: 'string', default: '⌘ K' },
]" />

<ApiTable title="AppShell Slots" :rows="[
  { name: 'default', desc: '主内容区，常直接放 DataWorkspace 或业务页', type: '—', default: '—' },
  { name: 'sidebar-logo', desc: '替换品牌图标与标题区域（收起按钮仍由外壳保留）', type: '—', default: '—' },
  { name: 'menu', desc: '侧栏导航项（外层已自带 eb-menu）', type: '—', default: '—' },
  { name: 'sidebar-utility', desc: '侧栏底部辅助导航，作用域 { collapsed }', type: '{ collapsed: boolean }', default: '—' },
  { name: 'sidebar-footer', desc: '侧栏最底部账户区，作用域 { collapsed }', type: '{ collapsed: boolean }', default: '—' },
  { name: 'topbar-left', desc: '替换顶栏左侧的面包屑区域（返回按钮仍由 show-back 控制）', type: '—', default: '—' },
  { name: 'theme-toggle', desc: '在顶栏右侧搜索按钮前插入自定义主题切换控件', type: '—', default: '—' },
  { name: 'topbar-search', desc: '替换默认的搜索触发按钮', type: '—', default: '—' },
  { name: 'topbar-actions', desc: '搜索入口右侧的次级动作区，传入后自动带竖线分隔', type: '—', default: '—' },
  { name: 'topbar-primary', desc: '顶栏最右侧的主操作按钮', type: '—', default: '—' },
]" />

<ApiTable title="AppShell Events" :rows="[
  { name: 'update:collapsed', desc: '点击侧栏折叠按钮后触发，回传新的折叠布尔值', type: '(collapsed: boolean) => void', default: '—' },
  { name: 'search', desc: '点击顶栏默认搜索入口触发，常用于打开命令面板', type: '() => void', default: '—' },
  { name: 'back', desc: '点击顶栏返回按钮触发', type: '() => void', default: '—' },
  { name: 'toggle', desc: '透传底层 AppLayout 的 toggle 事件', type: '() => void', default: '—' },
]" />

<script setup>
import { ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const basicCollapsed = ref(false)
const activeNav = ref('/orders/pending')
const navTitles = {
  '/dashboard': '工作台',
  '/notifications': '通知中心',
  '/orders/pending': '待审批',
  '/orders/approved': '已通过',
  '/customers': '客户名单',
}
const shellOrders = [
  { id: 'EB-2026-1206', customer: '云杉科技', owner: '蒋老师', amount: '¥12,800' },
  { id: 'EB-2026-1205', customer: '山海智能', owner: '周宁', amount: '¥8,650' },
  { id: 'EB-2026-1204', customer: '拾光文化', owner: '周宁', amount: '¥4,200' },
]

function onSearch() {
  EbMessage.info('已触发搜索入口，可在此打开命令面板')
}
function onCreate() {
  EbMessage.success('点击了「新建订单」')
}
function onUtility() {
  EbMessage.info('打开偏好设置')
}
function onBack() {
  EbMessage.info('返回上一页')
}
function onShare() {
  EbMessage.success('已复制当前页面链接')
}
function onRefresh() {
  EbMessage.info('已刷新订单详情')
}
function onApprove() {
  EbMessage.success('订单 EB-2026-1206 已审批通过')
}
</script>
