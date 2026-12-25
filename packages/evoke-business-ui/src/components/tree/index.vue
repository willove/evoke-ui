<template>
  <div
    class="eb-tree"
    :class="{
      'eb-tree--highlight-current': highlightCurrent,
      'eb-tree--dragging': draggingKey !== null,
    }"
    role="tree"
    tabindex="0"
    :aria-activedescendant="navKey != null ? treeNodeDomId(navKey) : undefined"
    :aria-multiselectable="showCheckbox ? 'true' : undefined"
    @keydown="handleTreeKeydown"
    @dragstart="handleDragStart"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
    @dragend="handleDragEnd"
  >
    <!-- 虚拟滚动：扁平渲染 + 窗口切片（行绝对定位，phantom 撑出总高） -->
    <div
      v-if="virtual"
      ref="virtualRef"
      class="eb-tree__virtual"
      :style="{ height: virtualHeight }"
      @scroll.passive="handleVirtualScroll"
    >
      <div class="eb-tree__virtual-phantom" :style="{ height: `${virtualTotalHeight}px` }">
        <eb-tree-node
          v-for="item in virtualNodes"
          :key="item.node.key"
          flat
          :node="item.node"
          :visible-children="EMPTY_CHILDREN"
          :expanded-set="expandedSet"
          :checked-set="checkedSet"
          :half-set="halfSet"
          :loading-set="loadingSet"
          :show-checkbox="showCheckbox"
          :expand-on-click-node="expandOnClickNode"
          :check-on-click-node="checkOnClickNode"
          :current-key="currentKey"
          :indent="indent"
          :filter-mode="filterActive"
          :draggable="draggable"
          :drag-state="dragState"
          :focus-key="navKey"
          :style="{ top: `${item.top}px` }"
          @toggle="handleToggle"
          @check="handleCheck"
          @node-click="handleNodeClick"
          @node-contextmenu="(e, node) => emit('node-contextmenu', e, node.raw, node)"
        >
          <template #default="{ node, data }">
            <slot :node="node" :data="data">{{ node.label }}</slot>
          </template>
        </eb-tree-node>
      </div>
    </div>

    <template v-else>
      <eb-tree-node
        v-for="item in visibleRoots"
        :key="item.node.key"
        :node="item.node"
        :visible-children="item.visibleChildren"
        :expanded-set="expandedSet"
        :checked-set="checkedSet"
        :half-set="halfSet"
        :loading-set="loadingSet"
        :show-checkbox="showCheckbox"
        :expand-on-click-node="expandOnClickNode"
        :check-on-click-node="checkOnClickNode"
        :current-key="currentKey"
        :indent="indent"
        :filter-mode="filterActive"
        :draggable="draggable"
        :drag-state="dragState"
        :focus-key="navKey"
        @toggle="handleToggle"
        @check="handleCheck"
        @node-click="handleNodeClick"
        @node-contextmenu="(e, node) => emit('node-contextmenu', e, node.raw, node)"
      >
        <template #default="{ node, data }">
          <slot :node="node" :data="data">{{ node.label }}</slot>
        </template>
      </eb-tree-node>
    </template>
    <div v-if="visibleRoots.length === 0" class="eb-tree__empty-block">
      <span class="eb-tree__empty-text">{{ emptyText || t('tree.emptyText') }}</span>
    </div>
  </div>
</template>

