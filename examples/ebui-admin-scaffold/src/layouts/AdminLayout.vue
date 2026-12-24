<template>
  <div class="adm" :class="`adm--${layoutMode}`">
    <!-- 顶栏：top-nav / mixed 承载一级横向菜单；mixed-double 仅放品牌与面包屑，避免三套导航叠加 -->
    <header v-if="showTopHeader" class="adm-top">
      <div class="adm-logo" @click="router.push('/dashboard')">
        <span class="adm-logo__mark">E</span>
        <span class="adm-logo__text">{{ t('app.title') }}</span>
      </div>
      <eb-menu
        v-if="showTopNavMenu"
        :key="`horizontal-${layoutMode}`"
        mode="horizontal"
        router
        :default-active="activeRootItem.path"
        class="adm-top__menu"
      >
        <eb-menu-item v-for="item in MENU" :key="item.key" :index="item.path">
          <eb-icon :name="item.icon" :size="15" />
          <span>{{ t(item.title) }}</span>
        </eb-menu-item>
      </eb-menu>
      <div v-else class="adm-top__context">
        <eb-breadcrumb :items="breadcrumbItems" />
      </div>
      <TopActions @search="paletteOpen = true" @settings="settingsOpen = true" />
    </header>

    <div class="adm-body">
      <!-- mixed-double：一级图标轨（不含顶部横菜单） -->
      <nav v-if="layoutMode === 'mixed-double'" class="adm-rail">
        <div class="adm-rail__nav">
          <button
            v-for="item in MENU"
            :key="item.key"
            type="button"
            class="adm-rail__item"
            :class="{ 'is-active': item.key === activeRootItem.key }"
            :title="t(item.title)"
            :aria-label="t(item.title)"
            @click="router.push(item.path)"
          >
            <eb-icon :name="item.icon" :size="18" />
          </button>
        </div>
        <button
          type="button"
          class="adm-rail__item adm-rail__settings"
          :title="t('settings.title')"
          :aria-label="t('settings.title')"
          @click="settingsOpen = true"
        >
          <eb-icon name="setting" :size="18" />
        </button>
      </nav>

      <!-- 经典侧边栏：logo + 全量树 + 底部用户与设置区 -->
      <aside v-if="layoutMode === 'sidebar'" class="adm-aside adm-aside--tree" :class="{ 'is-collapsed': isTreeCollapsed }">
        <div class="adm-aside__logo" @click="router.push('/dashboard')">
          <span class="adm-logo__mark">E</span>
          <span v-show="!isTreeCollapsed" class="adm-logo__text">{{ t('app.title') }}</span>
        </div>
        <eb-scrollbar class="adm-aside__scroll">
          <eb-menu
            class="adm-menu"
            :collapse="isTreeCollapsed"
            router
            :default-active="route.path"
            :default-openeds="openKeys"
            :unique-opened="false"
          >
            <template v-for="item in MENU" :key="item.key">
              <eb-sub-menu v-if="item.children" :index="item.key">
                <template #title>
                  <eb-icon :name="item.icon" :size="16" />
                  <span>{{ t(item.title) }}</span>
                </template>
                <eb-menu-item v-for="child in item.children" :key="child.key" :index="child.path">
                  {{ t(child.title) }}
                </eb-menu-item>
              </eb-sub-menu>
              <eb-menu-item v-else :index="item.path">
                <eb-icon :name="item.icon" :size="16" />
                <span>{{ t(item.title) }}</span>
              </eb-menu-item>
            </template>
          </eb-menu>
        </eb-scrollbar>
        <SidebarFooter
          :compact="isTreeCollapsed"
          @settings="settingsOpen = true"
          @toggle-collapse="collapsed = !collapsed"
        />
      </aside>

      <!-- 双栏侧边栏：一级栏 + 二级栏（无顶栏横菜单） -->
      <template v-if="layoutMode === 'double-sidebar'">
        <aside class="adm-aside adm-aside--primary">
          <div class="adm-aside__logo" @click="router.push('/dashboard')">
            <span class="adm-logo__mark">E</span>
            <span class="adm-logo__text">{{ t('app.title') }}</span>
          </div>
          <eb-scrollbar class="adm-aside__scroll">
            <eb-menu class="adm-menu" router :default-active="activeRootItem.path">
              <eb-menu-item v-for="item in MENU" :key="item.key" :index="item.path">
                <eb-icon :name="item.icon" :size="16" />
                <span>{{ t(item.title) }}</span>
              </eb-menu-item>
            </eb-menu>
          </eb-scrollbar>
          <SidebarFooter :show-collapse="false" @settings="settingsOpen = true" />
        </aside>
        <aside v-if="activeChildren.length" class="adm-aside adm-aside--secondary">
          <p class="adm-aside__group">{{ t(activeRootItem.title) }}</p>
          <eb-scrollbar class="adm-aside__scroll">
            <eb-menu class="adm-menu" router :default-active="route.path">
              <eb-menu-item v-for="child in activeChildren" :key="child.key" :index="child.path">
                {{ t(child.title) }}
              </eb-menu-item>
            </eb-menu>
          </eb-scrollbar>
        </aside>
      </template>

      <!-- mixed / mixed-double：当前一级下的二级侧栏（二选一，不与其它侧栏叠加） -->
      <aside v-if="showSecondaryAside" class="adm-aside adm-aside--secondary">
        <p class="adm-aside__group">{{ t(activeRootItem.title) }}</p>
        <eb-scrollbar class="adm-aside__scroll">
          <eb-menu class="adm-menu" router :default-active="route.path">
            <eb-menu-item v-for="child in activeChildren" :key="child.key" :index="child.path">
              {{ t(child.title) }}
            </eb-menu-item>
          </eb-menu>
        </eb-scrollbar>
        <SidebarFooter
          v-if="layoutMode === 'mixed'"
          :show-collapse="false"
          @settings="settingsOpen = true"
        />
      </aside>

      <!-- 主区 -->
      <div class="adm-main">
        <header v-if="!showTopHeader" class="adm-topbar">
          <div class="adm-topbar__left">
            <eb-breadcrumb :items="breadcrumbItems" />
          </div>
          <TopActions @search="paletteOpen = true" @settings="settingsOpen = true" />
        </header>

        <!-- 多标签页 -->
        <div class="adm-tabs" role="tablist">
          <button
            v-for="tab in tabs"
            :key="tab.path"
            type="button"
            class="adm-tabs__item"
            :class="{ 'is-active': tab.path === route.path }"
            role="tab"
            :aria-selected="tab.path === route.path"
            @click="router.push(tab.path)"
          >
            <span>{{ t(tab.titleKey) }}</span>
            <eb-icon
              v-if="tab.path !== '/dashboard'"
              class="adm-tabs__close"
              name="close"
              :size="12"
              @click.stop="closeTab(tab.path)"
            />
          </button>
        </div>

        <main class="adm-content">
          <router-view v-if="routerAlive" />
        </main>
      </div>
    </div>

    <!-- 全局搜索（Ctrl / ⌘ + K） -->
    <eb-command-palette
      v-model="paletteOpen"
      :enable-global-hotkey="false"
      :commands="commands"
      :placeholder="t('bar.searchPlaceholder')"
    />

    <!-- 布局与主题设置抽屉 -->
    <SettingsDrawer v-model="settingsOpen" />
  </div>
