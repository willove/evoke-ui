<template>
  <div
    ref="rootRef"
    class="eb-table"
    :class="[
      sizeClass,
      {
        'eb-table--border': border,
        'eb-table--striped': stripe,
        'eb-table--enable-row-hover': true,
        'eb-table--enable-row-transition': true,
      },
    ]"
    :style="tableStyle"
    :data-state="loading ? 'loading' : displayData.length === 0 ? 'empty' : 'default'"
    :aria-busy="loading || undefined"
  >
    <div class="eb-table__inner-wrapper">
      <!-- 列挂载区（EbTableColumn 自身渲染 null，仅触发注册） -->
      <div ref="columnSlotRef" class="eb-table__column-slot" style="display: none">
        <slot />
      </div>
      <!-- 表头（横向滚动时 scrollLeft 随表体同步） -->
      <div v-if="showHeader" ref="headerWrapperRef" class="eb-table__header-wrapper">
        <table class="eb-table__header" :style="tableSizeStyle">
          <colgroup>
            <col
              v-for="col in renderColumns"
              :key="col.uid"
              :style="colStyle(col)"
            />
          </colgroup>
          <thead>
            <tr>
              <th
                v-for="(col, i) in renderColumns"
                :key="col.uid"
                scope="col"
                class="eb-table__cell"
                :class="[headerCellClass(col), fixedClass(col)]"
                :style="fixedStyle(col, i)"
                :aria-sort="ariaSortOf(col)"
                @click="handleHeaderClick(col, $event)"
              >
                <div
                  class="cell"
                  :class="[`is-${col.headerAlign || col.align}`, col.labelClassName, { 'is-selection': col.type === 'selection' }]"
                >
                  <!-- selection 列：全选（radio 单选模式表头不渲染全选框） -->
                  <template v-if="col.type === 'selection'">
                    <eb-checkbox
                      v-if="!isRadioSelection"
                      :model-value="isAllSelected"
                      :indeterminate="isIndeterminate"
                      :disabled="data.length === 0 || selectableRowCount === 0"
                      aria-label="全选"
                      @change="toggleAllSelection"
                    />
                  </template>
                  <!-- expand 列：占位 -->
                  <template v-else-if="col.type === 'expand'" />
                  <!-- 默认 -->
                  <template v-else>
                    <vnodes
                      v-if="col.slots?.header"
                      :vnodes="renderHeader(col, i)"
                    />
                    <template v-else>{{ col.label }}</template>
                    <!-- 排序指示：按钮语义，键盘 Enter/Space 可触发 -->
                    <button
                      v-if="col.sortable"
                      type="button"
                      class="eb-table__sort-wrapper"
                      :data-state="sortState.prop === col.prop && sortState.order ? sortState.order : 'none'"
                      :aria-label="col.label ? `${col.label} ${t('table.sort')}` : t('table.sort')"
                      @click.stop="handleSortClick(col)"
                    >
                      <span class="sort-caret ascending" :class="{ active: sortState.prop === col.prop && sortState.order === 'ascending' }" />
                      <span class="sort-caret descending" :class="{ active: sortState.prop === col.prop && sortState.order === 'descending' }" />
                    </button>
                    <!-- 列筛选 -->
                    <button
                      v-if="col.filters && col.filters.length"
                      type="button"
                      class="eb-table__column-filter-trigger"
                      :class="{ 'is-open': openFilterKey === col.id, 'is-active': (appliedFilters[col.id] || []).length > 0 }"
                      :data-state="openFilterKey === col.id ? 'open' : 'closed'"
                      :aria-label="col.label ? `${col.label} ${t('table.filter')}` : t('table.filter')"
                      :aria-expanded="openFilterKey === col.id"
                      aria-haspopup="dialog"
                      @click.stop="toggleFilter(col, $event)"
                    >
                      <eb-icon name="filter" :size="12" />
                    </button>
                  </template>
                </div>
                <span
                  v-if="resizable && col.type !== 'selection' && col.type !== 'expand'"
                  class="eb-table__resize-handle"
                  aria-hidden="true"
                  @mousedown.stop.prevent="startResize(col, $event)"
                  @click.stop
                />
              </th>
            </tr>
          </thead>
        </table>
      </div>

      <!-- 表体（body-outer 相对定位，承载不随内容滚动的加载遮罩） -->
      <div class="eb-table__body-outer">
        <div
          ref="bodyWrapperRef"
          class="eb-table__body-wrapper"
          :style="bodyWrapperStyle"
          @scroll="onBodyScroll"
        >
          <table class="eb-table__body" :style="tableSizeStyle">
            <colgroup>
              <col
                v-for="col in renderColumns"
                :key="col.uid"
                :style="colStyle(col)"
              />
            </colgroup>
            <tbody>
              <!-- 虚拟滚动：上下占位行撑开总高，只渲染可视窗口行（含 buffer） -->
              <tr v-if="spacerTop > 0" class="eb-table__virtual-spacer" aria-hidden="true">
                <td :colspan="renderColumns.length" :style="{ height: spacerTop + 'px', padding: 0, border: 'none' }" />
              </tr>
              <template v-for="{ row, index: rowIndex } in virtualRows" :key="rowKeyOf(row, rowIndex)">
                <tr
                  class="eb-table__row"
                  :class="[
                    { 'eb-table__row--striped': stripe && rowIndex % 2 === 1 },
                    { 'current-row': isCurrentRow(row) },
                    { 'is-selected': isSelected(row) },
                    { 'hover-row': hoverRowIndex === rowIndex },
                    { 'eb-table__row--level': false },
                    rowClassOf(row, rowIndex),
                  ]"
                  :data-row-index="rowIndex"
                  :data-state="isSelected(row) ? 'selected' : isCurrentRow(row) ? 'current' : undefined"
                  :tabindex="keyboardRowIndex === rowIndex ? 0 : -1"
                  @click="handleRowClick(row, rowIndex, $event)"
                  @dblclick="emit('row-dblclick', row, rowIndex, $event)"
                  @contextmenu="emit('row-contextmenu', row, rowIndex, $event)"
                  @keydown="handleRowKeydown(row, rowIndex, $event)"
                  @focusin="keyboardRowIndex = rowIndex"
                  @mouseenter="hoverRowIndex = rowIndex"
                  @mouseleave="hoverRowIndex = -1"
                >
                  <template v-for="cell in cellsOfRow(row, rowIndex)" :key="cell.col.uid">
                    <td
                      v-if="!cell.hidden"
                      class="eb-table__cell"
                      :class="[cellClass(cell.col), fixedClass(cell.col)]"
                      :style="fixedStyle(cell.col, cell.index)"
                      :rowspan="cell.rowspan > 1 ? cell.rowspan : undefined"
                      :colspan="cell.colspan > 1 ? cell.colspan : undefined"
                      @click="emit('cell-click', row, colProp(cell.col), row?.[colProp(cell.col)], $event)"
                    >
                      <div
                        class="cell"
                        :class="[
                          `is-${cell.col.align}`,
                          cell.col.className,
                          { 'is-ellipsis': cell.col.showOverflowTooltip, 'is-selection': cell.col.type === 'selection' },
                        ]"
                        :title="cell.col.showOverflowTooltip ? titleOf(cell.col, row, rowIndex) : undefined"
                      >
                        <!-- selection（radio 模式选中即唯一值，重复点击不触发变更） -->
                        <template v-if="cell.col.type === 'selection'">
                          <eb-radio
                            v-if="isRadioSelection"
                            class="eb-table__selection-radio"
                            :model-value="isSelected(row)"
                            :label="true"
                            :disabled="cell.col.selectable ? !cell.col.selectable(row, rowIndex) : false"
                            @click.stop
                            @change="toggleRowSelection(row, true, rowIndex)"
                          >
                            <template #default><span style="display: none" /></template>
                          </eb-radio>
                          <eb-checkbox
                            v-else
                            :model-value="isSelected(row)"
                            :disabled="cell.col.selectable ? !cell.col.selectable(row, rowIndex) : false"
                            @click.stop
                            @change="toggleRowSelection(row, $event, rowIndex)"
                          />
                        </template>
                        <!-- expand -->
                        <template v-else-if="cell.col.type === 'expand'">
                          <button
                            type="button"
                            class="eb-table__expand-icon"
                            :class="{ 'eb-table__expand-icon--expanded': isRowExpanded(row) }"
                            :aria-expanded="isRowExpanded(row)"
                            :data-state="isRowExpanded(row) ? 'open' : 'closed'"
                            aria-label="展开行"
                            @click.stop="toggleRowExpansion(row)"
                          >
                            <eb-icon name="arrow-right" :size="12" />
                          </button>
                        </template>
                        <!-- index -->
                        <template v-else-if="cell.col.type === 'index'">
                          {{ indexText(cell.col, rowIndex) }}
                        </template>
                        <!-- 默认数据列 -->
                        <template v-else>
                          <template v-if="cell.index === firstNormalColIndex && rowHasChildren(row)">
                            <span class="eb-table__indent" :style="indentStyle(rowLevel(row))" />
                            <button
                              type="button"
                              class="eb-table__expand-icon"
                              :class="{ 'eb-table__expand-icon--expanded': rowExpanded(row) }"
                              :aria-expanded="rowExpanded(row)"
                              :data-state="rowExpanded(row) ? 'open' : 'closed'"
                              aria-label="展开子级"
                              @click.stop="toggleTreeExpand(row)"
                            >
                              <eb-icon name="arrow-right" :size="12" />
                            </button>
                          </template>
                          <template v-else-if="cell.index === firstNormalColIndex && rowLevel(row) > 0">
                            <span class="eb-table__indent" :style="indentStyle(rowLevel(row) * 18 + 14)" />
                          </template>
                          <template v-if="cell.col.editable && !cell.col.slots?.default">
                            <input
                              v-if="isEditing(rowIndex, cell.col)"
                              v-model="editDraft"
                              class="eb-table__edit-input"
                              @keydown.enter.stop.prevent="commitEdit(rowIndex, cell.col)"
                              @keydown.esc.stop.prevent="cancelEdit"
                              @blur="commitEdit(rowIndex, cell.col)"
                              @click.stop
                            />
                            <span
                              v-else
                              class="eb-table__editable-text"
                              :title="cell.col.showOverflowTooltip ? titleOf(cell.col, row, rowIndex) : undefined"
                              @click.stop="startEdit(rowIndex, cell.col)"
                            >{{ textOf(cell.col, row, rowIndex) }}</span>
                          </template>
                          <template v-else>
                            <vnodes v-if="cell.col.slots?.default" :vnodes="renderCell(cell.col, row, rowIndex)" />
                            <template v-else>{{ textOf(cell.col, row, rowIndex) }}</template>
                          </template>
                        </template>
                      </div>
                    </td>
                  </template>
                </tr>
                <!-- 展开行 -->
                <tr
                  v-if="hasExpandColumn && isRowExpanded(row)"
                  class="eb-table__row eb-table__expanded-row"
                >
                  <td class="eb-table__cell" :colspan="renderColumns.length">
                    <div class="cell">
                      <vnodes :vnodes="renderExpand(row, rowIndex)" />
                    </div>
                  </td>
                </tr>
              </template>
              <tr v-if="spacerBottom > 0" class="eb-table__virtual-spacer" aria-hidden="true">
                <td :colspan="renderColumns.length" :style="{ height: spacerBottom + 'px', padding: 0, border: 'none' }" />
              </tr>
            </tbody>
            <!-- 表尾合计（不参与排序 / 选择 / 斑马纹） -->
            <tfoot v-if="showSummary">
              <tr class="eb-table__footer-row">
                <td
                  v-for="(col, i) in renderColumns"
                  :key="col.uid"
                  class="eb-table__cell"
                  :class="[cellClass(col), fixedClass(col)]"
                  :style="fixedStyle(col, i)"
                >
                  <div class="cell">{{ summaryText(col) }}</div>
                </td>
              </tr>
            </tfoot>
          </table>
          <!-- 空态 -->
          <div v-if="displayData.length === 0" class="eb-table__empty-block">
            <span class="eb-table__empty-text">
              <slot name="empty">{{ emptyText || t('table.emptyText') }}</slot>
            </span>
          </div>
        </div>
        <!-- 加载遮罩：盖在表体可视区，不随滚动内容移动。
             淡入淡出走统一预设（eb-fade）：此前 v-if 直接插拔，加载结束时整块白布瞬间消失 -->
        <Transition name="eb-fade">
          <div v-if="loading" class="eb-table__loading-mask eb-mask-blurred" role="status" aria-label="加载中">
            <eb-spin size="small" />
          </div>
        </Transition>
      </div>
    </div>

    <!-- 列筛选浮层（Teleport + useFloating） -->
    <Teleport to="body">
      <div
        v-if="openFilterColumn"
        ref="filterPanelRef"
        class="eb-table__filter"
        role="dialog"
        data-state="open"
        :aria-label="t('table.filter')"
        :style="filterPanelStyle"
      >
        <div class="eb-table__filter-list">
          <div
            v-for="f in openFilterColumn.filters"
            :key="f.value"
            class="eb-table__filter-list-item"
            @click="toggleFilterValue(openFilterColumn, f.value)"
          >
            <eb-checkbox
              :label="f.value"
              :model-value="(filterValues[openFilterColumn.id] || []).includes(f.value)"
            >
              {{ f.text }}
            </eb-checkbox>
          </div>
        </div>
        <div class="eb-table__filter-bottom">
          <eb-button size="small" @click="resetFilter(openFilterColumn)">重置</eb-button>
          <eb-button size="small" type="primary" @click="applyFilter(openFilterColumn)">筛选</eb-button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
