/**
 * 应用示例双版隔离清单（legacy / ng）
 *
 * - 正式主站（默认构建，`/`）：消费 `ng`（尚未迁移的示例自动回落到 `legacy`）。
 * - 旧版存档站（`EB_DOCS_SITE=old`，`/old/`）：固定消费 `legacy`。
 * - 映射关系在 `docs/.vitepress/config.mts` 中由 `EXAMPLE_EDITION` 控制，两套源码互不打包污染。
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
