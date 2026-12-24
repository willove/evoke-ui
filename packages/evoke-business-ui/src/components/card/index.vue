<template>
  <div class="eb-card" :class="[`is-${shadow}-shadow`, { 'is-hoverable': hoverable, 'is-glass': glass === true, 'no-glass': glass === false }]" :style="glassVars">
    <div v-if="$slots.header || header || title || description || $slots.title || $slots.description" class="eb-card__header">
      <slot name="header">
        <template v-if="header">{{ header }}</template>
        <template v-else>
          <component v-if="title || $slots.title" :is="titleTag" class="eb-card__title">
            <slot name="title">{{ title }}</slot>
          </component>
          <div v-if="description || $slots.description" class="eb-card__description">
            <slot name="description">{{ description }}</slot>
          </div>
        </template>
      </slot>
    </div>
    <div class="eb-card__body" :style="bodyStyleNormalized">
      <slot />
    </div>
    <div v-if="$slots.footer" class="eb-card__footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup>
/**
 * EbCard — 卡片
 * Props：header / shadow（默认 never）/ bodyStyle；悬浮反馈可经 hoverable 关闭；磨砂可经 glass / blur 调节
 */
import { computed } from 'vue'

import { useGlassVars } from '../../composables/useGlassVars'
const props = defineProps({
  /** 磨砂玻璃质感：true 强制开 / false 强制关 / 缺省跟随全局（EbConfigProvider 的 glass） */
  glass: { type: Boolean, default: undefined },
  /** 磨砂模糊半径（px）：内联覆盖 --eb-glass-blur 令牌，仅磨砂生效时应用；缺省跟随令牌（14px） */
  blur: { type: [Number, String], default: undefined },
  /** 磨砂饱和度（倍数），内联覆盖 --eb-glass-saturate；缺省跟随令牌 */
  saturate: { type: [Number, String], default: undefined },
  /** 磨砂底色浓度（%），内联覆盖 --eb-glass-bg；缺省跟随令牌 */
  tint: { type: [Number, String], default: undefined },
  header: { type: String, default: '' },
  /** 标题（使用默认 header 结构时渲染；传入 header prop 或 #header 插槽则整体接管头部） */
  title: { type: String, default: '' },
  /** 标题下方的弱化说明文字（mt-1 紧跟标题） */
  description: { type: String, default: '' },
  /** 默认标题标签（默认 div 不强制插入标题层级，可传 h2/h3） */
  titleTag: { type: String, default: 'div' },
  shadow: {
    type: String,
    default: 'never',
    validator: (v) => ['always', 'hover', 'never'].includes(v),
  },
  bodyStyle: { type: [Object, String], default: () => ({}) },
  /** 悬浮时是否应用交互反馈（边框微深 + 阴影）；false 时完全静态 */
  hoverable: { type: Boolean, default: true },
})

// bodyStyle 支持对象与字符串两种入参
const bodyStyleNormalized = computed(() =>
  typeof props.bodyStyle === 'string' ? props.bodyStyle : props.bodyStyle ?? {},
)

const glassVars = useGlassVars(props)
</script>

<style src="./style.css"></style>
