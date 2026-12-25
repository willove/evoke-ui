<script setup lang="ts">
defineOptions({ name: 'EbProvenance' })
import { useConfig } from '../../composables/config'
import './style.css'

withDefaults(
  defineProps<{
    label?: string
    value: string | number
    unit?: string
    denominator?: string
    delta?: string
    deltaTone?: 'up' | 'down' | 'flat'
    /** 反向指标（缺口、成本、故障率）：下降代表变好 */
    invertDelta?: boolean
    asOf?: string
    caveat?: string
    /** 估计/暂态值标记：会在数值旁给「暂估值」标签 */
    provisional?: boolean
  }>(),
  {
    label: undefined,
    unit: undefined,
    denominator: undefined,
    delta: undefined,
    deltaTone: 'flat',
    invertDelta: false,
    asOf: undefined,
    caveat: undefined,
    provisional: false,
  },
)

const { t } = useConfig()

function isGoodTone(tone: 'up' | 'down' | 'flat', invert?: boolean): string {
  if (tone === 'flat') return 'flat'
  const positive = invert ? tone === 'down' : tone === 'up'
  return positive ? 'good' : 'bad'
}
</script>

<template>
  <section class="eb-provenance" :data-provisional="provisional || undefined">
    <div v-if="label || $slots.label" class="eb-provenance__label">
      <slot name="label">{{ label }}</slot>
    </div>
    <div class="eb-provenance__main">
      <div class="eb-provenance__figure">
        <span class="eb-provenance__value eb-numeric">{{ value }}</span>
        <span v-if="unit" class="eb-provenance__unit">{{ unit }}</span>
        <span v-if="provisional" class="eb-provenance__tag">暂估值</span>
      </div>
      <div v-if="$slots.default || delta" class="eb-provenance__aside">
        <slot>
          <span v-if="delta" class="eb-provenance__delta eb-numeric" :data-tone="isGoodTone(deltaTone, invertDelta)">
            {{ delta }}
          </span>
        </slot>
      </div>
    </div>
    <div v-if="denominator || asOf || $slots.meta" class="eb-provenance__meta">
      <span v-if="denominator" class="eb-provenance__denominator">{{ denominator }}</span>
      <span v-if="denominator && (asOf || $slots.meta)" class="eb-provenance__sep" aria-hidden="true">·</span>
      <span v-if="$slots.meta"><slot name="meta" /></span>
      <span v-else-if="asOf">{{ t('provenance.updatedPrefix') }} {{ asOf }}</span>
    </div>
    <div v-if="caveat || $slots.caveat" class="eb-provenance__caveat" role="note">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M8 2.5 14.5 13.5H1.5L8 2.5Z" stroke-linejoin="round" />
        <path d="M8 6.5v3.5M8 11.6v.2" stroke-linecap="round" />
      </svg>
      <span><slot name="caveat">{{ caveat }}</slot></span>
    </div>
  </section>
</template>