/**
 * EbTable — 表格
 * 列注册模式（EbTableColumn）；colgroup 定宽；固定列 position:sticky；
 * selection（多选/单选、受控可选）/sort/filter/expand + scroll-x 横向滚动 + TableInstance 全套方法
 */
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, shallowRef, toRaw, toRef, useSlots, watch } from 'vue'
import EbIcon from '../icon/index.vue'
import EbCheckbox from '../checkbox/index.vue'
import EbRadio from '../radio/index.vue'
import EbButton from '../button/index.vue'
import EbSpin from '../spin/index.vue'
import { useFloating } from '../../composables/useFloating'
import { provideTableContext } from './table-context'
import { useZIndex } from '../../composables/useZIndex'
import { useLocale } from '../../composables/useLocale'
import { useFormItem } from '../../composables/useFormItem'
import { useClickOutside } from '../../composables/useClickOutside'
import { on } from '../../utils/events'

/** 函数式渲染组件：渲染作用域插槽产出的 vnode（数组或单节点） */
const Vnodes = defineComponent({
  name: 'EbTableVnodes',
  props: { vnodes: { type: [Object, Array], default: null } },
  setup(props) {
    return () => props.vnodes
  },
})

defineOptions({ name: 'EbTable' })

const props = defineProps({
  data: { type: Array, default: () => [] },
  height: { type: [String, Number], default: undefined },
  maxHeight: { type: [String, Number], default: undefined },
  border: { type: Boolean, default: false },
  /** 列宽拖拽：表头右缘按住拖动调宽，结束 emit header-dragend */
  resizable: { type: Boolean, default: false },
  stripe: { type: Boolean, default: false },
  size: { type: String, default: '' },
  fit: { type: Boolean, default: true },
  showHeader: { type: Boolean, default: true },
  highlightCurrentRow: { type: Boolean, default: false },
  rowKey: { type: [String, Function], default: undefined },
  defaultExpandAll: { type: Boolean, default: false },
  expandRowKeys: { type: Array, default: () => [] },
  defaultSort: { type: Object, default: () => ({ prop: '', order: '' }) },
  selectOnIndeterminate: { type: Boolean, default: true },
  emptyText: { type: String, default: '' },
  treeProps: { type: Object, default: () => ({ children: 'children' }) },
  /** 加载中：表体覆盖半透明遮罩与旋转指示 */
  loading: { type: Boolean, default: false },
  /** 行附加类名：(row, index) => string，也可直接传字符串 */
  rowClassName: { type: [String, Function], default: '' },
  /** 表尾合计：showSummary 开启渲染；summaryMethod(data) 返回以列 prop 为键的文本映射，缺省对数字列求和 */
  summaryMethod: { type: Function, default: null },
  showSummary: { type: Boolean, default: false },
  /**
   * 合并单元格：({ row, column, rowIndex, columnIndex }) =>
   * [rowspan, colspan] | { rowspan, colspan } | undefined
   * 返回 0 表示该格被合并掉不渲染；virtual 模式下不生效（行窗口切片会切断跨行合并）
   */
  spanMethod: { type: Function, default: null },
  /** 虚拟滚动：万级行只渲染可视窗口（需配合 height / maxHeight 形成滚动视口） */
  virtual: { type: Boolean, default: false },
  /** 虚拟模式行高（px），需与实际行高一致；随 size 变化时须显式对齐 */
  rowHeight: { type: Number, default: 48 },
  /** 横向滚动宽度：数字按 px，也可传 'max-content' 由内容撑开；列宽合计超容器时表体横向滚动、表头同步偏移 */
  scrollX: { type: [Number, String], default: undefined },
  /** 选中受控（v-model:selection）：checkbox 模式为行数组，radio 模式为单个 key（需 rowKey，兼容行对象或单元素数组回显）；不传则内部自持 */
  selection: { type: [Array, String, Number, Object], default: undefined },
  /** 选择模式：checkbox 多选（表头全选）/ radio 单选 */
  selectionType: {
    type: String,
    default: 'checkbox',
    validator: (v) => ['checkbox', 'radio'].includes(v),
  },
})

