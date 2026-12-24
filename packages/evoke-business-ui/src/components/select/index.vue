<template>
  <div
    v-bind="rootAttrs"
    class="eb-select"
    :class="[{ 'is-disabled': isDisabled, 'is-multiple': multiple, 'is-filterable': filterable, 'is-focus': isFocused, 'eb-ripple-off': ripple === false }, sizeClass]"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <div
      ref="referenceRef"
      class="eb-select__wrapper"
      :class="{ 'is-hovering': hovering && !isDisabled, 'is-focused': isFocused, 'is-disabled': isDisabled }"
      role="combobox"
      :id="field.id.value"
      :aria-invalid="field.ariaAttrs.value['aria-invalid']"
      :aria-describedby="comboboxDescribedBy"
      :tabindex="isDisabled ? -1 : 0"
      :aria-expanded="dropdownVisible"
      aria-haspopup="listbox"
      :aria-controls="dropdownVisible ? listboxId : undefined"
      :aria-activedescendant="activeDescendantId"
      :aria-disabled="isDisabled || undefined"
      @click="handleClick"
      @keydown="handleTriggerKeydown"
      @focusin="handleFocusIn"
      @focusout="handleFocusOut"
    >
      <span v-if="multiple && selectedTags.length" class="eb-select__selection">
        <span
          v-for="tag in collapsedTags"
          :key="String(tag.value)"
          class="eb-tag eb-tag--info eb-tag--light eb-select__tag"
        >
          <span class="eb-tag__content">{{ tag.label }}</span>
          <eb-icon
            v-if="!isDisabled && !tagDisabled"
            class="eb-tag__close"
            name="close"
            @click.stop="removeTag(tag.value)"
          />
        </span>
        <span v-if="overflowCount > 0" class="eb-select__tags-collapse-item">
          + {{ overflowCount }}
        </span>
      </span>
      <span
        v-else-if="hasSelection"
        v-show="!(filterable && isFocused)"
        class="eb-select__selected-item eb-select__placeholder"
      >
        <span class="eb-select__selected-item-text">{{ selectedLabel }}</span>
      </span>
      <span
        v-else
        v-show="!(filterable && isFocused)"
        class="eb-select__placeholder"
      >{{ placeholder || t('select.placeholder') }}</span>

      <input
        v-if="filterable"
        ref="inputRef"
        class="eb-select__input"
        :class="{ 'is-collapsed': !isFocused && !query }"
        :value="query"
        :disabled="isDisabled"
        :placeholder="isFocused ? (hasSelection && !multiple ? selectedLabel : (multiple && selectedTags.length ? '' : (placeholder || t('select.placeholder')))) : ''"
        @input="handleQueryInput"
        @keydown="handleKeydown"
        @focus="isFocused = true"
      />

      <span class="eb-select__suffix">
        <eb-icon
          v-if="clearable && hasSelection && !isDisabled"
          class="eb-select__caret eb-select__clear"
          name="circle-close"
          @click.stop="handleClear"
        />
        <eb-icon
          class="eb-select__caret"
          :class="{ 'is-reverse': dropdownVisible }"
          name="arrow-down"
        />
      </span>
    </div>

    <Teleport to="body">
      <Transition name="eb-select-dropdown">
        <div
          v-if="popperMounted && !isMobilePlatform"
          v-show="dropdownVisible"
          ref="floatingRef"
          class="eb-select__popper eb-popper eb-select__dropdown"
          :style="dropdownStyle"
        >
          <div class="eb-select-dropdown">
            <div v-if="loading" class="eb-select-dropdown__loading">{{ t('select.loading') }}</div>
            <template v-else>
              <div v-if="filterable && !remote && query && filteredOptions.length === 0" class="eb-select-dropdown__empty">
                {{ t('select.noMatch') }}
              </div>
              <div v-else-if="allOptions.length === 0" class="eb-select-dropdown__empty">
                {{ t('select.noData') }}
              </div>
              <!-- 数据模式 + 虚拟滚动：万级选项只渲染可视窗口；
                   与下方列表互斥。插槽模式首帧注册表为空（寄存区刚卸载），
                   空 listbox 分支若切断列表渲染会饿死注册，故空态与列表可共存 -->
              <eb-virtual-list
                v-if="isDataMode && virtual"
                ref="virtualListRef"
                :id="listboxId"
                class="eb-select-dropdown__list"
                role="listbox"
                :aria-multiselectable="multiple || undefined"
                :items="filteredOptions"
                item-key="value"
                :item-size="OPTION_HEIGHT"
                :height="274"
              >
                <template #default="{ item }">
                  <eb-option :value="item.value" :label="item.label" :disabled="item.disabled" />
                </template>
              </eb-virtual-list>
              <div
                v-else
                ref="dropdownListRef"
                :id="listboxId"
                class="eb-select-dropdown__list"
                role="listbox"
                :aria-multiselectable="multiple || undefined"
                style="overflow: auto; max-height: 274px"
                @keydown="handleKeydown"
              >
                <slot v-if="!isDataMode" />
                <template v-else>
                  <eb-option
                    v-for="opt in filteredOptions"
                    :key="opt.value"
                    :value="opt.value"
                    :label="opt.label"
                    :disabled="opt.disabled"
                  />
                </template>
              </div>
            </template>
            <!-- popup-render 插槽：下拉底部自定义区块（对齐 antd dropdownRender）；
                 点击 .stop 阻断冒泡，区块内元素默认不触发下拉关闭 -->
            <div v-if="$slots['popup-render']" class="eb-select-dropdown__footer" @click.stop>
              <slot name="popup-render" />
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
    <!-- 未展开过前（移动端为面板关闭态），选项寄存在隐藏容器内保持注册：
         关闭状态下选中项也能显示 option label 而非原始 value -->
    <div v-if="isMobilePlatform ? !dropdownVisible : !popperMounted" class="eb-select__options-holder" aria-hidden="true">
      <slot />
    </div>

    <!-- 移动端（platform=mobile）：底部弹出选择面板 -->
    <Teleport to="body" :disabled="!appendToBody">
      <Transition name="eb-select-sheet">
        <div
          v-if="dropdownVisible && isMobilePlatform"
          class="eb-select__sheet-mask eb-mask-blurred"
          :style="{ zIndex: zIndex }"
          @click.stop="closeDropdown"
        >
          <div ref="sheetRef" class="eb-select__sheet" @click.stop>
            <div class="eb-select__sheet-head">
              <span class="eb-select__sheet-title">{{ props.placeholder || t('select.placeholder') }}</span>
              <button type="button" class="eb-select__sheet-close" aria-label="关闭" @click.stop="closeDropdown">
                <eb-icon name="close" />
              </button>
            </div>
            <div class="eb-select__sheet-list">
              <slot />
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
/**
 * EbSelect — 选择器
 * 双模式：子组件注册模式（EbOption onMounted 注册，插槽承载）与数据模式（options 数组，
 * 下拉由本组件渲染，可叠加 virtual 虚拟滚动承接万级选项）；
 * 键盘导航（↑↓ Enter Esc）；filterable/remote/multiple/collapse-tags/allow-create/clearable；
 * label-in-value 对象值形态 / max-count 多选上限 / popup-render 下拉底部自定义区块
 */
