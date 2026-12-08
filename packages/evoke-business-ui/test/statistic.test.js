import { describe, it, expect, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import EbStatistic from '../src/components/statistic/index.vue'
import EbBorderBeam from '../src/components/border-beam/index.vue'
import EbConfigProvider from '../src/components/config-provider/index.vue'
import { useConfigProvider } from '../src/composables/useConfigProvider'
import {
  formatNumber,
  formatFileSize,
  formatDate,
  formatRelativeTime,
  formatDuration,
  formatPercent,
} from '../src/utils/format'

/**
 * Statistic 统计数值 / format 工具 / ConfigProvider / BorderBeam
 */

describe('EbStatistic', () => {
  it('千分位与精度格式化', () => {
    const w1 = mount(EbStatistic, { props: { value: 12345678 } })
    expect(w1.find('.eb-statistic__value').text()).toBe('12,345,678')
    w1.unmount()

    const w2 = mount(EbStatistic, { props: { value: 0.98765, precision: 2, separator: '' } })
    expect(w2.find('.eb-statistic__value').text()).toBe('0.99')
    w2.unmount()
  })

  it('字符串数值原样展示，不套千分位', () => {
    const wrapper = mount(EbStatistic, { props: { value: 'ID-2026-0001' } })
    expect(wrapper.find('.eb-statistic__value').text()).toBe('ID-2026-0001')
    wrapper.unmount()
  })

  it('formatter 优先于内建格式化', () => {
    const wrapper = mount(EbStatistic, {
      props: { value: 12345, formatter: (v) => `${v} 人次` },
    })
    expect(wrapper.find('.eb-statistic__value').text()).toBe('12345 人次')
    wrapper.unmount()
  })

  it('title / prefix / suffix 与插槽', () => {
    const wrapper = mount(EbStatistic, {
      props: { value: 42, title: '今日订单', prefix: '¥', suffix: '元' },
    })
    expect(wrapper.find('.eb-statistic__title').text()).toBe('今日订单')
    expect(wrapper.find('.eb-statistic__prefix').text()).toBe('¥')
    expect(wrapper.find('.eb-statistic__suffix').text()).toBe('元')
    wrapper.unmount()
  })

  it('loading 态渲染占位点', () => {
    const wrapper = mount(EbStatistic, { props: { value: 1, loading: true } })
    expect(wrapper.findAll('.eb-statistic__loading-dot').length).toBe(3)
    wrapper.unmount()
  })

  it('flip：数值按位拆成滚轮，完整数值另存一份给读屏与复制', () => {
    const wrapper = mount(EbStatistic, { props: { value: 12345, flip: true } })
    expect(wrapper.find('.eb-statistic__sr').text()).toBe('12,345')
    expect(wrapper.find('.eb-statistic__machine').attributes('aria-hidden')).toBe('true')
    expect(wrapper.findAll('.eb-statistic__cell')).toHaveLength(5)
    expect(wrapper.findAll('.eb-statistic__char').map((c) => c.text())).toEqual([','])
    // 每格滚轮排两轮 0–9，初始停在中立位（第 10 行起算）
    const rolls = wrapper.findAll('.eb-statistic__roll').map((r) => r.element)
    expect(rolls[0].style.transform).toContain('calc(-11 *')
    expect(rolls[4].style.transform).toContain('calc(-15 *')
    wrapper.unmount()
  })

  it('flip：数值变化时只有写法变了的位滚动', async () => {
    const wrapper = mount(EbStatistic, { props: { value: 3281, flip: true } })
    const rollOf = (index) => wrapper.findAll('.eb-statistic__roll')[index].element
    const unchanged = [rollOf(0).style.transform, rollOf(1).style.transform]
    await wrapper.setProps({ value: 3292 })
    // 起点先无过渡落位，下一帧才带着过渡滚向目标
    await nextTick()
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await nextTick()
    // 千位 3、百位 2 没变，滚动位置原样
    expect([rollOf(0).style.transform, rollOf(1).style.transform]).toEqual(unchanged)
    expect(rollOf(2).style.transform).toContain('calc(-19 *')
    expect(rollOf(3).style.transform).toContain('calc(-12 *')
    wrapper.unmount()
  })

  it('flip：进位顺着方向滚过 9 与 0，滚完后无过渡回到中立位', async () => {
    vi.useFakeTimers()
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(performance.now())
      return 1
    })
    try {
      const wrapper = mount(EbStatistic, { props: { value: 19, flip: true } })
      await wrapper.setProps({ value: 20 })
      await nextTick()
      await nextTick()
      const [tens, units] = wrapper.findAll('.eb-statistic__roll').map((r) => r.element)
      expect(tens.style.transform).toContain('calc(-12 *')
      // 个位 9 → 0：向上滚到第二轮的 0，不倒着往回滚
      expect(units.style.transform).toContain('calc(-20 *')
      expect(units.classList.contains('is-instant')).toBe(false)
      vi.advanceTimersByTime(500)
      await nextTick()
      await nextTick()
      expect(units.style.transform).toContain('calc(-10 *')
      expect(units.classList.contains('is-instant')).toBe(false)
      wrapper.unmount()
    } finally {
      raf.mockRestore()
      vi.useRealTimers()
    }
  })
})