const emit = defineEmits([
  'select',
  'select-all',
  'selection-change',
  /** 选中受控：checkbox 发数组，radio 发单个 key（未设 rowKey 时为行对象，未选为 null） */
  'update:selection',
  'cell-click',
  'row-click',
  'row-dblclick',
  'row-contextmenu',
  'sort-change',
  'filter-change',
  'expand-change',
  'current-change',
  'header-click',
  /** 列宽拖拽结束：(newWidth, oldWidth, column, event) */
  'header-dragend',
  /** 行内编辑提交：{ row, prop, value, oldValue, $index } */
  'cell-change',
])

const slots = useSlots()
const { t } = useLocale()
const { size: formSize } = useFormItem({ size: toRef(props, 'size') })

const rootRef = ref(null)
const columnSlotRef = ref(null)
const columns = shallowRef([])
/** 拖拽后的列宽覆盖：uid → px（column.vue 以 shallowReactive 同步快照属性） */
const resizedWidths = reactive({})
const uidSeed = { n: 0 }

// ─── 列注册 ───
/** 按插槽锚点在 DOM 中的真实顺序排序，避免 v-if 后插入的条件列永远排到末尾 */
function sortColumnsBySlotOrder() {
  const list = columns.value
  if (list.length < 2) return
  const sorted = [...list].sort((a, b) => {
    const na = a.getAnchorEl?.()
    const nb = b.getAnchorEl?.()
    if (!na || !nb || na === nb || typeof na.compareDocumentPosition !== 'function') return 0
    const pos = na.compareDocumentPosition(nb)
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1
    return 0
  })
  const changed = sorted.some((c, i) => c !== list[i])
  if (changed) columns.value = sorted
}

function registerColumn(col) {
  if (!columns.value.includes(col)) {
    // id 加唯一 uid（同 prop 多列场景）
    if (!col.uid) col.uid = `${col.id || 'col'}-${++uidSeed.n}`
    columns.value = [...columns.value, col]
    nextTick(sortColumnsBySlotOrder)
  }
}

function unregisterColumn(col) {
  columns.value = columns.value.filter((c) => c !== col)
}

onMounted(sortColumnsBySlotOrder)

provideTableContext({
  registerColumn,
  unregisterColumn,
  sortColumns: sortColumnsBySlotOrder,
})

const renderColumns = computed(() => {
  const list = columns.value
  // 订阅列快照的元数据版本（filters / sortOrders / sortBy 内容真实变化时递增一次）
  for (const c of list) void c._metaRev
  return list
})
// 树形缩进/箭头挂在第一个业务列上
const firstNormalColIndex = computed(() => {
  const special = new Set(['selection', 'expand', 'index'])
  return renderColumns.value.findIndex((c) => !special.has(c.type))
})

// ─── 合并单元格 ───
let spanWarned = false

function normalizeSpan(value, fallback = 1) {
  if (value === undefined || value === null || value === '') return fallback
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return fallback
  return Math.floor(n)
}

