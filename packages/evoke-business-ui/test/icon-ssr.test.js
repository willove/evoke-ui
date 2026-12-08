/**
 * EbIcon 在服务端（没有 window）的行为：异步自愈不启动
 *
 * 服务端渲染等不到异步结果；若在渲染途中把全量图标库加载进进程，之后渲染的页面会带上
 * 浏览器首帧没有的图标，水合时对不上。本文件单独把 window 摘掉后再引入组件。
 */
import { describe, it, expect, vi } from 'vitest'
import { h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import {
  getIconByNameSync,
  getIconNames,
  isFullIconsLoaded,
} from '../src/components/icon/iconRegistry'

vi.hoisted(() => {
  Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true, writable: true })
})

const { default: EbIcon } = await import('../src/components/icon/index.vue')

const FULL_ONLY = 'checkbox-multiple-line'

describe('EbIcon 服务端渲染', () => {
  it('前置条件：该名称不在核心集，全量库尚未加载', () => {
    expect(typeof window).toBe('undefined')
    expect(getIconByNameSync(FULL_ONLY)).toBeUndefined()
    expect(isFullIconsLoaded()).toBe(false)
  })

  it('核心集图标照常输出 svg', async () => {
    const html = await renderToString(h(EbIcon, { name: 'search' }))
    expect(html).toContain('<svg')
  })

  it('核心集之外的名称渲染后不去加载全量库，输出保持为空', async () => {
    const html = await renderToString(h(EbIcon, { name: FULL_ONLY }))
    // 全量库体积大，加载要花时间：给足窗口再下结论
    for (let i = 0; i < 40 && !isFullIconsLoaded(); i++) await new Promise((r) => setTimeout(r, 50))
    expect(isFullIconsLoaded()).toBe(false)
    expect(getIconNames('full')).toEqual([])
    expect(html).not.toContain('<svg')
  })
})
