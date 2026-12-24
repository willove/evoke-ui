<template>
  <div class="adm-side-foot" :class="{ 'is-compact': compact || !showCollapse }">
    <button
      v-if="!compact"
      type="button"
      class="adm-side-foot__user"
      @click="router.push('/form/profile')"
    >
      <span class="adm-side-foot__avatar">{{ isZh ? '林' : 'A' }}</span>
      <span class="adm-side-foot__meta">
        <span class="adm-side-foot__name">{{ t('bar.userName') }}</span>
        <span class="adm-side-foot__role">{{ t('bar.userRole') }}</span>
      </span>
    </button>
    <div class="adm-side-foot__actions" :class="{ 'is-centered': compact }">
      <button
        type="button"
        class="adm-aside__foot-btn adm-aside__settings-btn"
        :title="t('settings.title')"
        :aria-label="t('settings.title')"
        @click="$emit('settings')"
      >
        <eb-icon name="setting" :size="17" />
      </button>
      <button
        v-if="showCollapse"
        type="button"
        class="adm-aside__foot-btn"
        :title="compact ? t('bar.expand') : t('bar.collapse')"
        :aria-label="compact ? t('bar.expand') : t('bar.collapse')"
        @click="$emit('toggle-collapse')"
      >
        <eb-icon :name="compact ? 'expand' : 'fold'" :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useSettings } from '../settings'

defineProps({
  compact: { type: Boolean, default: false },
  showCollapse: { type: Boolean, default: true },
})

defineEmits(['settings', 'toggle-collapse'])

const router = useRouter()
const { t, isZh } = useSettings()
</script>
