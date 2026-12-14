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

    <div class="eb-workspace__body" :class="{ 'is-inspected': isInspectorOpen }">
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
        :model-value="isInspectorOpen"
        docked
        :title="inspectorTitle"
        :subtitle="inspectorSubtitle"
        :modal="inspectorModal"
        :modal-blur="inspectorModalBlur"
        @update:model-value="setInspectorOpen"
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
 * EbDataWorkspace — 数据任务工作区
 * 页头 → 挂件区 → 视图切换 → 主内容 → Inspector 的任务页骨架。
 * 只负责结构、披露与状态，不拥有业务数据；Inspector 桌面端浮在右侧，不占内容宽度。
 */
import { computed, ref, watch, useSlots } from 'vue'
import { hasSlotContent } from '../../utils/slots'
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
  /**
   * 上下文面板开合（支持 v-model:inspector-open）。
   *
   * 不传即非受控：内部持有状态，用 openInspector() / closeInspector() 或点击关闭来改。
   * 传了就受控：面板开合完全听这个值，内部方法只发 update:inspector-open 事件。
   *
   * 注意它表示「要不要打开」，不等于「此刻是否看得见」——面板没有实际内容时不会显示
   * （见 EbInspector），所以空数据不会留下一块空白壳。
   */
  inspectorOpen: { type: Boolean, default: undefined },
  /** Inspector 是否带遮罩（默认开，与 Drawer 同义）；需要开着面板继续点别的行时传 false */
  inspectorModal: { type: Boolean, default: true },
  /** Inspector 遮罩形态：false 纯色；true 走默认强度（令牌 --eb-mask-blur，2px）；数字或 '8px' 指定强度 */
  inspectorModalBlur: { type: [Boolean, Number, String], default: true },
  selectionCount: { type: Number, default: 0 },
})

const emit = defineEmits([
  'retry',
  'clear-selection',
  'inspector-close',
  'update:inspector-open',
])

const slots = useSlots()

const hasAside = () => hasSlotContent(slots.aside)
const hasActions = () => hasSlotContent(slots.actions)
const hasWidgets = () => hasSlotContent(slots.widgets)
const hasViews = () => hasSlotContent(slots.views)
const hasViewsActions = () => hasSlotContent(slots['views-actions'])
const hasFilters = () => hasSlotContent(slots.filters)
const hasFiltersActions = () => hasSlotContent(slots['filters-actions'])

const hasHeader = computed(
  () => Boolean(props.title || props.description || hasAside() || hasActions()),
)

/* 面板打开时主体带 is-inspected。它只是一个状态标记，不参与布局：
   面板是浮层，打开与关闭都不改变内容宽度，也不重排挂件与主内容 */
const internalInspectorOpen = ref(false)

/** 受控优先：传了 inspectorOpen 就完全听外部，否则用内部状态（默认，行为不变） */
const isInspectorOpen = computed(() =>
  props.inspectorOpen === undefined ? internalInspectorOpen.value : props.inspectorOpen,
)

/**
 * 唯一的写入口：内部状态与事件一起更新。
 * 受控模式下内部 ref 仍记一份，这样外部一旦不再传值（切回非受控），
 * 面板停在最后一次操作的位置，而不是回到 false。
 */
function setInspectorOpen(open) {
  if (internalInspectorOpen.value !== open) internalInspectorOpen.value = open
  emit('update:inspector-open', open)
}

/* 受控初值也要记进内部，否则「受控 → 不再传值」会掉回 false，而不是停在原处 */
watch(
  () => props.inspectorOpen,
  (open) => {
    if (open !== undefined && internalInspectorOpen.value !== open) {
      internalInspectorOpen.value = open
    }
  },
  { immediate: true },
)

function openInspector() {
  if (props.state !== 'default') return
  setInspectorOpen(true)
}

function closeInspector() {
  if (!isInspectorOpen.value) return
  setInspectorOpen(false)
}

watch(
  () => props.state,
  (state) => {
    if (state !== 'default') closeInspector()
  },
)

defineExpose({ openInspector, closeInspector, inspectorOpen: isInspectorOpen })
</script>

<style src="./style.css"></style>
