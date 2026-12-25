# Evoke Admin Scaffold — 中后台脚手架母版

基于 `@wil-works/evoke-business-ui` 的中后台管理系统母版：复制本目录、替换 `src/pages` 与业务字典，即可获得一个框架能力完整的管理系统，避免从空白页面起步。

## 内置能力

- **5 种布局模式，实时切换**：`sidebar` 经典侧边栏 / `double-sidebar` 双栏侧边栏 / `top-nav` 顶部导航 / `mixed` 混合布局（顶栏一级 + 侧栏二级）/ `mixed-double` 混合双栏（顶栏一级 + 图标栏 + 二级面板）
- **明暗主题**：View Transitions 整页渐变，跟随系统记忆
- **中英双语**：界面文案实时切换（含组件库内文案，经 ConfigProvider 注入）
- **多标签页**：路由自动登记、可关闭、关闭激活页自动跳邻居
- **全局搜索**：`Ctrl / ⌘ + K` 命令面板，检索全部页面与快捷操作
- **主题定制**：预设主色 + 自定义色，整条色阶运行时生成、明暗自适应、图表跟随重绘
- **Toast 消息通知**：统一 `notify()` 出口（基于 EbNotify），顶栏铃铛含历史记录中心
- **Monorepo 工程**：pnpm workspace，组件库源码级联调（改动即时 HMR）

## 案例驱动的业务母版设计

业务页面参考 Precept / Glide / Pathline 设计案例升级，基于 `@wil-works/evoke-business-ui`（3.0.0+）落地：

- **Dashboard（可信口径 + 注意力队列）**：`EbProvenance`（分母、变化、更新时刻）+ `EbCompositionBar`（已回款 / 缺口 / 未知三段，未知斜纹）+ 风险 caveat；Glide 式编号注意力队列（按紧迫度排序、仅首行强调主按钮）+ Pipeline 计数与颜色图例；下方 Shortfalls 缺口归因与次级趋势。支持 URL `?state=loading|empty|error` 查看一等状态页。
- **Orders（可解释行动抽屉）**：状态计数筛选胶囊、单主操作工具栏与「更多」下拉；处理抽屉内置 NEXT STEP 前后对照、`EbGateAction` 门控（未回款同排展示解锁条件）、催款消息条数与正文预览、登记回款结果预演；支持 `?openId` / `?create=1` / `?state=` 跨路由直达。
- **ProfileForm（脏检查设置页）**：由 `settings-form` 配方骨架生成，快照比对脏态、吸底保存条、本地持久化，路由守卫（侧栏/多标签/页头返回）与 `beforeunload` 双重离开拦截。
- **侧栏任务挂件**：`SidebarFooter` 在账户行上方提供可导出真实 CSV 的本周履约周报入口（折叠态自动收起）。

改造页均通过官方 `tools/agent/cli.mjs verify --plan` 与 `verify --runtime`（浏览器四态与交互断言）验收；Dashboard / Orders 因采用案例驱动的结构，按 AGENTS.md 规范在 `plan.deviations` 与模板注释中显式声明对默认 KPI 阵列/套壳配方的偏离原因。

## 快速开始

```bash
pnpm install
pnpm dev        # http://localhost:8630
```

## 复制为你的项目（母版用法）

1. 复制本目录，重命名 `package.json` 的 `name`；
2. 替换 `src/pages/*.vue` 为你的业务页面，在 `src/routes.js` 登记；
3. 菜单/面包屑/标签页文案改 `src/locales/zh-CN.js` 与 `en-US.js`（同名键）；
4. mock 请求在 `src/pages/*.vue` 的 `request` 函数，替换为真实接口即可；
5. 品牌：`src/settings.js` 的主色预设经 `EB_THEME_PRESETS` 全局生效。

页面骨架优先使用 `EbTablePage`（查询区 + 工具栏 + 表格 + 分页 + 数据代理一体）与
`useTable`，配合组件库 150+ 组件可覆盖 80% 的中后台重复开发。

## 结构

```
src/
  main.js            # 入口：router + provide('router') + 组件库安装
  routes.js          # 菜单树与路由同源（单一事实源）
  settings.js        # 全局设置（布局/主题/语言/通知，持久化 + provide/inject）
  locales/           # 中英字典（键名两份同名）
  layouts/
    AdminLayout.vue  # 五模式应用壳 + 多标签页 + 命令面板
    TopActions.vue   # 顶栏动作区（搜索/通知/语言/明暗/主题）
    SettingsDrawer.vue # 偏好设置抽屉
  pages/             # 业务页面（复制后替换的对象）
```
