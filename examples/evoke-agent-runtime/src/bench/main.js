/**
 * 性能基准浏览器入口：由 bench/charts/run.mjs 通过真实 Chromium 驱动。
 *
 * `window.__chartBench.runSample(id)` 每次产出一次完整样本：
 * - 2D：EvChart 挂载首帧、update() 渲染帧、连续 hover 帧、resize 帧、destroy 清理
 * - 3D：EvChart3d 挂载/更新/resize、直接 render3d 的投影与绘制拆分、destroy 清理
 * 挂载动画在 options 中显式关闭，所有数据固定，测量不包含数据构造与克隆。
 */
import { createApp, h, ref, nextTick } from 'vue'
import { EvChart } from '@wil-works/evoke-charts'
import { EvChart3d, render3d } from '@wil-works/evoke-charts/3d'
import '@wil-works/evoke-charts/styles'
import { installProbe, probe } from './probe.js'
import { BENCH_HEIGHT, BENCH_WIDTH, describeScenarios, getScenario } from './scenarios.js'

installProbe()

const root = document.getElementById('bench-root')
const RESIZE_WIDTHS = [880, 920, 860, 900, 840, 960]
const HOVER_STEPS = 16

document.documentElement.classList.remove('dark')

const now = () => performance.now()

function waitUntil(predicate, timeout = 500) {
  return new Promise((resolve) => {
    const started = now()
    const tick = () => {
      let value
      try {
        value = predicate()
      } catch {
        value = null
      }
      if (value) {
        resolve(value)
        return
      }
      if (now() - started >= timeout) {
        resolve(null)
        return
      }
      probe.rawSetTimeout(tick, 1)
    }
    tick()
  })
}

function createHost() {
  const host = document.createElement('div')
  host.className = 'bench-host'
  root.appendChild(host)
  return host
}

function baseSample() {
  return {
    firstFrameMs: null,
    updateMs: null,
    updateLatencyMs: null,
    hoverMs: [],
    resizeMs: [],
    firstDrawCalls: 0,
    direct3d: null,
    cleanup: null,
    errors: [],
  }
}

function applyResourceDiff(beforeHandles, sample, extra = {}) {
  const diff = probe.diffResources(beforeHandles)
  const activeAfter = diff.rafDelta || diff.timerDelta || diff.observerDelta || diff.listenerDelta || diff.leaks.listeners.length
    ? probe.describeActive()
    : null
  sample.cleanup = {
    rafDelta: diff.rafDelta,
    timerDelta: diff.timerDelta,
    observerDelta: diff.observerDelta,
    listenerDelta: diff.listenerDelta,
    leaks: diff.leaks,
    ...extra,
    activeAfter,
  }
}

function measureDestroy({ app, getChart, is3d, beforeHandles, sample }) {
  const chart = getChart()
  let canvasWidth = null
  let canvasHeight = null
  let canvasCleared = false
  let postDestroyErrors = 0
  try {
    const canvas = chart?.getCanvas?.()
    if (canvas) {
      canvasWidth = canvas.width
      canvasHeight = canvas.height
    }
    chart?.destroy?.()
    if (canvas) {
      canvasCleared = canvas.width === 0 && canvas.height === 0
    }
  } catch (error) {
    postDestroyErrors++
    sample.errors.push(`destroy: ${error?.message || error}`)
  }
  try {
    app.unmount()
  } catch (error) {
    postDestroyErrors++
    sample.errors.push(`unmount: ${error?.message || error}`)
  }
  const drawsBefore = probe.getDrawCalls()
  try {
    window.dispatchEvent(new Event('pointerup'))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    document.dispatchEvent(new Event('ev-theme-change'))
  } catch {
    postDestroyErrors++
  }
  return new Promise((resolve) => {
    probe.rawSetTimeout(() => {
      const postDestroyDraws = probe.getDrawCalls() - drawsBefore
      applyResourceDiff(beforeHandles, sample, {
        canvasWidth,
        canvasHeight,
        canvasCleared,
        postDestroyDraws,
        postDestroyErrors,
      })
      const c = sample.cleanup
      c.clean = c.rafDelta === 0
        && c.timerDelta === 0
        && c.observerDelta === 0
        && c.listenerDelta === 0
        && c.postDestroyDraws === 0
        && c.postDestroyErrors === 0
        && (is3d || c.canvasCleared)
      resolve()
    }, 0)
  })
}