<script setup>
/**
 * EbTree — 树形控件（.eb-tree / .eb-tree-node 双层类名）
 * 复选级联（check-strictly 关闭联动）/ filter-node-method / lazy load
 * 键盘：容器 tabindex=0 承接 ↑↓ 移动 / →← 展开收起 / Enter 选中 / Space 勾选
 * expose：getNode/setCheckedKeys/getCheckedKeys/getCheckedNodes/getHalfCheckedKeys/
 *         getHalfCheckedNodes/setChecked/filter/setCurrentKey/getCurrentKey/getCurrentNode
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import EbTreeNode from './node.vue'
import {
  buildNodes, cascadeCheck, descendantsOf, filterNodes, treeNodeDomId,
} from './tree-model'
import { useLocale } from '../../composables/useLocale'

defineOptions({ name: 'EbTree' })

const props = defineProps({
  data: { type: Array, default: () => [] },
  /** 字段映射 { children, label, disabled, isLeaf } */
  props: { type: Object, default: () => ({}) },
  nodeKey: { type: String, default: undefined },
  showCheckbox: { type: Boolean, default: false },
  checkStrictly: { type: Boolean, default: false },
  defaultExpandAll: { type: Boolean, default: false },
  defaultExpandedKeys: { type: Array, default: () => [] },
  defaultCheckedKeys: { type: Array, default: () => [] },
  expandOnClickNode: { type: Boolean, default: true },
  checkOnClickNode: { type: Boolean, default: false },
  highlightCurrent: { type: Boolean, default: false },
  currentNodeKey: { type: [String, Number], default: undefined },
  filterNodeMethod: { type: Function, default: null },
  accordion: { type: Boolean, default: false },
  indent: { type: Number, default: 16 },
  emptyText: { type: String, default: '' },
  /** lazy 模式（配合 load） */
  lazy: { type: Boolean, default: false },
  load: { type: Function, default: null },
  /** 拖拽：开启节点拖动 */
  draggable: { type: Boolean, default: false },
  /** (node) => boolean，返回 false 禁止拖动该节点 */
  allowDrag: { type: Function, default: null },
  /** (draggingNode, dropNode, type) => boolean，type 为 prev / inner / next */
  allowDrop: { type: Function, default: null },
  /** 虚拟滚动：扁平渲染 + 窗口切片，适合上千节点同时展开 */
  virtual: { type: Boolean, default: false },
  /** 虚拟滚动容器高度（数字按 px） */
  height: { type: [Number, String], default: 320 },
  /** 虚拟滚动行高，需与 --eb-tree-node-content-height 一致 */
  itemHeight: { type: Number, default: 26 },
})

const emit = defineEmits([
  'node-click',
  'node-expand',
  'node-collapse',
  'check-change',
  'check',
  'current-change',
  'node-contextmenu',
  'node-drag-start',
  'node-drag-enter',
  'node-drag-over',
  'node-drag-leave',
  'node-drag-end',
  'node-drop',
])

const { t } = useLocale()

const fieldMap = computed(() => ({
  children: props.props?.children || 'children',
  label: props.props?.label || 'label',
  disabled: props.props?.disabled || 'disabled',
  isLeaf: props.props?.isLeaf || 'isLeaf',
}))

// ─── 节点模型 ───
const roots = ref([])
const nodeMap = new Map()
let autoId = 0

function assignKeys(list) {
  for (const n of list) {
    if (props.nodeKey) {
      n.key = n.raw?.[props.nodeKey]
    } else {
      n.key = `__node_${autoId++}`
    }
    assignKeys(n.childNodes)
  }
}

function registerMap(list) {
  for (const n of list) {
    nodeMap.set(n.key, n)
    registerMap(n.childNodes)
  }
}

let modelInitialized = false

function rebuild() {
  autoId = 0
  nodeMap.clear()
  const prevExpanded = expandedSet.value
  const prevChecked = rawCheckedKeys.value
  roots.value = buildNodes(props.data, fieldMap.value, null, 1, { lazy: props.lazy })
  assignKeys(roots.value)
  registerMap(roots.value)

  // 首次按 default* 初始化；后续数据替换保留仍然存在的展开与勾选，避免刷新即收起/丢勾选
  if (!modelInitialized) {
    const expanded = new Set()
    if (props.defaultExpandAll) {
      const walk = (list) => list.forEach((n) => {
        if (!n.isLeaf) expanded.add(n.key)
        walk(n.childNodes)
      })
      walk(roots.value)
    } else if (props.defaultExpandedKeys?.length) {
      props.defaultExpandedKeys.forEach((k) => expanded.add(k))
    }
    expandedSet.value = expanded

    if (props.defaultCheckedKeys?.length) {
      const keys = new Set(props.defaultCheckedKeys)
      if (!props.checkStrictly) {
        // 非严格模式：勾选节点自动级联后代（不含禁用项）
        props.defaultCheckedKeys.forEach((k) => {
          const n = nodeMap.get(k)
          if (n) checkableDescendants(n).forEach((d) => keys.add(d.key))
        })
      }
      rawCheckedKeys.value = keys
    }
    modelInitialized = true
  } else {
    expandedSet.value = new Set([...prevExpanded].filter((k) => nodeMap.has(k)))
    rawCheckedKeys.value = new Set([...prevChecked].filter((k) => nodeMap.has(k)))
    if (navKey.value != null && !nodeMap.has(navKey.value)) navKey.value = null
  }
  if (currentKey.value != null && !nodeMap.has(currentKey.value)) {
    currentKey.value = undefined
  }
}

