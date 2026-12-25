---
aside: false
---

# 案例：客户案例页

用真实客户故事、量化结果与客户引言建立信任的案例库页面：首屏说明价值、品牌墙建立覆盖面、精选案例卡片（首个 `featured` 为主案例）、三步交付路径、客户原话与收口预约。本页案例 `CaseShowcaseCase.vue` 由 `case-showcase@1.1.0` 配方 scaffold 生成，保留原骨架结构并接入主题工作台实时换肤。

**用到的组件**：[EvNavbar](/components/navbar) · [EvTag](/components/tag) · [EvButton](/components/button) · [EvHero](/components/hero) · [EvLogoCloud](/components/logo-cloud) · [EvSection](/components/section) · [EvCard](/components/card) · [EvStatistic](/components/statistic) · [EvBento](/components/bento) · [EvQuote](/components/quote) · [EvCta](/components/cta) · [EvFooter](/components/footer)

<script setup>
import ThemeStudio from '../.vitepress/theme/ThemeStudio.vue'
</script>

<div class="theme-studio-doc">
  <ThemeStudio initial-view="case-showcase" />
</div>

## 搭建要点

- **首个案例承担主案例**：第一张 `EvCard` 用 `featured` 强调，其余保持普通形态，避免等大卡片没有主次。
- **每个案例只说一个结果**：标题写具体业务改变，卡片内用两枚 `EvStatistic` 给可核对数字（如 18min / 4h→18min），不堆指标。
- **交付路径用 Bento 三步**：文案写「客户要做什么」而不是功能名，和上方案例网格拉开节奏。
- **引言带姓名与角色**：`EvQuote` 带 `sticker` 强调，署名写清公司与岗位。
- **与工作台的分工（已声明 deviation）**：去掉骨架默认的 `EvThemeToggle`、`pill` 与 `reveal`，导航与页脚链接全部指向本页真实锚点；主色、圆角、明暗由工作台底栏统一驱动。

## 配方信息

- 配方：`packages/evoke-ui/contracts/recipes/case-showcase.json`（`case-showcase@1.1.0`）
- 原始骨架：`packages/evoke-ui/contracts/skeletons/case-showcase.vue`
- 工作台案例组件：`docs-web/.vitepress/theme/case-sites/CaseShowcaseCase.vue`（scaffold 后经 `verify --plan` 通过，`ok: true`、0 错误 0 警告）
- 数据形态：`brand / nav / hero / clients / cases / deliverySteps / testimonial / footer`
- 状态矩阵：`default / loading / empty / error`（`initialState` 驱动方式与 `product-landing` 一致）

## 预览链接

- 工作台全屏（预选本案例）：[打开](/cases/live/theme-studio?view=case-showcase)
- 原生独立页面（含工作台适配）：[打开](/cases/live/case-showcase)
