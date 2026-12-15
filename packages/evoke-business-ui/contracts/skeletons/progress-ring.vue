<!--
  骨架 · 进度环（progress-ring）
  主任务：看一个指标的完成百分比 → 看标签确认指标与口径。
  用法：复制到页面或挂件容器里；替换标 @fill 的百分比与标签。
  不要：进度环旁再放进度条重复表达；写死进度色；百分比超出 0–100。
-->
<template>
  <!-- recipe: progress-ring -->
  <eb-widget class="progress-ring" title="季度目标" icon="pie-chart" :aria-busy="state === 'loading'">
    <div v-if="state === 'default'" class="progress-ring__body" role="img" :aria-label="ariaLabel">
      <eb-progress type="circle" :percentage="percentage" :width="104" :stroke-width="10" />
      <div class="progress-ring__meta">
        <span class="progress-ring__label">{{ label }}</span>
        <span class="progress-ring__hint">目标完成度</span>
      </div>
    </div>
    <p v-else-if="state === 'loading'" class="progress-ring__state" role="status">正在加载进度…</p>
    <p v-else-if="state === 'error'" class="progress-ring__state" role="alert">进度加载失败，请稍后重试。</p>
    <p v-else class="progress-ring__state">暂无进度数据</p>
  </eb-widget>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  state: { type: String, default: 'default' },
  // @fill 换成真实完成百分比（0–100）与指标名
  percentage: { type: Number, default: 72 },
  label: { type: String, default: '季度营收目标' },
})

const ariaLabel = computed(() => `${props.label}，已完成 ${Math.min(100, Math.max(0, props.percentage))}%`)
</script>

<style scoped>
.progress-ring__body {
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
  font-weight: 500;
}
.progress-ring__hint {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.progress-ring__state {
  margin: 0;
  padding: var(--eb-space-4) 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>
