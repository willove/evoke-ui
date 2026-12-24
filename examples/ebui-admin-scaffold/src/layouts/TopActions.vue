<template>
  <div class="adm-actions">
    <!-- 全局搜索（Ctrl / ⌘ + K） -->
    <button
      type="button"
      class="adm-actions__search"
      :title="t('bar.search')"
      :aria-label="t('bar.search')"
      @click="$emit('search')"
    >
      <eb-icon name="search" :size="15" />
      <span class="adm-actions__search-text">{{ t('bar.search') }}</span>
      <kbd class="adm-actions__kbd">⌘K</kbd>
    </button>

    <!-- 通知中心（未读角标 + 真实通知列表 + 全部标为已读） -->
    <eb-popover placement="bottom-end" :width="320" trigger="click">
      <button
        type="button"
        class="adm-actions__icon-btn adm-actions__notice-btn"
        :aria-label="t('bar.notice')"
        :title="t('bar.notice')"
      >
        <eb-icon name="notification" :size="17" />
        <span v-if="unreadCount" class="adm-actions__badge">{{ unreadCount }}</span>
      </button>
      <template #content>
        <div class="adm-notice">
          <div class="adm-notice__head">
            <span class="adm-notice__heading">{{ t('bar.notice') }}</span>
            <eb-button
              v-if="unreadCount"
              text
              type="primary"
              size="small"
              class="adm-notice__mark-btn"
              @click="markAllRead"
            >
              {{ t('bar.markAllRead') }}
            </eb-button>
          </div>
          <div v-if="!notices.length" class="adm-notice__empty">{{ t('bar.noNotice') }}</div>
          <div v-else class="adm-notice__list">
            <div
              v-for="item in notices"
              :key="item.id"
              class="adm-notice__item"
              :class="{ 'is-unread': !item.read }"
              @click="markRead(item.id)"
            >
              <span class="adm-notice__dot" :class="`is-${item.type}`" />
              <div class="adm-notice__body">
                <p class="adm-notice__title">{{ item.titleKey ? t(item.titleKey) : item.title }}</p>
                <p v-if="item.messageKey || item.message" class="adm-notice__msg">
                  {{ item.messageKey ? t(item.messageKey) : item.message }}
                </p>
              </div>
              <span class="adm-notice__time">{{ item.time }}</span>
            </div>
          </div>
          <div v-if="notices.length" class="adm-notice__foot">
            <eb-button text size="small" @click="clearNotices">{{ t('bar.clearNotice') }}</eb-button>
          </div>
        </div>
      </template>
    </eb-popover>

    <!-- 明暗切换 -->
    <button
      type="button"
      class="adm-actions__icon-btn"
      :title="t('bar.dark')"
      :aria-label="t('bar.dark')"
      @click="toggleDark"
    >
      <eb-icon :name="isDark ? 'sunny' : 'moon'" :size="17" />
    </button>

    <!-- 中英切换 -->
    <button
      type="button"
      class="adm-actions__icon-btn adm-actions__lang-btn"
      :title="t('bar.language')"
      :aria-label="t('bar.language')"
      @click="toggleLocale"
    >
      <eb-icon name="translate" :size="16" />
      <span class="adm-actions__lang">{{ isZh ? 'EN' : '中' }}</span>
    </button>

    <!-- 用户菜单：个人资料 + 偏好设置（主题/布局入口） -->
    <eb-dropdown placement="bottom-end" class="adm-actions__user" @command="onUserCommand">
      <template #trigger>
        <span class="adm-actions__avatar">{{ isZh ? '林' : 'A' }}</span>
      </template>
      <template #dropdown>
        <div class="adm-user-menu">
          <div class="adm-user-menu__meta">
            <p class="adm-user-menu__name">{{ t('bar.userName') }}</p>
            <p class="adm-user-menu__role">{{ t('bar.userRole') }}</p>
          </div>
          <eb-dropdown-menu>
            <eb-dropdown-item command="profile" icon="user" :label="t('bar.profile')" />
            <eb-dropdown-item command="settings" icon="setting" :label="t('bar.preferences')" />
          </eb-dropdown-menu>
        </div>
      </template>
    </eb-dropdown>
  </div>
</template>

<script setup>
/**
 * 顶栏动作区：全局搜索入口 / 通知中心 / 明暗切换 / 语言切换 / 用户菜单（含偏好设置入口）
 */
import { useRouter } from 'vue-router'
import { useSettings } from '../settings'

const emit = defineEmits(['search', 'settings'])

const router = useRouter()
const { t, notices, unreadCount, markRead, markAllRead, clearNotices, toggleLocale, isZh, isDark, toggleDark } =
  useSettings()

function onUserCommand(command) {
  if (command === 'profile') router.push('/form/profile')
  if (command === 'settings') emit('settings')
}
</script>
