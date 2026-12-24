<!--
  骨架 · 进度环（progress-ring）
  主任务：看一个指标的完成百分比 → 看右侧口径与剩余进度确认差距。
  用法：复制到页面或挂件容器里；替换标 @fill 的卡头标题、百分比与指标口径标签。
  不要：进度环旁再放进度条重复表达；在正文重复「目标完成度」类套话；用 role=img 包住进度条导致读屏丢失 progressbar 语义。
-->
<template>
  <!-- recipe: progress-ring -->
  <eb-widget
    class="progress-ring"
    :title="title"
    icon="donut-chart"
    :state="state"
    loading-text="正在加载进度…"
    empty-text="暂无进度数据"
    error-text="进度加载失败，请稍后重试。"
    @retry="emit('retry')"
  >
    <div class="progress-ring__body">
      <!-- percentage 先 clamp，保证进度环 aria-valuenow、视觉比例与中心文字三者一致 -->
      <eb-progress
        type="circle"
        :percentage="clampedPercent"
        :width="88"
        :stroke-width="8"
        :aria-label="meterAriaLabel"
      >
        <template #text><span class="progress-ring__value">{{ clampedPercent }}%</span><span class="progress-ring__sub">已完成</span></template>
      </eb-progress>
      <div class="progress-ring__meta">
        <span class="progress-ring__label">{{ label }}</span>
        <span class="progress-ring__hint">{{ remainingHint }}</span>
      </div>
    </div>
  </eb-widget>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  state: { type: String, default: 'default' },
  // @fill 换成真实卡头标题、完成百分比（0–100，组件内也会兜底 clamp）与指标口径说明
  title: { type: String, default: '季度目标' },
  percent: { type: Number, default: 72 },
  label: { type: String, default: '季度营收目标' },
})

defineEmits(['retry'])

const clampedPercent = computed(() => {
  const value = Number(props.percent)
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value * 10) / 10))
})
const remainingPercent = computed(() => Math.max(0, Math.round((100 - clampedPercent.value) * 10) / 10))
const remainingHint = computed(() => (remainingPercent.value > 0 ? `剩余 ${remainingPercent.value}% 待达成` : '已达成全部目标'))
const meterAriaLabel = computed(() => `${props.label}，已完成 ${clampedPercent.value}%`)
</script>

<style scoped>
.progress-ring__body {
  flex: 1;
  display: flex;
  align-items: center;
  gap: var(--eb-space-4);
}
.progress-ring__meta {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
  min-width: 0;
}
.progress-ring__label {
  color: var(--eb-text);
  font-size: var(--eb-font-body);
  font-weight: var(--eb-font-weight-medium);
}
.progress-ring__hint {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.progress-ring__value {
  display: block;
  color: var(--eb-text);
  font-size: var(--eb-font-size-lg);
  font-weight: var(--eb-font-weight-semibold);
}
.progress-ring__sub {
  display: block;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-micro);
}
</style>
