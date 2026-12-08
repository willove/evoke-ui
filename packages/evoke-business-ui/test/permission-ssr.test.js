import { describe, it, expect, vi, afterEach } from 'vitest'
import { h, defineComponent } from 'vue'
import { renderToString } from 'vue/server-renderer'
import EbConfigProvider from '../src/components/config-provider/index.vue'
import { usePermission, setPermissions } from '../src/index'
import { hasPermission, syncProviderPermissions, clearProviderPermissions } from '../src/composables/usePermission'

/**
 * 权限镜像在服务端渲染下的隔离
 *
 * v-permission 指令读的权限镜像是模块级的栈，靠 ConfigProvider 卸载时出栈。
 * 服务端渲染不会卸载组件，栈一旦入栈就留在进程里：同一进程接着渲染的页面
 * （真实 SSR 服务里就是下一个请求）会读到上一个页面的权限码表。
 */
const Probe = defineComponent({
  setup() {
    const { has } = usePermission()
    return () => h('span', has('order:delete') ? '有权限' : '无权限')
  },
})

/** 模拟服务端环境（没有 window / document）跑一次渲染 */
async function renderOnServer(vnode) {
  vi.stubGlobal('window', undefined)
  vi.stubGlobal('document', undefined)
  try {
    return await renderToString(vnode)
  } finally {
    vi.unstubAllGlobals()
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  setPermissions([])
})

describe('ConfigProvider 权限镜像与服务端渲染', () => {
  it('服务端渲染时 provider 内的组件照常拿到注入的权限码表', async () => {
    const html = await renderOnServer(
      h(EbConfigProvider, { permissions: ['order:delete'] }, () => h(Probe)),
    )
    expect(html).toContain('有权限')
  })

  it('同一进程接着渲染不带 provider 的页面，读不到上一个页面的权限码表', async () => {
    await renderOnServer(
      h(EbConfigProvider, { permissions: ['order:delete'] }, () => h(Probe)),
    )
    const next = await renderOnServer(h(Probe))
    expect(next).toContain('无权限')
    expect(hasPermission('order:delete')).toBe(false)
  })

  it('浏览器里 provider 的权限码表照常进镜像，出栈后清掉', () => {
    const id = Symbol('provider')
    syncProviderPermissions(id, ['order:delete'])
    expect(hasPermission('order:delete')).toBe(true)
    clearProviderPermissions(id)
    expect(hasPermission('order:delete')).toBe(false)
  })
})
