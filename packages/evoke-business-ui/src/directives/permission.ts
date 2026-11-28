/**
 * v-permission — 权限指令
 *
 * 用法：
 *   v-permission="'sys:user:delete'"                          无权限时隐藏（display: none）
 *   v-permission="{ has: ['a','b'], mode: 'disable' }"        无权限时禁用（保留占位）
 *   v-permission="{ has: 'x', mode: 'remove' }"               无权限时从 DOM 移除（慎用）
 *   v-permission="{ has: (perms) => perms.includes('x') }"    自定义判定
 *
 * mode：
 * - 'hide'（默认）隐藏元素但保留节点。Vue 把元素的 vnode.el 当作插入锚点，
 *   把它从 DOM 移除后，同父级的 v-if 兄弟节点在下一次更新会抛
 *   `NotFoundError: Failed to execute 'insertBefore' on 'Node'`。
 * - 'disable' 保留占位、加 is-permission-disabled 类并置 disabled。
 * - 'remove' 从 DOM 移除——只在确知旁边没有条件渲染兄弟节点时使用。
 *
 * 权限来源：ConfigProvider permissions（经模块级镜像传入，指令钩子里没有 setup 上下文，
 * inject 拿不到）> setPermissions()。权限变化与 binding 值变化都会实时重算。
 */
import { ref, watchEffect } from 'vue'
import type { Directive, DirectiveBinding, Ref, WatchStopHandle } from 'vue'
import { hasPermission } from '../composables/usePermission'
import type { PermissionRequirement } from '../composables/usePermission'

export interface PermissionDirectiveValue {
  /** 权限判定入参：精确码 / 码表 / 自定义判定 */
  has: PermissionRequirement
  mode?: 'hide' | 'disable' | 'remove'
}

export type PermissionValue = string | PermissionDirectiveValue | null | undefined

const HIDDEN_CLASS = 'is-permission-hidden'
const DISABLED_CLASS = 'is-permission-disabled'

type PermissionEl = HTMLElement & {
  __evPermissionStop?: WatchStopHandle | null
  __evPermissionBinding?: Ref<DirectiveBinding<PermissionValue>> | null
  /** 第一次隐藏前的内联 display，恢复时原样写回 */
  __evPermissionDisplay?: string
}

function apply(el: PermissionEl, binding: DirectiveBinding<PermissionValue>): void {
  const value = binding.value
  const isConfig = typeof value === 'object' && value !== null
  const mode = (isConfig ? value.mode : undefined) || 'hide'
  const required = isConfig ? value.has : value
  const allowed = hasPermission(required)

  if (allowed) {
    el.classList.remove(HIDDEN_CLASS, DISABLED_CLASS)
    el.style.pointerEvents = ''
    el.removeAttribute('aria-hidden')
    el.removeAttribute('aria-disabled')
    if (el.__evPermissionDisplay !== undefined) {
      el.style.display = el.__evPermissionDisplay
      el.__evPermissionDisplay = undefined
    }
    if (mode === 'disable' && 'disabled' in el) (el as HTMLInputElement).disabled = false
    return
  }

  if (mode === 'remove') {
    el.parentNode?.removeChild(el)
    return
  }

  if (mode === 'disable') {
    el.classList.add(DISABLED_CLASS)
    el.style.pointerEvents = 'none'
    el.setAttribute('aria-disabled', 'true')
    if ('disabled' in el) (el as HTMLInputElement).disabled = true
    return
  }

  // 默认：隐藏而不是移除（锚点稳定，v-if 兄弟节点不会再崩）
  if (el.__evPermissionDisplay === undefined) el.__evPermissionDisplay = el.style.display
  el.style.display = 'none'
  el.classList.add(HIDDEN_CLASS)
  el.setAttribute('aria-hidden', 'true')
}

export function createPermissionDirective(): Directive<PermissionEl, PermissionValue> {
  return {
    mounted(el, binding) {
      // 片段根组件给到的是注释/文本锚点，没有可隐藏的盒子，跳过
      if (!el || el.nodeType !== 1) return
      const current = ref(binding)
      el.__evPermissionBinding = current
      el.__evPermissionStop = watchEffect(() => apply(el, current.value))
    },
    updated(el, binding) {
      // binding 是每次更新新建的普通对象，必须换掉引用 watchEffect 才会重跑，
      // 否则模板里的动态权限码（v-permission="cond ? 'a' : 'b'"）永远停在挂载时的值
      if (el.__evPermissionBinding) el.__evPermissionBinding.value = binding
    },
    unmounted(el) {
      el.__evPermissionStop?.()
      el.__evPermissionStop = null
      el.__evPermissionBinding = null
    },
  }
}
