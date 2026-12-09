<template>
  <header class="example-live__bar">
    <a class="example-live__back" :href="pageHref('/examples/')" @click.prevent="go('/examples/')">
      <Icon name="back" :size="14" />
      返回文档站
    </a>
    <div class="example-live__divider" />
    <span class="example-live__brand">
      <Icon name="layers" :size="14" />
      示例中心
    </span>
    <div class="example-live__switch">
      <eb-segmented :model-value="current" :options="options" size="small" @change="onChange" />
    </div>
    <span class="example-live__spacer" />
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
 * 示例子站点微型顶栏 —— /examples/live/* 专用。
 * 左侧返回文档站，中间用 eb-segmented 在各示例间切换（SPA 导航，不整页刷新），
 * 右侧暗色切换与文档站共用 localStorage 'bd-dark'（DocLayout 挂载时会读取应用）。
 */
import { computed, onMounted, ref } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import Icon from './Icon.vue'
import { pageHref } from './pageHref.js'
import { LIVE_EXAMPLES, exampleName } from './meta.js'

const props = defineProps({
  current: { type: String, default: '' },
})

const router = useRouter()
const { site } = useData()
const isOldSite = computed(() => Boolean(site.value.themeConfig?.oldSite))
/** 有 NG 版的示例在两站名字不同（如主站「订单审批」、旧版存档站「报销审批」） */
const options = computed(() =>
  LIVE_EXAMPLES.map((e) => ({ label: exampleName(e, isOldSite.value), value: e.key })),
)

const isDark = ref(false)
onMounted(() => {
  // 与 DocLayout 共用 bd-dark 存储（html.dark 类由 DocLayout 挂载时统一应用）
  // 图标状态以实际 class 为准：没切过的用户跟随的是系统/站点引导结果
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
  const target = LIVE_EXAMPLES.find((e) => e.key === key)
  if (target && target.key !== props.current) go(target.path)
}

/** 站内单页跳转带上站点前缀（旧版存档站挂在 /old/ 下，裸路径会跳回正式主站） */
function go(path) {
  router.go(withBase(path))
}
</script>
