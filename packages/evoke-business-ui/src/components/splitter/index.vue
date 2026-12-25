<template>
  <div
    ref="containerRef"
    class="eb-splitter"
    :class="layout === 'horizontal' ? 'is-horizontal' : 'is-vertical'"
    :data-state="splitterState"
  >
    <slot />
  </div>
</template>

<script setup>
/**
 * EbSplitter — 分隔面板容器
 * 面板注册 + 尺寸分摊 + 拖拽（min/max 夹角互不越界）+ 折叠；
 * resize 事件回传百分比数组。子面板 EbSplitterPanel 通过 inject 自渲染拖拽条。
 */
import { computed, provide, ref, reactive, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  layout: {
    type: String,
    default: 'horizontal',
    validator: (v) => ['horizontal', 'vertical'].includes(v),
  },
})

const emit = defineEmits([
  /**
   * 尺寸变化；载荷 = [各面板占比字符串数组, { source }]。
   * source = 'user'（拖拽/键盘/折叠，用户的意图，可持久化）| 'system'
   * （挂载初始化 / 容器 ResizeObserver 重分摊，合成值——回写它会把量测
   * 时刻的容器尺寸固化为声明尺寸，慢加载下实测写坏布局树，消费方须过滤）。
   */
  'resize',
])

const containerRef = ref(null)
const containerSize = ref(0)

// ─── 面板注册 ───
const panels = reactive([])
const sizes = ref([])
let nextUid = 0

function registerPanel(entry) {
  panels.push(entry)
  sizes.value.push(0)
  recalculate()
}

function unregisterPanel(uid) {
  const idx = panels.findIndex((p) => p.uid === uid)
  if (idx >= 0) {
    panels.splice(idx, 1)
    sizes.value.splice(idx, 1)
    collapsedSizes.delete(uid)
    if (collapsedUids.value.has(uid)) {
      const next = new Set(collapsedUids.value)
      next.delete(uid)
      collapsedUids.value = next
    }
    recalculate(containerSize.value > 0 ? containerSize.value : null)
  }
}

function updatePanel(uid, updates) {
  const panel = panels.find((p) => p.uid === uid)
  if (panel) {
    const sizeChanged = updates.size !== panel.size || updates.defaultSize !== panel.defaultSize
    Object.assign(panel, updates)
    if (sizeChanged) {
      recalculate()
    }
  }
}

function getPanelIndex(uid) {
  return panels.findIndex((p) => p.uid === uid)
}

function getPanelCount() {
  return panels.length
}

/**
 * 键盘 resize：拖拽条的键盘语义（role=separator + 方向键）。
 * 与拖拽**同一套夹角**：前面板 newA 在 [minA, maxA] 夹住，后面板吃 totalAB - newA
 * 再过 [minB, maxB]——不复用这套就会出现"键盘能突破 min/max"的分裂语义。
 * @param {number} barIndex 条索引（= 前面板索引）
 * @param {{ kind: 'step'|'min'|'max', delta?: number }} action
 */
function keyboardResize(barIndex, action) {
  const panelA = panels[barIndex]
  const panelB = panels[barIndex + 1]
  if (!panelA || !panelB) return
  if (panelA.resizable === false || panelB.resizable === false) return

  const totalSize = containerSize.value
  const minA = parseSizeValue(panelA.min, totalSize) ?? 0
  const maxA = parseSizeValue(panelA.max, totalSize) ?? totalSize

  const startA = sizes.value[barIndex]
  const startB = sizes.value[barIndex + 1]
  const totalAB = startA + startB

  const minB = parseSizeValue(panelB.min, totalSize) ?? 0
  const maxB = parseSizeValue(panelB.max, totalSize) ?? totalSize

  let newA = startA
  if (action.kind === 'step') newA = startA + action.delta
  else if (action.kind === 'min') newA = minA
  else if (action.kind === 'max') newA = maxA
  newA = Math.max(minA, Math.min(maxA, newA))
  let newB = totalAB - newA
  newB = Math.max(minB, Math.min(maxB, newB))
  newA = totalAB - newB

  sizes.value[barIndex] = newA
  sizes.value[barIndex + 1] = newB
  clearCollapsedFlag(barIndex)
  clearCollapsedFlag(barIndex + 1)
  emitResize()
}

