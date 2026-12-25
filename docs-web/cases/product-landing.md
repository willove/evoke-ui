---
aside: false
---

# 案例：产品落地页

面向 SaaS 产品的标准落地页：一句话价值主张 + 主次动作的首屏、客户品牌墙、Bento 能力分区、三档定价、FAQ 与收口 CTA。本页案例 `ProductLandingCase.vue` 由 `evoke-ui` 配方 `product-landing@1.1.0` scaffold 生成，保留原骨架区块顺序与四态矩阵，并接入主题工作台实时换肤（主色、圆角、明暗统一由工作台底栏控制）。

**用到的组件**：[EvNavbar](/components/navbar) · [EvHero](/components/hero) · [EvTag](/components/tag) · [EvButton](/components/button) · [EvCard](/components/card) · [EvStatistic](/components/statistic) · [EvLogoCloud](/components/logo-cloud) · [EvSection](/components/section) · [EvBento](/components/bento) · [EvPricingCard](/components/pricing-card) · [EvFaq](/components/faq) · [EvCta](/components/cta) · [EvFooter](/components/footer)

<script setup>
import ThemeStudio from '../.vitepress/theme/ThemeStudio.vue'
</script>

<div class="theme-studio-doc">
  <ThemeStudio initial-view="product-landing" />
</div>

## 搭建要点

- **首屏只留一条主路径**：EvHero 左文右图，主操作「免费开始」是唯一强调按钮；徽章告诉访客「刚发布了什么」。
- **能力用 Bento 做节奏**：六个模块 1 号与 5 号跨两列，搭配 `primary / dark / soft` 色调形成主次。
- **定价只推一档**：三张 `EvPricingCard` 里只有「团队版」`featured`；FAQ 收尾消除疑虑，再用 `EvCta` 收口。
- **与工作台的分工（已声明 deviation）**：工作台版本去掉了骨架默认的 `EvThemeToggle`、按钮 `pill` 与 `EvHero reveal`，换色不重播淡入、圆角档位实时生效；组件包里的原始契约骨架不受影响。

## 配方信息

- 配方：`packages/evoke-ui/contracts/recipes/product-landing.json`（`product-landing@1.1.0`）
- 原始骨架：`packages/evoke-ui/contracts/skeletons/product-landing.vue`
- 工作台案例组件：`docs-web/.vitepress/theme/case-sites/ProductLandingCase.vue`（经 `plan → verify --plan → scaffold → verify --plan` 生成，`verify` 结果 `ok: true`、0 错误 0 警告）
- 数据形态：`brand / nav / hero / clients / features / plans / faqs / footer`
- 状态矩阵：`default / loading / empty / error`（可选 `initialState` 驱动：loading 保留区块顺序显示占位，empty 隐藏列表并提供「刷新内容」，error 提供「重新加载」）

## 与其他落地页的分工

- [企业官网](/cases/corporate)：展示型官网，区块更全（指标带、对比表、滚动叙事、团队卡）；
- **产品落地页（本页）**：最干净的配方起点，聚焦单一转化路径，适合复制改数据；
- [客户案例页](/cases/case-showcase)：用客户故事与量化结果建立信任，适合销售跟进场景。

## 预览链接

- 工作台全屏（预选本案例）：[打开](/cases/live/theme-studio?view=product-landing)
- 原生独立页面（含工作台适配）：[打开](/cases/live/product-landing)