import { computed, nextTick, onBeforeUnmount, provide, ref, toRef, watch, useAttrs, useId } from 'vue'
import EbIcon from '../icon/index.vue'
import EbOption from './option.vue'
import EbVirtualList from '../virtual-list/index.vue'
import { useFloating } from '../../composables/useFloating'
import { useZIndex } from '../../composables/useZIndex'
import { useClickOutside } from '../../composables/useClickOutside'
import { useFormItem, useFormField, triggerFormValidate } from '../../composables/useFormItem'
import { useLocale } from '../../composables/useLocale'
import { usePlatform } from '../../composables/usePlatform'
import { provideSelectContext } from './select-context'
import { on as onEvent } from '../../utils/events'

defineOptions({ name: 'EbSelect', inheritAttrs: false })

// 容器环境：mobile 下渲染底部弹出选择面板（而非浮动下拉）
const { isMobile: isMobilePlatform } = usePlatform()

const props = defineProps({
  modelValue: { type: [String, Number, Boolean, Array, Object], default: '' },
  multiple: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: '' },
  clearable: { type: Boolean, default: false },
  placeholder: { type: String, default: '' },
  filterable: { type: Boolean, default: false },
  filterMethod: { type: Function, default: null },
  remote: { type: Boolean, default: false },
  remoteMethod: { type: Function, default: null },
  loading: { type: Boolean, default: false },
  allowCreate: { type: Boolean, default: false },
  collapseTags: { type: Boolean, default: false },
  /** collapse-tags 时最多显示 tag 数 */
  maxCollapseTags: { type: Number, default: 1 },
  /** 数据模式：选项数组 [{ value, label, disabled }]；传入后下拉由本组件渲染（插槽模式仍可用），字段名可用 field-names 重映射 */
  options: { type: Array, default: null },
  /** 数据模式字段映射 { label, value, disabled }，默认取同名字段 */
  fieldNames: { type: Object, default: null },
  /** 选中值形如 { value, label }（multiple 为对象数组）；回显兼容基础值与对象两种形态 */
  labelInValue: { type: Boolean, default: false },
  /** 多选选中数上限，达上限后其余选项不可再选（0 表示不限） */
  maxCount: { type: Number, default: 0 },
  /** 虚拟滚动（需配合 options）：万级选项只渲染可视窗口 */
  virtual: { type: Boolean, default: false },
  name: { type: String, default: undefined },
  /** 激活涟漪动效开关（聚焦时实体色影向内收拢消散）；Form 上可批量关闭，全局见 setRipple */
  ripple: { type: Boolean, default: true },
  /** 移动端底部弹层是否挂载至 body；放入手机演示壳内时可设为 false 以约束在屏内 */
  appendToBody: { type: Boolean, default: true },
})