function isPanelCollapsed(index) {
  const panel = panels[index]
  return !!panel && collapsedUids.value.has(panel.uid)
}

const collapsedUids = ref(new Set())
const collapsedSizes = new Map()

const splitterState = computed(() => {
  if (draggingIndex.value !== null) return 'dragging'
  return collapsedUids.value.size ? 'collapsed' : 'default'
})

provide('evSplitter', {
  layout: computed(() => props.layout),
  sizes,
  containerSize,
  registerPanel,
  unregisterPanel,
  updatePanel,
  allocateUid: () => nextUid++,
  getPanelIndex,
  getPanelCount,
  isPanelCollapsed,
  isPanelResizable: (index) => panels[index]?.resizable !== false && panels[index + 1]?.resizable !== false,
  startDrag,
  keyboardResize,
  collapsePanel,
  draggingIndex: computed(() => draggingIndex.value),
})

function clearCollapsedFlag(index) {
  const panel = panels[index]
  if (!panel || !collapsedUids.value.has(panel.uid)) return
  if (sizes.value[index] <= 0) return
  const next = new Set(collapsedUids.value)
  next.delete(panel.uid)
  collapsedUids.value = next
}

// ─── 尺寸解析 ───
function parseSizeValue(value, containerPx) {
  if (value === undefined || value === null) return null
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.endsWith('%')) {
    return (parseFloat(value) / 100) * containerPx
  }
  return parseFloat(value)
}

function recalculate(prevTotalSize = null) {
  const container = containerRef.value
  if (!container) return

  const totalSize = props.layout === 'horizontal' ? container.clientWidth : container.clientHeight
  containerSize.value = totalSize

  if (panels.length === 0 || totalSize === 0) return

  // 容器尺寸变化时按比例分摊现有尺寸，保留用户拖拽结果而非退回初始声明
  if (prevTotalSize && prevTotalSize > 0 && sizes.value.length === panels.length && sizes.value.some((v) => v > 0)) {
    const ratio = totalSize / prevTotalSize
    sizes.value = sizes.value.map((s) => s * ratio)
    return
  }

  const result = []
  let remaining = totalSize
  let unassignedCount = 0

  for (let i = 0; i < panels.length; i++) {
    const panel = panels[i]
    const sizeValue = panel.size ?? panel.defaultSize
    const parsed = parseSizeValue(sizeValue, totalSize)
    if (parsed !== null) {
      result[i] = parsed
      remaining -= parsed
    } else {
      result[i] = -1
      unassignedCount++
    }
  }

  if (unassignedCount > 0) {
    const share = Math.max(0, remaining) / unassignedCount
    for (let i = 0; i < result.length; i++) {
      if (result[i] === -1) result[i] = share
    }
  }

  sizes.value = result
}

// ─── 拖拽逻辑 ───
const draggingIndex = ref(null)
const dragStartPos = ref(0)
const dragStartSizes = ref([])

function startDrag(barIndex, e) {
  const panelA = panels[barIndex]
  const panelB = panels[barIndex + 1]
  if (!panelA || !panelB || panelA.resizable === false || panelB.resizable === false) return
  e.preventDefault()

  draggingIndex.value = barIndex
  dragStartPos.value = props.layout === 'horizontal' ? e.clientX : e.clientY
  dragStartSizes.value = [...sizes.value]

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
  document.body.style.cursor = props.layout === 'horizontal' ? 'col-resize' : 'row-resize'
  document.body.style.userSelect = 'none'
}

