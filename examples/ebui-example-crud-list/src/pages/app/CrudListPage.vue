<template>
  <!-- recipe: workspace-list -->
  <!-- primary-audit: 顶栏新建会员、勾选后批量启用、Inspector 编辑档案与整体空态新建分属不同上下文，同屏最多 1–2 个 -->
  <eb-app-shell
    title="云眠数科"
    subtitle="会员资产中心"
    logo-text="云"
    :active-menu="statusFilter"
    active-title="会员台账"
    :breadcrumb-items="[{ label: '云眠数科' }, { label: '会员管理' }]"
    :collapsed="collapsed"
    :is-dark="isDark"
    search-placeholder="搜索姓名、手机号或邮箱"
    @update:collapsed="collapsed = $event"
    @search="commandVisible = true"
  >
    <template #menu>
      <eb-menu-item-group title="会员状态">
        <eb-menu-item index="all" @click="setStatusFilter('all')">
          <eb-icon name="team" :size="16" /><span>全部会员</span>
          <span class="nav-count">{{ allMembers.length }}</span>
        </eb-menu-item>
        <eb-menu-item index="active" @click="setStatusFilter('active')">
          <eb-icon name="check-circle" :size="16" /><span>已启用</span>
          <span class="nav-count">{{ countByStatus('active') }}</span>
        </eb-menu-item>
        <eb-menu-item index="pending" @click="setStatusFilter('pending')">
          <eb-icon name="clock" :size="16" /><span>待审核</span>
          <span class="nav-count">{{ countByStatus('pending') }}</span>
        </eb-menu-item>
        <eb-menu-item index="disabled" @click="setStatusFilter('disabled')">
          <eb-icon name="hide" :size="16" /><span>已禁用</span>
          <span class="nav-count">{{ countByStatus('disabled') }}</span>
        </eb-menu-item>
      </eb-menu-item-group>
    </template>

    <template #sidebar-utility>
      <eb-button text class="side-action" @click="ioVisible = true">
        <eb-icon name="upload" :size="16" /><span>批量导入</span>
      </eb-button>
      <eb-button text class="side-action" @click="manualRefresh">
        <eb-icon name="refresh-right" :size="16" /><span>刷新台账</span>
      </eb-button>
    </template>

    <template #sidebar-footer>
      <eb-avatar class="account-avatar" :size="32">林</eb-avatar>
      <span class="account-copy">
        <strong class="account-name">林晓</strong>
        <small class="account-desc">linxiao@yunmian.cn</small>
      </span>
      <eb-button
        variant="ghost"
        circle
        :aria-label="isDark ? '切换浅色主题' : '切换暗色主题'"
        :title="isDark ? '切换浅色主题' : '切换暗色主题'"
        @click="toggleDark"
      >
        <eb-icon :name="isDark ? 'sunny' : 'moon'" :size="16" />
      </eb-button>
    </template>

    <template #topbar-actions>
      <eb-button text @click="exportCsv">
        <eb-icon name="download" :size="14" /><span>导出 CSV</span>
      </eb-button>
    </template>

    <template #topbar-primary>
      <eb-button type="primary" @click="openCreate">
        <eb-icon name="plus" :size="14" />新建会员
      </eb-button>
    </template>

    <eb-data-workspace
      ref="workspaceRef"
      v-model:inspector-open="inspectorOpen"
      title="会员台账"
      :description="summaryText"
      :state="workspaceState"
      :framed="view === 'table'"
      :selection-count="selection.length"
      :inspector-title="selected?.name || ''"
      :inspector-subtitle="selected ? `会员编号 ${selected.id} · ${LEVEL_LABEL[selected.level]}` : ''"
      @retry="reloadAll"
      @clear-selection="clearSelection"
      @inspector-close="onInspectorClose"
    >
      <!-- 4 个普通等高 KPI：全部由真实会员数据派生 -->
      <template v-if="workspaceState === 'default'" #widgets>
        <eb-widget title="会员总数" icon="team" class="kpi-card">
          <div class="kpi-value">{{ allMembers.length }}<span class="kpi-unit">人</span></div>
          <p class="kpi-trend">启用率 {{ activeRate }}%</p>
        </eb-widget>
        <eb-widget title="高等级会员" icon="award" class="kpi-card">
          <div class="kpi-value">{{ vipCount }}<span class="kpi-unit">人</span></div>
          <p class="kpi-trend">铂金 {{ countByLevel('platinum') }} · 黄金 {{ countByLevel('gold') }}</p>
        </eb-widget>
        <eb-widget title="储值余额合计" icon="wallet" class="kpi-card">
          <div class="kpi-value">¥{{ totalBalanceWan }}<span class="kpi-unit">万</span></div>
          <p class="kpi-trend">人均 ¥{{ avgBalance.toLocaleString('zh-CN') }}</p>
        </eb-widget>
        <eb-widget title="待审核会员" icon="clock" class="kpi-card">
          <div class="kpi-value">{{ countByStatus('pending') }}<span class="kpi-unit">人</span></div>
          <p class="kpi-trend">占会员总数 {{ pendingRate }}%</p>
        </eb-widget>
      </template>

      <template v-if="workspaceState === 'default'" #views>
        <eb-segmented v-model="view" :options="viewOptions" aria-label="切换表格与等级看板" />
      </template>

      <template v-if="workspaceState === 'default'" #views-actions>
        <eb-popover v-if="view === 'table'" trigger="click" placement="bottom-end" :width="216" title="显示列">
          <eb-button text size="small" class="tool-btn">
            <eb-icon name="table" :size="14" /><span>列设置</span>
          </eb-button>
          <template #content>
            <eb-checkbox-group v-model="visibleCols" class="col-group" aria-label="显示的表格列">
              <eb-checkbox v-for="col in allColumns" :key="col.prop" :label="col.prop">{{ col.label }}</eb-checkbox>
            </eb-checkbox-group>
          </template>
        </eb-popover>
      </template>

      <!-- 单一状态源 statusFilter：侧栏高亮与 Segmented 双向同步 -->
      <template v-if="workspaceState === 'default'" #filters>
        <eb-segmented v-model="statusFilter" :options="statusFilterOptions" size="small" aria-label="按账户状态筛选" />
        <eb-input
          v-model="keyword"
          size="small"
          class="filter-keyword"
          placeholder="姓名、手机号或邮箱"
          prefix-icon="search"
          aria-label="关键词搜索"
        />
        <eb-popover trigger="click" placement="bottom-end" :width="260" title="更多筛选">
          <eb-button text size="small" class="tool-btn">
            <eb-icon name="filter" :size="14" /><span>筛选</span>
            <i v-if="hasFilter" class="filter-dot" aria-hidden="true" />
          </eb-button>
          <template #content>
            <div class="filter-pop">
              <label class="filter-label">会员等级</label>
              <eb-select v-model="levelFilter" :options="levelFilterOptions" aria-label="按会员等级筛选" />
              <label class="filter-label">所属部门</label>
              <eb-select v-model="deptFilter" :options="deptFilterOptions" aria-label="按所属部门筛选" />
            </div>
          </template>
        </eb-popover>
        <eb-button v-if="hasFilter" text size="small" @click="clearFilter">清空筛选</eb-button>
        <span class="result-count">共 {{ filteredTotal }} 位会员</span>
      </template>

      <!-- 勾选后浮现的批量操作 -->
      <template #selection-actions>
        <eb-button size="small" type="primary" @click="batchEnable">批量启用</eb-button>
        <eb-popconfirm
          :title="`确认删除已选的 ${selection.length} 位会员？`"
          confirm-button-text="确认删除"
          cancel-button-text="取消"
          @confirm="batchDelete"
        >
          <eb-button size="small" type="danger">批量删除</eb-button>
        </eb-popconfirm>
        <eb-button size="small" @click="clearSelection">取消选择</eb-button>
      </template>

      <!-- 表格 / 等级看板双分支，筛选为空统一进入同一空态 -->
      <eb-data-table
        v-if="view === 'table' && pagedRows.length"
        ref="tableRef"
        :data="pagedRows"
        :columns="displayedColumns"
        :loading="tableLoading"
        :selectable="true"
        :total="filteredTotal"
        :page="page"
        :page-size="pageSize"
        :page-sizes="[20, 50, 100]"
        :show-pagination="true"
        :hide-on-single-page="true"
        :show-total="false"
        :operations-width="64"
        :operations-fixed="false"
        :table-attrs="{ highlightCurrentRow: true, stripe: false }"
        @page-change="onPageChange"
        @row-click="openMember"
        @selection-change="selection = $event"
      >
        <template #name="{ row }">
          <span class="member-cell">
            <span class="member-mark">{{ row.name.slice(0, 1) }}</span>
            <span class="member-copy">
              <strong>{{ row.name }}</strong>
              <small>{{ row.email }}</small>
            </span>
          </span>
        </template>
        <template #level="{ row }">
          <eb-tag :type="row.level === 'platinum' ? 'primary' : 'info'" effect="light">{{ LEVEL_LABEL[row.level] }}</eb-tag>
        </template>
        <template #owner="{ row }">
          <span class="owner-text">{{ row.owner }} · {{ row.dept }}</span>
        </template>
        <template #balance="{ row }">
          <span class="money">¥{{ row.balance.toLocaleString('zh-CN') }}</span>
        </template>
        <template #status="{ row }">
          <eb-tag :type="STATUS_MAP[row.status]?.type || 'info'" effect="light">
            {{ STATUS_MAP[row.status]?.label || row.status }}
          </eb-tag>
        </template>
        <template #operations="{ row }">
          <eb-button link size="small" @click.stop="openEdit(row)">编辑</eb-button>
        </template>
      </eb-data-table>

      <eb-board v-else-if="view === 'board' && filteredMembers.length" :columns="levelBoardColumns" :column-action="false">
        <template #default="{ column }">
          <eb-board-card
            v-for="member in membersOfLevel(column.key)"
            :key="member.id"
            :id="`#${member.id}`"
            :title="member.name"
            :aside="`¥${member.balance.toLocaleString('zh-CN')}`"
            :parent="`${member.dept} · ${STATUS_MAP[member.status]?.label}`"
            :date="member.phone"
            :selected="member.id === selectedId"
            @click="openMember(member)"
          />
          <div v-if="!membersOfLevel(column.key).length" class="board-empty">暂无{{ column.label }}</div>
        </template>
      </eb-board>

      <eb-empty-state
        v-else
        class="filter-empty"
        icon="search"
        title="没有符合条件的会员"
        description="调整状态、等级或关键词筛选条件后再试。"
      >
        <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
      </eb-empty-state>

      <!-- 彻底空态 -->
      <template #empty>
        <eb-empty-state icon="team" title="还没有会员记录" description="创建会员档案后即可维护等级与储值信息。">
          <template #actions><eb-button type="primary" @click="openCreate">新建会员</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 右侧停靠会员档案 -->
      <template #inspector>
        <div v-if="selected" class="detail">
          <div class="detail-lead">
            <eb-tag :type="STATUS_MAP[selected.status]?.type || 'info'" effect="light">
              {{ STATUS_MAP[selected.status]?.label }}
            </eb-tag>
            <span class="detail-balance">¥{{ selected.balance.toLocaleString('zh-CN') }}</span>
          </div>
          <dl class="detail-meta">
            <dt>手机号</dt><dd>{{ selected.phone }}</dd>
            <dt>邮箱</dt><dd>{{ selected.email || '未填写' }}</dd>
            <dt>会员等级</dt><dd>{{ LEVEL_LABEL[selected.level] }}</dd>
            <dt>归属部门</dt><dd>{{ selected.dept }}</dd>
            <dt>负责人</dt><dd>{{ selected.owner }}</dd>
            <dt>创建时间</dt><dd>{{ selected.createdAt }}</dd>
            <dt>最近登录</dt><dd>{{ selected.lastLoginAt }}</dd>
          </dl>
          <p v-if="selected.status === 'pending'" class="detail-note">账户处于待审核状态，审核启用后可正常享受会员权益。</p>
        </div>
      </template>

      <template #inspector-footer>
        <template v-if="selected">
          <eb-popconfirm
            title="删除后不可恢复，确认删除该会员？"
            confirm-button-text="删除"
            cancel-button-text="取消"
            @confirm="removeSelected"
          >
            <eb-button>删除</eb-button>
          </eb-popconfirm>
          <eb-button @click="toggleSelectedStatus">
            {{ selected.status === 'active' ? '禁用账户' : '审核启用' }}
          </eb-button>
          <eb-button type="primary" @click="openEdit(selected)">编辑档案</eb-button>
        </template>
      </template>
    </eb-data-workspace>

    <!-- 新建 / 编辑会员弹窗 -->
    <eb-dialog v-model="formVisible" :title="editing ? `编辑会员 · ${editing.name}` : '新建会员'" width="480px">
      <form id="member-form" class="form" @submit.prevent="submitMember">
        <div class="field-row">
          <div class="field">
            <label for="member-name">会员姓名</label>
            <eb-input id="member-name" v-model="form.name" required placeholder="输入会员姓名" />
          </div>
          <div class="field">
            <label for="member-phone">手机号</label>
            <eb-input id="member-phone" v-model="form.phone" required placeholder="11 位手机号" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="member-email">邮箱</label>
            <eb-input id="member-email" v-model="form.email" placeholder="name@yunmian.cn" />
          </div>
          <div class="field">
            <label for="member-balance">账户余额（元）</label>
            <eb-input id="member-balance" v-model="form.balance" type="number" min="0" placeholder="0" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="member-level">会员等级</label>
            <eb-select id="member-level" v-model="form.level" :options="levelSelectOptions" />
          </div>
          <div class="field">
            <label for="member-dept">所属部门</label>
            <eb-select id="member-dept" v-model="form.dept" :options="deptSelectOptions" />
          </div>
        </div>
        <div class="field">
          <label>账户状态</label>
          <eb-radio-group v-model="form.status">
            <eb-radio v-for="s in MEMBER_STATUS" :key="s.value" :label="s.value">{{ s.label }}</eb-radio>
          </eb-radio-group>
        </div>
      </form>
      <template #footer>
        <eb-button @click="formVisible = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="member-form">保存会员</eb-button>
      </template>
    </eb-dialog>

    <!-- 批量导入弹窗（唯一导入口） -->
    <eb-dialog v-model="ioVisible" title="批量导入会员" width="480px">
      <p class="import-desc">确认后将 3 位新会员写入当前台账，并同步更新等级与余额统计。</p>
      <ul class="import-list">
        <li v-for="item in IMPORT_PREVIEW" :key="item.phone">
          <span class="import-name">{{ item.name }}</span>
          <span class="import-meta">{{ LEVEL_LABEL[item.level] }} · {{ item.dept }} · {{ item.phone }}</span>
        </li>
      </ul>
      <template #footer>
        <eb-button @click="ioVisible = false">取消</eb-button>
        <eb-button type="primary" @click="runImport">确认导入</eb-button>
      </template>
    </eb-dialog>

    <eb-command-palette v-model="commandVisible" :commands="commands" placeholder="搜索会员姓名、手机号或执行操作…" />
  </eb-app-shell>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { EbMessage, closeAllPoppers, useDarkMode } from '@wil-works/evoke-business-ui'
