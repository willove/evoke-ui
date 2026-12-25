<script setup>
/**
 * EbTableColumn — 列定义（onMounted 向 EbTable 注册，自身不渲染）
 * 注册的是普通快照对象（非 getter）——父级 render 不得直接依赖子组件响应式 props
 * （inline 数组 prop 每次渲染新引用会导致父 render effect 无限递归），故用 watch 同步。
 * type：selection / expand / index / 默认数据列
 * 作用域插槽：default({ row, $index, column }) / header({ column, $index })
 */
import { getCurrentInstance, onBeforeUnmount, onMounted, shallowReactive, useSlots, watch } from 'vue'
import { useTableContext } from './table-context'

// 不产出 DOM 元素：渲染 null 在服务端与客户端均落成一个 Comment 节点，
// 同时提供稳定的 Comment 锚点供 Table 按 compareDocumentPosition 排列条件/异步列。
defineOptions({
  name: 'EbTableColumn',
  render: () => null,
})

const props = defineProps({
  type: {
    type: String,
    default: undefined,
    validator: (v) => ['selection', 'expand', 'index'].includes(v),
  },
  prop: { type: String, default: '' },
  label: { type: String, default: '' },
  width: { type: [String, Number], default: undefined },
  minWidth: { type: [String, Number], default: undefined },
  fixed: { type: [Boolean, String], default: false },
  sortable: { type: [Boolean, String], default: false },
  sortMethod: { type: Function, default: null },
  sortBy: { type: [String, Array, Function], default: undefined },
  sortOrders: { type: Array, default: () => ['ascending', 'descending', null] },
  filters: { type: Array, default: () => [] },
  filterMethod: { type: Function, default: null },
  filterMultiple: { type: Boolean, default: true },
  columnKey: { type: String, default: undefined },
  align: {
    type: String,
    default: 'left',
    validator: (v) => ['left', 'center', 'right'].includes(v),
  },
  headerAlign: { type: String, default: undefined },
  showOverflowTooltip: { type: [Boolean, Object], default: false },
  formatter: { type: Function, default: null },
  className: { type: String, default: '' },
  labelClassName: { type: String, default: '' },
  selectable: { type: Function, default: null },
  index: { type: [Number, Function], default: undefined },
  /** 行内编辑：单元格点击进入编辑（Enter/失焦提交，Esc 取消），提交后 emit cell-change */
  editable: { type: Boolean, default: false },
})

const ctx = useTableContext()
const slots = useSlots()
const instance = getCurrentInstance()

/**
 * 列快照 — 原语 shallowReactive + 函数/数组引用非响应式槽位。
 * 注意：Table 每次 render 都会重新执行插槽函数，内联的 formatter、filters 等会生成全新引用；
 * 若把函数/数组引用直接写回被 render 追踪的响应式字段，会形成「Table render → 子 props 更新 →
 * 写快照 → Table render」的无限循环。因此：
 * - label/width 等原语字段用 shallowReactive（值不变 set 不触发）；
 * - 函数与插槽放非响应式 latest，通过 getter 读取最新值，绝不反向触发 render；
 * - filters / sortOrders / sortBy 仅在序列化内容真实变化时递增 _metaRev 触发一次重渲染（一次收敛）。
 */
const latest = {
  sortMethod: props.sortMethod,
  sortBy: props.sortBy,
  sortOrders: props.sortOrders,
  filters: props.filters,
  filterMethod: props.filterMethod,
  formatter: props.formatter,
  selectable: props.selectable,
  index: props.index,
}

const serialize = (v) => {
  try {
    return JSON.stringify(v ?? null)
  } catch {
    return ''
  }
}
let lastFiltersJson = serialize(props.filters)
let lastOrdersJson = serialize(props.sortOrders)
let lastSortByJson = serialize(Array.isArray(props.sortBy) ? props.sortBy : null)

const column = shallowReactive({
  uid: `col-${instance?.uid ?? Math.random().toString(36).slice(2, 8)}`,
  _metaRev: 0,
  type: props.type,
  prop: props.prop,
  label: props.label,
  width: props.width,
  minWidth: props.minWidth,
  fixed: props.fixed,
  sortable: props.sortable,
  filterMultiple: props.filterMultiple,
  columnKey: props.columnKey,
  align: props.align,
  headerAlign: props.headerAlign,
  showOverflowTooltip: props.showOverflowTooltip,
  className: props.className,
  labelClassName: props.labelClassName,
  editable: props.editable,
  get sortMethod() { return latest.sortMethod },
  get sortBy() { return latest.sortBy },
  get sortOrders() { return latest.sortOrders },
  get filters() { return latest.filters },
  get filterMethod() { return latest.filterMethod },
  get formatter() { return latest.formatter },
  get selectable() { return latest.selectable },
  get index() { return latest.index },
  get id() {
    return this.columnKey || this.prop || this.type || this.label
  },
  get slots() {
    return slots
  },
  getAnchorEl() {
    return instance?.vnode?.el ?? null
  },
})

// props → 快照单向同步
watch(
  () => [
    props.type, props.prop, props.label, props.width, props.minWidth, props.fixed,
    props.sortable, props.sortMethod, props.sortBy, props.sortOrders, props.filters,
    props.filterMethod, props.filterMultiple, props.columnKey, props.align,
    props.headerAlign, props.showOverflowTooltip, props.formatter, props.className,
    props.labelClassName, props.selectable, props.index, props.editable,
  ],
  () => {
    latest.sortMethod = props.sortMethod
    latest.sortBy = props.sortBy
    latest.sortOrders = props.sortOrders
    latest.filters = props.filters
    latest.filterMethod = props.filterMethod
    latest.formatter = props.formatter
    latest.selectable = props.selectable
    latest.index = props.index

    let metaChanged = false
    const filtersJson = serialize(props.filters)
    const ordersJson = serialize(props.sortOrders)
    const sortByJson = serialize(Array.isArray(props.sortBy) ? props.sortBy : null)
    if (filtersJson !== lastFiltersJson) {
      lastFiltersJson = filtersJson
      metaChanged = true
    }
    if (ordersJson !== lastOrdersJson) {
      lastOrdersJson = ordersJson
      metaChanged = true
    }
    if (sortByJson !== lastSortByJson) {
      lastSortByJson = sortByJson
      metaChanged = true
    }

    Object.assign(column, {
      type: props.type,
      prop: props.prop,
      label: props.label,
      width: props.width,
      minWidth: props.minWidth,
      fixed: props.fixed,
      sortable: props.sortable,
      filterMultiple: props.filterMultiple,
      columnKey: props.columnKey,
      align: props.align,
      headerAlign: props.headerAlign,
      showOverflowTooltip: props.showOverflowTooltip,
      className: props.className,
      labelClassName: props.labelClassName,
      editable: props.editable,
    })
    if (metaChanged) column._metaRev++
  }
)

onMounted(() => {
  ctx?.registerColumn?.(column)
})

onBeforeUnmount(() => {
  ctx?.unregisterColumn?.(column)
})
</script>
