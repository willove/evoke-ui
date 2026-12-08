<template>
  <div class="bd-layout" :class="{ 'bd-layout--home': isHome }">
    <!-- 示例子站点（/examples/live/*）：微型顶栏 + 全屏舞台，脱离文档站框架 -->
    <template v-if="isExampleLive">
      <ExampleLiveBar :current="liveCurrent" />
      <main class="example-live__stage">
        <Content />
      </main>
    </template>

    <template v-else>
    <!-- 顶栏 -->
    <!-- 顶部开发中警示横幅：随页面滚动滚走，顶栏保持吸顶 -->
    <div class="bd-devwarn">
      项目正在快速迭代中，API 与视觉细节可能随版本调整，<strong>请勿用于生产环境</strong>。
    </div>

    <header class="bd-header">
      <div class="bd-header__inner">
        <a class="bd-logo" :href="withBase('/')" @click.prevent="go('/')">
          <span class="bd-logo__name">Evoke Business UI</span>
          <span class="bd-logo__version">{{ version }}</span>
        </a>

        <nav class="bd-nav">
          <template v-for="item in navItems" :key="item.key">
            <div v-if="item.children" class="bd-nav__group">
              <button type="button" class="bd-nav__item bd-nav__trigger">
                <Icon :name="item.icon" :size="14" class="bd-nav__icon" />
                <span>{{ item.label }}</span>
                <Icon name="chevron-down" :size="13" class="bd-nav__caret" />
              </button>
              <div class="bd-nav__panel">
                <a
                  v-for="c in item.children"
                  :key="c.path"
                  class="bd-nav__panel-item"
                  :href="c.path"
                  target="_blank"
                  rel="noopener"
                >
                  <Icon name="external-link" :size="13" class="bd-nav__panel-icon" />
                  {{ c.label }}
                </a>
              </div>
            </div>
            <a
              v-else
              :class="['bd-nav__item', { 'is-active': item.active }]"
              :href="item.external ? item.path : withBase(item.path)"
              :target="item.external ? '_blank' : undefined"
              :rel="item.external ? 'noopener' : undefined"
              @click="onNavClick(item, $event)"
            >
              <Icon :name="item.icon" :size="14" class="bd-nav__icon" />
              <span>{{ item.label }}</span>
            </a>
          </template>
        </nav>

        <div class="bd-header__right">
          <button class="bd-header__btn bd-header__menu-btn" type="button" aria-label="菜单" @click="mobileOpen = !mobileOpen">
            <Icon :name="mobileOpen ? 'close' : 'menu'" :size="16" />
          </button>
          <div class="bd-search">
            <Icon name="search" :size="14" class="bd-search__icon" />
            <input
              v-model="keyword"
              class="bd-search__input"
              type="text"
              placeholder="搜索组件..."
              autocomplete="off"
              @focus="searchOpen = true"
              @blur="onSearchBlur"
              @keydown.esc="searchOpen = false"
            >
            <transition name="bd-pop">
              <ul v-if="searchOpen && keyword && results.length" class="bd-search__results">
                <li v-for="r in results" :key="r.path">
                  <button type="button" class="bd-search__result" @mousedown.prevent="go(r.path); keyword = ''">
                    <span class="bd-search__result-name">{{ r.name }}</span>
                    <span class="bd-search__result-zh">{{ r.zh }} · {{ r.category }}</span>
                  </button>
                </li>
              </ul>
            </transition>
          </div>
          <a
            class="bd-header__btn bd-header__download"
            href="https://www.npmjs.com/package/@wil-works/evoke-business-ui"
            target="_blank"
            rel="noopener"
            aria-label="在 npm 上查看"
            title="在 npm 上查看"
          >
            <!-- npm 标（Remix Logos/npmjs-line）：下载箭头与「跳到包页」语义不符 -->
            <Icon name="npmjs" :size="16" />
          </a>
          <!-- NG 入口：链接到按 NG 外观构建的另一套站点上的同一页；在 NG 站点上反色，点了回到默认站点的同一页。
               两套站点部署在同一域名，带 target 才不会被 VitePress 的路由当成站内链接拦成单页跳转（页面壳不换，外观也就不换） -->
          <a
            class="bd-header__ng"
            :class="{ 'is-on': isNgSite }"
            :href="ngHref"
            target="_self"
            :aria-label="isNgSite ? '回到默认外观的文档站' : '打开 NG 外观的文档站'"
            :title="isNgSite ? '回到默认外观的文档站' : '打开 NG 外观的文档站'"
          >NG</a>
          <button class="bd-header__btn" type="button" :aria-label="isDark ? '切换到浅色' : '切换到深色'" @click="toggleDark">
            <Icon :name="isDark ? 'sun' : 'moon'" :size="16" />
          </button>
        </div>
      </div>
    </header>

    <!-- 移动端遮罩 -->
    <div v-if="mobileOpen" class="bd-sidebar-mask" @click="mobileOpen = false" />

    <!-- 主体 -->
    <div class="bd-body">
      <!-- 侧栏：窄屏抽屉承载主导航（首页也要能打开），非首页再追加目录 -->
      <aside class="bd-sidebar" :class="[{ 'is-open': mobileOpen }, { 'is-home': isHome }]">
        <input v-if="!isHome && !isGuide && !isChart && !isChat && !isExamples && !isMobileDocs" v-model="filter" class="bd-sidebar__filter" type="text" placeholder="筛选组件" autocomplete="off">
        <nav class="bd-sidebar__nav">
          <div class="bd-sidebar__group bd-sidebar__group--nav">
            <div class="bd-sidebar__group-title">导航</div>
            <a
              v-for="item in mobileNavItems"
              :key="item.path"
              :class="['bd-sidebar__link', { 'is-active': item.active }]"
              :href="item.external ? item.path : withBase(item.path)"
              :target="item.external ? '_blank' : undefined"
              :rel="item.external ? 'noopener' : undefined"
              @click="onMobileNav(item, $event)"
            >{{ item.label }}</a>
          </div>
          <template v-if="!isHome">
          <div v-for="cat in sidebarGroups" :key="cat.key" class="bd-sidebar__group">
            <div class="bd-sidebar__group-title">{{ cat.name }}</div>
            <a
              v-for="item in cat.components"
              :key="item.path"
              :class="['bd-sidebar__link', { 'is-active': isActive(item.path) }]"
              :href="withBase(item.path)"
              @click.prevent="go(item.path); mobileOpen = false"
            >{{ item.label }}<span v-if="item.suffix" class="bd-sidebar__link-en">{{ item.suffix }}</span></a>
          </div>
          <div v-if="!sidebarGroups.length" class="bd-sidebar__empty">{{ isGuide ? '无指南页面' : '无匹配组件' }}</div>
          </template>
        </nav>
      </aside>

      <!-- 内容 -->
      <main class="bd-content" :class="{ 'is-home': isHome }">
        <article v-if="!isHome" class="bd-doc">
          <PlatformCompat />
          <Content />
        </article>
        <Content v-else />
      </main>
    </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter, useData, withBase, Content } from 'vitepress'
import Icon from './Icon.vue'
import ExampleLiveBar from './ExampleLiveBar.vue'
import PlatformCompat from './PlatformCompat.vue'
import { CATEGORIES, ALL_COMPONENTS, BRAND, GUIDE_NAV, CHART_NAV, ALL_CHART_PAGES, CHAT_NAV, ALL_CHAT_PAGES, EXAMPLES_NAV, ALL_EXAMPLES, MOBILE_NAV, ALL_MOBILE_PAGES } from './meta.js'

const route = useRoute()
const router = useRouter()
const { site } = useData()
const components = { Content }

const version = BRAND.version
const isDark = ref(false)
const mobileOpen = ref(false)
const keyword = ref('')
const searchOpen = ref(true)
const filter = ref('')

/**
 * VitePress 的 route.path 带着站点前缀（NG 站点挂在 /ng/ 下），浏览器里还带 .html。
 * 这里换成不带前缀、不带 .html 的页面路径，页面判断与跨站链接都按它来。
 */
