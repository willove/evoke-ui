import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import EbPopper from '../src/components/popper/index.vue'
import { closeAllPoppers, openPopperCount } from '../src/composables/usePopperStack'

/**
 * 浮层栈契约 —— 浮层都 Teleport 到 body，页面/视图切换时不该指望
 * 「父组件恰好在同一帧被 v-if 卸载」这一条路径：
 *
 *   · 切换若落在 Transition 的 leave 期间，容器会以空壳留在 body 上（白块）；
 *   · 用 v-show / keep-alive 切页时父组件根本不卸载，浮层会一直挂着。
 *
 * 因此浮层打开即登记，页面切换调用 closeAllPoppers() 一次收起；
 * 同时卸载时同步摘除节点，避免 leave 挂起留下空壳。
 */

const wait = (ms = 40) => new Promise((r) => setTimeout(r, ms))
const mounted = []

function mountPopper(props = {}) {
  const w = mount(EbPopper, {
    props: { trigger: 'manual', visible: true, ...props },
    slots: {
      trigger: '<button class="t">触发</button>',
      default: '<div class="c">浮层内容</div>',
    },
    attachTo: document.body,
  })
  mounted.push(w)
  return w
}

const popperNodes = () => document.querySelectorAll('.eb-popper').length

afterEach(async () => {
  mounted.splice(0).forEach((w) => w.unmount())
  closeAllPoppers()
  await wait(30)
  document.body.innerHTML = ''
})

describe('浮层栈：登记与一键收起', () => {
  it('打开中的浮层会登记到全局栈', async () => {
    mountPopper()
    mountPopper()
    await wait(80)
    expect(popperNodes()).toBe(2)
    expect(openPopperCount()).toBe(2)
  })

  it('closeAllPoppers 一次收起全部，并返回收起数量', async () => {
    mountPopper()
    mountPopper()
    await wait(80)

    const closed = closeAllPoppers()
    expect(closed).toBe(2)
    await wait(300)

    expect(openPopperCount()).toBe(0)
    expect(popperNodes()).toBe(0)
  })

  it('没有打开中的浮层时返回 0，可重复调用', () => {
    expect(closeAllPoppers()).toBe(0)
    expect(closeAllPoppers()).toBe(0)
  })

  it('单个浮层关闭后从栈里摘掉，不影响其余浮层', async () => {
    mountPopper()
    mountPopper()
    await wait(80)
    expect(openPopperCount()).toBe(2)

    const first = mounted.shift()
    first.unmount()
    await wait(60)

    expect(openPopperCount()).toBe(1)
    expect(popperNodes()).toBe(1)
  })
})

describe('浮层栈：卸载清理', () => {
  it('组件卸载时浮层节点同步摘除，不留下空壳', async () => {
    const w = mountPopper()
    await wait(80)
    expect(popperNodes()).toBe(1)

    w.unmount()
    mounted.splice(mounted.indexOf(w), 1)

    // 同步断言：不依赖 Transition 的 leave 回调，卸载当帧就应摘干净
    expect(popperNodes()).toBe(0)
    expect(openPopperCount()).toBe(0)
  })

  it('浮层仍在打开时卸载父级，body 上不残留任何节点', async () => {
    mountPopper()
    mountPopper()
    await wait(80)
    expect(popperNodes()).toBe(2)

    mounted.splice(0).forEach((w) => w.unmount())
    await wait(40)

    expect(popperNodes()).toBe(0)
    expect(openPopperCount()).toBe(0)
  })
})