const emit = defineEmits([
  'update:modelValue',
  'change',
  'clear',
  'visible-change',
  'remove-tag',
  'filter-change',
  'blur',
  'focus',
])

const attrs = useAttrs()
const { t } = useLocale()

const referenceRef = ref(null)
const floatingRef = ref(null)
const sheetRef = ref(null)
const inputRef = ref(null)
const dropdownListRef = ref(null)
const virtualListRef = ref(null)

const dropdownVisible = ref(false)
const isFocused = ref(false)
const hovering = ref(false)
const query = ref('')
const hoveringOption = ref(null)

// ─── combobox 无焦点跟随语义：listbox id + 键盘高亮项的 activedescendant ───
const listboxId = useId()
const activeDescendantId = computed(() => {
  if (!dropdownVisible.value) return undefined
  const target = hoveringOption.value
  if (!target) return undefined
  // id 以已挂载 EbOption 的注册表为准（虚拟模式下滚动出窗的选项无 id，播报自然静默）
  return optionItems.value.find((o) => o.value === target.value)?.id || undefined
})
/** 子组件注册的 Option 描述符 [{ value, label, disabled, el, group }] */
const optionItems = ref([])
/** allow-create 的临时选项 */
const createdOption = ref(null)

const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: toRef(props, 'size'),
  disabled: toRef(props, 'disabled'),
})
const field = useFormField({
  id: computed(() => (attrs.id ? String(attrs.id) : undefined)),
})

