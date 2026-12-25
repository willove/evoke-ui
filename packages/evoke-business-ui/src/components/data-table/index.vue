<template>
  <div
    ref="rootRef"
    class="eb-data-table"
    :class="{ 'is-fit': fit }"
    :data-state="loading ? 'loading' : (data.length === 0 ? 'empty' : (selectedCount > 0 ? 'selected' : 'default'))"
    :aria-busy="loading || undefined"
  >
    <!-- 工具栏：标题 + 计数角标 + 已选徽标 + 右侧操作 -->
    <div v-if="title || $slots.toolbar || $slots.actions || (showTotal && total > 0) || (selectable && selectedCount > 0)" class="eb-data-table__toolbar">
      <div class="eb-data-table__toolbar-left">
        <span v-if="title" class="eb-data-table__title">{{ title }}</span>
        <span v-if="showTotal && total > 0" class="eb-data-table__total-badge">
          共 <strong>{{ total }}</strong> 条
        </span>
        <span v-if="selectable && selectedCount > 0" class="eb-data-table__selection-badge">
          <span>已选 <strong>{{ selectedCount }}</strong> 项</span>
          <button
            type="button"
            class="eb-data-table__selection-clear"
            @click="clearSelection"
          >清空</button>
        </span>
      </div>
      <div class="eb-data-table__toolbar-right">
        <slot name="toolbar" />
      </div>
    </div>

    <!-- 表格 -->
    <div ref="tableWrapperRef" class="eb-data-table__table-wrapper" :class="{ 'is-loading': loading }">
      <eb-table
        ref="tableRef"
        v-bind="mergedTableAttrs"
        :data="data"
        @selection-change="handleSelectionChange"
        @sort-change="emit('sort-change', $event)"
        @filter-change="emit('filter-change', $event)"
        @row-click="emit('row-click', $event)"
        @cell-click="emit('cell-click', $event)"
        @cell-change="emit('cell-change', $event)"
      >
        <eb-table-column v-if="selectable" type="selection" :width="44" />
        <eb-table-column v-if="showIndex" type="index" label="#" :width="indexWidth" />
        <eb-table-column
          v-for="(col, colIdx) in columns"
          :key="col.key || col.columnKey || col.prop || col.label || colIdx"
          :prop="col.prop"
          :label="col.label"
          :width="col.width"
          :min-width="col.minWidth"
          :fixed="col.fixed"
          :sortable="col.sortable"
          :sort-method="col.sortMethod"
          :sort-by="col.sortBy"
          :sort-orders="col.sortOrders || undefined"
          :filters="col.filters || undefined"
          :filter-method="col.filterMethod"
          :filter-multiple="col.filterMultiple !== false"
          :column-key="col.columnKey"
          :align="col.align || 'left'"
          :header-align="col.headerAlign"
          :class-name="col.className || ''"
          :label-class-name="col.labelClassName || ''"
          :formatter="col.formatter"
          :show-overflow-tooltip="col.showOverflowTooltip !== false"
          :selectable="col.selectable"
          :editable="col.editable"
        >
          <!-- 仅在有自定义单元格需求时挂 default 插槽；否则 editable 列走表格内建编辑 -->
          <template v-if="col.slot || col.stack || $slots[col.slot || col.prop]" #default="scope">
            <slot :name="col.slot || col.prop" v-bind="scope">
              <eb-cell-stack v-if="typeof col.stack === 'function'" :main="scope.row[col.prop]" :sub="col.stack(scope.row)" />
              <template v-else>{{ scope.row[col.prop] }}</template>
            </slot>
          </template>
        </eb-table-column>
        <!-- 操作列 -->
        <eb-table-column
          v-if="$slots.operations"
          :label="operationsLabel"
          :width="operationsColumnWidth"
          :fixed="operationsFixed"
          :align="operationsAlign"
        >
          <template #default="scope">
            <slot name="operations" v-bind="scope" />
          </template>
        </eb-table-column>
        <template v-if="$slots.empty" #empty><slot name="empty" /></template>
      </eb-table>
      <Transition name="eb-fade">
        <div v-if="loading" class="eb-data-table__loading-mask eb-mask-blurred" role="status" aria-label="加载中">
          <eb-spin size="default" />
        </div>
      </Transition>
    </div>

    <!-- 分页 -->
    <div v-if="showPagination && !autoHidePagination" class="eb-data-table__pagination">
      <eb-pagination
        :current-page="page"
        :total="total"
        :page-size="pageSize"
        :page-sizes="pageSizes"
        :layout="paginationLayout"
        @change="handlePageChange"
      />
    </div>
  </div>
