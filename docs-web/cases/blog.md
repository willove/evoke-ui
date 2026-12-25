---
aside: false
---

# 案例：个人博客

内容站的结构比官网更简单：一栏文章流 + 一点关于作者的信息，剩下的交给排版。本案例「山月札记」演示分类与关键词筛选、长文阅读、热榜与订阅如何拼成完整博客首页，已统一接入主题工作台实时换肤。

**用到的组件**：[EvNavbar](/components/navbar) · [EvTabs](/components/tabs) · [EvInput](/components/input) · [EvArticleCard](/components/article-card) · [EvSection](/components/section) · [EvCarousel](/components/carousel) · [EvQuote](/components/quote) · [EvProfileCard](/components/profile-card) · [EvTimeline](/components/timeline) · [EvNewsletter](/components/newsletter) · [EvModal](/components/modal) · [EvFooter](/components/footer)

<script setup>
import ThemeStudio from '../.vitepress/theme/ThemeStudio.vue'
</script>

<div class="theme-studio-doc">
  <ThemeStudio initial-view="blog" />
</div>

## 搭建要点

- **博客不需要大 Hero**：一句 motto + 一句更新频率，比首屏大图更符合内容站的气质。`EvSection` 的 `gap="0"` 让标题区与文章流贴在一起。
- **筛选 = `EvTabs` + 搜索框 + `computed`**：Tab 切分类，顶栏搜索图标展开关键词输入框，列表交给 `computed` 过滤；空结果给出「清空筛选」出口。
- **`EvArticleCard` 整卡可点**：点击打开 `EvModal` 阅读摘要与标签，不用 `href="#"` 占位链接。
- **热榜手动切换**：`EvQuote` 塞进 `EvCarousel`，去掉自动轮播定时器，读者自己翻、截图也不会抖动。
- **主题交给工作台**：去掉导航里的 `EvThemeToggle`，明暗与圆角统一由工作台底栏驱动。

## 关键代码

分类与关键词两个条件放进同一个 `computed`：

```vue
<script setup>
import { ref, computed } from 'vue'

const categories = ['全部', '前端', '设计', '随想']
const active = ref('全部')
const keyword = ref('')

const filtered = computed(() => {
  const q = keyword.value.trim()
  return posts.filter((p) => {
    const byCategory = active.value === '全部' || p.category === active.value
    const byKeyword = !q || `${p.title} ${p.excerpt}`.includes(q)
    return byCategory && byKeyword
  })
})
</script>

<template>
  <EvTabs v-model="active" :items="categories.map((c) => ({ label: c, value: c }))" />
  <EvArticleCard
    v-for="p in filtered"
    :key="p.title"
    tag="a"
    :href="`#post-${p.date}`"
    :title="p.title"
    :excerpt="p.excerpt"
    :icon="p.icon"
    @click.prevent="openPost(p)"
  />
</template>
```

热榜幻灯内容交给作用域插槽（不传 `autoplay`）：

```vue
<EvCarousel :items="hot">
  <template #item="{ item }">
    <EvQuote :quote="item.quote" :author="item.author" :role="item.role" />
  </template>
</EvCarousel>
```

## 源码与预览

- 完整页面组件：`docs-web/.vitepress/theme/case-sites/BlogSite.vue`
- 工作台全屏（预选本案例）：[打开](/cases/live/theme-studio?view=blog)
- 原生独立页面（跟随文档站明暗）：[打开](/cases/live/blog)
