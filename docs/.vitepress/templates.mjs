/**
 * 模板与页面起点单一事实源（Templates Catalog）
 *
 * 模板与骨架分层约定：
 * - scaffold：独立多页应用脚手架（完整工程目录）
 * - application：独立单场景工程（当前全部为 UI 界面型，数据来自本地 mock）
 * - skeleton：组件包 contracts/skeletons 下的配方骨架，不是独立工程，但保留全屏预览与源码
 *
 * 用户案例画廊（Showcase，展示第三方/社区成品站点）不与 Templates 混排。
 * 导航、总览卡片、全屏预览切换器全部从本文件派生，避免多处登记漂移。
 */
import { resolveExamplePath } from './example-editions.mjs'

const REPO_BLOB = 'https://github.com/willove/evoke-ui/blob/main'
const REPO_TREE = 'https://github.com/willove/evoke-ui/tree/main'

export const TEMPLATE_KIND_META = {
  scaffold: { label: '完整脚手架', shortLabel: '脚手架', tagType: 'primary' },
  application: { label: '场景模板', shortLabel: '模板', tagType: 'info' },
  skeleton: { label: '配方骨架', shortLabel: '骨架', tagType: 'warning' },
}

export const TEMPLATE_FILTERS = [
  { label: '全部起点', value: 'all' },
  { label: '完整脚手架', value: 'scaffold' },
  { label: '场景模板', value: 'application' },
  { label: '配方骨架', value: 'skeleton' },
]

const WORKSPACE_NOTE = '工程使用 workspace:* 依赖并直连本仓组件源码，需在仓库根目录 pnpm install 后运行。'

function appTemplate(config) {
  const kind = 'application'
  return {
    kind,
    sourceDir: config.sourceDir,
    sourceFile: `examples/${resolveExamplePath(config.key, 'app') || resolveExamplePath(config.key, 'legacy')}`,
    guidePath: `/examples/${config.key}`,
    livePath: `/examples/live/${config.key}`,
    boundary: `数据为本地 mock（含模拟异步与本地状态流转），不含真实后端、认证或权限服务。${WORKSPACE_NOTE}`,
    ...config,
  }
}

