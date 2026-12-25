import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, provide, ref } from 'vue'
import {
  formatDate,
  formatDuration,
  formatFileSize,
  formatNumber,
  formatPercent,
  formatRelativeTime,
} from '../src/utils/format'
import { hexToRgb, mixHex, normalizeHex, rgbToHex } from '../src/utils/color'
import { avatarColor } from '../src/utils/avatarColor'
import {
  generateColorRamp,
  getDensity,
  getPrimaryColor,
  resetTheme,
  setDensity,
  setPrimaryColor,
  setSemanticColors,
  type DensityMode,
} from '../src/utils/theme'
import { globalLocale, useLocale } from '../src/composables/useLocale'
import {
  configProviderContextKey,
  type ConfigProviderContext,
  type LocaleMessages,
  type PlatformMode,
  type Size,
} from '../src/composables/useConfigProvider'
import { hasPermission, setPermissions, usePermission } from '../src/composables/usePermission'
import { mergeMessages } from '../src/locale'
import { createCopyDirective } from '../src/directives/copy'
import { createPermissionDirective } from '../src/directives/permission'
import {
  closeAllOverlays,
  registerOverlayLayer,
  type OverlayLayerEntry,
} from '../src/composables/usePopperStack'
import { EbMessage } from '../src/components/message'

// 隔离组件目录（其他任务并行改动中）：v-copy 只依赖 EbMessage 的提示 API
vi.mock('../src/components/message', () => ({
  EbMessage: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
    close: vi.fn(),
  },
}))

const messageSuccess = vi.mocked(EbMessage.success)
const messageError = vi.mocked(EbMessage.error)
const initialGlobalLocale = globalLocale.value
const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
const originalExecCommandDescriptor = Object.getOwnPropertyDescriptor(document, 'execCommand')

const wrappers: Array<VueWrapper<any>> = []
function track<T extends VueWrapper<any>>(wrapper: T): T {
  wrappers.push(wrapper)
  return wrapper
}

function untrack(wrapper: VueWrapper<any>): void {
  const index = wrappers.indexOf(wrapper)
  if (index >= 0) wrappers.splice(index, 1)
  wrapper.unmount()
}

const overlayDisposers: Array<() => void> = []
function registerLayer(entry: OverlayLayerEntry): () => void {
  const dispose = registerOverlayLayer(entry)
  overlayDisposers.push(dispose)
  return dispose
}

function flushAsync(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

function pressEscape(): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  return event
}

let writeTextMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  writeTextMock = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: writeTextMock },
  })
  if (originalExecCommandDescriptor) {
    Object.defineProperty(document, 'execCommand', originalExecCommandDescriptor)
  } else {
    Reflect.deleteProperty(document, 'execCommand')
  }
  setPermissions([])
  resetTheme({ clearStorage: true })
  document.documentElement.classList.remove('dark')
  globalLocale.value = initialGlobalLocale
  messageSuccess.mockClear()
  messageError.mockClear()
})

afterEach(() => {
  while (wrappers.length) wrappers.pop()?.unmount()
  while (overlayDisposers.length) overlayDisposers.pop()?.()
  closeAllOverlays()
  setPermissions([])
  globalLocale.value = initialGlobalLocale
  resetTheme({ clearStorage: true })
  document.documentElement.classList.remove('dark')
  document.body.replaceChildren()
  messageSuccess.mockClear()
  messageError.mockClear()
  if (originalClipboardDescriptor) {
    Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor)
  } else {
    Reflect.deleteProperty(navigator, 'clipboard')
  }
  if (originalExecCommandDescriptor) {
    Object.defineProperty(document, 'execCommand', originalExecCommandDescriptor)
  } else {
    Reflect.deleteProperty(document, 'execCommand')
  }
})