// id / 表单错误描述落到 role=combobox 触发器上；根容器只保留 class/style/data 等容器属性
const rootAttrs = computed(() => {
  const { id: _id, 'aria-invalid': _invalid, 'aria-describedby': _described, ...rest } = attrs
  return rest
})
const comboboxDescribedBy = computed(() =>
  [attrs['aria-describedby'], field.ariaAttrs.value['aria-describedby']].filter(Boolean).join(' ') || undefined,
)
const isDisabled = computed(() => formDisabled.value || props.disabled)

const { zIndex, next: nextZIndex } = useZIndex()
const { x, y, update, show: activateFloating, hide: deactivateFloating } = useFloating({
  reference: referenceRef,
  floating: floatingRef,
  placement: 'bottom-start',
  offset: 4,
  flip: true,
  shift: true,
  autoUpdate: true,
  onReferenceEscape: () => closeDropdown(),
})

const dropdownStyle = computed(() => ({
  position: 'fixed',
  left: `${x.value}px`,
  top: `${y.value}px`,
  zIndex: zIndex.value,
  minWidth: `${referenceRef.value?.offsetWidth ?? 0}px`,
}))

// ─── 全部选项（数据模式 / 插槽注册 + allow-create 虚拟项） ───
const OPTION_HEIGHT = 34

/** 数据模式：下拉选项由本组件按 options 渲染；插槽模式：来源 = 注册表 */
const isDataMode = computed(() => Array.isArray(props.options))

/** 数据模式字段映射（field-names 重映射，默认同名字段） */
const dataFieldMap = computed(() => ({
  label: props.fieldNames?.label || 'label',
  value: props.fieldNames?.value || 'value',
  disabled: props.fieldNames?.disabled || 'disabled',
}))

const dataOptions = computed(() =>
  isDataMode.value
    ? props.options.map((o) => {
        const value = o[dataFieldMap.value.value]
        return {
          value,
          label: o[dataFieldMap.value.label] ?? String(value),
          disabled: !!o[dataFieldMap.value.disabled],
        }
      })
    : []
)

const allOptions = computed(() => {
  const list = isDataMode.value ? [...dataOptions.value] : [...optionItems.value]
  if (createdOption.value && !list.some((o) => o.value === createdOption.value.value)) {
    list.unshift(createdOption.value)
  }
  return list
})

const filteredOptions = computed(() => {
  if (!props.filterable || props.remote || !query.value) return allOptions.value
  if (props.filterMethod) {
    return allOptions.value.filter((o) => props.filterMethod(query.value, o))
  }
  const q = query.value.toLowerCase()
  return allOptions.value.filter((o) => String(o.label).toLowerCase().includes(q))
})

// ─── 选中态 ───
/** 从外部值提取原始 value：兼容基础值与 label-in-value 的 { value, label } 对象 */
function rawValueOf(v) {
  return v && typeof v === 'object' ? v.value : v
}

const selectedValues = computed(() => {
  if (props.multiple) {
    const list = Array.isArray(props.modelValue) ? props.modelValue : []
    return list.map(rawValueOf)
  }
  const v = rawValueOf(props.modelValue)
  return v === undefined || v === null || v === '' ? [] : [v]
})

const hasSelection = computed(() => selectedValues.value.length > 0)

/** label 解析：优先取注册表；label-in-value 回显回退到外部对象自带的 label */
function displayLabelOf(v) {
  const opt = allOptions.value.find((o) => o.value === v)
  if (opt) return opt.label
  if (props.labelInValue) {
    const source = props.multiple
      ? (Array.isArray(props.modelValue) ? props.modelValue : []).find((m) => rawValueOf(m) === v)
      : props.modelValue
    const inbound = source && typeof source === 'object' ? source.label : undefined
    if (inbound !== undefined && inbound !== null && inbound !== '') return String(inbound)
  }
  return String(v ?? '')
}

const selectedLabel = computed(() =>
  selectedValues.value.length ? displayLabelOf(selectedValues.value[0]) : ''
)

