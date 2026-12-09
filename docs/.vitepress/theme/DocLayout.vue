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
    <!-- 旧版存档提示条：只在旧版存档站出现，链接直接切回正式主站的同一页（正式主站不再有任何横幅）。
         带 target="_self" 与顶栏按钮同理：两份产物各自独立，不能让路由当成单页跳转 -->
    <div v-if="isOldSite" class="bd-devwarn">
      <span>当前为 v0.x 旧版外观存档 · <a :href="peerHref" target="_self">切回 v1.0 正式版</a></span>
    </div>

    <header class="bd-header">
      <div class="bd-header__inner">
        <a class="bd-logo" :href="pageHref('/')" @click.prevent="go('/')">
          <span v-if="isModernSite" class="bd-logo__mark" aria-hidden="true">E</span>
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
              :href="item.external ? item.path : pageHref(item.path)"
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
              ref="searchInputRef"
              v-model="keyword"
              class="bd-search__input"
              type="text"
              placeholder="搜索组件..."
              autocomplete="off"
              @focus="searchOpen = true"
              @blur="onSearchBlur"
              @keydown.down.prevent="moveSearch(1)"
              @keydown.up.prevent="moveSearch(-1)"
              @keydown.enter.prevent="confirmSearch"
              @keydown.esc="closeSearch"
            >
            <kbd v-if="isModernSite && !keyword" class="bd-search__kbd" aria-hidden="true">⌘K</kbd>
            <transition name="bd-pop">
              <ul v-if="searchOpen && keyword && results.length" class="bd-search__results">
                <li v-for="(r, idx) in results" :key="r.path">
                  <button
                    type="button"
                    class="bd-search__result"
                    :class="{ 'is-selected': idx === activeResultIdx }"
                    @mouseenter="activeResultIdx = idx"
                    @mousedown.prevent="selectSearchResult(r)"
                  >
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
          <!-- 版本入口：按钮文案写对端站点的名字，点击整页跳到对端同一页。
               正式主站（/）的按钮是「旧版」→ 旧版存档（/old/）；旧版存档站上是「正式版」→ 主站。
               带 target="_self" 避免被 VitePress 路由当成站内链接拦成单页跳转；
               这是整页跳转，href 必须是服务器能直接响应的地址（带 .html）。
               只在正式主站出现的页面（1.0 新增的组合组件）在旧版存档站没有对端，不显示这个入口 -->
          <a
            v-if="!pageIsMainOnly"
            class="bd-header__ng"
            :href="peerHref"
            target="_self"
            :aria-label="isOldSite ? '回到新版正式文档站' : '查看旧版外观文档站'"
            :title="isOldSite ? '回到新版正式文档站' : '查看旧版外观文档站'"
          >{{ isOldSite ? '正式版' : '旧版' }}</a>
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
              :href="item.external ? item.path : pageHref(item.path)"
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
              :href="pageHref(item.path)"
              @click.prevent="go(item.path); mobileOpen = false"
            >{{ item.label }}<span v-if="item.suffix" class="bd-sidebar__link-en">{{ item.suffix }}</span></a>
          </div>
          <div v-if="!sidebarGroups.length" class="bd-sidebar__empty">{{ isGuide ? '无指南页面' : '无匹配组件' }}</div>
          </template>
        </nav>
      </aside>

      <!-- 内容 -->
      <main class="bd-content" :class="{ 'is-home': isHome }">
        <template v-if="!isHome">
          <article ref="docRef" class="bd-doc">
            <div v-if="isModernSite" class="ng-doc-meta">
              <div v-if="docBreadcrumb" class="ng-doc-crumb" aria-label="页面所属分区">
                <span>{{ docBreadcrumb.section }}</span>
                <span v-if="docBreadcrumb.group" class="ng-doc-crumb__sep">/</span>
                <span v-if="docBreadcrumb.group" class="ng-doc-crumb__cur">{{ docBreadcrumb.group }}</span>
              </div>
              <PlatformCompat />
            </div>
            <PlatformCompat v-else />
            <Content />
            <nav v-if="isModernSite && (pager.prev || pager.next)" class="ng-pager" aria-label="上下篇导航">
              <a
                v-if="pager.prev"
                class="ng-pager__card ng-pager__card--prev"
                :href="pageHref(pager.prev.path)"
                @click.prevent="go(pager.prev.path)"
              >
                <span class="ng-pager__label">← 上一篇</span>
                <span class="ng-pager__title">{{ pager.prev.label }}</span>
              </a>
              <a
                v-if="pager.next"
                class="ng-pager__card ng-pager__card--next"
                :href="pageHref(pager.next.path)"
                @click.prevent="go(pager.next.path)"
              >
                <span class="ng-pager__label">下一篇 →</span>
                <span class="ng-pager__title">{{ pager.next.label }}</span>
              </a>
            </nav>
          </article>

          <aside v-if="isModernSite && tocItems.length" class="ng-toc" aria-label="本页目录">
            <div class="ng-toc__title">本页目录</div>
            <ul class="ng-toc__list">
              <li v-for="item in tocItems" :key="item.id">
                <a
                  class="ng-toc__link"
                  :class="{ 'is-sub': item.level === 3, 'is-active': activeTocId === item.id }"
                  :href="`#${item.id}`"
                  @click.prevent="scrollToHeading(item.id)"
                >{{ item.text }}</a>
              </li>
            </ul>
          </aside>
        </template>
        <NgHomePage v-else-if="isModernSite" />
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
import NgHomePage from './NgHomePage.vue'
import { pageHref } from './pageHref.js'
import { withHtml } from '../withHtml.mjs'
import { CATEGORIES, ALL_COMPONENTS, MAIN_ONLY_COMPONENTS, BRAND, GUIDE_NAV, CHART_NAV, ALL_CHART_PAGES, CHAT_NAV, ALL_CHAT_PAGES, EXAMPLES_NAV, ALL_EXAMPLES, MOBILE_NAV, ALL_MOBILE_PAGES, exampleName } from './meta.js'

