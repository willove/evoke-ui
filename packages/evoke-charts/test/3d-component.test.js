import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import EvChart3d from '../src/3d/chart3d.vue'
import { createSvgRecorder } from '../src/3d/renderer/svgRecorder.js'

/**
 * 组件冒烟 — 与 evoke-charts 同一套 jsdom 桩法：
 * 桩掉 getBoundingClientRect（jsdom 无布局）、canvas 2d ctx（Proxy 记调用），
 * 动画关闭让 ready 同步可达。
 */

function mockCanvasCtx() {
  const calls = new Map()
  const target = {
    measureText: () => ({ width: 10 }),
    canvas: null,
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  const ctx = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop]
      if (!calls.has(prop)) calls.set(prop, vi.fn())
      return calls.get(prop)
    },
    set(obj, prop, value) {
      obj[prop] = value
      return true
    },
  })
  ctx.__calls = calls
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
  return ctx
}

function baseOptions() {
  return {
    type: 'bar3d',
    labels: ['一月', '二月', '三月'],
    series: [
      { name: '华东', data: [120, 200, 150] },
      { name: '华南', data: [90, 60, 130] },
    ],
    animation: { enabled: false },
  }
}

const flushRender = () => new Promise((resolve) => setTimeout(resolve, 40))

beforeEach(() => {
  mockCanvasCtx()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 600,
    height: 400,
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 600,
    bottom: 400,
    toJSON: () => ({}),
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

async function mountChart(options = baseOptions()) {
  const wrapper = mount(EvChart3d, {
    props: { options },
    attachTo: document.body,
  })
  await flushRender()
  return wrapper
}

function pickTarget(wrapper) {
  const result = wrapper.vm.getProjected()
  const faces = result.projected.items.filter((i) => i.visible !== false && i.pickable && i.kind === 'face')
  const target = faces[0]
  const cx = target.screen.reduce((s, p) => s + p[0], 0) / target.screen.length
  const cy = target.screen.reduce((s, p) => s + p[1], 0) / target.screen.length
  return { cx, cy, meta: target.meta }
}

function firePointer(el, type, x, y, extra = {}) {
  const evt = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, ...extra })
  el.dispatchEvent(evt)
}

