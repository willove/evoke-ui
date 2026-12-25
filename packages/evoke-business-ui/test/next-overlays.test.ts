import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { EbButton, EbDialog, EbDrawer, EbForm, EbFormItem, EbInput, EbPopover } from '../src'

let activeWrapper: VueWrapper | null = null
function track<T extends VueWrapper>(w: T): T {
  activeWrapper = w
  return w
}

afterEach(async () => {
  activeWrapper?.unmount()
  activeWrapper = null
  document.body.replaceChildren()
  await nextTick()
})

function pressEscape(target: Element | Document = document) {
  const el = target instanceof Document ? document.activeElement || document.body : target
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
}

describe('EbDialog 基于 Reka 的模态与层栈', () => {
  it('非模态时不输出 aria-modal="true"', async () => {
    const open = ref(true)
    track(mount(EbDialog, {
      props: { open: open.value, modal: false, title: '非模态对照', 'onUpdate:open': (v: boolean) => (open.value = v) },
      slots: { body: '<p>side by side</p>' },
      attachTo: document.body,
    }))
    await nextTick()
    await nextTick()
    const content = document.body.querySelector('.eb-dialog__content')
    expect(content).toBeTruthy()
    expect(content?.getAttribute('aria-modal')).not.toBe('true')
  })

  it('模态弹窗内打开 Popover，按一次 Esc 只关闭顶层 Popover 而不关闭 Dialog', async () => {
    const popoverOpen = ref(false)
    const Host = mount({
      components: { EbDialog, EbPopover },
      setup() {
        return { popoverOpen }
      },
      template: `
        <EbDialog :default-open="true" title="审批详情">
          <template #body>
            <EbPopover v-model:open="popoverOpen" title="退回原因">
              <button type="button" class="open-pop">打开气泡</button>
              <template #content><div class="pop-inner">填写退回原因</div></template>
            </EbPopover>
          </template>
        </EbDialog>
      `,
    }, { attachTo: document.body })
    track(Host)

    await nextTick()
    await nextTick()
    const trigger = document.body.querySelector<HTMLElement>('.open-pop')!
    expect(trigger).toBeTruthy()
    trigger.click()
    await nextTick()
    await new Promise((r) => setTimeout(r, 100))
    await nextTick()

    expect(document.body.querySelector('.eb-popover__content')).toBeTruthy()
    expect(popoverOpen.value).toBe(true)

    const popContent = document.body.querySelector('.eb-popover__content')!
    pressEscape(popContent)
    await nextTick()
    await nextTick()
    await new Promise((r) => setTimeout(r, 50))
    await nextTick()

    expect(popoverOpen.value).toBe(false)
    expect(document.body.querySelector('.eb-dialog__content')).toBeTruthy()
  })

  it('dismissible=false 时 Esc 被 preventDefault 拦截', async () => {
    const wrapper = track(mount(EbDialog, {
      props: { defaultOpen: true, dismissible: false, title: '不可直接关闭' },
      slots: { body: '<p>dirty guard</p>' },
      attachTo: document.body,
    }))
    await nextTick()
    await nextTick()
    pressEscape(document.body.querySelector('.eb-dialog__content')!)
    await nextTick()
    expect(wrapper.emitted('update:open')?.some((args) => args[0] === false)).toBeFalsy()
    expect(document.body.querySelector('.eb-dialog__content')).toBeTruthy()
  })
})

describe('EbDrawer 状态门控与三态模态', () => {
  it('modal="trap-focus" 不渲染遮罩，dismissible=false 时关闭被 details.cancel() 取消并给出原因', async () => {
    const wrapper = track(mount(EbDrawer, {
      props: { defaultOpen: true, modal: 'trap-focus', dismissible: false, title: '处理中不可关闭' },
      slots: { body: '<p>editing</p>' },
      attachTo: document.body,
    }))
    await nextTick()
    await nextTick()

    expect(document.body.querySelector('.eb-drawer__overlay')).toBeNull()
    expect(document.body.querySelector('.eb-drawer__content')).toBeTruthy()

    pressEscape(document.body.querySelector('.eb-drawer__content')!)
    await nextTick()

    expect(wrapper.emitted('closeRequest')).toBeTruthy()
    const lastCloseRequest = wrapper.emitted('closeRequest')!.at(-1)?.[0] as { reason: string }
    expect(lastCloseRequest.reason).toBe('escape-key')
    expect(wrapper.emitted('update:open')?.some((args) => args[0] === false)).toBeFalsy()
    await new Promise((r) => setTimeout(r, 100))
    expect(document.body.querySelector('.eb-drawer__content')).toBeTruthy()
  })
})

describe('EbForm / EbFormItem / EbInput（Field + Form 原语）', () => {
  it('自动关联 label[for]，提交校验失败聚焦首个无效控件并阻止 formSubmit', async () => {
    const wrapper = track(mount({
      components: { EbForm, EbFormItem, EbInput },
      template: `
        <EbForm>
          <EbFormItem name="projectName" label="项目名称" description="将展示给团队成员" required>
            <EbInput />
          </EbFormItem>
          <button type="submit" class="submit-btn">创建</button>
        </EbForm>
      `,
    }, { attachTo: document.body }))
    await nextTick()

    const label = wrapper.find('label')
    const input = wrapper.find('input')
    expect(label.attributes('for')).toBeTruthy()
    expect(label.attributes('for')).toBe(input.attributes('id'))
    const descId = wrapper.find('.eb-form-item__description').attributes('id')
    expect(input.attributes('aria-describedby')).toContain(descId)

    await wrapper.find('form').trigger('submit')
    await nextTick()
    await new Promise((r) => setTimeout(r, 50))
    await nextTick()

    expect(wrapper.find('.eb-form-item__error').exists()).toBe(true)
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(wrapper.find('input').element)
  })

  it('服务端 errors 按 name 展示，用户编辑该字段后自动清除', async () => {
    const serverErrors = ref<Record<string, string | string[]>>({ email: '该邮箱已被注册' })
    const wrapper = track(mount({
      components: { EbForm, EbFormItem, EbInput },
      setup() {
        return { serverErrors }
      },
      template: `
        <EbForm :errors="serverErrors">
          <EbFormItem name="email" label="邮箱">
            <EbInput />
          </EbFormItem>
        </EbForm>
      `,
    }, { attachTo: document.body }))
    await nextTick()
    expect(wrapper.find('.eb-form-item__error').exists()).toBe(true)
    expect(wrapper.text()).toContain('该邮箱已被注册')

    const inputEl = wrapper.find('input').element
    inputEl.value = 'new@example.com'
    inputEl.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    await new Promise((r) => setTimeout(r, 50))
    await nextTick()

    expect(wrapper.text()).not.toContain('该邮箱已被注册')
  })
})

describe('as-child 触发器组合（组件根 DOM 契约）', () => {
  it('EbButton 作为 EbPopover 默认插槽子组件时，点击一次即展开浮层且 ARIA 落在 button 上', async () => {
    const wrapper = track(mount({
      components: { EbPopover, EbButton },
      template: `
        <EbPopover title="提示">
          <EbButton>气泡触发器</EbButton>
          <template #content>浮层正文</template>
        </EbPopover>
      `,
    }, { attachTo: document.body }))
    await nextTick()
    const trigger = wrapper.find('button')
    expect(trigger.attributes('aria-haspopup')).toBe('dialog')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')
    await nextTick()
    await new Promise((r) => setTimeout(r, 100))
    await nextTick()

    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(document.body.querySelector('.eb-popover__content')).toBeTruthy()
  })
})
