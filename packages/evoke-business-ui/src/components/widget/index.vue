<template>
  <section
    class="eb-ng-widget"
    :class="{ 'is-flush': flush, 'is-stacked': stacked === true, 'no-stacked': stacked === false }"
  >
    <header class="eb-ng-widget__header">
      <div class="eb-ng-widget__heading">
        <eb-icon v-if="icon" class="eb-ng-widget__icon" :name="icon" :size="16" />
        <h3 class="eb-ng-widget__title">{{ title }}</h3>
        <span v-if="caption" class="eb-ng-widget__caption">{{ caption }}</span>
      </div>
      <div v-if="$slots.actions" class="eb-ng-widget__actions">
        <slot name="actions" />
      </div>
      <div v-else-if="expandable || menu.length" class="eb-ng-widget__tools">
        <button
          v-if="expandable"
          class="eb-ng-widget__tool"
          type="button"
          :aria-label="expanded ? '还原挂件' : '放大挂件'"
          :aria-pressed="expanded"
          @click="emit('expand')"
        >
          <eb-icon :name="expanded ? 'contract' : 'fullscreen'" :size="14" />
        </button>
        <eb-dropdown v-if="menu.length" trigger="click" @command="emit('menu-command', $event)">
          <button class="eb-ng-widget__tool" type="button" aria-label="更多挂件操作">
            <eb-icon name="more" :size="14" />
          </button>
          <template #dropdown>
            <eb-dropdown-menu>
              <eb-dropdown-item
                v-for="item in menu"
                :key="item.command"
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
    <div class="eb-ng-widget__body">
      <slot />
    </div>
  </section>
</template>

<script setup>
/**
 * EbWidget — NG 挂件卡
 * 图标标题 + 可选说明 + 右上角工具位的卡片壳，正文由使用方填充。
 * expandable 提供「放大 / 还原」，menu 提供溢出菜单；actions 槽位可整体替换工具位。
 * stacked 是三态：true 强制带叠纸边，false 强制不带，不传时跟随外层的 data-eb-ng-stack。
 */
import EbIcon from '../icon/index.vue'
import EbDropdown from '../dropdown/index.vue'
import EbDropdownMenu from '../dropdown/menu.vue'
import EbDropdownItem from '../dropdown/item.vue'

defineProps({
  title: { type: String, required: true },
  caption: { type: String, default: '' },
  icon: { type: String, default: '' },
  /** 正文贴底不留内边距：图表类挂件让绘图区延伸到卡片底缘 */
  flush: { type: Boolean, default: false },
  expandable: { type: Boolean, default: false },
  expanded: { type: Boolean, default: false },
  /** 叠纸边：true 强制开，false 强制关，不传跟随外层开关 */
  stacked: { type: Boolean, default: undefined },
  /** 溢出菜单项：{ command, label, icon } */
  menu: { type: Array, default: () => [] },
})

const emit = defineEmits(['expand', 'menu-command'])
</script>

<style src="./style.css"></style>
