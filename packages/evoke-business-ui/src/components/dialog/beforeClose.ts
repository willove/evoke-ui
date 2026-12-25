/**
 * 关闭前拦截双协议桥接：
 * - 上游协议：beforeClose(done) → 调用 done() 关闭；不调用则阻止
 * - next/新协议：beforeClose(details) → 读取 details.reason，调用 details.cancel() 取消
 * 传入一个本身可调用（等价 done）、同时挂载 cancel/reason/isCanceled/done 的对象。
 */

export interface BeforeCloseHandle {
  (): void
  cancel: () => void
  readonly reason: string
  readonly isCanceled: boolean
  done: () => void
}

export type BeforeCloseFn = (details: BeforeCloseHandle) => unknown

export interface CloseRequestPayload {
  reason: string
  cancel: () => void
  isCanceled?: boolean
}

export interface CloseGateOptions {
  beforeClose?: BeforeCloseFn
  reason: string
  commit: () => void
  /** 同步通知底层（如 Reka details.cancel）本次关闭被暂缓/取消 */
  onCancel?: () => void
  /** 在 beforeClose 之前同步触发（如 Drawer closeRequest 事件） */
  onRequest?: (payload: CloseRequestPayload) => void
}

export function runCloseGate(options: CloseGateOptions): void {
  const { beforeClose, reason, commit, onCancel, onRequest } = options
  let committed = false
  let canceled = false

  const doCommit = () => {
    if (committed || canceled) return
    committed = true
    commit()
  }
  const doCancel = () => {
    if (committed || canceled) return
    canceled = true
    onCancel?.()
  }

  const handle = Object.assign(doCommit, {
    cancel: doCancel,
    reason,
    get isCanceled() {
      return canceled
    },
    done: doCommit,
  }) as BeforeCloseHandle

  const payload: CloseRequestPayload = {
    reason,
    cancel: doCancel,
    get isCanceled() {
      return canceled
    },
  }
  onRequest?.(payload)
  if (committed || canceled) return

  if (!beforeClose) {
    doCommit()
    return
  }

  let ret: unknown
  try {
    ret = beforeClose(handle)
  } catch {
    doCancel()
    return
  }
  if (committed || canceled) return
  if (ret === false) {
    doCancel()
    return
  }
  if (ret === true) {
    doCommit()
    return
  }
  if (ret && typeof (ret as PromiseLike<unknown>).then === 'function') {
    onCancel?.()
    Promise.resolve(ret).then(
      (res) => {
        if (committed || canceled) return
        if (res === true) doCommit()
        else doCancel()
      },
      () => doCancel(),
    )
    return
  }

  // 同步未调用 done()/cancel()：先同步阻止本次立即关闭（不置 canceled，允许稍后异步 done() 生效）；
  // 若调用方始终不调用 done()，则维持打开（上游语义）。
  onCancel?.()
}
