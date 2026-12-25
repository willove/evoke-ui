<template>
  <div class="adm-side-foot" :class="{ 'is-compact': compact || !showCollapse }">
    <div v-if="!compact" class="side-report">
      <p class="side-report__title">{{ t('sideReport.title') }}</p>
      <p class="side-report__desc">{{ t('sideReport.desc') }}</p>
      <eb-button size="small" class="sr-cta side-report-btn" style="width: 100%" data-testid="export-brief-btn" @click="exportBrief">{{ t('sideReport.cta') }}</eb-button>
    </div>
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
import { orders } from '../data/orders'
import { downloadCsv } from '../utils/csv'

defineProps({
  compact: { type: Boolean, default: false },
  showCollapse: { type: Boolean, default: true },
})

defineEmits(['settings', 'toggle-collapse'])

const router = useRouter()
const { t, isZh, notify } = useSettings()

function exportBrief() {
  const statusLabel = (state) => t(`orders.state${state[0].toUpperCase()}${state.slice(1)}`)
  const headers = [t('orders.colState'), t('dash.kpiOrders'), t('orders.colAmount')]
  const rows = ['pending', 'paid', 'shipped'].map((state) => {
    const matched = orders.filter((order) => order.state === state)
    const amount = matched.reduce((sum, order) => sum + Number(order.amount || 0), 0)
    return [statusLabel(state), matched.length, amount]
  })
  const totalAmount = orders.reduce((sum, order) => sum + Number(order.amount || 0), 0)
  rows.push([t('list.filterAll'), orders.length, totalAmount])
  downloadCsv('weekly-brief.csv', headers, rows)
  notify({ type: 'success', title: t('sideReport.done') })
}
</script>

<style scoped>
.side-report {
  background: var(--eb-surface-subtle);
  border-radius: var(--eb-radius-panel);
  padding: var(--eb-space-3);
}
.side-report__title {
  margin: 0;
  color: var(--eb-text);
  font-size: var(--eb-font-small);
  font-weight: 600;
}
.side-report__desc {
  margin: var(--eb-space-1) 0 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-micro);
}
.side-report-btn {
  margin-top: var(--eb-space-2);
}
</style>