const pagePath = computed(() => {
  const base = site.value.base
  let path = route.path
  if (base !== '/' && (path === base.slice(0, -1) || path.startsWith(base))) path = `/${path.slice(base.length)}`
  return path.replace(/\.html$/, '').replace(/(^|\/)index$/, '$1') || '/'
})

/**
 * NG 入口是另一套按 NG 外观构建的站点（挂在 /ng/ 下），不是本页的开关：
 * 顶栏徽标指向那一套上的同一页，在 NG 站点上再点一次回到默认站点的同一页。
 * 地址参数 ?ng=1 只管默认站点上的单页预览（分享链接与回归截图），不在这里处理。
 */
const isNgSite = computed(() => Boolean(site.value.themeConfig?.ngSite))
const ngEntry = computed(() => site.value.themeConfig?.ngEntry ?? '/ng')
const ngHref = computed(() => ngEntry.value + pagePath.value)

const isHome = computed(() => pagePath.value === '/')
const isGuide = computed(() => pagePath.value.startsWith('/guide'))
const isChart = computed(() => pagePath.value.startsWith('/chart'))
const isMobileDocs = computed(() => pagePath.value.startsWith('/mobile'))
const isChat = computed(() => pagePath.value.startsWith('/chat'))
const isExamples = computed(() => pagePath.value.startsWith('/examples') && !pagePath.value.startsWith('/examples/live/'))
const isExampleLive = computed(() => pagePath.value.startsWith('/examples/live/'))
const liveCurrent = computed(() => pagePath.value.match(/\/examples\/live\/([^/.]+)/)?.[1] ?? '')

