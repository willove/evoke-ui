<template>
  <section
    class="eb-widget"
    :class="{
      'is-flush': flush,
      'is-content-fit': isContentFit,
      'is-stacked': stacked === true,
      'no-stacked': stacked === false,
      'is-loading': state === 'loading',
      'is-refreshing': state === 'default' && refreshing,
      [`is-state-${state}`]: state !== 'default',
    }"
    :aria-labelledby="titleId"
    :aria-busy="isBusy ? 'true' : undefined"
    :style="widgetMinHeightStyle"
  >
    <div v-if="state === 'default' && refreshing" class="eb-widget__refresh-bar" aria-hidden="true" />
    <header class="eb-widget__header">
      <div class="eb-widget__heading" :class="{ 'has-description': hasDescription }">
        <eb-icon v-if="icon" class="eb-widget__icon" :name="icon" :size="16" aria-hidden="true" />
        <div class="eb-widget__title-stack">
          <div class="eb-widget__title-line">
            <component :is="titleTag" :id="titleId" class="eb-widget__title">
              <slot name="title">{{ title }}</slot>
            </component>
            <span v-if="caption || $slots.caption" class="eb-widget__caption">
              <slot name="caption">{{ caption }}</slot>
            </span>
          </div>
          <div v-if="hasDescription" class="eb-widget__description">
            <slot name="description">{{ description }}</slot>
          </div>
        </div>
      </div>
      <div v-if="hasActions" class="eb-widget__actions">
        <slot name="actions" />
      </div>
      <div v-else-if="expandable || menu.length" class="eb-widget__tools">
        <button
          v-if="expandable"
          class="eb-widget__tool"
          type="button"
          :aria-label="expanded ? t('widget.collapse') : t('widget.expand')"
          :aria-pressed="expanded"
          @click="emit('expand')"
        >
          <eb-icon :name="expanded ? 'contract' : 'fullscreen'" :size="14" aria-hidden="true" />
        </button>
        <eb-dropdown
          v-if="menu.length"
          trigger="click"
          placement="bottom-end"
          @visible-change="menuOpen = $event"
          @command="emit('menu-command', $event)"
        >
          <button
            class="eb-widget__tool"
            type="button"
            :aria-label="t('widget.more')"
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
          >
            <eb-icon name="more" :size="14" aria-hidden="true" />
          </button>
          <template #dropdown>
            <eb-dropdown-menu>
              <eb-dropdown-item
                v-for="(item, index) in menu"
                :key="`${String(item.command ?? item.label)}-${index}`"
                :command="item.command"
                :icon="item.icon"
                :label="item.label"
                :divided="item.divided"
              />
            </eb-dropdown-menu>
          </template>
        </eb-dropdown>
      </div>
    </header>
    <div class="eb-widget__body">
      <div v-if="state === 'loading'" class="eb-widget__state-box">
        <slot name="loading">
          <eb-skeleton :loading="true" :rows="2" class="eb-widget__skeleton" />
          <p class="eb-widget__state" role="status">{{ resolvedLoadingText }}</p>
        </slot>
      </div>
      <div v-else-if="state === 'empty'" class="eb-widget__state-box">
        <slot name="empty">
          <p class="eb-widget__state" role="status">{{ resolvedEmptyText }}</p>
        </slot>
      </div>
      <div v-else-if="state === 'error'" class="eb-widget__state-box">
        <slot name="error">
          <p class="eb-widget__state" role="alert">{{ resolvedErrorText }}</p>
          <eb-button v-if="retryable" size="small" plain @click="emit('retry')">
            {{ resolvedRetryText }}
          </eb-button>
        </slot>
      </div>
      <slot v-else />
    </div>
    <footer v-if="hasFooter" class="eb-widget__footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<script setup>
/**
 * EbWidget — 挂件卡（卡片壳 + 头部工具位 + 挂件级状态编排）
 * 正文默认插槽；footer 可选底部操作区。
 * 状态：state = default / loading / empty / error（loading 渲染骨架，error 默认带 retry）；
 * refreshing 区分「后台刷新」：state 为 default 时保留旧内容，仅在顶部显示细进度条并设 aria-busy。
 * expandable 提供「放大 / 还原」，menu 提供溢出菜单；非空 actions 槽位优先于默认工具位。
 * stacked 三态：true 强制带叠纸边，false 强制不带，不传跟随外层 data-eb-stack。
 */