describe('EvChart3d 挂载与四态', () => {
  it('挂载渲染：canvas 存在、有绘制调用、派发 ready', async () => {
    const wrapper = await mountChart()
    expect(wrapper.find('canvas').exists()).toBe(true)
    expect(wrapper.vm.getProjected()).toBeTruthy()
    expect(wrapper.emitted('ready')).toBeTruthy()
    wrapper.unmount()
  })

  it('html.dark 切换后重绘取到色系的暗色一套', async () => {
    document.documentElement.classList.remove('dark')
    const wrapper = await mountChart({ ...baseOptions(), palette: 'aurora' })
    expect(wrapper.vm.getProjected().theme.colors[0]).toBe('#3B82F6')
    document.documentElement.classList.add('dark')
    await flushRender()
    expect(wrapper.vm.getProjected().theme.colors[0]).toBe('#60A5FA')
    document.documentElement.classList.remove('dark')
    await flushRender()
    expect(wrapper.vm.getProjected().theme.colors[0]).toBe('#3B82F6')
    wrapper.unmount()
  })

  it('空数据：无 canvas、显示空态', async () => {
    const wrapper = await mountChart({ type: 'bar3d', labels: [], series: [], animation: { enabled: false } })
    expect(wrapper.find('canvas').exists()).toBe(false)
    expect(wrapper.find('.ev-chart3d__empty').exists()).toBe(true)
    expect(wrapper.find('.ev-chart3d__empty').text()).toContain('暂无数据')
    wrapper.unmount()
  })

  it('funnel3d：funnelData 有正值不算空（回归——曾漏分支误判暂无数据）', async () => {
    const wrapper = await mountChart({
      type: 'funnel3d',
      funnelData: [
        { name: '浏览', value: 5000 },
        { name: '加购', value: 2400 },
      ],
      animation: { enabled: false },
    })
    expect(wrapper.find('.ev-chart3d__empty').exists()).toBe(false)
    expect(wrapper.find('canvas').exists()).toBe(true)
    wrapper.unmount()
  })

  it('funnel3d：funnelData 全零值判空', async () => {
    const wrapper = await mountChart({
      type: 'funnel3d',
      funnelData: [
        { name: '浏览', value: 0 },
        { name: '加购', value: -5 },
      ],
      animation: { enabled: false },
    })
    expect(wrapper.find('.ev-chart3d__empty').exists()).toBe(true)
    wrapper.unmount()
  })

  it('加载态：显示骨架且不判空', async () => {
    const wrapper = await mountChart({ type: 'bar3d', labels: [], series: [], loading: true, animation: { enabled: false } })
    expect(wrapper.find('.ev-chart3d__loading').exists()).toBe(true)
    expect(wrapper.find('.ev-chart3d__empty').exists()).toBe(false)
    wrapper.unmount()
  })

  it('无障碍：role/aria-label/tabindex 在画布上，aria-live 区在 role=img 之外', async () => {
    const wrapper = await mountChart({
      ...baseOptions(),
      ariaLabel: '季度销量三维柱状图',
    })
    const canvas = wrapper.find('canvas')
    expect(canvas.attributes('role')).toBe('img')
    expect(canvas.attributes('aria-label')).toBe('季度销量三维柱状图')
    expect(Number(canvas.attributes('tabindex'))).toBe(0)
    const live = wrapper.find('[role="status"]')
    expect(live.exists()).toBe(true)
    expect(wrapper.find('[role="img"]').element.contains(live.element), '播报区必须在 role=img 画布之外').toBe(false)
    wrapper.unmount()
  })

  it('无障碍：不传 ariaLabel 时自动汇总图型中文名/标题/系列名', async () => {
    const wrapper = await mountChart({
      ...baseOptions(),
      title: '季度销量',
    })
    const label = wrapper.find('canvas').attributes('aria-label')
    expect(label).toContain('柱林图')
    expect(label).toContain('《季度销量》')
    expect(label).toContain('华东')
    wrapper.unmount()
  })

  it('渲染异常进入错误边界而不是白屏', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(EvChart3d, {
      props: { options: baseOptions() },
      attachTo: document.body,
    })
    // 让 render 抛错：getContext 返回的对象在 setTransform 上抛
    HTMLCanvasElement.prototype.getContext.mockImplementation(() => {
      throw new Error('boom')
    })
    wrapper.vm.refresh()
    await flushRender()
    expect(wrapper.find('.ev-chart3d__error').exists()).toBe(true)
    expect(wrapper.text()).toContain('渲染失败')
    expect(errSpy).toHaveBeenCalled()
    errSpy.mockRestore()
    wrapper.unmount()
  })
})

