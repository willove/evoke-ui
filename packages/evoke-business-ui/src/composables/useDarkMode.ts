/**
 * 暗色模式 composable — html.dark 切换 + 选择落盘 + 未选择时跟随系统
 *
 * 初始值优先级：localStorage 记忆（storageKey）> 宿主预置的 html.dark > 系统偏好 > 浅色。
 * toggleDark / setDark 即视为用户显式选择：写入记忆，此后系统偏好变化不再覆盖；
 * storageKey 传 null 可关闭落盘（仅当前页面会话有效）。
 *
 * toggleDark 优先走 View Transitions 整页交叉淡入淡出（浅→深 / 深→浅柔和过渡），
 * 不支持的环境或用户偏好减少动效时退化为直接切换。
 * DOM 访问全部在函数内（Electron/SSR 安全）
 *
 * Usage:
 *   const { isDark, toggleDark, setDark } = useDarkMode()
 *   useDarkMode({ storageKey: 'my-theme', followSystem: false })
 *   initDarkMode()   // 想在挂载前应用时调用（选项只在首次初始化生效）
 */
import { ref, nextTick, watch } from 'vue'
import type { Ref } from 'vue'
import { inBrowser } from '../utils/dom'

export interface UseDarkModeOptions {
  /** 记忆键；默认 'eb-theme'，传 null 关闭落盘 */
  storageKey?: string | null
  /** 无显式选择时跟随系统 prefers-color-scheme，默认 true */
  followSystem?: boolean
}

const DEFAULT_STORAGE_KEY = 'eb-theme'

const isDark: Ref<boolean> = ref(false)
let initialized = false
let storageKey: string | null = DEFAULT_STORAGE_KEY
let followSystem = true
/** 用户是否做过显式选择（有记忆值或本会话切换过）；做过就不再跟随系统 */
let hasChoice = false

function prefersReducedMotion(): boolean {
  return (
    typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function systemPrefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
}

function readChoice(): boolean | null {
  if (!inBrowser() || storageKey == null) return null
  try {
    const value = localStorage.getItem(storageKey)
    if (value === 'dark') return true
    if (value === 'light') return false
  } catch {
    /* 隐私模式等场景下 localStorage 不可用 */
  }
  return null
}

function persist(dark: boolean): void {
  if (!inBrowser() || storageKey == null) return
  try {
    localStorage.setItem(storageKey, dark ? 'dark' : 'light')
  } catch {
    /* 忽略写入失败 */
  }
}

function applyToDom(dark: boolean): void {
  if (inBrowser()) document.documentElement.classList.toggle('dark', dark)
}

function init(options: UseDarkModeOptions = {}): void {
  if (initialized || !inBrowser()) return
  initialized = true
  if (options.storageKey !== undefined) storageKey = options.storageKey
  if (options.followSystem !== undefined) followSystem = !!options.followSystem

  // 模块级单实例：任何路径改 isDark（含宿主直接赋值）都同步到 html.dark
  watch(isDark, applyToDom, { flush: 'sync' })

  const stored = readChoice()
  hasChoice = stored !== null
  if (stored !== null) {
    isDark.value = stored
  } else if (document.documentElement.classList.contains('dark')) {
    // 宿主在应用启动前用内联脚本预置了 class（读自己的存储 / 系统偏好）
    isDark.value = true
  } else {
    isDark.value = followSystem && systemPrefersDark()
  }
  // 状态与 class 等值时 watch 不触发，补一次保证两边一致
  applyToDom(isDark.value)

  // 没做过显式选择时，系统偏好变化实时跟随
  if (followSystem && typeof matchMedia === 'function') {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent): void => {
      if (!hasChoice) isDark.value = e.matches
    }
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange)
    else media.addListener?.(onChange)
  }

  // 外部脚本改 html.dark（锁屏、宿主引导脚本）→ 内部状态跟随
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => {
      isDark.value = document.documentElement.classList.contains('dark')
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
  }
}

/** 提前初始化（想赶在首次渲染前应用时用；选项只在首次调用生效） */
export function initDarkMode(options?: UseDarkModeOptions): Ref<boolean> {
  init(options)
  return isDark
}

export function useDarkMode(options: UseDarkModeOptions = {}): {
  isDark: Ref<boolean>
  toggleDark: () => void
  setDark: (v: boolean) => void
} {
  init(options)

  function commit(dark: boolean): void {
    hasChoice = true
    isDark.value = dark
    persist(dark)
  }

  function toggleDark(): void {
    if (
      inBrowser() &&
      typeof document.startViewTransition === 'function' &&
      !prefersReducedMotion()
    ) {
      // 回调内同步改状态并等 Vue 完成 DOM 补丁，新旧页面快照交叉淡入淡出
      document.startViewTransition(async () => {
        commit(!isDark.value)
        await nextTick()
      })
      return
    }
    commit(!isDark.value)
  }

  function setDark(value: boolean): void {
    commit(!!value)
  }

  return { isDark, toggleDark, setDark }
}
