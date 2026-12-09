<template>
  <eb-app-layout
    ref="layoutRef"
    class="eb-ng-app-shell"
    :title="title"
    :logo-text="logoText"
    :active-menu="activeMenu"
    :active-title="activeTitle"
    :collapsed="collapsed"
    :is-dark="isDark"
    :show-theme-toggle="false"
    :default-openeds="defaultOpeneds"
    @update:collapsed="emit('update:collapsed', $event)"
    @toggle="emit('toggle')"
  >
    <template #sidebar-logo>
      <div class="eb-ng-app-shell__brand">
        <slot name="sidebar-logo">
          <span class="eb-ng-app-shell__mark" aria-hidden="true">{{ logoText }}</span>
          <span class="eb-ng-app-shell__brand-copy">
            <strong class="eb-ng-app-shell__brand-name">{{ title }}</strong>
            <small v-if="subtitle" class="eb-ng-app-shell__brand-sub">{{ subtitle }}</small>
          </span>
        </slot>
        <button
          v-if="collapsible"
          class="eb-ng-app-shell__collapse"
          type="button"
          :aria-label="isDrawerMode ? '关闭菜单' : (effectiveCollapsed ? '展开侧栏' : '收起侧栏')"
          :aria-expanded="isDrawerMode ? true : !effectiveCollapsed"
          @click="handleSidebarToggle"
        >
          <eb-icon :name="isDrawerMode ? 'close' : (effectiveCollapsed ? 'expand' : 'fold')" :size="15" />
        </button>
      </div>
    </template>

    <template #menu>
      <slot name="menu" />
    </template>

    <template #sidebar-footer>
      <nav
        v-if="$slots['sidebar-utility']"
        class="eb-ng-app-shell__utility"
        :class="{ 'is-collapsed': effectiveCollapsed }"
        aria-label="辅助导航"
      >
        <slot name="sidebar-utility" :collapsed="effectiveCollapsed" />
      </nav>
      <div
        v-if="$slots['sidebar-footer']"
        class="eb-ng-app-shell__account"
        :class="{ 'is-collapsed': effectiveCollapsed }"
      >
        <slot name="sidebar-footer" :collapsed="effectiveCollapsed" />
      </div>
      <!-- 两个插槽都没传时补一个空节点：只含注释的插槽会被底层布局当成没传，回落出默认的收起按钮 -->
      <span
        v-if="!$slots['sidebar-utility'] && !$slots['sidebar-footer']"
        class="eb-ng-app-shell__footer-anchor"
      />
    </template>

    <template #topbar-left>
      <button
        v-if="showBack"
        class="eb-ng-app-shell__icon-btn"
        type="button"
        aria-label="返回"
        @click="emit('back')"
      >
        <eb-icon name="arrow-left" :size="18" />
      </button>
      <span v-if="showBack" class="eb-ng-app-shell__divider" aria-hidden="true" />
      <slot name="topbar-left">
        <eb-breadcrumb :items="resolvedBreadcrumb" separator-icon="caret-right" />
      </slot>
    </template>

    <template #theme-toggle>
      <slot name="theme-toggle" />
    </template>

    <template #topbar-right>
      <div class="eb-ng-app-shell__bar">
        <slot name="topbar-search">
          <button
            v-if="searchable"
            class="eb-ng-app-shell__search"
            type="button"
            @click="emit('search')"
          >
            <eb-icon name="search" :size="15" />
            <span class="eb-ng-app-shell__search-text">{{ searchPlaceholder }}</span>
            <kbd v-if="searchHotkey" class="eb-ng-app-shell__kbd">{{ searchHotkey }}</kbd>
          </button>
        </slot>
        <template v-if="$slots['topbar-actions']">
          <span class="eb-ng-app-shell__divider" aria-hidden="true" />
          <div class="eb-ng-app-shell__actions">
            <slot name="topbar-actions" />
          </div>
        </template>
        <slot name="topbar-primary" />
      </div>
    </template>
    <slot />
  </eb-app-layout>
</template>

<script setup>
/**
 * EbAppShell — NG 应用壳组合入口
 * 复用 EbAppLayout 的响应式与折叠能力，把 NG 页面收敛到稳定槽位契约：
 * 侧栏（品牌 / 导航 / 辅助入口 / 账户）+ 顶栏（返回 / 面包屑 / 搜索 / 页面动作 / 主操作）+ 内容区。
 */
import { computed, ref } from 'vue'
import EbAppLayout from '../app-layout/index.vue'
import EbBreadcrumb from '../breadcrumb/index.vue'
import EbIcon from '../icon/index.vue'

const props = defineProps({
  title: { type: String, default: 'Evoke' },
  /** 品牌区第二行，如团队或工作空间名 */
  subtitle: { type: String, default: '' },
  logoText: { type: String, default: 'E' },
  activeMenu: { type: String, default: '/' },
  activeTitle: { type: String, default: '首页' },
  /** 面包屑项：{ label, icon, to }；不传时用「工作台 / activeTitle」 */
  breadcrumbItems: { type: Array, default: () => [] },
  collapsed: { type: Boolean, default: false },
  collapsible: { type: Boolean, default: true },
  isDark: { type: Boolean, default: false },
  /** 初始展开的子菜单 index */
  defaultOpeneds: { type: Array, default: () => [] },
  showBack: { type: Boolean, default: false },
  searchable: { type: Boolean, default: true },
  searchPlaceholder: { type: String, default: '搜索' },
  /** 搜索入口右侧的快捷键提示，传空字符串隐藏 */
  searchHotkey: { type: String, default: '⌘ K' },
})

const emit = defineEmits(['update:collapsed', 'toggle', 'back', 'search'])

const layoutRef = ref(null)
const isDrawerMode = computed(() => Boolean(layoutRef.value?.isDrawerMode))
const effectiveCollapsed = computed(() => (isDrawerMode.value ? false : props.collapsed))

function handleSidebarToggle() {
  if (isDrawerMode.value) {
    layoutRef.value?.closeMobileMenu?.()
    return
  }
  emit('update:collapsed', !props.collapsed)
}

const resolvedBreadcrumb = computed(() => {
  if (props.breadcrumbItems.length) return props.breadcrumbItems
  return [{ label: '工作台' }, { label: props.activeTitle }]
})
</script>

<style src="./style.css"></style>
