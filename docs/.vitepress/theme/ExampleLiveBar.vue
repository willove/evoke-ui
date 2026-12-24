<template>
  <header class="example-live__bar">
    <a class="example-live__back" :href="pageHref('/examples/')" @click.prevent="go('/examples/')">
      <Icon name="back" :size="14" />
      <span class="example-live__back-text">返回模板目录</span>
    </a>
    <div class="example-live__divider" />
    <span class="example-live__brand">
      <Icon name="layers" :size="14" />
      实时预览
    </span>
    <div class="example-live__switch">
      <eb-select
        :model-value="current"
        :options="options"
        size="small"
        class="example-live__select"
        @update:model-value="onChange"
      />
    </div>
    <span v-if="currentEntry" class="example-live__kind">{{ currentEntry.kindLabel }}</span>
    <span class="example-live__spacer" />
    <a
      v-if="currentEntry?.guidePath"
      class="example-live__link"
      :href="pageHref(currentEntry.guidePath)"
      @click.prevent="go(currentEntry.guidePath)"
    >使用说明</a>
    <a
      v-if="currentEntry"
      class="example-live__link example-live__link--source"
      :href="currentEntry.sourceUrl"
      target="_blank"
      rel="noopener noreferrer"
    >源码</a>
    <button
      class="example-live__dark"
      type="button"
      :aria-label="isDark ? '切换到浅色' : '切换到深色'"
      @click="toggleDark"
    >
      <Icon :name="isDark ? 'sun' : 'moon'" :size="15" />
    </button>
  </header>
</template>

<script setup>
/**
 * 全屏预览微型顶栏 —— /examples/live/* 专用。
 * 由 templates.mjs 单一目录驱动：显式标注「场景模板 / 配方骨架」，提供紧凑切换器、说明页与源码链接。
 */
import { computed, onMounted, ref } from 'vue'
import { useRouter, withBase } from 'vitepress'
import Icon from './Icon.vue'
import { pageHref } from './pageHref.js'
import { LIVE_TEMPLATE_ITEMS, findTemplateByLiveKey } from '../templates.mjs'

const props = defineProps({
  current: { type: String, default: '' },
})

const router = useRouter()
const currentEntry = computed(() => findTemplateByLiveKey(props.current))
const options = computed(() =>
  LIVE_TEMPLATE_ITEMS.map((item) => ({
    label: item.kind === 'skeleton' ? `${item.name}（骨架）` : item.name,
    value: item.key,
  })),
)

const isDark = ref(false)
onMounted(() => {
  isDark.value = document.documentElement.classList.contains('dark')
})

function toggleDark() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  try {
    localStorage.setItem('bd-dark', isDark.value ? '1' : '0')
  } catch {
    /* 隐私模式静默 */
  }
}

function onChange(key) {
  const target = LIVE_TEMPLATE_ITEMS.find((item) => item.key === key)
  if (target && target.key !== props.current) go(target.livePath)
}

/** 站内单页跳转带上站点前缀，避免硬编码绝对路径绕过 VitePress base */
function go(path) {
  router.go(withBase(path))
}
</script>
