/**
 * 浮起层栈 — 登记当前打开着的浮起层，供「页面 / 视图切换时一次性收起」使用。
 *
 * 这里说的浮起层是两类脱离内容流的东西：
 *   - popper 系（Tooltip / Popover / Popconfirm / AutoComplete），Teleport 到 body；
 *   - inspector（桌面 fixed 浮在应用壳右缘的详情面板）。
 *
 * 它们都不受页面容器的显隐支配，所以清理只能靠自己：popper 若切换恰好落在
 * Transition 的 leave 期间，容器会以空壳留在 body 上（肉眼看到的「白色块」）；
 * inspector 则是业务只清了数据、忘了关开合，留下一个空的白卡片。
 *
 * 因此提供两个层面的保护：
 *   1. 打开中的浮起层统一登记，页面切换时调用 closeAllPoppers() 立即收起；
 *   2. EbPopper 卸载时强制移除自身节点；EbInspector 无内容时不再显示。
 */
type PopperCloser = () => void

const openPoppers = new Set<PopperCloser>()

/**
 * 登记一个打开中的浮起层，返回注销函数。
 * 由 EbPopper / EbInspector 在显示与隐藏时调用，业务侧无需关心。
 */
export function registerOpenPopper(closer: PopperCloser): () => void {
  openPoppers.add(closer)
  return () => {
    openPoppers.delete(closer)
  }
}

/**
 * 立即收起当前所有打开中的浮起层（popper + inspector）。
 * 适合在路由切换、多步表单换页、工作区切模块等「页面语义变化」的位置调用。
 * @returns 被收起的层数
 */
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
  return closers.length
}

/** 语义更准确的名字：收的是所有浮起层，不只是 popper。closeAllPoppers 保留为别名。 */
export const closeAllOverlays = closeAllPoppers

/** 当前打开中的浮起层数量（调试与测试用） */
export function openPopperCount(): number {
  return openPoppers.size
}

/** openPopperCount 的别名 */
export const openOverlayCount = openPopperCount
