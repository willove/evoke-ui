---
aside: false
---

# 主题工作台 Theme Studio

Evoke UI 案例的统一画布：在同一个工作台里切换 14 个视图（组件墙 + 13 个整页模板），底部实时调整主色、圆角与明暗模式，并导出对应的 CSS 变量。参考 Nuxt UI `/theme` 工作台形态，品牌与文案均为原创演示内容。

主题参数与暗色类只作用于预览 iframe 内部，**不会改变文档站本身的主题，也不会写入共享的 localStorage**。

<script setup>
import ThemeStudio from '../.vitepress/theme/ThemeStudio.vue'
</script>

<div class="theme-studio-doc">
  <ThemeStudio />
</div>

## 怎么玩

- **切视图**：`Components` 打开组件陈列墙；右侧模板下拉按「主题演示」「经典与骨架」分组列出 13 个整页模板，支持 ↑/↓ 移动、Enter 选择、Esc 关闭。所有切换通过 `postMessage` 下发，不重载 iframe，已访问视图内的筛选条件与聊天记录会保留。
- **换肤**：底栏色板、圆角档位、随机换肤与亮色/暗色分段开关实时作用于画布；撤销/重做可回退操作。Dashboard 桥接了 business 的 `--eb-*` 令牌与图表色板槽位，切主色后折线与环图同步变色。
- **导出与全屏**：右上角 `Export` 生成 `:root` 与 `html.dark` 两套 CSS 变量；`全屏打开` 进入 `/cases/live/theme-studio` 独立工作台（地址栏带 `view`、`primary`、`radius`、`dark` 参数，可直接分享某个视图与配色）。
- **嵌到别的页面**：给组件传 `initial-view="corporate"` 之类的属性，即可让工作台首屏预选某个视图（URL `?view=` 优先级更高）。下方 6 个经典案例说明页就是这么接入的。

## 视图总览与源码位置

下表 14 个视图全部位于 `docs-web/.vitepress/theme/` 下（整页组件在 `case-sites/` 子目录）：

| 分组 | 视图 | 预览组件 | 说明 |
| --- | --- | --- | --- |
| 组件 | Components | `StudioComponentGrid.vue` | 按钮、标签、表单、反馈等常用组件局部换肤陈列 |
| 主题演示 | Landing | `ObservabilityLanding.vue` | 观澜可观测落地页（`product-landing@1.1.0` scaffold，已跑通 verify） |
| 主题演示 | Changelog | `ChangelogPage.vue` | 更新日志：类型筛选、关键词搜索与版本时间线 |
| 主题演示 | Portfolio | `PortfolioSite.vue` | 开发者作品集：名片、作品拆解弹窗、文章与经历 |
| 主题演示 | SaaS | `SaasSite.vue` | 表序 SaaS 站：首页、定价、文档、博客四个子页 |
| 主题演示 | Dashboard | `DashboardSite.vue` | 经营大盘（`dashboard-overview@1.2.0` scaffold），跨 business/charts 包 |
| 主题演示 | Chat | `ChatAssistant.vue` | AI 排障助手，基于 `evoke-chat` 的 `EbAiConsole` 与本地模拟流式回复 |
| 主题演示 | Editor | `EditorWorkspace.vue` | 双栏写作台，基于 `EvMarkdownEditor` split / toggle 双模式 |
| 经典与骨架 | Corporate | `CorporateSite.vue` | [企业官网](/cases/corporate)：公告条、滚动叙事折线、定价对比与演示预约 |
| 经典与骨架 | Blog | `BlogSite.vue` | [个人博客](/cases/blog)：山月札记分类/搜索筛选、长文弹窗、热榜与订阅 |
| 经典与骨架 | Notes | `NotesSite.vue` | [云笔记工作台](/cases/notes)：列表与编辑联动、标签、归档与保存反馈 |
| 经典与骨架 | AI Landing | `AiFirstScreen.vue` | [AI 产品首屏](/cases/ai-landing)：`EvAiPromptBox` 即问即答与本地流式作答 |
| 经典与骨架 | Product Landing | `ProductLandingCase.vue` | [产品落地页骨架](/cases/product-landing)（`product-landing@1.1.0` scaffold） |
| 经典与骨架 | Case Showcase | `CaseShowcaseCase.vue` | [客户案例页骨架](/cases/case-showcase)（`case-showcase@1.1.0` scaffold） |

## 为什么案例里不再放自己的主题开关

早期经典案例在导航栏各放了一个 `EvThemeToggle`，并写死 `pill` 胶囊按钮。接入工作台后做了三处统一：

1. **明暗/主色/圆角只留一个控制面**：工作台底栏通过 CSS 变量与 `html.dark` 统一驱动，避免案例内开关写共享存储、跟工作台状态打架。
2. **按钮圆角交给令牌**：去掉写死的 `pill` 与首屏 `reveal` 重播动画，让底栏「圆角」档位立刻可见；数字指标去掉 JS 滚动计数、轮播去掉自动播放，保证画面稳定可对比。
3. **隔离实现**：预览运行在独立 iframe（`/cases/live/studio-preview.html`）；business / chat / charts 的预构建 JS 按需动态加载，三份 CSS 由 `config.mts` 的 `studio-css-assets` 插件作为静态文件独立伺服、只在需要时挂进 iframe，避开 VitePress `cssCodeSplit: false` 的全站合包机制，不污染外层文档站。

经典案例的独立全屏地址（如 `/cases/live/corporate`）仍然保留，跟随文档站明暗主题，方便直接查看原始页面与核对容器宽度档位。