/** 侧栏分组：指南区显示指南导航，图表区显示图表章节，示例区显示示例目录，组件区显示组件目录（中文主文本 + 英文后缀） */
const sidebarGroups = computed(() => {
  if (isGuide.value) {
    return GUIDE_NAV.map((cat) => ({
      ...cat,
      components: cat.components.map((c) => ({ ...c, label: c.name, suffix: '' })),
    }))
  }
  if (isChart.value) {
    return CHART_NAV.map((cat) => ({
      ...cat,
      components: cat.components.map((c) => ({ ...c, label: c.name, suffix: c.zh })),
    }))
  }
  if (isChat.value) {
    return CHAT_NAV.map((cat) => ({
      ...cat,
      components: cat.components.map((c) => ({ ...c, label: c.zh, suffix: c.name })),
    }))
  }
  if (isExamples.value) {
    return EXAMPLES_NAV.map((cat) => ({
      ...cat,
      components: cat.components.map((c) => ({ ...c, label: c.name, suffix: '' })),
    }))
  }
  if (isMobileDocs.value) {
    return MOBILE_NAV.map((cat) => ({
      ...cat,
      components: cat.components.map((c) => ({ ...c, label: c.name, suffix: c.zh })),
    }))
  }
  const q = filter.value.trim().toLowerCase()
  const cats = !q
    ? CATEGORIES
    : CATEGORIES.map((cat) => ({
        ...cat,
        components: cat.components.filter(
          (c) => c.name.toLowerCase().includes(q) || c.zh.includes(q),
        ),
      })).filter((cat) => cat.components.length)
  return cats.map((cat) => ({
    ...cat,
    components: cat.components.map((c) => ({ ...c, label: c.zh, suffix: c.name })),
  }))
})

const navItems = computed(() => [
  { key: 'home', label: '首页', icon: 'home', path: '/', active: isHome.value },
  { key: 'guide', label: '指南', icon: 'book', path: '/guide/getting-started', active: isGuide.value },
  { key: 'components', label: '组件', icon: 'box', path: '/components/overview', active: pagePath.value.startsWith('/components') },
  { key: 'chat', label: 'AI 对话', icon: 'chat', path: '/chat/chatbot', active: isChat.value },
  { key: 'charts', label: '图表', icon: 'chart', path: '/chart', active: isChart.value },
  { key: 'mobile', label: '移动端', icon: 'smartphone', path: '/mobile/', active: isMobileDocs.value },
  { key: 'examples', label: '示例', icon: 'play', path: '/examples/', active: isExamples.value },
  {
    key: 'family',
    label: '官方库',
    icon: 'globe',
    children: [
      { label: '官网级 UI 框架 · Evoke UI', path: 'https://evoke-ui.wil-works.com' },
      { label: '图表库 · Evoke Charts', path: 'https://evoke-charts.wil-works.com' },
    ],
  },
])