</template>

<script setup>
/**
 * EbDataTable — CRUD 表格封装（业务封装）
 * toolbar（标题 + 计数角标 + actions 插槽）+ EbTable（columns 配置式）+ 内置分页；
 * columns = [{ prop, label, width?, minWidth?, fixed?, sortable?, align?, slot?, stack?(row)=>副行, editable? }]；
 * 分页受控：page/pageSize props + update:page/update:pageSize/page-change 事件；
 * expose 透传 EbTable 实例方法（clearSelection/toggleRowSelection 等）
 */
import { Fragment, computed, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import EbButton from '../button/index.vue'
import EbCellStack from '../cell-stack/index.vue'
import EbIcon from '../icon/index.vue'
import EbPagination from '../pagination/index.vue'
import EbSpin from '../spin/index.vue'
import EbTable from '../table/index.vue'
import EbTableColumn from '../table/column.vue'

const slots = useSlots()

// fit 时由实测高度优先；非 fit 时保留 tableAttrs.height，避免被 :height="undefined" 覆盖
const mergedTableAttrs = computed(() => {
  if (!props.fit) return props.tableAttrs
  return { ...props.tableAttrs, height: fitHeight.value || undefined }
})

/**
 * 操作列宽度推算。
 *
 * 实测：small 文字按钮「详情」含左右内边距 48px；操作列在最右，要吃 cell-pad-x(8)
 * 与 --eb-table-edge-pad(12)，可用宽度比列宽少 20px 以上。此前默认 136 对单按钮
 * 过宽、示例手写的 72 又不够（8+20 之后只剩 44，按钮 48），于是被 text-overflow
 * 裁成「详情 …」。
 *
 * 插槽只探测一次结构：用空代理挡住 row.xxx，探测失败（插槽依赖真实数据形态）就
 * 退回旧的 136。按钮数固定是这类列的常态，所以不做响应式重算。
 */
const OPERATIONS_BUTTON_W = 48
const OPERATIONS_BUTTON_GAP = 8
const OPERATIONS_CELL_PAD = 28
const OPERATIONS_SLACK = 12
const OPERATIONS_FALLBACK = 136

function countOperationControls(nodes) {
  let count = 0
  const walk = (list) => {
    for (const node of Array.isArray(list) ? list : [list]) {
      if (!node || typeof node !== 'object') continue
      // 注释、纯文本、Fragment 都不算一个操作；Fragment 往下展开继续数
      if (typeof node.type === 'symbol') {
        if (node.type === Fragment) walk(node.children)
        continue
      }
      count += 1
    }
  }
  walk(nodes)
  return count
}

const operationsColumnWidth = computed(() => {
  if (props.operationsWidth !== 'auto') return props.operationsWidth
  const render = slots.operations
  if (!render) return OPERATIONS_FALLBACK
  let count = 0
  try {
    const probe = new Proxy({}, { get: () => '' })
    count = countOperationControls(render({ row: probe, $index: 0, column: {}, value: '' }))
  } catch {
    return OPERATIONS_FALLBACK
  }
  if (!count) return OPERATIONS_FALLBACK
  return (
    OPERATIONS_CELL_PAD +
    count * OPERATIONS_BUTTON_W +
    (count - 1) * OPERATIONS_BUTTON_GAP +
    OPERATIONS_SLACK
  )
})

const props = defineProps({
  data: { type: Array, default: () => [] },
  columns: { type: Array, default: () => [] },
  title: { type: String, default: '' },
  /** 显示计数角标 */
  showTotal: { type: Boolean, default: true },
  loading: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  showIndex: { type: Boolean, default: false },
  indexWidth: { type: [String, Number], default: 56 },
  /** 操作列 */
  operationsLabel: { type: String, default: '操作' },
  /**
   * 操作列宽度。'auto' 时按插槽里的按钮数量推算：一个 2 字文字按钮实测 48px，
   * 末列还要吃单元格内距与边缘内距，写死 72 这类估算值一遇边距调整就被裁成省略号。
   */
  operationsWidth: { type: [String, Number], default: 'auto' },
  /** 操作列对齐：默认居中（保持既有操作列居中契约），可传 left */ operationsAlign: { type: String, default: 'center', validator: (v) => ['left', 'center', 'right'].includes(v) },
  operationsFixed: { type: [Boolean, String], default: 'right' },
  // 分页
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 10 },
  total: { type: Number, default: 0 },
  pageSizes: { type: Array, default: () => [10, 20, 50, 100] },
  paginationLayout: { type: String, default: 'total, sizes, prev, pager, next' },
  showPagination: { type: Boolean, default: true },
  /** 只有一页时自动收起分页条（默认开，避免几条记录也撑一条笨重分页器）；传 false 常显 */ hideOnSinglePage: { type: Boolean, default: true },
  /**
   * 高度自适应：根节点撑满 flex 父容器的剩余空间，ResizeObserver 实测
   * 表格区高度后写入 EbTable 的 height（多出内部滚动，不整页滚）；
   * 需要父链为 flex column 或有确定高度；与 tableAttrs.height 同时传入时 fit 优先
   */
  fit: { type: Boolean, default: false },
  // 透传 EbTable 的其余 attrs（border/stripe/height 等）
  tableAttrs: { type: Object, default: () => ({}) },
})

