<template>
  <div
    class="agent-runtime"
    :data-recipe="recipeId"
    :data-state="state"
    :data-theme="theme"
    :data-chart-type="chartType"
    :data-retry-count="retryCount"
  >
    <component :is="skeleton" v-if="skeleton" v-bind="skeletonProps" @retry="retryCount += 1" />
    <div v-else class="agent-runtime__missing" role="alert">
      <h1>未知配方：{{ recipeId || '（未提供）' }}</h1>
      <p>URL 协议：/?recipe=&lt;id&gt;&amp;state=&lt;state&gt;&amp;theme=&lt;light|dark&gt;</p>
      <ul>
        <li v-for="id in skeletonIds" :key="id">
          <a :href="`/?recipe=${id}&state=default&theme=light`">{{ id }}</a>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { parseHarnessQuery, resolveChartTypeOverride, resolveSkeletonProps } from './harness.js'
import { skeletonIds, skeletonMap } from './skeletons.js'
import { chartFixtures } from './chart-fixtures.js'

const { recipeId, state, theme, chartType = '' } = parseHarnessQuery(window.location.search)
const skeleton = skeletonMap[recipeId] || null
// 图表配方由 harness 提供固定数据夹具；配方契约与发布包不携带测试数据
const fixtureProps = chartFixtures[recipeId] || {}
const skeletonProps = skeleton
  ? { ...fixtureProps, ...resolveChartTypeOverride(skeleton, chartType), ...resolveSkeletonProps(skeleton, state) }
  : {}

// retry 事件计数暴露为 DOM 属性，供运行时验收确认错误态重试真的触发
const retryCount = ref(0)

// 主题通过 html.dark + data-theme 固定，与组件库暗色令牌一致；不读 localStorage / 系统偏好
document.documentElement.dataset.theme = theme
document.documentElement.classList.toggle('dark', theme === 'dark')
document.documentElement.style.colorScheme = theme
document.documentElement.dataset.harnessRecipe = recipeId
document.documentElement.dataset.harnessState = state

onMounted(async () => {
  await nextTick()
  // 两帧后再标记 ready：给图表首帧与布局收敛留出时间；断言本身仍会轮询等待
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const root = document.getElementById('app')
      if (root) root.dataset.ready = 'true'
    })
  })
})
</script>

<style scoped>
.agent-runtime__missing {
  max-width: 720px;
  margin: 48px auto;
  padding: 24px;
  color: var(--eb-text);
  font-size: 14px;
}
.agent-runtime__missing h1 {
  margin: 0 0 12px;
  font-size: 18px;
}
.agent-runtime__missing ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 0;
  list-style: none;
}
</style>
