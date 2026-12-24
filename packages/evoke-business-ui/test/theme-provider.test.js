import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import EbConfigProvider from '../src/components/config-provider/index.vue'
import {
  resetTheme,
  loadThemeConfig,
  clearThemeConfig,
  setPrimaryColor,
  setDensity,
  setGlass,
} from '../src/utils/theme'

afterEach(() => {
  resetTheme()
  clearThemeConfig()
  document.documentElement.removeAttribute('data-eb-density')
  document.documentElement.removeAttribute('data-eb-glass')
})

describe('EbConfigProvider 主题动态配置', () => {
  it('themeColor + semantic 注入运行时令牌', () => {
    mount(EbConfigProvider, {
      props: {
        themeColor: '#7b2ff2',
        semantic: { success: '#16a34a' },
      },
      slots: { default: 'x' },
    })
    const html = document.documentElement
    expect(html.style.getPropertyValue('--eb-color-primary')).toBe('#7b2ff2')
    expect(html.style.getPropertyValue('--eb-color-success')).toBe('#16a34a')
  })

  it('卸载后移除注入的内联令牌', () => {
    const wrapper = mount(EbConfigProvider, {
      props: { themeColor: '#7b2ff2' },
      slots: { default: 'x' },
    })
    wrapper.unmount()
    expect(
      document.documentElement.style.getPropertyValue('--eb-color-primary'),
    ).toBe('')
  })

  it('persistTheme：变更自动保存到 localStorage，卸载不清除存档', async () => {
    const wrapper = mount(EbConfigProvider, {
      props: { themeColor: '#7b2ff2', persistTheme: true },
      slots: { default: 'x' },
    })
    await wrapper.vm.$nextTick()
    const saved = loadThemeConfig()
    expect(saved?.primary).toBe('#7b2ff2')
    wrapper.unmount()
    expect(loadThemeConfig()?.primary).toBe('#7b2ff2')
  })

  it('persistTheme + 存档存在时：存档优先于声明式 themeColor', () => {
    saveThemeConfigDirect({ primary: '#0fa968' })
    mount(EbConfigProvider, {
      props: { themeColor: '#7b2ff2', persistTheme: true },
      slots: { default: 'x' },
    })
    expect(
      document.documentElement.style.getPropertyValue('--eb-color-primary'),
    ).toBe('#0fa968')
  })

  it('卸载不抹掉宿主预先设置的 setPrimaryColor / setDensity / setGlass', () => {
    setPrimaryColor('#175dff')
    setDensity('compact')
    setGlass(true)
    const wrapper = mount(EbConfigProvider, {
      props: { themeColor: '#7b2ff2', density: 'loose', glass: false },
      slots: { default: 'x' },
    })
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('#7b2ff2')
    expect(document.documentElement.getAttribute('data-eb-density')).toBe('loose')
    expect(document.documentElement.hasAttribute('data-eb-glass')).toBe(false)

    wrapper.unmount()
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('#175dff')
    expect(document.documentElement.getAttribute('data-eb-density')).toBe('compact')
    expect(document.documentElement.getAttribute('data-eb-glass')).toBe('on')
  })

  it('嵌套主题层按字段覆盖；外层先卸载时内层仍生效，内层卸载后回宿主', () => {
    setPrimaryColor('#175dff')
    const inner = mount(EbConfigProvider, {
      props: { themeColor: '#0fa968', density: 'loose' },
      slots: { default: 'inner' },
    })
    const outer = mount(EbConfigProvider, {
      props: { themeColor: '#7b2ff2', semantic: { success: '#16a34a' } },
      slots: { default: 'outer' },
    })
    // 先挂内层再挂外层时，外层主题色与语义色生效，内层未提供 semantic 不覆盖
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('#7b2ff2')
    expect(document.documentElement.style.getPropertyValue('--eb-color-success')).toBe('#16a34a')

    outer.unmount()
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('#0fa968')
    expect(document.documentElement.style.getPropertyValue('--eb-color-success')).toBe('')
    expect(document.documentElement.getAttribute('data-eb-density')).toBe('loose')

    inner.unmount()
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('#175dff')
    expect(document.documentElement.hasAttribute('data-eb-density')).toBe(false)
  })

  it('嵌套 Provider 后挂载内层优先；动态清空 prop 立即回退外层', async () => {
    const outer = mount(EbConfigProvider, {
      props: { themeColor: '#7b2ff2' },
      slots: { default: 'outer' },
    })
    const inner = mount(EbConfigProvider, {
      props: { themeColor: '#0fa968', density: 'compact' },
      slots: { default: 'inner' },
    })
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('#0fa968')
    await inner.setProps({ themeColor: undefined, density: undefined })
    expect(document.documentElement.style.getPropertyValue('--eb-color-primary')).toBe('#7b2ff2')
    expect(document.documentElement.hasAttribute('data-eb-density')).toBe(false)
    inner.unmount()
    outer.unmount()
  })
})

// 直接经 localStorage 写入存档（模拟上一个会话保存的主题）
function saveThemeConfigDirect(config) {
  localStorage.setItem('eb-theme-config', JSON.stringify(config))
}
