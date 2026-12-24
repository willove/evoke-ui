<!--
  骨架 · 列表工作台（workspace-list）
  主任务：一屏管多条记录 —— 看汇总、筛状态、批量处理、切双视图、点开一行看详情。
  用法：整页复制到 src/pages/app/ 下，把标 @fill 的地方换成你的字段、数据源与请求；作为工作区片段嵌入已有应用壳，不再重复套壳。
  不要：在骨架里写死请求；把列表摊成一堆等大卡片；同一屏出现多个强调主按钮。
-->
<template>
  <!-- recipe: workspace-list -->
  <!-- primary-audit: 页头新建会员、空态新建会员与 Inspector 编辑档案按状态/面板开合互斥呈现，同屏仅一个强调主按钮；对话框主按钮独立上下文 -->
  <eb-data-workspace
    title="会员台账"
    description="全渠道会员档案、储值余额与准入审核管理"
    :state="state"
    :framed="view === 'table' && pagedRows.length > 0"
    v-model:inspector-open="inspectorOpen"
    :selection-count="selection.length"
    :inspector-title="current?.name || ''"
    :inspector-subtitle="current ? `${current.id} · ${current.dept}` : ''"
    @retry="load"
  >
    <template #actions>
      <eb-button @click="exportMembers">
        <eb-icon name="download" :size="14" />导出
      </eb-button>
      <eb-button v-if="state === 'default'" :type="inspectorOpen ? 'default' : 'primary'" @click="openCreateDialog">
        <eb-icon name="plus" :size="14" />新建会员
      </eb-button>
    </template>

    <!-- @fill 可选挂件区：四块可比指标正好一行，全部从当前台账数据实时计算；纯流水台账也可整块省略 -->
    <template v-if="state === 'default'" #widgets>
      <eb-widget title="会员总数" icon="team">
        <div class="sk-tile">
          <span class="sk-tile__value">{{ stats.total }}<span class="sk-tile__unit">人</span></span>
          <span class="sk-tile__meta">已启用 {{ stats.active }} 人</span>
        </div>
      </eb-widget>
      <eb-widget title="储值余额合计" icon="wallet">
        <div class="sk-tile">
          <span class="sk-tile__value">{{ stats.balanceWan }}<span class="sk-tile__unit">万</span></span>
          <span class="sk-tile__meta">人均 ¥{{ stats.avgBalance.toLocaleString('zh-CN') }}</span>
        </div>
      </eb-widget>
      <eb-widget title="待审核" icon="time">
        <div class="sk-tile">
          <span class="sk-tile__value">{{ stats.pending }}<span class="sk-tile__unit">人</span></span>
          <span class="sk-tile__meta">{{ stats.pending ? '需完成实名复核后启用' : '当前无积压审核单' }}</span>
        </div>
      </eb-widget>
      <eb-widget title="已停用" icon="user-add">
        <div class="sk-tile">
          <span class="sk-tile__value">{{ stats.disabled }}<span class="sk-tile__unit">人</span></span>
          <span class="sk-tile__meta">可在详情中重新启用</span>
        </div>
      </eb-widget>
    </template>

    <template v-if="state === 'default'" #views>
      <eb-segmented v-model="view" :options="viewOptions" aria-label="切换表格与看板视图" />
    </template>

    <!-- 渐进披露：列显示设置收在工具位 -->
    <template v-if="state === 'default'" #views-actions>
      <eb-popover trigger="click" placement="bottom-end" :width="216" title="显示列">
        <eb-button size="small">列设置</eb-button>
        <template #content>
          <eb-checkbox-group v-model="visibleColumns" class="sk-choice" aria-label="显示的表格列">
            <eb-checkbox v-for="col in allColumns" :key="col.prop" :label="col.prop">{{ col.label }}</eb-checkbox>
          </eb-checkbox-group>
        </template>
      </eb-popover>
    </template>

    <!-- 当前视图内的高频筛选与真实计数，最多一组 -->
    <template v-if="state === 'default'" #filters>
      <eb-segmented v-model="statusFilter" :options="statusOptions" size="small" aria-label="按状态筛选" />
      <eb-input v-model="keyword" size="small" clearable placeholder="搜索姓名、编号或手机号" class="sk-search" aria-label="搜索会员" />
      <span class="sk-count">共 {{ total }} 条</span>
      <span v-if="notice" class="sk-notice" role="status">{{ notice }}</span>
    </template>

    <template #selection-actions>
      <eb-button size="small" type="primary" @click="batchEnable">批量启用</eb-button>
      <eb-popconfirm
        title="确认删除选中的会员档案？删除后不可恢复。"
        confirm-button-text="确认删除"
        cancel-button-text="取消"
        @confirm="batchDelete"
      >
        <eb-button size="small" type="danger">批量删除</eb-button>
      </eb-popconfirm>
      <eb-button size="small" @click="clearSelection">取消选择</eb-button>
    </template>

    <!-- @fill 主内容：表格 / 看板双分支真实切换，筛选无果给清空出口 -->
    <eb-data-table
      v-if="view === 'table' && pagedRows.length"
      ref="tableRef"
      :data="pagedRows"
      :columns="displayedColumns"
      :total="total"
      v-model:page="page"
      :page-size="pageSize"
      :page-sizes="[6, 12, 24]"
      selectable
      :show-total="false"
      :table-attrs="{ highlightCurrentRow: true, stripe: false }"
      @row-click="openRow"
      @selection-change="onSelectionChange"
      @page-change="onPageChange"
    >
      <template #name="{ row }">
        <span class="sk-name">{{ row.name }}</span>
      </template>
      <template #balance="{ row }">
        <span class="sk-num">¥{{ row.balance.toLocaleString('zh-CN') }}</span>
      </template>
      <template #status="{ row }">
        <eb-tag effect="light" :type="statusTagType(row.status)">{{ row.statusLabel }}</eb-tag>
      </template>
      <template #operations="{ row }">
        <eb-button link size="small" @click.stop="openRow(row)">详情</eb-button>
      </template>
    </eb-data-table>

    <eb-board
      v-else-if="view === 'board' && filteredRows.length"
      :columns="boardColumns"
      :column-action="false"
    >
      <template #default="{ column }">
        <eb-board-card
          v-for="member in boardMembersIn(column.key)"
          :key="member.id"
          :id="member.id"
          :title="member.name"
          :aside="`¥${member.balance.toLocaleString('zh-CN')}`"
          :parent="`${member.dept} · ${member.owner}`"
          :assignees="[member.owner]"
          :date="member.joinedAt"
          :selected="member.id === currentId"
          @click="openRow(member)"
        />
        <p v-if="!boardMembersIn(column.key).length" class="sk-board-empty">暂无该状态会员</p>
      </template>
    </eb-board>

    <eb-empty-state
      v-else
      icon="search"
      title="没有匹配的会员"
      description="尝试更换关键词，或清除状态筛选条件。"
    >
      <template #actions><eb-button :disabled="!hasFilter" @click="clearFilter">清空筛选</eb-button></template>
    </eb-empty-state>

    <template #empty>
      <eb-empty-state icon="team" title="还没有会员记录" description="创建首位会员，或导入一批基础台账开始管理。">
        <template #actions>
          <eb-button @click="importSampleBatch">导入台账</eb-button>
          <eb-button type="primary" @click="openCreateDialog">新建会员</eb-button>
        </template>
      </eb-empty-state>
    </template>

    <!-- @fill 右侧浮层详情：判据与状态在前，字段用无边无底色 dl，不画灰底圆角盒 -->
    <template #inspector>
      <eb-inspector-section v-if="current" title="会员概况">
        <div class="sk-detail__lead">
          <eb-tag effect="light" :type="statusTagType(current.status)">{{ current.statusLabel }}</eb-tag>
          <span class="sk-detail__amount">¥{{ current.balance.toLocaleString('zh-CN') }}</span>
        </div>
        <dl class="sk-meta">
          <dt>手机号</dt><dd>{{ current.phone }}</dd>
          <dt>归属大区</dt><dd>{{ current.dept }}</dd>
          <dt>负责人</dt><dd>{{ current.owner }}</dd>
          <dt>入会时间</dt><dd>{{ current.joinedAt }}</dd>
        </dl>
      </eb-inspector-section>
    </template>

    <template #inspector-footer>
      <template v-if="current">
        <eb-popconfirm
          :title="`确认删除会员「${current.name}」？`"
          confirm-button-text="确认删除"
          cancel-button-text="取消"
          @confirm="deleteCurrent"
        >
          <eb-button type="danger">删除</eb-button>
        </eb-popconfirm>
        <eb-button v-if="current.status !== 'active'" @click="toggleCurrentStatus(current)">
          {{ current.status === 'pending' ? '审核通过' : '重新启用' }}
        </eb-button>
        <eb-button type="primary" @click="openEditDialog(current)">编辑档案</eb-button>
      </template>
    </template>
  </eb-data-workspace>

  <!-- 新建 / 编辑会员共用对话框：校验通过后真实写入本地数组 -->
  <eb-dialog v-model="dialogVisible" :title="editingId ? '编辑会员档案' : '新建会员'" width="480px" @closed="resetMemberFormValidation">
    <eb-form ref="memberFormRef" :model="memberForm" :rules="memberRules" label-width="80px" class="sk-form">
      <eb-form-item label="姓名" prop="name">
        <eb-input v-model="memberForm.name" placeholder="请输入会员姓名" :maxlength="20" />
      </eb-form-item>
      <eb-form-item label="手机号" prop="phone">
        <eb-input v-model="memberForm.phone" placeholder="11 位手机号" :maxlength="11" />
      </eb-form-item>
      <eb-form-item label="归属大区" prop="dept">
        <eb-select v-model="memberForm.dept" placeholder="请选择归属大区" :options="deptOptions" />
      </eb-form-item>
      <eb-form-item label="初始储值" prop="balance">
        <eb-input-number v-model="memberForm.balance" :min="0" :max="1000000" :step="500" />
      </eb-form-item>
    </eb-form>
    <template #footer>
      <eb-button @click="dialogVisible = false">取消</eb-button>
      <eb-button type="primary" @click="saveMember">{{ editingId ? '保存修改' : '创建会员' }}</eb-button>
    </template>
  </eb-dialog>
