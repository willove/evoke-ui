<template>
  <div class="tu-page">
    <div class="tu-toolbar">
      <p class="tu-lead">当前套餐：{{ planName }} · 配额随计费周期自动重置</p>
      <eb-button @click="openPlanDialog">
        <eb-icon name="level" :size="14" />
        调整套餐额度
      </eb-button>
    </div>

    <div class="tu-kpis">
      <div v-for="item in kpis" :key="item.label" class="tu-kpi">
        <span class="tu-kpi__label">{{ item.label }}</span>
        <div class="tu-kpi__value">{{ item.value }}</div>
        <span class="tu-kpi__desc">{{ item.desc }}</span>
      </div>
    </div>

    <eb-section-card title="资源额度">
      <div class="tu-quotas">
        <div v-for="q in quotas" :key="q.id" class="tu-quota">
          <div class="tu-quota__title">
            <eb-icon :name="q.icon" :size="14" />
            <span>{{ q.name }}</span>
          </div>
          <eb-credits-progress
            :used="q.used"
            :total="q.total"
            :refresh-date="q.refreshDate"
            :refresh-label="q.refreshLabel"
            size="small"
          />
        </div>
      </div>
    </eb-section-card>

    <eb-section-card title="成员消耗明细">
      <template #extra>
        <eb-input v-model="keyword" placeholder="搜索成员或部门" clearable style="width: 220px">
          <template #prefix><eb-icon name="search" :size="14" /></template>
        </eb-input>
      </template>
      <eb-data-table
        :operations-width="120"
        :operations-fixed="false"
        :columns="columns"
        :data="filteredMembers"
        :show-pagination="false"
        :show-total="false"
      >
        <template #name="{ row }">
          <eb-cell-stack :main="row.name" :sub="row.dept + ' · ' + row.role" />
        </template>
        <template #credits="{ row }">
          <div class="tu-credits">
            <eb-progress :percentage="Math.min(100, Math.round((row.credits / row.creditsTotal) * 100))" :stroke-width="8" />
            <span class="tu-credits__num">{{ row.credits }} / {{ row.creditsTotal }}</span>
          </div>
        </template>
        <template #seat="{ row }">
          <eb-status-tag :value="row.seat" :statuses="SEAT_STATUS" />
        </template>
        <template #operations="{ row }">
          <eb-button
            text
            :type="row.seat === 'idle' ? 'primary' : 'danger'"
            size="small"
            @click="toggleSeat(row)"
          >
            {{ row.seat === 'idle' ? '激活席位' : '释放席位' }}
          </eb-button>
        </template>
      </eb-data-table>
    </eb-section-card>

    <eb-dialog v-model="planVisible" title="调整套餐额度" width="480px">
      <eb-form label-width="88px">
        <eb-form-item label="套餐档位">
          <eb-radio-group v-model="planChoice">
            <eb-radio label="standard">标准团队版</eb-radio>
            <eb-radio label="enterprise">企业旗舰版</eb-radio>
          </eb-radio-group>
        </eb-form-item>
        <eb-form-item label="AI 额度">
          <eb-input-number v-model="customAiTotal" :min="1000" :step="1000" />
          <span class="tu-plan-tip">Credits / 月</span>
        </eb-form-item>
      </eb-form>
      <p class="tu-plan-desc">{{ planPreview }}</p>
      <template #footer>
        <eb-button @click="planVisible = false">取消</eb-button>
        <eb-button type="primary" @click="applyPlan">应用新额度</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { quotas, memberUsage, SEAT_STATUS } from '../mock.js'

const keyword = ref('')
const planName = ref('标准团队版')
const planVisible = ref(false)
const planChoice = ref('standard')
const customAiTotal = ref(10000)

const PLAN_CONFIG = {
  standard: { name: '标准团队版', multipliers: [1, 1, 1, 1] },
  enterprise: { name: '企业旗舰版', multipliers: [3, 4, 5, 5] },
}

