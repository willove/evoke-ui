/**
 * 焦点圈禁 composable — Dialog / Drawer（非模态 trap-focus）/ Msgbox / ActionSheet 等消费
 * Tab 循环圈禁 + ESC 处理 + 焦点归还（D3 修复：不再依赖 offsetParent，支持 initialFocus/finalFocus 目标）
 */
import { getCurrentInstance, onBeforeUnmount } from 'vue'
import type { Ref } from 'vue'
import { on } from '../utils/events'
import { inBrowser } from '../utils/dom'

const FOCUSABLE_SELECTOR = [
  'button:not([tabindex="-1"])',
  '[href]:not([tabindex="-1"])',
  'input:not([type="hidden"]):not([tabindex="-1"])',
  'select:not([tabindex="-1"])',
  'textarea:not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]:not([tabindex="-1"])',
  'summary:not([tabindex="-1"])',
  'audio[controls]:not([tabindex="-1"])',
  'video[controls]:not([tabindex="-1"])',
  'iframe:not([tabindex="-1"])',
  'area[href]:not([tabindex="-1"])',
].join(',')

/** 全局激活栈：嵌套圈禁时只有最内层（最后激活）响应 Tab / Esc */
const activeTrapStack: symbol[] = []

export interface UseFocusTrapOptions {
  /** ESC 是否退出（默认 true）；false 时 ESC 完全交给上层浮层栈处理 */
  escapeDeactivates?: boolean
  /** ESC 回调 */
  onEscape?: (e: KeyboardEvent) => void
  /** 激活时初始焦点：true 聚焦首个可聚焦元素；HTMLElement 或选择器聚焦指定目标；false 不移动焦点 */
  initialFocus?: boolean | HTMLElement | string
  /** 关闭/停用后归还焦点目标（缺省归还激活前焦点） */
  finalFocus?: HTMLElement | string
}

function isNodeDisabled(node: HTMLElement): boolean {
  return node.hasAttribute('disabled') || (node as HTMLButtonElement).disabled === true
}

/**
 * 可见性判断：排除 hidden、visibility:hidden/collapse、display:none、aria-hidden="true" 与 inert 子树。
 * 不使用 offsetParent（position: fixed 元素及 jsdom 下 offsetParent 恒为 null）。
 */
function isNodeVisible(node: HTMLElement, boundary?: HTMLElement | null): boolean {
  let cur: HTMLElement | null = node
  while (cur) {
    if (cur.hidden || cur.hasAttribute('hidden')) return false
    if (cur.getAttribute('aria-hidden') === 'true') return false
    if ((cur as HTMLElement & { inert?: boolean }).inert === true || cur.hasAttribute('inert')) return false
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        const style = window.getComputedStyle(cur)
        if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false
      } catch {
        /* 分离节点等极端场景忽略样式读取异常 */
      }
    }
    if (cur === boundary) break
    cur = cur.parentElement
  }
  return true
}

export function useFocusTrap(
  containerRef: Ref<HTMLElement | null | undefined>,
  options: UseFocusTrapOptions = {},
): { activate: () => void; deactivate: () => void } {
  const {
    escapeDeactivates = true,
    onEscape,
    initialFocus = true,
    finalFocus,
  } = options

  const myId = Symbol('focus-trap')
  let offKeydown: (() => void) | null = null
  let active = false
  let previouslyFocused: HTMLElement | null = null
  let rafId: number | null = null

  function getFocusableList(): HTMLElement[] {
    const el = containerRef.value
    if (!el) return []
    return Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (node) => !isNodeDisabled(node) && isNodeVisible(node, el),
    )
  }

  /** 是否有位于当前容器之外的 Reka DismissableLayer 开着（更高层 Reka 浮层优先消费 Esc） */
  function hasExternalDismissableLayer(): boolean {
    const el = containerRef.value
    if (!el || typeof document === 'undefined') return false
    const layers = Array.from(document.querySelectorAll<HTMLElement>('[data-dismissable-layer]'))
    return layers.some(
      (layer) =>
        !el.contains(layer) &&
        !layer.contains(el) &&
        layer.getAttribute('data-state') !== 'closed',
    )
  }

  function focusNode(target: HTMLElement | null | undefined): void {
    if (!target || typeof target.focus !== 'function') return
    try {
      target.focus({ preventScroll: true })
    } catch {
      target.focus()
    }
  }

  function onKeydown(evt: Event): void {
    const e = evt as KeyboardEvent
    if (!active) return
    if (activeTrapStack[activeTrapStack.length - 1] !== myId) return
    if (e.defaultPrevented) return

    if (e.key === 'Escape' && escapeDeactivates) {
      if (hasExternalDismissableLayer()) return
      onEscape?.(e)
      if (!e.defaultPrevented) e.preventDefault()
      return
    }
    if (e.key !== 'Tab') return

    const el = containerRef.value
    if (!el) return
    const list = getFocusableList()
    if (!list.length) {
      e.preventDefault()
      focusNode(el)
      return
    }
    const first = list[0]
    const last = list[list.length - 1]
    const current = document.activeElement as HTMLElement | null
    if (e.shiftKey) {
      if (current === first || !current || !el.contains(current)) {
        e.preventDefault()
        focusNode(last)
      }
    } else if (current === last || !current || !el.contains(current)) {
      e.preventDefault()
      focusNode(first)
    }
  }

  function resolveInitialTarget(el: HTMLElement): HTMLElement | null {
    if (initialFocus instanceof HTMLElement) return initialFocus
    if (typeof initialFocus === 'string') {
      return el.querySelector<HTMLElement>(initialFocus) ?? getFocusableList()[0] ?? el
    }
    return getFocusableList()[0] ?? el
  }

  function restoreFocus(): void {
    let target: HTMLElement | null = null
    if (finalFocus instanceof HTMLElement) {
      target = finalFocus
    } else if (typeof finalFocus === 'string') {
      target = document.querySelector<HTMLElement>(finalFocus)
    } else {
      target = previouslyFocused
    }
    previouslyFocused = null
    if (!target || !document.contains(target) || isNodeDisabled(target)) return
    focusNode(target)
  }

  function activate(): void {
    if (active || !inBrowser()) return
    active = true
    const idx = activeTrapStack.indexOf(myId)
    if (idx >= 0) activeTrapStack.splice(idx, 1)
    activeTrapStack.push(myId)
    previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    offKeydown = on(document, 'keydown', onKeydown)
    if (initialFocus !== false) {
      rafId = requestAnimationFrame(() => {
        rafId = null
        if (!active) return
        const el = containerRef.value
        if (!el) return
        focusNode(resolveInitialTarget(el))
      })
    }
  }

  function deactivate(): void {
    if (!active) return
    active = false
    const idx = activeTrapStack.indexOf(myId)
    if (idx >= 0) activeTrapStack.splice(idx, 1)
    if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    if (offKeydown) {
      offKeydown()
      offKeydown = null
    }
    restoreFocus()
  }

  if (getCurrentInstance()) onBeforeUnmount(deactivate)

  return { activate, deactivate }
}