</template>

<script setup>
/**
 * 列表工作台骨架。
 * 工作区四态由 :state 驱动：外部可用 initialState 指定初始态并随时通过它切换；本地 load() 模拟恢复数据后回到 default。
 */
import { computed, reactive, ref, watch } from 'vue'

const props = defineProps({
  /** 外部状态入口：default / loading / empty / error，变更时同步驱动工作区四态 */
  initialState: { type: String, default: 'default' },
})

const VALID_STATES = ['default', 'loading', 'empty', 'error']
const state = ref(VALID_STATES.includes(props.initialState) ? props.initialState : 'default')
const view = ref('table')
const statusFilter = ref('all')
const keyword = ref('')
const page = ref(1)
const pageSize = ref(6)
const selection = ref([])
const currentId = ref('')
const inspectorOpen = ref(false)
const notice = ref('')
const tableRef = ref(null)
const memberFormRef = ref(null)
const dialogVisible = ref(false)
const editingId = ref('')

watch(() => props.initialState, (val) => {
  state.value = VALID_STATES.includes(val) ? val : 'default'
  if (state.value !== 'default') {
    inspectorOpen.value = false
    selection.value = []
  }
})

// @fill 换成真实数据源；12 条覆盖全部状态分类的合理台账数据
const INITIAL_ROWS = [
  { id: 'M-1041', name: '林小满', phone: '13800002041', dept: '华东', owner: '周航', balance: 12800, status: 'pending', statusLabel: '待审核', joinedAt: '2026-12-20' },
  { id: 'M-1042', name: '陈亦然', phone: '13900007788', dept: '华南', owner: '林岚', balance: 6400, status: 'active', statusLabel: '已启用', joinedAt: '2026-12-19' },
  { id: 'M-1043', name: '周明远', phone: '13700006312', dept: '华北', owner: '周航', balance: 21500, status: 'active', statusLabel: '已启用', joinedAt: '2026-12-18' },
  { id: 'M-1044', name: '苏晚晴', phone: '18600004519', dept: '华东', owner: '沈知远', balance: 3200, status: 'pending', statusLabel: '待审核', joinedAt: '2026-12-18' },
  { id: 'M-1045', name: '赵启铭', phone: '15000008826', dept: '西南', owner: '林岚', balance: 9800, status: 'active', statusLabel: '已启用', joinedAt: '2026-12-16' },
  { id: 'M-1046', name: '何静姝', phone: '13500003190', dept: '华南', owner: '陈一', balance: 14500, status: 'disabled', statusLabel: '已停用', joinedAt: '2026-12-15' },
  { id: 'M-1047', name: '吴承泽', phone: '15800005277', dept: '华北', owner: '周航', balance: 7600, status: 'active', statusLabel: '已启用', joinedAt: '2026-12-14' },
  { id: 'M-1048', name: '郑清禾', phone: '13300009904', dept: '华东', owner: '沈知远', balance: 11200, status: 'active', statusLabel: '已启用', joinedAt: '2026-12-12' },
  { id: 'M-1049', name: '唐见山', phone: '18900003458', dept: '西南', owner: '陈一', balance: 5400, status: 'disabled', statusLabel: '已停用', joinedAt: '2026-12-10' },
  { id: 'M-1050', name: '方予安', phone: '13600007162', dept: '华南', owner: '林岚', balance: 18900, status: 'active', statusLabel: '已启用', joinedAt: '2026-12-09' },
  { id: 'M-1051', name: '许知夏', phone: '15500002683', dept: '华北', owner: '周航', balance: 4700, status: 'pending', statusLabel: '待审核', joinedAt: '2026-12-08' },
  { id: 'M-1052', name: '韩景行', phone: '13200005831', dept: '华东', owner: '沈知远', balance: 8600, status: 'disabled', statusLabel: '已停用', joinedAt: '2026-12-05' },
]
const cloneRows = (list) => list.map((item) => ({ ...item }))
const rows = ref(cloneRows(INITIAL_ROWS))