</template>

<script setup>
/**
 * AdminLayout — 五模式应用壳
 * sidebar 经典侧边栏 / double-sidebar 一级+二级侧栏 / top-nav 顶部一级横菜单 /
 * mixed 顶部一级横菜单 + 当前组二级侧栏 / mixed-double 顶部品牌栏 + 图标轨 + 二级面板（不叠顶部横菜单）。
 * 另承载：多标签页、Ctrl/⌘+K 命令面板、通知中心、偏好设置抽屉。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { MENU } from '../routes'
import { useSettings } from '../settings'
import TopActions from './TopActions.vue'
import SettingsDrawer from './SettingsDrawer.vue'
import SidebarFooter from './SidebarFooter.vue'

const route = useRoute()
const router = useRouter()
const { t, layoutMode, locale, collapsed, toggleDark } = useSettings()

// ─── 布局派生 ───
const showTopHeader = computed(() => ['top-nav', 'mixed', 'mixed-double'].includes(layoutMode.value))
const showTopNavMenu = computed(() => ['top-nav', 'mixed'].includes(layoutMode.value))

const activeRootItem = computed(
  () =>
    MENU.find(
      (m) => m.path === route.path || (m.children && m.children.some((c) => c.path === route.path)),
    ) || MENU[0],
)
const activeChildren = computed(() => activeRootItem.value.children ?? [])
const showSecondaryAside = computed(
  () => ['mixed', 'mixed-double'].includes(layoutMode.value) && activeChildren.value.length > 0,
)
const openKeys = computed(() => MENU.filter((m) => m.children).map((m) => m.key))

const breadcrumbItems = computed(() =>
  activeChildren.value.length
    ? [{ label: t(activeRootItem.value.title) }, { label: t(route.meta.titleKey || 'menu.dashboard') }]
    : [{ label: t(route.meta.titleKey || 'menu.dashboard') }],
)

const isNarrow = ref(typeof window !== 'undefined' && window.innerWidth < 768)
const isTreeCollapsed = computed(() => collapsed.value || isNarrow.value)
function onResize() {
  isNarrow.value = window.innerWidth < 768
}

watch(
  [() => route.meta.titleKey, locale],
  () => {
    document.title = `${t(route.meta.titleKey || 'menu.dashboard')} · ${t('app.title')}`
  },
  { immediate: true },
)

// ─── 多标签页 ───
const routerAlive = ref(true)
const tabs = ref([{ path: '/dashboard', titleKey: 'menu.dashboard' }])

watch(
  () => route.path,
  (path) => {
    if (path === '/' || path.startsWith('/redirect')) return
    if (!tabs.value.some((tab) => tab.path === path)) {
      tabs.value.push({ path, titleKey: route.meta.titleKey || 'menu.dashboard' })
    }
  },
  { immediate: true },
)

function closeTab(path) {
  const idx = tabs.value.findIndex((tab) => tab.path === path)
  if (idx < 0) return
  const [removed] = tabs.value.splice(idx, 1)
  if (removed.path === route.path && tabs.value.length) {
    const next = tabs.value[idx] ?? tabs.value[idx - 1]
    routerAlive.value = false
    router.push(next.path)
    requestAnimationFrame(() => {
      routerAlive.value = true
    })
  }
}

// ─── 全局搜索（命令面板）与设置抽屉 ───
const paletteOpen = ref(false)
const settingsOpen = ref(false)

function onKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    paletteOpen.value = !paletteOpen.value
  }
}
onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
})

const commands = computed(() => {
  const pages = MENU.flatMap((item) => item.children ?? [item]).map((item) => ({
    id: `page:${item.path}`,
    label: t(item.title),
    group: t('search.groupPages'),
    icon: item.icon,
    run: () => router.push(item.path),
  }))
  const actions = [
    {
      id: 'action:dark',
      label: t('search.actionDark'),
      group: t('search.groupActions'),
      icon: 'moon',
      run: () => toggleDark(),
    },
    {
      id: 'action:lang',
      label: t('search.actionLang'),
      group: t('search.groupActions'),
      icon: 'translate',
      run: () => {
        locale.value = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
      },
    },
    {
      id: 'action:settings',
      label: t('search.actionSettings'),
      group: t('search.groupActions'),
      icon: 'palette',
      run: () => {
        settingsOpen.value = true
      },
    },
  ]
  return [...pages, ...actions]
})
</script>