const expandedSet = ref(new Set())
const rawCheckedKeys = ref(new Set(props.defaultCheckedKeys || []))
const loadingSet = ref(new Set())
const currentKey = ref(props.currentNodeKey)
const filterValue = ref('')

// ─── 勾选状态（级联计算） ───
const checkState = computed(() =>
  cascadeCheck(roots.value, rawCheckedKeys.value, props.checkStrictly)
)
const checkedSet = computed(() => checkState.value.checked)
const halfSet = computed(() => checkState.value.half)

// ─── 过滤 ───
const filterActive = computed(() => filterValue.value !== '' && typeof props.filterNodeMethod === 'function')

const visibleRoots = computed(() => {
  if (!filterActive.value) {
    return roots.value.map((n) => ({ node: n, visibleChildren: collectAll(n) }))
  }
  return filterNodes(roots.value, (_label, data) =>
    props.filterNodeMethod(filterValue.value, data)
  )
})

function checkableDescendants(node) {
  return descendantsOf(node).filter((d) => !d.disabled)
}

function collectAll(node) {
  return node.childNodes.map((c) => ({ node: c, visibleChildren: collectAll(c) }))
}

// ─── 虚拟滚动 ───
const EMPTY_CHILDREN = Object.freeze([])
const virtualRef = ref(null)
const virtualScrollTop = ref(0)
const virtualViewport = ref(0)
/** 窗口上下各多渲染几行，滚动时不露白 */
const VIRTUAL_BUFFER = 4

/** 展开链上的可见节点（扁平顺序），与键盘导航的序列同口径 */
const flatVisible = computed(() => {
  const out = []
  const walk = (items) => {
    for (const item of items) {
      out.push(item.node)
      // 过滤态子树强制可见；普通态随展开集
      if (item.visibleChildren.length && (filterActive.value || expandedSet.value.has(item.node.key))) {
        walk(item.visibleChildren)
      }
    }
  }
  walk(visibleRoots.value)
  return out
})

const virtualTotalHeight = computed(() => flatVisible.value.length * props.itemHeight)

const virtualNodes = computed(() => {
  const list = flatVisible.value
  const start = Math.max(0, Math.floor(virtualScrollTop.value / props.itemHeight) - VIRTUAL_BUFFER)
  const end = Math.min(
    list.length,
    Math.ceil((virtualScrollTop.value + virtualViewport.value) / props.itemHeight) + VIRTUAL_BUFFER
  )
  return list.slice(start, end).map((node, i) => ({ node, top: (start + i) * props.itemHeight }))
})

const virtualHeight = computed(() =>
  typeof props.height === 'number' ? `${props.height}px` : props.height
)

function handleVirtualScroll(e) {
  virtualScrollTop.value = e.target.scrollTop
}

let virtualObserver = null
watch(
  virtualRef,
  (el) => {
    virtualObserver?.disconnect()
    virtualObserver = null
    if (!el) return
    virtualViewport.value = el.clientHeight
    if (typeof ResizeObserver === 'undefined') return
    virtualObserver = new ResizeObserver(() => {
      virtualViewport.value = el.clientHeight
    })
    virtualObserver.observe(el)
  },
  { flush: 'post' }
)

onBeforeUnmount(() => {
  virtualObserver?.disconnect()
})

/** 键盘移动后把目标行滚进视口 */
function scrollKeyIntoView(key) {
  const el = virtualRef.value
  if (!props.virtual || !el) return
  const idx = flatVisible.value.findIndex((n) => n.key === key)
  if (idx < 0) return
  const top = idx * props.itemHeight
  const viewTop = el.scrollTop
  const viewBottom = viewTop + el.clientHeight
  if (top < viewTop) el.scrollTop = top
  else if (top + props.itemHeight > viewBottom) el.scrollTop = top + props.itemHeight - el.clientHeight
}

// ─── lazy 加载 ───
function setLoading(key, val) {
  const next = new Set(loadingSet.value)
  if (val) next.add(key)
  else next.delete(key)
  loadingSet.value = next
}

