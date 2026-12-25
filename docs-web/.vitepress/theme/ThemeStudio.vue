<script setup>
/**
 * ThemeStudio — 主题工作台外壳
 * 顶部：视图切换（Components / Landing）+ 全屏打开 + 导出主题
 * 中部：独立 iframe 预览（明暗与主色仅作用于预览 document，不污染文档站）
 * 底部：撤销/重做、重置、随机换肤、主色色板、圆角档位、预览明暗切换
 */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  STUDIO_COLOR_SWATCHES,
  STUDIO_DEFAULT_THEME,
  STUDIO_RADIUS_OPTIONS,
  exportStudioCss,
} from './studioTheme'
import { STUDIO_TEMPLATES, STUDIO_VIEW_GROUPS, isStudioView, studioDocPathOf, templateLabelOf } from './studioViews'

const props = defineProps({
  /** 全屏独立页模式：占满视口高度、同步地址栏查询参数 */
  standalone: { type: Boolean, default: false },
  /** 初始预览视图（URL ?view= 存在时优先于该值）；案例说明页用它预选对应案例 */
  initialView: { type: String, default: 'landing' },
})

const initialViewValue = isStudioView(props.initialView) ? props.initialView : 'landing'
const view = ref(initialViewValue)
const theme = reactive({ ...STUDIO_DEFAULT_THEME })

const iframeRef = ref(null)
const exportOpen = ref(false)
const copied = ref(false)
const past = ref([])
const future = ref([])

const radiusOptions = STUDIO_RADIUS_OPTIONS
const colorSwatches = STUDIO_COLOR_SWATCHES
const templateViews = STUDIO_TEMPLATES
const menuGroups = computed(() =>
  STUDIO_VIEW_GROUPS.map((group) => ({
    ...group,
    items: templateViews.filter((item) => item.group === group.key),
  })),
)

const menuOpen = ref(false)
const lastTemplate = ref(view.value === 'components' ? 'landing' : view.value)
const menuWrapRef = ref(null)
const menuTriggerRef = ref(null)
const menuPanelRef = ref(null)

const dropdownLabel = computed(() =>
  templateLabelOf(view.value === 'components' ? lastTemplate.value : view.value),
)

function menuItems() {
  return Array.from(menuPanelRef.value?.querySelectorAll('[role="menuitemradio"]') || [])
}

function openMenu(focusCurrent = false) {
  menuOpen.value = true
  if (focusCurrent) {
    nextTick(() => {
      const current = view.value === 'components' ? lastTemplate.value : view.value
      const idx = Math.max(0, templateViews.findIndex((item) => item.value === current))
      menuItems()[idx]?.focus()
    })
  }
}

function closeMenu(returnFocus = false) {
  menuOpen.value = false
  if (returnFocus) nextTick(() => menuTriggerRef.value?.focus())
}

function toggleMenu() {
  if (menuOpen.value) closeMenu()
  else openMenu()
}

function moveMenuFocus(step) {
  const list = menuItems()
  if (!list.length) return
  const current = list.indexOf(document.activeElement)
  const nextIdx = current < 0 ? 0 : (current + step + list.length) % list.length
  list[nextIdx]?.focus()
}

function pickTemplate(value) {
  commit({ view: value })
  closeMenu(true)
}

function onDocPointerDown(event) {
  if (menuOpen.value && menuWrapRef.value && !menuWrapRef.value.contains(event.target)) {
    menuOpen.value = false
  }
}

const fullscreenHref = computed(() => {
  const params = new URLSearchParams({
    view: view.value,
    primary: theme.primary,
    radius: theme.radius,
    dark: theme.dark ? '1' : '0',
  })
  return `/cases/live/theme-studio?${params.toString()}`
})

// iframe 初始地址只在挂载时确定一次；后续视图与主题切换全部走 postMessage，
// 绝不能改成 computed 绑定 :src，否则每次换肤都会触发 iframe 整页重载、丢失预览内部交互状态。
const initialPreviewSrc = ref('')

const exportCss = computed(() => exportStudioCss(theme))

function snapshot() {
  return { ...theme, view: view.value }
}

function applySnapshot(next) {
  theme.primary = next.primary
  theme.radius = next.radius
  theme.dark = next.dark
  view.value = next.view
}

function commit(patch) {
  const before = snapshot()
  const next = { ...before, ...patch }
  if (before.primary === next.primary && before.radius === next.radius && before.dark === next.dark && before.view === next.view) {
    return
  }
  past.value = [...past.value.slice(-49), before]
  future.value = []
  applySnapshot(next)
}

