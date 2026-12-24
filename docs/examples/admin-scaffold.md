# 中后台母版

`examples/ebui-admin-scaffold/` 是仓库内最接近完整应用起点的独立工程：自带 `vue-router`、五种布局切换、多标签页、全局搜索、明暗色与中英双语。相比单页场景模板，适合直接复制外壳后替换业务页面。

## 内置能力

| 能力 | 实现位置 |
| --- | --- |
| 五种布局模式 | `src/layouts/AdminLayout.vue`（`sidebar` / `double-sidebar` / `top-nav` / `mixed` / `mixed-double`） |
| 菜单、路由、标签页同源 | `src/routes.js` 与 `src/main.js` |
| 主题、语言与全局设置 | `src/settings.js` + `src/locales/` |
| 命令面板与通知 | `src/layouts/TopActions.vue` + 命令面板组件 |
| 业务页参考（含 `ProfileForm.vue`） | `src/pages/` |

## 本地运行

```bash
pnpm install
pnpm --filter @wil-works/ebui-admin-scaffold dev
```

默认访问 `http://localhost:8630`。开发态通过 workspace 与 Vite alias 直接消费本仓组件源码。

<a class="bd-live-link" href="https://github.com/willove/evoke-ui/tree/main/examples/ebui-admin-scaffold" target="_blank" rel="noopener noreferrer">查看 GitHub 工程源码</a>

## 复制与接入边界

- **不嵌入站内全屏预览**：该母版拥有独立 `vue-router` 路由表，站内 `/examples/live/*` 由 VitePress 路由管理，混挂会产生双路由冲突；需要交互体验请在本地启动。
- **数据与认证是桩**：页面列表请求为本地 mock；接入生产时需替换 `src/pages/*.vue` 中的请求函数、权限码与登录态。
- **提取页面的标准路径**：设置页、列表页等具体页面若只需标准结构，优先用 [Agent 配方](/guide/agent) 的 `scaffold` 与 `verify` 闭环，不必从母版删改无关页面。
