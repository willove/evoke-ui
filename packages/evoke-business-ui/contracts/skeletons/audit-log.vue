<!--
  骨架 · 操作审计日志（audit-log）
  主任务：看谁在什么时候改了什么 → 按类型筛选 → 展开变更前后值 → 定位高风险操作。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的审计记录与筛选分类。
  不要：把审计记录做成普通文本列表丢掉变更前后值；用原生 table 重写；在页面里写死颜色。
-->
<template>
  <!-- recipe: audit-log -->
  <eb-data-workspace
    title="操作审计"
    description="近 30 天关键配置与权限变更 · 保留 180 天"
    :state="state"
    @retry="load"
  >
    <template #actions>
      <eb-button @click="load">
        <eb-icon name="refresh-right" :size="14" />刷新
      </eb-button>
    </template>

    <template v-if="state === 'default'" #widgets>
      <eb-widget title="审计事件" icon="file-list-3">
        <div class="al-tile">
          <span class="eb-widget__value">{{ records.length }}<span class="eb-widget__unit">条</span></span>
          <span class="eb-widget__trend">近 30 天</span>
        </div>
      </eb-widget>
      <eb-widget title="高风险操作" icon="alarm-warning">
        <div class="al-tile">
          <span class="eb-widget__value">{{ highRiskCount }}<span class="eb-widget__unit">次</span></span>
          <span class="eb-widget__trend" :class="{ 'is-warn': highRiskCount > 0 }">需逐条复核</span>
        </div>
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="scope" :options="scopeOptions" aria-label="按操作类型筛选" />
    </template>

    <template v-if="state === 'default'" #filters>
      <span class="al-count">共 {{ filteredRecords.length }} 条记录</span>
    </template>

    <!-- @fill 审计记录：operator / action / createdAt 必填；diff 仅在可展示变更前后值时提供 -->
    <eb-audit-timeline v-if="filteredRecords.length" :items="filteredRecords" :expandable="true" />

    <eb-empty-state
      v-else-if="state === 'default'"
      icon="search"
      title="当前筛选下没有审计记录"
      description="切换到「全部」查看近期操作，或调整保留时间范围。"
    >
      <template #actions><eb-button @click="scope = 'all'">查看全部记录</eb-button></template>
    </eb-empty-state>

    <template #empty>
      <eb-empty-state icon="file" title="暂无审计记录" description="关键配置与权限变更发生后，会按时间倒序记录在这里。">
        <template #actions><eb-button @click="emit('open-settings')">前往权限设置</eb-button></template>
      </eb-empty-state>
    </template>
  </eb-data-workspace>
</template>

<script setup>
import { computed, ref } from 'vue'

const emit = defineEmits(['open-settings'])

const props = defineProps({
  /** 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变 */
  initialState: { type: String, default: 'default' },
})

const state = ref(props.initialState)
const scope = ref('all')

const scopeOptions = [
  { label: '全部', value: 'all' },
  { label: '高风险', value: 'high-risk' },
  { label: '配置', value: 'config' },
  { label: '登录', value: 'login' },
]

// @fill 换成真实审计接口数据；createdAt 用可解析的时间字符串
const records = ref([
  {
    id: 'a1',
    operator: '沈知远',
    action: '修改了角色权限「区域经理」',
    createdAt: '2026-12-15 10:20',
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
    createdAt: '2026-12-15 09:05',
    category: 'config',
    detail: '从 48 小时调整为 24 小时',
    diff: [{ field: '自动关闭时长', before: '48 小时', after: '24 小时' }],
  },
  {
    id: 'a3',
    operator: '周航',
    action: '导入 128 条客户归属关系',
    createdAt: '2026-12-14 18:40',
    category: 'config',
    detail: '来源：客户归属批量导入.xlsx',
  },
])

const highRiskCount = computed(() => records.value.filter((item) => item.category === 'high-risk').length)
const filteredRecords = computed(() => {
  if (scope.value === 'all') return records.value
  return records.value.filter((item) => item.category === scope.value)
})

/** @fill 换成真实请求；三态由请求结果决定 */
async function load() {
  state.value = 'loading'
  state.value = 'default'
  // catch 分支 → state.value = 'error'；没有任何记录 → state.value = 'empty'
}
</script>

<style scoped>
.al-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}
.al-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
</style>