async function run2dSample(scenario, sample) {
  const host = createHost()
  const options = scenario.buildOptions()
  const chartRef = ref(null)
  const app = createApp({
    render: () => h(EvChart, { ref: chartRef, options, height: BENCH_HEIGHT, responsive: true }),
  })
  probe.reset()
  const beforeHandles = probe.captureResources()
  try {
    const mountStart = now()
    app.mount(host)
    const mountWall = now() - mountStart
    const firstFrame = probe.lastFrame() || (await probe.waitForFrame(500))
    sample.firstFrameMs = mountWall
    sample.firstDrawCalls = firstFrame ? firstFrame.drawCalls : probe.getDrawCalls()
    if (!firstFrame) sample.errors.push('首帧未捕获渲染帧')

    // 等首帧 ResizeObserver 初始回调落定（其 debouncedRender(false) 若晚于 update 会覆盖本次更新）
    await new Promise((resolve) => probe.rawRAF(() => probe.rawRAF(resolve)))

    // update：构造新 options 不计入耗时；测量 update() 触发的单帧渲染耗时
    const nextOptions = scenario.buildUpdateOptions()
    probe.clearFrames()
    const updateStart = now()
    chartRef.value.update(nextOptions)
    // 部分分支会同步渲染（redraw），另一些经 16ms 防抖后渲染；同步帧直接取，否则等下一帧
    let updateFrame = probe.lastFrame()
    if (!updateFrame) updateFrame = await probe.waitForFrame(1500)
    sample.updateLatencyMs = now() - updateStart
    if (!updateFrame) {
      sample.errors.push('update 未捕获渲染帧')
    } else {
      sample.updateMs = updateFrame.duration
    }

    // 连续 hover：沿画布均匀移动，等每次重绘完成（showTooltipAt 同步 redraw，需先取同步帧）
    const canvas = chartRef.value.getCanvas()
    const rect = canvas.getBoundingClientRect()
    for (let i = 0; i < HOVER_STEPS; i++) {
      const x = rect.left + rect.width * (0.12 + (0.76 * i) / (HOVER_STEPS - 1))
      const y = rect.top + rect.height * (0.35 + 0.2 * ((i % 3) / 2))
      probe.clearFrames()
      canvas.dispatchEvent(new PointerEvent('pointermove', {
        clientX: x,
        clientY: y,
        bubbles: true,
        pointerId: 1,
        pointerType: 'mouse',
      }))
      let frame = probe.lastFrame()
      // showTooltipAt 同步 redraw；未命中时无帧，短等异步分支即可，避免每个空点等长超时
      if (!frame) frame = await probe.waitForFrame(40)
      if (frame) sample.hoverMs.push(frame.duration)
    }
    if (sample.hoverMs.length === 0) sample.errors.push('hover 未捕获渲染帧')

    // resize：改容器宽度触发 ResizeObserver → debouncedRender(false)
    for (const width of RESIZE_WIDTHS) {
      probe.clearFrames()
      host.style.width = `${width}px`
      let frame = probe.lastFrame()
      if (!frame) frame = await probe.waitForFrame(1200)
      if (frame) sample.resizeMs.push(frame.duration)
    }
    if (sample.resizeMs.length === 0) sample.errors.push('resize 未捕获渲染帧')
  } finally {
    await measureDestroy({
      app,
      getChart: () => chartRef.value,
      is3d: false,
      beforeHandles,
      sample,
    })
    host.remove()
  }
}

async function run3dSample(scenario, sample) {
  const host = createHost()
  const options = scenario.buildOptions()
  const chartRef = ref(null)
  const app = createApp({
    render: () => h(EvChart3d, { ref: chartRef, options, height: BENCH_HEIGHT, responsive: true }),
  })
  probe.reset()
  const beforeHandles = probe.captureResources()
  try {
    const mountStart = now()
    app.mount(host)
    await nextTick()
    const mounted = await waitUntil(() => chartRef.value?.getProjected(), 1500)
    sample.firstFrameMs = now() - mountStart
    sample.firstDrawCalls = probe.getDrawCalls()
    if (!mounted) sample.errors.push('3D 首帧未完成渲染')

    const nextOptions = scenario.buildUpdateOptions()
    const beforeProjected = chartRef.value.getProjected()
    const updateStart = now()
    chartRef.value.update(nextOptions)
    const updated = await waitUntil(() => {
      const current = chartRef.value?.getProjected()
      return current && current !== beforeProjected ? current : null
    }, 1500)
    sample.updateLatencyMs = now() - updateStart
    sample.updateMs = sample.updateLatencyMs
    if (!updated) sample.errors.push('3D update 未完成渲染')

    // 3D resize：容器宽度变化后同步调用实例 resize()
    for (const width of RESIZE_WIDTHS) {
      host.style.width = `${width}px`
      const start = now()
      chartRef.value.resize()
      sample.resizeMs.push(now() - start)
    }

    // 直接 render3d：记录投影（含建景与绘制循环控制，= 帧总耗时 - Canvas API 调用耗时）与绘制耗时
    const directCanvas = document.createElement('canvas')
    directCanvas.width = BENCH_WIDTH
    directCanvas.height = BENCH_HEIGHT
    directCanvas.style.width = `${BENCH_WIDTH}px`
    directCanvas.style.height = `${BENCH_HEIGHT}px`
    document.body.appendChild(directCanvas)
    try {
      const directOptions = scenario.buildOptions()
      const params = {
        options: directOptions,
        dpr: 1,
        progress: 1,
        hiddenSeries: new Set(),
        hoverKey: null,
      }
      probe.setTiming(true)
      probe.startBurst({ timing: true })
      const start = now()
      const result = render3d(directCanvas, params)
      const renderMs = now() - start
      const burst = probe.endBurst()
      probe.setTiming(false)
      sample.direct3d = {
        renderMs,
        drawMs: burst.drawMs,
        projectionMs: Math.max(0, renderMs - burst.drawMs),
        drawCalls: burst.drawCalls,
        items: result.stats?.total ?? null,
        pickable: result.stats?.pickable ?? null,
      }
    } finally {
      probe.setTiming(false)
      directCanvas.remove()
    }
  } finally {
    await measureDestroy({
      app,
      getChart: () => chartRef.value,
      is3d: true,
      beforeHandles,
      sample,
    })
    host.remove()
  }
}

async function runSample(id) {
  const scenario = getScenario(id)
  const sample = baseSample()
  if (scenario.engine === '3d') await run3dSample(scenario, sample)
  else await run2dSample(scenario, sample)
  return sample
}

window.__chartBench = {
  ready: true,
  viewport: { width: BENCH_WIDTH, height: BENCH_HEIGHT, dpr: window.devicePixelRatio },
  describe: () => describeScenarios(),
  runSample,
}