import {
  DEPTS,
  LEVEL_LABEL,
  MEMBER_LEVEL,
  MEMBER_STATUS,
  createMember,
  fetchMembers,
  removeMembers,
  updateMember,
} from '../mock.js'

const { isDark, toggleDark } = useDarkMode()
const collapsed = ref(false)
const view = ref('table')
const keyword = ref('')
const levelFilter = ref('all')
const statusFilter = ref('all')
const deptFilter = ref('all')
const page = ref(1)
const pageSize = ref(20)
const allMembers = ref([])
const selection = ref([])
const selectedId = ref(null)
const inspectorOpen = ref(false)
const workspaceRef = ref(null)
const tableRef = ref(null)
const formVisible = ref(false)
const ioVisible = ref(false)
const commandVisible = ref(false)
const editing = ref(null)
const initialLoading = ref(true)
const tableLoading = ref(false)
const loadError = ref(false)
const forcedState = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('state') : null

watch(view, () => {
  closeAllPoppers()
  clearSelection()
})

const STATUS_MAP = Object.fromEntries(MEMBER_STATUS.map((s) => [s.value, s]))
const viewOptions = [
  { label: '表格', value: 'table' },
  { label: '等级看板', value: 'board' },
]
const statusFilterOptions = [
  { label: '全部', value: 'all' },
  ...MEMBER_STATUS.map((s) => ({ label: s.label, value: s.value })),
]
const levelFilterOptions = [
  { label: '全部等级', value: 'all' },
  ...MEMBER_LEVEL.map((l) => ({ label: l.label, value: l.value })),
]
const deptFilterOptions = [
  { label: '全部部门', value: 'all' },
  ...DEPTS.map((d) => ({ label: d, value: d })),
]
const levelSelectOptions = MEMBER_LEVEL.map((l) => ({ label: l.label, value: l.value }))
const deptSelectOptions = DEPTS.map((d) => ({ label: d, value: d }))

