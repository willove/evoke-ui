/**
 * 应用示例双版隔离清单（legacy / ng）
 *
 * 设计目标：
 * - 当前阶段：默认文档站消费 `legacy`，NG 独立站（`/ng/`）消费 `ng`（尚未迁移的示例自动回落到 `legacy`）。
 * - 未来迁移：当 NG 转正为 `main`、原 `main` 降级为 `old` 时，只需在 `docs/.vitepress/config.mts`
 *   反转 `EXAMPLE_EDITION` 一行映射即可全站切换，旧版源码与 NG 源码完全隔离，互不打包污染。
 */
export const EXAMPLE_EDITIONS = {
  approval: {
    legacy: 'ebui-example-approval/src/pages/ApprovalConsole.vue',
    ng: 'ebui-example-approval/src/pages/ng/NgOrderApproval.vue',
  },
  dashboard: {
    legacy: 'ebui-example-dashboard/src/pages/DashboardConsole.vue',
    ng: 'ebui-example-dashboard/src/pages/ng/NgDashboard.vue',
  },
  'crud-list': {
    legacy: 'ebui-example-crud-list/src/pages/MemberListPage.vue',
    ng: 'ebui-example-crud-list/src/pages/ng/NgCrudList.vue',
  },
  'step-form': {
    legacy: 'ebui-example-step-form/src/pages/StepFormPage.vue',
    ng: null,
  },
  detail: {
    legacy: 'ebui-example-detail/src/pages/OrderDetailPage.vue',
    ng: null,
  },
  project: {
    legacy: 'ebui-example-project/src/pages/ProjectConsole.vue',
    ng: null,
  },
  knowledge: {
    legacy: 'ebui-example-knowledge/src/pages/KnowledgeConsole.vue',
    ng: null,
  },
  'ai-workbench': {
    legacy: 'ebui-example-ai/src/pages/AiWorkbenchPage.vue',
    ng: null,
  },
  mobile: {
    legacy: 'ebui-example-mobile/src/pages/MobileWorkspace.vue',
    ng: null,
  },
}

/**
 * 解析指定示例在目标版本下的相对路径（相对于 `examples/`）
 * @param {string} key
 * @param {'legacy' | 'ng'} edition
 */
export function resolveExamplePath(key, edition = 'legacy') {
  const entry = EXAMPLE_EDITIONS[key]
  if (!entry) return null
  if (edition === 'ng' && entry.ng) return entry.ng
  return entry.legacy
}
