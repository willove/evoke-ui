---
aside: false
---

# 案例：企业官网

企业官网是 Evoke UI 最典型的场景：首屏讲清价值，中段给出证据（品牌墙、特性、指标），下半段完成转化（定价、对比、FAQ、CTA）。本案例以「积云数合」为演示品牌，已统一接入主题工作台——底部主色、圆角与明暗开关实时作用于画布，右上角 `全屏打开` 可独立查看。

**用到的组件**：[EvAlert](/components/alert) · [EvNavbar](/components/navbar) · [EvHero](/components/hero) · [EvLogoCloud](/components/logo-cloud) · [EvSection](/components/section) · [EvBento](/components/bento) · [EvScrollScene](/components/scroll-scene) · [EvStatistic](/components/statistic) · [EvCard](/components/card) · [EvPricingCard](/components/pricing-card) · [EvComparisonTable](/components/comparison-table) · [EvFaq](/components/faq) · [EvQuote](/components/quote) · [EvCta](/components/cta) · [EvFooter](/components/footer)

<script setup>
import ThemeStudio from '../.vitepress/theme/ThemeStudio.vue'
</script>

<div class="theme-studio-doc">
  <ThemeStudio initial-view="corporate" />
</div>

## 搭建要点

- **公告条放在导航之上**：`EvAlert` 去圆角贴顶（`border-radius:0`），发布新产品、限时活动时用它承载。
- **首屏只做两件事**：一句话价值主张 + 一个主按钮。徽章（`#badge` 插槽）引流到更新说明，右栏（`#aside` 插槽）放一张产品示意卡。
- **信任背书紧贴首屏**：`EvLogoCloud` 用文字型品牌墙即可，随后用 `EvBento` 一大几小的非对称分区讲能力。
- **指标带与滚动叙事做节奏**：`case-band` 里四枚 `EvStatistic` 静态直出（不开 `animated` 数字滚动，避免截图与换肤瞬间读到中间值）；中段 `EvScrollScene` 用滚动进度画折线。
- **主题只由工作台管**：导航内不再放 `EvThemeToggle`（它会写共享 localStorage），按钮不锁 `pill`，圆角档位由底栏统一控制。

## 关键代码

首屏骨架：导航、Hero 与右栏示意卡（不含独立主题开关，不写死圆角）：

```vue
<EvNavbar :items="nav" :sticky="sticky" logo-text="积云数合">
  <template #actions>
    <EvButton size="small" variant="soft" href="#pricing">登录</EvButton>
    <EvButton size="small" icon-right="arrow-right" href="#pricing">免费试用</EvButton>
  </template>
</EvNavbar>

<EvHero title="让数据安静地工作" description="…">
  <template #actions>
    <EvButton size="large" icon-right="arrow-right" href="#pricing">免费试用</EvButton>
    <EvButton size="large" variant="outline" href="#features">了解产品</EvButton>
  </template>
  <template #aside>
    <!-- 一张 EvCard 画「产品截图」：标题 + 迷你柱状 + 两枚指标 -->
  </template>
</EvHero>
```

定价区直接把方案数据 `v-bind` 给卡片，文案与结构分离：

```vue
<EvPricingCard v-for="p in plans" :key="p.title" v-bind="p" />
```

## 源码与预览

- 完整页面组件：`docs-web/.vitepress/theme/case-sites/CorporateSite.vue`
- 工作台全屏（预选本案例）：[打开](/cases/live/theme-studio?view=corporate)
- 原生独立页面（跟随文档站明暗）：[打开](/cases/live/corporate)