const IMPORT_PREVIEW = [
  { name: '周明远', phone: '13921860176', email: 'zhoumingyuan@yunmian.cn', level: 'platinum', dept: DEPTS[0] },
  { name: '许清欢', phone: '13860923341', email: 'xuqinghuan@yunmian.cn', level: 'gold', dept: DEPTS[1] },
  { name: '陈景行', phone: '13755289410', email: 'chenjingxing@yunmian.cn', level: 'basic', dept: DEPTS[2] },
]

const allColumns = [
  { prop: 'name', label: '会员', minWidth: 176, slot: 'name' },
  { prop: 'phone', label: '手机号', width: 114 },
  { prop: 'level', label: '等级', width: 90, slot: 'level' },
  { prop: 'owner', label: '负责团队', minWidth: 120, slot: 'owner' },
  { prop: 'balance', label: '账户余额', width: 96, slot: 'balance', align: 'right' },
  { prop: 'status', label: '状态', width: 82, slot: 'status' },
]
const visibleCols = ref(allColumns.map((c) => c.prop))
const displayedColumns = computed(() => allColumns.filter((c) => visibleCols.value.includes(c.prop)))

const form = reactive({
  name: '',
  phone: '',
  email: '',
  level: 'basic',
  dept: DEPTS[0],
  status: 'active',
  balance: '0',
})

