<template>
  <slot />
</template>

<script setup>
/**
 * EbConfigProvider — 全局配置（size / locale / namespace / platform / themeColor / density）
 * provide configProviderContextKey，子组件经 useConfigProvider/usePlatform 消费
 */
import { computed, inject, provide, toRef, watchEffect, onUnmounted } from 'vue'
import { configProviderContextKey } from '../../composables/useConfigProvider'
import { syncProviderPermissions, clearProviderPermissions } from '../../composables/usePermission'
import {
  setThemeLayer,
  clearThemeLayer,
  loadThemeConfig,
  saveThemeConfig,
} from '../../utils/theme'

const props = defineProps({
  /** 全局尺寸（嵌套时未传则继承外层 Provider，根级回退 default） */
  size: { type: String, default: undefined },
  /** 语言包对象（zhCN / en / ja / zhTW，见 locale/） */
  locale: { type: Object, default: undefined },
  /** 类名前缀（保留扩展位，默认 eb） */
  namespace: { type: String, default: 'eb' },
  /** z-index 基准（保留扩展位） */
  zIndex: { type: Number, default: 2000 },
  /** 容器环境：auto（自动探测）/ desktop / mobile——移动端下 Select、DatePicker 等呈现底部弹出形态 */
  platform: { type: String, default: 'auto' },
  /** 运行时主色（十六进制），注入后全库 7 档梯度自动跟随（默认外观下图表配色以色系为准） */
  themeColor: { type: String, default: undefined },
  /** 全局密度：compact / default / loose（作用于 html[data-eb-density]） */
  density: { type: String, default: undefined },
  /** 权限码表：v-permission 指令 / EbAuth 组件 / usePermission 的判定来源 */
  permissions: { type: Array, default: undefined },
  /** 全局磨砂：开启后容器类组件默认玻璃质感；未传时继承外层 Provider 或宿主全局开关 */
  glass: { type: Boolean, default: undefined },
  /** 运行时语义色（{ success, warning, danger, info } 十六进制），梯度随主色规则自动生成 */
  semantic: { type: Object, default: undefined },
  /** 图表系列色板（≤8 色数组），写入 --ev-color-series-1..8，内嵌图表即时换色 */
  series: { type: Array, default: undefined },
  /** 持久化主题（localStorage）：挂载时若有存档则优先生效，变更时自动保存 */
  persistTheme: { type: Boolean, default: false },
})

const parentConfig = inject(configProviderContextKey, null)
const resolvedSize = computed(() => props.size || parentConfig?.size?.value || 'default')
const resolvedLocale = computed(() => props.locale || parentConfig?.locale?.value || undefined)

provide(configProviderContextKey, {
  size: resolvedSize,
  locale: resolvedLocale,
  namespace: toRef(props, 'namespace'),
  zIndex: toRef(props, 'zIndex'),
  platform: toRef(props, 'platform'),
  permissions: toRef(props, 'permissions'),
})

// v-permission 是全局指令，钩子里没有 setup 上下文（inject 拿不到 provider），
// 这里把 permissions 镜像到模块级栈，指令侧与组件内 usePermission 共用同一份判定
const permissionOwner = Symbol('ebPermissionProvider')
watchEffect(() => syncProviderPermissions(permissionOwner, props.permissions))
onUnmounted(() => clearProviderPermissions(permissionOwner))

// 主题作用于 documentElement（全局语义），但按层登记：后挂载层按字段优先，卸载/清空 prop 时回退到外层或宿主值
const themeOwner = Symbol('ebThemeLayer')
const savedTheme = props.persistTheme ? loadThemeConfig() : null
watchEffect(() => {
  setThemeLayer(themeOwner, {
    primary: savedTheme?.primary || props.themeColor,
    semantic: savedTheme?.semantic || props.semantic,
    series: savedTheme?.series || props.series,
    density: props.density,
    glass: props.glass === undefined ? undefined : Boolean(props.glass),
  })
})
watchEffect(() => {
  if (props.persistTheme && (props.themeColor || props.semantic || props.series)) {
    saveThemeConfig({ primary: props.themeColor, semantic: props.semantic, series: props.series })
  }
})
onUnmounted(() => clearThemeLayer(themeOwner))
</script>