const route = useRoute()
const router = useRouter()
const { site } = useData()
const components = { Content }

const version = BRAND.version
const isDark = ref(false)
const mobileOpen = ref(false)
const keyword = ref('')
const searchOpen = ref(true)
const activeResultIdx = ref(0)
const searchInputRef = ref(null)
const docRef = ref(null)
const filter = ref('')
const tocItems = ref([])
const activeTocId = ref('')

/**
 * VitePress 的 route.path 带着站点前缀（旧版存档站挂在 /old/ 下），浏览器里还带 .html。
 * 这里换成不带前缀、不带 .html 的页面路径，页面判断与跨站链接都按它来。
 */
const pagePath = computed(() => {
  const base = site.value.base
  let path = route.path
  if (base !== '/' && (path === base.slice(0, -1) || path.startsWith(base))) path = `/${path.slice(base.length)}`
  return path.replace(/\.html$/, '').replace(/(^|\/)index$/, '$1') || '/'
})

/**
 * 双版本站点切换：正式主站（/）为 v1.0 新版，旧版存档站（/old/）为 0.x 外观。
 * 顶栏徽标指向对端站点的同一页。目录首页的 pagePath 以 / 结尾，其余页面补 .html。
 */
const isOldSite = computed(() => Boolean(site.value.themeConfig?.oldSite))
const isModernSite = computed(() => !isOldSite.value)
const peerEntry = computed(() => site.value.themeConfig?.peerEntry ?? (isOldSite.value ? '' : '/old'))
const peerHref = computed(() => peerEntry.value + withHtml(pagePath.value))
/** 1.0 新增的组合组件只在正式主站出页：旧版存档站既不列出它们，也不显示指向对端的入口 */
const pageIsMainOnly = computed(() => MAIN_ONLY_COMPONENTS.some((comp) => comp.path === pagePath.value))
const siteCategories = computed(() => (isOldSite.value ? CATEGORIES.filter((cat) => !cat.mainOnly) : CATEGORIES))
const siteComponents = computed(() => (isOldSite.value ? ALL_COMPONENTS.filter((comp) => !comp.mainOnly) : ALL_COMPONENTS))
/** 有 NG 版的示例在两站名字不同，搜索结果跟着所在站点取名 */
const siteExamples = computed(() =>
  ALL_EXAMPLES.map((entry) => ({ ...entry, name: exampleName(entry, isOldSite.value) })),
)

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
      components: cat.components.map((c) => ({ ...c, label: exampleName(c, isOldSite.value), suffix: '' })),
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
    ? siteCategories.value
    : siteCategories.value.map((cat) => ({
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
  { key: 'charts', label: '图表', icon: 'chart', path: '/chart/', active: isChart.value },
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
  const pool = [...siteComponents.value, ...ALL_CHART_PAGES, ...ALL_CHAT_PAGES, ...siteExamples.value, ...ALL_MOBILE_PAGES]
  return pool.filter(
    (c) => c.name.toLowerCase().includes(q) || c.zh.includes(q) || c.category.includes(q),
  ).slice(0, 8)
})

watch(keyword, () => {
  activeResultIdx.value = 0
})

function moveSearch(delta) {
  if (!results.value.length) return
  searchOpen.value = true
  const len = results.value.length
  activeResultIdx.value = (activeResultIdx.value + delta + len) % len
}

function selectSearchResult(r) {
  go(r.path)
  keyword.value = ''
  searchOpen.value = false
  searchInputRef.value?.blur?.()
}

function confirmSearch() {
  const target = results.value[activeResultIdx.value] || results.value[0]
  if (target) selectSearchResult(target)
}

function closeSearch() {
  searchOpen.value = false
  searchInputRef.value?.blur?.()
}

/** 文档页眉分区面包屑与页底上一篇/下一篇（基于当前侧栏分组） */
const docSectionLabel = computed(() => {
  if (isGuide.value) return '指南'
  if (isChart.value) return '图表'
  if (isChat.value) return 'AI 对话'
  if (isExamples.value) return '示例'
  if (isMobileDocs.value) return '移动端'
  return '组件'
})

const flatSectionItems = computed(() =>
  sidebarGroups.value.flatMap((cat) =>
    cat.components.map((item) => ({ ...item, groupName: cat.name })),
  ),
)

const docBreadcrumb = computed(() => {
  if (isHome.value) return null
  const hit = flatSectionItems.value.find((item) => isActive(item.path))
  return {
    section: docSectionLabel.value,
    group: hit?.groupName && hit.groupName !== docSectionLabel.value ? hit.groupName : '',
  }
})

const pager = computed(() => {
  if (isHome.value || filter.value.trim()) return { prev: null, next: null }
  const list = flatSectionItems.value
  const idx = list.findIndex((item) => isActive(item.path))
  if (idx === -1) return { prev: null, next: null }
  return {
    prev: idx > 0 ? list[idx - 1] : null,
    next: idx < list.length - 1 ? list[idx + 1] : null,
  }
})

/* ── 右侧本页目录（TOC）采集与滚动跟踪 ── */
function collectToc() {
  if (!isModernSite.value || isHome.value || isExampleLive.value || typeof document === 'undefined') {
    tocItems.value = []
    activeTocId.value = ''
    return
  }
  const root = docRef.value
  if (!root) {
    tocItems.value = []
    return
  }
  const headings = [...root.querySelectorAll('h2, h3')].filter((el) => !el.closest('.demo-block, .api-table, .ng-pager'))
  const items = []
  headings.forEach((el, idx) => {
    // 标题里夹带的计数徽标等装饰节点不进目录
    const clone = el.cloneNode(true)
    clone.querySelectorAll('[aria-hidden], .ov-group__count, .eb-tag, .eb-badge').forEach((n) => n.remove())
    // Markdown 标题锚点留下的零宽字符不进目录
    const raw = (clone.textContent || '').replace(/[\u200b\u200c\u200d\ufeff]/g, '').replace(/\s*#\s*$/, '').trim()
    if (!raw) return
    if (!el.id) el.id = `sec-${idx}`
    items.push({ id: el.id, text: raw, level: el.tagName === 'H3' ? 3 : 2 })
  })
  tocItems.value = items
  activeTocId.value = items[0]?.id || ''
}

let tocRaf = 0
function syncActiveToc() {
  if (!tocItems.value.length || typeof window === 'undefined') return
  const offset = 128
  let current = tocItems.value[0].id
  for (const item of tocItems.value) {
    const el = document.getElementById(item.id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= offset) current = item.id
  }
  activeTocId.value = current
}

function onWindowScroll() {
  if (tocRaf) return
  tocRaf = requestAnimationFrame(() => {
    tocRaf = 0
    syncActiveToc()
  })
}

function scrollToHeading(id) {
  const el = document.getElementById(id)
  if (!el) return
  activeTocId.value = id
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function onGlobalKeydown(e) {
  if (!isModernSite.value || isExampleLive.value) return
  const isK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'
  const tag = (e.target?.tagName || '').toLowerCase()
  const inEditable = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable
  const isSlash = e.key === '/' && !inEditable && !e.metaKey && !e.ctrlKey && !e.altKey
  if (isK || isSlash) {
    e.preventDefault()
    searchInputRef.value?.focus?.()
    searchOpen.value = true
  }
}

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

/** 站内单页跳转带上站点前缀（旧版存档站挂在 /old/ 下，裸路径会跳回正式主站） */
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
  if (!banner) {
    document.documentElement.style.setProperty('--bd-devwarn-h', '0px')
    return
  }
  if (typeof ResizeObserver === 'undefined') return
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
  watch(pagePath, () => nextTick(() => setTimeout(collectToc, 30)), { immediate: true })
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  document.addEventListener('keydown', onGlobalKeydown)
  // 代码块复制（自定义主题无默认主题的 copy 处理器，事件委托覆盖所有路由）
  document.addEventListener('click', onDelegatedClick)
})

onBeforeUnmount(() => {
  devwarnResize?.disconnect()
  if (tocRaf) cancelAnimationFrame(tocRaf)
  window.removeEventListener('scroll', onWindowScroll)
  document.removeEventListener('keydown', onGlobalKeydown)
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
