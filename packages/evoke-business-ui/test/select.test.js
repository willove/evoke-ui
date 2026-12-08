import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import EbTooltip from '../src/components/tooltip/index.vue'
import EbPopover from '../src/components/popover/index.vue'
import EbPopconfirm from '../src/components/popconfirm/index.vue'
import EbSelect from '../src/components/select/index.vue'
import EbOption from '../src/components/select/option.vue'
import EbOptionGroup from '../src/components/select/option-group.vue'
import { setPlatform } from '../src/composables/usePlatform'

describe('EbTooltip', () => {
  it('trigger 容器渲染默认插槽', () => {
    const wrapper = mount(EbTooltip, {
      props: { content: '提示内容' },
      slots: { default: '<button>hover me</button>' },
    })
    expect(wrapper.find('.eb-popper-trigger').exists()).toBe(true)
    expect(wrapper.text()).toContain('hover me')
    wrapper.unmount()
  })

  it('hover 触发显示浮层（.eb-tooltip__popper）', async () => {
    const wrapper = mount(EbTooltip, {
      props: { content: '提示', showAfter: 0, hideAfter: 0 },
      slots: { default: '<span>t</span>' },
      attachTo: document.body,
    })
    await wrapper.find('.eb-popper-trigger').trigger('mouseenter')
    await new Promise((r) => setTimeout(r, 20))
    const popper = document.querySelector('.eb-tooltip__popper')
    expect(popper).toBeTruthy()
    expect(popper.textContent).toContain('提示')
    await wrapper.find('.eb-popper-trigger').trigger('mouseleave')
    await new Promise((r) => setTimeout(r, 20))
    wrapper.unmount()
  })

  it('effect=light 修饰类', async () => {
    const wrapper = mount(EbTooltip, {
      props: { content: 'x', effect: 'light', showAfter: 0, hideAfter: 0 },
      slots: { default: '<span>t</span>' },
      attachTo: document.body,
    })
    await wrapper.find('.eb-popper-trigger').trigger('mouseenter')
    await new Promise((r) => setTimeout(r, 20))
    expect(document.querySelector('.eb-tooltip__popper.is-light')).toBeTruthy()
    wrapper.unmount()
  })

  it('disabled 不触发', async () => {
    const wrapper = mount(EbTooltip, {
      props: { content: 'x', disabled: true, showAfter: 0, hideAfter: 0 },
      slots: { default: '<span>t</span>' },
      attachTo: document.body,
    })
    await wrapper.find('.eb-popper-trigger').trigger('mouseenter')
    await new Promise((r) => setTimeout(r, 20))
    expect(document.querySelector('.eb-tooltip__popper')).toBeNull()
    wrapper.unmount()
  })

  it('实例 show()/hide() 命令式开关浮层', async () => {
    const wrapper = mount(EbTooltip, {
      props: { content: '命令式', showAfter: 0, hideAfter: 0 },
      slots: { default: '<span>t</span>' },
      attachTo: document.body,
    })
    wrapper.vm.show()
    await new Promise((r) => setTimeout(r, 20))
    const popper = document.querySelector('.eb-tooltip__popper')
    expect(popper).toBeTruthy()
    expect(popper.textContent).toContain('命令式')
    wrapper.vm.hide()
    await new Promise((r) => setTimeout(r, 20))
    expect(document.querySelector('.eb-tooltip__popper')).toBeNull()
    wrapper.unmount()
  })
})

describe('EbPopover', () => {
  it('click 触发显示标题与内容', async () => {
    const wrapper = mount(EbPopover, {
      props: { title: '标题', content: '内容', trigger: 'click' },
      slots: { default: '<button>btn</button>' },
      attachTo: document.body,
    })
    await wrapper.find('.eb-popper-trigger').trigger('click')
    await new Promise((r) => setTimeout(r, 20))
    const popper = document.querySelector('.eb-popover')
    expect(popper).toBeTruthy()
    expect(popper.querySelector('.eb-popover__title').textContent).toBe('标题')
    expect(popper.querySelector('.eb-popover__content').textContent).toBe('内容')
    wrapper.unmount()
  })

  it('width 落到内容容器：数字补 px、字符串原样', async () => {
    const wrapper = mount(EbPopover, {
      props: { title: 't', content: 'c', trigger: 'click', width: 300 },
      slots: { default: '<button>btn</button>' },
      attachTo: document.body,
    })
    await wrapper.find('.eb-popper-trigger').trigger('click')
    await new Promise((r) => setTimeout(r, 20))
    let body = document.querySelector('.eb-popover .eb-popover__body')
    expect(body.style.width).toBe('300px')
    wrapper.unmount()

    const wrapper2 = mount(EbPopover, {
      props: { title: 't', content: 'c', trigger: 'click', width: '50%' },
      slots: { default: '<button>btn</button>' },
      attachTo: document.body,
    })
    await wrapper2.find('.eb-popper-trigger').trigger('click')
    await new Promise((r) => setTimeout(r, 20))
    body = document.querySelector('.eb-popover .eb-popover__body')
    expect(body.style.width).toBe('50%')
    wrapper2.unmount()
  })
})

