<template>
  <div class="po-page">
    <div class="po-toolbar">
      <p class="po-lead">共 {{ projects.length }} 个研发项目，其中 {{ activeCount }} 个正在推进</p>
      <eb-button type="primary" @click="openCreate">
        <eb-icon name="plus" :size="14" />
        新建立项
      </eb-button>
    </div>

    <div class="po-kpis">
      <div v-for="item in kpis" :key="item.label" class="po-kpi">
        <span class="po-kpi__label">{{ item.label }}</span>
        <div class="po-kpi__value">{{ item.value }}<small>{{ item.unit }}</small></div>
        <span class="po-kpi__desc">{{ item.desc }}</span>
      </div>
    </div>

    <eb-section-card title="项目列表" class="po-card">
      <template #extra>
        <div class="po-filters">
          <eb-input v-model="keyword" placeholder="搜索项目或负责人" clearable style="width: 220px">
            <template #prefix><eb-icon name="search" :size="14" /></template>
          </eb-input>
          <eb-select v-model="statusFilter" :options="statusOptions" style="width: 128px" />
        </div>
      </template>
      <eb-data-table
        :columns="columns"
        :data="filteredProjects"
        :show-pagination="false"
        :show-total="false"
        :operations-width="164"
        :operations-fixed="false"
      >
        <template #name="{ row }">
          <eb-cell-stack :main="row.name" :sub="row.code + ' · 负责人 ' + row.owner" />
        </template>
        <template #status="{ row }">
          <eb-status-tag :value="row.status" :statuses="PROJECT_STATUS" />
        </template>
        <template #progress="{ row }">
          <eb-progress :percentage="row.progress" :stroke-width="8" />
        </template>
        <template #deadline="{ row }">
          <span :class="{ 'po-deadline--near': isNear(row) }">{{ row.deadline }}</span>
        </template>
        <template #operations="{ row }">
          <eb-button text type="primary" size="small" @click="$emit('open-plan', row.id)">进度计划</eb-button>
          <eb-button text size="small" @click="openDetail(row)">详情</eb-button>
        </template>
      </eb-data-table>
    </eb-section-card>

    <eb-dialog v-model="createVisible" title="新建立项" width="520px">
      <eb-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="88px">
        <eb-form-item label="项目名称" prop="name">
          <eb-input v-model="createForm.name" placeholder="如：客户成功数据中台" maxlength="40" />
        </eb-form-item>
        <eb-form-item label="负责人" prop="owner">
          <eb-select v-model="createForm.owner" style="width: 100%">
            <eb-option v-for="name in OWNERS" :key="name" :label="name" :value="name" />
          </eb-select>
        </eb-form-item>
        <eb-form-item label="截止日期" prop="deadline">
          <eb-input v-model="createForm.deadline" placeholder="格式：YYYY-MM-DD" />
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="createVisible = false">取消</eb-button>
        <eb-button type="primary" @click="submitCreate">确认立项</eb-button>
      </template>
    </eb-dialog>

    <eb-drawer v-model="detailVisible" :title="activeProject?.name || '项目详情'" size="460px">
      <template v-if="activeProject">
        <eb-detail-descriptions :column="1" :border="false" :data="activeProject" :items="detailItems">
          <template #status="{ value }">
            <eb-status-tag :value="value" :statuses="PROJECT_STATUS" />
          </template>
        </eb-detail-descriptions>
        <div class="po-drawer-section">
          <div class="po-drawer-section__title">关键任务</div>
          <div v-for="task in activeProject.tasks" :key="task.id" class="po-task-line">
            <span>{{ task.name }}</span>
            <eb-progress :percentage="task.progress" :stroke-width="6" style="width: 120px" />
          </div>
        </div>
      </template>
      <template #footer>
        <eb-button @click="detailVisible = false">关闭</eb-button>
        <eb-button type="primary" @click="goActivePlan">查看进度计划</eb-button>
      </template>
    </eb-drawer>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { projects, memberUsage, PROJECT_STATUS } from '../mock.js'

const emit = defineEmits(['open-plan'])

const OWNERS = ['沈从文', '高翔', '林晓', '宋佳', '周予安', '钱多多']
const DAY_MS = 24 * 60 * 60 * 1000

function isoDate(offsetDays) {
  const d = new Date(Date.now() + offsetDays * DAY_MS)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const keyword = ref('')
const statusFilter = ref('all')
const statusOptions = [{ label: '全部状态', value: 'all' }, ...PROJECT_STATUS]

const activeCount = computed(() => projects.filter((p) => p.status === 'active').length)
const dueThisWeek = computed(() => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = start.getTime() + 7 * DAY_MS
  return projects.filter((p) => {
    if (p.status !== 'active') return false
    const t = new Date(`${p.deadline}T00:00:00`).getTime()
    return t >= start.getTime() && t < end
  }).length
})
const avgProgress = computed(() => {
  if (!projects.length) return 0
  return Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
})
const activeMembers = computed(() => memberUsage.filter((m) => m.seat === 'active').length)

