<template>
  <div class="eb-tracker" role="img" :aria-label="ariaText">
    <div
      v-for="(row, i) in rows"
      :key="i"
      class="eb-tracker__bar"
      :class="`eb-tracker__bar--${statusType(row)}`"
      :title="barTitle(row)"
    />
  </div>
</template>

<script setup>
/**
 * EbTracker — 周期状态历史条（状态页 uptime 形态）
 * rows 自旧到新传入，每段一个周期的状态；颜色走语义令牌，悬浮 title 提示。
 */
import { computed } from 'vue'

const props = defineProps({
  /** [{ date: '12-01', status: 'up' | 'degraded' | 'down' | 'maintenance' | 'empty' }]，自旧到新 */
  rows: { type: Array, default: () => [] },
  /** 覆盖状态文案（key 同 status） */
  statusLabels: { type: Object, default: () => ({}) },
})

const DEFAULT_LABELS = {
  up: '正常',
  degraded: '降级',
  down: '故障',
  maintenance: '维护中',
  empty: '无数据',
}

const STATUS_FALLBACK = 'empty'

function statusType(row) {
  const s = row && row.status
  return DEFAULT_LABELS[s] ? s : STATUS_FALLBACK
}

function statusLabel(row) {
  const s = statusType(row)
  return props.statusLabels[s] || DEFAULT_LABELS[s]
}

function barTitle(row) {
  const d = row && (row.date || row.label)
  return d ? `${d} ${statusLabel(row)}` : statusLabel(row)
}

const ariaText = computed(() => {
  if (!props.rows.length) return '无状态数据'
  const counts = {}
  props.rows.forEach((row) => {
    const k = statusType(row)
    counts[k] = (counts[k] || 0) + 1
  })
  const detail = Object.entries(counts)
    .map(([k, n]) => `${n} 段${statusLabel({ status: k })}`)
    .join('、')
  return `状态历史 ${props.rows.length} 段：${detail}`
})
</script>

<style src="./style.css"></style>
