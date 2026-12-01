<template>
  <div class="eb-transfer eb-transfer" :class="{ 'is-disabled': disabled }">
    <!-- 左面板：待选 -->
    <div class="eb-transfer-panel eb-transfer-panel">
      <div class="eb-transfer-panel__header">
        <eb-checkbox
          :model-value="isAllLeftChecked"
          :indeterminate="isLeftIndeterminate"
          :disabled="disabled"
          @change="toggleAllLeft"
        />
        <span class="eb-transfer-panel__header-title">{{ leftTitle }}</span>
        <span class="eb-transfer-panel__header-num">{{ leftList.length }}</span>
      </div>
      <div class="eb-transfer-panel__body">
        <div v-if="filterable" class="eb-transfer-panel__filter">
          <eb-input
            v-model="leftQuery"
            :placeholder="filterPlaceholderText"
            :disabled="disabled"
            prefix-icon="search"
            clearable
            size="small"
          />
        </div>
        <div class="eb-transfer-panel__list">
          <label
            v-for="item in filteredLeft"
            :key="item.key"
            class="eb-transfer-panel__item"
            :class="{ 'is-disabled': item.disabled }"
          >
            <eb-checkbox
              :model-value="leftChecked.includes(item.key)"
              :disabled="disabled || item.disabled"
              @change="toggleLeftItem(item.key)"
            />
            <span class="eb-transfer-panel__item-label">
              <!-- 行内容作用域插槽：两栏共用，direction 区分来源面板；item 为规范化项，raw 为原始数据 -->
              <slot name="item" :item="item" :raw="item.raw" direction="left">{{ item.label }}</slot>
            </span>
          </label>
          <div v-if="filteredLeft.length === 0" class="eb-transfer-panel__empty">
            {{ leftQuery ? noMatchText : noDataText }}
          </div>
        </div>
      </div>
    </div>

    <!-- 中间按钮 -->
    <div class="eb-transfer__buttons">
      <button
        type="button"
        class="eb-button eb-button--primary eb-transfer__btn"
        :class="{ 'is-disabled': disabled || !leftChecked.length }"
        :disabled="disabled || !leftChecked.length || undefined"
        aria-label="向右移动"
        @click="moveTo('right')"
      >
        <eb-icon name="arrow-right" :size="14" />
      </button>
      <button
        v-if="!oneWay"
        type="button"
        class="eb-button eb-button--primary eb-transfer__btn"
        :class="{ 'is-disabled': disabled || !rightChecked.length }"
        :disabled="disabled || !rightChecked.length || undefined"
        aria-label="向左移动"
        @click="moveTo('left')"
      >
        <eb-icon name="arrow-left" :size="14" />
      </button>
    </div>

    <!-- 右面板：已选 -->
    <div class="eb-transfer-panel eb-transfer-panel">
      <div class="eb-transfer-panel__header">
        <eb-checkbox
          v-if="!oneWay"
          :model-value="isAllRightChecked"
          :indeterminate="isRightIndeterminate"
          :disabled="disabled"
          @change="toggleAllRight"
        />
        <span class="eb-transfer-panel__header-title">{{ rightTitle }}</span>
        <span class="eb-transfer-panel__header-num">{{ rightList.length }}</span>
      </div>
      <div class="eb-transfer-panel__body">
        <div v-if="filterable" class="eb-transfer-panel__filter">
          <eb-input
            v-model="rightQuery"
            :placeholder="filterPlaceholderText"
            :disabled="disabled"
            prefix-icon="search"
            clearable
            size="small"
          />
        </div>
        <div class="eb-transfer-panel__list">
          <label
            v-for="item in filteredRight"
            :key="item.key"
            class="eb-transfer-panel__item"
            :class="{ 'is-disabled': item.disabled }"
          >
            <eb-checkbox
              v-if="!oneWay"
              :model-value="rightChecked.includes(item.key)"
              :disabled="disabled || item.disabled"
              @change="toggleRightItem(item.key)"
            />
            <span class="eb-transfer-panel__item-label">
              <slot name="item" :item="item" :raw="item.raw" direction="right">{{ item.label }}</slot>
            </span>
          </label>
          <div v-if="filteredRight.length === 0" class="eb-transfer-panel__empty">
            {{ rightQuery ? noMatchText : noDataText }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * EbTransfer — 穿梭框
 * 左右面板 + 中间移动按钮；checked 为面板内临时勾选（区别于 modelValue 已选项）；
 * props 映射 { key, label, disabled }，内部统一成规范化项；
 * filterable 双侧独立过滤；disabled 项不可勾选不参与移动；target-order 控制右侧顺序；
 * disabled 整体禁用；one-way 单向模式（隐藏回移与已选区勾选入口）；#item 行内容作用域插槽；文案经 useLocale 收口
 */
import { ref, computed, watch } from 'vue'
import EbCheckbox from '../checkbox/index.vue'
import EbInput from '../input/index.vue'
import EbIcon from '../icon/index.vue'
import { useLocale } from '../../composables/useLocale'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  data: { type: Array, default: () => [] },
  /** 字段映射 { key, label, disabled }，缺省用同名属性 */
  props: { type: Object, default: () => ({}) },
  titles: { type: Array, default: undefined },
  filterable: { type: Boolean, default: false },
  filterPlaceholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  /** 单向模式：隐藏右→左回移按钮与已选区勾选入口，数据只从左向右移动 */
  oneWay: { type: Boolean, default: false },
  /** 右侧已选顺序：original 按 data 原序；push / unshift 按移入顺序 */
  targetOrder: { type: String, default: 'original' },
  leftDefaultChecked: { type: Array, default: () => [] },
  rightDefaultChecked: { type: Array, default: () => [] },
})

