// Vitest 测试环境设置
// 为 jsdom 添加缺失的 API polyfill
import { installConsoleWarningGuard } from './console-warning-guard.js'

installConsoleWarningGuard()

// Node 25+/26 在全局暴露 localStorage 访问器，但未传 --localstorage-file 时值为 undefined；
// jsdom 检测到全局已有同名属性便不再注入 Storage。这里补一个符合 Web Storage 接口的内存实现。
function ensureWebStorage(key) {
  const desc = Object.getOwnPropertyDescriptor(globalThis, key)
  if (desc && 'value' in desc && desc.value && typeof desc.value.setItem === 'function') return
  const proto = {
    get length() { return Object.keys(this).length },
    key(index) { return Object.keys(this)[index] ?? null },
    getItem(name) {
      const prop = String(name)
      return Object.prototype.hasOwnProperty.call(this, prop) ? this[prop] : null
    },
    setItem(name, value) { this[String(name)] = String(value) },
    removeItem(name) { delete this[String(name)] },
    clear() { for (const prop of Object.keys(this)) delete this[prop] },
  }
  // 方法挂在原型上保持不可枚举，写入键为自有可枚举属性，与浏览器 Storage 的 Object.keys 行为一致
  const storage = Object.create(proto)
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: storage })
}
ensureWebStorage('localStorage')
ensureWebStorage('sessionStorage')

// matchMedia polyfill - jsdom 不支持；usePlatform 依赖它初始化移动端状态
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  })
}


// ── Reka UI jsdom polyfills（合入 evoke-business-ui Reka 原语后补充，幂等守卫）──
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
}
if (typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = () => {}
}
for (const method of ['hasPointerCapture', 'setPointerCapture', 'releasePointerCapture']) {
  if (typeof Element.prototype[method] !== 'function') {
    Object.defineProperty(Element.prototype, method, {
      value: method === 'hasPointerCapture' ? () => false : () => {},
      configurable: true,
    })
  }
}
if (typeof window !== 'undefined' && typeof window.PointerEvent === 'undefined') {
  window.PointerEvent = MouseEvent
}
