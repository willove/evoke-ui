<template>
  <div
    :id="treeNodeDomId(node.key)"
    class="eb-tree-node"
    :class="{
      'is-expanded': isExpanded,
      'is-current': isCurrent,
      'is-keyboard-focus': isFocusTarget,
      'is-focusable': !node.disabled,
      'is-checked': !node.disabled && isChecked,
      'is-disabled': !!node.disabled,
    }"
    role="treeitem"
    tabindex="-1"
    :aria-level="node.level"
    :aria-expanded="node.expandable ? isExpanded : undefined"
    :aria-selected="isCurrent"
    :aria-disabled="node.disabled || undefined"
    :aria-checked="showCheckbox ? ariaChecked : undefined"
    :data-key="node.key"
    :data-state="node.expandable ? (isExpanded ? 'open' : 'closed') : undefined"
    :data-selected="isCurrent || undefined"
    @click.stop="handleClick"
    @contextmenu="handleContextmenu"
  >
    <div
      class="eb-tree-node__content"
      :class="{
        'is-drop-prev': dropType === 'prev',
        'is-drop-next': dropType === 'next',
        'is-drop-inner': dropType === 'inner',
      }"
      :style="{
        paddingLeft: `${(node.level - 1) * indent}px`,
        '--eb-tree-node-indent': `${(node.level - 1) * indent}px`,
      }"
      :draggable="draggable && !node.disabled ? 'true' : undefined"
    >
      <span
        class="eb-tree-node__expand-icon"
        :class="{ 'is-leaf': node.isLeaf, expanded: !node.isLeaf && isExpanded }"
        aria-hidden="true"
        @click.stop="handleIconClick"
      >
        <eb-icon v-if="!node.isLeaf" name="caret-right" :size="12" />
      </span>
      <eb-checkbox
        v-if="showCheckbox"
        :model-value="isChecked"
        :indeterminate="isIndeterminate"
        :disabled="!!node.disabled"
        :aria-label="String(node.label ?? '')"
        class="eb-tree-node__checkbox"
        @click.stop
        @change="handleCheck"
      />
      <span v-if="isLoading" class="eb-tree-node__loading-icon is-loading" aria-hidden="true">
        <eb-icon name="loading" :size="14" class="is-loading" />
      </span>
      <span class="eb-tree-node__label">
        <slot :node="node" :data="node.raw">{{ node.label }}</slot>
      </span>
    </div>
    <div
      v-if="!flat && hasVisibleChildren"
      v-show="childrenVisible"
      class="eb-tree-node__children"
      role="group"
      @click.stop
    >
      <eb-tree-node
        v-for="item in visibleChildren"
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
        :filter-mode="filterMode"
        :draggable="draggable"
        :drag-state="dragState"
        :focus-key="focusKey"
        @toggle="$emit('toggle', $event)"
        @check="$emit('check', $event)"
        @node-click="$emit('node-click', $event)"
        @node-contextmenu="(e, n) => $emit('node-contextmenu', e, n)"
      >
        <template #default="{ node, data }">
          <slot :node="node" :data="data">{{ node.label }}</slot>
        </template>
      </eb-tree-node>
    </div>
  </div>
</template>

<script setup>
/**
 * EbTreeNode — 树节点（递归渲染）
 * 展开箭头 caret-right 旋转 / 复选级联状态由父级 Set 注入
 */
import { computed } from 'vue'
import EbTreeNode from './node.vue'
import EbCheckbox from '../checkbox/index.vue'
import EbIcon from '../icon/index.vue'
import { treeNodeDomId } from './tree-model'

defineOptions({ name: 'EbTreeNode' })

const props = defineProps({
  /** 内部节点模型 */
  node: { type: Object, required: true },
  /** 可见子树 [{ node, visibleChildren }] */
  visibleChildren: { type: Array, default: () => [] },
  expandedSet: { type: Object, required: true },
  checkedSet: { type: Object, required: true },
  halfSet: { type: Object, required: true },
  loadingSet: { type: Object, default: () => new Set() },
  showCheckbox: { type: Boolean, default: false },
  expandOnClickNode: { type: Boolean, default: true },
  checkOnClickNode: { type: Boolean, default: false },
  currentKey: { type: [String, Number], default: undefined },
  indent: { type: Number, default: 16 },
  filterMode: { type: Boolean, default: false },
  /** 开启拖拽（行上设 draggable，事件由 Tree 根节点委托） */
  draggable: { type: Boolean, default: false },
  /** 当前落点 { key, type } */
  dragState: { type: Object, default: null },
  /** 扁平模式：只渲染本行，子级由 Tree 的虚拟列表统一输出 */
  flat: { type: Boolean, default: false },
  /** 键盘游标所在节点 key */
  focusKey: { type: [String, Number], default: undefined },
})

const emit = defineEmits(['toggle', 'check', 'node-click', 'node-contextmenu'])

const isExpanded = computed(() => props.expandedSet.has(props.node.key))
const isChecked = computed(() => props.checkedSet.has(props.node.key))
const isIndeterminate = computed(() => props.halfSet.has(props.node.key))
const isLoading = computed(() => props.loadingSet.has(props.node.key))
const isCurrent = computed(() =>
  props.currentKey !== undefined && props.currentKey !== null && props.currentKey === props.node.key
)
const isFocusTarget = computed(() => props.focusKey !== undefined && props.focusKey !== null && props.focusKey === props.node.key)
const hasVisibleChildren = computed(() => props.visibleChildren.length > 0)
/** 过滤模式：命中的子树直接展开展示 */
const childrenVisible = computed(() => (props.filterMode ? true : isExpanded.value))
const ariaChecked = computed(() => {
  if (isIndeterminate.value) return 'mixed'
  return isChecked.value
})
/** 本节点的落点类型（prev / inner / next），非落点为空 */
const dropType = computed(() => {
  const s = props.dragState
  if (!s) return null
  return s.key === props.node.key ? s.type : null
})

function handleIconClick() {
  if (props.node.isLeaf) return
  emit('toggle', props.node)
}

function handleClick() {
  if (props.expandOnClickNode && !props.node.isLeaf) {
    emit('toggle', props.node)
  }
  if (props.checkOnClickNode && props.showCheckbox && !props.node.disabled) {
    emit('check', props.node)
  }
  emit('node-click', props.node)
}

function handleCheck() {
  if (props.node.disabled) return
  emit('check', props.node)
}

function handleContextmenu(e) {
  emit('node-contextmenu', e, props.node)
}
</script>