/** 向节点追加子级（parent 为 null 时追加到根级） */
function appendChildren(parent, childrenData) {
  const children = Array.isArray(childrenData) ? childrenData : []
  const newNodes = buildNodes(
    children, fieldMap.value, parent, parent ? parent.level + 1 : 1, { lazy: props.lazy }
  )
  assignKeys(newNodes)
  registerMap(newNodes)
  if (parent) {
    parent.childNodes = [...parent.childNodes, ...newNodes]
    parent.loaded = true
    if (parent.childNodes.length === 0) {
      parent.isLeaf = true
      parent.expandable = false
      const expanded = new Set(expandedSet.value)
      expanded.delete(parent.key)
      expandedSet.value = expanded
    } else {
      parent.isLeaf = false
      parent.expandable = true
    }
  } else if (newNodes.length) {
    roots.value = [...roots.value, ...newNodes]
  }
}

async function loadNodeChildren(node) {
  if (!props.load || loadingSet.value.has(node.key)) return
  setLoading(node.key, true)
  try {
    const children = await new Promise((resolve) => {
      props.load(node, (data) => resolve(data))
    })
    appendChildren(node, children)
  } catch {
    // load 失败保持未加载态，允许下次展开重试，避免未捕获 rejection
  } finally {
    setLoading(node.key, false)
  }
}

/** lazy 模式的模型根级虚拟节点（level 0，raw 为空） */
function virtualRoot() {
  return {
    key: '__root__',
    level: 0,
    raw: null,
    label: '',
    childNodes: roots.value,
    isLeaf: false,
    expandable: true,
    loaded: false,
    disabled: false,
  }
}

// ─── 交互 ───
function handleToggle(node) {
  const wasExpanded = expandedSet.value.has(node.key)
  const expanded = new Set(expandedSet.value)
  if (!wasExpanded) {
    if (props.accordion) {
      // 手风琴：同父兄弟互斥展开（全层级生效，根级以 roots 为兄弟）
      const siblings = node.parent ? node.parent.childNodes : roots.value
      for (const other of siblings) {
        if (other.key !== node.key) expanded.delete(other.key)
      }
    }
    expanded.add(node.key)
    expandedSet.value = expanded
    emit('node-expand', node.raw, node)
    if (props.lazy && props.load && !node.loaded) {
      loadNodeChildren(node)
    }
  } else {
    expanded.delete(node.key)
    expandedSet.value = expanded
    emit('node-collapse', node.raw, node)
  }
}

function handleCheck(node) {
  if (node.disabled) return
  const isChecked = checkedSet.value.has(node.key)
  const keys = new Set(rawCheckedKeys.value)
  if (props.checkStrictly) {
    if (isChecked) keys.delete(node.key)
    else keys.add(node.key)
  } else {
    const affected = [node.key, ...checkableDescendants(node).map((d) => d.key)]
    if (isChecked) affected.forEach((k) => keys.delete(k))
    else affected.forEach((k) => keys.add(k))
  }
  rawCheckedKeys.value = keys
  const checkedNow = checkedSet.value.has(node.key)
  emit('check', node.raw, {
    checkedKeys: getCheckedKeys(),
    checkedNodes: getCheckedNodes(),
    halfCheckedKeys: getHalfCheckedKeys(),
    halfCheckedNodes: getHalfCheckedNodes(),
  })
  emit('check-change', node.raw, checkedNow)
}

function handleNodeClick(node) {
  navKey.value = node.key
  if (props.highlightCurrent) {
    const prev = currentKey.value
    currentKey.value = node.key
    if (prev !== node.key) {
      emit('current-change', node.raw, node)
    }
  }
  emit('node-click', node.raw, node)
}

// ─── 键盘导航 ───
// 键盘游标独立于 currentKey 记忆；highlight-current 开启时联动高亮与 current-change
const navKey = ref(null)

/** 当前可见（展开链上）的节点 key 序列，按展示顺序、跳过禁用项 */
function visibleKeyList() {
  const out = []
  const walk = (items) => {
    for (const item of items) {
      if (!item.node.disabled) out.push(item.node.key)
      // 过滤态子级强制可见；普通态随展开集
      if (item.visibleChildren.length && (filterActive.value || expandedSet.value.has(item.node.key))) {
        walk(item.visibleChildren)
      }
    }
  }
  walk(visibleRoots.value)
  return out
}