const aiQuota = computed(() => quotas.find((q) => q.id === 'q-ai'))
const activeSeatCount = computed(() => memberUsage.filter((m) => m.seat === 'active').length)
const avgCreditsPercent = computed(() => {
  const active = memberUsage.filter((m) => m.seat === 'active')
  if (!active.length) return 0
  return Math.round(active.reduce((s, m) => s + m.credits / m.creditsTotal, 0) / active.length * 100)
})

const kpis = computed(() => [
  { label: '活跃席位', value: `${activeSeatCount.value} / ${memberUsage.length}`, desc: '已激活席位占团队席位比例' },
  { label: 'AI Credits 已用', value: aiQuota.value.used.toLocaleString(), desc: `总额度 ${aiQuota.value.total.toLocaleString()}` },
  { label: '成员平均消耗', value: `${avgCreditsPercent.value}%`, desc: '活跃成员个人额度使用率均值' },
  { label: '闲置席位', value: memberUsage.length - activeSeatCount.value, desc: '可在下方明细中一键激活' },
])

const filteredMembers = computed(() => {
  const kw = keyword.value.trim()
  return memberUsage.filter((m) => !kw || m.name.includes(kw) || m.dept.includes(kw))
})

function plannedTotal(index) {
  if (index === 0) return customAiTotal.value
  const baseDefault = [500, 200000, 1200][index - 1]
  return baseDefault * PLAN_CONFIG[planChoice.value].multipliers[index]
}

const planPreview = computed(() =>
  `调整后额度：${quotas.map((q, i) => `${q.name} ${plannedTotal(i).toLocaleString()}`).join('、')}`,
)

function openPlanDialog() {
  planChoice.value = planName.value === '企业旗舰版' ? 'enterprise' : 'standard'
  customAiTotal.value = aiQuota.value.total
  planVisible.value = true
}

function applyPlan() {
  const cfg = PLAN_CONFIG[planChoice.value]
  quotas.forEach((q, i) => {
    q.total = plannedTotal(i)
  })
  planName.value = cfg.name
  planVisible.value = false
  EbMessage.success(`已切换为「${cfg.name}」并更新资源上限`)
}

function toggleSeat(row) {
  if (row.seat === 'idle') {
    row.seat = 'active'
    EbMessage.success(`已为「${row.name}」激活席位`)
  } else {
    row.seat = 'idle'
    EbMessage.info(`已释放「${row.name}」的席位，下个计费周期生效`)
  }
}

const columns = [
  { prop: 'name', label: '成员', slot: 'name', minWidth: 200 },
  { prop: 'credits', label: '本月 AI Credits 消耗', slot: 'credits', minWidth: 240 },
  { prop: 'seat', label: '席位状态', slot: 'seat', width: 110 },
]
</script>

<style scoped>
.tu-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.tu-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--eb-space-3);
}
.tu-lead {
  margin: 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.tu-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--eb-space-4);
}
.tu-kpi {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
  padding: var(--eb-space-4) var(--eb-space-5);
  background: var(--eb-surface);
  border: 1px solid var(--eb-border);
  border-radius: var(--eb-radius-panel);
}
.tu-kpi__label {
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.tu-kpi__value {
  font-size: var(--eb-font-metric);
  font-weight: 650;
  line-height: 1.1;
  color: var(--eb-text);
}
.tu-kpi__desc {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
.tu-quotas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--eb-space-6);
}
.tu-quota {
  min-width: 0;
}
.tu-quota__title {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
  margin-bottom: var(--eb-space-2);
  font-size: var(--eb-font-body);
  font-weight: 600;
  color: var(--eb-text);
}
.tu-quota__title .eb-icon {
  color: var(--eb-text-secondary);
}
.tu-credits {
  display: flex;
  align-items: center;
  gap: var(--eb-space-3);
}
.tu-credits__num {
  flex-shrink: 0;
  font-size: var(--eb-font-small);
  font-variant-numeric: tabular-nums;
  color: var(--eb-text-secondary);
}
.tu-plan-tip {
  margin-left: var(--eb-space-2);
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.tu-plan-desc {
  margin: var(--eb-space-2) 0 0;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
  line-height: 1.6;
}
</style>
