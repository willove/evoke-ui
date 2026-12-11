# 快速开始

## 从 0.x 升级

1.0 起默认外观切换为 NG（紫灰画布 + 石墨主按钮 + 紫强调色），组件 API、props、事件与类名零改动，升级只涉及视觉。两件事要做：

1. **退回旧观感**：在 `<html>` 上加 `ev-old-theme` 类（暗色加 `ev-old-theme dark`）。类要写在 HTML 标签上而不是运行时挂载，避免首屏闪色：

```html
<html lang="zh-CN" class="ev-old-theme">
```

2. **`:root` 换肤**：如果用 `:root { --ev-color-primary: … }` 覆盖主题（旧版换肤法），要补上恢复块选择器才能在新旧两套观感下都生效：

```css
:root,
html.ev-old-theme {
  --ev-color-primary: #your-brand;
}
```

或改走 `EvConfigProvider` / `useThemeConfig`（内联样式注入，不受门控影响）。

## 安装

```bash
pnpm add @wil-works/evoke-ui
```

## 全量引入

```js
import { createApp } from 'vue'
import EvokeUI from '@wil-works/evoke-ui'
import '@wil-works/evoke-ui/styles'

const app = createApp(App)
app.use(EvokeUI) // 注册全部 Ew* 组件 + v-reveal 指令 + 主题初始化
```

## 按需引入

库为 ES Module 单入口，配合构建器 Tree-shaking 即为按需：

```js
import { EvButton, EvHero, EvSearchBox } from '@wil-works/evoke-ui'
import '@wil-works/evoke-ui/styles' // 样式聚合为单一产物，一次引入
```

## 组件一览

| 分类 | 组件 |
| --- | --- |
| 基础 | EvIcon · EvButton · EvIconButton · EvTag · EvBadge · EvKeycap · EvTabs · EvSwitch · EvAvatar · EvAvatarGroup |
| 布局 | EvSection · EvCard · EvHero · EvNavbar · EvFooter · EvContainer · EvConfigProvider |
| 站点区块 | EvSearchBox · EvIconGrid · EvFeatureGrid · EvPricingCard · EvFaq · EvQuote · EvStatistic · EvAlert · EvTimeline · EvComparisonTable · EvCta · EvNewsletter · EvLogoCloud · EvArticleCard · EvProfileCard |
| 媒体与交互 | EvVideo · EvAudio · EvCarousel · EvContactForm |
| 反馈与主题 | EvCodeBlock · EvThemeToggle |

## Composables 与指令

| API | 说明 |
| --- | --- |
| `useTheme()` | 明暗主题（isDark / setTheme / toggleTheme），驱动 `html.dark` 令牌重映射 |
| `useCopy()` | 剪贴板复制（copied 状态自动复位，带 execCommand 降级） |
| `v-reveal` | 滚动浮现指令，支持 `{ delay }` 交错入场 |
| `loadShowcaseIcons()` | 按需加载 900+ 展示图标（独立 chunk），加载后 EvIcon 可用 Remix 原生名渲染 |
| `registerIcons()` | 注册自定义图标 |

## 一个典型官网首页骨架

```vue
<template>
  <EvNavbar :items="nav" logo-text="cumubase" />
  <EvHero title="轻盈优雅的云端笔记" description="一句话讲清价值主张。">
    <template #actions>
      <EvButton pill size="large">立即下载</EvButton>
      <EvButton variant="outline" size="large">了解更多</EvButton>
    </template>
  </EvHero>
  <!-- 默认定宽居中（default 档）；仅出血大件（跑马灯/整宽图表/分屏滚动场景）才显式 width="full" -->
  <EvSection eyebrow="features" title="为什么选择我们">
    <EvFeatureGrid variant="cards" :items="features" />
  </EvSection>
  <EvFooter :columns="footerCols" copyright="© 2026 积云数合" />
</template>
```

::: tip 姊妹库推荐
做中后台管理系统？推荐同族的 [Evoke Business UI](https://evoke-business-ui.wil-works.com) —— 120+ 中后台组件与 32 种 Canvas 自绘图表，包名 [`@wil-works/evoke-business-ui`](https://www.npmjs.com/package/@wil-works/evoke-business-ui)。
:::