const selectedTags = computed(() =>
  selectedValues.value.map((v) => ({ value: v, label: displayLabelOf(v) }))
)

const collapsedTags = computed(() => {
  if (!props.collapseTags) return selectedTags.value
  return selectedTags.value.slice(0, props.maxCollapseTags)
})

const overflowCount = computed(() => {
  if (!props.collapseTags) return 0
  return Math.max(0, selectedTags.value.length - props.maxCollapseTags)
})

const sizeClass = computed(() => {
  const s = props.size || formSize.value
  if (s === 'large') return 'eb-select--large'
  if (s === 'small') return 'eb-select--small'
  return ''
})

const tagDisabled = computed(() => false)

// ─── max-count：多选选中数上限（0 不限）───
/** 达上限后未选中项不可再选（选项呈禁用观感，已选项不受影响） */
function isOptionCountLimited(value) {
  if (!props.multiple || !props.maxCount || props.maxCount <= 0) return false
  return !selectedValues.value.includes(value) && selectedValues.value.length >= props.maxCount
}

// ─── Option 注册（子组件调用） ───
function registerOption(item) {
  // 以 value 为键替换式注册：选项存在「隐藏寄存区 → popper」迁移，实例会重建，
  // 必须收敛到当前 DOM 代，否则 hover/id 等引用指向已销毁的旧实例
  optionItems.value = optionItems.value.filter((o) => o.value !== item.value)
  optionItems.value.push(item)
}

function unregisterOption(item) {
  optionItems.value = optionItems.value.filter((o) => o !== item)
}

provideSelectContext({
  selectedValues,
  multiple: toRef(props, 'multiple'),
  disabled: toRef(props, 'disabled'),
  hoveringOption,
  selectOption: (option) => handleOptionClick(option),
  registerOption,
  unregisterOption,
  filteredOptions,
  /** max-count 达上限后未选中项的禁用观感（Option 侧消费） */
  isOptionLimited: isOptionCountLimited,
})

// ─── 下拉开关 ───
/** 首次展开后才挂载浮层 DOM；此前选项寄存在隐藏容器中保持注册 */
const popperMounted = ref(false)

async function openDropdown() {
  if (isDisabled.value || dropdownVisible.value) return
  nextZIndex()
  popperMounted.value = true
  await nextTick()
  dropdownVisible.value = true
  emit('visible-change', true)
  // 移动端为底部弹层，无需浮层定位与输入聚焦
  if (isMobilePlatform.value) return
  await nextTick()
  // activateFloating 内部 update + 启动 autoUpdate（页面滚动时浮层跟随）
  await activateFloating()
  await nextTick()
  if (props.filterable) {
    inputRef.value?.focus?.()
  } else {
    // combobox 键盘语义：焦点保持在触发器上，activedescendant 变化才可被播报
    referenceRef.value?.focus?.()
  }
}

function closeDropdown() {
  if (!dropdownVisible.value) return
  dropdownVisible.value = false
  deactivateFloating()
  emit('visible-change', false)
  query.value = ''
  if (props.allowCreate) createdOption.value = null
  // blur 改由触发器 focusout 语义负责：关下拉 ≠ 失焦（如 Esc 关闭后焦点仍在触发器）
  isFocused.value = false
}

// ─── 焦点事件（focusin/focusout 区分「真失焦」与「关下拉」） ───
function handleFocusIn() {
  if (isDisabled.value) return
  isFocused.value = true
  emit('focus')
}

/** 焦点真离开组件（含传送浮层）才 emit blur；组件内部转移焦点不算 */
function handleFocusOut(e) {
  const to = e.relatedTarget
  if (to && (referenceRef.value?.contains(to) || floatingRef.value?.contains(to))) return
  isFocused.value = false
  emit('blur')
}

function toggleDropdown() {
  dropdownVisible.value ? closeDropdown() : openDropdown()
}