/* ── 数据加载与单一过滤状态 ── */
async function reloadAll(silent = false) {
  loadError.value = false
  if (!silent && !initialLoading.value) tableLoading.value = true
  try {
    const res = await fetchMembers({ page: 1, pageSize: 500 })
    allMembers.value = res.list
  } catch (e) {
    loadError.value = true
  } finally {
    initialLoading.value = false
    tableLoading.value = false
  }
}

onMounted(() => {
  reloadAll(true)
})

const filteredMembers = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return allMembers.value.filter((m) => {
    const hitQ = !q || `${m.name} ${m.phone} ${m.email} ${m.owner}`.toLowerCase().includes(q)
    const hitLevel = levelFilter.value === 'all' || m.level === levelFilter.value
    const hitStatus = statusFilter.value === 'all' || m.status === statusFilter.value
    const hitDept = deptFilter.value === 'all' || m.dept === deptFilter.value
    return hitQ && hitLevel && hitStatus && hitDept
  })
})

const filteredTotal = computed(() => filteredMembers.value.length)
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredMembers.value.slice(start, start + pageSize.value)
})

watch([keyword, levelFilter, statusFilter, deptFilter], () => {
  page.value = 1
})

const hasFilter = computed(() =>
  keyword.value.trim() !== '' ||
  statusFilter.value !== 'all' ||
  levelFilter.value !== 'all' ||
  deptFilter.value !== 'all',
)
const selected = computed(() => allMembers.value.find((m) => m.id === selectedId.value) || null)

