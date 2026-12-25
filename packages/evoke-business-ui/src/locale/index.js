/**
 * Locale 入口（mergeMessages 支持嵌套键级合并）
 */
export { zhCN } from './zh-CN'
export { en, en as enUS } from './en'
export { ja } from './ja'
export { zhTW } from './zh-TW'
export { ko } from './ko'
export { es } from './es'
export { pt } from './pt'

export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Deep-merge locale messages: override leaves replace base, unmentioned base keys are kept. */
export function mergeMessages(base, override) {
  if (!override) return { ...base }
  const result = { ...base }
  for (const [key, value] of Object.entries(override)) {
    if (isPlainObject(value) && isPlainObject(base?.[key])) {
      result[key] = mergeMessages(base[key], value)
    } else if (value !== undefined) {
      result[key] = value
    }
  }
  return result
}


export function useLocaleEntry(name, lang) {
  const languages = { [name]: lang }
  return {
    lang: (n) => languages[n] ?? languages[name],
  }
}
