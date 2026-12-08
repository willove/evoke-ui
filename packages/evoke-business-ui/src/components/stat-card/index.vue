<template>
  <div class="eb-stat-card">
    <div v-if="icon || $slots.icon" class="eb-stat-card__icon" :class="'eb-stat-card__icon--' + type">
      <slot name="icon">
        <eb-icon :name="icon" :size="20" />
      </slot>
    </div>
    <div class="eb-stat-card__info">
      <div class="eb-stat-card__label">
        <slot name="label">{{ label }}</slot>
      </div>
      <div class="eb-stat-card__value" :class="{ 'is-flip': isRollActive }">
        <slot name="value">
          <span class="eb-stat-card__value-inner">
            <template v-if="isRollActive">
              <span class="eb-stat-card__sr">{{ displayValue }}</span>
              <span class="eb-stat-card__machine" aria-hidden="true">
                <template v-for="t in digitTokens" :key="t.key">
                  <span v-if="t.digit == null" class="eb-stat-card__char">{{ t.char }}</span>
                  <span v-else class="eb-stat-card__cell">&#8203;<span
                    class="eb-stat-card__roll"
                    :class="{ 'is-instant': instant }"
                    :style="rollStyle(t)"
                  ><span v-for="n in ROLL_ROWS" :key="n" class="eb-stat-card__row">{{ (n - 1) % 10 }}</span></span></span>
                </template>
              </span>
            </template>
            <template v-else>{{ displayValue }}</template>
          </span>
          <span v-if="suffix" class="eb-stat-card__suffix">{{ suffix }}</span>
        </slot>
      </div>
      <div
        v-if="trend != null || $slots.trend"
        class="eb-stat-card__trend"
        :class="trend > 0 ? 'eb-stat-card__trend--up' : 'eb-stat-card__trend--down'"
      >
        <slot name="trend" :trend="trend">
          <eb-icon :name="trend > 0 ? 'top' : 'bottom'" :size="12" />
          {{ Math.abs(trend) }}%
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * EbStatCard — 指标卡
 * countUp 默认开启按位翻动：数值变更时仅变动的数位上下滚轮，未变动的位与符号保持静止；
 * 兼容千分位数字与格式化字符串（如 '8,641'、'¥12,300'），纯文本（无数字位）原样静态展示。
 */
import { computed } from 'vue'
import EbIcon from '../icon/index.vue'
import { useDigitRoll } from '../../composables/useDigitRoll'

defineOptions({ name: 'EbStatCard' })

const props = defineProps({
  label: { type: String, default: '' },
  value: { type: [String, Number], default: undefined },
  icon: { type: String, default: '' },
  type: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'success', 'warning', 'danger', 'info'].includes(v),
  },
  trend: { type: Number, default: undefined },
  /** 数值变化时按位翻动（开启时数字默认带千分位格式，字符串原样展示并按位翻动其中的数字） */
  countUp: { type: Boolean, default: true },
  /** 翻动过渡时长（ms） */
  countDuration: { type: Number, default: 360 },
  suffix: { type: String, default: '' },
})

const displayValue = computed(() => {
  const v = props.value
  if (v == null) return '0'
  if (typeof v === 'number' && !Number.isNaN(v)) {
    return props.countUp ? v.toLocaleString() : String(v)
  }
  return String(v)
})

const hasDigit = computed(() => /\d/.test(displayValue.value))
const isRollActive = computed(() => props.countUp && hasDigit.value)

const { digitTokens, instant, rollStyle, ROLL_ROWS } = useDigitRoll(displayValue, {
  enabled: () => isRollActive.value,
  duration: () => props.countDuration,
  appear: () => props.countUp,
  lineVar: '--eb-stat-card-line',
})
</script>

<style src="./style.css"></style>
