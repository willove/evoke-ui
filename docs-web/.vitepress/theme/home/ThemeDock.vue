<script setup>
/**
 * ThemeDock — 首屏「整页换装」控制台（嵌在浏览器壳标题栏右侧）
 * 三条轴互斥关系与主题定制器一致：点氛围清品牌色；色点叠在氛围之上覆盖主色。
 * 它改的是 html 上的 --ev-* 令牌，所以换的是包括导航栏在内的整个官网——这正是产品本身。
 */
import { computed } from 'vue'
import { useThemeConfig } from '../../../../packages/evoke-ui/src/composables/useThemeConfig'
import { EV_MOOD_PRESETS, EV_COLOR_PRESETS } from '../../../../packages/evoke-ui/src/presets'

const { config, setPrimary, setMood } = useThemeConfig()

const moods = [{ value: '', label: '默认' }, ...Object.entries(EV_MOOD_PRESETS).map(([k, m]) => ({ value: k, label: m.label }))]
const colors = Object.values(EV_COLOR_PRESETS)

const activeMood = computed({
  get: () => config.mood,
  set: (key) => {
    setPrimary('')
    setMood(key)
  },
})

function applyColor(hex) {
  // 再点一次已选中的色点 = 取消，回到氛围自带的主色
  if (config.primary && config.primary.toLowerCase() === hex.toLowerCase()) setPrimary('')
  else setPrimary(hex)
}
</script>

<template>
  <div class="td" role="group" aria-label="整页换装">
    <EvTabs capsule size="small" class="td__moods" :items="moods" v-model="activeMood" />
    <span class="td__sep" aria-hidden="true"></span>
    <div class="td__dots" role="group" aria-label="品牌色">
      <button
        v-for="c in colors"
        :key="c.primary"
        type="button"
        class="td__dot"
        :class="{ 'is-active': config.primary && config.primary.toLowerCase() === c.primary.toLowerCase() }"
        :style="{ '--td-dot': c.primary }"
        :aria-label="'品牌色 ' + c.label"
        :aria-pressed="!!(config.primary && config.primary.toLowerCase() === c.primary.toLowerCase())"
        :title="c.label"
        @click="applyColor(c.primary)"
      ></button>
    </div>
    <span class="td__sep" aria-hidden="true"></span>
    <EvThemeToggle size="small" />
    <EvButton size="small" variant="ghost" icon-right="arrow-right" href="/guide/customizer" class="td__more">定制</EvButton>
  </div>
</template>

<style scoped>
.td {
  display: flex;
  align-items: center;
  gap: var(--ev-space-3);
  min-width: 0;
}

.td__moods {
  flex-shrink: 0;
}

.td__moods :deep(.ev-tabs__item) {
  white-space: nowrap;
}

.td__sep {
  flex-shrink: 0;
  width: 1px;
  height: 18px;
  background: var(--ev-border-color);
}

.td__dots {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.td__dot {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 2px solid var(--ev-bg-container);
  border-radius: var(--ev-radius-circle);
  background: var(--td-dot);
  box-shadow: 0 0 0 1px var(--ev-border-color);
  cursor: pointer;
  transition: box-shadow var(--ev-duration-fast) var(--ev-ease-in-out);
}

.td__dot:hover {
  box-shadow: 0 0 0 1px var(--ev-border-color-dark);
}

.td__dot.is-active {
  box-shadow: 0 0 0 2px var(--td-dot);
}

.td__more {
  flex-shrink: 0;
  padding-inline: var(--ev-space-2);
}

@media (max-width: 1199px) {
  .td {
    flex-wrap: wrap;
    row-gap: var(--ev-space-2);
  }

  .td__sep {
    display: none;
  }

  .td__moods {
    overflow-x: auto;
  }
}

@media (max-width: 767px) {
  .td__moods {
    flex: 1 1 100%;
  }
}
</style>
