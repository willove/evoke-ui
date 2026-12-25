<script setup lang="ts">
defineOptions({ name: 'EbCompositionBar' })
import { computed, useId } from 'vue'
import './style.css'

export interface CompositionSegment {
  key: string
  label: string
  value: number
  tone: 'positive' | 'warning' | 'negative' | 'unknown'
}

const props = withDefaults(
  defineProps<{
    segments?: CompositionSegment[]
    total?: number
    showLegend?: boolean
    showValues?: boolean
    height?: string
  }>(),
  {
    segments: () => [],
    total: undefined,
    showLegend: true,
    showValues: true,
    height: '18px',
  },
)

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const patternId = `eb-hatch-${uid}`

const computedTotal = computed(() => props.total ?? props.segments.reduce((sum, s) => sum + Math.max(0, s.value), 0))

const items = computed(() =>
  props.segments.map((segment) => {
    const pct = computedTotal.value > 0 ? (Math.max(0, segment.value) / computedTotal.value) * 100 : 0
    return {
      ...segment,
      pct,
      displayPct: `${Math.round(pct)}%`,
    }
  }),
)

const summary = computed(() => items.value.map((i) => `${i.label} ${i.displayPct}`).join('，'))
</script>

<template>
  <div class="eb-composition">
    <svg class="eb-sr-only" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <pattern :id="patternId" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" style="fill: var(--eb-unknown-soft)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke-width="1.6" style="stroke: var(--eb-unknown-hatch)" />
        </pattern>
      </defs>
    </svg>

    <div
      class="eb-composition__track"
      role="img"
      :aria-label="summary"
      :style="{ height: height }"
    >
      <span
        v-for="(item, index) in items"
        :key="item.key"
        class="eb-composition__segment"
        :data-segment-tone="item.tone"
        :class="{ 'is-unknown': item.tone === 'unknown', 'has-divider': index < items.length - 1 && item.pct > 0 }"
        :style="{ width: `${item.pct}%` }"
      >
        <svg v-if="item.tone === 'unknown'" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
          <rect width="100%" height="100%" :fill="`url(#${patternId})`" />
        </svg>
      </span>
    </div>

    <ul v-if="showLegend" class="eb-composition__legend">
      <li v-for="item in items" :key="item.key" class="eb-composition__legend-item" :data-tone="item.tone">
        <span class="eb-composition__swatch" :class="{ 'is-hatch': item.tone === 'unknown' }" aria-hidden="true">
          <svg v-if="item.tone === 'unknown'" width="100%" height="100%" aria-hidden="true">
            <rect width="100%" height="100%" :fill="`url(#${patternId})`" />
          </svg>
        </span>
        <span class="eb-composition__legend-label">{{ item.label }}</span>
        <span v-if="showValues" class="eb-composition__legend-value eb-numeric">{{ item.displayPct }}</span>
      </li>
    </ul>
  </div>
</template>