function undo() {
  if (!past.value.length) return
  const prev = past.value[past.value.length - 1]
  past.value = past.value.slice(0, -1)
  future.value = [...future.value, snapshot()]
  applySnapshot(prev)
}

function redo() {
  if (!future.value.length) return
  const next = future.value[future.value.length - 1]
  future.value = future.value.slice(0, -1)
  past.value = [...past.value, snapshot()]
  applySnapshot(next)
}

function reset() {
  commit({ ...STUDIO_DEFAULT_THEME })
}

function shuffle() {
  const pool = colorSwatches.map((c) => c.primary).filter((hex) => hex !== theme.primary)
  const primary = pool[Math.floor(Math.random() * pool.length)] || theme.primary
  const radii = radiusOptions.map((r) => r.value)
  const radius = radii[Math.floor(Math.random() * radii.length)] || 'default'
  commit({ primary, radius })
}

const radiusModel = computed({
  get: () => theme.radius,
  set: (value) => commit({ radius: value }),
})

function syncToPreview() {
  const win = iframeRef.value?.contentWindow
  if (!win) return
  win.postMessage(
    {
      source: 'ev-theme-studio',
      type: 'update',
      payload: { primary: theme.primary, radius: theme.radius, dark: theme.dark, view: view.value },
    },
    window.location.origin,
  )
}

function onMessage(event) {
  if (event.origin !== window.location.origin) return
  if (event.data?.source === 'ev-theme-studio' && event.data?.type === 'ready') syncToPreview()
}

watch(
  () => [theme.primary, theme.radius, theme.dark, view.value],
  () => {
    if (view.value !== 'components') lastTemplate.value = view.value
    syncToPreview()
    if (props.standalone && typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.set('view', view.value)
      url.searchParams.set('primary', theme.primary)
      url.searchParams.set('radius', theme.radius)
      if (theme.dark) url.searchParams.set('dark', '1')
      else url.searchParams.delete('dark')
      window.history.replaceState({}, '', url)
    }
  },
)