describe('utils/format', () => {
  it('formatNumber 支持千分位、精度、自定义分隔符与负数', () => {
    expect(formatNumber(1234567.89)).toBe('1,234,567.89')
    expect(formatNumber(-1234567.89, { precision: 2 })).toBe('-1,234,567.89')
    expect(formatNumber(1234.5, { precision: 2, separator: ' ', decimalSeparator: ',' })).toBe('1 234,50')
    expect(formatNumber(1234.56, { precision: 1 })).toBe('1,234.6')
    expect(formatNumber(1000, { separator: '' })).toBe('1000')
  })

  it('formatNumber 处理 0 以及非法 / null / undefined 输入', () => {
    expect(formatNumber(0)).toBe('0')
    expect(formatNumber(0, { precision: 2 })).toBe('0.00')
    expect(formatNumber(Number.NaN)).toBe('NaN')
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('Infinity')
    expect(formatNumber('12.3' as unknown as number)).toBe('12.3')
    expect(formatNumber(null as unknown as number)).toBe('')
    expect(formatNumber(undefined as unknown as number)).toBe('')
  })

  it('formatFileSize 按 1024 / 1000 进制换算并在 PB 封顶', () => {
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB')
    expect(formatFileSize(1500, { base: 1000, precision: 2 })).toBe('1.50 KB')
    expect(formatFileSize(1024 ** 5)).toBe('1.0 PB')
    expect(formatFileSize(1024 ** 6)).toBe('1024.0 PB')
  })

  it('formatFileSize 处理 0、负数、NaN 与 null/undefined', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(-1)).toBe('')
    expect(formatFileSize(Number.NaN)).toBe('')
    expect(formatFileSize(null as unknown as number)).toBe('')
    expect(formatFileSize(undefined as unknown as number)).toBe('')
  })

  it('formatDate 支持默认/自定义 pattern、Date 与毫秒时间戳', () => {
    const date = new Date(2026, 0, 5, 14, 30, 8, 7)
    expect(formatDate(date)).toBe('2026-01-05 14:30:08')
    expect(formatDate(date.getTime(), 'YYYY/MM/DD HH:mm:ss.SSS')).toBe('2026/01/05 14:30:08.007')
    expect(formatDate('2026-01-05T14:30:08', 'YYYY-MM-DD HH:mm')).toBe('2026-01-05 14:30')
  })

  it('formatDate 对非法日期返回空串，null 按时间戳 0 处理、undefined 无效', () => {
    expect(formatDate('not-a-date')).toBe('')
    expect(formatDate(new Date(Number.NaN))).toBe('')
    expect(formatDate(null as unknown as string)).toBe(formatDate(0))
    expect(formatDate(undefined as unknown as string)).toBe('')
  })

  it('formatRelativeTime 覆盖刚刚、分钟与小时的前后方向', () => {
    const now = new Date(2026, 5, 15, 12, 0, 0).getTime()
    expect(formatRelativeTime(now - 10_000, now)).toBe('刚刚')
    expect(formatRelativeTime(now + 20_000, now)).toBe('刚刚')
    expect(formatRelativeTime(now - 5 * 60_000, new Date(now))).toBe('5 分钟前')
    expect(formatRelativeTime(now + 5 * 60_000, now)).toBe('5 分钟后')
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toBe('3 小时前')
    expect(formatRelativeTime(now + 2 * 3_600_000, now)).toBe('2 小时后')
  })

  it('formatRelativeTime 覆盖昨天/明天、同年日期与跨年日期', () => {
    expect(formatRelativeTime(new Date(2026, 5, 14, 22, 30), new Date(2026, 5, 15, 23, 0))).toBe('昨天 22:30')
    expect(formatRelativeTime(new Date(2026, 5, 16, 2, 5), new Date(2026, 5, 15, 1, 0))).toBe('明天 02:05')
    expect(formatRelativeTime(new Date(2026, 2, 5), new Date(2026, 5, 15, 12, 0))).toBe('3 月 5 日')
    expect(formatRelativeTime(new Date(2025, 11, 31), new Date(2026, 5, 15, 12, 0))).toBe('2025-12-31')
    // 24 小时以内优先走小时相对描述（源码分支顺序）
    expect(formatRelativeTime(new Date(2026, 5, 14, 23, 0), new Date(2026, 5, 15, 10, 0))).toBe('11 小时前')
  })

  it('formatRelativeTime 处理非法 now/date 与 null/undefined', () => {
    expect(formatRelativeTime('invalid-date', Date.now())).toBe('')
    expect(formatRelativeTime(Date.now(), Number.NaN)).toBe('')
    expect(formatRelativeTime(null as unknown as string, 10_000)).toBe('刚刚')
    expect(formatRelativeTime(undefined as unknown as string, 10_000)).toBe('')
  })

  it('formatDuration 输出分秒/时分秒并支持 forceHours 与四舍五入', () => {
    expect(formatDuration(0)).toBe('00:00')
    expect(formatDuration(205)).toBe('03:25')
    expect(formatDuration(3723)).toBe('01:02:03')
    expect(formatDuration(65, { forceHours: true })).toBe('00:01:05')
    expect(formatDuration(59.6)).toBe('01:00')
    expect(formatDuration(90061)).toBe('25:01:01')
  })

  it('formatDuration 对负数、NaN、null/undefined 返回空串', () => {
    expect(formatDuration(-0.5)).toBe('')
    expect(formatDuration(Number.NaN)).toBe('')
    expect(formatDuration(null as unknown as number)).toBe('')
    expect(formatDuration(undefined as unknown as number)).toBe('')
  })

  it('formatPercent 覆盖 0、负数、超过 1、自定义精度与非法输入', () => {
    expect(formatPercent(0.1234)).toBe('12.34%')
    expect(formatPercent(0)).toBe('0.00%')
    expect(formatPercent(-0.05)).toBe('-5.00%')
    expect(formatPercent(1.5, { precision: 1 })).toBe('150.0%')
    expect(formatPercent(0.5, { precision: 0 })).toBe('50%')
    expect(formatPercent(Number.NaN)).toBe('')
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe('')
    expect(formatPercent(Number.NEGATIVE_INFINITY)).toBe('')
    expect(formatPercent(null as unknown as number)).toBe('')
    expect(formatPercent(undefined as unknown as number)).toBe('')
  })
})