function handleClick() {
  if (isDisabled.value) return
  toggleDropdown()
}

// 关闭态触发器键盘：Enter/Space/ArrowDown 打开下拉（Space 防滚屏、Enter 防表单提交）
function handleTriggerKeydown(e) {
  // filter 输入框的 keydown 冒泡上来时不处理（交给其自身导航逻辑）
  if (e.target !== e.currentTarget) return
  if (isDisabled.value || dropdownVisible.value) return
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
    e.preventDefault()
    openDropdown()
  }
}

// 点击外部关闭（移动端底板一并纳入目标，避免点击选项/关闭钮时被 pointerdown 抢先关闭）
const { stop: stopClickOutside } = useClickOutside(
  [referenceRef, floatingRef, sheetRef],
  () => closeDropdown(),
  true
)
onBeforeUnmount(stopClickOutside)

// 移动端底板展开时支持 Esc 关闭
let offMobileEsc = null
watch(
  () => dropdownVisible.value && isMobilePlatform.value,
  (open) => {
    if (offMobileEsc) {
      offMobileEsc()
      offMobileEsc = null
    }
    if (open && typeof document !== 'undefined') {
      offMobileEsc = onEvent(document, 'keydown', (e) => {
        if (e.key === 'Escape') closeDropdown()
      })
    }
  },
)
onBeforeUnmount(() => {
  if (offMobileEsc) {
    offMobileEsc()
    offMobileEsc = null
  }
})

// ─── 选择逻辑 ───
/** label-in-value 组包：原始 value 包成 { value, label } */
function wrapValue(v) {
  const opt = allOptions.value.find((o) => o.value === v)
  return { value: v, label: opt ? opt.label : String(v ?? '') }
}

/** 按 label-in-value 形态组包原始数组 */
function packList(list) {
  return props.labelInValue ? list.map(wrapValue) : list
}

function emitValue(next) {
  emit('update:modelValue', next)
  emit('change', next)
  triggerFormValidate(formItem, 'change')
}

function handleOptionClick(option) {
  if (option.disabled) return
  // max-count 达上限：点击拦截（选项已呈禁用观感）
  if (isOptionCountLimited(option.value)) return
  if (props.multiple) {
    const list = [...selectedValues.value]
    const idx = list.indexOf(option.value)
    if (idx >= 0) {
      list.splice(idx, 1)
      emit('remove-tag', option.value)
    } else {
      list.push(option.value)
    }
    emitValue(packList(list))
    if (props.filterable) {
      query.value = ''
    }
    // multiple 保持下拉打开
  } else {
    emitValue(props.labelInValue ? wrapValue(option.value) : option.value)
    closeDropdown()
  }
}

function removeTag(value) {
  const list = selectedValues.value.filter((v) => v !== value)
  emitValue(packList(list))
  emit('remove-tag', value)
}

function handleClear() {
  // 清空回落空值哨兵：单选空串 / 多选空数组（label-in-value 下同样生效，回显端兼容两形态）
  emitValue(props.multiple ? [] : '')
  emit('clear')
  closeDropdown()
}

// ─── filterable/remote ───
function handleQueryInput(e) {
  query.value = e.target.value
  if (props.allowCreate && query.value) {
    createdOption.value = { value: query.value, label: query.value, disabled: false, created: true }
  } else {
    createdOption.value = null
  }
  if (props.remote && props.remoteMethod) {
    props.remoteMethod(query.value)
  }
  emit('filter-change', query.value)
  if (!dropdownVisible.value) openDropdown()
}

function handleBlur() {
  // blur 语义由触发器 focusout（handleFocusOut）承载，此处仅为输入框原生 blur 占位
}

// ─── 键盘导航 ───
const keyboardIndex = ref(-1)

function visibleOptionList() {
  // max-count 达上限的未选中项与禁用项一致：键盘导航跳过
  return filteredOptions.value.filter((o) => !o.disabled && !isOptionCountLimited(o.value))
}