const emit = defineEmits([
  'update:modelValue',
  'change',
  'left-check-change',
  'right-check-change',
])

const { t, locale } = useLocale()

const fieldMap = computed(() => ({
  key: props.props?.key || 'key',
  label: props.props?.label || 'label',
  disabled: props.props?.disabled || 'disabled',
}))

/** 统一成 { key, label, disabled, raw }，后续逻辑只认这三个字段 */
const normalized = computed(() =>
  props.data.map((raw) => ({
    key: raw?.[fieldMap.value.key],
    label: raw?.[fieldMap.value.label],
    disabled: !!raw?.[fieldMap.value.disabled],
    raw,
  })),
)

const leftChecked = ref([...props.leftDefaultChecked])
const rightChecked = ref([...props.rightDefaultChecked])
const leftQuery = ref('')
const rightQuery = ref('')

// 文案走语言包（zh-CN 缺省），titles 数组不能经 t() 取，直接读 locale
const localeTitles = computed(() => {
  const list = locale.value?.eb?.transfer?.titles
  return Array.isArray(list) && list.length >= 2 ? list : ['列表 1', '列表 2']
})
const leftTitle = computed(() => props.titles?.[0] ?? localeTitles.value[0])
const rightTitle = computed(() => props.titles?.[1] ?? localeTitles.value[1])
const noMatchText = computed(() => t('transfer.noMatch'))
const noDataText = computed(() => t('transfer.noData'))
const filterPlaceholderText = computed(() => props.filterPlaceholder || t('transfer.filterPlaceholder'))

// 左侧按 data 原序；右侧按 target-order 决定原序还是移入顺序
const selectedSet = computed(() => new Set(props.modelValue))
const leftList = computed(() => normalized.value.filter((d) => !selectedSet.value.has(d.key)))
const rightList = computed(() => {
  const picked = normalized.value.filter((d) => selectedSet.value.has(d.key))
  if (props.targetOrder === 'original') return picked
  const byKey = new Map(picked.map((d) => [d.key, d]))
  return props.modelValue.map((k) => byKey.get(k)).filter(Boolean)
})

