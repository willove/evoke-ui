import { watch, onBeforeUnmount } from 'vue'
import type { WatchSource } from 'vue'
import { registerOverlayLayer } from '../../composables/usePopperStack'

export interface SelfOverlayOptions {
  isOpen: () => boolean
  close: (reason?: string) => void
  el?: () => HTMLElement | null | undefined
  /** 除浮层本体外参与点击命中判定的元素（如触发器容器） */
  extraEls?: Array<() => HTMLElement | null | undefined>
  zIndex?: () => number | undefined
  closeOnEscape?: boolean
}

/** 当前打开的自绘非模态弹层，按注册先后排列，末尾为栈顶 */
const openSelfOverlays: SelfOverlayOptions[] = []

function removeOpenLayer(options: SelfOverlayOptions): void {
  const idx = openSelfOverlays.indexOf(options)
  if (idx >= 0) openSelfOverlays.splice(idx, 1)
}

function layerContains(layer: SelfOverlayOptions, target: Node): boolean {
  const els = [layer.el?.(), ...(layer.extraEls ?? []).map((fn) => fn())]
  return els.some((el) => !!el && (el === target || el.contains(target)))
}

/**
 * 自绘非模态弹层接入共享 Esc 层栈（registerOverlayLayer）：
 * - 打开时同步注册、关闭/卸载时幂等注销，统一由 document capture 监听仲裁 Esc；
 * - 同步维护本地打开顺序，为 clickoutside 提供层叠仲裁（不误关下层、空白点击只关栈顶）。
 */
export function useSelfOverlayLayer(
  openSource: WatchSource<boolean>,
  options: SelfOverlayOptions,
): { shouldCloseOnOutsideClick: (e: Event) => boolean } {
  let unregisterStack: (() => void) | null = null

  function sync(open: boolean) {
    if (open) {
      if (unregisterStack) return
      removeOpenLayer(options)
      openSelfOverlays.push(options)
      unregisterStack = registerOverlayLayer({
        close: (reason) => options.close(reason),
        isOpen: options.isOpen,
        closeOnEscape: options.closeOnEscape !== false,
        el: options.el,
        zIndex: options.zIndex,
      })
    } else {
      if (unregisterStack) {
        unregisterStack()
        unregisterStack = null
      }
      removeOpenLayer(options)
    }
  }

  const stop = watch(openSource, (val) => sync(!!val), { immediate: true, flush: 'sync' })

  onBeforeUnmount(() => {
    stop()
    if (unregisterStack) {
      unregisterStack()
      unregisterStack = null
    }
    removeOpenLayer(options)
  })

  function shouldCloseOnOutsideClick(e: Event): boolean {
    const target = e.target as Node | null
    if (!target) return true
    if ((target as Element).closest?.('[data-reka-popper-content-wrapper]')) return false

    const list = openSelfOverlays.filter((layer) => {
      try {
        return layer.isOpen()
      } catch {
        return false
      }
    })
    const selfIndex = list.indexOf(options)
    if (selfIndex < 0) return true

    for (let i = list.length - 1; i >= 0; i--) {
      if (layerContains(list[i], target)) {
        return selfIndex > i
      }
    }
    return selfIndex === list.length - 1
  }

  return { shouldCloseOnOutsideClick }
}
