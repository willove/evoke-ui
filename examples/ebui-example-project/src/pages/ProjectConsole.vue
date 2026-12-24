<template>
  <eb-app-shell
    title="云眠数科"
    subtitle="研发协作"
    logo-text="云"
    :collapsed="collapsed"
    :is-dark="isDark"
    :active-menu="activeMenu"
    :active-title="activeTitle"
    :breadcrumb-items="[{ label: '研发协作' }, { label: activeTitle }]"
    :searchable="false"
    @update:collapsed="collapsed = $event"
  >
    <template #menu>
      <eb-menu-item index="overview" @click="switchView('overview')">
        <eb-icon name="dashboard" :size="16" />
        <span>项目总览</span>
      </eb-menu-item>
      <eb-menu-item index="plan" @click="switchView('plan')">
        <eb-icon name="hourglass" :size="16" />
        <span>进度计划</span>
      </eb-menu-item>
      <eb-menu-item index="usage" @click="switchView('usage')">
        <eb-icon name="percentage" :size="16" />
        <span>团队用量</span>
      </eb-menu-item>
    </template>

    <template #topbar-actions>
      <eb-popover placement="bottom-end" :width="320" trigger="click">
        <button type="button" class="pj-notice-btn" aria-label="项目通知">
          <eb-badge :value="unreadCount" :max="99" :hidden="!unreadCount">
            <eb-icon name="bell" :size="18" />
          </eb-badge>
        </button>
        <template #content>
          <div class="pj-notices">
            <div class="pj-notices__head">
              <strong>项目动态</strong>
              <eb-button text type="primary" size="small" :disabled="!unreadCount" @click="markAllRead">全部已读</eb-button>
            </div>
            <button
              v-for="item in notices"
              :key="item.id"
              type="button"
              class="pj-notice-item"
              :class="{ 'is-unread': item.unread }"
              @click="openNotice(item)"
            >
              <span class="pj-notice-item__title">{{ item.title }}</span>
              <span class="pj-notice-item__time">{{ item.time }}</span>
            </button>
          </div>
        </template>
      </eb-popover>
      <div class="pj-user">
        <eb-avatar :size="28">研</eb-avatar>
        <span class="pj-user__name">沈从文</span>
      </div>
    </template>

    <ProjectsOverview v-if="activeMenu === 'overview'" @open-plan="openPlan" />
    <SprintPlan v-else-if="activeMenu === 'plan'" ref="planRef" />
    <TeamUsage v-else-if="activeMenu === 'usage'" />
  </eb-app-shell>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useDarkMode } from '@wil-works/evoke-business-ui'
import ProjectsOverview from './modules/ProjectsOverview.vue'
import SprintPlan from './modules/SprintPlan.vue'
import TeamUsage from './modules/TeamUsage.vue'

const { isDark } = useDarkMode()

const collapsed = ref(false)
const activeMenu = ref('overview')
const planRef = ref(null)

const notices = reactive([
  { id: 1, title: 'CRM 客户管理平台：迭代开发进入联调阶段', time: '10 分钟前', unread: true, projectId: 1 },
  { id: 2, title: '数据中台治理专项：新增 3 条质量稽核任务', time: '1 小时前', unread: true, projectId: 2 },
  { id: 3, title: '移动端 App 3.0 重构：框架搭建已完成 30%', time: '昨天 18:20', unread: true, projectId: 3 },
])

const unreadCount = computed(() => notices.filter((n) => n.unread).length)
const MENU_TITLES = { overview: '项目总览', plan: '进度计划', usage: '团队用量' }
const activeTitle = computed(() => MENU_TITLES[activeMenu.value] ?? '项目总览')

function switchView(index) {
  activeMenu.value = index
}

function openPlan(projectId) {
  activeMenu.value = 'plan'
  requestAnimationFrame(() => planRef.value?.selectProject?.(projectId))
}

function openNotice(item) {
  item.unread = false
  openPlan(item.projectId)
}

function markAllRead() {
  notices.forEach((n) => { n.unread = false })
}
</script>

<style scoped>
.pj-notice-btn {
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
.pj-notice-btn:hover {
  background: var(--eb-surface-hover);
}
.pj-user {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  margin-left: var(--eb-space-2);
}
.pj-user__name {
  font-size: var(--eb-font-body);
  color: var(--eb-text);
}
.pj-notices__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--eb-space-2);
  border-bottom: 1px solid var(--eb-border);
}
.pj-notice-item {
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
.pj-notice-item:last-child {
  border-bottom: 0;
}
.pj-notice-item:hover {
  background: var(--eb-surface-hover);
}
.pj-notice-item__title {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
}
.pj-notice-item.is-unread .pj-notice-item__title {
  color: var(--eb-text);
  font-weight: 600;
}
.pj-notice-item__time {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
</style>
