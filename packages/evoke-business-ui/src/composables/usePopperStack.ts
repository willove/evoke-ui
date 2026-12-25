/**
 * 浮起层栈 — 页面切换批量收起 + 非 Reka 浮层 Esc 栈仲裁。
 * Reka 原语（Dialog/Drawer/Popover/Select/DropdownMenu 等）自带 DismissableLayer 栈，
 * 不在本栈重复注册；本栈仅登记自绘弹层（DatePicker 面板、Cascader、Inspector、ActionSheet 等），
 * 用单一 document capture 监听保证按一次 Esc 只关闭最顶层，且不冒泡到底层 Dialog。
 */
type PopperCloser = () => void

const openPoppers = new Set<PopperCloser>()

export interface OverlayLayerEntry {
  close: (reason?: string) => void
  isOpen?: () => boolean
  closeOnEscape?: boolean
  el?: () => HTMLElement | null | undefined
  zIndex?: () => number | undefined
}

const overlayLayers: OverlayLayerEntry[] = []
let stackListenerAttached = false

function hasHigherRekaLayer(top: OverlayLayerEntry): boolean {
  const topZ = top.zIndex?.() ?? (top.el?.() ? Number.parseInt(getComputedStyle(top.el()!).zIndex, 10) || 0 : 0)
  if (!topZ) return false
  const candidates = document.querySelectorAll('[data-reka-popper-content-wrapper], [data-state="open"][role="dialog"], [role="menu"][data-state="open"]')
  for (const node of candidates) {
    const el = node as HTMLElement
    const inner = (el.firstElementChild as HTMLElement | null) || el
    const z = Number.parseInt(getComputedStyle(el).zIndex || getComputedStyle(inner).zIndex, 10) || 0
    if (z > topZ && inner.contains(document.activeElement)) return true
  }
  return false
}

function onDocumentKeydownCapture(e: KeyboardEvent): void {
  if (e.key !== 'Escape' || e.defaultPrevented) return
  // 若上方有更高 z-index 且正在交互的 Reka 层，交给 Reka 自己的层栈处理
  for (let i = overlayLayers.length - 1; i >= 0; i--) {
    const layer = overlayLayers[i]
    if (layer.isOpen && !layer.isOpen()) continue
    if (hasHigherRekaLayer(layer)) return
    break
  }
  for (let i = overlayLayers.length - 1; i >= 0; i--) {
    const layer = overlayLayers[i]
    if (layer.isOpen && !layer.isOpen()) continue
    if (layer.closeOnEscape === false) {
      // 栈顶不可 Esc 关闭时也不放给下层 Dialog 误关
      e.preventDefault()
      e.stopPropagation()
      return
    }
    e.preventDefault()
    e.stopPropagation()
    layer.close('escape-key')
    return
  }
}

function syncListener(): void {
  if (typeof document === 'undefined') return
  if (overlayLayers.length > 0 && !stackListenerAttached) {
    document.addEventListener('keydown', onDocumentKeydownCapture, true)
    stackListenerAttached = true
  } else if (overlayLayers.length === 0 && stackListenerAttached) {
    document.removeEventListener('keydown', onDocumentKeydownCapture, true)
    stackListenerAttached = false
  }
}

/** 登记一个非 Reka 自绘弹层，返回注销函数（关闭或组件卸载时务必调用）。 */
export function registerOverlayLayer(entry: OverlayLayerEntry): () => void {
  if (!overlayLayers.includes(entry)) {
    overlayLayers.push(entry)
    syncListener()
  }
  let off = false
  return () => {
    if (off) return
    off = true
    const idx = overlayLayers.indexOf(entry)
    if (idx >= 0) overlayLayers.splice(idx, 1)
    syncListener()
  }
}

export function registerOpenPopper(closer: PopperCloser): () => void {
  openPoppers.add(closer)
  return () => {
    openPoppers.delete(closer)
  }
}

export function closeAllPoppers(): number {
  const closers = [...openPoppers]
  openPoppers.clear()
  closers.forEach((close) => {
    try {
      close()
    } catch {
      /* 单个层关闭失败不应阻断其余 */
    }
  })

  // 同一弹层可能同时登记在 openPoppers 与 overlayLayers：前一步已同步关掉的层跳过，避免重复计数
  const layers = [...overlayLayers]
  overlayLayers.length = 0
  let closedLayers = 0
  for (const layer of layers) {
    if (layer.isOpen && !layer.isOpen()) continue
    try {
      layer.close('close-all')
      closedLayers++
    } catch {
      /* ignore */
    }
  }
  for (const layer of layers) {
    const idx = overlayLayers.indexOf(layer)
    if (idx >= 0) overlayLayers.splice(idx, 1)
  }
  syncListener()
  return closers.length + closedLayers
}

export const closeAllOverlays = closeAllPoppers

export function openPopperCount(): number {
  return openPoppers.size
}

export function openOverlayCount(): number {
  return openPoppers.size + overlayLayers.filter((l) => !l.isOpen || l.isOpen()).length
}
