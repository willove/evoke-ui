/**
 * 基准探针：只用于 examples/evoke-agent-runtime/bench.html（不进入产品包）。
 *
 * 1) Canvas 2D 调用计数 / 可选逐调用耗时：统计首帧、更新、hover、resize 的绘制调用数；
 *    对 2D 图表用顶层 save()→restore() 圈出一帧，得到 renderChart 的真实帧耗时。
 * 2) 资源生命周期跟踪：rAF / 定时器 / ResizeObserver / MutationObserver / 事件监听，
 *    在 destroy 后与挂载前快照做差，验证清理完整。
 * 3) 基准自身的等待（rawSetTimeout / rawRAF）走原始 API，不污染被跟踪资源。
 */
const DRAW_METHODS = [
  'beginPath',
  'closePath',
  'moveTo',
  'lineTo',
  'bezierCurveTo',
  'quadraticCurveTo',
  'arc',
  'arcTo',
  'ellipse',
  'rect',
  'roundRect',
  'fill',
  'stroke',
  'fillRect',
  'strokeRect',
  'clearRect',
  'fillText',
  'strokeText',
  'drawImage',
  'putImageData',
]

const TIMING_ONLY_METHODS = ['createLinearGradient', 'createRadialGradient', 'createPattern', 'measureText']

const state = {
  installed: false,
  timingEnabled: false,
  depth: 0,
  currentFrame: null,
  frames: [],
  waiters: new Set(),
  burst: null,
  drawCallsTotal: 0,
  activeRaf: new Set(),
  activeTimers: new Map(),
  activeObservers: new Set(),
  liveListeners: new Set(),
  listenerIndex: new WeakMap(),
  raw: {},
}

const now = () => performance.now()
const targetName = (target) => {
  if (target === window) return 'window'
  if (target === document) return 'document'
  if (target && target.constructor && target.constructor.name) return target.constructor.name
  return typeof target
}
/** 只把 window/document/仍在文档内的节点计入泄漏；随组件卸载脱离文档的元素监听会随元素回收。 */
function isPersistentListenerTarget(target) {
  if (target === window || target === document) return true
  if (target && typeof target.isConnected === 'boolean') return target.isConnected
  return true
}

function listenerKey(type, options) {
  const capture = typeof options === 'boolean' ? options : Boolean(options && options.capture)
  return `${type}:${capture ? 'capture' : 'bubble'}`
}

function addListenerRecord(target, type, listener, options) {
  if (!target || !listener) return
  let byKey = state.listenerIndex.get(target)
  if (!byKey) {
    byKey = new Map()
    state.listenerIndex.set(target, byKey)
  }
  const key = listenerKey(type, options)
  let set = byKey.get(key)
  if (!set) {
    set = new Map()
    byKey.set(key, set)
  }
  if (set.has(listener)) return
  const record = {
    target,
    type,
    capture: key.endsWith(':capture'),
    once: Boolean(options && typeof options === 'object' && options.once),
  }
  set.set(listener, record)
  state.liveListeners.add(record)
}

function removeListenerRecord(target, type, listener, options) {
  if (!target || !listener) return
  const byKey = state.listenerIndex.get(target)
  if (!byKey) return
  const key = listenerKey(type, options)
  const set = byKey.get(key)
  if (!set || !set.has(listener)) return
  const record = set.get(listener)
  set.delete(listener)
  state.liveListeners.delete(record)
}

function recordFrame(start, drawCalls, drawMs) {
  const end = now()
  const frame = {
    start,
    end,
    duration: end - start,
    drawCalls,
    drawMs,
  }
  state.frames.push(frame)
  if (state.frames.length > 512) state.frames.shift()
  const waiters = [...state.waiters]
  state.waiters.clear()
  for (const waiter of waiters) waiter(frame)
}

function wrapCanvasMethod(proto, name, countAsDraw) {
  const original = proto[name]
  if (typeof original !== 'function') return
  proto[name] = function wrappedCanvasMethod(...args) {
    const frame = state.currentFrame
    const burst = state.burst
    const timing = state.timingEnabled || (frame && frame.timing) || (burst && burst.timing)
    if (countAsDraw) {
      state.drawCallsTotal++
      if (frame) frame.drawCalls++
      if (burst) burst.drawCalls++
    }
    if (!timing) return original.apply(this, args)
    const start = now()
    const result = original.apply(this, args)
    const elapsed = now() - start
    state.lastTimingMs += elapsed
    if (frame) frame.drawMs += elapsed
    if (burst) burst.drawMs += elapsed
    return result
  }
}