describe('EbPopconfirm', () => {
  it('confirm/cancel 事件与默认按钮文案（locale）', async () => {
    const wrapper = mount(EbPopconfirm, {
      props: { title: '确认删除？' },
      slots: { default: '<button>删除</button>' },
      attachTo: document.body,
    })
    await wrapper.find('.eb-popper-trigger').trigger('click')
    await new Promise((r) => setTimeout(r, 20))
    const popper = document.querySelector('.eb-popconfirm')
    expect(popper).toBeTruthy()
    expect(popper.querySelector('.eb-popconfirm__title').textContent).toBe('确认删除？')
    const btns = popper.querySelectorAll('button')
    expect(btns[0].textContent.trim()).toBe('取消')
    expect(btns[1].textContent.trim()).toBe('确定')
    // confirm 事件
    btns[1].click()
    await new Promise((r) => setTimeout(r, 20))
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    wrapper.unmount()
  })
})

const SelectHarness = defineComponent({
  props: ['multiple', 'filterable', 'clearable', 'collapseTags', 'labelInValue', 'maxCount'],
  setup(props, { slots }) {
    const value = ref(props.multiple ? [] : '')
    return () =>
      h(
        EbSelect,
        {
          modelValue: value.value,
          'onUpdate:modelValue': (v) => (value.value = v),
          multiple: props.multiple,
          filterable: props.filterable,
          clearable: props.clearable,
          collapseTags: props.collapseTags,
          labelInValue: props.labelInValue,
          maxCount: props.maxCount,
        },
        () => [
          h(EbOption, { value: 'a', label: '选项A' }),
          h(EbOption, { value: 'b', label: '选项B' }),
          h(EbOption, { value: 'c', label: '禁用', disabled: true }),
        ]
      )
  },
})

