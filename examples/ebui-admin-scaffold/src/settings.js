/**
 * 脚手架全局设置（模块级单例，与 useDarkMode 同款模式）
 * 布局模式 / 明暗 / 主色 / 密度 / 语言 / 侧栏折叠，localStorage 持久化，刷新还原。
 * 明暗走组件库 useDarkMode，主色走 setPrimaryColor（整条色阶运行时生成并派发图表重绘事件）。
 */
import { computed, ref, watch } from 'vue'
import {
  EbNotify,
  EB_THEME_PRESETS,
  useDarkMode,
  setPrimaryColor,
  resetTheme,
  setDensity,
} from '@wil-works/evoke-business-ui'
import zhCN from './locales/zh-CN'
import enUS from './locales/en-US'

const STORAGE_KEY = 'ebui-admin-scaffold-settings'

export const LAYOUT_MODES = ['sidebar', 'double-sidebar', 'top-nav', 'mixed', 'mixed-double']

export const THEME_PRESETS = EB_THEME_PRESETS

const DICTS = { 'zh-CN': zhCN, 'en-US': enUS }
const DENSITY_MODES = ['compact', 'default', 'loose']

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

const saved = readSaved()

const layoutMode = ref(LAYOUT_MODES.includes(saved.layoutMode) ? saved.layoutMode : 'sidebar')
const locale = ref(saved.locale === 'en-US' ? 'en-US' : 'zh-CN')
const collapsed = ref(!!saved.collapsed)
const density = ref(DENSITY_MODES.includes(saved.density) ? saved.density : 'default')
const { isDark, setDark, toggleDark } = useDarkMode()
if (typeof saved.dark === 'boolean') setDark(saved.dark)
setDensity(density.value)
const primary = ref(typeof saved.primary === 'string' ? saved.primary : '')
if (primary.value) setPrimaryColor(primary.value)

function seedNotices() {
  return [
    { id: 1, type: 'success', titleKey: 'notices.n1Title', messageKey: 'notices.n1Msg', time: '10:24', read: false },
    { id: 2, type: 'info', titleKey: 'notices.n2Title', messageKey: 'notices.n2Msg', time: '09:48', read: false },
    { id: 3, type: 'warning', titleKey: 'notices.n3Title', messageKey: 'notices.n3Msg', time: '09:12', read: true },
  ]
}

const notices = ref(seedNotices())
const unreadCount = computed(() => notices.value.filter((item) => !item.read).length)
let noticeSeed = 10

function notify({ type = 'success', title, message = '' } = {}) {
  if (type === 'info') EbNotify.info(title, message)
  else if (type === 'warning') EbNotify.warning(title, message)
  else if (type === 'error') EbNotify.error(title, message)
  else EbNotify.success(title, message)
  notices.value.unshift({
    id: ++noticeSeed,
    type,
    title,
    message,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    read: false,
  })
  if (notices.value.length > 30) notices.value.pop()
}
function markRead(id) {
  const item = notices.value.find((n) => n.id === id)
  if (item) item.read = true
}
function markAllRead() {
  notices.value.forEach((item) => {
    item.read = true
  })
}
function clearNotices() {
  notices.value = []
}

// i18n：缺键回退中文，再回退键名
function t(key) {
  const walk = (dict) =>
    String(key)
      .split('.')
      .reduce((o, k) => (o && o[k] != null ? o[k] : undefined), dict)
  return walk(DICTS[locale.value]) ?? walk(DICTS['zh-CN']) ?? key
}
const isZh = computed(() => locale.value === 'zh-CN')
function toggleLocale() {
  locale.value = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
}

function applyDensity(mode) {
  if (!DENSITY_MODES.includes(mode)) return
  density.value = mode
  setDensity(mode)
}

function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        layoutMode: layoutMode.value,
        locale: locale.value,
        collapsed: collapsed.value,
        density: density.value,
        dark: isDark.value,
        primary: primary.value,
      }),
    )
  } catch {
    /* 隐私模式静默 */
  }
}

watch([layoutMode, locale, collapsed, density, isDark], persist)
watch(primary, (value) => {
  if (value) setPrimaryColor(value)
  else {
    resetTheme()
    setDensity(density.value)
  }
  persist()
})

function applyPreset(value) {
  primary.value = value
}
function resetAll() {
  layoutMode.value = 'sidebar'
  locale.value = 'zh-CN'
  collapsed.value = false
  primary.value = ''
  density.value = 'default'
  resetTheme()
  setDark(false)
  setDensity('default')
  notices.value = seedNotices()
}

const settings = {
  layoutMode,
  locale,
  isZh,
  toggleLocale,
  collapsed,
  isDark,
  toggleDark,
  setDark,
  density,
  applyDensity,
  primary,
  applyPreset,
  notify,
  notices,
  unreadCount,
  markRead,
  markAllRead,
  clearNotices,
  t,
  resetAll,
}

export function useSettings() {
  return settings
}