export function installProbe() {
  if (state.installed) return probe
  state.installed = true

  // ── 原始 API（基准内部等待 / 计时复用，不走被跟踪通道）──
  state.raw.setTimeout = window.setTimeout.bind(window)
  state.raw.clearTimeout = window.clearTimeout.bind(window)
  state.raw.raf = window.requestAnimationFrame.bind(window)
  state.raw.caf = window.cancelAnimationFrame.bind(window)

  // ── rAF 跟踪：回调执行时自动从活跃集合移除 ──
  window.requestAnimationFrame = function trackedRequestAnimationFrame(callback) {
    let id = 0
    id = state.raw.raf((ts) => {
      state.activeRaf.delete(id)
      callback(ts)
    })
    state.activeRaf.add(id)
    return id
  }
  window.cancelAnimationFrame = function trackedCancelAnimationFrame(id) {
    state.activeRaf.delete(id)
    return state.raw.caf(id)
  }

  // ── 定时器跟踪 ──
  window.setTimeout = function trackedSetTimeout(handler, delay, ...args) {
    let id = 0
    const wrapped = typeof handler === 'function'
      ? (...callArgs) => {
          state.activeTimers.delete(id)
          handler(...callArgs)
        }
      : handler
    id = state.raw.setTimeout(wrapped, delay, ...args)
    // Vue Transition 的 whenTransitionEnds 会挂一个 ~180ms 兜底定时器；它不属于图表实例资源，
    // 清理校验时忽略，避免把 Vue 内部过渡超时误报为泄漏（仍忽略不了真正的 rAF/observer/监听泄漏）。
    let ignored = false
    if (delay >= 100 && delay <= 300) {
      try { ignored = String(new Error().stack || '').includes('whenTransitionEnds') } catch {}
    }
    state.activeTimers.set(id, { kind: 'timeout', delay, ignored })
    return id
  }
  window.clearTimeout = function trackedClearTimeout(id) {
    state.activeTimers.delete(id)
    return state.raw.clearTimeout(id)
  }
  const originalInterval = window.setInterval.bind(window)
  const originalClearInterval = window.clearInterval.bind(window)
  window.setInterval = function trackedSetInterval(handler, delay, ...args) {
    const id = originalInterval(handler, delay, ...args)
    state.activeTimers.set(id, { kind: 'interval', delay })
    return id
  }
  window.clearInterval = function trackedClearInterval(id) {
    state.activeTimers.delete(id)
    return originalClearInterval(id)
  }

  // ── Observer 跟踪 ──
  for (const observerName of ['ResizeObserver', 'MutationObserver']) {
    const NativeObserver = window[observerName]
    if (!NativeObserver) continue
    class TrackedObserver extends NativeObserver {
      constructor(callback) {
        super(callback)
        state.activeObservers.add(this)
        this.__benchObserverName = observerName
      }
      observe(...args) {
        state.activeObservers.add(this)
        return super.observe(...args)
      }
      disconnect() {
        state.activeObservers.delete(this)
        return super.disconnect()
      }
    }
    Object.defineProperty(TrackedObserver, 'name', { value: observerName })
    window[observerName] = TrackedObserver
  }

  // ── 事件监听跟踪（同一 target/type/capture/listener 去重）──
  const originalAdd = EventTarget.prototype.addEventListener
  const originalRemove = EventTarget.prototype.removeEventListener
  EventTarget.prototype.addEventListener = function trackedAddEventListener(type, listener, options) {
    addListenerRecord(this, type, listener, options)
    return originalAdd.call(this, type, listener, options)
  }
  EventTarget.prototype.removeEventListener = function trackedRemoveEventListener(type, listener, options) {
    removeListenerRecord(this, type, listener, options)
    return originalRemove.call(this, type, listener, options)
  }

  // ── Canvas 2D 探针 ──
  state.lastTimingMs = 0
  if (typeof CanvasRenderingContext2D !== 'undefined') {
    const proto = CanvasRenderingContext2D.prototype
    const tracked = new Set([...DRAW_METHODS, ...TIMING_ONLY_METHODS])
    for (const name of tracked) {
      wrapCanvasMethod(proto, name, DRAW_METHODS.includes(name))
    }
    const originalSave = proto.save
    const originalRestore = proto.restore
    proto.save = function trackedSave(...args) {
      if (state.depth === 0 && !state.currentFrame) {
        state.currentFrame = {
          start: now(),
          drawCalls: 0,
          drawMs: 0,
          timing: state.timingEnabled,
        }
      }
      state.depth++
      return originalSave.apply(this, args)
    }
    proto.restore = function trackedRestore(...args) {
      const result = originalRestore.apply(this, args)
      if (state.depth > 0) {
        state.depth--
        if (state.depth === 0 && state.currentFrame) {
          const frame = state.currentFrame
          state.currentFrame = null
          recordFrame(frame.start, frame.drawCalls, frame.drawMs)
        }
      }
      return result
    }
  }

  return probe
}

