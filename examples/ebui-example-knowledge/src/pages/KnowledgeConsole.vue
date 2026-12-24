<template>
  <eb-app-shell
    title="云眠数科"
    subtitle="知识空间"
    logo-text="云"
    :collapsed="collapsed"
    :is-dark="isDark"
    :active-menu="activeMenu"
    :active-title="activeTitle"
    :breadcrumb-items="[{ label: '知识空间' }, { label: activeTitle }]"
    :searchable="false"
    @update:collapsed="collapsed = $event"
  >
    <template #menu>
      <eb-menu-item index="docs" @click="switchView('docs')">
        <eb-icon name="book" :size="16" />
        <span>知识文档</span>
      </eb-menu-item>
      <eb-menu-item index="faq" @click="switchView('faq')">
        <eb-icon name="question-circle" :size="16" />
        <span>问答库</span>
      </eb-menu-item>
      <eb-menu-item index="graph" @click="switchView('graph')">
        <eb-icon name="cluster" :size="16" />
        <span>知识图谱</span>
      </eb-menu-item>
    </template>

    <template #topbar-actions>
      <eb-popover placement="bottom-end" :width="320" trigger="click">
        <button type="button" class="kb-notice-btn" aria-label="文档通知">
          <eb-badge :value="unreadCount" :max="99" :hidden="!unreadCount">
            <eb-icon name="bell" :size="18" />
          </eb-badge>
        </button>
        <template #content>
          <div class="kb-notices">
            <div class="kb-notices__head">
              <strong>文档更新通知</strong>
              <eb-button text type="primary" size="small" :disabled="!unreadCount" @click="markAllRead">全部已读</eb-button>
            </div>
            <button
              v-for="item in notices"
              :key="item.id"
              type="button"
              class="kb-notice-item"
              @click="openNotice(item)"
            >
              <span class="kb-notice-item__title" :class="{ 'is-unread': item.unread }">{{ item.title }}</span>
              <span class="kb-notice-item__time">{{ item.time }}</span>
            </button>
          </div>
        </template>
      </eb-popover>
      <div class="kb-user">
        <eb-avatar :size="28">知</eb-avatar>
        <span class="kb-user__name">林晓</span>
      </div>
    </template>

    <DocsCenter v-if="activeMenu === 'docs'" ref="docsRef" />
    <FaqBank v-else-if="activeMenu === 'faq'" />
    <KnowledgeGraph v-else-if="activeMenu === 'graph'" @open-doc="openDocFromOutside" />
  </eb-app-shell>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { useDarkMode } from '@wil-works/evoke-business-ui'
import DocsCenter from './modules/DocsCenter.vue'
import FaqBank from './modules/FaqBank.vue'
import KnowledgeGraph from './modules/KnowledgeGraph.vue'

const { isDark } = useDarkMode()

const collapsed = ref(false)
const activeMenu = ref('docs')
const docsRef = ref(null)

const notices = reactive([
  { id: 1, title: '沈从文 更新了《数据看板配置从入门到精通》', docId: 'KB-101', time: '20 分钟前', unread: true },
  { id: 2, title: '林晓 更新了《权限配置最佳实践：RBAC 落地方案》', docId: 'KB-121', time: '2 小时前', unread: true },
  { id: 3, title: '《大数据量列表的性能优化清单》已提交评审', docId: 'KB-411', time: '昨天 17:40', unread: true },
])

const unreadCount = computed(() => notices.filter((n) => n.unread).length)
const MENU_TITLES = { docs: '知识文档', faq: '问答库', graph: '知识图谱' }
const activeTitle = computed(() => MENU_TITLES[activeMenu.value] ?? '知识文档')

function switchView(index) {
  activeMenu.value = index
}

async function openDocFromOutside(docId) {
  activeMenu.value = 'docs'
  await nextTick()
  docsRef.value?.openDocById?.(docId)
}

function openNotice(item) {
  item.unread = false
  openDocFromOutside(item.docId)
}

function markAllRead() {
  notices.forEach((n) => { n.unread = false })
}
</script>

<style scoped>
.kb-notice-btn {
  width: 32px;
  height: 32px;
  display: inline-grid;
  place-items: center;
  padding: 0;
  color: var(--eb-text-secondary);
  background: transparent;
  border: 0;
  border-radius: var(--eb-radius-control);
  cursor: pointer;
}
.kb-notice-btn:hover {
  background: var(--eb-surface-hover);
}
.kb-user {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  margin-left: var(--eb-space-2);
}
.kb-user__name {
  font-size: var(--eb-font-body);
  color: var(--eb-text);
}
.kb-notices__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--eb-space-2);
  border-bottom: 1px solid var(--eb-border);
}
.kb-notice-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: var(--eb-space-2) var(--eb-space-1);
  text-align: left;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--eb-border);
  cursor: pointer;
}
.kb-notice-item:last-child {
  border-bottom: 0;
}
.kb-notice-item:hover {
  background: var(--eb-surface-hover);
}
.kb-notice-item__title {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
  line-height: 1.5;
}
.kb-notice-item__title.is-unread {
  color: var(--eb-text);
  font-weight: 600;
}
.kb-notice-item__time {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
</style>