const workspaceState = computed(() => {
  if (forcedState) return forcedState
  if (initialLoading.value) return 'loading'
  if (loadError.value) return 'error'
  return allMembers.value.length ? 'default' : 'empty'
})

const summaryText = computed(() => {
  if (workspaceState.value !== 'default') return '集中维护会员档案、等级权益与储值余额。'
  const scope = statusFilter.value === 'all' ? '全部状态' : `状态为「${STATUS_MAP[statusFilter.value]?.label}」`
  return `当前显示${scope}会员 ${filteredTotal.value} 位，台账共 ${allMembers.value.length} 位。`
})

/* ── 统计指标：全部由 allMembers 派生 ── */
const countByLevel = (lv) => allMembers.value.filter((m) => m.level === lv).length
const countByStatus = (st) => allMembers.value.filter((m) => m.status === st).length
const activeRate = computed(() => (allMembers.value.length ? Math.round((countByStatus('active') / allMembers.value.length) * 100) : 0))
const pendingRate = computed(() => (allMembers.value.length ? Math.round((countByStatus('pending') / allMembers.value.length) * 100) : 0))
const vipCount = computed(() => countByLevel('platinum') + countByLevel('gold'))
const totalBalance = computed(() => allMembers.value.reduce((s, m) => s + Number(m.balance || 0), 0))
const totalBalanceWan = computed(() => (totalBalance.value / 10000).toFixed(1))
const avgBalance = computed(() => (allMembers.value.length ? Math.round(totalBalance.value / allMembers.value.length) : 0))