/** 单行单元格描述：spanMethod 每格只调用一次，0 值格标记 hidden 不渲染 */
function cellsOfRow(row, rowIndex) {
  const virtualBlocked = props.virtual && !!props.spanMethod
  if (virtualBlocked && !spanWarned) {
    spanWarned = true
    console.warn('[EbTable] virtual 模式下 span-method 不生效：行窗口切片会切断跨行合并')
  }
  return renderColumns.value.map((col, index) => {
    let rowspan = 1
    let colspan = 1
    if (props.spanMethod && !virtualBlocked) {
      const result = props.spanMethod({
        row,
        column: col,
        rowIndex,
        columnIndex: index,
      })
      if (Array.isArray(result)) {
        rowspan = result[0]
        colspan = result[1]
      } else if (result && typeof result === 'object') {
        rowspan = result.rowspan
        colspan = result.colspan
      }
    }
    rowspan = normalizeSpan(rowspan)
    colspan = normalizeSpan(colspan)
    return {
      col,
      index,
      rowspan,
      colspan,
      hidden: rowspan === 0 || colspan === 0,
    }
  })
}

const hasExpandColumn = computed(() => columns.value.some((c) => c.type === 'expand'))
const hasSelectionColumn = computed(() => columns.value.some((c) => c.type === 'selection'))

// ─── 尺寸/布局 ───
const sizeClass = computed(() => {
  const s = props.size || formSize.value
  if (s === 'large') return 'eb-table--large'
  if (s === 'small') return 'eb-table--small'
  return ''
})

const tableStyle = computed(() => {
  const style = {}
  if (props.height !== undefined) {
    style.height = typeof props.height === 'number' ? `${props.height}px` : props.height
  }
  if (props.maxHeight !== undefined) {
    style.maxHeight = typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight
  }
  return style
})

const bodyWrapperStyle = computed(() => {
  const style = {}
  if (props.height !== undefined) {
    style.height = '100%'
    style.overflowY = 'auto'
  } else if (props.maxHeight !== undefined) {
    style.maxHeight = typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight
    style.overflowY = 'auto'
  }
  return style
})

// 特殊功能列的默认窄宽（checkbox / 展开箭头 / 序号），用户显式 width 优先
const SPECIAL_COL_WIDTH = { selection: 48, expand: 48, index: 64 }

// 无单位数字字符串补 px（width="44" 这类写法是非法 CSS，会把列压成 0 宽）
const toCssWidth = (w) =>
  typeof w === 'number' || (typeof w === 'string' && /^\d+(\.\d+)?$/.test(w)) ? `${w}px` : w

function colStyle(col) {
  const style = {}
  const override = resizedWidths[col.uid]
  let width = override ?? col.width
  if (width === undefined && col.minWidth === undefined && SPECIAL_COL_WIDTH[col.type]) {
    width = SPECIAL_COL_WIDTH[col.type]
  }
  if (width !== undefined) {
    style.width = toCssWidth(width)
    style.minWidth = style.width
  } else if (col.minWidth !== undefined) {
    if (hasScrollX.value) {
      // scroll-x 下 fixed 表格布局不解析 col 的 min-width，转写为固定宽度防止压缩
      style.width = toCssWidth(col.minWidth)
      style.minWidth = style.width
    } else {
      style.minWidth = toCssWidth(col.minWidth)
      style.width = props.fit ? 'auto' : undefined
    }
  } else {
    style.width = 'auto'
  }
  return style
}

// ─── 横向滚动（scroll-x） ───
const hasScrollX = computed(
  () => props.scrollX !== undefined && props.scrollX !== null && props.scrollX !== ''
)
const scrollXCss = computed(() => {
  if (!hasScrollX.value) return undefined
  const v = props.scrollX
  // 数字或纯数字字符串补 px，其余按合法 CSS 宽度透传（如 max-content）
  return typeof v === 'number' || /^\d+(\.\d+)?$/.test(String(v)) ? `${v}px` : String(v)
})
/** 列宽合计可超出容器：表体 wrapper 横向滚动，min-width:100% 保证窄表仍铺满 */
const tableSizeStyle = computed(() => {
  if (!hasScrollX.value) return { width: '100%' }
  return { width: scrollXCss.value, minWidth: '100%' }
})

const headerAlignOf = (col) => col.headerAlign || col.align
const colProp = (col) => col.prop

function headerCellClass(col) {
  return [
    `is-${headerAlignOf(col)}`,
    { 'is-sortable': col.sortable },
  ]
}

function cellClass(col) {
  return [`is-${col.align}`]
}

function rowClassOf(row, index) {
  if (typeof props.rowClassName === 'function') return props.rowClassName(row, index) || ''
  return props.rowClassName || ''
}

// ─── 固定列（sticky 偏移计算） ───
function fixedClass(col) {
  if (col.fixed === true || col.fixed === 'left') return 'eb-table-fixed-column--left'
  if (col.fixed === 'right') return 'eb-table-fixed-column--right'
  return ''
}

const stickyOffsets = computed(() => {
  const list = renderColumns.value
  const left = []
  const right = []
  let accLeft = 0
  let accRight = 0
  for (let i = 0; i < list.length; i++) {
    const col = list[i]
    if (col.fixed === true || col.fixed === 'left') {
      left[i] = accLeft
      accLeft += widthOf(col)
    }
  }
  for (let i = list.length - 1; i >= 0; i--) {
    const col = list[i]
    if (col.fixed === 'right') {
      right[i] = accRight
      accRight += widthOf(col)
    }
  }
  return { left, right }
})

function widthOf(col) {
  const raw = resizedWidths[col.uid] ?? col.width
  if (typeof raw === 'number') return raw
  if (typeof raw === 'string' && raw.endsWith('px')) return Number.parseFloat(raw)
  return 0
}

function fixedStyle(col, index) {
  const style = {}
  if (col.fixed === true || col.fixed === 'left') {
    style.position = 'sticky'
    style.left = `${stickyOffsets.value.left[index] ?? 0}px`
    style.zIndex = 2
  } else if (col.fixed === 'right') {
    style.position = 'sticky'
    style.right = `${stickyOffsets.value.right[index] ?? 0}px`
    style.zIndex = 2
  }
  return style
}

// ─── 列宽拖拽 ───
let stopResize = null

