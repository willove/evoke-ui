import { THEME_PRESETS } from '../settings'

/** 读取真实计算后的 CSS 变量色值，供 canvas 图表使用（避免把 var() 字符串直接传给 canvas） */
export function readTokenColor(name) {
  if (typeof window === 'undefined') return THEME_PRESETS[0].value
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || THEME_PRESETS[0].value
}
