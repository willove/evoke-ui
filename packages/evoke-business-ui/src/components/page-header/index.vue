<template>
  <div class="eb-page-header" :class="{ 'is-bordered': border }">
    <div v-if="$slots.breadcrumb" class="eb-page-header__breadcrumb">
      <slot name="breadcrumb" />
    </div>
    <div class="eb-page-header__row">
      <div class="eb-page-header__left">
        <button
          v-if="showBack"
          type="button"
          class="eb-page-header__back"
          :aria-label="backText || '返回'"
          @click="$emit('back', $event)"
        >
          <eb-icon name="arrow-left" :size="16" />
          <span v-if="backText" class="eb-page-header__back-text">{{ backText }}</span>
        </button>
        <div class="eb-page-header__main">
          <div class="eb-page-header__heading">
            <slot name="title">
              <h2 class="eb-page-header__title">{{ title }}</h2>
            </slot>
            <div v-if="$slots.tags" class="eb-page-header__tags">
              <slot name="tags" />
            </div>
          </div>
          <p v-if="subtitle" class="eb-page-header__subtitle">{{ subtitle }}</p>
        </div>
      </div>
      <div v-if="$slots.actions" class="eb-page-header__actions">
        <slot name="actions" />
      </div>
    </div>
    <div v-if="$slots.default" class="eb-page-header__content">
      <slot />
    </div>
  </div>
</template>

<script setup>
/**
 * EbPageHeader — 页头
 * 支持面包屑、返回入口、主标题、状态标签、副标题、右侧动作区与附加内容区
 */
import EbIcon from '../icon/index.vue'

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  showBack: { type: Boolean, default: false },
  backText: { type: String, default: '' },
  border: { type: Boolean, default: false },
})

defineEmits(['back'])
</script>

<style src="./style.css"></style>