function startResize(col, event) {
  if (!props.resizable || event.button !== 0) return
  stopResize?.()
  const th = event.currentTarget?.closest?.('th')
  const startX = event.clientX
  const cols = renderColumns.value
  const index = cols.indexOf(col)
  if (index < 0) return

  // 冻结当前渲染宽度：table 是 width:100%，只改一列会被浏览器按比例二次拉伸。
  // 冻结后总宽等于容器，拖拽才是 1:1。
  const ths = rootRef.value?.querySelectorAll('.eb-table__header th') ?? []
  cols.forEach((item, i) => {
    const rendered = ths[i]?.getBoundingClientRect?.().width
    if (rendered > 0) resizedWidths[item.uid] = Math.round(rendered)
  })

  // 相邻可调列同步让宽，保持总宽不变
  let nextCol = null
  for (let i = index + 1; i < cols.length; i++) {
    if (cols[i].type !== 'selection' && cols[i].type !== 'expand') {
      nextCol = cols[i]
      break
    }
  }

  const startWidth = resizedWidths[col.uid] ?? (Math.round(th?.getBoundingClientRect?.().width || 0) || 120)
  const startNext = nextCol ? resizedWidths[nextCol.uid] ?? (widthOf(nextCol) || 120) : 0
  const minWidth = Math.max(48, Number.parseInt(col.minWidth, 10) || 60)
  const minNext = nextCol ? Math.max(48, Number.parseInt(nextCol.minWidth, 10) || 60) : 0
  const uid = col.uid
  const nextUid = nextCol?.uid

  const onMove = (e) => {
    const delta = e.clientX - startX
    let width = startWidth + delta
    let nextWidth = nextCol ? startNext - delta : 0
    if (nextCol) {
      if (width < minWidth) {
        nextWidth -= minWidth - width
        width = minWidth
      }
      if (nextWidth < minNext) {
        width -= minNext - nextWidth
        nextWidth = minNext
      }
      resizedWidths[nextUid] = Math.max(minNext, Math.round(nextWidth))
    }
    resizedWidths[uid] = Math.max(minWidth, Math.round(width))
  }
  const cleanup = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    document.body.classList.remove('eb-table-resizing')
    stopResize = null
  }
  const onUp = (e) => {
    const finalWidth = resizedWidths[uid] ?? startWidth
    cleanup()
    emit('header-dragend', finalWidth, startWidth, col, e)
  }

  stopResize = cleanup
  document.body.classList.add('eb-table-resizing')
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

onBeforeUnmount(() => stopResize?.())

// ─── 行 key ───
function rowKeyOf(row, index) {
  if (typeof props.rowKey === 'function') return props.rowKey(row)
  if (typeof props.rowKey === 'string' && props.rowKey) return row?.[props.rowKey]
  return index
}

/** 展开 key：设 rowKey 时为 key 值，否则退化为行引用 */
function expandKeyOf(row) {
  return props.rowKey ? rowKeyOf(row) : row
}

// ─── 单元格渲染 ───
function textOf(col, row, rowIndex) {
  if (typeof col.formatter === 'function') {
    const out = col.formatter(row, col, row?.[col.prop], rowIndex)
    return out === null || out === undefined ? '' : out
  }
  const v = row?.[col.prop]
  return v === null || v === undefined ? '' : String(v)
}

function titleOf(col, row, rowIndex) {
  const v = textOf(col, row, rowIndex)
  return v === null || typeof v === 'object' ? '' : String(v)
}

function renderCell(col, row, rowIndex) {
  try {
    return col.slots?.default?.({ row, $index: rowIndex, column: col })
  } catch {
    return textOf(col, row, rowIndex)
  }
}

function renderHeader(col, index) {
  try {
    return col.slots?.header?.({ column: col, $index: index })
  } catch {
    return col.label
  }
}

const expandColumn = computed(() => columns.value.find((c) => c.type === 'expand'))

function renderExpand(row, rowIndex) {
  try {
    return expandColumn.value?.slots?.default?.({ row, $index: rowIndex, column: expandColumn.value }) ?? ''
  } catch {
    return ''
  }
}

function indexText(col, rowIndex) {
  if (typeof col.index === 'function') return col.index(rowIndex)
  if (typeof col.index === 'number') return col.index + rowIndex + 1
  return rowIndex + 1
}

// ─── 排序 ───
const sortState = reactive({
  prop: props.defaultSort?.prop || '',
  order: props.defaultSort?.order || '',
})

function ariaSortOf(col) {
  if (!col.sortable) return undefined
  if (sortState.prop !== col.prop || !sortState.order) return 'none'
  return sortState.order
}

function handleSortClick(col) {
  const orders = col.sortOrders?.length ? col.sortOrders : ['ascending', 'descending', null]
  const currentIdx = sortState.prop === col.prop ? orders.indexOf(sortState.order) : -1
  const nextOrder = orders[(currentIdx + 1) % orders.length] ?? null
  applySort(col.prop, nextOrder)
}

function applySort(prop, order) {
  sortState.prop = order ? prop : ''
  sortState.order = order || ''
  const col = columns.value.find((c) => c.prop === prop)
  emit('sort-change', {
    prop,
    order: order || null,
    column: col,
  })
}

/** 实例方法：sort(prop, order) */
function sort(prop, order) {
  applySort(prop, order)
}

/** 实例方法：clearSort() */
function clearSort() {
  const prevProp = sortState.prop
  const prevOrder = sortState.order
  sortState.prop = ''
  sortState.order = ''
  if (prevProp || prevOrder) {
    emit('sort-change', {
      prop: prevProp,
      order: null,
      column: columns.value.find((c) => c.prop === prevProp),
    })
  }
}

function handleHeaderClick(col, e) {
  emit('header-click', col, e)
}

const sortedData = computed(() => {
  if (!sortState.prop || !sortState.order) return props.data
  const col = columns.value.find((c) => c.prop === sortState.prop)
  // 服务端排序（sortable="custom"）：只维护箭头状态并上报 sort-change，不在本地重排
  if (col?.sortable === 'custom') return props.data
  const dir = sortState.order === 'ascending' ? 1 : -1
  const getVal = (row) => {
    if (col?.sortBy) {
      if (typeof col.sortBy === 'function') return col.sortBy(row)
      if (typeof col.sortBy === 'string') return row?.[col.sortBy]
      return col.sortBy.map((k) => row?.[k])
    }
    return row?.[sortState.prop]
  }
  return [...props.data].sort((a, b) => {
    if (col?.sortMethod) return col.sortMethod(a, b) * (sortState.order === 'ascending' ? 1 : -1)
    const va = getVal(a)
    const vb = getVal(b)
    if (va === vb) return 0
    if (va === undefined || va === null) return 1
    if (vb === undefined || vb === null) return -1
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
    return String(va).localeCompare(String(vb), 'zh-Hans-CN', { numeric: true }) * dir
  })
})

// ─── 筛选 ───
const filterValues = reactive({})
const appliedFilters = reactive({})
const openFilterKey = ref('')
const filterAnchorEl = ref(null)
const filterPanelRef = ref(null)
const openFilterColumn = computed(() =>
  openFilterKey.value ? columns.value.find((c) => c.id === openFilterKey.value) || null : null
)

const { x: filterX, y: filterY, update: updateFilterPos } = useFloating({
  reference: filterAnchorEl,
  floating: filterPanelRef,
  placement: 'bottom-start',
  offset: 4,
  autoUpdate: false,
})

