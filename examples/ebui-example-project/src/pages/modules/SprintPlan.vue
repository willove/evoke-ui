<template>
  <div class="sp-page">
    <div class="sp-toolbar">
      <p class="sp-lead">当前项目：{{ project.name }}</p>
      <eb-segmented v-model="projectId" :options="projectOptions" size="small" />
    </div>

    <div class="sp-kpis">
      <div v-for="item in kpis" :key="item.label" class="sp-kpi">
        <span class="sp-kpi__label">{{ item.label }}</span>
        <div class="sp-kpi__value">{{ item.value }}<small v-if="item.unit">{{ item.unit }}</small></div>
        <span class="sp-kpi__desc">{{ item.desc }}</span>
      </div>
    </div>

    <eb-section-card :title="`里程碑推进 · ${project.code}`">
      <eb-gantt-progress :stages="project.stages" />
      <div class="sp-summary">
        <span>里程碑完成度 {{ stagePercent }}%</span>
        <span>交付截止 {{ project.deadline }}</span>
        <span>当前负责人 {{ project.owner }}</span>
      </div>
    </eb-section-card>

    <eb-section-card title="任务分解" class="sp-table-card">
      <template #extra>
        <eb-select v-model="taskStatus" :options="taskStatusOptions" style="width: 132px" />
      </template>
      <eb-data-table
        show-index
        :operations-width="110"
        :operations-fixed="false"
        :columns="columns"
        :data="filteredTasks"
        :show-pagination="false"
        :show-total="false"
      >
        <template #name="{ row }">
          <eb-cell-stack :main="row.name" :sub="'负责人 ' + row.owner" />
        </template>
        <template #range="{ row }">{{ row.start }} ~ {{ row.end }}</template>
        <template #progress="{ row }">
          <eb-progress
            :percentage="row.progress"
            :stroke-width="8"
            :status="row.status === 'blocked' ? 'exception' : undefined"
          />
        </template>
        <template #status="{ row }">
          <eb-status-tag :value="row.status" :statuses="TASK_STATUS" />
        </template>
        <template #operations="{ row }">
          <eb-button
            v-if="row.status !== 'done'"
            text
            type="primary"
            size="small"
            @click="complete(row)"
          >
            标记完成
          </eb-button>
          <span v-else class="sp-done">已交付</span>
        </template>
      </eb-data-table>
    </eb-section-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { projects, TASK_STATUS } from '../mock.js'

const projectId = ref(projects[0].id)
const taskStatus = ref('all')
const project = computed(() => projects.find((p) => p.id === projectId.value) ?? projects[0])

const projectOptions = computed(() => projects.map((p) => ({ label: p.code, value: p.id })))
const taskStatusOptions = [{ label: '全部任务', value: 'all' }, ...TASK_STATUS]

function selectProject(id) {
  projectId.value = id
}

defineExpose({ selectProject })

const stagePercent = computed(() => {
  const stages = project.value.stages
  if (!stages.length) return 0
  const done = stages.filter((s) => s.status === 'completed').length
  const active = stages.some((s) => s.status === 'active') ? 0.5 : 0
  return Math.round(((done + active) / stages.length) * 100)
})

const kpis = computed(() => {
  const tasks = project.value.tasks
  const doneTasks = tasks.filter((t) => t.status === 'done').length
  const blocked = tasks.filter((t) => t.status === 'blocked').length
  return [
    { label: '整体进度', value: project.value.progress, unit: '%', desc: '按任务完成度加权' },
    { label: '里程碑完成度', value: stagePercent.value, unit: '%', desc: `${project.value.stages.length} 个关键阶段` },
    { label: '已完成任务', value: doneTasks, unit: '项', desc: `共 ${tasks.length} 项分解任务` },
    { label: '阻塞任务', value: blocked, unit: '项', desc: blocked ? '需要协调资源解除阻塞' : '当前无阻塞风险' },
  ]
})

const filteredTasks = computed(() =>
  project.value.tasks.filter((t) => taskStatus.value === 'all' || t.status === taskStatus.value),
)

const columns = [
  { prop: 'name', label: '任务', slot: 'name', minWidth: 210 },
  { prop: 'range', label: '计划区间', slot: 'range', width: 150 },
  { prop: 'progress', label: '进度', slot: 'progress', width: 190 },
  { prop: 'status', label: '状态', slot: 'status', width: 96 },
]

function complete(row) {
  row.status = 'done'
  row.progress = 100
  const tasks = project.value.tasks
  project.value.progress = Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length)
  EbMessage.success(`任务「${row.name}」已完成`)
}
</script>

<style scoped>
.sp-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.sp-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--eb-space-3);
}
.sp-lead {
  margin: 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.sp-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--eb-space-4);
}
.sp-kpi {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
  padding: var(--eb-space-4) var(--eb-space-5);
  background: var(--eb-surface);
  border: 1px solid var(--eb-border);
  border-radius: var(--eb-radius-panel);
}
.sp-kpi__label {
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.sp-kpi__value {
  font-size: var(--eb-font-metric);
  font-weight: 650;
  line-height: 1.1;
  color: var(--eb-text);
}
.sp-kpi__value small {
  margin-left: 4px;
  font-size: var(--eb-font-small);
  font-weight: 400;
  color: var(--eb-text-muted);
}
.sp-kpi__desc {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
.sp-summary {
  display: flex;
  flex-wrap: wrap;
  gap: var(--eb-space-6);
  margin-top: var(--eb-space-5);
  padding-top: var(--eb-space-4);
  border-top: 1px solid var(--eb-border);
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.sp-done {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
</style>