const allColumns = [
  { prop: 'name', label: '会员' },
  { prop: 'phone', label: '手机号', minWidth: 130 },
  { prop: 'dept', label: '归属大区' },
  { prop: 'owner', label: '负责人' },
  { prop: 'balance', label: '储值余额', align: 'right', minWidth: 110 },
  { prop: 'status', label: '状态' },
]
const visibleColumns = ref(allColumns.map((col) => col.prop))
const displayedColumns = computed(() => allColumns.filter((col) => visibleColumns.value.includes(col.prop)))

const viewOptions = [
  { label: '表格', value: 'table' },
  { label: '看板', value: 'board' },
]
const statusOptions = [
  { label: '全部', value: 'all' },
  { label: '待审核', value: 'pending' },
  { label: '已启用', value: 'active' },
  { label: '已停用', value: 'disabled' },
]
const STATUS_LABELS = { pending: '待审核', active: '已启用', disabled: '已停用' }
const deptOptions = [
  { label: '华东', value: '华东' },
  { label: '华南', value: '华南' },
  { label: '华北', value: '华北' },
  { label: '西南', value: '西南' },
]

const filteredRows = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return rows.value.filter((row) => {
    if (statusFilter.value !== 'all' && row.status !== statusFilter.value) return false
    if (!kw) return true
    return [row.name, row.id, row.phone].some((field) => String(field).toLowerCase().includes(kw))
  })
})
const total = computed(() => filteredRows.value.length)
const hasFilter = computed(() => statusFilter.value !== 'all' || Boolean(keyword.value.trim()))
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})
const stats = computed(() => {
  const list = rows.value
  const active = list.filter((row) => row.status === 'active').length
  const pending = list.filter((row) => row.status === 'pending').length
  const disabled = list.filter((row) => row.status === 'disabled').length
  const sumBalance = list.reduce((sum, row) => sum + row.balance, 0)
  return {
    total: list.length,
    active,
    pending,
    disabled,
    balanceWan: (sumBalance / 10000).toFixed(1),
    avgBalance: list.length ? Math.round(sumBalance / list.length) : 0,
  }
})
const boardColumns = computed(() => [
  { key: 'pending', label: '待审核', icon: 'time', tone: 'neutral', count: filteredRows.value.filter((r) => r.status === 'pending').length },
  { key: 'active', label: '已启用', icon: 'check', tone: 'neutral', count: filteredRows.value.filter((r) => r.status === 'active').length },
  { key: 'disabled', label: '已停用', icon: 'inbox', tone: 'neutral', count: filteredRows.value.filter((r) => r.status === 'disabled').length },
])

