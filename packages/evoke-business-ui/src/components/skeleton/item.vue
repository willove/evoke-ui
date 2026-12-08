<template>
  <div
    class="eb-skeleton__item"
    :class="[`eb-skeleton__${variant}`, 'eb-skeleton-item']"
  >
    <svg
      v-if="variant === 'image'"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      class="eb-skeleton__image-icon"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M21 16l-5-5-4.5 4.5-2.5-2.5L3 19" />
    </svg>
  </div>
</template>

<script setup>
/**
 * EbSkeletonItem — 骨架屏占位单元
 */
defineProps({
  variant: {
    type: String,
    default: 'text',
    validator: (v) =>
      ['p', 'text', 'circle', 'rect', 'image', 'button', 'avatar', 'caption', 'h1', 'h3', 'h5'].includes(v),
  },
})
</script>

<style src="./style.css"></style>