// 筛选浮层与其它浮层同一套层级：打开时取号（此前写死 2100，会钉在抽屉/对话框之上，
// 打开后它们再弹出的对话框与提示都落在浮层下面）
const { zIndex: filterPanelZIndex, next: nextFilterZIndex } = useZIndex()
const filterPanelStyle = computed(() => ({
  position: 'fixed',
  left: `${filterX.value}px`,
  top: `${filterY.value}px`,
  zIndex: filterPanelZIndex.value,
}))

/** 打开/关闭筛选面板（以触发元素为锚点） */
async function toggleFilter(col, e) {
  if (openFilterKey.value === col.id) {
    closeFilterPanel()
    return
  }
  nextFilterZIndex()
  filterAnchorEl.value = e?.currentTarget || null
  openFilterKey.value = col.id
  await nextTick()
  await updateFilterPos()
}

function toggleFilterValue(col, value) {
  const list = filterValues[col.id] ? [...filterValues[col.id]] : []
  if (col.filterMultiple === false) {
    filterValues[col.id] = [value]
    return
  }
  const idx = list.indexOf(value)
  if (idx >= 0) {
    list.splice(idx, 1)
  } else {
    list.push(value)
  }
  filterValues[col.id] = list
}

function applyFilter(col) {
  appliedFilters[col.id] = [...(filterValues[col.id] || [])]
  closeFilterPanel()
  emitFilterChange()
}

function resetFilter(col) {
  filterValues[col.id] = []
  appliedFilters[col.id] = []
  closeFilterPanel()
  emitFilterChange()
}

function closeFilterPanel() {
  openFilterKey.value = ''
  filterAnchorEl.value = null
}

// 点击锚点/面板之外关闭（面板内勾选不受影响）；面板打开期间 Esc 关闭
const { stop: stopFilterClickOutside } = useClickOutside(
  [filterAnchorEl, filterPanelRef],
  () => closeFilterPanel(),
  true
)
onBeforeUnmount(stopFilterClickOutside)

let offFilterKeydown = null
watch(openFilterKey, (key) => {
  if (key && !offFilterKeydown) {
    offFilterKeydown = on(document, 'keydown', (e) => {
      if (e.key === 'Escape') closeFilterPanel()
    })
  } else if (!key && offFilterKeydown) {
    offFilterKeydown()
    offFilterKeydown = null
  }
})
onBeforeUnmount(() => {
  offFilterKeydown?.()
  offFilterKeydown = null
})

function emitFilterChange() {
  const active = {}
  for (const [key, values] of Object.entries(appliedFilters)) {
    if (values?.length) active[key] = values
  }
  emit('filter-change', active)
}

const filteredData = computed(() => {
  let list = sortedData.value
  for (const col of columns.value) {
    const values = appliedFilters[col.id]
    if (!values?.length || typeof col.filterMethod !== 'function') continue
    list = list.filter((row) => values.some((v) => col.filterMethod(v, row, col)))
  }
  return list
})

/** 实例方法：clearFilter(columnKey?) */
function clearFilter(columnKeys) {
  const keys = columnKeys === undefined ? Object.keys(appliedFilters) : [].concat(columnKeys)
  keys.forEach((k) => {
    const col = columns.value.find((c) => c.id === k || c.columnKey === k || c.prop === k)
    const id = col ? col.id : k
    filterValues[id] = []
    appliedFilters[id] = []
  })
  emitFilterChange()
}

// ─── 表尾合计 ───
/** 合计行取值：summaryMethod 接收当前（排序/筛选后）数据，返回以列 prop 为键的文本映射；缺省对全数字列求和，其余列为空 */
function summaryText(col) {
  const data = filteredData.value
  if (typeof props.summaryMethod === 'function') {
    return props.summaryMethod(data)?.[col.prop] ?? ''
  }
  if (!col.prop) return ''
  let total = 0
  let hasNumber = false
  for (const row of data) {
    const v = row?.[col.prop]
    if (v === null || v === undefined || v === '') continue
    if (typeof v !== 'number' || Number.isNaN(v)) return ''
    total += v
    hasNumber = true
  }
  return hasNumber ? String(total) : ''
}

// ─── 展开行 ───
// 用 shallowRef + toRaw 存行引用：避免 ref() 把普通行对象包成 Proxy 后与 props.data 中的原始对象 === 判不等
const expandedRows = shallowRef(new Set())

function isRowExpanded(row) {
  return expandedRows.value.has(toRaw(row))
}

// 非受控：expandRowKeys 仅初始化生效，后续动态展开用实例方法 toggleRowExpansion
function initExpanded() {
  const set = new Set()
  if (props.defaultExpandAll) {
    props.data.forEach((row) => set.add(toRaw(row)))
  } else if (props.expandRowKeys?.length && props.rowKey) {
    props.data.forEach((row) => {
      const key = rowKeyOf(row)
      if (props.expandRowKeys.includes(key)) set.add(toRaw(row))
    })
  }
  expandedRows.value = set
}
initExpanded()

function toggleRowExpansion(row, expanded) {
  const raw = toRaw(row)
  const set = new Set(expandedRows.value)
  const next = expanded === undefined ? !set.has(raw) : expanded
  if (next) {
    set.add(raw)
  } else {
    set.delete(raw)
  }
  expandedRows.value = set
  // 统一载荷：(expandedKeys, row, expanded)
  emit('expand-change', [...set].map(expandKeyOf), row, next)
}

// ─── 多选 / 单选 ───
// 内部选中（shallowRef 保留原始行引用，防止深层 Proxy 包装导致普通数组行对象 === 失效）；受控时由 props.selection 同步
const selection = shallowRef([])
const hoverRowIndex = ref(-1)
const isRadioSelection = computed(() => props.selectionType === 'radio')

/** 行等价：拆箱后引用相等，或设置 rowKey 时按键比较 */
function isSameRow(a, b) {
  if (a === b || (a != null && b != null && toRaw(a) === toRaw(b))) return true
  if (!props.rowKey) return false
  const ka = rowKeyOf(a)
  const kb = rowKeyOf(b)
  return ka !== undefined && ka === kb
}

/** 在 data 中定位受控值：支持行引用与 key（需 rowKey），未命中返回 null */
function matchSelectionRow(item) {
  const dataRows = props.data
  if (item !== null && typeof item === 'object') {
    const rawItem = toRaw(item)
    const direct = dataRows.find((r) => r === item || toRaw(r) === rawItem)
    if (direct) return direct
    if (props.rowKey) {
      const k = typeof props.rowKey === 'function' ? props.rowKey(item) : item?.[props.rowKey]
      return dataRows.find((r) => rowKeyOf(r) === k) ?? null
    }
    return null
  }
  if (props.rowKey) return dataRows.find((r) => rowKeyOf(r) === item) ?? null
  return null
}

