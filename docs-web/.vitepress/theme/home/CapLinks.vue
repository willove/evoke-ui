<script setup>
/**
 * CapLinks — 样张格底部的组件名说明行，每个名字即文档入口
 * 独立成组件：首页是运行时编译的 markdown 模板，插槽内 v-for 的别名解析不可靠
 */
import { computed } from 'vue'

const props = defineProps({
  /** 组件名列表（与 families.links 同一套 slug） */
  names: { type: Array, default: () => [] },
})

const MOBILE_RE = new Set(['nav-bar', 'action-sheet', 'tabbar', 'pull-refresh', 'load-more'])

function linkPath(name) {
  if (name === 'switch-comp') return '/components/switch'
  if (MOBILE_RE.has(name)) return '/mobile/components/' + name
  return '/components/' + name
}

const links = computed(() => props.names.map((n) => ({ name: n, path: linkPath(n) })))
</script>

<template>
  <div class="home-cap">
    <a v-for="c in links" :key="c.name" :href="c.path">{{ c.name }}</a>
  </div>
</template>