async function copyCss() {
  try {
    await navigator.clipboard.writeText(exportCss.value)
  } catch {
    const area = document.createElement('textarea')
    area.value = exportCss.value
    document.body.appendChild(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1800)
}

onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  const qView = params.get('view')
  const qPrimary = params.get('primary')
  const qRadius = params.get('radius')
  const qDark = params.get('dark')
  const next = snapshot()
  if (isStudioView(qView)) next.view = qView
  if (qPrimary && /^#[0-9a-fA-F]{6}$/.test(qPrimary)) next.primary = qPrimary
  if (qRadius && radiusOptions.some((r) => r.value === qRadius)) next.radius = qRadius
  if (qDark !== null) next.dark = qDark === '1' || qDark === 'true'
  applySnapshot(next)
  lastTemplate.value = view.value === 'components' ? (isStudioView(props.initialView) && props.initialView !== 'components' ? props.initialView : 'landing') : view.value
  const iframeParams = new URLSearchParams({ view: next.view, primary: next.primary, radius: next.radius, dark: next.dark ? '1' : '0' })
  initialPreviewSrc.value = `/cases/live/studio-preview.html?${iframeParams.toString()}`
  window.addEventListener('message', onMessage)
  document.addEventListener('pointerdown', onDocPointerDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  document.removeEventListener('pointerdown', onDocPointerDown)
})
</script>

<template>
  <div class="ets" :class="{ 'is-standalone': standalone }">
    <header class="ets__header">
      <div class="ets__brand">
        <span class="ets__brand-mark" :style="{ boxShadow: `5px 5px 0 0 ${theme.primary}` }" aria-hidden="true"></span>
        <span class="ets__brand-name">Evoke UI</span>
        <span v-if="!standalone" class="ets__brand-sub">Theme Studio</span>
      </div>

      <div class="ets__switcher" role="group" aria-label="预览视图切换">
        <button
          type="button"
          class="ets__view-btn"
          :class="{ 'is-active': view === 'components' }"
          :aria-pressed="view === 'components'"
          @click="commit({ view: 'components' })"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <rect x="1.5" y="1.5" width="5" height="5" rx="1.2" />
            <rect x="9.5" y="1.5" width="5" height="5" rx="1.2" />
            <rect x="1.5" y="9.5" width="5" height="5" rx="1.2" />
            <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" />
          </svg>
          Components
        </button>
        <div ref="menuWrapRef" class="ets__menu-wrap">
          <button
            ref="menuTriggerRef"
            type="button"
            class="ets__view-btn"
            :class="{ 'is-active': view !== 'components' }"
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
            @click="toggleMenu"
            @keydown.arrow-down.prevent="openMenu(true)"
            @keydown.esc.stop="closeMenu(true)"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <rect x="1.5" y="2" width="13" height="12" rx="2" />
              <path d="M1.5 5.5h13" />
            </svg>
            <span>{{ dropdownLabel }}</span>
            <svg class="ets__caret" :class="{ 'is-open': menuOpen }" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 6l4 4 4-4" />
            </svg>
          </button>

          <Transition name="ets-drop">
            <div
              v-if="menuOpen"
              ref="menuPanelRef"
              class="ets__menu"
              role="menu"
              aria-label="选择模板视图"
              @keydown.arrow-down.prevent="moveMenuFocus(1)"
              @keydown.arrow-up.prevent="moveMenuFocus(-1)"
              @keydown.esc.stop.prevent="closeMenu(true)"
            >
              <div v-for="group in menuGroups" :key="group.key" class="ets__menu-group">
                <p class="ets__menu-caption">{{ group.label }}</p>
                <button
                  v-for="item in group.items"
                  :key="item.value"
                  type="button"
                  role="menuitemradio"
                  class="ets__menu-item"
                  :class="{ 'is-active': view === item.value }"
                  :aria-checked="view === item.value"
                  @click="pickTemplate(item.value)"
                >
                  <span class="ets__menu-item-top">
                    <strong>{{ item.label }}</strong>
                    <span class="ets__menu-item-title">{{ item.title }}</span>
                    <svg v-if="view === item.value" class="ets__menu-check" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M3 8.5l3.2 3.2L13 5" />
                    </svg>
                  </span>
                  <span class="ets__menu-item-desc">{{ item.description }}</span>
                </button>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <div class="ets__header-actions">
        <EvButton v-if="standalone" size="small" variant="ghost" :href="studioDocPathOf(view)">案例说明</EvButton>
        <EvButton v-else size="small" variant="outline" icon="external-link" :href="fullscreenHref" target="_blank">全屏打开</EvButton>
        <EvButton size="small" variant="dark" icon="download" @click="exportOpen = true">Export</EvButton>
      </div>
    </header>

    <div class="ets__canvas">
      <div class="ets__card" :class="{ 'is-dark': theme.dark }">
        <iframe
          v-if="initialPreviewSrc"
          ref="iframeRef"
          class="ets__iframe"
          :src="initialPreviewSrc"
          title="Theme Studio 实时预览"
          @load="syncToPreview"
        />
      </div>
    </div>

    <footer class="ets__footer">
      <div class="ets__tool-group">
        <button type="button" class="ets__icon-btn" :disabled="!past.length" title="撤销上一步主题修改" aria-label="撤销" @click="undo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
        </button>
        <button type="button" class="ets__icon-btn" :disabled="!future.length" title="重做" aria-label="重做" @click="redo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 14l5-5-5-5" />
            <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
          </svg>
        </button>
        <EvButton size="small" variant="ghost" @click="reset">重置</EvButton>
        <EvButton size="small" variant="ghost" @click="shuffle">随机</EvButton>
      </div>

      <span class="ets__divider" aria-hidden="true" />

      <div class="ets__tool-group" role="group" aria-label="主色预设">
        <span class="ets__label">主色</span>
        <button
          v-for="swatch in colorSwatches"
          :key="swatch.primary"
          type="button"
          class="ets__swatch"
          :class="{ 'is-active': theme.primary.toLowerCase() === swatch.primary.toLowerCase() }"
          :style="{ '--swatch-color': swatch.primary }"
          :title="swatch.label"
          :aria-label="'主色 ' + swatch.label"
          :aria-pressed="theme.primary.toLowerCase() === swatch.primary.toLowerCase()"
          @click="commit({ primary: swatch.primary })"
        />
      </div>

      <div class="ets__tool-group">
        <span class="ets__label">圆角</span>
        <EvSelect v-model="radiusModel" :options="radiusOptions" size="small" placement="top" class="ets__radius" />
      </div>

      <div class="ets__tool-group ets__mode" role="group" aria-label="预览明暗模式">
        <button
          type="button"
          class="ets__mode-btn"
          :class="{ 'is-active': !theme.dark }"
          :aria-pressed="!theme.dark"
          title="预览区亮色模式（不影响文档站）"
          @click="commit({ dark: false })"
        >亮色</button>
        <button
          type="button"
          class="ets__mode-btn"
          :class="{ 'is-active': theme.dark }"
          :aria-pressed="theme.dark"
          title="预览区暗色模式（不影响文档站）"
          @click="commit({ dark: true })"
        >暗色</button>
      </div>
    </footer>

    <EvModal v-model="exportOpen" title="导出主题 CSS 变量" width="620px">
      <p class="ets-export__desc">将以下代码放在 Evoke UI 样式之后引入，即可应用当前主色、圆角与对应的暗色色阶。</p>
      <pre class="ets-export__pre"><code>{{ exportCss }}</code></pre>
      <template #footer>
        <EvButton variant="ghost" @click="exportOpen = false">关闭</EvButton>
        <EvButton icon="check-line" @click="copyCss">{{ copied ? '已复制' : '复制 CSS' }}</EvButton>
      </template>
    </EvModal>
  </div>
</template>

<style scoped>
.ets {
  display: flex;
  flex-direction: column;
  width: 100%;
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-xl);
  background: #f4f5f8;
  box-shadow: var(--ev-shadow-2, 0 8px 24px rgba(15, 23, 42, 0.06));
  overflow: hidden;
  color: #1f2937;
}
.ets.is-standalone {
  height: 100dvh;
  border: 0;
  border-radius: 0;
}

