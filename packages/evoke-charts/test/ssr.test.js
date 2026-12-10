
// SSR 冒烟：服务端 renderToString 不抛错、占位/空态/加载态正确出画。
// 回归锚点：容器必须带内联宽高（客户端接管前不塌陷，水合无布局跳动）。
import { describe, it, expect } from 'vitest'
import { createSSRApp, h } from 'vue'
import { pathToFileURL } from 'node:url'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
let renderToString
try {
  const spec = '@vue/' + 'server-renderer'
  ;({ renderToString } = await import(spec))
} catch {
  const pnpmPath = resolve(here, '../../../node_modules/.pnpm/node_modules/@vue/server-renderer/index.js')
  ;({ renderToString } = await import(pathToFileURL(pnpmPath).href)
  )
}

import EvChart from '../src/chart.vue'
import EvChart3d from '../src/3d/chart3d.vue'

function render(options, extraProps = {}) {
  const app = createSSRApp({
    render: () => h(EvChart, { options, height: 300, ...extraProps }),
  })
  return renderToString(app)
}

const BAR = {
  type: 'bar',
  labels: ['一月', '二月', '三月'],
  series: [{ name: '销售额', data: [186, 248, 305] }],
}

describe('SSR renderToString', () => {
  it('bar 有数据：容器带内联尺寸，canvas 出画', async () => {
    const html = await render(BAR)
    expect(html).toContain('ev-chart')
    expect(html).toContain('canvas')
    expect(html).toContain('style')
  })

  it('空数据：出「暂无数据」占位，不抛错', async () => {
    const html = await render({ type: 'bar', labels: [], series: [] })
    expect(html).toContain('ev-chart__empty')
  })

  it('loading：出加载态骨架', async () => {
    const html = await render({ ...BAR, loading: true })
    expect(html).toContain('ev-chart__loading')
  })

  it('calendar-heatmap：不抛错出画', async () => {
    const html = await render({
      type: 'calendar-heatmap',
      calendarData: [
        { date: '2026-12-01', value: 3 },
        { date: '2026-12-02', value: 7 },
      ],
    })
    expect(html).toContain('ev-chart')
  })

  it('三维 bar3d：不抛错出画', async () => {
    const app = createSSRApp({
      render: () =>
        h(EvChart3d, {
          options: { type: 'bar3d', labels: ['A', 'B'], series: [{ name: 'S', data: [1, 2] }] },
          height: 300,
        }),
    })
    const html = await renderToString(app)
    expect(html.length).toBeGreaterThan(50)
  })
})
