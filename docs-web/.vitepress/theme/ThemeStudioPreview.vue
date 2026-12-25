<script setup>
/**
 * ThemeStudioPreview — Theme Studio 预览 iframe 的内部宿主
 * 运行在独立的 /cases/live/studio-preview 页面（独立 document）：
 *  - 主色/圆角令牌写在 iframe 自己的 :root 内联样式上
 *  - 明暗切换只切换 iframe 内的 html.dark，不写 localStorage、不影响外层文档站主题
 *  - 视图切换与主题更新通过同源 postMessage 实时下发，无需刷新 iframe
 */
import { defineAsyncComponent, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ObservabilityLanding from './case-sites/ObservabilityLanding.vue'
import StudioComponentGrid from './case-sites/StudioComponentGrid.vue'
import ChangelogPage from './case-sites/ChangelogPage.vue'
import PortfolioSite from './case-sites/PortfolioSite.vue'
import SaasSite from './case-sites/SaasSite.vue'
import EditorWorkspace from './case-sites/EditorWorkspace.vue'
import CorporateSite from './case-sites/CorporateSite.vue'
import BlogSite from './case-sites/BlogSite.vue'
import NotesSite from './case-sites/NotesSite.vue'
import AiFirstScreen from './case-sites/AiFirstScreen.vue'
import ProductLandingCase from './case-sites/ProductLandingCase.vue'
import CaseShowcaseCase from './case-sites/CaseShowcaseCase.vue'
import { applyStudioVarsToDocument, STUDIO_DEFAULT_THEME } from './studioTheme'
import { isStudioView } from './studioViews'

// 跨包重依赖只在用户切到对应视图时动态 import。
// 样式文件由 config.mts 的 studio-css-assets 插件以独立静态文件伺服，不经 Vite CSS 管线，
// 因此这里只用字符串路径在预览 iframe 的 document.head 里挂 <link>。
const businessCssUrl = '/studio-assets/evoke-business-ui.css'
const chatCssUrl = '/studio-assets/evoke-chat.css'
const chartsCssUrl = '/studio-assets/evoke-charts.css'

const hostApp = getCurrentInstance().appContext.app
let crossPackagesPromise = null

function loadStylesheetIntoIframe(href) {
  return new Promise((resolve) => {
    if (document.querySelector(`link[data-studio-css="${href}"]`)) {
      resolve()
      return
    }
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.studioCss = href
    link.onload = () => resolve()
    link.onerror = () => resolve()
    document.head.appendChild(link)
  })
}

function ensureCrossPackages() {
  if (!crossPackagesPromise) {
    crossPackagesPromise = Promise.all([
      Promise.all([
        loadStylesheetIntoIframe(businessCssUrl),
        loadStylesheetIntoIframe(chatCssUrl),
        loadStylesheetIntoIframe(chartsCssUrl),
      ]),
      import('@wil-works/evoke-business-ui'),
      import('@wil-works/evoke-chat'),
      import('@wil-works/evoke-charts'),
    ]).then(([, businessMod, chatMod, chartsMod]) => {
      hostApp.use(businessMod.default || businessMod)
      hostApp.use(chatMod.default || chatMod)
      hostApp.component('EbChart', chartsMod.EvChart)
      apply()
    })
  }
  return crossPackagesPromise
}

const DashboardSite = defineAsyncComponent(async () => {
  await ensureCrossPackages()
  return (await import('./case-sites/DashboardSite.vue')).default
})
const ChatAssistant = defineAsyncComponent(async () => {
  await ensureCrossPackages()
  return (await import('./case-sites/ChatAssistant.vue')).default
})

const view = ref('landing')
const theme = ref({ ...STUDIO_DEFAULT_THEME })
// 已访问视图集合：首次访问才挂载组件，之后用 v-show 切显隐，
// 既保证跨包异步组件只在需要时加载，又避免换肤重渲染导致 Chat 会话/看板筛选状态丢失
const visited = ref(new Set(['landing']))

// 切换视图后回到新页面顶部，避免沿用上一个视图的滚动位置
watch(view, (v) => {
  if (!visited.value.has(v)) visited.value = new Set([...visited.value, v])
  window.scrollTo({ top: 0 })
})

function apply() {
  applyStudioVarsToDocument(theme.value)
}

function onMessage(event) {
  if (event.origin !== window.location.origin) return
  const data = event.data
  if (!data || data.source !== 'ev-theme-studio' || data.type !== 'update') return
  const payload = data.payload || {}
  if (isStudioView(payload.view)) view.value = payload.view
  if (typeof payload.primary === 'string') theme.value = { ...theme.value, primary: payload.primary }
  if (typeof payload.radius === 'string') theme.value = { ...theme.value, radius: payload.radius }
  if (typeof payload.dark === 'boolean') theme.value = { ...theme.value, dark: payload.dark }
  apply()
}

onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  const initialView = params.get('view')
  if (isStudioView(initialView)) {
    view.value = initialView
    visited.value = new Set([initialView])
  }
  const initialPrimary = params.get('primary')
  const initialRadius = params.get('radius')
  const initialDark = params.get('dark')
  theme.value = {
    primary: initialPrimary || STUDIO_DEFAULT_THEME.primary,
    radius: initialRadius || STUDIO_DEFAULT_THEME.radius,
    dark: initialDark === '1' || initialDark === 'true',
  }
  apply()
  window.addEventListener('message', onMessage)
  if (window.parent !== window) {
    window.parent.postMessage({ source: 'ev-theme-studio', type: 'ready' }, window.location.origin)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
})
</script>

<template>
  <div class="tsp" :class="{ 'is-dark': theme.dark }">
    <ObservabilityLanding v-if="visited.has('landing')" v-show="view === 'landing'" />
    <StudioComponentGrid v-if="visited.has('components')" v-show="view === 'components'" />
    <ChangelogPage v-if="visited.has('changelog')" v-show="view === 'changelog'" />
    <PortfolioSite v-if="visited.has('portfolio')" v-show="view === 'portfolio'" />
    <SaasSite v-if="visited.has('saas')" v-show="view === 'saas'" />
    <!-- 异步组件外层必须套原生 div 承载 v-if/v-show：异步组件未解析时占位是注释节点，
         直接对 defineAsyncComponent 用 v-show 会漏写初始 display:none 导致隐藏失效 -->
    <div v-if="visited.has('dashboard')" v-show="view === 'dashboard'" class="tsp-async-slot">
      <DashboardSite />
    </div>
    <div v-if="visited.has('chat')" v-show="view === 'chat'" class="tsp-async-slot">
      <ChatAssistant />
    </div>
    <EditorWorkspace v-if="visited.has('editor')" v-show="view === 'editor'" />
    <CorporateSite v-if="visited.has('corporate')" v-show="view === 'corporate'" sticky />
    <BlogSite v-if="visited.has('blog')" v-show="view === 'blog'" sticky />
    <NotesSite v-if="visited.has('notes')" v-show="view === 'notes'" sticky />
    <AiFirstScreen v-if="visited.has('ai-landing')" v-show="view === 'ai-landing'" sticky />
    <ProductLandingCase v-if="visited.has('product-landing')" v-show="view === 'product-landing'" />
    <CaseShowcaseCase v-if="visited.has('case-showcase')" v-show="view === 'case-showcase'" />
  </div>
</template>

<style>
html,
body {
  margin: 0;
  background: var(--ev-bg-page);
}
.tsp {
  min-height: 100vh;
  background: var(--ev-bg-page);
}
</style>
