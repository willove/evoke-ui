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

    <Teleport to="body" :disabled="!teleported">
      <Transition name="eb-select-dropdown">
        <div
          v-if="popperMounted && !isMobilePlatform"
          v-show="dropdownVisible"
          ref="floatingRef"
          class="eb-select__popper eb-popper eb-select__dropdown"
          :class="popperClass"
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
            <div v-if="$slots['popup-render']" class="eb-select-dropdown__footer" @click.stop>
              <slot name="popup-render" />
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
    <div v-if="isMobilePlatform ? !dropdownVisible : !popperMounted" class="eb-select__options-holder" aria-hidden="true">
      <slot />
    </div>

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
import { useSelfOverlayLayer } from '../popper/overlayLayer'
import { on as onEvent } from '../../utils/events'

defineOptions({ name: 'EbSelect', inheritAttrs: false })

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
  maxCollapseTags: { type: Number, default: 1 },
  options: { type: Array, default: null },
  fieldNames: { type: Object, default: null },
  labelInValue: { type: Boolean, default: false },
  maxCount: { type: Number, default: 0 },
  virtual: { type: Boolean, default: false },
  name: { type: String, default: undefined },
  ripple: { type: Boolean, default: true },
  appendToBody: { type: Boolean, default: true },
  teleported: { type: Boolean, default: true },
  popperClass: { type: [String, Array, Object], default: undefined },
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

const listboxId = useId()
const activeDescendantId = computed(() => {
  if (!dropdownVisible.value) return undefined
  const target = hoveringOption.value
  if (!target) return undefined
  return optionItems.value.find((o) => o.value === target.value)?.id || undefined
})
const optionItems = ref([])
const createdOption = ref(null)

const { size: formSize, disabled: formDisabled, formItem } = useFormItem({
  size: toRef(props, 'size'),
  disabled: toRef(props, 'disabled'),
})
const field = useFormField({
  id: computed(() => (attrs.id ? String(attrs.id) : undefined)),
})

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

const OPTION_HEIGHT = 34

const isDataMode = computed(() => Array.isArray(props.options))

const dataFieldMap = computed(() => ({
  label: props.fieldNames?.label || 'label',
  value: props.fieldNames?.value || 'value',
  disabled: props.fieldNames?.disabled || 'disabled',
}))

const dataOptions = computed(() =>
  isDataMode.value
    ? props.options.map((o) => {
        if (o === null || typeof o !== 'object') {
          return { value: o, label: String(o ?? ''), disabled: false }
        }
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

function isOptionCountLimited(value) {
  if (!props.multiple || !props.maxCount || props.maxCount <= 0) return false
  return !selectedValues.value.includes(value) && selectedValues.value.length >= props.maxCount
}

function registerOption(item) {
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
  isOptionLimited: isOptionCountLimited,
})

const popperMounted = ref(false)

const { shouldCloseOnOutsideClick } = useSelfOverlayLayer(dropdownVisible, {
  isOpen: () => dropdownVisible.value,
  close: () => closeDropdown(),
  el: () => floatingRef.value,
  extraEls: [() => referenceRef.value, () => sheetRef.value],
  zIndex: () => zIndex.value,
})

async function openDropdown() {
  if (isDisabled.value || dropdownVisible.value) return
  nextZIndex()
  popperMounted.value = true
  await nextTick()
  dropdownVisible.value = true
  emit('visible-change', true)
  if (isMobilePlatform.value) return
  await nextTick()
  await activateFloating()
  await nextTick()
  if (props.filterable) {
    inputRef.value?.focus?.()
  } else {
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
  isFocused.value = false
}

function handleFocusIn() {
  if (isDisabled.value) return
  isFocused.value = true
  emit('focus')
}

function handleFocusOut(e) {
  const to = e.relatedTarget
  if (to && (referenceRef.value?.contains(to) || floatingRef.value?.contains(to))) return
  if (isDisabled.value) return
  isFocused.value = false
  emit('blur')
  triggerFormValidate(formItem, 'blur')
}

function toggleDropdown() {
  dropdownVisible.value ? closeDropdown() : openDropdown()
}

function handleClick() {
  if (isDisabled.value) return
  toggleDropdown()
}

function handleTriggerKeydown(e) {
  if (e.target !== e.currentTarget) return
  if (isDisabled.value || dropdownVisible.value) return
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
    e.preventDefault()
    openDropdown()
  }
}

const { stop: stopClickOutside } = useClickOutside(
  [referenceRef, floatingRef, sheetRef],
  (e) => {
    if (shouldCloseOnOutsideClick(e)) closeDropdown()
  },
  true
)
onBeforeUnmount(stopClickOutside)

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

function wrapValue(v) {
  const opt = allOptions.value.find((o) => o.value === v)
  return { value: v, label: opt ? opt.label : String(v ?? '') }
}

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
  emitValue(props.multiple ? [] : '')
  emit('clear')
  closeDropdown()
}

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

const keyboardIndex = ref(-1)

function visibleOptionList() {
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
    if (!props.multiple && hasSelection.value) {
      const list = visibleOptionList()
      const idx = list.findIndex((o) => o.value === selectedValues.value[0])
      if (idx >= 0) {
        keyboardIndex.value = idx
        hoveringOption.value = list[idx] ?? null
        if (isDataMode.value && props.virtual) {
          nextTick(() => virtualListRef.value?.scrollTo(idx))
        }
      }
    }
  }
})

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
  blur: () => {
    closeDropdown()
    referenceRef.value?.blur?.()
  },
  toggleDropdown,
  clearSelection: handleClear,
  updateDropdown: update,
})
</script>

<style src="./style.css"></style>