.ets__header {
  position: relative;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ev-space-3);
  min-height: 56px;
  padding: 0 var(--ev-space-4);
  background: var(--ev-bg-container);
  border-bottom: 1px solid var(--ev-border-color-light);
  color: var(--ev-text-primary);
}
.ets__brand {
  display: flex;
  align-items: center;
  gap: var(--ev-space-2);
  min-width: 0;
}
/* 纯几何圆角方块品牌点：代表 Evoke 自有的块面基因，不使用 Nuxt 三角标识 */
.ets__brand-mark {
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: var(--ev-text-primary);
  box-shadow: 5px 5px 0 0 var(--ev-color-primary);
  margin-right: 6px;
  margin-bottom: 5px;
}
.ets__brand-name {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.ets__brand-sub {
  margin-left: var(--ev-space-1);
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
  white-space: nowrap;
}

.ets__switcher {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: var(--ev-bg-soft);
  border: 1px solid var(--ev-border-color-light);
}
.ets__view-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--ev-text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.ets__view-btn:hover {
  color: var(--ev-text-primary);
}
.ets__view-btn.is-active {
  background: var(--ev-bg-container);
  color: var(--ev-text-primary);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1), 0 0 0 1px var(--ev-border-color-light);
}

.ets__menu-wrap {
  position: relative;
  display: flex;
}
.ets__caret {
  transition: transform 0.16s ease;
}
.ets__caret.is-open {
  transform: rotate(180deg);
}
.ets__menu {
  position: absolute;
  top: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
  width: 300px;
  max-height: min(72vh, 520px);
  overflow-y: auto;
  padding: var(--ev-space-2);
  border-radius: var(--ev-radius-lg);
  border: 1px solid var(--ev-border-color-light);
  background: var(--ev-bg-container);
  box-shadow: 0 18px 40px -16px rgba(15, 23, 42, 0.22), 0 4px 12px -6px rgba(15, 23, 42, 0.12);
  color: var(--ev-text-primary);
}
.ets__menu-caption {
  margin: var(--ev-space-1) var(--ev-space-2) var(--ev-space-2);
  font-size: var(--ev-font-size-xs);
  font-weight: var(--ev-font-weight-medium);
  color: var(--ev-text-secondary);
}
.ets__menu-group + .ets__menu-group {
  margin-top: var(--ev-space-1);
  padding-top: var(--ev-space-1);
  border-top: 1px solid var(--ev-border-color-light);
}
.ets__menu-item {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  width: 100%;
  padding: var(--ev-space-2) var(--ev-space-3);
  border: 0;
  border-radius: var(--ev-radius-md);
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: var(--ev-text-primary);
}
.ets__menu-item:hover,
.ets__menu-item:focus-visible {
  background: var(--ev-bg-soft);
  outline: none;
}
.ets__menu-item.is-active {
  background: rgba(var(--ev-color-primary-rgb), 0.08);
}
.ets__menu-item-top {
  display: flex;
  align-items: center;
  gap: var(--ev-space-2);
  font-size: 13px;
}
.ets__menu-item-title {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}
.ets__menu-check {
  margin-left: auto;
  color: var(--ev-color-primary);
}
.ets__menu-item-desc {
  font-size: var(--ev-font-size-xs);
  line-height: 1.5;
  color: var(--ev-text-secondary);
}
.ets-drop-enter-active,
.ets-drop-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.ets-drop-enter-from,
.ets-drop-leave-to {
  opacity: 0;
  transform: translate(-50%, -4px);
}
.ets__header-actions {
  display: flex;
  align-items: center;
  gap: var(--ev-space-2);
}

