<template>
  <div class="eb-ng-board" :data-eb-ng-stack="stacked ? 'on' : undefined">
    <div
      class="eb-ng-board__track"
      :data-cols="columns.length"
      :style="{ '--eb-ng-board-cols': columns.length }"
      role="list"
    >
      <section
        v-for="(column, index) in columns"
        :key="column.key"
        class="eb-ng-board__column"
        role="listitem"
        :aria-label="column.label"
      >
        <header class="eb-ng-board__column-header">
          <slot name="column-header" :column="column" :index="index">
            <eb-icon
              v-if="column.icon"
              class="eb-ng-board__column-icon"
              :class="`is-${column.tone || 'neutral'}`"
              :name="column.icon"
              :size="16"
            />
            <h2 class="eb-ng-board__column-title">{{ column.label }}</h2>
            <span v-if="column.count !== undefined" class="eb-ng-board__column-count">{{ column.count }}</span>
            <button
              v-if="columnAction"
              class="eb-ng-board__column-more"
              type="button"
              :aria-label="`${column.label}列更多操作`"
              aria-haspopup="menu"
              @click="emit('column-action', column)"
            >
              <eb-icon name="more" :size="16" />
            </button>
          </slot>
        </header>
        <div class="eb-ng-board__column-body">
          <slot :column="column" :index="index" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
/**
 * EbBoard — NG 看板
 * 按列铺开的任务流：列头（图标 / 名称 / 计数 / 更多）+ 列体（使用方经作用域插槽放卡片）。
 * 只负责列结构、间距与窄容器下的横向滚动，不拥有数据与拖拽。
 */
import EbIcon from '../icon/index.vue'

defineProps({
  /** [{ key, label, icon, tone, count }]；tone 可选 neutral / primary / success / warning / danger */
  columns: { type: Array, required: true },
  /** 是否显示列级更多操作，点击触发 column-action */
  columnAction: { type: Boolean, default: true },
  /** 列内卡片带叠纸边；单张卡片可用自己的 stacked 覆盖 */
  stacked: { type: Boolean, default: false },
})

const emit = defineEmits(['column-action'])
</script>

<style src="./style.css"></style>