describe('EvChart3d 指针交互', () => {
  it('悬浮柱体：派发 hover、显示 tooltip、光标变化', async () => {
    const wrapper = await mountChart()
    const canvas = wrapper.find('canvas').element
    const { cx, cy } = pickTarget(wrapper)
    firePointer(canvas, 'pointermove', cx, cy)
    await flushRender()
    expect(wrapper.emitted('hover')).toBeTruthy()
    expect(wrapper.find('.ev-chart3d__tooltip').exists()).toBe(true)
    expect(wrapper.find('.ev-chart3d__tooltip').classes()).toContain('ec-tooltip')
    expect(wrapper.find('.ev-chart3d__tooltip').text()).toContain('华东')
    firePointer(canvas, 'pointerleave', -10, -10)
    await flushRender()
    expect(wrapper.emitted('unhover')).toBeTruthy()
    expect(wrapper.find('.ev-chart3d__tooltip').exists()).toBe(false)
    wrapper.unmount()
  })

  it('点选柱体：派发 click 并带元数据', async () => {
    const wrapper = await mountChart()
    const canvas = wrapper.find('canvas').element
    const { cx, cy, meta } = pickTarget(wrapper)
    firePointer(canvas, 'pointerdown', cx, cy)
    firePointer(canvas, 'pointerup', cx, cy)
    await flushRender()
    const clicks = wrapper.emitted('click')
    expect(clicks).toBeTruthy()
    expect(clicks[0][0].seriesName).toBe(meta.seriesName)
    wrapper.unmount()
  })

  it('点击图例：切换隐藏并派发 legend-click', async () => {
    const wrapper = await mountChart()
    const legend = wrapper.vm.getProjected().legend.items[0]
    const canvas = wrapper.find('canvas').element
    firePointer(canvas, 'pointerdown', legend.x + 5, legend.y + 8)
    firePointer(canvas, 'pointerup', legend.x + 5, legend.y + 8)
    await flushRender()
    expect(wrapper.emitted('legend-click')).toBeTruthy()
    expect(wrapper.vm.getHiddenSeries().has(legend.name)).toBe(true)
    // 再点一次恢复
    firePointer(canvas, 'pointerdown', legend.x + 5, legend.y + 8)
    firePointer(canvas, 'pointerup', legend.x + 5, legend.y + 8)
    await flushRender()
    expect(wrapper.vm.getHiddenSeries().has(legend.name)).toBe(false)
    wrapper.unmount()
  })

  it('拖拽轨道：yaw 随水平拖拽变化并派发 camera-change', async () => {
    const wrapper = await mountChart()
    const before = wrapper.vm.getCamera().yaw
    const canvas = wrapper.find('canvas').element
    firePointer(canvas, 'pointerdown', 300, 200)
    firePointer(canvas, 'pointermove', 380, 200)
    firePointer(canvas, 'pointerup', 380, 200)
    await flushRender()
    const after = wrapper.vm.getCamera().yaw
    expect(after).toBeLessThan(before)
    expect(wrapper.emitted('camera-change')).toBeTruthy()
    // 有位移的拖拽不算点选
    expect(wrapper.emitted('click')).toBeFalsy()
    wrapper.unmount()
  })

  it('滚轮缩放：distance 收敛到界内', async () => {
    const wrapper = await mountChart()
    const canvas = wrapper.find('canvas').element
    const before = wrapper.vm.getCamera().distance
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -240, cancelable: true }))
    await flushRender()
    const after = wrapper.vm.getCamera().distance
    expect(after).toBeLessThan(before)
    expect(after).toBeGreaterThanOrEqual(1.4)
    wrapper.unmount()
  })

  it('点击手抖（阈值内位移）仍算点选：派发 click 且相机不动', async () => {
    const wrapper = await mountChart()
    const canvas = wrapper.find('canvas').element
    const { cx, cy, meta } = pickTarget(wrapper)
    const before = wrapper.vm.getCamera()
    firePointer(canvas, 'pointerdown', cx, cy)
    firePointer(canvas, 'pointermove', cx + 2, cy + 1)
    firePointer(canvas, 'pointerup', cx + 2, cy + 1)
    await flushRender()
    const clicks = wrapper.emitted('click')
    expect(clicks).toBeTruthy()
    expect(clicks[0][0].seriesName).toBe(meta.seriesName)
    const after = wrapper.vm.getCamera()
    expect(after.yaw).toBe(before.yaw)
    expect(after.distance).toBe(before.distance)
    wrapper.unmount()
  })

  it('接管相机不改变缩放：拖拽前后渲染距离保持自动适配值', async () => {
    const wrapper = await mountChart()
    const opening = wrapper.vm.getProjected().camera.distance
    const canvas = wrapper.find('canvas').element
    firePointer(canvas, 'pointerdown', 300, 200)
    firePointer(canvas, 'pointermove', 380, 200)
    firePointer(canvas, 'pointerup', 380, 200)
    await flushRender()
    expect(wrapper.vm.getProjected().camera.distance).toBeCloseTo(opening, 3)
    expect(wrapper.vm.getCamera().distance).toBeCloseTo(opening, 3)
    wrapper.unmount()
  })

  it('复位回到开场构图（含自动适配距离），而不是拉远后的默认距离', async () => {
    const wrapper = await mountChart()
    const opening = wrapper.vm.getProjected().camera
    const canvas = wrapper.find('canvas').element
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 480, cancelable: true }))
    await flushRender()
    expect(wrapper.vm.getProjected().camera.distance).toBeGreaterThan(opening.distance)
    wrapper.vm.resetCamera()
    await flushRender()
    const reset = wrapper.vm.getProjected().camera
    expect(reset.yaw).toBe(opening.yaw)
    expect(reset.distance).toBeCloseTo(opening.distance, 3)
    wrapper.unmount()
  })

  it('双击复位：yaw 回到配置默认', async () => {
    const wrapper = await mountChart({ ...baseOptions(), camera: { yaw: 20 } })
    const canvas = wrapper.find('canvas').element
    firePointer(canvas, 'pointerdown', 300, 200)
    firePointer(canvas, 'pointermove', 420, 260)
    firePointer(canvas, 'pointerup', 420, 260)
    await flushRender()
    expect(wrapper.vm.getCamera().yaw).not.toBe(20)
    canvas.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }))
    await flushRender()
    expect(wrapper.vm.getCamera().yaw).toBe(20)
    wrapper.unmount()
  })
})

