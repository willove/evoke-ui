/**
 * Theme Studio 视图注册表 — 顶栏切换器、预览 iframe、URL 参数、文档页 initial-view 共用
 * 视图分两组：主题演示（围绕主题换肤与跨包场景）与经典与骨架（原有案例与官网配方骨架）。
 * 注意：STUDIO_TEMPLATES 的顺序需与分组菜单渲染顺序一致（顶栏键盘导航依赖扁平索引对齐）。
 */
export type StudioViewGroupKey = 'demo' | 'classic'

export type StudioTemplateKey =
  | 'landing'
  | 'changelog'
  | 'portfolio'
  | 'saas'
  | 'dashboard'
  | 'chat'
  | 'editor'
  | 'corporate'
  | 'blog'
  | 'notes'
  | 'ai-landing'
  | 'product-landing'
  | 'case-showcase'

export type StudioViewKey = StudioTemplateKey | 'components'

export interface StudioTemplateMeta {
  value: StudioTemplateKey
  label: string
  title: string
  description: string
  group: StudioViewGroupKey
  /** 对应的案例说明文档路径 */
  docPath: string
}

export const STUDIO_VIEW_GROUPS: { key: StudioViewGroupKey; label: string }[] = [
  { key: 'demo', label: '主题演示' },
  { key: 'classic', label: '经典与骨架' },
]

export const STUDIO_TEMPLATES: StudioTemplateMeta[] = [
  {
    value: 'landing',
    label: 'Landing',
    title: '观澜落地页',
    description: '六字主张首屏、部署终端与服务拓扑、定价和常见问题。',
    group: 'demo',
    docPath: '/cases/theme-studio',
  },
  {
    value: 'changelog',
    label: 'Changelog',
    title: '更新日志',
    description: '类型标签筛选、关键词搜索与发布版本时间线。',
    group: 'demo',
    docPath: '/cases/theme-studio',
  },
  {
    value: 'portfolio',
    label: 'Portfolio',
    title: '开发者作品集',
    description: '个人名片、非对称作品墙、文章列表与项目详情弹窗。',
    group: 'demo',
    docPath: '/cases/theme-studio',
  },
  {
    value: 'saas',
    label: 'SaaS',
    title: 'SaaS 产品站',
    description: '首页、定价、开发文档与博客四个子页一站切换。',
    group: 'demo',
    docPath: '/cases/theme-studio',
  },
  {
    value: 'dashboard',
    label: 'Dashboard',
    title: '经营数据大盘',
    description: 'business 配方看板：KPI 挂件、趋势与环图、客户表联动筛选。',
    group: 'demo',
    docPath: '/cases/theme-studio',
  },
  {
    value: 'chat',
    label: 'Chat',
    title: 'AI 排障助手',
    description: '观澜 AI 排障对话：工具调用卡与本地模拟流式回答。',
    group: 'demo',
    docPath: '/cases/theme-studio',
  },
  {
    value: 'editor',
    label: 'Editor',
    title: '双栏写作台',
    description: 'EvMarkdownEditor 实时预览、多文档管理、状态流转与片段插入。',
    group: 'demo',
    docPath: '/cases/theme-studio',
  },
  {
    value: 'corporate',
    label: 'Corporate',
    title: '企业官网',
    description: '经典企业官网：公告栏、滚动叙事折线、Bento 能力与定价对比。',
    group: 'classic',
    docPath: '/cases/corporate',
  },
  {
    value: 'blog',
    label: 'Blog',
    title: '个人博客',
    description: '山月札记：分类与搜索筛选、长文阅读、读者热榜与订阅。',
    group: 'classic',
    docPath: '/cases/blog',
  },
  {
    value: 'notes',
    label: 'Notes',
    title: '云笔记工作台',
    description: '列表与编辑器双栏联动：标签、归档、收藏与全文搜索。',
    group: 'classic',
    docPath: '/cases/notes',
  },
  {
    value: 'ai-landing',
    label: 'AI Landing',
    title: 'AI 产品首屏',
    description: 'EvAiPromptBox 即问即答首屏：场景切换、能力开关与流式作答。',
    group: 'classic',
    docPath: '/cases/ai-landing',
  },
  {
    value: 'product-landing',
    label: 'Product Landing',
    title: '产品落地页骨架',
    description: 'product-landing 配方原骨架：区块顺序、四态与定价 FAQ 一站验收。',
    group: 'classic',
    docPath: '/cases/product-landing',
  },
  {
    value: 'case-showcase',
    label: 'Case Showcase',
    title: '客户案例页骨架',
    description: 'case-showcase 配方原骨架：客户故事、量化指标、交付路径与评价。',
    group: 'classic',
    docPath: '/cases/case-showcase',
  },
]

const VALID_VIEWS = new Set<string>(['components', ...STUDIO_TEMPLATES.map((item) => item.value)])

export function isStudioView(value: unknown): value is StudioViewKey {
  return typeof value === 'string' && VALID_VIEWS.has(value)
}

export function templateLabelOf(value: StudioViewKey): string {
  return STUDIO_TEMPLATES.find((item) => item.value === value)?.label || STUDIO_TEMPLATES[0].label
}

export function studioDocPathOf(value: StudioViewKey): string {
  if (value === 'components') return '/cases/theme-studio'
  return STUDIO_TEMPLATES.find((item) => item.value === value)?.docPath || '/cases/theme-studio'
}