describe('utils/color、generateColorRamp 与 avatarColor', () => {
  it('normalizeHex 规范化 3/6/8 位 hex、忽略空白与 alpha 并拒绝非法输入', () => {
    expect(normalizeHex('#AbC')).toBe('#aabbcc')
    expect(normalizeHex('  #A1B2C3  ')).toBe('#a1b2c3')
    expect(normalizeHex('#11223380')).toBe('#112233')
    expect(normalizeHex('#abcd')).toBeNull()
    expect(normalizeHex('112233')).toBeNull()
    expect(normalizeHex('#12zz99')).toBeNull()
    expect(normalizeHex('')).toBeNull()
    expect(normalizeHex(null)).toBeNull()
    expect(normalizeHex(undefined)).toBeNull()
    expect(normalizeHex(123)).toBeNull()
  })

  it('hexToRgb 与 rgbToHex 互转并做 0-255 截断取整', () => {
    expect(hexToRgb('#ff0080')).toEqual({ r: 255, g: 0, b: 128 })
    expect(hexToRgb('#0f8')).toEqual({ r: 0, g: 255, b: 136 })
    expect(hexToRgb('bad')).toBeNull()
    expect(rgbToHex(255, 0, 128)).toBe('#ff0080')
    expect(rgbToHex(-5, 260, 16.4)).toBe('#00ff10')
    expect(hexToRgb(rgbToHex(12, 34, 56))).toEqual({ r: 12, g: 34, b: 56 })
  })

  it('mixHex 按 t 线性混合、端点准确、越界截断且非法色返回 null', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000')
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff')
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixHex('#000000', '#ffffff', 2)).toBe('#ffffff')
    expect(mixHex('#000000', '#ffffff', -1)).toBe('#000000')
    expect(mixHex('bad', '#ffffff', 0.5)).toBeNull()
    expect(mixHex('#ffffff', 'bad', 0.5)).toBeNull()
  })

  it('generateColorRamp 亮色生成 8 个令牌且 light-N 趋白、dark-2 趋黑', () => {
    const ramp = generateColorRamp('#336699', { dark: false })
    expect(ramp).not.toBeNull()
    expect(Object.keys(ramp!)).toEqual([
      '--eb-color-primary',
      '--eb-color-primary-rgb',
      '--eb-color-primary-light-3',
      '--eb-color-primary-light-5',
      '--eb-color-primary-light-7',
      '--eb-color-primary-light-8',
      '--eb-color-primary-light-9',
      '--eb-color-primary-dark-2',
    ])
    expect(ramp!['--eb-color-primary']).toBe('#336699')
    expect(ramp!['--eb-color-primary-rgb']).toBe('51, 102, 153')
    expect(ramp!['--eb-color-primary-light-3']).toBe(mixHex('#336699', '#ffffff', 0.3))
    expect(ramp!['--eb-color-primary-dark-2']).toBe(mixHex('#336699', '#000000', 0.2))
  })

  it('generateColorRamp 暗色方向反转并支持自定义 prefix 与 html.dark 自动探测', () => {
    const custom = generateColorRamp('#ABCDEF', { dark: true, prefix: '--eb-color-success' })!
    expect(custom['--eb-color-success']).toBe('#abcdef')
    expect(custom['--eb-color-success-rgb']).toBe('171, 205, 239')
    expect(custom['--eb-color-success-light-3']).toBe(mixHex('#abcdef', '#000000', 0.3))
    expect(custom['--eb-color-success-dark-2']).toBe(mixHex('#abcdef', '#ffffff', 0.2))
    for (const key of Object.keys(custom)) expect(key.startsWith('--eb-color-success')).toBe(true)

    document.documentElement.classList.add('dark')
    const autoDark = generateColorRamp('#336699')!
    expect(autoDark['--eb-color-primary-light-5']).toBe(mixHex('#336699', '#000000', 0.5))
    document.documentElement.classList.remove('dark')
    const autoLight = generateColorRamp('#336699')!
    expect(autoLight['--eb-color-primary-light-5']).toBe(mixHex('#336699', '#ffffff', 0.5))
  })

  it('generateColorRamp 对非法基色返回 null', () => {
    expect(generateColorRamp('bad')).toBeNull()
    expect(generateColorRamp(null)).toBeNull()
    expect(generateColorRamp('')).toBeNull()
  })

  it('avatarColor 输出稳定且属于内置调色板', () => {
    const palette = ['#175DFF', '#16a34a', '#d97706', '#dc2626', '#0891b2', '#64748b']
    const names = ['张三', '李四', 'Alice', 'Bob', '成员A', '成员B', '']
    const values = names.map((name) => {
      const color = avatarColor(name)
      expect(color).toMatch(/^#[0-9a-f]{6}$/i)
      expect(palette.map((c) => c.toLowerCase())).toContain(color.toLowerCase())
      expect(avatarColor(name)).toBe(color)
      return color
    })
    expect(new Set(values).size).toBeGreaterThan(1)
    expect(avatarColor('')).toBe('#175DFF')
  })
})

