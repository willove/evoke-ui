/**
 * 应用示例双版隔离清单（legacy / app）
 *
 * - 正式主站（默认构建，`/`）：消费 `app`（尚未迁移的示例自动回落到 `legacy`）。
 * - 旧版存档站（`EB_DOCS_SITE=old`，`/old/`）：固定消费 `legacy`。
 * - 映射关系在 `docs/.vitepress/config.mts` 中由 `EXAMPLE_EDITION` 控制，两套源码互不打包污染。
 *
 * 有正式版的示例（下面 `app` 不为空的那几个），介绍页同样分两份、路由相同：
 * - 正式主站读 `docs/examples/app/<key>.md`（讲默认外观版页面），由 config.mts 的 rewrites 落到 `/examples/<key>`；
 * - 旧版存档站读 `docs/examples/<key>.md`（讲 legacy 版页面），路径就是路由。
 * 总览页同理：`docs/examples/app/index.md` 对应 `/examples/`。
 */
export const EXAMPLE_EDITIONS = {
  approval: {
    legacy: 'ebui-example-approval/src/pages/ApprovalConsole.vue',
    app: 'ebui-example-approval/src/pages/app/OrderApprovalPage.vue',
  },
  dashboard: {
    legacy: 'ebui-example-dashboard/src/pages/DashboardConsole.vue',
    app: 'ebui-example-dashboard/src/pages/app/DashboardPage.vue',
  },
  'crud-list': {
    legacy: 'ebui-example-crud-list/src/pages/MemberListPage.vue',
    app: 'ebui-example-crud-list/src/pages/app/CrudListPage.vue',
  },
  'step-form': {
    legacy: 'ebui-example-step-form/src/pages/StepFormPage.vue',
    app: null,
  },
  detail: {
    legacy: 'ebui-example-detail/src/pages/OrderDetailPage.vue',
    app: null,
  },
  project: {
    legacy: 'ebui-example-project/src/pages/ProjectConsole.vue',
    app: null,
  },
  knowledge: {
    legacy: 'ebui-example-knowledge/src/pages/KnowledgeConsole.vue',
    app: null,
  },
  'ai-workbench': {
    legacy: 'ebui-example-ai/src/pages/AiWorkbenchPage.vue',
    app: null,
  },
  mobile: {
    legacy: 'ebui-example-mobile/src/pages/MobileWorkspace.vue',
    app: null,
  },
}

/** 有正式版的示例 key */
export const APP_EXAMPLE_KEYS = Object.keys(EXAMPLE_EDITIONS).filter((key) => EXAMPLE_EDITIONS[key].app)

/**
 * 旧版介绍页的源路径（相对 srcDir）：正式主站把它们整页排除，路由让给 docs/examples/app/ 下的正式版介绍
 * 第一项是示例总览页
 */
export const LEGACY_INTRO_PAGES = ['examples/index.md', ...APP_EXAMPLE_KEYS.map((key) => `examples/${key}.md`)]

/**
 * 解析指定示例在目标版本下的相对路径（相对于 `examples/`）
 * @param {string} key
 * @param {'legacy' | 'app'} edition
 */
export function resolveExamplePath(key, edition = 'legacy') {
  const entry = EXAMPLE_EDITIONS[key]
  if (!entry) return null
  if (edition === 'app' && entry.app) return entry.app
  return entry.legacy
}