const kpis = computed(() => [
  { label: '进行中项目', value: activeCount.value, unit: '个', desc: `项目组合共 ${projects.length} 个` },
  { label: '7 天内到期', value: dueThisWeek.value, unit: '个', desc: '按当前日期向后 7 天统计' },
  { label: '活跃席位成员', value: activeMembers.value, unit: '人', desc: `团队共 ${memberUsage.length} 名成员` },
  { label: '平均交付进度', value: avgProgress.value, unit: '%', desc: '全部项目平均完成比例' },
])

const filteredProjects = computed(() => {
  const kw = keyword.value.trim()
  return projects.filter((p) => {
    const hitStatus = statusFilter.value === 'all' || p.status === statusFilter.value
    const hitKw = !kw || p.name.includes(kw) || p.owner.includes(kw) || p.code.includes(kw)
    return hitStatus && hitKw
  })
})

const columns = [
  { prop: 'name', label: '项目', slot: 'name', minWidth: 230 },
  { prop: 'status', label: '状态', slot: 'status', width: 96 },
  { prop: 'progress', label: '交付进度', slot: 'progress', width: 190 },
  { prop: 'deadline', label: '交付截止', slot: 'deadline', width: 120 },
]

function isNear(row) {
  if (row.status !== 'active') return false
  const diff = new Date(`${row.deadline}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)
  return diff >= 0 && diff < 7 * DAY_MS
}

const createVisible = ref(false)
const createFormRef = ref(null)
const createForm = reactive({ name: '', owner: OWNERS[0], deadline: '' })
const createRules = {
  name: [
    { required: true, message: '请输入项目名称', trigger: 'blur' },
    { min: 2, message: '至少 2 个字符', trigger: 'blur' },
  ],
  owner: [{ required: true, message: '请选择负责人', trigger: 'change' }],
  deadline: [
    { required: true, message: '请输入截止日期', trigger: 'blur' },
    { pattern: /^\d{4}-\d{2}-\d{2}$/, message: '日期格式应为 YYYY-MM-DD', trigger: 'blur' },
  ],
}

function openCreate() {
  Object.assign(createForm, { name: '', owner: OWNERS[0], deadline: isoDate(30) })
  createVisible.value = true
  nextTick(() => createFormRef.value?.clearValidate())
}

async function submitCreate() {
  try {
    await createFormRef.value?.validate()
  } catch {
    return
  }
  const id = Date.now()
  const short = isoDate(0).slice(5).replace('-', '')
  projects.unshift({
    id,
    name: createForm.name.trim(),
    code: `PRJ-${short}-${String(projects.length + 1).padStart(2, '0')}`,
    owner: createForm.owner,
    deadline: createForm.deadline,
    progress: 0,
    status: 'active',
    stages: [
      { name: '立项启动', date: isoDate(0).slice(5), status: 'active' },
      { name: '需求与方案', date: isoDate(10).slice(5), status: 'pending' },
      { name: '迭代交付', date: createForm.deadline.slice(5), status: 'pending' },
    ],
    tasks: [
      { id: id + 1, name: '立项范围确认', owner: createForm.owner, start: isoDate(0).slice(5), end: isoDate(5).slice(5), progress: 0, status: 'todo' },
      { id: id + 2, name: '里程碑排期评审', owner: createForm.owner, start: isoDate(5).slice(5), end: isoDate(10).slice(5), progress: 0, status: 'todo' },
    ],
  })
  createVisible.value = false
  EbMessage.success(`项目「${createForm.name.trim()}」已立项`)
}

const detailVisible = ref(false)
const activeProject = ref(null)
const detailItems = [
  { prop: 'code', label: '项目编号' },
  { prop: 'owner', label: '负责人' },
  { prop: 'status', label: '项目状态', slot: 'status' },
  { prop: 'progress', label: '整体进度', formatter: (v) => `${v}%` },
  { prop: 'deadline', label: '交付截止' },
]

function openDetail(row) {
  activeProject.value = row
  detailVisible.value = true
}

function goActivePlan() {
  if (!activeProject.value) return
  detailVisible.value = false
  emit('open-plan', activeProject.value.id)
}
</script>

<style scoped>
.po-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.po-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-4);
}
.po-lead {
  margin: 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.po-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--eb-space-4);
}
.po-kpi {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
  padding: var(--eb-space-4) var(--eb-space-5);
  background: var(--eb-surface);
  border: 1px solid var(--eb-border);
  border-radius: var(--eb-radius-panel);
}
.po-kpi__label {
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.po-kpi__value {
  font-size: var(--eb-font-metric);
  font-weight: 650;
  line-height: 1.1;
  color: var(--eb-text);
}
.po-kpi__value small {
  margin-left: 4px;
  font-size: var(--eb-font-small);
  font-weight: 400;
  color: var(--eb-text-muted);
}
.po-kpi__desc {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
.po-filters {
  display: flex;
  gap: var(--eb-space-2);
}
.po-deadline--near {
  color: var(--eb-color-warning);
  font-weight: 600;
}
.po-drawer-section {
  margin-top: var(--eb-space-5);
}
.po-drawer-section__title {
  margin-bottom: var(--eb-space-3);
  font-weight: 600;
  color: var(--eb-text);
}
.po-task-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  padding: var(--eb-space-2) 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
</style>