const levelBoardColumns = computed(() => [
  { key: 'platinum', label: '铂金会员', icon: 'award', tone: 'neutral', count: membersOfLevel('platinum').length },
  { key: 'gold', label: '黄金会员', icon: 'star', tone: 'neutral', count: membersOfLevel('gold').length },
  { key: 'basic', label: '普通会员', icon: 'user', tone: 'neutral', count: membersOfLevel('basic').length },
])

function membersOfLevel(level) {
  return filteredMembers.value.filter((m) => m.level === level)
}

/* ── 交互动作 ── */
function setStatusFilter(value) {
  statusFilter.value = value
  page.value = 1
}

function clearFilter() {
  keyword.value = ''
  deptFilter.value = 'all'
  levelFilter.value = 'all'
  statusFilter.value = 'all'
  page.value = 1
}

async function manualRefresh() {
  await reloadAll(false)
  EbMessage.success('会员台账已刷新')
}

function onPageChange({ page: p, pageSize: ps }) {
  if (p !== undefined) page.value = p
  if (ps !== undefined) pageSize.value = ps
}

function openMember(member) {
  selectedId.value = member.id
  inspectorOpen.value = true
}

function onInspectorClose() {
  inspectorOpen.value = false
  selectedId.value = null
}

function clearSelection() {
  tableRef.value?.clearSelection?.()
  selection.value = []
}

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', phone: '', email: '', level: 'basic', dept: DEPTS[0], status: 'active', balance: '0' })
  formVisible.value = true
}

function openEdit(member) {
  editing.value = member
  Object.assign(form, {
    name: member.name,
    phone: member.phone,
    email: member.email,
    level: member.level,
    dept: member.dept,
    status: member.status,
    balance: String(member.balance),
  })
  formVisible.value = true
}

async function submitMember() {
  if (!form.name.trim()) {
    EbMessage.warning('请填写会员姓名')
    return
  }
  if (!/^1[3-9]\d{9}$/.test(form.phone.trim())) {
    EbMessage.warning('请输入合法的 11 位手机号')
    return
  }
  const payload = {
    name: form.name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim() || 'crm@yunmian.cn',
    level: form.level,
    dept: form.dept,
    status: form.status,
    balance: Math.max(0, Number(form.balance || 0)),
  }
  if (editing.value) {
    updateMember(editing.value.id, payload)
    EbMessage.success(`已更新会员「${payload.name}」`)
  } else {
    const created = createMember(payload)
    clearFilter()
    page.value = 1
    view.value = 'table'
    selectedId.value = created.id
    EbMessage.success(`已新建会员「${payload.name}」`)
  }
  formVisible.value = false
  await reloadAll(true)
}

async function toggleSelectedStatus() {
  if (!selected.value) return
  const next = selected.value.status === 'active' ? 'disabled' : 'active'
  updateMember(selected.value.id, { status: next })
  await reloadAll(true)
  EbMessage.success(next === 'active' ? '已启用该会员账户' : '已禁用该会员账户')
}

async function removeSelected() {
  if (!selected.value) return
  const name = selected.value.name
  removeMembers([selected.value.id])
  onInspectorClose()
  await reloadAll(true)
  EbMessage.success(`已删除会员「${name}」`)
}

async function batchEnable() {
  selection.value.forEach((row) => updateMember(row.id, { status: 'active' }))
  const count = selection.value.length
  clearSelection()
  await reloadAll(true)
  EbMessage.success(`已批量启用 ${count} 位会员`)
}

async function batchDelete() {
  const ids = selection.value.map((r) => r.id)
  const removed = removeMembers(ids)
  if (ids.includes(selectedId.value)) onInspectorClose()
  clearSelection()
  await reloadAll(true)
  if (pagedRows.value.length === 0 && page.value > 1) page.value -= 1
  EbMessage.success(`已删除 ${removed} 位会员`)
}

async function runImport() {
  IMPORT_PREVIEW.forEach((item) => createMember({ ...item, status: 'active', balance: 0 }))
  ioVisible.value = false
  clearFilter()
  page.value = 1
  await reloadAll(true)
  EbMessage.success(`已导入 ${IMPORT_PREVIEW.length} 位会员`)
}

function exportCsv() {
  if (typeof document === 'undefined') return
  const header = '编号,姓名,手机号,邮箱,等级,部门,负责人,余额,状态'
  const lines = filteredMembers.value.map((m) => [
    m.id,
    m.name,
    m.phone,
    m.email,
    LEVEL_LABEL[m.level],
    m.dept,
    m.owner,
    m.balance,
    STATUS_MAP[m.status]?.label,
  ].join(','))
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'yunmian-members.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  EbMessage.success(`已导出 ${filteredMembers.value.length} 位会员`)
}