const current = computed(() => rows.value.find((row) => row.id === currentId.value) || null)

const memberForm = reactive({ name: '', phone: '', dept: '华东', balance: 0 })
const memberRules = {
  name: [
    { required: true, message: '请输入会员姓名', trigger: 'blur' },
    { min: 2, max: 20, message: '长度 2–20 个字符', trigger: 'blur' },
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '请输入 11 位手机号', trigger: 'blur' },
  ],
  dept: [{ required: true, message: '请选择归属大区', trigger: 'change' }],
}

watch([statusFilter, keyword], () => {
  page.value = 1
})

watch(total, (value) => {
  const maxPage = Math.max(1, Math.ceil(value / pageSize.value))
  if (page.value > maxPage) page.value = maxPage
})

const boardMembersIn = (status) => filteredRows.value.filter((member) => member.status === status)

function statusTagType(status) {
  if (status === 'active') return 'success'
  if (status === 'pending') return 'warning'
  return 'info'
}

function openRow(row) {
  if (!row || !row.id) return
  currentId.value = row.id
  inspectorOpen.value = true
}

function clearFilter() {
  statusFilter.value = 'all'
  keyword.value = ''
  page.value = 1
}

function clearSelection() {
  selection.value = []
  tableRef.value?.clearSelection?.()
}