const RAW_TEMPLATES = [
  {
    key: 'admin-scaffold',
    designNote: '壳层明度分层：侧栏/卡片与画布用两级表面色拉开层次，顶栏只留搜索、通知与账户工具；首页按 4 项 KPI → 主趋势与渠道占比 → 近期订单三段推进。',
    kind: 'scaffold',
    name: '中后台母版',
    summary: '多路由、五种布局、多语言与命令面板的完整工程起点',
    group: 'workspace',
    sourceDir: 'examples/ebui-admin-scaffold',
    sourceFile: 'examples/ebui-admin-scaffold/src/App.vue',
    guidePath: '/examples/admin-scaffold',
    livePath: null,
    runCommand: 'pnpm --filter @wil-works/ebui-admin-scaffold dev',
    previewHint: '本地开发端口 8630；无站内全屏预览（使用独立 vue-router 与多页工程结构）',
    features: ['五种侧栏/顶栏布局切换', '成员与订单跨路由状态保留及 CSV 导出', '中英双语、明暗色与主题预设'],
    boundary: `列表数据在本地响应式数据中维护（跨路由保留新增与编辑），权限与登录需接真实服务。${WORKSPACE_NOTE}`,
  },
  appTemplate({
    key: 'dashboard',
    designNote: '统一应用壳 + 四列等高 KPI：主区顶部两栏放经营趋势与渠道占比，模块切换真正换数据与视图，命令面板直达订单详情。',
    name: '运营中台',
    legacyName: '工作台 Dashboard',
    summary: '统一品牌应用壳承载五个业务模块、四列指标与订单明细',
    group: 'workspace',
    sourceDir: 'examples/ebui-example-dashboard',
    runCommand: 'pnpm example:ebui-dashboard',
    previewHint: '本地启动默认打开当前模板页面，默认端口 8621',
    features: ['五个业务模块共用应用壳与唯一明暗入口', '趋势与渠道主色图表及四列等高 KPI', '表格/看板真切换与可检索命令面板'],
  }),
  appTemplate({
    key: 'crud-list',
    designNote: '单一筛选事实源：侧栏状态分群与主区状态 Segmented 同步高亮；导入、导出各司其职，表格与看板共用同一份筛选结果。',
    name: '会员资产台账',
    legacyName: '标准 CRUD 列表',
    summary: '分群筛选、表格与等级看板切换及批量维护',
    group: 'data',
    sourceDir: 'examples/ebui-example-crud-list',
    runCommand: 'pnpm example:ebui-crud-list',
    previewHint: '本地启动默认打开当前模板页面，默认端口 8622',
    features: ['侧栏分群与状态筛选双向同步', '表格与等级看板双视图及统一空态', '真实 CSV 导出与批量导入闭环'],
  }),
  appTemplate({
    key: 'step-form',
    designNote: '长表单分步降压：一次只暴露当前步字段，确认页直接无框陈列复核信息，提交后回到应用列表并可查看掩码凭证。',
    name: '分步表单',
    summary: '应用列表与三步资料采集、分步校验及凭证闭环',
    group: 'flow',
    sourceDir: 'examples/ebui-example-step-form',
    runCommand: 'pnpm example:ebui-step-form',
    features: ['本地应用列表与新建流程闭环', 'Form 分步校验与无框复核', 'Result 凭证与 AppSecret 掩码复制'],
  }),
  appTemplate({
    key: 'detail',
    designNote: '上下文连续优先于跳页：列表与详情就地切换，PageHeader 同排收口状态与主操作，无底色字段分组配合审计时间线留痕。',
    name: '详情页',
    summary: '列表详情联动、状态流转、字段分组与审计留痕',
    group: 'flow',
    sourceDir: 'examples/ebui-example-detail',
    runCommand: 'pnpm example:ebui-detail',
    features: ['列表与详情就地切换', 'DetailDescriptions 无底色分组', '发货提醒写入审计时间线防重复'],
  }),
  appTemplate({
    key: 'project',
    designNote: '时间与资源双编码：甘特/里程碑表达进度位置，成员负载与用量图形表达资源余量，立项与调整动作均有真实反馈。',
    name: '项目协作',
    summary: '迭代计划、里程碑推进、立项调整与团队资源用量',
    group: 'data',
    sourceDir: 'examples/ebui-example-project',
    runCommand: 'pnpm example:ebui-project',
    features: ['GanttProgress 进度计划与项目详情抽屉', '新建立项与套餐调整弹窗', '通知已读与 CreditsProgress 用量统计'],
  }),
  appTemplate({
    key: 'approval',
    designNote: '主从同屏工作台：五个真实阶段菜单与 Segmented 同步，表格/看板 + Inspector 侧边审批，动作在当前视野完成。',
    name: '订单审批',
    legacyName: '报销审批',
    summary: '五阶段审批流转、表格/看板视图与面板审批',
    group: 'flow',
    sourceDir: 'examples/ebui-example-approval',
    runCommand: 'pnpm example:ebui-app',
    previewHint: '本地启动默认打开当前模板页面，默认端口见终端输出',
    features: ['侧栏阶段菜单与主区筛选同步', '表格与看板双视图共用空态', 'Inspector 审批、规则弹窗与批量留痕'],
  }),
  appTemplate({
    key: 'knowledge',
    designNote: '阅读路径明确：目录树筛选定位文档，点击即进正文阅读视图；问答库折叠展开，图谱统一使用主题令牌配色。',
    name: '知识库',
    summary: '目录树、正文阅读、问答库与关系图谱',
    group: 'content',
    sourceDir: 'examples/ebui-example-knowledge',
    runCommand: 'pnpm example:ebui-knowledge',
    features: ['目录树与文档列表/正文阅读联动', '文档编辑保存与新建闭环', 'FAQ 折叠问答与主题色关系图'],
  }),
  appTemplate({
    key: 'ai-workbench',
    designNote: '对话流为唯一主路径：会话切换真实隔离上下文，指标查询直接返回结构化表格结果，输入区固定在内容区底部。',
    name: 'AI 运营助手',
    summary: '场景会话、指标查询表格、引用检索与生成中断',
    group: 'ai',
    sourceDir: 'examples/ebui-example-ai',
    runCommand: 'pnpm example:ebui-ai',
    boundary: `通过本地 transport 调用 mock.js 生成模拟回复流，未连接真实模型网关；替换 transport 即可接真实接口。${WORKSPACE_NOTE}`,
    features: ['真实场景会话切换与高亮同步', '指标查询返回表格而非代码变更卡', '停止生成与贴底输入区'],
  }),
  appTemplate({
    key: 'mobile',
    designNote: '单列拇指流：紧凑指标 → 审批待办列表 → 底部三 Tab，底栏在手机框内固定底部，退出登录等敏感动作二次确认。',
    name: '移动端 H5',
    summary: '移动审批工作台、消息通知与个人中心',
    group: 'mobile',
    sourceDir: 'examples/ebui-example-mobile',
    runCommand: 'pnpm example:ebui-mobile',
    features: ['待办 / 消息 / 我的三 Tab 真实切换', '审批处理与进度卡片', '固定底栏与退出登录二次确认'],
  }),
  {
    key: 'settings-form',
    designNote: '分区表单 + 脏检查吸底保存条：卡片容器限 920px、字段列限 640px 避免宽屏拉伸，底部 sticky 保存条常驻；未保存离开弹出确认并拦截关闭页面。',
    kind: 'skeleton',
    name: '资料与偏好设置',
    summary: '分组表单、吸底保存栏与离开变更保护的标准骨架',
    group: 'flow',
    skeletonPath: 'packages/evoke-business-ui/contracts/skeletons/settings-form.vue',
    recipeId: 'settings-form',
    recipeVersion: '1.3.0',
    guidePath: '/examples/settings-form',
    livePath: '/examples/live/settings-form',
    sourceFile: 'packages/evoke-business-ui/contracts/skeletons/settings-form.vue',
    runCommand: null,
    previewHint: '直接渲染 contracts/skeletons/settings-form.vue，可通过 tools/agent/cli.mjs 生成业务页',
    features: ['分组 SectionCard 等宽表单', '真实 sticky 吸底保存栏与未保存提示', '离开确认 Dialog 与对应 settings-form@1.3.0 契约'],
    boundary: '这是配方骨架而非独立工程，不含独立 package.json 或路由；适合 scaffold 生成业务页后填充数据。',
  },
  {
    key: 'audit-log',
    designNote: '时间轴叙事替代宽表：四项真实统计 KPI + 类型与关键词筛选，变更前后差异默认收起按需展开，清空筛选一键恢复。',
    kind: 'skeleton',
    name: '操作审计日志',
    summary: '审计概览、类型筛选与变更前后差异展开骨架',
    group: 'data',
    skeletonPath: 'packages/evoke-business-ui/contracts/skeletons/audit-log.vue',
    recipeId: 'audit-log',
    recipeVersion: '1.2.0',
    guidePath: '/examples/audit-log',
    livePath: '/examples/live/audit-log',
    sourceFile: 'packages/evoke-business-ui/contracts/skeletons/audit-log.vue',
    runCommand: null,
    previewHint: '直接渲染 contracts/skeletons/audit-log.vue，可通过 tools/agent/cli.mjs 生成业务页',
    features: ['AuditTimeline 变更记录', '类型与关键词筛选', '变更前后值对比展开'],
    boundary: '这是配方骨架而非独立工程，不含独立 package.json 或路由；示例数据内置在骨架中。',
  },
]

export const TEMPLATE_CATALOG = RAW_TEMPLATES.map((item) => {
  const kindMeta = TEMPLATE_KIND_META[item.kind]
  return {
    ...item,
    kindLabel: kindMeta.label,
    kindShortLabel: kindMeta.shortLabel,
    tagType: kindMeta.tagType,
    sourceUrl: item.sourceDir ? `${REPO_TREE}/${item.sourceDir}` : `${REPO_BLOB}/${item.sourceFile}`,
    sourceFileUrl: `${REPO_BLOB}/${item.sourceFile}`,
    githubUrl: item.sourceDir ? `${REPO_TREE}/${item.sourceDir}` : `${REPO_BLOB}/${item.sourceFile}`,
  }
})

export const APPLICATION_TEMPLATES = TEMPLATE_CATALOG.filter((item) => item.kind === 'application')
export const SKELETON_TEMPLATES = TEMPLATE_CATALOG.filter((item) => item.kind === 'skeleton')
export const LIVE_TEMPLATE_ITEMS = TEMPLATE_CATALOG.filter((item) => item.livePath)

export function findTemplateByLiveKey(key) {
  return LIVE_TEMPLATE_ITEMS.find((item) => item.key === key) || null
}
