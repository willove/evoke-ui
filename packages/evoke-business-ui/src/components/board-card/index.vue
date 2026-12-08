<template>
  <button
    class="eb-ng-board-card"
    :class="{
      'is-selected': selected,
      'is-stacked': stacked === true,
      'no-stacked': stacked === false,
    }"
    :aria-current="selected ? 'true' : undefined"
    type="button"
  >
    <span class="eb-ng-board-card__meta">
      <slot name="meta">
        <span v-if="id" class="eb-ng-board-card__id">{{ id }}</span>
        <span
          v-if="priorityMeta"
          class="eb-ng-board-card__priority"
          :class="`is-${priorityMeta.tone}`"
        >
          <eb-icon name="flag" :size="12" />{{ priorityLabel || priorityMeta.label }}
        </span>
      </slot>
    </span>

    <span class="eb-ng-board-card__headline">
      <span class="eb-ng-board-card__title">
        <slot name="title">{{ title }}</slot>
      </span>
      <span v-if="$slots.aside || aside" class="eb-ng-board-card__aside">
        <slot name="aside">{{ aside }}</slot>
      </span>
    </span>

    <span v-if="$slots.sub || parent" class="eb-ng-board-card__sub">
      <slot name="sub">{{ parent }}</slot>
    </span>

    <span v-if="$slots.chips || due" class="eb-ng-board-card__chips">
      <slot name="chips">
        <span v-if="due" class="eb-ng-board-card__chip">
          <eb-icon name="calendar" :size="13" />
          <span v-if="dueLabel" class="eb-ng-board-card__chip-label">{{ dueLabel }}</span>
          <b>{{ due }}</b>
        </span>
      </slot>
    </span>

    <span v-if="$slots.footer || hasFooter" class="eb-ng-board-card__footer">
      <slot name="footer">
        <span class="eb-ng-board-card__footer-start">
          <span v-if="visibleAssignees.length" class="eb-ng-board-card__assignees">
            <eb-avatar
              v-for="name in visibleAssignees"
              :key="name"
              class="eb-ng-board-card__avatar"
              :class="`is-tone-${toneOf(name)}`"
              :size="20"
              aria-hidden="true"
            >{{ name }}</eb-avatar>
            <span v-if="extra" class="eb-ng-board-card__extra">+{{ extra }}</span>
          </span>
          <span v-if="assignees.length" class="eb-ng-board-card__sr-only">{{ assigneeLabel }}：{{ assignees.join('、') }}</span>
        </span>
        <span class="eb-ng-board-card__footer-end">
          <span v-if="comments !== undefined" class="eb-ng-board-card__meta-item">
            <eb-icon name="message" :size="13" /><span>{{ comments }}</span>
          </span>
          <span v-if="date" class="eb-ng-board-card__date">{{ date }}</span>
        </span>
      </slot>
    </span>
  </button>
</template>

<script setup>
/**
 * EbBoardCard — NG 看板卡片
 * 一张卡讲清一件事：编号与优先级 → 标题与补充信息 → 上级 → 截止 → 负责人 / 评论 / 日期。
 * 根节点是按钮，点击与键盘激活由原生承担；六个区域均可经插槽替换。
 */
import { computed } from 'vue'
import EbIcon from '../icon/index.vue'
import EbAvatar from '../avatar/index.vue'

const PRIORITIES = {
  urgent: { label: '紧急', tone: 'danger' },
  normal: { label: '普通', tone: 'warning' },
  low: { label: '低', tone: 'success' },
}

const props = defineProps({
  id: { type: String, default: '' },
  title: { type: String, required: true },
  /** 标题行右侧的补充信息，如金额 */
  aside: { type: String, default: '' },
  /** urgent / normal / low；其他值按中性标签显示原值 */
  priority: { type: String, default: '' },
  priorityLabel: { type: String, default: '' },
  /** 上级项目或分组名，前面带连接符 */
  parent: { type: String, default: '' },
  dueLabel: { type: String, default: '截止' },
  due: { type: String, default: '' },
  /** 负责人姓名首字，最多显示 3 个 */
  assignees: { type: Array, default: () => [] },
  assigneeLabel: { type: String, default: '负责人' },
  /** 额外人数，显示为 +N */
  extra: { type: Number, default: 0 },
  comments: { type: Number, default: undefined },
  date: { type: String, default: '' },
  selected: { type: Boolean, default: false },
  /** 叠纸边：true 强制开，false 强制关，不传跟随外层开关 */
  stacked: { type: Boolean, default: undefined },
})

const priorityMeta = computed(() => {
  if (!props.priority) return null
  return PRIORITIES[props.priority] || { label: props.priority, tone: 'neutral' }
})

const visibleAssignees = computed(() => props.assignees.slice(0, 3))
const hasFooter = computed(
  () => props.assignees.length > 0 || props.comments !== undefined || Boolean(props.date),
)

/** 同名同色：按姓名码点取模落到 5 档低饱和底色 */
function toneOf(name) {
  let sum = 0
  for (const char of String(name)) sum += char.codePointAt(0)
  return sum % 5
}
</script>

<style src="./style.css"></style>
