<!--
  骨架 · 操作审计日志（audit-log）
  主任务：看谁在什么时候改了什么 → 按类型与关键词筛选 → 展开变更前后值 → 复核高风险操作。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的审计记录、分类与请求。
  不要：把审计记录做成普通文本列表丢掉变更前后值；把类型筛选塞进视图切换槽；留没有数据的假分类。
-->
<template>
  <!-- recipe: audit-log -->
  <eb-data-workspace
    title="操作审计"
    :description="`关键配置、权限与账号访问变更留痕 · 保留 ${retentionDays} 天`"
    :state="state"
    :framed="false"
    @retry="load"
  >
    <template #actions>
      <eb-button @click="exportLogs"><eb-icon name="download" :size="14" />导出日志</eb-button>
      <eb-button @click="load">
        <eb-icon name="refresh-right" :size="14" />刷新
      </eb-button>
    </template>

    <!-- 四个等高 KPI 全部由真实记录数组统计 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="审计事件" icon="file-list">
        <div class="al-tile">
          <span class="al-tile__value">{{ records.length }}<span class="al-tile__unit">条</span></span>
          <span class="al-tile__meta">近 30 天留痕记录</span>
        </div>
      </eb-widget>
      <eb-widget title="高风险操作" icon="warning">
        <div class="al-tile">
          <span class="al-tile__value">{{ stats.highRisk }}<span class="al-tile__unit">次</span></span>
          <span class="al-tile__meta">需逐条复核权限范围</span>
        </div>
      </eb-widget>
      <eb-widget title="配置变更" icon="archive">
        <div class="al-tile">
          <span class="al-tile__value">{{ stats.config }}<span class="al-tile__unit">次</span></span>
          <span class="al-tile__meta">参数与业务规则调整</span>
        </div>
      </eb-widget>
      <eb-widget title="活跃操作人" icon="team">
        <div class="al-tile">
          <span class="al-tile__value">{{ stats.operators }}<span class="al-tile__unit">人</span></span>
          <span class="al-tile__meta">去重账号操作人数</span>
        </div>
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="scope" :options="scopeOptions" size="small" aria-label="按操作类型筛选" />
      <eb-input v-model="keyword" size="small" clearable placeholder="搜索操作人或操作内容" class="al-search" aria-label="搜索审计记录" />
      <span class="al-count">共 {{ filteredRecords.length }} 条记录</span>
    </template>

    <!-- @fill 审计记录：operator / action / createdAt 必填；diff 仅在可展示变更前后值时提供 -->
    <eb-audit-timeline v-if="filteredRecords.length" :items="filteredRecords" :expandable="true" />

    <eb-empty-state
      v-else
      icon="search"
      title="当前筛选下没有审计记录"
      description="没有匹配当前类型与关键词的审计事件，可清空筛选查看全部记录。"
    >
      <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
    </eb-empty-state>

    <template #empty>
      <eb-empty-state icon="file" title="暂无审计记录" description="关键配置与权限变更发生后，会按时间倒序记录在这里。">
        <template #actions><eb-button @click="openPolicyDialog">前往权限设置</eb-button></template>
      </eb-empty-state>
    </template>
  </eb-data-workspace>

  <eb-dialog v-model="policyVisible" title="审计与权限设置" width="480px">
    <eb-form label-width="96px">
      <eb-form-item label="日志保留期">
        <eb-select v-model="retentionDraft" :options="retentionOptions" placeholder="请选择保留天数" />
      </eb-form-item>
    </eb-form>
    <template #footer>
      <eb-button @click="policyVisible = false">取消</eb-button>
      <eb-button type="primary" @click="savePolicy">保存设置</eb-button>
    </template>
  </eb-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const emit = defineEmits(['open-settings'])
const props = defineProps({
  /** 外部状态入口：default / loading / empty / error */
  initialState: { type: String, default: 'default' },
})

const VALID_STATES = ['default', 'loading', 'empty', 'error']
const state = ref(VALID_STATES.includes(props.initialState) ? props.initialState : 'default')
const scope = ref('all')
const keyword = ref('')
const retentionDays = ref(180)
const retentionDraft = ref(180)
const policyVisible = ref(false)

watch(() => props.initialState, (val) => {
  state.value = VALID_STATES.includes(val) ? val : 'default'
})

