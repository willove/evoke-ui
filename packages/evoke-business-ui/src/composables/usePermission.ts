/**
 * usePermission — 权限判定
 *
 * 权限来源优先级：ConfigProvider 注入 > ConfigProvider 镜像 > setPermissions 全局注册
 * 支持三种判定形态：
 * - string：精确匹配，或 `模块:*` 前缀通配（注册表含 'sys:*' 时 'sys:user' 通过）
 * - string[]：任一满足即通过（hasAny 语义）
 * - function：(permissions) => boolean 自定义判定
 *
 * 为什么要有「ConfigProvider 镜像」：v-permission 是全局指令，它的钩子里没有 setup 上下文，
 * inject() 拿不到组件树上的 provider（只会告警并返回 null）。ConfigProvider 在 setup 时把
 * permissions 同步到模块级栈，指令侧改读 hasPermission()，与组件内的 usePermission() 同源。
 */
import { computed, inject, ref } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { configProviderContextKey } from './useConfigProvider'
import type { ConfigProviderContext } from './useConfigProvider'
import { inBrowser } from '../utils/dom'

/** 权限判定入参：精确码 / 任一满足的码表 / 自定义判定 */
export type PermissionRequirement =
  | string
  | string[]
  | ((permissions: string[]) => boolean)
  | null
  | undefined

const globalPermissions: Ref<string[]> = ref([])

// ─── ConfigProvider 镜像（供无 setup 上下文的消费方：v-permission 指令） ───
interface ProviderEntry {
  id: symbol
  list: string[] | undefined
}

const providerStack: ProviderEntry[] = []
const providerPermissions: Ref<string[] | null> = ref(null)

function recomputeProviderPermissions(): void {
  for (let i = providerStack.length - 1; i >= 0; i -= 1) {
    const list = providerStack[i].list
    if (list) {
      providerPermissions.value = list
      return
    }
  }
  providerPermissions.value = null
}

/**
 * 同步一个 ConfigProvider 的权限码表（组件 setup 内调用，响应式跟随）。
 * 未传 permissions 的 provider 不入栈顶，避免遮住外层已声明的码表。
 *
 * 只在浏览器里入栈：镜像服务的是 v-permission 指令，指令没有服务端钩子；而服务端渲染
 * 不会卸载组件、栈永远不出，入栈会让同一进程里后面的渲染读到别的页面（或别的请求）的权限码表。
 */
export function syncProviderPermissions(id: symbol, list?: string[] | null): void {
  if (!inBrowser()) return
  const next = Array.isArray(list) ? list : undefined
  const idx = providerStack.findIndex((entry) => entry.id === id)
  if (idx >= 0) providerStack[idx].list = next
  else providerStack.push({ id, list: next })
  recomputeProviderPermissions()
}

/** provider 卸载时出栈 */
export function clearProviderPermissions(id: symbol): void {
  const idx = providerStack.findIndex((entry) => entry.id === id)
  if (idx >= 0) providerStack.splice(idx, 1)
  recomputeProviderPermissions()
}

/** 全局注册权限码表（未使用 ConfigProvider 时的入口） */
export function setPermissions(list?: string[] | null): void {
  globalPermissions.value = Array.isArray(list) ? list : []
}

function matchPermission(code: string, permissions: string[]): boolean {
  if (permissions.includes(code)) return true
  // 'sys:*' 通配：注册表里的通配项覆盖其前缀下所有权限码
  return permissions.some((p) => p === '*' || (p.endsWith(':*') && code.startsWith(p.slice(0, -1))))
}

function resolve(required: PermissionRequirement, permissions: string[]): boolean {
  if (required == null) return true
  if (typeof required === 'function') return !!required(permissions)
  if (Array.isArray(required)) return required.some((r) => matchPermission(r, permissions))
  return matchPermission(required, permissions)
}

/**
 * 不依赖 inject 的权限判定（指令 / 非 setup 上下文用）。
 * 读的是同一组 ref，放在 watchEffect 里仍是响应式的。
 */
export function hasPermission(required: PermissionRequirement): boolean {
  return resolve(required, providerPermissions.value ?? globalPermissions.value)
}

export function usePermission(): {
  permissions: ComputedRef<string[]>
  has: (required: PermissionRequirement) => boolean
  hasAny: (list: PermissionRequirement) => boolean
  hasAll: (list: string[]) => boolean
} {
  // ConfigProvider 注入的权限表优先
  const injected = inject<ConfigProviderContext | null>(configProviderContextKey, null)
  const permissions = computed(
    () => injected?.permissions?.value ?? providerPermissions.value ?? globalPermissions.value
  )

  function has(required: PermissionRequirement): boolean {
    return resolve(required, permissions.value)
  }
  function hasAny(list: PermissionRequirement): boolean {
    return resolve(list, permissions.value)
  }
  function hasAll(list: string[]): boolean {
    if (!Array.isArray(list)) return has(list)
    return list.every((r) => matchPermission(r, permissions.value))
  }

  return { permissions, has, hasAny, hasAll }
}
