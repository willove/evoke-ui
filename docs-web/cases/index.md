# 案例

本分区展示 Evoke UI 组件拼成的**整页案例与页面起点**：前 4 个是文档主题内的完整案例页（组件实现在 `docs-web/.vitepress/theme/case-sites/`），后 2 个是组件包 `contracts/skeletons/` 的配方骨架。文案、品牌与 AI 回复均为演示数据；它们的定位是**可上线的页面视觉与结构起点**，不包含后端、认证或真实支付闭环。

## 在线案例

<a class="case-card" href="/cases/corporate">
  <span class="case-card__icon"><EvIcon name="building-line" :size="22" /></span>
  <span class="case-card__body">
    <span class="case-card__title">企业官网<EvTag size="small" tone="primary">14 个组件</EvTag></span>
    <span class="case-card__desc">从 Hero 到 Footer 的完整营销页：品牌墙、特性栅格、指标带、定价、对比表、FAQ、客户评价与 CTA。</span>
  </span>
  <EvIcon class="case-card__arrow" name="arrow-right" :size="16" />
</a>

<a class="case-card" href="/cases/blog">
  <span class="case-card__icon"><EvIcon name="article-line" :size="22" /></span>
  <span class="case-card__body">
    <span class="case-card__title">个人博客<EvTag size="small" tone="primary">10 个组件</EvTag></span>
    <span class="case-card__desc">内容站的经典结构：分类筛选的文章流、热榜轮播、作者名片、更新时间线与邮件订阅。</span>
  </span>
  <EvIcon class="case-card__arrow" name="arrow-right" :size="16" />
</a>

<a class="case-card" href="/cases/notes">
  <span class="case-card__icon"><EvIcon name="book-open-line" :size="22" /></span>
  <span class="case-card__body">
    <span class="case-card__title">云笔记工作台<EvTag size="small" tone="primary">12 个组件</EvTag></span>
    <span class="case-card__desc">用官网组件拼出的轻应用：搜索过滤、分类切换、笔记卡片、编辑面板、收藏与归档，全交互可玩。</span>
  </span>
  <EvIcon class="case-card__arrow" name="arrow-right" :size="16" />
</a>

<a class="case-card" href="/cases/ai-landing">
  <span class="case-card__icon"><EvIcon name="flashlight-line" :size="22" /></span>
  <span class="case-card__body">
    <span class="case-card__title">AI 产品首屏<EvTag size="small" tone="primary">4 个组件</EvTag></span>
    <span class="case-card__desc">首屏即产品：体型标题 + 渐变高亮 + 大输入台，场景预设与就地作答面板，发送即见流式回答。</span>
  </span>
  <EvIcon class="case-card__arrow" name="arrow-right" :size="16" />
</a>

<a class="case-card" href="/cases/product-landing">
  <span class="case-card__icon"><EvIcon name="flight-takeoff-line" :size="22" /></span>
  <span class="case-card__body">
    <span class="case-card__title">产品落地页<EvTag size="small" tone="primary">15 个组件 · 配方骨架</EvTag></span>
    <span class="case-card__desc">SaaS 产品投放页：首屏价值主张 + 品牌墙 + Bento 能力 + 三档定价 + FAQ + CTA，单一转化路径。</span>
  </span>
  <EvIcon class="case-card__arrow" name="arrow-right" :size="16" />
</a>

<a class="case-card" href="/cases/case-showcase">
  <span class="case-card__icon"><EvIcon name="award-line" :size="22" /></span>
  <span class="case-card__body">
    <span class="case-card__title">客户案例页<EvTag size="small" tone="primary">14 个组件 · 配方骨架</EvTag></span>
    <span class="case-card__desc">客户故事与可信数据：主案例卡片、交付路径三步、客户原话与预约演示 CTA，一页建立信任。</span>
  </span>
  <EvIcon class="case-card__arrow" name="arrow-right" :size="16" />
</a>

## 怎么用这些案例

1. **在线浏览**：案例页顶部的浏览器舞台可点击、筛选、编辑，明暗主题全局生效；「全屏打开」可在独立路由查看。
2. **找到完整源码**（`.md` 介绍页只含导入与“关键代码”节选，不是整页源码）：
   - 企业官网 / 个人博客 / 云笔记工作台 / AI 产品首屏：分别复制对应的 `docs-web/.vitepress/theme/case-sites/CorporateSite.vue`、`BlogSite.vue`、`NotesSite.vue`、`AiFirstScreen.vue` 及其引用的组件依赖。
   - 产品落地页 / 客户案例页：完整源码在 `packages/evoke-ui/contracts/skeletons/product-landing.vue` 与 `case-showcase.vue`，或直接用 Agent 配方 `product-landing` / `case-showcase` 的 scaffold 流程生成。
3. **接入业务后再上线**：替换演示品牌、文案与数据数组；AI 首屏当前是本地模拟流式文本，生产环境需把输入回调换成真实接口流（如 SSE / fetch stream + AbortController）。组件 API 回[组件总览](/components/overview)查。

## 场景路线图

| 场景 | 案例规划 | 状态 |
| --- | --- | --- |
| 企业官网 / 产品营销页 | [企业官网](/cases/corporate) | 已上线 |
| 内容站 / 个人博客 | [个人博客](/cases/blog) | 已上线 |
| 轻应用 / 工具型界面 | [云笔记工作台](/cases/notes) | 已上线 |
| AI 产品首屏 | [AI 产品首屏](/cases/ai-landing) | 已上线 |
| 产品落地页 | [产品落地页](/cases/product-landing)（`product-landing` 配方骨架） | 已上线 |
| 客户案例页 | [客户案例页](/cases/case-showcase)（`case-showcase` 配方骨架） | 已上线 |
| 活动落地页 | 发布会、限时活动的单屏转化页 | 规划中 |
| 作品集主页 | 设计师 / 摄影师的作品陈列 | 规划中 |

有想看的场景，欢迎在仓库提 issue。

## 搭建心法

六个案例拆开看，套路是一致的：

- **版块化思维**：页面 = 一串版块。`EvSection` 的眉题 + 标题 + 描述三件套统一了每个版块的开头节奏，版块之间的留白交给组件自己。
- **数据进数组**：文案、卡片、FAQ、定价方案全部收进 `<script setup>` 的数组，模板只留一个 `v-for`。改版就是改数据，不是改结构。
- **动效节制**：`EvHero` 的 `reveal` 入场、`EvFeatureGrid` 的 `stagger` 交错、至多一处 `EvCarousel` 或 `EvMarquee`——整页有两处动效记忆点就足够，多了就吵。