describe('utils/theme 运行时主题与密度', () => {
  it('setPrimaryColor / getPrimaryColor 写入完整梯度、规范化小写并忽略非法色', () => {
    expect(getPrimaryColor()).toBeNull()
    const ramp = setPrimaryColor(' #ABC ', { dark: false })
    expect(ramp).not.toBeNull()
    expect(getPrimaryColor()).toBe('#aabbcc')
    const style = document.documentElement.style
    expect(style.getPropertyValue('--eb-color-primary')).toBe('#aabbcc')
    expect(style.getPropertyValue('--eb-color-primary-rgb')).toBe('170, 187, 204')
    expect(style.getPropertyValue('--eb-color-primary-light-5')).toBe(mixHex('#aabbcc', '#ffffff', 0.5))
    expect(style.getPropertyValue('--eb-color-primary-dark-2')).toBe(mixHex('#aabbcc', '#000000', 0.2))

    expect(setPrimaryColor('not-a-color')).toBeNull()
    expect(getPrimaryColor()).toBe('#aabbcc')
  })

  it('setPrimaryColor 指定 target 时只写目标元素而不改全局主色', () => {
    const target = document.createElement('div')
    document.body.appendChild(target)
    setPrimaryColor('#112233', { target, dark: false })
    expect(target.style.getPropertyValue('--eb-color-primary')).toBe('#112233')
    expect(target.style.getPropertyValue('--eb-color-primary-rgb')).toBe('17, 34, 51')
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('')
    expect(getPrimaryColor()).toBeNull()
  })

  it('setSemanticColors 只注入合法键、部分合并并在 resetTheme 清理', () => {
    const first = setSemanticColors({ success: '#00AA66', danger: 'invalid' }, { dark: false })
    expect(first).toEqual({ success: '#00aa66' })
    const style = document.documentElement.style
    expect(style.getPropertyValue('--eb-color-success')).toBe('#00aa66')
    expect(style.getPropertyValue('--eb-color-success-rgb')).toBe('0, 170, 102')
    expect(style.getPropertyValue('--eb-color-danger')).toBe('')

    expect(setSemanticColors({ info: '#123456' }, { dark: false })).toEqual({ info: '#123456' })
    expect(style.getPropertyValue('--eb-color-success')).toBe('#00aa66')
    expect(style.getPropertyValue('--eb-color-info')).toBe('#123456')

    expect(setSemanticColors({})).toBeNull()
    expect(setSemanticColors(null)).toBeNull()
    expect(setSemanticColors({ warning: 'bad' })).toBeNull()
    expect(style.getPropertyValue('--eb-color-success')).toBe('#00aa66')

    resetTheme()
    expect(style.getPropertyValue('--eb-color-success')).toBe('')
    expect(style.getPropertyValue('--eb-color-info')).toBe('')
  })

  it('setDensity / getDensity 写入与移除 data-eb-density，非法值拒绝', () => {
    expect(getDensity()).toBe('default')
    expect(setDensity('compact')).toBe(true)
    expect(document.documentElement.getAttribute('data-eb-density')).toBe('compact')
    expect(getDensity()).toBe('compact')

    expect(setDensity('loose')).toBe(true)
    expect(getDensity()).toBe('loose')

    expect(setDensity('tiny' as unknown as DensityMode)).toBe(false)
    expect(getDensity()).toBe('loose')

    expect(setDensity('default')).toBe(true)
    expect(document.documentElement.hasAttribute('data-eb-density')).toBe(false)
    expect(getDensity()).toBe('default')
  })

  it('resetTheme 清空主色/语义色/密度并断开暗色监听', async () => {
    setPrimaryColor('#336699', { dark: false })
    setSemanticColors({ danger: '#dc2626' }, { dark: false })
    setDensity('compact')

    resetTheme()
    expect(getPrimaryColor()).toBeNull()
    expect(getDensity()).toBe('default')
    expect(document.documentElement.hasAttribute('data-eb-density')).toBe(false)
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('')
    expect(document.documentElement.style.getPropertyValue('--eb-color-danger')).toBe('')

    document.documentElement.classList.add('dark')
    await flushAsync()
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('')
  })

  it('注入主色后监听 html.dark 切换自动按暗色方向重算梯度', async () => {
    setPrimaryColor('#336699', { dark: false })
    const style = document.documentElement.style
    expect(style.getPropertyValue('--eb-color-primary-light-3')).toBe(mixHex('#336699', '#ffffff', 0.3))

    document.documentElement.classList.add('dark')
    await flushAsync()
    expect(style.getPropertyValue('--eb-color-primary-light-3')).toBe(mixHex('#336699', '#000000', 0.3))
    expect(style.getPropertyValue('--eb-color-primary-dark-2')).toBe(mixHex('#336699', '#ffffff', 0.2))

    resetTheme()
    document.documentElement.classList.remove('dark')
  })
})

