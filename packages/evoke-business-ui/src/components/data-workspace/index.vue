<template>
  <section
    class="eb-workspace"
    :aria-busy="state === 'loading'"
    :data-eb-stack="stacked ? 'on' : undefined"
  >
    <header v-if="hasHeader" class="eb-workspace__header">
      <div class="eb-workspace__heading">
        <h1 v-if="title" class="eb-workspace__title">{{ title }}</h1>
        <p v-if="description" class="eb-workspace__description">{{ description }}</p>
      </div>
      <div v-if="hasAside()" class="eb-workspace__aside">
        <slot name="aside" />
      </div>
      <div v-if="hasActions()" class="eb-workspace__actions">
        <slot name="actions" />
      </div>
    </header>

    <div
      v-if="hasWidgets()"
      class="eb-workspace__widgets"
      :class="{ 'is-expanded': widgetsExpanded }"
    >
      <slot name="widgets" />
    </div>

    <div v-if="hasViews() || hasViewsActions()" class="eb-workspace__toolbar">
      <div v-if="hasViews()" class="eb-workspace__views">
        <slot name="views" />
      </div>
      <div v-if="hasViewsActions()" class="eb-workspace__views-actions">
        <slot name="views-actions" />
      </div>
    </div>

    <div v-if="hasFilters() || hasFiltersActions()" class="eb-workspace__filters">
      <slot name="filters" />
      <div v-if="hasFiltersActions()" class="eb-workspace__filters-actions">
        <slot name="filters-actions" />
      </div>
    </div>

    <div class="eb-workspace__body" :class="{ 'is-inspected': inspectorOpen }">
      <div class="eb-workspace__main" :class="{ 'is-framed': framed }">
        <div v-if="selectionCount > 0" class="eb-workspace__selection" role="status">
          <span>已选择 {{ selectionCount }} 项</span>
          <div class="eb-workspace__selection-actions">
            <slot name="selection-actions" />
            <eb-button
              v-if="!$slots['selection-actions']"
              size="small"
              @click="emit('clear-selection')"
            >取消选择</eb-button>
          </div>
        </div>

        <div v-if="state === 'default'" class="eb-workspace__content">
          <slot />
        </div>
        <div v-else-if="state === 'loading'" class="eb-workspace__state" role="status">
          <slot name="loading">
            <eb-spin />
            <span>正在加载数据…</span>
          </slot>
        </div>
        <div v-else-if="state === 'empty'" class="eb-workspace__state">
          <slot name="empty">
            <eb-empty-state title="暂无数据" description="数据出现后会显示在这里。">
              <template #actions><slot name="empty-actions" /></template>
            </eb-empty-state>
          </slot>
        </div>
        <div v-else-if="state === 'error'" class="eb-workspace__state">
          <slot name="error">
            <eb-empty-state
              icon="alert"
              tone="danger"
              title="加载失败"
              description="请检查网络后重试，当前筛选条件已保留。"
            >
              <template #actions>
                <eb-button type="primary" @click="emit('retry')">重新加载</eb-button>
              </template>
            </eb-empty-state>
          </slot>
        </div>
      </div>

      <eb-inspector
        v-if="$slots.inspector"
        v-model="inspectorOpen"
        docked
        :title="inspectorTitle"
        :subtitle="inspectorSubtitle"
        @close="emit('inspector-close')"
      >
        <template v-if="$slots['inspector-header']" #header>
          <slot name="inspector-header" :close="closeInspector" />
        </template>
        <slot name="inspector" :close="closeInspector" />
        <template v-if="$slots['inspector-footer']" #footer>
          <slot name="inspector-footer" :close="closeInspector" />
        </template>
      </eb-inspector>
    </div>
  </section>
</template>

<script setup>
/**
 * EbDataWorkspace — NG 数据任务工作区
 * 页头 → 挂件区 → 视图切换 → 主内容 → Inspector 的任务页骨架。
 * 只负责结构、披露与状态，不拥有业务数据；Inspector 桌面端停靠右侧，内容整体让位。
 */
import { Comment, Fragment, Text, computed, ref, watch, useSlots } from 'vue'
import EbButton from '../button/index.vue'
import EbEmptyState from '../empty-state/index.vue'
import EbInspector from '../inspector/index.vue'
import EbSpin from '../spin/index.vue'

const props = defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  state: {
    type: String,
    default: 'default',
    validator: (value) => ['default', 'loading', 'empty', 'error'].includes(value),
  },
  /** 主内容是否包一层卡片边框（表格类内容需要，看板 / 列表直接落在页面上） */
  framed: { type: Boolean, default: false },
  /** 挂件区改为单列：有挂件放大时开启 */
  widgetsExpanded: { type: Boolean, default: false },
  /** 挂件与看板卡片带叠纸边；单个挂件或卡片可用自己的 stacked 覆盖 */
  stacked: { type: Boolean, default: false },
  inspectorTitle: { type: String, default: '' },
  inspectorSubtitle: { type: String, default: '' },
  selectionCount: { type: Number, default: 0 },
})

const emit = defineEmits(['retry', 'clear-selection', 'inspector-close'])

const slots = useSlots()

/**
 * 插槽里是否真的有内容。
 *
 * `$slots.x` 只说明「插槽被声明过」。业务侧常写成
 *   <template v-if="cond" #widgets>…</template>
 * 条件为假时插槽仍然存在、内容为空，容器却照常渲染并吃下自己的 margin-bottom，
 * 于是页面多出一整块空白——商品与库存模块没有挂件，却留出了挂件区的间距。
 * 这里按实际 VNode 判断：注释节点、空白文本、空 Fragment 都不算内容。
 */
function slotHasContent(slot) {
  if (!slot) return false
  const has = (nodes) =>
    Array.isArray(nodes) &&
    nodes.some((node) => {
      if (node == null) return false
      if (typeof node === 'string') return node.trim() !== ''
      if (node.type === Comment) return false
      if (node.type === Text) return String(node.children ?? '').trim() !== ''
      if (node.type === Fragment) return has(node.children)
      return true
    })
  return has(slot())
}

const hasAside = () => slotHasContent(slots.aside)
const hasActions = () => slotHasContent(slots.actions)
const hasWidgets = () => slotHasContent(slots.widgets)
const hasViews = () => slotHasContent(slots.views)
const hasViewsActions = () => slotHasContent(slots['views-actions'])
const hasFilters = () => slotHasContent(slots.filters)
const hasFiltersActions = () => slotHasContent(slots['filters-actions'])

const hasHeader = computed(
  () => Boolean(props.title || props.description || hasAside() || hasActions()),
)

/* 面板打开时主体带 is-inspected。它只是一个状态标记，不参与布局：
   面板是浮层，打开与关闭都不改变内容宽度，也不重排挂件与主内容 */
const inspectorOpen = ref(false)

function openInspector() {
  if (props.state !== 'default') return
  inspectorOpen.value = true
}

function closeInspector() {
  inspectorOpen.value = false
}

watch(
  () => props.state,
  (state) => {
    if (state !== 'default') closeInspector()
  },
)

defineExpose({ openInspector, closeInspector, inspectorOpen })
</script>

<style src="./style.css"></style>
