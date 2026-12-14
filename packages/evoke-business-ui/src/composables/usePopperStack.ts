/**
 * 浮层栈 — 登记当前打开着的浮层，供「页面 / 视图切换时一次性收起」使用。
 *
 * 浮层一律 Teleport 到 body，不受页面容器 v-show / v-if 之外的路径影响。
 * 组件被卸载时 Vue 会带走它的 Teleport 内容，但若切换恰好落在 Transition 的
 * leave 期间，容器可能以空壳留在 body 上——肉眼看到的「白色块」。
 *
 * 因此提供两个层面的保护：
 *   1. 打开中的浮层统一登记，页面切换时调用 closeAllPoppers() 立即收起；
 *   2. EbPopper 卸载时强制移除自身节点，避免 leave 挂起留下空壳。
 */
type PopperCloser = () => void

const openPoppers = new Set<PopperCloser>()

/**
 * 登记一个打开中的浮层，返回注销函数。
 * 由 EbPopper 在 show 变 true / false 时调用，业务侧无需关心。
 */
export function registerOpenPopper(closer: PopperCloser): () => void {
  openPoppers.add(closer)
  return () => {
    openPoppers.delete(closer)
  }
}

/**
 * 立即收起当前所有打开中的浮层。
 * 适合在路由切换、多步表单换页、工作区切模块等「页面语义变化」的位置调用。
 * @returns 被收起的浮层数量
 */
export function closeAllPoppers(): number {
  const closers = [...openPoppers]
  openPoppers.clear()
  closers.forEach((close) => {
    try {
      close()
    } catch {
      /* 单个浮层关闭失败不应阻断其余浮层 */
    }
  })
  return closers.length
}

/** 当前打开中的浮层数量（调试与测试用） */
export function openPopperCount(): number {
  return openPoppers.size
}
