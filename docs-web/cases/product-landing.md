# 案例：产品落地页

面向 SaaS 产品的完整落地页：一句话价值主张 + 主次动作的首屏、客户品牌墙、Bento 能力分区、三档定价、FAQ 与收口 CTA。本页直接渲染 `evoke-ui` 配方 `product-landing@1.1.0` 的骨架源码，用来验证「配方骨架即页面起点」：结构顺序、容器宽度档、字号与配色都由组件与 `--ev-*` 令牌承担。

**用到的组件**：[EvNavbar](/components/navbar) · [EvHero](/components/hero) · [EvTag](/components/tag) · [EvButton](/components/button) · [EvCard](/components/card) · [EvStatistic](/components/statistic) · [EvLogoCloud](/components/logo-cloud) · [EvSection](/components/section) · [EvBento](/components/bento) · [EvPricingCard](/components/pricing-card) · [EvFaq](/components/faq) · [EvCta](/components/cta) · [EvFooter](/components/footer)

<script setup>
import CaseStage from '../.vitepress/theme/CaseStage.vue'
import ProductLandingSite from '../../packages/evoke-ui/contracts/skeletons/product-landing.vue'
</script>

<CaseStage url="www.cumubase.cn/product" live-url="/cases/live/product-landing">
  <ProductLandingSite />
</CaseStage>

## 搭建要点

- **首屏只留一条主路径**：EvHero 左文右图，主操作「免费开始」是全页唯一的强调按钮，次操作只做分流；徽章告诉访客「刚发布了什么」。
- **能力用 Bento 做节奏**：六个能力模块不是六张等大卡片，1 号与 5 号跨两列，搭配 `primary / dark / soft` 色调，让视线有停留点。
- **信任背书紧贴首屏**：EvLogoCloud 用文字品牌墙，轻量且不抢主图。
- **定价只推一档**：三张 EvPricingCard 里只有「团队版」`featured`，其余保持中性；FAQ 收尾消除购买疑虑，再用 EvCta 收口。
- **零像素宽度**：所有标准区块用 EvSection 的 `width` 档位；标题与主体共用同一个容器，页面不私写 `max-width`。

## 配方信息

- 配方：`packages/evoke-ui/contracts/recipes/product-landing.json`
- 骨架：`packages/evoke-ui/contracts/skeletons/product-landing.vue`
- 数据形态：`brand / nav / hero / clients / features / plans / faqs / footer`
- 状态矩阵：`default / loading / empty / error`（骨架通过可选 `initialState` 驱动：loading 保留区块顺序显示占位，empty 隐藏列表保留引导与「刷新内容」，error 保留页头页脚并提供「重新加载」）

## 与现有案例的分工

- [企业官网](/cases/corporate)：展示型官网，区块更全（指标带、对比表、滚动叙事）；
- **产品落地页（本页）**：聚焦单一转化路径，适合投放与产品发布；
- [客户案例页](/cases/case-showcase)：用客户故事与量化结果建立信任，适合销售跟进场景。

源码就在上方「查看源码」面板，拷贝后改 `plans`、`featureCards` 与 `faqs` 三个数组即可换成你的产品。
