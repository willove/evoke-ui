import { onMounted, onBeforeUnmount } from 'vue'

/**
 * 把菜单项内图标的本体宽度写入 `--eb-menu-item-icon-size`
 *
 * 折叠态图标定位是 `padding-left: calc((100% - 图标宽) / 2)`：用 100% 跟随容器
 * 实时宽度（侧栏 64 / 80 / 任意定制都能对准），但图标宽 CSS 拿不到——eb-icon
 * 默认 16px，宿主实际常传 18 / 20 / 24，写死会偏 (图标宽-16)/2。
 * 故在这里实测一次（并在图标被替换、size 变更时同步）。
 * SSR 下不执行，回落到 CSS 默认值 16px。
 */
export function useIconSize(rootRef) {
  let observer = null
  let mutation = null

  const findIcon = () => {
    const root = rootRef.value
    if (!root) return null
    // 文字已由 label.js 归一化成 span，首个非 span 子元素即图标
    return Array.prototype.find.call(root.children, (el) => el.tagName !== 'SPAN') ?? null
  }

  const sync = () => {
    const root = rootRef.value
    const icon = findIcon()
    if (!root || !icon) return
    const width = icon.getBoundingClientRect().width
    // 图标异步加载完成前宽度为 0，不写值，避免把中轴算歪
    if (width > 0) root.style.setProperty('--eb-menu-item-icon-size', `${width}px`)
  }

  const observeIcon = () => {
    if (typeof ResizeObserver === 'undefined') return
    observer?.disconnect()
    const icon = findIcon()
    if (!icon) return
    observer = new ResizeObserver(sync)
    observer.observe(icon)
  }

  onMounted(() => {
    sync()
    observeIcon()
    if (typeof MutationObserver === 'undefined') return
    // 图标被条件渲染替换时重新挂观察
    mutation = new MutationObserver(() => {
      observeIcon()
      sync()
    })
    mutation.observe(rootRef.value, { childList: true })
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    mutation?.disconnect()
  })
}