const commands = computed(() => [
  { id: 'new-member', label: '新建会员档案', group: '常用操作', icon: 'plus', action: openCreate },
  { id: 'import-members', label: '批量导入会员', group: '常用操作', icon: 'upload', action: () => { ioVisible.value = true } },
  { id: 'export-members', label: '导出当前筛选结果 CSV', group: '常用操作', icon: 'download', action: exportCsv },
  { id: 'view-table', label: '切换到表格视图', group: '视图切换', icon: 'table', action: () => { view.value = 'table' } },
  { id: 'view-board', label: '切换到等级看板', group: '视图切换', icon: 'layout', action: () => { view.value = 'board' } },
  { id: 'nav-active', label: '只看已启用会员', group: '状态筛选', icon: 'check-circle', action: () => setStatusFilter('active') },
  { id: 'nav-pending', label: '只看待审核会员', group: '状态筛选', icon: 'clock', action: () => setStatusFilter('pending') },
  ...allMembers.value.map((m) => ({
    id: `mem-${m.id}`,
    label: `${m.name} · ${LEVEL_LABEL[m.level]}（${m.phone}）`,
    group: '会员档案',
    icon: 'user',
    action: () => {
      clearFilter()
      view.value = 'table'
      page.value = 1
      openMember(m)
    },
  })),
])
</script>

<style scoped>
.nav-count {
  margin-left: auto;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
  font-variant-numeric: tabular-nums;
}

.side-action {
  width: 100%;
  justify-content: flex-start;
  color: var(--eb-text-secondary);
  font-weight: 500;
}

.account-avatar {
  flex: 0 0 auto;
  color: var(--eb-color-primary);
  background: var(--eb-primary-soft);
  font-weight: 600;
}

.account-copy {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.account-name {
  overflow: hidden;
  color: var(--eb-text);
  font-size: var(--eb-font-body);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-desc {
  margin-top: var(--eb-space-1);
  overflow: hidden;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kpi-value {
  color: var(--eb-text);
  font-size: var(--eb-font-metric);
  font-weight: 600;
  line-height: var(--eb-font-metric-line);
  letter-spacing: var(--eb-font-metric-track);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.kpi-unit {
  margin-left: var(--eb-space-1);
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
  font-weight: 400;
}

.kpi-trend {
  margin-top: var(--eb-space-3);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-1);
}

.filter-keyword {
  width: 200px;
}

.filter-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--eb-color-primary);
}

.filter-pop {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}

.filter-label {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: 500;
}

.result-count {
  margin-left: auto;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.col-group {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}

.member-cell {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
}

.member-mark {
  width: var(--eb-space-6);
  height: var(--eb-space-6);
  flex: 0 0 auto;
  display: inline-grid;
  place-items: center;
  border-radius: var(--eb-radius-control);
  background: var(--eb-surface-subtle);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: 600;
}

.member-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.member-copy strong {
  color: var(--eb-text);
  font-weight: 500;
}

.member-copy small {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
}

.owner-text {
  color: var(--eb-text-secondary);
}

.money {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.filter-empty {
  min-height: 240px;
  padding: var(--eb-space-8) var(--eb-space-4);
}

.board-empty {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
  padding: var(--eb-space-3) 0;
}

.detail {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}

.detail-lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
}

.detail-balance {
  color: var(--eb-text);
  font-size: var(--eb-font-metric);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.detail-meta {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: var(--eb-space-2) var(--eb-space-3);
  margin: 0;
  font-size: var(--eb-font-body);
}

.detail-meta dt {
  color: var(--eb-text-muted);
}

.detail-meta dd {
  margin: 0;
  color: var(--eb-text);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.detail-note {
  margin: 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  line-height: 1.5;
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}

.field label {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: 500;
}

.field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--eb-space-3);
}

.import-desc {
  margin: 0 0 var(--eb-space-3);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
}

.import-list {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.import-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  padding: var(--eb-space-2) var(--eb-space-3);
  background: var(--eb-surface-subtle);
  border-radius: var(--eb-radius-control);
}

.import-name {
  color: var(--eb-text);
  font-weight: 500;
}

.import-meta {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}

@media (max-width: 640px) {
  .field-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .filter-keyword {
    width: 100%;
  }
}
</style>