describe('EbSelect', () => {
  it('结构 DOM（wrapper/placeholder/caret）', () => {
    const wrapper = mount(EbSelect)
    expect(wrapper.classes()).toContain('eb-select')
    expect(wrapper.find('.eb-select__wrapper').exists()).toBe(true)
    expect(wrapper.find('.eb-select__placeholder').exists()).toBe(true)
    expect(wrapper.find('.eb-select__caret').exists()).toBe(true)
  })

  it('placeholder 默认文案（locale）', () => {
    const wrapper = mount(EbSelect)
    expect(wrapper.find('.eb-select__placeholder').text()).toBe('请选择')
  })

  it('点击展开下拉（visible-change），选项渲染结构类', async () => {
    const wrapper = mount(EbSelect, {
      slots: {
        default: () => h('div', [
          h(EbOption, { value: 'a', label: '选项A' }),
          h(EbOption, { value: 'b', label: '选项B' }),
        ]),
      },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    expect(wrapper.emitted('visible-change')[0]).toEqual([true])
    const dropdown = document.querySelector('.eb-select__dropdown')
    expect(dropdown).toBeTruthy()
    const items = dropdown.querySelectorAll('.eb-select-dropdown__item')
    expect(items.length).toBe(2)
    expect(items[0].textContent).toContain('选项A')
    wrapper.unmount()
  })

  it('指针悬浮已选项不叠加 hover，键盘高亮仍保留', async () => {
    const wrapper = mount(EbSelect, {
      props: { modelValue: 'a' },
      slots: {
        default: () => h('div', [
          h(EbOption, { value: 'a', label: '选项A' }),
          h(EbOption, { value: 'b', label: '选项B' }),
        ]),
      },
      attachTo: document.body,
    })
    const trigger = wrapper.find('.eb-select__wrapper')
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await new Promise((r) => setTimeout(r, 30))
    const dropdown = document.querySelector('.eb-select__dropdown')
    const items = [...dropdown.querySelectorAll('.eb-select-dropdown__item')]
    // 打开时高亮落在已选项
    expect(items[0].classList.contains('is-selected')).toBe(true)
    expect(items[0].classList.contains('is-hovering')).toBe(true)
    // 键盘下移：高亮转给未选项 B，A 不再有 hover 底色
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await new Promise((r) => setTimeout(r, 30))
    expect(items[1].classList.contains('is-hovering')).toBe(true)
    expect(items[0].classList.contains('is-hovering')).toBe(false)
    // 指针移入已选项 A：不得叠加 hover
    items[0].dispatchEvent(new MouseEvent('mouseenter'))
    await new Promise((r) => setTimeout(r, 20))
    expect(items[0].classList.contains('is-hovering')).toBe(false)
    // 指针移入未选项 B：hover 正常
    items[1].dispatchEvent(new MouseEvent('mouseenter'))
    await new Promise((r) => setTimeout(r, 20))
    expect(items[1].classList.contains('is-hovering')).toBe(true)
    wrapper.unmount()
  })

  it('关闭态触发器键盘 Enter/Space/ArrowDown 打开下拉', async () => {
    for (const key of ['Enter', ' ', 'ArrowDown']) {
      const wrapper = mount(EbSelect, {
        slots: {
          default: () => h(EbOption, { value: 'a', label: '选项A' }),
        },
        attachTo: document.body,
      })
      const trigger = wrapper.find('.eb-select__wrapper')
      await trigger.trigger('keydown', { key })
      await new Promise((r) => setTimeout(r, 30))
      expect(wrapper.emitted('visible-change')[0]).toEqual([true])
      expect(document.querySelector('.eb-select__dropdown')).toBeTruthy()
      wrapper.unmount()
    }
  })

  it('单选：点击选项 emit update/change 并关闭', async () => {
    const wrapper = mount(SelectHarness, { attachTo: document.body })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const items = document.querySelectorAll('.eb-select-dropdown__item')
    items[0].click()
    await new Promise((r) => setTimeout(r, 30))
    const select = wrapper.findComponent(EbSelect)
    expect(select.emitted('update:modelValue')[0]).toEqual(['a'])
    expect(select.emitted('change')[0]).toEqual(['a'])
    // 关闭后下拉隐藏（首次展开后浮层常驻 DOM，以 display:none 隐藏，保留选项注册供回显 label）
    await new Promise((r) => setTimeout(r, 30))
    const closed = document.querySelector('.eb-select__dropdown')
    expect(closed).toBeTruthy()
    expect(closed.style.display).toBe('none')
    wrapper.unmount()
  })

  it('多选：数组切换 + tag 展示', async () => {
    const wrapper = mount(SelectHarness, {
      props: { multiple: true },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const items = document.querySelectorAll('.eb-select-dropdown__item')
    items[0].click()
    await new Promise((r) => setTimeout(r, 30))
    document.querySelectorAll('.eb-select-dropdown__item')[1].click()
    await new Promise((r) => setTimeout(r, 30))
    const tags = wrapper.findAll('.eb-select__tag')
    expect(tags.length).toBe(2)
    expect(tags[0].text()).toContain('选项A')
    wrapper.unmount()
  })

  it('多选 clearable：展示清空按钮，点击清空为 [] 并触发 clear', async () => {
    const wrapper = mount(SelectHarness, {
      props: { multiple: true, clearable: true },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const items = document.querySelectorAll('.eb-select-dropdown__item')
    items[0].click()
    document.querySelectorAll('.eb-select-dropdown__item')[1].click()
    await new Promise((r) => setTimeout(r, 30))
    expect(wrapper.find('.eb-select__clear').exists()).toBe(true)
    await wrapper.find('.eb-select__clear').trigger('click')
    await new Promise((r) => setTimeout(r, 20))
    const select = wrapper.findComponent(EbSelect)
    const last = select.emitted('update:modelValue')
    expect(last[last.length - 1][0]).toEqual([])
    expect(select.emitted('clear')).toBeTruthy()
    wrapper.unmount()
  })

  it('focus/blur：focusin 触发 focus，焦点真离开才触发 blur', async () => {
    const wrapper = mount(EbSelect, {
      slots: { default: () => h(EbOption, { value: 'a', label: 'A' }) },
      attachTo: document.body,
    })
    const wrapperEl = wrapper.find('.eb-select__wrapper').element
    const select = wrapper.findComponent(EbSelect)
    // focusin（含子元素冒泡）→ focus
    wrapperEl.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 20))
    expect(select.emitted('focus')).toHaveLength(1)
    // 焦点在组件内部转移（relatedTarget 仍在触发器内）→ 不算失焦
    wrapperEl.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: wrapperEl }))
    await new Promise((r) => setTimeout(r, 20))
    expect(select.emitted('blur')).toBeUndefined()
    // 焦点真离开组件 → blur
    wrapperEl.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 20))
    expect(select.emitted('blur')).toHaveLength(1)
    wrapper.unmount()
  })

  it('filterable 未聚焦态不产生双 placeholder（输入框收起且 placeholder 为空）', () => {
    const wrapper = mount(EbSelect, {
      props: { filterable: true, placeholder: '输入关键字搜索', options: [{ value: 'a', label: 'A' }] },
    })
    const input = wrapper.find('.eb-select__input')
    expect(input.classes()).toContain('is-collapsed')
    expect(input.attributes('placeholder')).toBe('')
    expect(wrapper.find('.eb-select__placeholder').text()).toBe('输入关键字搜索')
    wrapper.unmount()
  })

  it('field-names：数据模式自定义字段映射', async () => {
    // v-model harness：承接 update:modelValue 驱动选中 label 回显
    const FieldNamesHarness = defineComponent({
      setup() {
        const value = ref('')
        return () => h(EbSelect, {
          modelValue: value.value,
          'onUpdate:modelValue': (v) => (value.value = v),
          options: [
            { key: 1, name: '甲', off: false },
            { key: 2, name: '乙', off: true },
          ],
          fieldNames: { label: 'name', value: 'key', disabled: 'off' },
        })
      },
    })
    const wrapper = mount(FieldNamesHarness, { attachTo: document.body })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const items = [...document.querySelectorAll('.eb-select-dropdown__item')]
    expect(items.length).toBe(2)
    expect(items[0].textContent).toContain('甲')
    const disabled = items.find((el) => el.classList.contains('is-disabled'))
    expect(disabled?.textContent).toContain('乙')
    items[0].click()
    await new Promise((r) => setTimeout(r, 20))
    const select = wrapper.findComponent(EbSelect)
    expect(select.emitted('update:modelValue')[0]).toEqual([1])
    expect(wrapper.find('.eb-select__selected-item-text').text()).toBe('甲')
    wrapper.unmount()
  })

  it('filterable：本地过滤', async () => {
    const wrapper = mount(SelectHarness, {
      props: { filterable: true },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const input = wrapper.find('.eb-select__input')
    await input.setValue('选项B')
    await new Promise((r) => setTimeout(r, 30))
    const visibleItems = document.querySelectorAll('.eb-select-dropdown__item')
    expect(visibleItems.length).toBe(1)
    expect(visibleItems[0].textContent).toContain('选项B')
    wrapper.unmount()
  })

  it('禁用选项不可选（is-disabled）', async () => {
    const wrapper = mount(SelectHarness, { attachTo: document.body })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const disabled = [...document.querySelectorAll('.eb-select-dropdown__item')].find((el) =>
      el.classList.contains('is-disabled')
    )
    expect(disabled).toBeTruthy()
    disabled.click()
    await new Promise((r) => setTimeout(r, 20))
    const select = wrapper.findComponent(EbSelect)
    expect(select.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('OptionGroup 分组渲染', async () => {
    const wrapper = mount(EbSelect, {
      slots: {
        default: () =>
          h(EbOptionGroup, { label: '分组' }, () => [
            h(EbOption, { value: 1, label: '一' }),
          ]),
      },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const group = document.querySelector('.eb-select-group__title')
    expect(group?.textContent).toBe('分组')
    wrapper.unmount()
  })

  it('expose focus/blur/updateDropdown', () => {
    const wrapper = mount(EbSelect)
    expect(typeof wrapper.vm.focus).toBe('function')
    expect(typeof wrapper.vm.blur).toBe('function')
    expect(typeof wrapper.vm.updateDropdown).toBe('function')
  })

  it('label-in-value 单选：update/change 负载形如 { value, label }，外部对象值可回显', async () => {
    const LivHarness = defineComponent({
      setup() {
        const value = ref({ value: 'east', label: '华东' })
        return () => h(EbSelect, {
          modelValue: value.value,
          'onUpdate:modelValue': (v) => (value.value = v),
          labelInValue: true,
        }, () => [
          h(EbOption, { value: 'east', label: '华东' }),
          h(EbOption, { value: 'south', label: '华南' }),
        ])
      },
    })
    const wrapper = mount(LivHarness, { attachTo: document.body })
    // 外部传入对象值也能回显
    expect(wrapper.find('.eb-select__selected-item-text').text()).toBe('华东')
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    ;[...document.querySelectorAll('.eb-select-dropdown__item')]
      .find((el) => el.textContent.includes('华南'))
      .click()
    await new Promise((r) => setTimeout(r, 20))
    const select = wrapper.findComponent(EbSelect)
    expect(select.emitted('update:modelValue')[0][0]).toEqual({ value: 'south', label: '华南' })
    expect(select.emitted('change')[0][0]).toEqual({ value: 'south', label: '华南' })
    expect(wrapper.find('.eb-select__selected-item-text').text()).toBe('华南')
    wrapper.unmount()
    // 注册表之外的对象值直接显示自带 label
    const wrapper2 = mount(EbSelect, {
      props: { modelValue: { value: 'west', label: '西北' }, labelInValue: true },
    })
    expect(wrapper2.find('.eb-select__selected-item-text').text()).toBe('西北')
    wrapper2.unmount()
  })

  it('label-in-value 多选：负载数组元素形如 { value, label }，清空回落 []', async () => {
    const wrapper = mount(SelectHarness, {
      props: { multiple: true, labelInValue: true, clearable: true },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    document.querySelectorAll('.eb-select-dropdown__item')[0].click()
    await new Promise((r) => setTimeout(r, 20))
    document.querySelectorAll('.eb-select-dropdown__item')[1].click()
    await new Promise((r) => setTimeout(r, 20))
    const select = wrapper.findComponent(EbSelect)
    let last = select.emitted('update:modelValue')
    expect(last[last.length - 1][0]).toEqual([
      { value: 'a', label: '选项A' },
      { value: 'b', label: '选项B' },
    ])
    const tags = wrapper.findAll('.eb-select__tag')
    expect(tags[0].text()).toContain('选项A')
    expect(tags[1].text()).toContain('选项B')
    await wrapper.find('.eb-select__clear').trigger('click')
    await new Promise((r) => setTimeout(r, 20))
    last = select.emitted('update:modelValue')
    expect(last[last.length - 1][0]).toEqual([])
    expect(select.emitted('clear')).toBeTruthy()
    wrapper.unmount()
  })

  it('popup-render 插槽：下拉底部渲染自定义区块且点击不关闭下拉', async () => {
    const wrapper = mount(EbSelect, {
      slots: {
        default: () => h(EbOption, { value: 'a', label: '选项A' }),
        'popup-render': () => h('button', { class: 'popup-add-btn' }, '+ 新增'),
      },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const footer = document.querySelector('.eb-select-dropdown__footer')
    expect(footer).toBeTruthy()
    expect(footer.textContent).toContain('+ 新增')
    // 点击区块内元素：不下拉关闭（visible-change 仍只有展开那一次）
    footer.querySelector('.popup-add-btn').click()
    await new Promise((r) => setTimeout(r, 30))
    expect(wrapper.emitted('visible-change')).toHaveLength(1)
    expect(wrapper.emitted('visible-change')[0]).toEqual([true])
    expect(document.querySelector('.eb-select__dropdown').style.display).not.toBe('none')
    wrapper.unmount()
  })

  it('max-count：达上限后其余选项置灰不可选（已选标签可移除后恢复）', async () => {
    const MaxCountHarness = defineComponent({
      setup() {
        const value = ref([])
        return () => h(EbSelect, {
          modelValue: value.value,
          'onUpdate:modelValue': (v) => (value.value = v),
          multiple: true,
          maxCount: 2,
        }, () => [
          h(EbOption, { value: 'a', label: '选项A' }),
          h(EbOption, { value: 'b', label: '选项B' }),
          h(EbOption, { value: 'c', label: '选项C' }),
        ])
      },
    })
    const wrapper = mount(MaxCountHarness, { attachTo: document.body })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    const items = () => [...document.querySelectorAll('.eb-select-dropdown__item')]
    items()[0].click()
    await new Promise((r) => setTimeout(r, 20))
    items()[1].click()
    await new Promise((r) => setTimeout(r, 20))
    expect(wrapper.findAll('.eb-select__tag').length).toBe(2)
    // 达上限：未选中项呈禁用观感且点击被拦截
    const limited = items()[2]
    expect(limited.classList.contains('is-disabled')).toBe(true)
    limited.click()
    await new Promise((r) => setTimeout(r, 20))
    const select = wrapper.findComponent(EbSelect)
    let last = select.emitted('update:modelValue')
    expect(last[last.length - 1][0]).toEqual(['a', 'b'])
    // 移除一个已选标签后恢复可选
    await wrapper.findAll('.eb-tag__close')[0].trigger('click')
    await new Promise((r) => setTimeout(r, 20))
    items()[2].click()
    await new Promise((r) => setTimeout(r, 20))
    last = select.emitted('update:modelValue')
    expect(last[last.length - 1][0]).toEqual(['b', 'c'])
    wrapper.unmount()
  })

  it('max-count 为 0 不限制选中数', async () => {
    const wrapper = mount(SelectHarness, {
      props: { multiple: true, maxCount: 0 },
      attachTo: document.body,
    })
    await wrapper.find('.eb-select__wrapper').trigger('click')
    await new Promise((r) => setTimeout(r, 30))
    document.querySelectorAll('.eb-select-dropdown__item')[0].click()
    await new Promise((r) => setTimeout(r, 20))
    document.querySelectorAll('.eb-select-dropdown__item')[1].click()
    await new Promise((r) => setTimeout(r, 20))
    // 可选项（a/b）均无禁用观感
    const enabled = [...document.querySelectorAll('.eb-select-dropdown__item')].filter(
      (el) => el.textContent.includes('选项')
    )
    expect(enabled.every((el) => !el.classList.contains('is-disabled'))).toBe(true)
    wrapper.unmount()
  })

  it('移动端 appendToBody=false：点遮罩/关闭钮能彻底收起不反弹，选中后回显选项文案', async () => {
    setPlatform('mobile')
    const MobileHarness = defineComponent({
      setup() {
        const value = ref('')
        return () => h(EbSelect, {
          modelValue: value.value,
          'onUpdate:modelValue': (v) => (value.value = v),
          appendToBody: false,
          placeholder: '请选择费用类型',
        }, () => [
          h(EbOption, { value: 'travel', label: '差旅费' }),
          h(EbOption, { value: 'meal', label: '餐饮招待' }),
        ])
      },
    })
    const wrapper = mount(MobileHarness, { attachTo: document.body })
    try {
      await wrapper.find('.eb-select__wrapper').trigger('click')
      await new Promise((r) => setTimeout(r, 30))
      expect(wrapper.find('.eb-select__sheet-mask').exists()).toBe(true)

      // 点击遮罩关闭：事件不冒泡回 .eb-select 触发二次打开
      await wrapper.find('.eb-select__sheet-mask').trigger('click')
      await new Promise((r) => setTimeout(r, 30))
      expect(wrapper.find('.eb-select__sheet-mask').exists()).toBe(false)

      // 再次打开，底板内 pointerdown 不提前关闭，点选选项后关闭并回显中文 label
      await wrapper.find('.eb-select__wrapper').trigger('click')
      await new Promise((r) => setTimeout(r, 30))
      const firstOpt = wrapper.find('.eb-select__sheet-list .eb-select-dropdown__item')
      firstOpt.element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      await new Promise((r) => setTimeout(r, 20))
      expect(wrapper.find('.eb-select__sheet-mask').exists()).toBe(true)

      await firstOpt.trigger('click')
      await new Promise((r) => setTimeout(r, 30))
      expect(wrapper.find('.eb-select__sheet-mask').exists()).toBe(false)
      expect(wrapper.find('.eb-select__selected-item-text').text()).toBe('差旅费')
    } finally {
      wrapper.unmount()
      setPlatform('auto')
    }
  })
})
