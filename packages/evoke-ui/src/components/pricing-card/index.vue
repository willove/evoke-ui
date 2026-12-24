<template>
  <div :class="['ev-pricing-card', { 'is-featured': featured, 'is-glass': glass === true, 'no-glass': glass === false }]" :style="glassVars">
    <span v-if="badge" class="ev-pricing-card__badge">
      <slot name="badge">{{ badge }}</slot>
    </span>

    <component :is="titleTag" class="ev-pricing-card__title">
      <slot name="title">{{ title }}</slot>
    </component>
    <p v-if="description || $slots.description" class="ev-pricing-card__description">
      <slot name="description">{{ description }}</slot>
    </p>

    <div v-if="price" class="ev-pricing-card__price-row">
      <span class="ev-pricing-card__price">
        <slot name="price">{{ price }}</slot>
      </span>
      <del v-if="originalPrice" class="ev-pricing-card__original">{{ originalPrice }}</del>
    </div>
    <div v-if="offerNote || $slots.note" class="ev-pricing-card__note">
      <slot name="note">{{ offerNote }}</slot>
    </div>

    <ul v-if="features.length || $slots.features" class="ev-pricing-card__features">
      <slot name="features">
        <li v-for="item in features" :key="item" class="ev-pricing-card__feature">
          <EvIcon name="check" :size="16" class="ev-pricing-card__check" />
          <span>{{ item }}</span>
        </li>
      </slot>
    </ul>

    <div v-if="actionText || $slots.action || $slots.footer" class="ev-pricing-card__footer">
      <slot name="action">
        <EvButton
          v-if="actionText"
          :variant="featured ? 'primary' : 'dark'"
          :href="actionHref"
          :target="actionTarget"
          :rel="actionRel"
          block
          :pill="pill"
          @click="emit('action')"
        >
          {{ actionText }}
        </EvButton>
      </slot>
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup>
/**
 * EvPricingCard — 定价卡（launchos 定价区语言）
 * featured 深色主推卡 + lime 徽章 + 划线原价 + 橙色促销注记 + 勾选特性列表
 * actionHref 传入时复用 EvButton 的 <a> 渲染；titleTag 对齐页面标题层级
 */
import EvButton from '../button/index.vue'
import EvIcon from '../icon/index.vue'

import { useGlassVars } from '../../composables/useGlassVars'
const props = defineProps({
  /** 磨砂玻璃质感：true 强制开 / false 强制关 / 缺省跟随全局（ConfigProvider 的 glass） */
  glass: { type: Boolean, default: undefined },
  /** 磨砂强度（px），内联覆盖 --ev-glass-blur；缺省跟随令牌 */
  blur: { type: [Number, String], default: undefined },
  /** 磨砂饱和度（倍数），内联覆盖 --ev-glass-saturate；缺省跟随令牌 */
  saturate: { type: [Number, String], default: undefined },
  /** 磨砂底色浓度（%），内联覆盖 --ev-glass-bg；缺省跟随令牌 */
  tint: { type: [Number, String], default: undefined },
  title: { type: String, default: '' },
  /** 标题标签（默认 h3，对齐 EvSection 的 h2 标题） */
  titleTag: { type: String, default: 'h3', validator: (v) => ['h2', 'h3', 'h4'].includes(v) },
  description: { type: String, default: '' },
  /** 价格文案（如「¥46」或「Free」） */
  price: { type: String, default: '' },
  /** 划线原价 */
  originalPrice: { type: String, default: '' },
  /** 橙色促销注记（如「macOS 27 Public Beta Offer」） */
  offerNote: { type: String, default: '' },
  /** 右上角徽章文案（如「SAVE 50%」） */
  badge: { type: String, default: '' },
  /** 特性列表 [string] */
  features: { type: Array, default: () => [] },
  /** 深色主推形态 */
  featured: { type: Boolean, default: false },
  actionText: { type: String, default: '' },
  /** 动作跳转地址（传入后动作渲染为 <a>） */
  actionHref: { type: String, default: undefined },
  /** 动作链接打开方式（actionHref 存在时生效） */
  actionTarget: { type: String, default: undefined },
  /** 动作链接 rel（target=_blank 默认 noopener noreferrer） */
  actionRel: { type: String, default: undefined },
  /** 动作按钮胶囊形态 */
  pill: { type: Boolean, default: true },
})

const emit = defineEmits(['action'])

const glassVars = useGlassVars(props)
</script>

<style src="./style.css"></style>