/** 键盘游标落点：navKey → currentKey → 首个可见节点 */
function cursorKey() {
  if (navKey.value != null && nodeMap.has(navKey.value)) return navKey.value
  if (currentKey.value != null && nodeMap.has(currentKey.value)) return currentKey.value
  return visibleKeyList()[0] ?? null
}

function setNavCursor(key) {
  navKey.value = key
  const node = nodeMap.get(key)
  if (props.highlightCurrent && node) {
    const prev = currentKey.value
    currentKey.value = key
    if (prev !== key) emit('current-change', node.raw, node)
  }
  scrollKeyIntoView(key)
}

function moveCursor(offset) {
  const list = visibleKeyList()
  if (!list.length) return
  const idx = list.indexOf(cursorKey())
  const next = idx < 0 ? 0 : Math.min(list.length - 1, Math.max(0, idx + offset))
  setNavCursor(list[next])
}

function handleTreeKeydown(e) {
  if (e.isComposing || e.keyCode === 229) return
  // 焦点在内部 checkbox / button 等交互子元素上时交给原生控件，避免 Space 触发两次勾选
  if (e.target !== e.currentTarget && e.target?.closest?.('input, button, select, textarea, a')) return
  const key = cursorKey()
  const node = key != null ? nodeMap.get(key) : null
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      moveCursor(1)
      break
    case 'ArrowUp':
      e.preventDefault()
      moveCursor(-1)
      break
    case 'ArrowRight':
      e.preventDefault()
      // 展开：仅对可展开且当前收起的节点生效；已展开则进入首个子节点
      if (node && node.expandable && !expandedSet.value.has(node.key)) {
        handleToggle(node)
      } else if (node && expandedSet.value.has(node.key) && node.childNodes.length) {
        const firstChild = node.childNodes.find((c) => !c.disabled)
        if (firstChild) setNavCursor(firstChild.key)
      }
      break
    case 'ArrowLeft':
      e.preventDefault()
      // 收起：仅对当前展开的节点生效；已收起则回到父节点
      if (node && expandedSet.value.has(node.key)) {
        handleToggle(node)
      } else if (node?.parent && nodeMap.get(node.parent.key)) {
        setNavCursor(node.parent.key)
      }
      break
    case 'Enter':
      e.preventDefault()
      // 与点击节点同语义（选中高亮 + node-click）
      if (node) handleNodeClick(node)
      break
    case ' ':
      e.preventDefault()
      // 空格切换勾选（checkable 时），防滚屏
      if (node && props.showCheckbox && !node.disabled) handleCheck(node)
      break
    default:
      break
  }
}

// ─── 拖拽 ───
/** 当前落点 { key, type }，type 为 prev / inner / next */
const dragState = ref(null)
/** 正在拖动的节点 key（用于 is-dragging 样式） */
const draggingKey = ref(null)
/** 原生 drag 事件不携带数据，用闭包变量记住拖动源 */
let draggingNode = null
let lastDrop = null

/** 从事件目标回溯到节点模型（data-key 恒为字符串，兼容数字 key） */
function nodeFromEvent(e) {
  const el = e.target?.closest?.('.eb-tree-node')
  if (!el) return null
  const raw = el.getAttribute('data-key')
  if (raw == null) return null
  if (nodeMap.has(raw)) return nodeMap.get(raw)
  const num = Number(raw)
  return Number.isNaN(num) ? null : (nodeMap.get(num) ?? null)
}

/** target 是否为 node 的后代（拖进自身子树会成环） */
function isDescendantOf(target, node) {
  let p = target.parent
  while (p) {
    if (p === node) return true
    p = p.parent
  }
  return false
}

/** 落点：上 1/4 prev、下 1/4 next、中间 inner；叶子只分上下 */
function resolveDropType(e, node) {
  const row = e.target?.closest?.('.eb-tree-node__content')
  if (!row) return null
  const rect = row.getBoundingClientRect()
  if (!rect.height) return null
  const y = e.clientY - rect.top
  if (node.isLeaf) return y < rect.height / 2 ? 'prev' : 'next'
  if (y < rect.height * 0.25) return 'prev'
  if (y > rect.height * 0.75) return 'next'
  return 'inner'
}

