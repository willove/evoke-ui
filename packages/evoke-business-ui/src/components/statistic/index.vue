<template>
  <div class="eb-statistic" :style="valueStyle">
    <div v-if="$slots.title || title" class="eb-statistic__title">
      <slot name="title">{{ title }}</slot>
    </div>
    <div class="eb-statistic__content">
      <span v-if="$slots.prefix || prefix" class="eb-statistic__prefix">
        <slot name="prefix">{{ prefix }}</slot>
      </span>
      <span v-if="loading" class="eb-statistic__loading">
        <span class="eb-statistic__loading-dot" />
        <span class="eb-statistic__loading-dot" />
        <span class="eb-statistic__loading-dot" />
      </span>
      <span v-else :class="['eb-statistic__value', { 'is-flip': flip }]" :title="displayValue">
        <template v-if="flip">
          <span class="eb-statistic__digits">
            <span class="eb-statistic__sr">{{ displayValue }}</span>
            <span class="eb-statistic__machine" aria-hidden="true">
              <template v-for="t in digitTokens" :key="t.key">
                <span v-if="t.digit == null" class="eb-statistic__char">{{ t.char }}</span>
                <span v-else class="eb-statistic__cell">
                  <span
                    v-if="fading[t.key] && fading[t.key].from !== ''"
                    :key="'out-' + fading[t.key].seq"
                    class="eb-statistic__digit eb-statistic__digit--out"
                    :class="fading[t.key].dir > 0 ? 'is-up' : 'is-down'"
                  >{{ fading[t.key].from }}</span>
                  <span
                    :key="fading[t.key] ? 'in-' + fading[t.key].seq : 'stay'"
                    class="eb-statistic__digit"
                    :class="fading[t.key] ? ['eb-statistic__digit--in', fading[t.key].dir > 0 ? 'is-up' : 'is-down'] : null"
                  >{{ t.digit }}</span>
                </span>
              </template>
            </span>
          </span>
        </template>
        <template v-else>{{ displayValue }}</template>
      </span>
      <span v-if="$slots.suffix || suffix" class="eb-statistic__suffix">
        <slot name="suffix">{{ suffix }}</slot>
      </span>
    </div>
  </div>
</template>

<script setup>
/**
 * EbStatistic — 统计数值
 * 数值格式化（千分位/精度）、前后缀、formatter 定制、loading 骨架；
 * flip 用于实时刷新场景：仅发生变化的数位按增减方向柔和淡入淡出，未变动的位原地静止。
 */
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { rollDirection, toDigitTokens } from '../../composables/useDigitRoll'

defineOptions({ name: 'EbStatistic' })

const props = defineProps({
  /** 数值；字符串原样展示（不格式化） */
  value: { type: [Number, String], default: 0 },
  /** 数值精度（小数位） */
  precision: { type: Number, default: undefined },
  /** 千分位分隔符；传 '' 关闭分组 */
  separator: { type: String, default: ',' },
  /** 前缀 */
  prefix: { type: String, default: '' },
  /** 后缀 */
  suffix: { type: String, default: '' },
  /** 标题 */
  title: { type: String, default: '' },
  /** 数值样式（字号/颜色等，级联到整块内容） */
  valueStyle: { type: Object, default: undefined },
  /** 自定义格式化 (value) => string；设置后 separator/precision 不生效 */
  formatter: { type: Function, default: undefined },
  /** 加载中（数值区渲染占位点） */
  loading: { type: Boolean, default: false },
  /** 数值变化时按位柔和淡入淡出 */
  flip: { type: Boolean, default: false },
})

const displayValue = computed(() => {
  if (props.formatter) return props.formatter(props.value)
  if (typeof props.value !== 'number' || Number.isNaN(props.value)) return String(props.value)

  let [int, decimal] = String(props.value).split('.')
  if (props.precision != null) {
    decimal = Number(props.value).toFixed(props.precision).split('.')[1]
  }
  if (props.separator) {
    int = int.replace(/\B(?=(\d{3})+(?!\d))/g, props.separator)
  }
  return decimal != null ? `${int}.${decimal}` : int
})

const digitTokens = ref(toDigitTokens(displayValue.value))
const fading = reactive({})
let fadeSeq = 0
let clearTimer = null

function clearFading() {
  for (const k of Object.keys(fading)) delete fading[k]
}

onBeforeUnmount(() => {
  if (clearTimer !== null) clearTimeout(clearTimer)
})

watch([displayValue, () => props.flip], ([text, on], old) => {
  const prevText = String(old?.[0] ?? '')
  const prevMap = new Map(
    digitTokens.value.filter((t) => t.digit != null).map((t) => [t.key, t.digit]),
  )
  const nextTokens = toDigitTokens(String(text))
  digitTokens.value = nextTokens

  if (clearTimer !== null) {
    clearTimeout(clearTimer)
    clearTimer = null
  }
  clearFading()
  if (!on || text === prevText) return

  const dir = rollDirection(prevText, String(text))
  let anyChanged = false
  for (const t of nextTokens) {
    if (t.digit == null) continue
    const prevDigit = prevMap.has(t.key) ? prevMap.get(t.key) : ''
    if (prevDigit === t.digit) continue
    fading[t.key] = { from: prevDigit, dir, seq: ++fadeSeq }
    anyChanged = true
  }
  if (anyChanged) {
    clearTimer = setTimeout(() => {
      clearTimer = null
      clearFading()
    }, 280)
  }
})
</script>

<style src="./style.css"></style>
