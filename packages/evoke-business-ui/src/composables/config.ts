import { computed, inject, provide, type InjectionKey, type Ref } from 'vue'
import { zhCN, mergeMessages, type LocaleMessages } from '../locale'
import { configProviderContextKey, type ConfigProviderContext } from './useConfigProvider'

export type ComponentSize = 'small' | 'default' | 'large'
export type Density = 'compact' | 'default' | 'loose'

export interface BusinessNextConfig {
  size: Ref<ComponentSize>
  density: Ref<Density>
  messages: Ref<LocaleMessages>
}

export const configKey: InjectionKey<BusinessNextConfig> = Symbol('eb-next-config')

function lookupStr(root: unknown, segments: string[]): string | undefined {
  let value: unknown = root
  for (const key of segments) {
    if (value === null || value === undefined || typeof value !== 'object') return undefined
    value = (value as Record<string, unknown>)[key]
  }
  return typeof value === 'string' ? value : undefined
}

function formatMsg(text: string, params?: Record<string, unknown> | unknown[]): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (raw, name: string) => {
    if (Array.isArray(params)) {
      const idx = ['total', 'checked'].indexOf(name)
      return idx >= 0 && params[idx] !== undefined ? String(params[idx]) : raw
    }
    return params[name] !== undefined ? String(params[name]) : raw
  })
}

export function extractEbLocale(msg?: LocaleMessages | Record<string, unknown>): LocaleMessages {
  if (!msg) return {}
  const raw = msg as Record<string, unknown>
  const topRest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (k !== 'name' && k !== 'eb') topRest[k] = v
  }
  return mergeMessages(topRest as LocaleMessages, (raw.eb as LocaleMessages) || {})
}

export function createConfigState(options: {
  size?: Ref<ComponentSize | undefined>
  density?: Ref<Density | undefined>
  messages?: Ref<LocaleMessages | undefined>
}): BusinessNextConfig {
  const parentCtx = inject(configProviderContextKey, null)
  const parentNext = inject(configKey, null)
  const size = computed<ComponentSize>(() =>
    (options.size?.value as ComponentSize) ||
    parentNext?.size.value ||
    (parentCtx?.size.value as ComponentSize) ||
    'default',
  )
  const density = computed<Density>(() => options.density?.value || parentNext?.density.value || 'default')
  const messages = computed<LocaleMessages>(() => {
    const parentEb =
      (parentNext?.messages.value.eb as LocaleMessages) ||
      extractEbLocale(parentCtx?.locale.value as LocaleMessages)
    const mergedEb = mergeMessages(
      mergeMessages((zhCN as Record<string, unknown>).eb as LocaleMessages, parentEb),
      extractEbLocale(options.messages?.value),
    )
    return { eb: mergedEb }
  })
  provide(configProviderContextKey, {
    size,
    locale: messages as Ref<LocaleMessages>,
    density: density as Ref<string>,
    namespace: computed(() => 'eb'),
    platform: computed<import('./useConfigProvider').PlatformMode>(() => 'auto'),
  })
  const state: BusinessNextConfig = { size, density, messages }
  provide(configKey, state)
  return state
}

export function useConfig(): BusinessNextConfig & { t: (path: string, params?: Record<string, string | number> | unknown[]) => string } {
  const parentNext = inject(configKey, null)
  const ctx = inject<ConfigProviderContext | null>(configProviderContextKey, null)
  const messages = computed<LocaleMessages>(() => {
    if (parentNext) return parentNext.messages.value
    const loc = ctx?.locale.value as LocaleMessages | undefined
    if (!loc) return zhCN as LocaleMessages
    return { eb: mergeMessages((zhCN as Record<string, unknown>).eb as LocaleMessages, extractEbLocale(loc)) }
  })
  function t(path: string, params?: Record<string, string | number> | unknown[]): string {
    const segs = path.split('.')
    const loc = messages.value as Record<string, unknown>
    const found =
      lookupStr(loc?.eb, segs) ??
      lookupStr(loc, segs) ??
      lookupStr((zhCN as Record<string, unknown>).eb, segs)
    return formatMsg(found ?? path, params)
  }
  const size = parentNext?.size ?? (ctx?.size as Ref<ComponentSize>) ?? computed<ComponentSize>(() => 'default')
  const density = parentNext?.density ?? computed<Density>(() => 'default')
  return { size, density, messages: messages as Ref<LocaleMessages>, t }
}