const emit = defineEmits([
  'update:page',
  'update:pageSize',
  'page-change',
  'selection-change',
  'sort-change',
  'filter-change',
  'row-click',
  'cell-click',
  'cell-change',
])

const tableRef = ref(null)
const rootRef = ref(null)
const tableWrapperRef = ref(null)
const selectedCount = ref(0)

/** 记录数不超过一页时收起分页 */
const autoHidePagination = computed(() => props.hideOnSinglePage && Number(props.total || props.data?.length || 0) <= props.pageSize)

function handleSelectionChange(rows) {
  selectedCount.value = Array.isArray(rows) ? rows.length : 0
  emit('selection-change', rows)
}
/** fit 实测的表格区高度（px）；环境无 ResizeObserver 时保持 0（降级为不锁定高度） */
const fitHeight = ref(0)

let resizeObserver = null

function measureFit() {
  fitHeight.value = Math.round(tableWrapperRef.value?.getBoundingClientRect?.().height || 0)
}

onMounted(() => {
  if (!props.fit) return
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => measureFit())
    resizeObserver.observe(tableWrapperRef.value)
  } else {
    // jsdom 等环境：一次性静态量高（通常为 0，等效降级）
    measureFit()
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})

// fit 开关切换时补挂/卸观察
watch(
  () => props.fit,
  (on) => {
    if (!on) {
      resizeObserver?.disconnect()
      resizeObserver = null
      fitHeight.value = 0
      return
    }
    if (rootRef.value && typeof ResizeObserver !== 'undefined') {
      resizeObserver?.disconnect()
      resizeObserver = new ResizeObserver(() => measureFit())
      resizeObserver.observe(tableWrapperRef.value)
    }
  },
)

function handlePageChange(val) {
  const next = {
    page: val.current ?? props.page,
    pageSize: val.pageSize ?? props.pageSize,
  }
  if (next.page !== props.page) emit('update:page', next.page)
  if (next.pageSize !== props.pageSize) emit('update:pageSize', next.pageSize)
  emit('page-change', { page: next.page, pageSize: next.pageSize })
}

// 实例方法透传
function clearSelection() {
  tableRef.value?.clearSelection?.()
}
function toggleRowSelection(row, selected) {
  tableRef.value?.toggleRowSelection?.(row, selected)
}
function toggleAllSelection() {
  tableRef.value?.toggleAllSelection?.()
}
function clearSort() {
  tableRef.value?.clearSort?.()
}
function sort(prop, order) {
  tableRef.value?.sort?.(prop, order)
}

defineExpose({ clearSelection, toggleRowSelection, toggleAllSelection, clearSort, sort, tableRef })
</script>

<style src="./style.css"></style>