const filteredLeft = computed(() => filterList(leftList.value, leftQuery.value))
const filteredRight = computed(() => filterList(rightList.value, rightQuery.value))

function filterList(list, query) {
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter((d) => String(d.label).toLowerCase().includes(q))
}

// ─── 全选（仅可选中的项）───
const checkableLeft = computed(() => filteredLeft.value.filter((d) => !d.disabled))
const checkableRight = computed(() => filteredRight.value.filter((d) => !d.disabled))

const isAllLeftChecked = computed(() =>
  checkableLeft.value.length > 0 && checkableLeft.value.every((d) => leftChecked.value.includes(d.key)),
)
const isLeftIndeterminate = computed(() =>
  !isAllLeftChecked.value && checkableLeft.value.some((d) => leftChecked.value.includes(d.key)),
)
const isAllRightChecked = computed(() =>
  checkableRight.value.length > 0 && checkableRight.value.every((d) => rightChecked.value.includes(d.key)),
)
const isRightIndeterminate = computed(() =>
  !isAllRightChecked.value && checkableRight.value.some((d) => rightChecked.value.includes(d.key)),
)

function toggleLeftItem(key) {
  toggleItem(leftChecked, key)
  emit('left-check-change', [...leftChecked.value], [key])
}
function toggleRightItem(key) {
  toggleItem(rightChecked, key)
  emit('right-check-change', [...rightChecked.value], [key])
}

function toggleItem(listRef, key) {
  const i = listRef.value.indexOf(key)
  if (i === -1) listRef.value = [...listRef.value, key]
  else listRef.value = listRef.value.filter((k) => k !== key)
}

function toggleAllLeft(checked) {
  leftChecked.value = checked ? checkableLeft.value.map((d) => d.key) : []
  emit('left-check-change', [...leftChecked.value], [...leftChecked.value])
}
function toggleAllRight(checked) {
  rightChecked.value = checked ? checkableRight.value.map((d) => d.key) : []
  emit('right-check-change', [...rightChecked.value], [...rightChecked.value])
}

// ─── 移动 ───
function moveTo(direction) {
  if (props.disabled) return
  const disabledKeys = new Set(normalized.value.filter((d) => d.disabled).map((d) => d.key))
  if (direction === 'right') {
    if (!leftChecked.value.length) return
    const moved = leftChecked.value.filter((k) => !disabledKeys.has(k))
    if (!moved.length) return
    // unshift 时新移入项排到已选最前，其余情况追加
    const next = props.targetOrder === 'unshift'
      ? [...moved, ...props.modelValue]
      : [...props.modelValue, ...moved]
    emit('update:modelValue', next)
    emit('change', next, 'right', moved)
    leftChecked.value = leftChecked.value.filter((k) => !moved.includes(k))
  } else {
    if (!rightChecked.value.length) return
    const moved = rightChecked.value.filter((k) => !disabledKeys.has(k))
    if (!moved.length) return
    const next = props.modelValue.filter((k) => !moved.includes(k))
    emit('update:modelValue', next)
    emit('change', next, 'left', moved)
    rightChecked.value = rightChecked.value.filter((k) => !moved.includes(k))
  }
}

// modelValue 外部变化时清理已不存在于对应面板的勾选
watch(
  () => props.modelValue,
  () => pruneChecks(),
)

// 移动后清理已不存在的勾选
function pruneChecks() {
  leftChecked.value = leftChecked.value.filter((k) => leftList.value.some((d) => d.key === k))
  rightChecked.value = rightChecked.value.filter((k) => rightList.value.some((d) => d.key === k))
}

defineExpose({
  clearQuery: () => {
    leftQuery.value = ''
    rightQuery.value = ''
  },
  /** 供父级在 modelValue 外部变化后清理勾选 */
  pruneChecks,
})
</script>

<style src="./style.css"></style>