describe('locale 与 useLocale', () => {
  it('默认中文包下 t("common.close") 为「关闭」，支持插值与缺失键回退', () => {
    const { t, locale } = useLocale()
    expect(t('common.close')).toBe('关闭')
    expect(t('common.cancel')).toBe('取消')
    expect(t('pagination.total', 100)).toBe('共 100 条')
    expect(t('not.existed.key')).toBe('not.existed.key')
    expect(t('common')).toBe('common')
    expect(locale.value).toBe(globalLocale.value)
  })

  it('globalLocale 覆盖时优先取当前语言，缺失键回退到 zh-CN 基准包', () => {
    globalLocale.value = { eb: { common: { close: 'Close' } } }
    const { t, locale } = useLocale()
    expect(locale.value).toBe(globalLocale.value)
    expect(t('common.close')).toBe('Close')
    expect(t('common.cancel')).toBe('取消')

    globalLocale.value = { eb: { common: { close: '' } } }
    expect(useLocale().t('common.close')).toBe('')
  })

  it('ConfigProvider 注入的 locale 优先于 globalLocale', () => {
    globalLocale.value = { eb: { common: { close: 'Global Close' } } }
    const context: ConfigProviderContext = {
      size: ref<Size>('default'),
      locale: ref<LocaleMessages>({ eb: { common: { close: 'Schließen' } } }),
      namespace: ref('eb'),
      platform: ref<PlatformMode>('auto'),
    }
    const Probe = defineComponent({
      setup() {
        const { t } = useLocale()
        return () => h('span', { class: 'label' }, t('common.close'))
      },
    })
    const wrapper = track(mount(defineComponent({
      setup() {
        provide(configProviderContextKey, context)
        return () => h(Probe)
      },
    })))
    expect(wrapper.find('.label').text()).toBe('Schließen')
  })

  it('mergeMessages 深合并覆盖叶子并保留未提及键', () => {
    const merged = mergeMessages(
      { common: { close: '关闭', cancel: '取消' }, select: { placeholder: '请选择' } },
      { common: { close: 'Close' } },
    )
    expect(merged).toEqual({
      common: { close: 'Close', cancel: '取消' },
      select: { placeholder: '请选择' },
    })
  })
})

