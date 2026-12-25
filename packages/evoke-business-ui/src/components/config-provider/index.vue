<template>
  <RekaConfigProvider
    :dir="props.dir"
    :teleport-to="props.teleportTo"
    :nonce="props.nonce"
  >
    <slot />
  </RekaConfigProvider>
</template>

<script setup lang="ts">
/**
 * EbConfigProvider — 全局配置（size / locale / density / dir / themeColor / platform）
 * D6 修复：嵌套 locale 按键深度合并（内层覆盖优先，缺键继承外层而非掉回中文）
 */
import { computed, inject, provide, toRef, watchEffect, onUnmounted } from 'vue'
import { ConfigProvider as RekaConfigProvider } from 'reka-ui'
import { configProviderContextKey, type Size, type PlatformMode } from '../../composables/useConfigProvider'
import { mergeMessages, zhCN, type LocaleMessages } from '../../locale'
import { syncProviderPermissions, clearProviderPermissions } from '../../composables/usePermission'
import {
  setThemeLayer,
  clearThemeLayer,
  loadThemeConfig,
  saveThemeConfig,
} from '../../utils/theme'

defineOptions({ name: 'EbConfigProvider' })

const props = withDefaults(
  defineProps<{
    size?: Size
    locale?: LocaleMessages
    /** next 别名：局部语言包（等价于 locale，深度合并到父级） */
    messages?: LocaleMessages
    namespace?: string
    zIndex?: number
    platform?: PlatformMode
    themeColor?: string
    density?: string
    dir?: 'ltr' | 'rtl'
    teleportTo?: string | HTMLElement
    nonce?: string
    permissions?: string[]
    glass?: boolean
    semantic?: Record<string, string>
    series?: string[]
    persistTheme?: boolean
  }>(),
  {
    size: undefined,
    locale: undefined,
    messages: undefined,
    namespace: 'eb',
    zIndex: 2000,
    platform: 'auto',
    themeColor: undefined,
    density: undefined,
    dir: undefined,
    teleportTo: undefined,
    nonce: undefined,
    permissions: undefined,
    glass: undefined,
    semantic: undefined,
    series: undefined,
    persistTheme: false,
  },
)

const parentConfig = inject(configProviderContextKey, null)
const resolvedSize = computed(() => props.size || parentConfig?.size?.value || 'default')
const resolvedDensity = computed(() => props.density || parentConfig?.density?.value || 'default')
const resolvedDir = computed(() => props.dir || parentConfig?.dir?.value || 'ltr')

function toEbTree(msg?: LocaleMessages): LocaleMessages {
  if (!msg) return {}
  const raw = msg as Record<string, unknown>
  const topRest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (k !== 'name' && k !== 'eb') topRest[k] = v
  }
  return mergeMessages(topRest as LocaleMessages, (raw.eb as LocaleMessages) || {})
}

const resolvedLocale = computed<LocaleMessages>(() => {
  const parentLoc = (parentConfig?.locale?.value as LocaleMessages) || zhCN
  const parentRaw = parentLoc as Record<string, unknown>
  const parentEb = (parentRaw.eb as LocaleMessages) || parentLoc
  const mergedEb = mergeMessages(
    mergeMessages((zhCN as LocaleMessages).eb as LocaleMessages, parentEb),
    mergeMessages(toEbTree(props.locale), toEbTree(props.messages)),
  )
  // 保留顶层 name 与 chat 等 eb 之外的命名空间，供 evoke-chat 等衍生包消费
  const rootExtra: Record<string, unknown> = { ...parentRaw }
  for (const src of [props.locale, props.messages]) {
    const raw = src as Record<string, unknown> | undefined
    if (!raw) continue
    for (const [k, v] of Object.entries(raw)) {
      if (k !== 'name' && k !== 'eb' && v !== undefined) rootExtra[k] = v
    }
  }
  const resolvedName =
    (props.locale as Record<string, unknown> | undefined)?.name ||
    (props.messages as Record<string, unknown> | undefined)?.name ||
    parentRaw.name ||
    (zhCN as Record<string, unknown>).name
  return { ...rootExtra, name: resolvedName, eb: mergedEb } as LocaleMessages
})

provide(configProviderContextKey, {
  size: resolvedSize,
  locale: resolvedLocale,
  density: resolvedDensity,
  dir: resolvedDir,
  namespace: toRef(props, 'namespace'),
  zIndex: toRef(props, 'zIndex'),
  platform: toRef(props, 'platform'),
  permissions: toRef(props, 'permissions'),
} as never)

const permissionOwner = Symbol('ebPermissionProvider')
watchEffect(() => syncProviderPermissions(permissionOwner, props.permissions))
onUnmounted(() => clearProviderPermissions(permissionOwner))

const themeOwner = Symbol('ebThemeLayer')
const savedTheme = props.persistTheme ? loadThemeConfig() : null
watchEffect(() => {
  setThemeLayer(themeOwner, {
    primary: savedTheme?.primary || props.themeColor,
    semantic: savedTheme?.semantic || props.semantic,
    density: props.density as 'compact' | 'default' | 'loose' | undefined,
    glass: props.glass === undefined ? undefined : Boolean(props.glass),
  })
})
watchEffect(() => {
  if (props.persistTheme && (props.themeColor || props.semantic || props.series)) {
    saveThemeConfig({ primary: props.themeColor, semantic: props.semantic } as never)
  }
})
onUnmounted(() => clearThemeLayer(themeOwner))
</script>