const scopeOptions = [
  { label: '全部', value: 'all' },
  { label: '高风险', value: 'high-risk' },
  { label: '配置', value: 'config' },
  { label: '登录', value: 'login' },
]
const retentionOptions = [
  { label: '保留 90 天', value: 90 },
  { label: '保留 180 天', value: 180 },
  { label: '保留 365 天', value: 365 },
]

// @fill 换成真实审计接口数据；7 条覆盖全部四个分类，默认按 createdAt 倒序排列
const INITIAL_RECORDS = [
  {
    id: 'a1',
    operator: '沈知远',
    action: '修改了角色权限「区域经理」',
    createdAt: '2026-12-24 10:20',
    category: 'high-risk',
    diff: [
      { field: '导出客户列表', before: '不允许', after: '允许' },
      { field: '查看毛利', before: '不允许', after: '允许' },
    ],
  },
  {
    id: 'a2',
    operator: '林岚',
    action: '更新了订单自动关闭时长',
    createdAt: '2026-12-24 09:05',
    category: 'config',
    detail: '由运营后台参数页提交',
    diff: [{ field: '自动关闭时长', before: '48 小时', after: '24 小时' }],
  },
  {
    id: 'a3',
    operator: '周航',
    action: '异地登录触发二次身份验证',
    createdAt: '2026-12-23 22:40',
    category: 'login',
    detail: '登录城市：深圳 · 已通过短信二次验证',
  },
  {
    id: 'a4',
    operator: '陈一',
    action: '调整渠道折扣审批阈值',
    createdAt: '2026-12-23 17:12',
    category: 'high-risk',
    diff: [{ field: '免审折扣下限', before: '8.5 折', after: '8.0 折' }],
  },
  {
    id: 'a5',
    operator: '吴承泽',
    action: '更新数据导出频率上限',
    createdAt: '2026-12-23 15:30',
    category: 'config',
    diff: [{ field: '每小时导出次数', before: '10 次', after: '20 次' }],
  },
  {
    id: 'a6',
    operator: '赵启铭',
    action: '开启账号登录双因素认证',
    createdAt: '2026-12-23 11:08',
    category: 'login',
    detail: '安全策略：管理员账号强制开启',
  },
  {
    id: 'a7',
    operator: '周航',
    action: '导入 128 条客户归属关系',
    createdAt: '2026-12-22 18:40',
    category: 'config',
    detail: '来源：客户归属批量导入.xlsx',
  },
]
const records = ref(INITIAL_RECORDS.map((item) => ({ ...item })))

const stats = computed(() => ({
  highRisk: records.value.filter((item) => item.category === 'high-risk').length,
  config: records.value.filter((item) => item.category === 'config').length,
  operators: new Set(records.value.map((item) => item.operator)).size,
}))

const filteredRecords = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return records.value.filter((item) => {
    if (scope.value !== 'all' && item.category !== scope.value) return false
    if (!kw) return true
    const diffText = (item.diff || []).map((d) => `${d.field} ${d.before} ${d.after}`).join(' ')
    const haystack = `${item.operator} ${item.action} ${item.detail || ''} ${diffText}`.toLowerCase()
    return haystack.includes(kw)
  })
})

function clearFilter() {
  scope.value = 'all'
  keyword.value = ''
}

function openPolicyDialog() {
  retentionDraft.value = retentionDays.value
  policyVisible.value = true
  emit('open-settings')
}

function savePolicy() {
  retentionDays.value = retentionDraft.value
  policyVisible.value = false
}

function exportLogs() {
  const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    ['时间', '操作人', '操作内容', '备注'].map(escapeCell).join(','),
    ...filteredRecords.value.map((item) => [item.createdAt, item.operator, item.action, item.detail || ''].map(escapeCell).join(',')),
  ]
  if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = '操作审计日志.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }
}

/** @fill 换成真实请求；本地立即恢复 default 保证重试断言稳定 */
async function load() {
  await Promise.resolve()
  if (!records.value.length) records.value = INITIAL_RECORDS.map((item) => ({ ...item }))
  state.value = 'default'
}
</script>

<style scoped>
.al-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.al-tile__value {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.al-tile__unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-regular);
}
.al-tile__meta {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.al-search {
  width: 240px;
}
.al-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
</style>