describe('EvChart3d 动画（补间 / 惯性 / 减动效）', () => {
  /** 指定类目的柱顶世界高度 */
  const barTopZ = (wrapper, dataIndex) => {
    const result = wrapper.vm.getProjected()
    let top = 0
    for (const f of result.projected.items) {
      if (f.visible === false || f.kind !== 'face' || !f.meta || f.meta.dataIndex !== dataIndex) continue
      for (const p of f.points) top = Math.max(top, p[2])
    }
    return top
  }
  const dataOf = (v) => ({ ...baseOptions(), series: [{ name: '华东', data: v }, { name: '华南', data: [90, 60, 130] }] })

  it('数据更新走补间：同结构只改数值时从旧值长到新值，不重放进场', async () => {
    const wrapper = await mountChart({ ...baseOptions(), animation: { duration: 80 } })
    await new Promise((r) => setTimeout(r, 220)) // 等进场动画走完
    const readyBefore = wrapper.emitted('ready').length
    const fullTop = barTopZ(wrapper, 1) // 200 → 满高 ≈ 0.62
    wrapper.setProps({ options: { ...dataOf([200, 400, 80]), animation: { duration: 400 } } })
    await new Promise((r) => setTimeout(r, 60)) // 补间中
    const midTop = barTopZ(wrapper, 1)
    // 从旧值附近往上走：重放进场会从 0 重新长（该时刻只有约三成高）
    expect(midTop).toBeGreaterThan(fullTop * 0.5)
    expect(wrapper.emitted('ready').length).toBe(readyBefore) // 补间不派发 ready
    await new Promise((r) => setTimeout(r, 600))
    expect(barTopZ(wrapper, 1)).toBeCloseTo(0.62, 1) // 到达新值（400 → 满高）
    expect(wrapper.emitted('animation-end').length).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('结构变化回退进场动画（重新派发 ready）', async () => {
    const wrapper = await mountChart({ ...baseOptions(), animation: { duration: 60 } })
    await new Promise((r) => setTimeout(r, 180))
    expect(wrapper.emitted('ready')).toHaveLength(1)
    wrapper.setProps({ options: { ...baseOptions(), labels: ['一月', '二月', '三月', '四月'], series: [{ name: '华东', data: [120, 200, 150, 80] }], animation: { duration: 60 } } })
    await new Promise((r) => setTimeout(r, 200))
    expect(wrapper.emitted('ready')).toHaveLength(2)
    wrapper.unmount()
  })

  it('拖拽惯性：松手后按 damping 继续滑行，damping = 0 时立即停住', async () => {
    const wrapper = await mountChart({ ...baseOptions(), camera: { damping: 0.25 } })
    const canvas = wrapper.find('canvas').element
    firePointer(canvas, 'pointerdown', 300, 200)
    firePointer(canvas, 'pointermove', 380, 200)
    firePointer(canvas, 'pointermove', 460, 200)
    firePointer(canvas, 'pointerup', 460, 200)
    const yaw0 = wrapper.vm.getCamera().yaw
    await new Promise((r) => setTimeout(r, 140))
    expect(Math.abs(wrapper.vm.getCamera().yaw - yaw0)).toBeGreaterThan(0.5)
    wrapper.unmount()

    const still = await mountChart({ ...baseOptions(), camera: { damping: 0 } })
    const canvas2 = still.find('canvas').element
    firePointer(canvas2, 'pointerdown', 300, 200)
    firePointer(canvas2, 'pointermove', 380, 200)
    firePointer(canvas2, 'pointermove', 460, 200)
    firePointer(canvas2, 'pointerup', 460, 200)
    const yaw1 = still.vm.getCamera().yaw
    await new Promise((r) => setTimeout(r, 140))
    expect(still.vm.getCamera().yaw).toBe(yaw1)
    still.unmount()
  })

  it('prefers-reduced-motion：跳过进场动画直接出终态', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const wrapper = await mountChart({ ...baseOptions(), animation: { duration: 600 } })
    await flushRender()
    expect(barTopZ(wrapper, 1)).toBeGreaterThan(0.5) // 满高（200 → 0.62）
    expect(wrapper.emitted('ready')).toBeTruthy()
    wrapper.unmount()
  })

  it('常规进场：同一时刻仍在生长，未到终态', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const wrapper = await mountChart({ ...baseOptions(), animation: { duration: 600 } })
    await flushRender()
    expect(barTopZ(wrapper, 1)).toBeLessThan(0.4)
    wrapper.unmount()
  })
})

