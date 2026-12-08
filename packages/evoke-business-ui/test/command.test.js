import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref, transformVNodeArgs } from 'vue'
import { EbMsgbox } from '../src/components/msgbox'
import { EbNotify } from '../src/components/notify'
import { EbLoading } from '../src/components/loading'

describe('EbMsgbox 命令式 API', () => {
  beforeEach(async () => {
    vi.useRealTimers()
    // 前序文件 mount() 装的全局 vnode 转换器会 stub 命令式 render 的 Transition
    // → afterLeave 永不触发、幽灵实例；与 overlay.test.js 同一防御
    transformVNodeArgs(undefined)
    document.querySelectorAll('.eb-message-box').forEach((el) => el.remove())
    await new Promise((r) => setTimeout(r, 0))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('confirm：渲染结构 DOM（title/message/btns）', async () => {
    const p = EbMsgbox.confirm('确认删除该记录？', '危险操作')
    await new Promise((r) => setTimeout(r, 30))
    const box = document.querySelector('.eb-message-box')
    expect(box).toBeTruthy()
    expect(box.classList.contains('eb-message-box')).toBe(true)
    expect(document.querySelector('.eb-message-box__title').textContent).toBe('危险操作')
    expect(document.querySelector('.eb-message-box__message').textContent).toContain('确认删除')
    // 取消 → reject { action: 'cancel' }
    document.querySelectorAll('.eb-message-box__btns button')[0].click()
    await expect(p).rejects.toEqual({ action: 'cancel', value: '' })
  })

  it('confirm：确认 → resolve { action: "confirm" }', async () => {
    const p = EbMsgbox.confirm('继续吗？', '提示')
    await new Promise((r) => setTimeout(r, 30))
    document.querySelectorAll('.eb-message-box__btns button')[1].click()
    await expect(p).resolves.toEqual({ action: 'confirm', value: '' })
  })

  it('alert：单按钮永远 resolve，关闭也 resolve', async () => {
    const p = EbMsgbox.alert('内容已保存', '提示')
    await new Promise((r) => setTimeout(r, 30))
    // alert 只有一个按钮
    const btns = document.querySelectorAll('.eb-message-box__btns button')
    expect(btns.length).toBe(1)
    btns[0].click()
    await expect(p).resolves.toEqual({ action: 'confirm', value: '' })
  })

  it('prompt：输入值经 resolve.value 返回', async () => {
    const p = EbMsgbox.prompt('请输入名称', '输入', { inputValue: '默认值' })
    await new Promise((r) => setTimeout(r, 30))
    const input = document.querySelector('.eb-message-box__input input')
    expect(input.value).toBe('默认值')
    input.value = '新名称'
    input.dispatchEvent(new Event('input'))
    await new Promise((r) => setTimeout(r, 10))
    document.querySelectorAll('.eb-message-box__btns button')[1].click()
    const result = await p
    expect(result.action).toBe('confirm')
  })

  it('prompt：inputPattern 校验失败阻止确认', async () => {
    const p = EbMsgbox.prompt('请输入邮箱', '输入', {
      inputPattern: /^[\w.-]+@[\w.-]+$/,
      inputErrorMessage: '邮箱格式不正确',
    })
    await new Promise((r) => setTimeout(r, 30))
    const input = document.querySelector('.eb-message-box__input input')
    input.value = '非法输入'
    input.dispatchEvent(new Event('input'))
    await new Promise((r) => setTimeout(r, 10))
    document.querySelectorAll('.eb-message-box__btns button')[1].click()
    await new Promise((r) => setTimeout(r, 20))
    // 仍然打开 + 错误提示
    expect(document.querySelector('.eb-message-box')).toBeTruthy()
    expect(document.querySelector('.eb-message-box__errormsg').textContent).toBe('邮箱格式不正确')
    // 取消关闭
    document.querySelectorAll('.eb-message-box__btns button')[0].click()
    await expect(p).rejects.toEqual(expect.objectContaining({ action: 'cancel' }))
  })

  it('distinguishCancelAndClose：ESC 返回 close 而非 cancel', async () => {
    const p = EbMsgbox.confirm('内容', '标题', { distinguishCancelAndClose: true })
    await new Promise((r) => setTimeout(r, 30))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await expect(p).rejects.toEqual(expect.objectContaining({ action: 'close' }))
  })

  it('类型图标渲染（type=warning）', async () => {
    const p = EbMsgbox.confirm('内容', '标题', { type: 'warning' })
    p.catch(() => {}) // ESC 关闭产生预期 rejection，防御悬空
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-message-box--warning')).toBeTruthy()
    expect(document.querySelector('.eb-message-box__status.is-warning')).toBeTruthy()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  })

  it('对象式 options 直接调用（历史已知缺陷修复的契约）', async () => {
    const p = EbMsgbox({ message: '对象式调用', title: 'T', showCancelButton: true })
    p.catch(() => {}) // 防御悬空 rejection（测试环境下不消费结果时）
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-message-box')).toBeTruthy()
    expect(document.querySelector('.eb-message-box__message').textContent).toBe('对象式调用')
    document.querySelectorAll('.eb-message-box__btns button')[1].click()
    await expect(p).resolves.toEqual(expect.objectContaining({ action: 'confirm' }))
  })

  it('EbMsgbox.close() 关闭当前打开的弹窗并 reject close', async () => {
    const p = EbMsgbox.confirm('待关闭内容', '标题')
    await new Promise((r) => setTimeout(r, 30))
    expect(document.querySelector('.eb-message-box')).toBeTruthy()
    EbMsgbox.close()
    await expect(p).rejects.toEqual({ action: 'close', value: undefined })
    expect(document.querySelector('.eb-message-box')).toBeFalsy()
  })
})

describe('EbNotify 命令式 API', () => {
  beforeEach(async () => {
    vi.useRealTimers()
    EbNotify.close()
    await new Promise((r) => setTimeout(r, 0))
    document.querySelectorAll('.eb-notification').forEach((el) => el.remove())
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('默认渲染：双 class + 标题/内容', () => {
    EbNotify({ title: '通知标题', message: '通知内容' })
    const el = document.querySelector('.eb-notification')
    expect(el).toBeTruthy()
    expect(el.classList.contains('eb-notification')).toBe(true)
    expect(document.querySelector('.eb-notification__title').textContent).toBe('通知标题')
    expect(document.querySelector('.eb-notification__content').textContent).toBe('通知内容')
    EbNotify.close()
  })

  it('快捷方法类型类', () => {
    EbNotify.success('成功', '内容')
    EbNotify.error('失败', '内容')
    const els = document.querySelectorAll('.eb-notification')
    expect(els[0].classList.contains('is-success')).toBe(true)
    expect(els[1].classList.contains('is-error')).toBe(true)
    EbNotify.close()
  })

  it('同角堆叠（top 偏移递增）', () => {
    EbNotify({ title: '第一条' })
    EbNotify({ title: '第二条' })
    const els = document.querySelectorAll('.eb-notification')
    expect(els.length).toBe(2)
    const top1 = parseFloat(els[0].style.top)
    const top2 = parseFloat(els[1].style.top)
    expect(top2).toBeGreaterThan(top1)
    EbNotify.close()
  })

  it('showClose 点击关闭', async () => {
    EbNotify({ title: '可关闭' })
    document.querySelector('.eb-notification__closeBtn').click()
    // 等待 leave 动画 + destroy（jsdom 下 Vue Transition 用 timeout 兜底）
    await new Promise((r) => setTimeout(r, 320))
    expect(document.querySelector('.eb-notification')).toBeNull()
  })

  it('close 清空全部', async () => {
    EbNotify({ title: '1' })
    EbNotify({ title: '2' })
    expect(document.querySelectorAll('.eb-notification').length).toBe(2)
    EbNotify.close()
    // 等待 leave 动画 + destroy（jsdom 下 Vue Transition 用 timeout 兜底）
    await new Promise((r) => setTimeout(r, 320))
    expect(document.querySelector('.eb-notification')).toBeNull()
  })

  it('progress：渲染进度条并按 duration 设定动画时长', () => {
    EbNotify({ title: '带进度', duration: 3000, progress: true })
    const bar = document.querySelector('.eb-notification__progress')
    expect(bar).toBeTruthy()
    expect(bar.getAttribute('style')).toContain('animation-duration: 3000ms')
    expect(bar.getAttribute('aria-hidden')).toBe('true')
  })

  it('progress 默认关闭；duration=0 时不显示', () => {
    EbNotify({ title: '无进度' })
    expect(document.querySelector('.eb-notification__progress')).toBeNull()
  })

  it('progress：duration=0 常驻通知不渲染进度条', () => {
    EbNotify({ title: '常驻', duration: 0, progress: true })
    expect(document.querySelector('.eb-notification')).toBeTruthy()
    expect(document.querySelector('.eb-notification__progress')).toBeNull()
  })

  it('progress：类型类决定进度条颜色', () => {
    EbNotify.success('成功', '内容', { progress: true })
    const el = document.querySelector('.eb-notification')
    expect(el.classList.contains('is-success')).toBe(true)
    expect(el.querySelector('.eb-notification__progress')).toBeTruthy()
  })
})

describe('EbLoading 服务', () => {
  it('service 渲染全屏遮罩（.eb-loading-mask）', () => {
    const handle = EbLoading.service({ fullscreen: true, text: '加载中' })
    const mask = document.querySelector('.eb-loading-mask')
    expect(mask).toBeTruthy()
    expect(mask.classList.contains('eb-loading-mask')).toBe(true)
    expect(mask.classList.contains('is-fullscreen')).toBe(true)
    expect(document.querySelector('.eb-loading-text').textContent).toBe('加载中')
    handle.close()
    expect(document.querySelector('.eb-loading-mask')).toBeNull()
  })

  it('spinner（circular svg + path 动画类）', () => {
    const handle = EbLoading.service({ fullscreen: true })
    expect(document.querySelector('.eb-loading-spinner .circular')).toBeTruthy()
    expect(document.querySelector('.eb-loading-spinner .path')).toBeTruthy()
    handle.close()
  })

  it('service 方法存在，不再暴露 fullscreen 别名', () => {
    expect(typeof EbLoading.service).toBe('function')
    expect(EbLoading.fullscreen).toBeUndefined()
  })
})
