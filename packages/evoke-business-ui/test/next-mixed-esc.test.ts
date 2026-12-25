import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import EbPopover from '../src/components/popover/index.vue'
import { registerOverlayLayer } from '../src/composables/usePopperStack'

let wrappers: Array<{ unmount: () => void }> = []
let cleanupFns: Array<() => void> = []

afterEach(async () => {
  for (const fn of cleanupFns.splice(0)) fn()
  for (const w of wrappers.splice(0)) {
    try { w.unmount() } catch { /* ignore */ }
  }
  await nextTick()
  document.body.innerHTML = ''
})

describe('混合层栈（非 Reka 自绘层在下 + Reka Popover 在上）Esc 仲裁', () => {
  it('上层 Reka Popover 获取焦点时按 Esc，只关 Popover，不触发下层自绘层 close', async () => {
    const popOpen = ref(false)
    const layerOpen = ref(true)
    const closeSpy = vi.fn(() => { layerOpen.value = false })

    const Host = mount(
      {
        components: { EbPopover },
        setup() {
          return { popOpen, layerOpen }
        },
        template: `
          <div>
            <div ref="boxA" style="position:fixed;z-index:1000;top:40px;left:40px;padding:24px;background:#fff">下层自绘层</div>
            <EbPopover v-model="popOpen" trigger="click" title="上层气泡">
              <button type="button" class="pop-trig" style="position:fixed;top:12px;left:300px;z-index:1000">打开气泡</button>
              <template #content><div class="pop-inner-content">上层 Popover 正文</div></template>
            </EbPopover>
          </div>
        `,
      },
      { attachTo: document.body },
    )
    wrappers.push(Host)
    await nextTick()

    const boxA = Host.find('div').element as HTMLElement
    const unregister = registerOverlayLayer({
      close: closeSpy,
      isOpen: () => layerOpen.value,
      zIndex: () => 1000,
      el: () => boxA,
    })
    cleanupFns.push(unregister)

    await Host.find('.pop-trig').trigger('click')
    await new Promise((r) => setTimeout(r, 120))
    await nextTick()

    // 点击气泡内正文确保焦点在上层 Popover 内
    const popContent = document.querySelector('.pop-inner-content') as HTMLElement | null
    expect(popContent).toBeTruthy()
    popContent?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    ;(popContent?.parentElement as HTMLElement | undefined)?.focus?.()

    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    await new Promise((r) => setTimeout(r, 150))
    await nextTick()

    expect(closeSpy).not.toHaveBeenCalled()
    expect(layerOpen.value).toBe(true)
  })
})