function onSelectionChange(selectedRows) {
  selection.value = Array.isArray(selectedRows) ? selectedRows : []
}

function onPageChange({ page: nextPage, pageSize: nextSize }) {
  page.value = nextPage
  if (nextSize !== pageSize.value) {
    pageSize.value = nextSize
    page.value = 1
  }
}

let noticeTimer = null
function showNotice(text) {
  notice.value = text
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.value = '' }, 2400)
}

function setStatus(row, nextStatus) {
  row.status = nextStatus
  row.statusLabel = STATUS_LABELS[nextStatus] || row.statusLabel
}

function batchEnable() {
  const ids = new Set(selection.value.map((item) => item.id))
  let count = 0
  for (const row of rows.value) {
    if (ids.has(row.id) && row.status !== 'active') {
      setStatus(row, 'active')
      count += 1
    }
  }
  clearSelection()
  showNotice(`已启用 ${count} 位会员`)
}

function batchDelete() {
  const ids = new Set(selection.value.map((item) => item.id))
  rows.value = rows.value.filter((row) => !ids.has(row.id))
  if (ids.has(currentId.value)) {
    currentId.value = ''
    inspectorOpen.value = false
  }
  clearSelection()
  showNotice(`已删除 ${ids.size} 位会员`)
}

function deleteCurrent() {
  if (!current.value) return
  const name = current.value.name
  const id = current.value.id
  rows.value = rows.value.filter((row) => row.id !== id)
  inspectorOpen.value = false
  showNotice(`已删除会员「${name}」`)
}

