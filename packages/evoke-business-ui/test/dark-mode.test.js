/**
 * GateDock 反馈第 10 条回归：useDarkMode 记住选择 + 未选择时跟随系统
 *
 * 每个用例用查询串拉起全新模块实例（模块级单例守卫），模拟一次页面加载。
 * 浏览器侧的刷新行为在 Playwright 里验过：切换 → 刷新 → html.dark 保留。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'

// 静态查询串导入：每次拉起全新模块实例（模块级单例守卫），等价于一次页面加载
const loads = [
  () => import('../src/composables/useDarkMode.ts?case=1'),
  () => import('../src/composables/useDarkMode.ts?case=2'),
  () => import('../src/composables/useDarkMode.ts?case=3'),
  () => import('../src/composables/useDarkMode.ts?case=4'),
  () => import('../src/composables/useDarkMode.ts?case=5'),
  () => import('../src/composables/useDarkMode.ts?case=6'),
  () => import('../src/composables/useDarkMode.ts?case=7'),
  () => import('../src/composables/useDarkMode.ts?case=8'),
  () => import('../src/composables/useDarkMode.ts?case=9'),
  () => import('../src/composables/useDarkMode.ts?case=10'),
  () => import('../src/composables/useDarkMode.ts?case=11'),
  () => import('../src/composables/useDarkMode.ts?case=12'),
]
let seq = 0
async function freshModule() {
  const load = loads[seq]
  seq += 1
  return load()
}

function installMatchMedia({ dark = false } = {}) {
  const listeners = new Set()
  const original = window.matchMedia
  window.matchMedia = (query) => ({
    matches: query.includes('prefers-color-scheme')
      ? dark
      : false,
    media: query,
    onchange: null,
    addEventListener: (type, fn) => {
      if (type === 'change') listeners.add(fn)
    },
    removeEventListener: (type, fn) => listeners.delete(fn),
    addListener: (fn) => listeners.add(fn),
    removeListener: (fn) => listeners.delete(fn),
    dispatchEvent: () => {},
  })
  return {
    emit(nextDark) {
      for (const fn of listeners) fn({ matches: nextDark, media: '(prefers-color-scheme: dark)' })
    },
    restore() {
      window.matchMedia = original
    },
  }
}

beforeEach(() => {
  document.documentElement.classList.remove('dark')
  try {
    localStorage.clear()
  } catch {
    /* ignore */
  }
})

let media
afterEach(() => {
  media?.restore()
  media = null
})

describe('useDarkMode：选择落盘', () => {
  it('切换写入 eb-theme，重新加载（新实例）后仍是深色', async () => {
    const first = await freshModule()
    const { isDark, toggleDark } = first.useDarkMode()
    expect(isDark.value).toBe(false)
    toggleDark()
    expect(isDark.value).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('eb-theme')).toBe('dark')

    const second = await freshModule()
    const reloaded = second.useDarkMode()
    expect(reloaded.isDark.value).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('setDark 同样落盘，浅色选择不会被系统深色覆盖', async () => {
    media = installMatchMedia({ dark: true })
    const mod = await freshModule()
    const { isDark, setDark } = mod.useDarkMode()
    setDark(false)
    expect(isDark.value).toBe(false)
    expect(localStorage.getItem('eb-theme')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    const reload = await freshModule()
    expect(reload.useDarkMode().isDark.value).toBe(false)
  })

  it('storageKey 传 null 时不落盘', async () => {
    const mod = await freshModule()
    const { toggleDark } = mod.useDarkMode({ storageKey: null })
    toggleDark()
    expect(Object.keys(localStorage)).toEqual([])
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})

describe('useDarkMode：跟随系统', () => {
  it('无记忆时按系统偏好初始化', async () => {
    media = installMatchMedia({ dark: true })
    const mod = await freshModule()
    const { isDark } = mod.useDarkMode()
    expect(isDark.value).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    // 跟随系统不等于用户选择，不写记忆
    expect(localStorage.getItem('eb-theme')).toBeNull()
  })

  it('未选择时系统切换实时生效；做过选择后不再跟随', async () => {
    media = installMatchMedia({ dark: false })
    const mod = await freshModule()
    const { isDark, toggleDark } = mod.useDarkMode()
    expect(isDark.value).toBe(false)

    media.emit(true)
    expect(isDark.value).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    media.emit(false)
    expect(isDark.value).toBe(false)

    toggleDark()
    expect(isDark.value).toBe(true)
    media.emit(false)
    expect(isDark.value).toBe(true)
    media.emit(true)
    expect(isDark.value).toBe(true)
  })

  it('followSystem: false 时忽略系统深色', async () => {
    media = installMatchMedia({ dark: true })
    const mod = await freshModule()
    const { isDark } = mod.useDarkMode({ followSystem: false })
    expect(isDark.value).toBe(false)
    expect(localStorage.getItem('eb-theme')).toBeNull()
  })

  it('宿主预置的 html.dark 优先于系统浅色（内联引导脚本兼容）', async () => {
    media = installMatchMedia({ dark: false })
    document.documentElement.classList.add('dark')
    const mod = await freshModule()
    expect(mod.useDarkMode().isDark.value).toBe(true)
  })
})