export const probe = {
  install: installProbe,
  /** 清空帧队列与累计绘制计数（用于下一轮采样前）。 */
  reset() {
    state.frames = []
    state.waiters.clear()
    state.drawCallsTotal = 0
    state.currentFrame = null
    state.depth = 0
    state.lastTimingMs = 0
  },
  /** 不重置计数，仅丢弃旧帧，避免旧帧被 waitForFrame 误取。 */
  clearFrames() {
    state.frames = []
  },
  setTiming(enabled) {
    state.timingEnabled = Boolean(enabled)
  },
  startBurst({ timing = true } = {}) {
    state.burst = { timing: Boolean(timing), drawCalls: 0, drawMs: 0 }
    state.lastTimingMs = 0
  },
  endBurst() {
    const burst = state.burst || { drawCalls: 0, drawMs: 0 }
    state.burst = null
    return burst
  },
  getDrawCalls() {
    return state.drawCallsTotal
  },
  getFrames() {
    return state.frames.slice()
  },
  lastFrame() {
    return state.frames[state.frames.length - 1] || null
  },
  /**
   * 等待下一帧 save/restore 完整渲染。只等待当前帧结束（不用被跟踪的定时器）。
   * 超时返回 null，调用方决定是否记失败。
   */
  waitForFrame(timeout = 500) {
    return new Promise((resolve) => {
      let settled = false
      const waiter = (frame) => {
        if (settled) return
        settled = true
        state.raw.clearTimeout(timer)
        resolve(frame)
      }
      const timer = state.raw.setTimeout(() => {
        if (settled) return
        settled = true
        state.waiters.delete(waiter)
        resolve(null)
      }, timeout)
      state.waiters.add(waiter)
    })
  },
  captureResources() {
    return {
      raf: new Set(state.activeRaf),
      timers: new Set(state.activeTimers.keys()),
      observers: new Set(state.activeObservers),
      listeners: new Set(state.liveListeners),
    }
  },
  /** 对比挂载前快照：只把「新出现且仍存活」的资源算作泄漏（预存定时器触发不算）。 */
  diffResources(before) {
    const raf = [...state.activeRaf].filter((id) => !before.raf.has(id))
    const timers = [...state.activeTimers.entries()]
      .filter(([id, item]) => !before.timers.has(id) && !item.ignored)
      .map(([, item]) => `${item.kind}:${item.delay}`)
    const observers = [...state.activeObservers]
      .filter((observer) => !before.observers.has(observer))
      .map((observer) => observer.__benchObserverName || 'Observer')
    const listeners = [...state.liveListeners]
      .filter((record) => !before.listeners.has(record) && isPersistentListenerTarget(record.target))
      .map((record) => `${targetName(record.target)}:${record.type}${record.capture ? ':capture' : ''}`)
    return {
      rafDelta: raf.length,
      timerDelta: timers.length,
      observerDelta: observers.length,
      listenerDelta: listeners.length,
      leaks: { raf, timers, observers, listeners },
    }
  },
  snapshotResources() {
    return {
      raf: state.activeRaf.size,
      timers: state.activeTimers.size,
      observers: state.activeObservers.size,
      listeners: [...state.liveListeners].filter((record) => isPersistentListenerTarget(record.target)).length,
    }
  },
  describeActive() {
    return {
      raf: state.activeRaf.size,
      timers: [...state.activeTimers.values()].slice(0, 8).map((item) => `${item.kind}:${item.delay}`),
      observers: [...state.activeObservers].slice(0, 8).map((item) => item.__benchObserverName || 'Observer'),
      listeners: [...state.liveListeners]
        .filter((item) => isPersistentListenerTarget(item.target))
        .slice(0, 40)
        .map((item) => `${targetName(item.target)}:${item.type}${item.capture ? ':capture' : ''}${item.once ? ':once' : ''}`),
    }
  },
  rawSetTimeout(fn, delay, ...args) {
    return state.raw.setTimeout(fn, delay, ...args)
  },
  rawRAF(callback) {
    return state.raw.raf(callback)
  },
}
