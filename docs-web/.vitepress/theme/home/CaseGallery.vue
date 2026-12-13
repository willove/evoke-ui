<script setup>
/**
 * CaseGallery — 首页「案例」区：一大三小的整页缩略画廊
 * 四套案例站都是按桌面宽度（1152）排版的真实整页，这里各自等比缩进浏览器壳：
 * 左侧主位看细节，右侧三张看广度。四套都是异步分包，首屏渲染不阻塞。
 */
import { defineAsyncComponent } from 'vue'
import BrowserFrame from './BrowserFrame.vue'

const Sites = {
  corporate: defineAsyncComponent(() => import('../case-sites/CorporateSite.vue')),
  blog: defineAsyncComponent(() => import('../case-sites/BlogSite.vue')),
  notes: defineAsyncComponent(() => import('../case-sites/NotesSite.vue')),
  ai: defineAsyncComponent(() => import('../case-sites/AiFirstScreen.vue')),
}

const CASES = [
  { key: 'corporate', name: '企业官网', url: 'www.cumubase.cn', count: 14, page: '/cases/corporate', live: '/cases/live/corporate' },
  { key: 'blog', name: '个人博客', url: 'shanyue.blog', count: 10, page: '/cases/blog', live: '/cases/live/blog' },
  { key: 'notes', name: '云笔记工作台', url: 'notes.cumubase.cn', count: 12, page: '/cases/notes', live: '/cases/live/notes' },
  { key: 'ai', name: 'AI 产品首屏', url: 'ai.cumubase.cn', count: 3, page: '/cases/ai-landing', live: '/cases/live/ai-landing' },
]
const lead = CASES[0]
const side = CASES.slice(1)

</script>

<template>
  <div class="cg">
    <div class="cg__lead">
      <BrowserFrame :url="lead.url" :viewport="1152" :crop="940">
        <template #tools>
          <a class="cg-open" :href="lead.live">打开完整站<EvIcon name="external-link" :size="14" /></a>
        </template>
        <component :is="Sites[lead.key]" />
      </BrowserFrame>
      <a class="cg-cap" :href="lead.page">
        <b>{{ lead.name }}</b><span>{{ lead.count }} 个组件</span>
        <EvIcon name="arrow-right" :size="16" />
      </a>
    </div>
    <div class="cg__side">
      <BrowserFrame
        v-for="c in side"
        :key="c.key"
        compact
        :url="c.url"
        :viewport="1152"
        :crop="410"
      >
        <template #tools>
          <a class="cg-open" :href="c.page">{{ c.name }}<EvIcon name="arrow-right" :size="14" /></a>
        </template>
        <component :is="Sites[c.key]" />
      </BrowserFrame>
    </div>
  </div>
</template>

<style scoped>
.cg {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--ev-space-4);
  align-items: stretch;
}

.cg__side {
  display: grid;
  grid-auto-rows: min-content;
  gap: var(--ev-space-4);
  align-content: space-between;
}

.cg-open {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--ev-font-size-sm);
  font-weight: var(--ev-font-weight-medium);
  white-space: nowrap;
  color: var(--ev-color-primary);
}

.cg-cap {
  display: flex;
  align-items: center;
  gap: var(--ev-space-3);
  margin-top: var(--ev-space-3);
  color: var(--ev-text-primary);
}

.cg-cap b {
  font-size: var(--ev-font-size-md);
  font-weight: var(--ev-display-weight-strong);
}

.cg-cap span {
  flex: 1;
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}

.cg-cap .ev-icon {
  color: var(--ev-text-secondary);
  transition: transform var(--ev-duration-base) var(--ev-ease-smooth), color var(--ev-duration-base) var(--ev-ease-in-out);
}

.cg-cap:hover .ev-icon {
  color: var(--ev-color-primary);
  transform: translateX(3px);
}

@media (max-width: 959px) {
  .cg {
    grid-template-columns: 1fr;
  }

  .cg__side {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .cg__side {
    grid-template-columns: 1fr;
  }
}
</style>