// 受控回填：外部传入选中（如翻页后按 rowKey 回填），解析为 data 内的行引用
watch(
  () => props.selection,
  (next) => {
    if (next === undefined || next === null) return
    if (isRadioSelection.value) {
      // 单值形态：key、行对象或单元素数组均可回显
      const item = Array.isArray(next) ? next[0] : next
      if (item === undefined || item === null || item === '') {
        selection.value = []
      } else {
        const row = matchSelectionRow(item)
        selection.value = row ? [row] : []
      }
      return
    }
    if (!Array.isArray(next)) return
    selection.value = next.map((item) => matchSelectionRow(item)).filter(Boolean)
  },
  { immediate: true }
)

/** 选中变更统一出口：selection-change 始终发行数组；update:selection 按 radio / checkbox 分形态 */
function emitSelectionChange(nextRows) {
  emit('selection-change', nextRows)
  if (isRadioSelection.value) {
    const row = nextRows.length ? nextRows[0] : null
    emit('update:selection', row === null ? null : props.rowKey ? rowKeyOf(row) : row)
  } else {
    emit('update:selection', nextRows)
  }
}

function isSelected(row) {
  return selection.value.some((r) => isSameRow(r, row))
}

function toggleRowSelection(row, selected, rowIndex) {
  const selectableCol = columns.value.find((c) => c.type === 'selection')
  if (selectableCol?.selectable && !selectableCol.selectable(row, rowIndex)) return
  if (isRadioSelection.value) {
    // 单选：选中即唯一值，重复点击已选项不变更
    if (isSelected(row)) return
    selection.value = [row]
    emit('select', selection.value, row)
    emitSelectionChange(selection.value)
    return
  }
  const next = selected === undefined || typeof selected === 'object' ? !isSelected(row) : selected
  if (next && !isSelected(row)) {
    selection.value = [...selection.value, row]
  } else if (!next) {
    selection.value = selection.value.filter((r) => !isSameRow(r, row))
  }
  emit('select', selection.value, row)
  emitSelectionChange(selection.value)
}

const selectableRowCount = computed(() => {
  const col = columns.value.find((c) => c.type === 'selection')
  return displayData.value.filter((row, i) => !col?.selectable || col.selectable(row, i)).length
})

const isAllSelected = computed(() => {
  if (selectableRowCount.value === 0) return false
  const col = columns.value.find((c) => c.type === 'selection')
  return displayData.value.every((row, i) => {
    if (col?.selectable && !col.selectable(row, i)) return true
    return isSelected(row)
  })
})

const isIndeterminate = computed(() => {
  if (!displayData.value.length) return false
  const selectableRows = displayData.value.filter((row, i) => {
    const col = columns.value.find((c) => c.type === 'selection')
    return !col?.selectable || col.selectable(row, i)
  })
  const selectedCount = selectableRows.filter((row) => isSelected(row)).length
  return selectedCount > 0 && selectedCount < selectableRows.length
})

function toggleAllSelection(checked) {
  // radio 单选无全选语义
  if (isRadioSelection.value) return
  let shouldSelect = typeof checked === 'boolean' ? checked : !isAllSelected.value
  // 半选态下若 selectOnIndeterminate=false，点击全选框应清空已选而非选中全部
  if (isIndeterminate.value && !props.selectOnIndeterminate) shouldSelect = false
  if (!shouldSelect) {
    // 取消全部（半选取消时也清掉当前不可选行之外的全部当前页选中，与全选语义一致）
    selection.value = selection.value.filter(
      (r) => !displayData.value.some((row) => isSameRow(r, row))
    )
  } else {
    // 选中全部可选行
    const set = new Set(selection.value)
    displayData.value.forEach((row, i) => {
      const col = columns.value.find((c) => c.type === 'selection')
      if ((!col?.selectable || col.selectable(row, i)) && !isSelected(row)) set.add(row)
    })
    selection.value = [...set]
  }
  emit('select-all', selection.value)
  emitSelectionChange(selection.value)
}

function clearSelection() {
  selection.value = []
  emitSelectionChange(selection.value)
}

// ─── 当前行 ───
const currentRow = shallowRef(null)

function isCurrentRow(row) {
  return currentRow.value != null && row != null && toRaw(currentRow.value) === toRaw(row)
}

function handleRowClick(row, index, e) {
  if (props.highlightCurrentRow) {
    const prev = currentRow.value
    currentRow.value = row
    if (!isCurrentRow(prev)) emit('current-change', row, prev)
  }
  emit('row-click', row, index, e)
}

/** 实例方法：setCurrentRow(row) */
function setCurrentRow(row) {
  const prev = currentRow.value
  currentRow.value = row
  if (prev !== row && (prev == null || row == null || toRaw(prev) !== toRaw(row))) emit('current-change', row, prev)
}

// ─── 最终渲染数据 ───
// ─── 树形数据：children 字段扁平化渲染（level 缩进 + 展开箭头） ───
const treeChildrenField = computed(() => props.treeProps?.children ?? 'children')
const expandedTreeKeys = ref(new Set())
// 非响应式查找表：在 displayData 计算时同步填充，模板随后读取，避免在 computed 内写 ref 触发额外副作用
const treeLevelMap = new Map()
const treeNodeKeyMap = new Map()
let treeInitDone = false

const displayData = computed(() => {
  const field = treeChildrenField.value
  const list = filteredData.value
  const hasTree = list.some((r) => Array.isArray(r?.[field]) && r[field].length > 0)
  treeLevelMap.clear()
  treeNodeKeyMap.clear()
  if (!hasTree) return list

  const nextExpanded = new Set(expandedTreeKeys.value)
  const out = []
  const expandInit = props.defaultExpandAll && !treeInitDone
  const walk = (rows, base, level) => rows.forEach((r, i) => {
    // 有 rowKey 时用业务 key 作为展开键，排序/筛选导致行序变化也不串展开状态
    const key = props.rowKey ? String(rowKeyOf(r)) : `${base}${i}`
    treeNodeKeyMap.set(r, key)
    treeLevelMap.set(r, level)
    out.push(r)
    const kids = Array.isArray(r?.[field]) ? r[field] : []
    if (kids.length) {
      if (expandInit) nextExpanded.add(key)
      if (nextExpanded.has(key)) walk(kids, `${base}${i}-`, level + 1)
    }
  })
  walk(list, '', 0)
  if (expandInit) expandedTreeKeys.value = nextExpanded
  treeInitDone = true
  return out
})

// ─── 行级键盘导航：roving tabindex，↑↓/Home/End 移动焦点，Enter/Space 等价点击 ───
// （置于 displayData 声明之后：watch source 立即求值，不能落在其 TDZ 前）
const keyboardRowIndex = ref(0)

watch(
  () => displayData.value.length,
  (n) => {
    if (keyboardRowIndex.value > n - 1) keyboardRowIndex.value = 0
  }
)