import { computed, ref, useId, useSlots } from 'vue'
import EbIcon from '../icon/index.vue'
import EbButton from '../button/index.vue'
import EbSkeleton from '../skeleton/index.vue'
import EbDropdown from '../dropdown/index.vue'
import EbDropdownMenu from '../dropdown/menu.vue'
import EbDropdownItem from '../dropdown/item.vue'
import { useLocale } from '../../composables/useLocale'
import { hasSlotContent } from '../../utils/slots'

defineOptions({ name: 'EbWidget' })

const props = defineProps({
  title: { type: String, required: true },
  /** 标题标签（默认 h3，位于页面 h1/h2 之下） */
  titleTag: { type: String, default: 'h3', validator: (v) => ['h2', 'h3', 'h4'].includes(v) },
  caption: { type: String, default: '' },
  /** 标题下方的弱化说明句（位于标题下方，与右侧短标签 caption 分工） */
  description: { type: String, default: '' },
  icon: { type: String, default: '' },
  /** 正文贴底不留内边距：图表类挂件让绘图区延伸到卡片底缘 */
  flush: { type: Boolean, default: false },
  /** 最小高度（Number 按 px，String 传任意 CSS 长度）；不传时含迷你图或 footer 的挂件取 --eb-widget-h，纯文字挂件按内容自适应 */
  minHeight: { type: [Number, String], default: undefined },
  expandable: { type: Boolean, default: false },
  expanded: { type: Boolean, default: false },
  /** 叠纸边：true 强制开，false 强制关，不传跟随外层开关 */
  stacked: { type: Boolean, default: undefined },
  /** 溢出菜单项：{ command, label, icon?, divided? } */
  menu: { type: Array, default: () => [] },
  /** 挂件状态：default / loading / empty / error */
  state: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'loading', 'empty', 'error'].includes(v),
  },
  /** 后台刷新中：仅在 default 状态下显示顶部细进度条，保留当前正文不闪空 */
  refreshing: { type: Boolean, default: false },
  /** error 状态是否显示默认重试按钮（自定义 #error 插槽时忽略） */
  retryable: { type: Boolean, default: true },
  /** 状态文案覆写；缺省走当前语言包 widget.*，骨架配方可传领域文案 */
  loadingText: { type: String, default: '' },
  emptyText: { type: String, default: '' },
  errorText: { type: String, default: '' },
  retryText: { type: String, default: '' },
})

const emit = defineEmits(['expand', 'menu-command', 'retry'])

const slots = useSlots()
const { t } = useLocale()
const titleId = `eb-widget-${useId()}`
const menuOpen = ref(false)

const hasActions = computed(() => hasSlotContent(slots.actions))
const hasFooter = computed(() => hasSlotContent(slots.footer))
/* 纯文字内容自适应资格：仅在 default 态、未展开、未显式指定 minHeight、无 footer 时开启（DOM 内是否含图表由 CSS :not(:has) 精确判定） */
const isContentFit = computed(() => props.minHeight === undefined && props.state === 'default' && !props.expanded && !hasFooter.value)
const widgetMinHeightStyle = computed(() => {
  if (props.minHeight === undefined) return undefined
  return { minHeight: typeof props.minHeight === 'number' ? `${props.minHeight}px` : props.minHeight }
})
const hasDescription = computed(() => Boolean(props.description) || hasSlotContent(slots.description))
const isBusy = computed(() => props.state === 'loading' || (props.state === 'default' && props.refreshing))

const resolvedLoadingText = computed(() => props.loadingText || t('widget.loading'))
const resolvedEmptyText = computed(() => props.emptyText || t('widget.empty'))
const resolvedErrorText = computed(() => props.errorText || t('widget.error'))
const resolvedRetryText = computed(() => props.retryText || t('widget.retry'))
</script>

<style src="./style.css"></style>
