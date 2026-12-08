<template>
  <section
    class="eb-ng-workspace"
    :aria-busy="state === 'loading'"
    :data-eb-ng-stack="stacked ? 'on' : undefined"
  >
    <header v-if="hasHeader" class="eb-ng-workspace__header">
      <div class="eb-ng-workspace__heading">
        <h1 v-if="title" class="eb-ng-workspace__title">{{ title }}</h1>
        <p v-if="description" class="eb-ng-workspace__description">{{ description }}</p>
      </div>
      <div v-if="$slots.aside" class="eb-ng-workspace__aside">
        <slot name="aside" />
      </div>
      <div v-if="$slots.actions" class="eb-ng-workspace__actions">
        <slot name="actions" />
      </div>
    </header>

    <div
      v-if="$slots.widgets"
      class="eb-ng-workspace__widgets"
      :class="{ 'is-expanded': widgetsExpanded }"
    >
      <slot name="widgets" />
    </div>

    <div v-if="$slots.views || $slots['views-actions']" class="eb-ng-workspace__toolbar">
      <div v-if="$slots.views" class="eb-ng-workspace__views">
        <slot name="views" />
      </div>
      <div v-if="$slots['views-actions']" class="eb-ng-workspace__views-actions">
        <slot name="views-actions" />
      </div>
    </div>

    <div v-if="$slots.filters" class="eb-ng-workspace__filters">
      <slot name="filters" />
    </div>

    <div class="eb-ng-workspace__body" :class="{ 'is-inspected': inspectorOpen }">
      <div class="eb-ng-workspace__main" :class="{ 'is-framed': framed }">
        <div v-if="selectionCount > 0" class="eb-ng-workspace__selection" role="status">
          <span>已选择 {{ selectionCount }} 项</span>
          <div class="eb-ng-workspace__selection-actions">
            <slot name="selection-actions" />
            <eb-button
              v-if="!$slots['selection-actions']"
              size="small"
              @click="emit('clear-selection')"
            >取消选择</eb-button>
          </div>
        </div>

        <div v-if="state === 'default'" class="eb-ng-workspace__content">
          <slot />
        </div>
        <div v-else-if="state === 'loading'" class="eb-ng-workspace__state" role="status">
          <slot name="loading">
            <eb-spin />
            <span>正在加载数据…</span>
          </slot>
        </div>
        <div v-else-if="state === 'empty'" class="eb-ng-workspace__state">
          <slot name="empty">
            <eb-empty-state title="暂无数据" description="数据出现后会显示在这里。">
              <template #actions><slot name="empty-actions" /></template>
            </eb-empty-state>
          </slot>
        </div>
        <div v-else-if="state === 'error'" class="eb-ng-workspace__state">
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
import { computed, ref, watch, useSlots } from 'vue'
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
const hasHeader = computed(
  () => Boolean(props.title || props.description || slots.aside || slots.actions),
)

/* 面板打开时主体带 is-inspected。是否让位由样式按断点决定：
   桌面宽度下面板停靠、内容让位；窄屏面板是抽屉，内容不动 */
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