function focusRowByIndex(index) {
  keyboardRowIndex.value = index
  // 虚拟模式：目标行可能不在窗口内，先把滚动位置对齐到目标行
  if (props.virtual && bodyWrapperRef.value) {
    const el = bodyWrapperRef.value
    const top = index * props.rowHeight
    const viewH = el.clientHeight || bodyViewportH.value
    if (viewH > 0) {
      if (top < el.scrollTop) el.scrollTop = top
      else if (top + props.rowHeight > el.scrollTop + viewH) el.scrollTop = top + props.rowHeight - viewH
    }
  }
  nextTick(() => {
    rootRef.value?.querySelector(`tr[data-row-index="${index}"]`)?.focus?.()
  })
}

function handleRowKeydown(row, index, e) {
  if (e.isComposing || e.keyCode === 229) return
  // 行内 input / button / checkbox 上的按键交给子控件处理（如编辑框输入空格）
  if (e.target !== e.currentTarget) return
  const total = displayData.value.length
  let target = null
  if (e.key === 'ArrowDown') target = Math.min(index + 1, total - 1)
  else if (e.key === 'ArrowUp') target = Math.max(index - 1, 0)
  else if (e.key === 'Home') target = total ? 0 : null
  else if (e.key === 'End') target = total ? total - 1 : null
  else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    handleRowClick(row, index, e)
    return
  } else {
    return
  }
  if (target === null || target === index) return
  e.preventDefault()
  focusRowByIndex(target)
}

const treeKeyOf = (row) => treeNodeKeyMap.get(row)
const rowLevel = (row) => treeLevelMap.get(row) ?? 0
const rowHasChildren = (row) => {
  const kids = row?.[treeChildrenField.value]
  return Array.isArray(kids) && kids.length > 0
}
const rowExpanded = (row) => expandedTreeKeys.value.has(treeKeyOf(row))
/** 树形展开 key 集合：把内部路径 key 还原为业务行 key（未设 rowKey 时为行引用，未命中保留路径 key） */
function treeExpandedKeysOf(set) {
  const rowByPath = new Map()
  for (const [row, path] of treeNodeKeyMap.entries()) rowByPath.set(path, row)
  return [...set].map((path) => {
    const row = rowByPath.get(path)
    return row === undefined ? path : expandKeyOf(row)
  })
}

function toggleTreeExpand(row) {
  const key = treeKeyOf(row)
  const set = new Set(expandedTreeKeys.value)
  const willExpand = !set.has(key)
  set.has(key) ? set.delete(key) : set.add(key)
  expandedTreeKeys.value = set
  // 统一载荷：(expandedKeys, row, expanded)
  emit('expand-change', treeExpandedKeysOf(set), row, willExpand)
}
const indentStyle = (level) => ({ width: `${level * 18}px`, display: 'inline-block' })

// ─── 虚拟滚动（占位行方案：单一 table 结构 / colgroup / sticky 列全保留） ───
const bodyWrapperRef = ref(null)
const bodyScrollTop = ref(0)
const bodyViewportH = ref(0)

const VIRTUAL_BUFFER = 5

const virtualRange = computed(() => {
  const total = displayData.value.length
  if (!props.virtual || !bodyViewportH.value) return { start: 0, end: total - 1 }
  let start = Math.floor(bodyScrollTop.value / props.rowHeight) - VIRTUAL_BUFFER
  start = Math.max(0, start)
  const visible = Math.ceil(bodyViewportH.value / props.rowHeight)
  let end = start + visible + VIRTUAL_BUFFER * 2
  if (end > total - 1) end = total - 1
  return { start, end }
})

const virtualRows = computed(() => {
  const list = displayData.value
  if (!props.virtual) return list.map((row, index) => ({ row, index }))
  const { start, end } = virtualRange.value
  const out = []
  for (let i = start; i <= end; i++) out.push({ row: list[i], index: i })
  return out
})

const spacerTop = computed(() =>
  props.virtual ? virtualRange.value.start * props.rowHeight : 0
)

const spacerBottom = computed(() => {
  if (!props.virtual) return 0
  return Math.max(0, (displayData.value.length - 1 - virtualRange.value.end) * props.rowHeight)
})

function measureViewport() {
  const el = bodyWrapperRef.value
  if (el) bodyViewportH.value = el.clientHeight
}

const RO = typeof ResizeObserver !== 'undefined' ? ResizeObserver : null
let bodyRo = null

onMounted(() => {
  measureViewport()
  if (props.virtual && props.height === undefined && props.maxHeight === undefined) {
    console.warn('[EbTable] virtual 需要设置 height 或 maxHeight 才能形成滚动视口')
  }
  if (RO && bodyWrapperRef.value) {
    bodyRo = new RO(() => measureViewport())
    bodyRo.observe(bodyWrapperRef.value)
  }
})

onBeforeUnmount(() => {
  bodyRo?.disconnect()
  bodyRo = null
})

watch(
  () => [props.height, props.maxHeight, props.virtual],
  () => nextTick(measureViewport)
)

// ─── 行内编辑 ───
/** 当前编辑单元格 { index, prop }；同一时刻至多一个 */
const editingCell = ref(null)
const editDraft = ref('')

const isEditing = (index, col) =>
  editingCell.value?.index === index && editingCell.value?.prop === col.prop

function startEdit(index, col) {
  if (editingCell.value) commitEdit(editingCell.value.index, editingCell.value.col)
  const row = displayData.value[index]
  if (!row) return
  editingCell.value = { index, prop: col.prop, row, col }
  editDraft.value = row?.[col.prop] ?? ''
  nextTick(() => {
    rootRef.value?.querySelector('.eb-table__edit-input')?.focus?.()
  })
}

function commitEdit(index, col) {
  if (!editingCell.value) return
  const session = editingCell.value
  const row = session.row ?? displayData.value[index]
  const prop = session.prop ?? col.prop
  const oldValue = row?.[prop]
  const value = editDraft.value
  editingCell.value = null
  editDraft.value = ''
  if (row == null || String(oldValue ?? '') === String(value)) return
  try {
    row[prop] = value
  } catch {
    // 冻结行不原地改值，仍通过 cell-change 交由受控方更新
  }
  emit('cell-change', { row, prop, value, oldValue, $index: index })
}

function cancelEdit() {
  editingCell.value = null
  editDraft.value = ''
}

// ─── 滚动同步 ───
const headerWrapperRef = ref(null)

function onBodyScroll(e) {
  bodyScrollTop.value = e.target.scrollTop
  // scroll-x 模式：表体横向滚动时表头同步偏移（header-wrapper overflow:hidden，仅程序化偏移）
  if (hasScrollX.value && headerWrapperRef.value) {
    headerWrapperRef.value.scrollLeft = e.target.scrollLeft
  }
  // 无布局环境（SSR/测试）首次滚动时补测视口高度
  measureViewport()
}

defineExpose({
  sort,
  clearSort,
  toggleRowSelection,
  toggleAllSelection,
  clearSelection,
  clearFilter,
  toggleRowExpansion,
  setCurrentRow,
  /** 扩展：当前选中 */
  getSelection: () => selection.value,
  ref: rootRef,
})
</script>

<style src="./style.css"></style>
