<script setup lang="ts">
defineOptions({ name: 'EbGateAction' })

import { computed, useId } from 'vue'
import EbButton from '../button/index.vue'
import type { ComponentSize } from '../../composables/config'
import './style.css'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'default' | 'soft' | 'danger' | 'link'
    size?: ComponentSize
    nativeType?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
    pill?: boolean
    /** 禁用/门控时的解锁条件（同排可见，并自动接 aria-describedby 与 data-disabled-reason） */
    disabledReason?: string
  }>(),
  {
    variant: 'primary',
    size: undefined,
    nativeType: 'button',
    disabled: false,
    loading: false,
    pill: false,
    disabledReason: undefined,
  },
)

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const reasonId = `eb-gate-reason-${useId()}`
const hasReason = computed(() => props.disabled && Boolean(props.disabledReason))
</script>

<template>
  <div class="eb-gate-action" :data-disabled-reason="hasReason ? props.disabledReason : undefined">
    <EbButton
      :variant="props.variant"
      :size="props.size"
      :native-type="props.nativeType"
      :disabled="props.disabled"
      :loading="props.loading"
      :pill="props.pill"
      :aria-describedby="hasReason ? reasonId : undefined"
      @click="(e) => emit('click', e)"
    >
      <template v-if="$slots.icon" #icon><slot name="icon" /></template>
      <slot />
    </EbButton>
    <span v-if="hasReason" :id="reasonId" class="eb-gate-action__reason" role="note">
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
        <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
      </svg>
      <span><slot name="reason">{{ props.disabledReason }}</slot></span>
    </span>
  </div>
</template>