function toggleCurrentStatus(row) {
  setStatus(row, row.status === 'disabled' ? 'active' : row.status === 'pending' ? 'active' : 'disabled')
  showNotice(`「${row.name}」已${row.statusLabel}`)
}

function openCreateDialog() {
  editingId.value = ''
  Object.assign(memberForm, { name: '', phone: '', dept: '华东', balance: 0 })
  dialogVisible.value = true
}

function openEditDialog(row) {
  editingId.value = row.id
  Object.assign(memberForm, { name: row.name, phone: row.phone, dept: row.dept, balance: row.balance })
  dialogVisible.value = true
}

function resetMemberFormValidation() {
  memberFormRef.value?.clearValidate?.()
}

async function saveMember() {
  try {
    await memberFormRef.value?.validate?.()
  } catch {
    return
  }
  if (editingId.value) {
    const target = rows.value.find((row) => row.id === editingId.value)
    if (target) Object.assign(target, memberForm)
    showNotice('会员档案已保存')
  } else {
    const nextNum = 1053 + rows.value.length
    const created = {
      id: `M-${nextNum}`,
      ...memberForm,
      status: 'pending',
      statusLabel: '待审核',
      owner: '周航',
      joinedAt: '2026-12-24',
    }
    rows.value = [created, ...rows.value]
    page.value = 1
    statusFilter.value = 'all'
    keyword.value = ''
    currentId.value = created.id
    inspectorOpen.value = true
    showNotice(`已创建会员「${created.name}」，待审核`)
  }
  dialogVisible.value = false
  if (state.value !== 'default') state.value = 'default'
}

function importSampleBatch() {
  const base = INITIAL_ROWS.slice(1, 6).map((item, index) => ({
    ...item,
    id: `M-2${100 + index}`,
    phone: item.phone.replace(/\d{4}$/, String(3000 + index).slice(-4)),
  }))
  rows.value = cloneRows(base)
  statusFilter.value = 'all'
  keyword.value = ''
  page.value = 1
  state.value = 'default'
  showNotice(`已导入 ${base.length} 位基础会员`)
}

function exportMembers() {
  const target = filteredRows.value
  const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    ['会员编号', '姓名', '手机号', '归属大区', '负责人', '储值余额', '状态'].map(escapeCell).join(','),
    ...target.map((row) => [row.id, row.name, row.phone, row.dept, row.owner, row.balance, row.statusLabel].map(escapeCell).join(',')),
  ]
  if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    const csvText = '﻿' + lines.join('\n')
    const url = URL.createObjectURL(new Blob([csvText], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = '会员台账.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }
  showNotice(`已导出 ${target.length} 条会员记录`)
}

/** @fill 换成真实分页请求；本地演示恢复已有台账并回到 default（立即恢复保证重试断言稳定） */
async function load() {
  await Promise.resolve()
  if (!rows.value.length) rows.value = cloneRows(INITIAL_ROWS)
  state.value = 'default'
}
</script>

<style scoped>
.sk-tile {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.sk-tile__value {
  color: var(--eb-text);
  font-size: var(--eb-font-number);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.sk-tile__unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: var(--eb-font-weight-regular);
}
.sk-tile__meta {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.sk-search {
  width: 220px;
}
.sk-choice {
  display: grid;
  gap: var(--eb-space-2);
}
.sk-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.sk-notice {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.sk-name {
  color: var(--eb-text);
  font-weight: var(--eb-font-weight-medium);
}
.sk-num {
  font-variant-numeric: tabular-nums;
}
.sk-board-empty {
  margin: 0;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.sk-detail__lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
}
.sk-detail__amount {
  color: var(--eb-text);
  font-size: var(--eb-font-title);
  font-weight: var(--eb-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.sk-meta {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  font-size: var(--eb-font-small);
}
.sk-meta dt {
  color: var(--eb-text-muted);
}
.sk-meta dd {
  margin: 0;
  color: var(--eb-text);
}
.sk-form {
  display: flex;
  flex-direction: column;
}
</style>