const results = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return []
  const pool = [...ALL_COMPONENTS, ...ALL_CHART_PAGES, ...ALL_CHAT_PAGES, ...ALL_EXAMPLES, ...ALL_MOBILE_PAGES]
  return pool.filter(
    (c) => c.name.toLowerCase().includes(q) || c.zh.includes(q) || c.category.includes(q),
  ).slice(0, 8)
})

function isActive(path) {
  return pagePath.value === path.replace(/\/$/, '') || pagePath.value === path
}

function onNavClick(item, event) {
  if (item.external) return // 外链：放行原生跳转（新窗口打开）
  event.preventDefault()
  go(item.path)
}

// 抽屉内的扁平主导航：官方库子项拍平为外链
const mobileNavItems = computed(() =>
  navItems.value.flatMap((item) =>
    item.children
      ? item.children.map((c) => ({ label: c.label, path: c.path, external: true }))
      : [{ label: item.label, path: item.path, active: item.active }],
  ),
)

function onMobileNav(item, event) {
  if (item.external) return // 外链：放行原生跳转（新窗口打开）
  event.preventDefault()
  go(item.path)
  mobileOpen.value = false
}

/** 站内跳转一律带上站点前缀（NG 站点挂在 /ng/ 下，裸路径会跳回默认站点） */
function go(path) {
  router.go(withBase(path))
}

function toggleDark() {
  isDark.value = !isDark.value
  applyDark(isDark.value)
  try {
    localStorage.setItem('bd-dark', isDark.value ? '1' : '0')
  } catch {
    /* 隐私模式静默 */
  }
}

function applyDark(dark) {
  document.documentElement.classList.toggle('dark', dark)
}

function onSearchBlur() {
  // 延迟以允许 mousedown 选中结果
  setTimeout(() => {
    searchOpen.value = false
  }, 150)
}

// 警示横幅高度回写：37px 仅为单行初始值，窄屏换行/字号缩放时按实测高度更新
// --bd-devwarn-h，顶栏（.bd-header）与 --bd-top 随之偏移，不被定高截断
let devwarnResize = null
function syncDevwarnHeight() {
  devwarnResize?.disconnect()
  devwarnResize = null
  const banner = document.querySelector('.bd-devwarn')
  if (!banner || typeof ResizeObserver === 'undefined') return
  const apply = () => {
    document.documentElement.style.setProperty('--bd-devwarn-h', `${banner.offsetHeight}px`)
  }
  apply()
  devwarnResize = new ResizeObserver(apply)
  devwarnResize.observe(banner)
}

onMounted(() => {
  try {
    const stored = localStorage.getItem('bd-dark')
    // 无记忆时保留 VitePress 引导脚本按系统偏好定下的 class，不强行拉回浅色
    if (stored === '1' || stored === '0') applyDark(stored === '1')
  } catch {
    /* 隐私模式静默 */
  }
  // 图标状态以实际 class 为准（含系统偏好与外部脚本）
  isDark.value = document.documentElement.classList.contains('dark')
  syncDevwarnHeight()
  // 示例子站点（/examples/live/*）无横幅，路由切回文档页时重新挂接测量
  watch(isExampleLive, () => nextTick(syncDevwarnHeight))
  // 代码块复制（自定义主题无默认主题的 copy 处理器，事件委托覆盖所有路由）
  document.addEventListener('click', onDelegatedClick)
})

onBeforeUnmount(() => {
  devwarnResize?.disconnect()
  document.removeEventListener('click', onDelegatedClick)
})

function onDelegatedClick(e) {
  const btn = e.target.closest('button.copy')
  if (!btn) return
  const pre = btn.parentElement?.querySelector('pre')
  const text = pre?.textContent ?? ''
  navigator.clipboard
    .writeText(text)
    .then(() => {
      btn.classList.add('copied')
      setTimeout(() => btn.classList.remove('copied'), 1500)
    })
    .catch(() => {
      /* 剪贴板不可用静默 */
    })
}
</script>
