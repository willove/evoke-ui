<script setup>
import { computed, ref } from 'vue'
import { useRouter, useData, withBase } from 'vitepress'
import CompArt from '../.vitepress/theme/CompArt.vue'
import { pageHref } from '../.vitepress/theme/pageHref.js'
import { CATEGORIES, countComponents, MOBILE_COMPONENT_COUNT } from '../.vitepress/theme/meta.js'

const router = useRouter()
const { site } = useData()
const keyword = ref('')

/** 1.0 新增的组合组件只在正式主站出页，旧版存档站不列 */
const listed = computed(() =>
  site.value.themeConfig?.oldSite ? CATEGORIES.filter((cat) => !cat.mainOnly) : CATEGORIES,
)

const groups = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return listed.value
  return listed.value.map((cat) => ({
    ...cat,
    components: cat.components.filter(
      (c) => c.name.toLowerCase().includes(q) || c.zh.toLowerCase().includes(q),
    ),
  })).filter((cat) => cat.components.length)
})

/** 组件数只数组件条目（总览页与工具页不算），与首页、README 用同一个口径 */
const total = computed(() => countComponents(listed.value))
const sectionNames = computed(() =>
  listed.value
    .filter((cat) => cat.key !== 'overview' && cat.key !== 'utils')
    .map((cat) => `「${cat.name}」`)
    .join('、'),
)

/** 站内单页跳转带上站点前缀（旧版存档站挂在 /old/ 下，裸路径会跳回正式主站） */
function go(path) {
  router.go(withBase(path))
}
</script>

# 组件总览

Evoke Business UI 目前提供 **{{ total }} 个组件**，按{{ sectionNames }}分区组织，全部组件遵循同一套命名与 v-model 约定。

其中 **{{ MOBILE_COMPONENT_COUNT }} 个移动端专属组件**（NavBar 页头、PullRefresh 下拉刷新、LoadMore 加载更多、ActionSheet 动作面板、Tabbar 底部标签栏）独立收录在[移动端板块 · 移动端组件](/mobile/)分区，不与通用组件混排；各组件文档页顶部的电脑 / 手机图标标注其平台兼容档位（双端兼容 / 仅桌面 / 移动端专属）。

<div class="ov-search">
  <input v-model="keyword" class="ov-search__input" type="text" placeholder="搜索组件，如：table / 筛选 / 日期" autocomplete="off">
</div>

<template v-for="cat in groups" :key="cat.key">
<div class="ov-group">
  <h2 class="ov-group__title">{{ cat.name }}<span class="ov-group__count">{{ cat.components.length }}</span></h2>
  <div class="ov-grid">
    <a
      v-for="c in cat.components"
      :key="c.path"
      class="ov-card"
      :href="pageHref(c.path)"
      @click.prevent="go(c.path)"
    >
      <span class="ov-card__head">{{ c.name }}<i v-if="c.zh" class="ov-card__zh">{{ c.zh }}</i></span>
      <span class="ov-card__art"><CompArt :name="c.name" /></span>
    </a>
  </div>
</div>
</template>

<div v-if="!groups.length" class="ov-empty">没有匹配「{{ keyword }}」的组件</div>

## 没找到想要的组件？

- 整页结构可以从应用框架、表格页这类成套的组件搭起；
- 也可以直接参考[全屏示例中心](/examples/live/dashboard)，很多场景可以用现有组件组合出来。
