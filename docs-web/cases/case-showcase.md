# 案例：客户案例页

用真实客户故事、量化结果与客户引言建立信任的案例库页面：首屏说明价值、品牌墙建立覆盖面、精选案例卡片（首个 `featured` 为主案例）、三步交付路径、客户原话与收口预约。本页直接渲染 `evoke-ui` 配方 `case-showcase@1.1.0` 的骨架源码，用来验证案例页配方在真实数据下的版式与密度。

**用到的组件**：[EvNavbar](/components/navbar) · [EvTag](/components/tag) · [EvButton](/components/button) · [EvHero](/components/hero) · [EvLogoCloud](/components/logo-cloud) · [EvSection](/components/section) · [EvCard](/components/card) · [EvStatistic](/components/statistic) · [EvBento](/components/bento) · [EvQuote](/components/quote) · [EvCta](/components/cta) · [EvFooter](/components/footer)

<script setup>
import CaseStage from '../.vitepress/theme/CaseStage.vue'
import CaseShowcaseSite from '../../packages/evoke-ui/contracts/skeletons/case-showcase.vue'
</script>

<CaseStage url="www.cumubase.cn/customers" live-url="/cases/live/case-showcase">
  <CaseShowcaseSite />
</CaseStage>

## 搭建要点

- **首个案例承担主案例**：第一张 EvCard 用 `featured` 强调，其余两张保持普通形态，避免三张等大卡片没有主次。
- **每个案例只说一个结果**：标题写「栖云智造：产线数据从隔夜报表到分钟级预警」，卡片内用两枚 EvStatistic 给可核对数字（18min / 4h→18min），不堆指标。
- **交付路径用 Bento 三步**：三步分别跨列或带色调，和上方案例网格拉开节奏；文案写「客户要做什么」而不是功能名。
- **引言带姓名与角色**：EvQuote 带 `sticker` 强调，署名写清公司与岗位，不匿名。
- **CTA 与落地页同源**：主按钮仍是「免费开始」，次按钮「预约演示」，全页只有一个强调主按钮。

## 配方信息

- 配方：`packages/evoke-ui/contracts/recipes/case-showcase.json`
- 骨架：`packages/evoke-ui/contracts/skeletons/case-showcase.vue`
- 数据形态：`brand / nav / hero / clients / cases / deliverySteps / testimonial / footer`
- 状态矩阵：`default / loading / empty / error`（骨架通过可选 `initialState` 驱动：loading 保留区块顺序显示占位，empty 隐藏案例列表保留引导与「刷新内容」，error 保留页头页脚并提供「重新加载」）

## 怎么验证

1. 缩小浏览器到 760px 以下，观察案例卡片从两列自动回落为单列，指标区仍保持两列；
2. 切换暗色主题，卡片、文字与标签颜色应全部跟随 `--ev-*` 令牌；
3. 点卡片查看 hover 反馈；打开「查看源码」对照 `cases` 与 `deliverySteps` 两个数据数组。