function onMouseMove(e) {
  if (draggingIndex.value === null) return

  const currentPos = props.layout === 'horizontal' ? e.clientX : e.clientY
  const delta = currentPos - dragStartPos.value
  const idx = draggingIndex.value
  const totalSize = containerSize.value

  const panelA = panels[idx]
  const panelB = panels[idx + 1]

  const minA = parseSizeValue(panelA.min, totalSize) ?? 0
  const maxA = parseSizeValue(panelA.max, totalSize) ?? totalSize
  const minB = parseSizeValue(panelB.min, totalSize) ?? 0
  const maxB = parseSizeValue(panelB.max, totalSize) ?? totalSize

  const startA = dragStartSizes.value[idx]
  const startB = dragStartSizes.value[idx + 1]
  const totalAB = startA + startB

  let newA = startA + delta
  let newB = startB - delta

  newA = Math.max(minA, Math.min(maxA, newA))
  newB = totalAB - newA
  newB = Math.max(minB, Math.min(maxB, newB))
  newA = totalAB - newB

  sizes.value[idx] = newA
  sizes.value[idx + 1] = newB
  clearCollapsedFlag(idx)
  clearCollapsedFlag(idx + 1)

  emitResize()
}

function onMouseUp() {
  draggingIndex.value = null
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', onMouseUp)
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
}

// ─── 折叠（再次触发恢复折叠前尺寸） ───
function collapsePanel(panelIndex, direction) {
  const panel = panels[panelIndex]
  if (!panel) return
  const neighborIndex =
    direction === 'start' && panelIndex > 0
      ? panelIndex - 1
      : direction === 'end' && panelIndex < panels.length - 1
        ? panelIndex + 1
        : -1
  if (neighborIndex < 0) return

  const nextCollapsed = new Set(collapsedUids.value)
  if (collapsedUids.value.has(panel.uid)) {
    const neighborSize = Math.max(0, sizes.value[neighborIndex] ?? 0)
    const saved = collapsedSizes.get(panel.uid) ?? 0
    const fallback = saved || (containerSize.value / Math.max(1, panels.length))
    const restore = neighborSize > 0 ? Math.min(fallback, neighborSize) : fallback
    sizes.value[neighborIndex] = Math.max(0, neighborSize - restore)
    sizes.value[panelIndex] = restore
    nextCollapsed.delete(panel.uid)
    collapsedSizes.delete(panel.uid)
  } else {
    const current = sizes.value[panelIndex] ?? 0
    const saved =
      current > 0
        ? current
        : parseSizeValue(panel.size ?? panel.defaultSize, containerSize.value) ||
          containerSize.value / Math.max(1, panels.length)
    collapsedSizes.set(panel.uid, saved)
    sizes.value[neighborIndex] = (sizes.value[neighborIndex] ?? 0) + (current > 0 ? current : saved)
    sizes.value[panelIndex] = 0
    nextCollapsed.add(panel.uid)
  }
  collapsedUids.value = nextCollapsed
  emitResize()
}

function emitResize(source = 'user') {
  const totalSize = containerSize.value
  if (totalSize === 0) return
  const result = sizes.value.map((px) => `${((px / totalSize) * 100).toFixed(2)}%`)
  emit('resize', result, { source })
}

// ─── 生命周期 ───
watch(
  () => props.layout,
  () => recalculate(),
)

let resizeObserver = null

onMounted(() => {
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      const container = containerRef.value
      if (!container) return
      const newSize = props.layout === 'horizontal' ? container.clientWidth : container.clientHeight
      if (newSize !== containerSize.value) {
        recalculate(containerSize.value)
        emitResize('system')
      }
    })
    resizeObserver.observe(containerRef.value)
  }
  recalculate()
  // 初始布局完成后同步一次尺寸（消费方初始化分栏用）；来源 system——
  // 这是合成值，不该被当成用户拖拽写回持久化
  emitResize('system')
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  if (draggingIndex.value !== null) onMouseUp()
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', onMouseUp)
})
</script>

<style src="./style.css"></style>
