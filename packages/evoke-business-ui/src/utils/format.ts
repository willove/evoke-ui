/**
 * B 端格式化工具 — 与组件零耦合，可独立按需引入
 * import { formatNumber } from '@wil-works/evoke-business-ui'
 */

export interface FormatNumberOptions {
  precision?: number
  separator?: string
  decimalSeparator?: string
}

export interface FormatFileSizeOptions {
  precision?: number
  base?: 1024 | 1000
}

export interface FormatDurationOptions {
  forceHours?: boolean
}

export interface FormatPercentOptions {
  precision?: number
}

/** 补零 */
function pad(num: number, len = 2): string {
  return String(Math.abs(num)).padStart(len, '0')
}

/**
 * 数字格式化：千分位 + 精度
 * @returns 非法输入原样返回 String(value)
 */
export function formatNumber(value: number, options: FormatNumberOptions = {}): string {
  const { precision, separator = ',', decimalSeparator = '.' } = options
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return String(value ?? '')
  }
  let [int, decimal] = String(value).split('.')
  if (precision != null) {
    const parts = value.toFixed(precision).split('.')
    int = parts[0]
    decimal = parts[1]
  }
  if (separator) {
    int = int.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
  }
  return decimal != null ? `${int}${decimalSeparator}${decimal}` : int
}

/**
 * 文件大小格式化：1536 → '1.5 KB'
 */
export function formatFileSize(bytes: number, options: FormatFileSizeOptions = {}): string {
  const { precision = 1, base = 1024 } = options
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  let idx = 0
  let size = bytes
  while (size >= base && idx < units.length - 1) {
    size /= base
    idx += 1
  }
  if (idx === 0) return `${Math.round(size)} B`
  return `${size.toFixed(precision)} ${units[idx]}`
}

/**
 * 日期格式化：pattern 支持 YYYY MM DD HH mm ss SSS
 */
export function formatDate(date: Date | number | string, pattern = 'YYYY-MM-DD HH:mm:ss'): string {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  return pattern
    .replace(/YYYY/g, String(d.getFullYear()))
    .replace(/MM/g, pad(d.getMonth() + 1))
    .replace(/DD/g, pad(d.getDate()))
    .replace(/HH/g, pad(d.getHours()))
    .replace(/mm/g, pad(d.getMinutes()))
    .replace(/ss/g, pad(d.getSeconds()))
    .replace(/SSS/g, pad(d.getMilliseconds(), 3))
}

/**
 * 相对时间：刚刚 / 3 分钟前 / 2 小时后 / 昨天 14:30 / 明天 09:00 / 3 月 5 日 / 2026-01-05
 * 方向由差值符号决定（过去「前」、将来「后」）；
 * 跨天用日历日差判断昨天/明天，而不是「不足 48 小时就算昨天」——那样 47 小时前会被写成昨天。
 */
export function formatRelativeTime(date: Date | number | string, now: Date | number = Date.now()): string {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const nowDate = now instanceof Date ? now : new Date(now)
  if (Number.isNaN(nowDate.getTime())) return ''
  const diff = nowDate.getTime() - d.getTime()
  const abs = Math.abs(diff)
  const MIN = 60 * 1000
  const HOUR = 60 * MIN
  const DAY = 24 * HOUR
  const dir = diff < 0 ? '后' : '前'
  if (abs < 30 * 1000) return '刚刚'
  if (abs < HOUR) return `${Math.max(1, Math.round(abs / MIN))} 分钟${dir}`
  if (abs < DAY) return `${Math.max(1, Math.round(abs / HOUR))} 小时${dir}`
  const dayStart = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const dayDelta = Math.round((dayStart(d) - dayStart(nowDate)) / DAY)
  if (dayDelta === 1) return `明天 ${pad(d.getHours())}:${pad(d.getMinutes())}`
  if (dayDelta === -1) return `昨天 ${pad(d.getHours())}:${pad(d.getMinutes())}`
  if (d.getFullYear() === nowDate.getFullYear()) {
    return `${d.getMonth() + 1} 月 ${d.getDate()} 日`
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * 时长格式化：秒 → '03:25' / '01:02:03'
 */
export function formatDuration(seconds: number, options: FormatDurationOptions = {}): string {
  const { forceHours = false } = options
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return ''
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 || forceHours
    ? `${pad(h)}:${pad(m)}:${pad(s)}`
    : `${pad(m)}:${pad(s)}`
}

/**
 * 千分比/百分数：0.1234 → '12.34%'
 */
export function formatPercent(ratio: number, options: FormatPercentOptions = {}): string {
  const { precision = 2 } = options
  if (typeof ratio !== 'number' || Number.isNaN(ratio) || !Number.isFinite(ratio)) return ''
  return `${(ratio * 100).toFixed(precision)}%`
}