describe('usePermission 权限判定', () => {
  function mountPermission() {
    let api!: ReturnType<typeof usePermission>
    const wrapper = track(mount(defineComponent({
      setup() {
        api = usePermission()
        return () => h('div')
      },
    })))
    return { wrapper, permission: api }
  }

  it('默认无权限码时精确码不通过，null/undefined 放行，空数组 has/hasAll 语义区分', () => {
    const { permission } = mountPermission()
    expect(permission.permissions.value).toEqual([])
    expect(permission.has('sys:user')).toBe(false)
    expect(permission.has(null)).toBe(true)
    expect(permission.has(undefined)).toBe(true)
    expect(permission.has([])).toBe(false)
    expect(permission.hasAll([])).toBe(true)
  })

  it('支持精确码、注册表通配符、数组任一满足与自定义函数', () => {
    setPermissions(['sys:user', 'sys:*', 'report:view'])
    // 精确 + 通配
    expect(hasPermission('sys:user')).toBe(true)
    expect(hasPermission('sys:role:edit')).toBe(true)
    expect(hasPermission('order:delete')).toBe(false)

    const { permission } = mountPermission()
    expect(permission.has('sys:anything')).toBe(true)
    expect(permission.has(['order:delete', 'report:view'])).toBe(true)
    expect(permission.has((list) => list.length === 3 && list.includes('sys:user'))).toBe(true)
    expect(permission.hasAny(['missing:a', 'sys:user:read'])).toBe(true)
    expect(permission.hasAny('missing:a')).toBe(false)
    expect(permission.hasAll(['sys:user', 'sys:role', 'sys:dept'])).toBe(true)
    expect(permission.hasAll(['sys:user', 'report:delete'])).toBe(false)
  })

  it('setPermissions 响应式更新码表，null/undefined 重置为空并支持 "*" 全通配', () => {
    setPermissions(['a'])
    const { permission } = mountPermission()
    expect(permission.has('a')).toBe(true)
    expect(permission.has('b')).toBe(false)

    setPermissions(['b', '*'])
    expect(permission.permissions.value).toEqual(['b', '*'])
    expect(permission.has('b')).toBe(true)
    expect(permission.has('any:other:code')).toBe(true)
    expect(permission.hasAll(['b', 'c'])).toBe(true)
    expect(hasPermission('c')).toBe(true)

    setPermissions(null)
    expect(permission.permissions.value).toEqual([])
    expect(permission.has('b')).toBe(false)
    expect(permission.hasAll(['b'])).toBe(false)

    setPermissions()
    expect(permission.permissions.value).toEqual([])
  })
})