describe('format 工具', () => {
  it('formatNumber', () => {
    expect(formatNumber(1234567.891, { precision: 2 })).toBe('1,234,567.89')
    expect(formatNumber(1000, { separator: '' })).toBe('1000')
    expect(formatNumber('abc')).toBe('abc')
    expect(formatNumber(NaN)).toBe('NaN')
  })

  it('formatFileSize', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(1024 ** 3)).toBe('1.0 GB')
    expect(formatFileSize(-1)).toBe('')
  })

  it('formatDate', () => {
    const d = new Date(2026, 8, 7, 14, 30, 5)
    expect(formatDate(d, 'YYYY-MM-DD')).toBe('2026-09-07')
    expect(formatDate(d, 'HH:mm:ss')).toBe('14:30:05')
    expect(formatDate('not-a-date')).toBe('')
  })

  it('formatRelativeTime', () => {
    const now = new Date(2026, 8, 7, 12, 0, 0).getTime()
    expect(formatRelativeTime(now - 10 * 1000, now)).toBe('刚刚')
    expect(formatRelativeTime(now - 3 * 60 * 1000, now)).toBe('3 分钟前')
    expect(formatRelativeTime(now - 5 * 60 * 60 * 1000, now)).toBe('5 小时前')
    expect(formatRelativeTime('bad', now)).toBe('')
  })

  it('formatDuration / formatPercent', () => {
    expect(formatDuration(205)).toBe('03:25')
    expect(formatDuration(3723)).toBe('01:02:03')
    expect(formatDuration(65, { forceHours: true })).toBe('00:01:05')
    expect(formatPercent(0.1234)).toBe('12.34%')
    expect(formatPercent('x')).toBe('')
  })
})

describe('EbConfigProvider', () => {
  it('向子组件提供 size / platform 全局默认', () => {
    let seen = null
    const Child = {
      setup() {
        const config = useConfigProvider()
        seen = { size: config.size.value, platform: config.platform.value }
        return () => null
      },
    }
    const wrapper = mount(EbConfigProvider, {
      props: { size: 'large', platform: 'desktop' },
      slots: { default: () => h(Child) },
    })
    expect(seen).toEqual({ size: 'large', platform: 'desktop' })
    wrapper.unmount()
  })

  it('无 Provider 时 useConfigProvider 回退默认值', () => {
    const config = useConfigProvider()
    expect(config.size.value).toBe('default')
    expect(config.platform.value).toBe('auto')
  })
})

describe('EbBorderBeam', () => {
  it('挂载即注入流光 CSS 变量', () => {
    const wrapper = mount(EbBorderBeam, {
      props: { color: '#ff5500', size: 3, duration: 4 },
      slots: { default: () => h('div', 'content') },
    })
    const style = wrapper.element.style
    expect(style.getPropertyValue('--eb-bb-color')).toContain('#ff5500')
    expect(style.getPropertyValue('--eb-bb-size')).toBe('3px')
    expect(style.getPropertyValue('--eb-bb-duration')).toBe('4s')
    expect(wrapper.find('.eb-border-beam__inner').text()).toBe('content')
    wrapper.unmount()
  })
})