/** 落点变化时补发 enter / leave，同节点同类型不重复触发渲染 */
function setDragState(next, e) {
  const cur = dragState.value
  if (cur && next && cur.key === next.key && cur.type === next.type) return
  if (cur && (!next || cur.key !== next.key)) {
    const prev = nodeMap.get(cur.key)
    if (prev) emit('node-drag-leave', prev, e)
  }
  if (next && (!cur || cur.key !== next.key)) {
    const target = nodeMap.get(next.key)
    if (target) emit('node-drag-enter', target, e)
  }
  dragState.value = next
}

function handleDragStart(e) {
  if (!props.draggable || filterActive.value) return
  const node = nodeFromEvent(e)
  if (!node) return
  if (node.disabled || (props.allowDrag && props.allowDrag(node) === false)) {
    e.preventDefault()
    return
  }
  draggingNode = node
  draggingKey.value = node.key
  lastDrop = null
  e.dataTransfer.effectAllowed = 'move'
  // Firefox 不 setData 不会启动拖拽
  try {
    e.dataTransfer.setData('text/plain', String(node.key))
  } catch {
    /* 忽略：部分环境只读 */
  }
  document.body.classList.add('eb-tree-dragging')
  emit('node-drag-start', node, e)
}

function handleDragOver(e) {
  if (!props.draggable || !draggingNode) return
  const target = nodeFromEvent(e)
  if (!target || target === draggingNode || isDescendantOf(target, draggingNode)) {
    setDragState(null, e)
    return
  }
  const type = resolveDropType(e, target)
  if (!type || (props.allowDrop && props.allowDrop(draggingNode, target, type) === false)) {
    setDragState(null, e)
    return
  }
  // 只有允许的落点才接管，光标才不会显示禁止
  e.preventDefault()
  e.dataTransfer.dropEffect = 'move'
  setDragState({ key: target.key, type }, e)
  lastDrop = { node: target, type }
  emit('node-drag-over', target, e)
}

function handleDragLeave(e) {
  if (!props.draggable || !draggingNode) return
  // 子元素间移动会冒泡 dragleave，只有真正离开树才清落点
  if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget)) return
  setDragState(null, e)
}

function clearDrag() {
  dragState.value = null
  draggingNode = null
  draggingKey.value = null
  lastDrop = null
  document.body.classList.remove('eb-tree-dragging')
}

function handleDrop(e) {
  if (!props.draggable || !draggingNode) return
  const target = nodeFromEvent(e)
  const type = dragState.value?.type || lastDrop?.type
  if (!target || !type || target === draggingNode || isDescendantOf(target, draggingNode)) {
    setDragState(null, e)
    return
  }
  if (props.allowDrop && props.allowDrop(draggingNode, target, type) === false) {
    setDragState(null, e)
    return
  }
  e.preventDefault()
  const moved = draggingNode
  moveNode(moved, target, type)
  setDragState(null, e)
  emit('node-drop', moved, target, type, e)
}

function handleDragEnd(e) {
  const node = draggingNode
  const drop = lastDrop
  clearDrag()
  if (node) emit('node-drag-end', node, drop?.node ?? null, drop?.type ?? null, e)
}

/** 从原父级摘除；父级变空则回退为叶子并收起 */
function detachFromParent(node) {
  const siblings = node.parent ? node.parent.childNodes : roots.value
  const idx = siblings.indexOf(node)
  if (idx >= 0) siblings.splice(idx, 1)
  if (node.parent) {
    node.parent.childNodes = [...siblings]
    if (!siblings.length) {
      node.parent.isLeaf = true
      node.parent.expandable = false
      if (expandedSet.value.has(node.parent.key)) {
        const exp = new Set(expandedSet.value)
        exp.delete(node.parent.key)
        expandedSet.value = exp
      }
    }
    node.parent = null
  } else {
    roots.value = [...siblings]
  }
}

/** 移动子树后整棵重算 level（缩进依赖它） */
function applyLevel(node, level) {
  node.level = level
  for (const c of node.childNodes) applyLevel(c, level + 1)
}