describe('指令：createPermissionDirective 与 createCopyDirective', () => {
  it('v-permission 无权限默认 display:none 隐藏而非移除节点，授权后恢复原 display', async () => {
    setPermissions([])
    const wrapper = track(mount({
      template: `<div><button v-permission="'sys:delete'" style="display: inline-flex">删除</button><span class="sibling">保留</span></div>`,
    }, {
      attachTo: document.body,
      global: { directives: { permission: createPermissionDirective() } },
    }))

    const button = wrapper.find('button')
    expect(button.exists()).toBe(true)
    expect((button.element as HTMLElement).style.display).toBe('none')
    expect(button.classes()).toContain('is-permission-hidden')
    expect(button.attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.sibling').exists()).toBe(true)

    setPermissions(['sys:delete'])
    await nextTick()
    expect((button.element as HTMLElement).style.display).toBe('inline-flex')
    expect(button.classes()).not.toContain('is-permission-hidden')
    expect(button.attributes('aria-hidden')).toBeUndefined()

    setPermissions([])
    await nextTick()
    expect((button.element as HTMLElement).style.display).toBe('none')

    const el = button.element as HTMLElement
    untrack(wrapper)
    setPermissions(['sys:delete'])
    await nextTick()
    expect(el.style.display).toBe('none')
  })

  it('v-permission mode="disable" 保留占位并禁用按钮，权限恢复后解除禁用', async () => {
    setPermissions([])
    const wrapper = track(mount({
      template: `<button v-permission="{ has: ['order:edit', 'order:admin'], mode: 'disable' }">编辑</button>`,
    }, {
      global: { directives: { permission: createPermissionDirective() } },
    }))
    const button = wrapper.find('button')
    const el = button.element as HTMLButtonElement

    expect(el.style.display).not.toBe('none')
    expect(el.disabled).toBe(true)
    expect(button.classes()).toContain('is-permission-disabled')
    expect(el.style.pointerEvents).toBe('none')
    expect(button.attributes('aria-disabled')).toBe('true')

    setPermissions(['order:admin'])
    await nextTick()
    expect(el.disabled).toBe(false)
    expect(button.classes()).not.toContain('is-permission-disabled')
    expect(el.style.pointerEvents).toBe('')
    expect(button.attributes('aria-disabled')).toBeUndefined()
  })

  it('v-permission 动态绑定值更新后重算显隐', async () => {
    setPermissions(['perm:a'])
    const wrapper = track(mount({
      props: { code: { type: String, required: true } },
      template: `<button v-permission="code">操作</button>`,
    }, {
      props: { code: 'perm:a' },
      global: { directives: { permission: createPermissionDirective() } },
    }))
    const button = wrapper.find('button')
    expect((button.element as HTMLElement).style.display).toBe('')

    await wrapper.setProps({ code: 'perm:b' })
    expect((button.element as HTMLElement).style.display).toBe('none')
    expect(button.classes()).toContain('is-permission-hidden')

    setPermissions(['perm:b'])
    await nextTick()
    expect((button.element as HTMLElement).style.display).toBe('')
  })

  it('v-copy 支持字符串/数值绑定与显式 value，并按 feedback 决定是否提示', async () => {
    const wrapper = track(mount({
      props: { code: { type: Number, required: true } },
      template: `<div>
        <button class="literal" v-copy="'固定内容'">忽略我</button>
        <button class="num" v-copy="code" style="display:none">数值</button>
        <button class="opt" v-copy="{ value: 'ORD-99', feedback: false }">订单</button>
      </div>`,
    }, {
      props: { code: 42001 },
      global: { directives: { copy: createCopyDirective() } },
    }))

    const literal = wrapper.find('.literal')
    expect(literal.classes()).toContain('is-copyable')
    await literal.trigger('click')
    await flushAsync()
    expect(writeTextMock).toHaveBeenCalledTimes(1)
    expect(writeTextMock).toHaveBeenLastCalledWith('固定内容')
    expect(messageSuccess).toHaveBeenCalledTimes(1)
    expect(messageSuccess).toHaveBeenCalledWith('已复制')

    await wrapper.find('.num').trigger('click')
    await flushAsync()
    expect(writeTextMock).toHaveBeenLastCalledWith('42001')

    messageSuccess.mockClear()
    await wrapper.find('.opt').trigger('click')
    await flushAsync()
    expect(writeTextMock).toHaveBeenLastCalledWith('ORD-99')
    expect(messageSuccess).not.toHaveBeenCalled()
  })

  it('v-copy 无绑定值时复制去空白后的文本内容，失败时提示「复制失败」', async () => {
    const execCommandMock = vi.fn().mockReturnValue(false)
    Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommandMock })
    writeTextMock.mockRejectedValueOnce(new Error('clipboard denied'))

    const wrapper = track(mount({
      template: `<span v-copy>  文本节点  </span>`,
    }, {
      global: { directives: { copy: createCopyDirective() } },
    }))
    await wrapper.trigger('click')
    await flushAsync()

    expect(writeTextMock).toHaveBeenCalledTimes(1)
    expect(writeTextMock).toHaveBeenCalledWith('文本节点')
    expect(execCommandMock).toHaveBeenCalledWith('copy')
    expect(messageError).toHaveBeenCalledTimes(1)
    expect(messageError).toHaveBeenCalledWith('复制失败')
    expect(messageSuccess).not.toHaveBeenCalled()
    expect(document.body.querySelector('textarea')).toBeNull()
  })

  it('v-copy 在 Clipboard API 不可用时回退 execCommand 且成功后移除临时 textarea', async () => {
    Reflect.deleteProperty(navigator, 'clipboard')
    const copiedTextareas: string[] = []
    const execCommandMock = vi.fn(() => {
      copiedTextareas.push(document.querySelector('textarea')?.value ?? '')
      return true
    })
    Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommandMock })

    const wrapper = track(mount({
      props: { text: { type: String, required: true } },
      template: `<span v-copy="text">正文</span>`,
    }, {
      props: { text: 'fallback-value' },
      global: { directives: { copy: createCopyDirective() } },
    }))
    await wrapper.trigger('click')
    await flushAsync()

    expect(writeTextMock).not.toHaveBeenCalled()
    expect(execCommandMock).toHaveBeenCalledTimes(1)
    expect(execCommandMock).toHaveBeenCalledWith('copy')
    expect(copiedTextareas).toEqual(['fallback-value'])
    expect(messageSuccess).toHaveBeenCalledWith('已复制')
    expect(document.body.querySelector('textarea')).toBeNull()
  })

  it('v-copy 更新绑定值时重绑监听器不重复触发，卸载后移除点击监听', async () => {
    const wrapper = track(mount({
      props: { text: { type: String, required: true } },
      template: `<button v-copy="text">复制</button>`,
    }, {
      props: { text: 'first' },
      global: { directives: { copy: createCopyDirective() } },
    }))

    await wrapper.setProps({ text: 'second' })
    await wrapper.find('button').trigger('click')
    await flushAsync()
    expect(writeTextMock).toHaveBeenCalledTimes(1)
    expect(writeTextMock).toHaveBeenCalledWith('second')

    const el = wrapper.find('button').element
    untrack(wrapper)
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushAsync()
    expect(writeTextMock).toHaveBeenCalledTimes(1)
  })
})

