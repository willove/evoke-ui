<template>
  <section class="eb-inspector-section">
    <header v-if="title || $slots.title || $slots.meta" class="eb-inspector-section__header">
      <slot name="title">
        <h3 class="eb-inspector-section__title">{{ title }}</h3>
      </slot>
      <div v-if="$slots.meta" class="eb-inspector-section__meta">
        <slot name="meta" />
      </div>
    </header>
    <p v-if="note" class="eb-inspector-section__note">{{ note }}</p>
    <div class="eb-inspector-section__body">
      <slot />
    </div>
    <div v-if="$slots.actions" class="eb-inspector-section__actions">
      <slot name="actions" />
    </div>
  </section>
</template>

<script setup>
/**
 * EbInspectorSection — 上下文面板里的一个分区
 *
 * 面板正文往往由「说明、字段、流转记录、这一块能做什么」几段组成。
 * 业务方此前各自写 `display: grid; gap: 16px` 和一套 `inspector-title / -reason / -actions` 类，
 * 六个页面抄六遍、字号与对齐各写各的；这类「每个面板都要有、又没人规定长什么样」的结构归库管。
 *
 * 分区靠留白分开，不加描边、不加底色——面板本身已经是一个面了（设计原理 2）。
 */
defineProps({
  /** 分区标题。对象名属于面板头，不放这里 */
  title: { type: String, default: '' },
  /** 标题下的一句说明：为什么是现在这样、这条卡在哪。可换行，保留原有断行 */
  note: { type: String, default: '' },
})
</script>

<style src="./style.css"></style>