function moveNode(dragNode, dropNode, type) {
  if (type === 'inner') {
    detachFromParent(dragNode)
    dragNode.parent = dropNode
    dropNode.childNodes = [...dropNode.childNodes, dragNode]
    dropNode.isLeaf = false
    dropNode.expandable = true
    applyLevel(dragNode, dropNode.level + 1)
    if (!expandedSet.value.has(dropNode.key)) handleToggle(dropNode)
    return
  }
  detachFromParent(dragNode)
  const siblings = dropNode.parent ? dropNode.parent.childNodes : roots.value
  const idx = siblings.indexOf(dropNode)
  if (idx < 0) return
  const at = type === 'prev' ? idx : idx + 1
  siblings.splice(at, 0, dragNode)
  dragNode.parent = dropNode.parent
  applyLevel(dragNode, dropNode.level)
  if (dropNode.parent) dropNode.parent.childNodes = [...siblings]
  else roots.value = [...siblings]
}

// ─── 数据同步 ───
watch(() => props.data, rebuild, { immediate: true })

onMounted(() => {
  // lazy 模式且未提供初始数据：加载根级
  if (props.lazy && props.load && (!props.data || props.data.length === 0)) {
    const root = virtualRoot()
    setLoading(root.key, true)
    Promise.resolve(
      new Promise((resolve) => {
        props.load(root, (data) => resolve(data))
      })
    )
      .then((children) => {
        appendChildren(null, children)
      })
      .catch(() => {})
      .finally(() => {
        setLoading(root.key, false)
      })
  }
})

// ─── expose API ───
function getNode(keyOrNode) {
  if (keyOrNode === undefined || keyOrNode === null) return null
  const key = typeof keyOrNode === 'object' ? keyOrNode[props.nodeKey] : keyOrNode
  return nodeMap.get(key) ?? null
}

function getNodesByKeys(keys) {
  return keys.map((k) => nodeMap.get(k)?.raw).filter(Boolean)
}

function setCheckedKeys(keys) {
  const keySet = new Set(keys || [])
  // 非严格模式：设置父级 key 时向下级联勾选
  if (!props.checkStrictly) {
    for (const k of [...keySet]) {
      const n = nodeMap.get(k)
      if (n) descendantsOf(n).forEach((d) => keySet.add(d.key))
    }
  }
  rawCheckedKeys.value = keySet
}

function getCheckedKeys(leafOnly = false) {
  if (!leafOnly) return [...checkedSet.value]
  return [...checkedSet.value].filter((k) => nodeMap.get(k)?.isLeaf)
}

function getCheckedNodes(leafOnly = false) {
  return getNodesByKeys(getCheckedKeys(leafOnly))
}

function getHalfCheckedKeys() {
  return [...halfSet.value]
}

function getHalfCheckedNodes() {
  return getNodesByKeys(getHalfCheckedKeys())
}

function setChecked(keyOrNode, checked) {
  const key = typeof keyOrNode === 'object' ? keyOrNode[props.nodeKey] : keyOrNode
  const node = nodeMap.get(key)
  if (!node) return
  const keys = new Set(rawCheckedKeys.value)
  if (props.checkStrictly) {
    if (checked) keys.add(node.key)
    else keys.delete(node.key)
  } else {
    const affected = [node.key, ...checkableDescendants(node).map((d) => d.key)]
    if (checked) affected.forEach((k) => keys.add(k))
    else affected.forEach((k) => keys.delete(k))
  }
  rawCheckedKeys.value = keys
}

function filter(value) {
  filterValue.value = value
}

function setCurrentKey(key) {
  currentKey.value = key
  if (key != null && nodeMap.has(key)) navKey.value = key
  if (props.highlightCurrent && key != null) {
    const n = nodeMap.get(key)
    if (n) emit('current-change', n.raw, n)
  }
}

watch(
  () => props.currentNodeKey,
  (key) => {
    currentKey.value = key
  },
)

function getCurrentKey() {
  return currentKey.value ?? null
}

function getCurrentNode() {
  if (currentKey.value == null) return null
  return getNode(currentKey.value)
}

defineExpose({
  getNode,
  setCheckedKeys,
  getCheckedKeys,
  getCheckedNodes,
  getHalfCheckedKeys,
  getHalfCheckedNodes,
  setChecked,
  filter,
  setCurrentKey,
  getCurrentKey,
  getCurrentNode,
})
</script>

<style src="./style.css"></style>