.ets__canvas {
  flex: 1;
  min-height: 0;
  padding: var(--ev-space-3);
  background: #f4f5f8;
  display: flex;
}
html.dark .ets,
html.dark .ets__canvas {
  background: #17171c;
  color: var(--ev-text-primary);
}

.ets__card {
  flex: 1;
  width: 100%;
  height: 700px;
  display: flex;
  min-height: 0;
  background: #ffffff;
  border: 1px solid var(--ev-border-color-light);
  border-radius: 12px;
  box-shadow: 0 12px 32px -16px rgba(15, 23, 42, 0.14);
  overflow: hidden;
}
.ets.is-standalone .ets__card {
  height: auto;
}
.ets__card.is-dark {
  background: #131316;
}
.ets__iframe {
  flex: 1;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}

.ets__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ev-space-3);
  padding: 8px var(--ev-space-4);
  background: var(--ev-bg-container);
  border-top: 1px solid var(--ev-border-color-light);
  color: var(--ev-text-primary);
}
.ets__tool-group {
  display: inline-flex;
  align-items: center;
  gap: var(--ev-space-2);
}
.ets__divider {
  width: 1px;
  height: 22px;
  background: var(--ev-border-color-light);
}
.ets__icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-sm);
  background: var(--ev-bg-container);
  color: var(--ev-text-secondary);
  cursor: pointer;
}
.ets__icon-btn:hover:not(:disabled) {
  color: var(--ev-text-primary);
  border-color: var(--ev-border-color-dark);
}
.ets__icon-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.ets__label {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}
.ets__swatch {
  width: 22px;
  height: 22px;
  padding: 0;
  border-radius: 50%;
  border: 0;
  background: var(--swatch-color);
  cursor: pointer;
  transition: box-shadow 0.15s ease;
}
.ets__swatch.is-active {
  box-shadow: 0 0 0 2px var(--ev-bg-container), 0 0 0 4px var(--swatch-color);
}
.ets__radius {
  width: 104px;
}
.ets__mode {
  margin-left: auto;
  gap: 0;
  padding: 2px;
  border-radius: 8px;
  background: var(--ev-bg-soft);
  border: 1px solid var(--ev-border-color-light);
}
.ets__mode-btn {
  height: 26px;
  padding: 0 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--ev-text-secondary);
  font-size: var(--ev-font-size-xs);
  cursor: pointer;
}
.ets__mode-btn.is-active {
  background: var(--ev-bg-container);
  color: var(--ev-text-primary);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.1);
}

.ets-export__desc {
  margin: 0 0 var(--ev-space-3);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}
.ets-export__pre {
  margin: 0;
  padding: var(--ev-space-4);
  max-height: 360px;
  overflow: auto;
  border-radius: var(--ev-radius-md);
  background: var(--ev-bg-soft);
  border: 1px solid var(--ev-border-color-light);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  line-height: 1.6;
  color: var(--ev-text-primary);
}

@media (max-width: 1080px) {
  .ets__brand-sub {
    display: none;
  }
  .ets__switcher {
    position: static;
    transform: none;
    order: 3;
    margin: 0 auto;
  }
  .ets__header {
    flex-wrap: wrap;
    padding-top: var(--ev-space-2);
    padding-bottom: var(--ev-space-2);
  }
}
@media (max-width: 720px) {
  .ets__brand-name {
    display: none;
  }
  .ets__footer {
    gap: var(--ev-space-2);
  }
  .ets__divider {
    display: none;
  }
  .ets__mode {
    margin-left: 0;
  }
  .ets__card {
    height: 620px;
  }
}
@media (max-width: 520px) {
  .ets__menu {
    left: auto;
    right: -12px;
    transform: none;
    width: min(292px, 86vw);
  }
  .ets-drop-enter-from,
  .ets-drop-leave-to {
    transform: translateY(-4px);
  }
}
</style>