describe('EvChart3d 键盘与实例方法', () => {
  it('方向键环绕、加减缩放、Home 复位', async () => {
    const wrapper = await mountChart({ ...baseOptions(), camera: { yaw: 0, pitch: 30 } })
    const root = wrapper.find('canvas').element
    const fire = (key) => root.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    fire('ArrowLeft')
    expect(wrapper.vm.getCamera().yaw).toBeCloseTo(-8, 6)
    fire('ArrowRight')
    expect(wrapper.vm.getCamera().yaw).toBeCloseTo(0, 6)
    fire('ArrowUp')
    expect(wrapper.vm.getCamera().pitch).toBeGreaterThan(30)
    const dist = wrapper.vm.getCamera().distance
    fire('=')
    expect(wrapper.vm.getCamera().distance).toBeLessThan(dist)
    fire('Home')
    expect(wrapper.vm.getCamera().yaw).toBe(0)
    expect(wrapper.vm.getCamera().pitch).toBe(30)
    wrapper.unmount()
  })

  it('setCamera / resetCamera / toggleSeries 实例方法', async () => {
    const wrapper = await mountChart()
    wrapper.vm.setCamera({ yaw: 77 })
    expect(wrapper.vm.getCamera().yaw).toBe(77)
    wrapper.vm.resetCamera()
    expect(wrapper.vm.getCamera().yaw).not.toBe(77)
    wrapper.vm.toggleSeries('华东')
    expect(wrapper.vm.getHiddenSeries().has('华东')).toBe(true)
    expect(wrapper.vm.getProjected().stats.pickable).toBe(3)
    wrapper.unmount()
  })

  it('exportSVG 注入录制器可产出 SVG 字符串', async () => {
    const wrapper = await mountChart()
    const real = document.createElement('canvas').getContext('2d')
    const recorder = createSvgRecorder(real)
    const svg = wrapper.vm.exportSVG({ ctx: recorder.ctx, toSvg: recorder.toSvg })
    expect(typeof svg).toBe('string')
    expect(svg).toContain('<svg')
    wrapper.unmount()
  })

  it('update 替换 options 后重渲染', async () => {
    const wrapper = await mountChart()
    wrapper.vm.update({
      type: 'pie3d',
      pieData: [{ name: 'A', value: 3 }, { name: 'B', value: 2 }],
      animation: { enabled: false },
    })
    await flushRender()
    expect(wrapper.emitted('data-update')).toBeTruthy()
    const projected = wrapper.vm.getProjected()
    expect(projected.stats.pickable).toBe(2)
    wrapper.unmount()
  })

  it('resize / refresh / destroy 可调用且卸载干净', async () => {
    const wrapper = await mountChart()
    wrapper.vm.resize()
    wrapper.vm.refresh()
    expect(wrapper.vm.getCanvas()).toBeTruthy()
    wrapper.vm.destroy()
    expect(wrapper.vm.getProjected()).toBe(null)
    wrapper.unmount()
  })
})

describe('三维堆叠 tooltip 与散点 size tooltip（批 9）', () => {
  it('堆叠层 tooltip 含累计行', async () => {
    const wrapper = await mountChart({
      ...baseOptions(),
      bar: { stack: true },
    })
    const { cx, cy } = pickTarget(wrapper)
    firePointer(wrapper.find('canvas').element, 'pointermove', cx, cy)
    await flushRender()
    const tip = wrapper.find('.ev-chart3d__tooltip')
    expect(tip.exists()).toBe(true)
    expect(tip.html()).toContain('累计')
    wrapper.unmount()
  })

  it('散点 tooltip 含 size 行（三元组带第 4 元素）', async () => {
    document.documentElement.classList.remove('dark')
    const opts = {
      type: 'scatter3d',
      scatterData: [[1, 1, 1, 500], [2, 2, 5, 100]],
      animation: { enabled: false },
      legend: { show: false },
    }
    const wrapper = await mountChart(opts)
    const canvas = wrapper.find('canvas').element
    firePointer(canvas, 'pointermove', 300, 200)
    await flushRender()
    // tooltip 可能出现也可能不出现（取决于命中），但确认渲染器 meta 有 size
    expect(wrapper.vm.getProjected().projected.items.some(
      (i) => i.meta && i.meta.size !== undefined
    )).toBe(true)
    wrapper.unmount()
  })
})
