import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import EbDialog from '../src/components/dialog/index.vue'
import EbDrawer from '../src/components/drawer/index.vue'
import EbActionSheet from '../src/components/action-sheet/index.vue'
import EbImageviewer from '../src/components/image-viewer/index.vue'
import EbCommandPalette from '../src/components/command-palette/index.vue'

/**
 * 浮层层级契约 —— 所有浮层共用一条全局队列，规则只有一条：
 * 打开时取号，后打开的压住此前打开的一切。
 *
 * 此前 Popper 走 2000+random、命令面板写死 2400、抽屉/对话框/动作面板/图片查看器
 * 只在 setup 取一次号，几种方案混在一起，于是「弹层里的下拉看不见」「面板开着时提示
 * 被盖住」这类问题会反复出现。本文件按组件锁住「每次打开都取新号」。
 */

const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms))

let wrapper

afterEach(async () => {
  wrapper?.unmount()
  wrapper = null
  await wait(10)
  document.body.innerHTML = ''
})

/** 受控开关：测试里直接翻 visible 打开、再关掉 */
function mountToggle(component, props = {}) {
  const open = ref(true)
  wrapper = mount(
    defineComponent(() => () =>
      h(component, {
        modelValue: open.value,
        'onUpdate:modelValue': (v) => (open.value = v),
        ...props,
      })
    ),
    { attachTo: document.body }
  )
  return open
}

function zOf(selector) {
  const el = document.querySelector(selector)
  if (!el) return null
  return Number(el.style.zIndex)
}

/** 关掉再打开一次，比较两次的层级 */
async function reopeningRaises(component, selector, props = {}) {
  const open = mountToggle(component, props)
  await wait()
  const first = zOf(selector)
  expect(first).toBeGreaterThanOrEqual(2000)

  open.value = false
  await wait(80)
  open.value = true
  await wait(80)
  const second = zOf(selector)

  expect(second).toBeGreaterThan(first)
  return { first, second }
}

describe('浮层层级：每次打开从全局队列取号', () => {
  it('对话框重开层级递增', async () => {
    await reopeningRaises(EbDialog, '.eb-overlay')
  })

  it('抽屉重开层级递增', async () => {
    await reopeningRaises(EbDrawer, '.eb-overlay--drawer')
  })

  it('动作面板重开层级递增', async () => {
    await reopeningRaises(EbActionSheet, '.eb-action-sheet__overlay', { title: '操作' })
  })

  it('图片查看器重开层级递增', async () => {
    await reopeningRaises(EbImageviewer, '.eb-image-viewer__wrapper', {
      urlList: ['/a.png'],
    })
  })

  it('命令面板重开层级递增，不再是写死的 2400', async () => {
    const { first, second } = await reopeningRaises(EbCommandPalette, '.eb-command-palette')
    expect(first).not.toBe(2400)
    expect(second).not.toBe(2400)
  })
})

describe('浮层层级：后打开的压住此前打开的', () => {
  const drawerZ = () => zOf('.eb-overlay--drawer')
  // 抽屉遮罩本身也带 .eb-overlay，所以对话框的遮罩要从面板往上找
  const dialogZ = () => Number(document.querySelector('.eb-overlay-dialog')?.closest('.eb-overlay')?.style.zIndex)

  it('先开抽屉、后开对话框，对话框在抽屉之上；反过来打开时抽屉在上', async () => {
    const drawerOpen = ref(false)
    const dialogOpen = ref(false)
    wrapper = mount(
      defineComponent(() => () => [
        h(EbDrawer, {
          modelValue: drawerOpen.value,
          'onUpdate:modelValue': (v) => (drawerOpen.value = v),
        }, () => h('p', '抽屉')),
        h(EbDialog, {
          modelValue: dialogOpen.value,
          'onUpdate:modelValue': (v) => (dialogOpen.value = v),
        }, () => h('p', '对话框')),
      ]),
      { attachTo: document.body }
    )

    drawerOpen.value = true
    await wait(60)
    dialogOpen.value = true
    await wait(60)
    expect(drawerZ()).toBeGreaterThanOrEqual(2000)
    // 抽屉挂载在前、对话框在后；判定只看打开顺序
    expect(dialogZ()).toBeGreaterThan(drawerZ())

    dialogOpen.value = false
    await wait(80)
    drawerOpen.value = false
    await wait(80)

    // 现在反过来：对话框先开、抽屉后开，抽屉必须压住对话框
    dialogOpen.value = true
    await wait(60)
    drawerOpen.value = true
    await wait(60)
    expect(drawerZ()).toBeGreaterThan(dialogZ())
  })
})