function handleKeydown(e) {
  if (isDisabled.value) return
  const list = visibleOptionList()
  switch (e.key) {
    case 'Enter': {
      e.preventDefault()
      if (!dropdownVisible.value) {
        openDropdown()
        return
      }
      // allow-create 且无 hover 项 → 创建
      if (props.allowCreate && query.value && keyboardIndex.value < 0) {
        handleOptionClick({ value: query.value, label: query.value })
        return
      }
      const target = list[keyboardIndex.value] ?? hoveringOption.value
      if (target) handleOptionClick(target)
      break
    }
    case 'Escape':
      e.preventDefault()
      closeDropdown()
      break
    case 'ArrowDown':
      e.preventDefault()
      if (!dropdownVisible.value) {
        openDropdown()
        return
      }
      keyboardIndex.value = (keyboardIndex.value + 1) % Math.max(list.length, 1)
      hoveringOption.value = list[keyboardIndex.value] ?? null
      scrollToHovering()
      break
    case 'ArrowUp':
      e.preventDefault()
      if (!dropdownVisible.value) return
      keyboardIndex.value =
        keyboardIndex.value <= 0 ? list.length - 1 : keyboardIndex.value - 1
      hoveringOption.value = list[keyboardIndex.value] ?? null
      scrollToHovering()
      break
    case 'Delete':
    case 'Backspace':
      if (props.multiple && selectedValues.value.length && !query.value) {
        const list2 = [...selectedValues.value]
        list2.pop()
        emitValue(packList(list2))
      }
      break
    default:
      break
  }
}

function scrollToHovering() {
  nextTick(() => {
    // 虚拟模式：把高亮项滚进可视窗口（已入窗则不动，避免逐键跳动）
    if (isDataMode.value && props.virtual && virtualListRef.value) {
      const idx = filteredOptions.value.findIndex((o) => o.value === hoveringOption.value?.value)
      if (idx < 0) return
      const { start, end } = virtualListRef.value.getVisibleRange()
      if (idx < start || idx > end) virtualListRef.value.scrollTo(idx)
      return
    }
    const listEl = dropdownListRef.value
    if (!listEl) return
    const active = listEl.querySelector('.eb-select-dropdown__item.is-hovering')
    active?.scrollIntoView?.({ block: 'nearest' })
  })
}

watch(dropdownVisible, (val) => {
  if (val) {
    keyboardIndex.value = -1
    hoveringOption.value = null
    // 定位当前选中项
    if (!props.multiple && hasSelection.value) {
      const list = visibleOptionList()
      const idx = list.findIndex((o) => o.value === selectedValues.value[0])
      if (idx >= 0) {
        keyboardIndex.value = idx
        // 同步 hover 态，aria-activedescendant 随之指向已选项
        hoveringOption.value = list[idx] ?? null
        // 虚拟模式把已选项滚进窗口
        if (isDataMode.value && props.virtual) {
          nextTick(() => virtualListRef.value?.scrollTo(idx))
        }
      }
    }
  }
})

// 全局键盘（下拉打开时）
let offKeydown = null
watch(
  dropdownVisible,
  (val) => {
    if (val && !offKeydown) {
      offKeydown = onEvent(document, 'keydown', handleKeydown)
    } else if (!val && offKeydown) {
      offKeydown()
      offKeydown = null
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  offKeydown?.()
  offKeydown = null
})

defineExpose({
  focus: () => (props.filterable ? inputRef.value?.focus?.() : openDropdown()),
  // 程序化失焦：收起下拉并主动失焦触发器（DOM blur 走 focusout 语义发 blur）
  blur: () => {
    closeDropdown()
    referenceRef.value?.blur?.()
  },
  toggleDropdown,
  clearSelection: handleClear,
  /** 手动刷新下拉定位 */
  updateDropdown: update,
})
</script>

<style src="./style.css"></style>