describe('usePopperStack 浮层栈 Esc 仲裁', () => {
  it('Esc 只关闭栈顶且不向下传播，注销栈顶后下一次 Esc 落到新栈顶，全部注销后不再拦截', () => {
    const bottomClose = vi.fn()
    const topClose = vi.fn()
    const offBottom = registerLayer({ close: bottomClose })
    const offTop = registerLayer({ close: topClose })

    const first = pressEscape()
    expect(first.defaultPrevented).toBe(true)
    expect(topClose).toHaveBeenCalledTimes(1)
    expect(topClose).toHaveBeenCalledWith('escape-key')
    expect(bottomClose).not.toHaveBeenCalled()

    offTop()
    const second = pressEscape()
    expect(second.defaultPrevented).toBe(true)
    expect(bottomClose).toHaveBeenCalledTimes(1)
    expect(bottomClose).toHaveBeenCalledWith('escape-key')
    expect(topClose).toHaveBeenCalledTimes(1)

    offBottom()
    const third = pressEscape()
    expect(third.defaultPrevented).toBe(false)
    expect(bottomClose).toHaveBeenCalledTimes(1)
    expect(topClose).toHaveBeenCalledTimes(1)
  })

  it('非栈顶层先注销不影响剩余栈顶，非 Esc 键不触发关闭', () => {
    const bottomClose = vi.fn()
    const middleClose = vi.fn()
    const topClose = vi.fn()
    const offBottom = registerLayer({ close: bottomClose })
    const offMiddle = registerLayer({ close: middleClose })
    registerLayer({ close: topClose })

    offMiddle()
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    document.body.dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(false)
    expect(topClose).not.toHaveBeenCalled()

    pressEscape()
    expect(topClose).toHaveBeenCalledTimes(1)
    expect(middleClose).not.toHaveBeenCalled()
    expect(bottomClose).not.toHaveBeenCalled()
    offBottom()
  })

  it('isOpen=false 的层被跳过；closeOnEscape=false 的栈顶拦截 Esc 且不误关下层', () => {
    const bottomClose = vi.fn()
    const middleClose = vi.fn()
    const topClose = vi.fn()
    let topOpen = true

    registerLayer({ close: bottomClose, isOpen: () => true })
    registerLayer({ close: middleClose, isOpen: () => false })
    const offTop = registerLayer({
      close: topClose,
      isOpen: () => topOpen,
      closeOnEscape: false,
    })

    const blocked = pressEscape()
    expect(blocked.defaultPrevented).toBe(true)
    expect(topClose).not.toHaveBeenCalled()
    expect(middleClose).not.toHaveBeenCalled()
    expect(bottomClose).not.toHaveBeenCalled()

    // 注销不可 Esc 关闭的栈顶后，isOpen=false 的中间层仍被跳过
    offTop()
    pressEscape()
    expect(bottomClose).toHaveBeenCalledTimes(1)
    expect(middleClose).not.toHaveBeenCalled()

    // 关闭但不立即注销的层通过 isOpen 跳过
    topOpen = false
    registerLayer({ close: topClose, isOpen: () => topOpen })
    pressEscape()
    expect(topClose).not.toHaveBeenCalled()
    expect(bottomClose).toHaveBeenCalledTimes(2)
  })
})

describe('回归：上游格式化/复制/层数统计缺陷修复', () => {
  it('formatNumber 精度进位同步更新整数段', () => {
    expect(formatNumber(9.99, { precision: 1 })).toBe('10.0')
    expect(formatNumber(1234.56, { precision: 0 })).toBe('1,235')
  })

  it('formatFileSize 与 formatDuration 拦截 Infinity 非有限数', () => {
    expect(formatFileSize(Number.POSITIVE_INFINITY)).toBe('')
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('')
  })

  it('openOverlayCount 包含 registerOverlayLayer 登记的非 Reka 自绘层', async () => {
    const { registerOverlayLayer, openOverlayCount } = await import('../src/composables/usePopperStack')
    const before = openOverlayCount()
    const off = registerOverlayLayer({ close: () => {} })
    expect(openOverlayCount()).toBe(before + 1)
    off()
    expect(openOverlayCount()).toBe(before)
  })

  it('v-copy 传 { feedback: false } 未给 value 时回退复制元素文本', async () => {
    const written: string[] = []
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { written.push(t) } } })
    const Comp = defineComponent({
      directives: { copy: createCopyDirective() },
      template: `<span class="cp-target" v-copy="{ feedback: false }">  工单 ORD-88  </span>`,
    })
    const w = mount(Comp)
    await w.find('.cp-target').trigger('click')
    await new Promise((r) => setTimeout(r, 10))
    expect(written).toContain('工单 ORD-88')
    w.unmount()
  })
})
