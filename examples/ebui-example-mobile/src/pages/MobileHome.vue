<template>
  <div ref="shellRef" class="mb-shell">
    <template v-if="loggedIn">
      <header class="mb-appbar">
        <div>
          <div class="mb-appbar__hello">
            {{ activeTab === 'todo' ? `你好，${profile.name}` : currentTabLabel }}
          </div>
          <div class="mb-appbar__sub">云眠数科 · 移动审批助手</div>
        </div>
        <div class="mb-appbar__right">
          <button type="button" class="mb-icon-btn" aria-label="查看消息" @click="switchTab('message')">
            <eb-badge :value="unreadCount" :max="99" :hidden="!unreadCount">
              <eb-icon name="bell" :size="18" />
            </eb-badge>
          </button>
          <button type="button" class="mb-avatar-btn" aria-label="个人中心" @click="switchTab('mine')">
            <eb-avatar :size="30">{{ profile.name.slice(0, 1) }}</eb-avatar>
          </button>
        </div>
      </header>

      <main ref="bodyRef" class="mb-body">
        <!-- 待办审批主路径 -->
        <template v-if="activeTab === 'todo'">
          <div class="mb-stats">
            <div v-for="s in statCards" :key="s.label" class="mb-stat">
              <span class="mb-stat__label">{{ s.label }}</span>
              <strong class="mb-stat__value">{{ s.value }}</strong>
              <span class="mb-stat__note" :class="s.tone">{{ s.note }}</span>
            </div>
          </div>

          <div class="mb-panel mb-filter-panel">
            <eb-segmented v-model="todoFilter" block :options="todoFilterOptions" />
          </div>

          <div class="mb-panel">
            <div class="mb-panel__head">
              <h3 class="mb-panel__title">{{ currentFilterLabel }}</h3>
              <span class="mb-panel__count">{{ visibleItems.length }} 笔</span>
            </div>
            <div v-if="visibleItems.length" class="mb-approval-list">
              <div v-for="item in visibleItems" :key="item.id" class="mb-approval">
                <div class="mb-approval__top">
                  <button type="button" class="mb-approval__title" @click="openDetail(item)">{{ item.title }}</button>
                  <eb-status-tag :value="item.status" :statuses="APPROVAL_STATUS" />
                </div>
                <div class="mb-approval__meta">
                  <span>{{ item.applicant }} · {{ item.typeLabel }}</span>
                  <strong>{{ money(item.amount) }}</strong>
                </div>
                <div class="mb-approval__progress">
                  <span>{{ item.stageLabel }}</span>
                  <eb-progress :percentage="item.progress" :stroke-width="6" />
                </div>
                <div class="mb-approval__bottom">
                  <span class="mb-approval__time" :class="{ 'is-overdue': item.overdue && item.status === 'pending' }">
                    {{ item.time }}
                  </span>
                  <div class="mb-approval__actions">
                    <eb-button size="small" @click="openDetail(item)">详情</eb-button>
                    <eb-button v-if="item.status === 'pending'" size="small" type="primary" @click="openHandle(item)">处理</eb-button>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="mb-empty">
              <eb-empty description="当前分类下没有审批记录" />
            </div>
          </div>
        </template>

        <!-- 消息中心 -->
        <template v-else-if="activeTab === 'message'">
          <div class="mb-panel mb-filter-panel">
            <eb-segmented
              v-model="messageType"
              block
              :options="[{ label: '全部', value: 'all' }, { label: '审批', value: 'approve' }, { label: '系统', value: 'system' }]"
            />
          </div>
          <div class="mb-panel">
            <div class="mb-panel__head">
              <h3 class="mb-panel__title">消息通知</h3>
              <eb-button text type="primary" size="small" :disabled="!unreadCount" @click="clearUnread">全部标为已读</eb-button>
            </div>
            <div class="mb-msg-list">
              <button
                v-for="msg in filteredMessages"
                :key="msg.id"
                type="button"
                class="mb-msg"
                :class="{ 'is-unread': msg.unread }"
                @click="openMessage(msg)"
              >
                <span class="mb-msg__icon" :class="{ 'is-primary': msg.type === 'approve' }">
                  <eb-icon :name="MESSAGE_TYPE[msg.type].icon" :size="16" />
                </span>
                <span class="mb-msg__main">
                  <span class="mb-msg__title">
                    {{ msg.title }}
                    <i v-if="msg.unread" class="mb-msg__dot" />
                  </span>
                  <span class="mb-msg__desc">{{ msg.desc }}</span>
                </span>
                <span class="mb-msg__time">{{ msg.time }}</span>
              </button>
              <div v-if="!filteredMessages.length" class="mb-empty">
                <eb-empty description="暂无此类消息" />
              </div>
            </div>
          </div>
        </template>

        <!-- 我的 -->
        <template v-else-if="activeTab === 'mine'">
          <div class="mb-panel mb-profile">
            <eb-avatar :size="48">{{ profile.name.slice(0, 1) }}</eb-avatar>
            <div class="mb-profile__meta">
              <div class="mb-profile__name">{{ profile.name }}</div>
              <div class="mb-profile__desc">{{ profile.dept }} · {{ profile.role }}</div>
            </div>
            <eb-button size="small" @click="openEditProfile">编辑</eb-button>
          </div>

          <div class="mb-panel">
            <div class="mb-panel__head">
              <h3 class="mb-panel__title">本月工作概览</h3>
            </div>
            <div class="mb-kv-row"><span>我的报销单</span><strong>{{ profile.expenseCount }} 单</strong></div>
            <div class="mb-kv-row"><span>累计办结审批</span><strong>{{ completedCount }} 单</strong></div>
            <div class="mb-quota">
              <div class="mb-kv-row">
                <span>AI 办公助手额度</span>
                <span>{{ profile.creditsUsed }} / {{ profile.creditsTotal }}</span>
              </div>
              <eb-progress :percentage="Math.round((profile.creditsUsed / profile.creditsTotal) * 100)" :stroke-width="8" />
            </div>
          </div>

          <div class="mb-panel mb-menu-panel">
            <button v-for="m in mineMenus" :key="m.key" type="button" class="mb-menu-row" @click="openMineMenu(m.key)">
              <span class="mb-menu-row__left">
                <eb-icon :name="m.icon" :size="16" />
                {{ m.label }}
              </span>
              <eb-icon name="arrow-right" :size="14" />
            </button>
          </div>

          <div class="mb-panel mb-menu-panel">
            <button type="button" class="mb-menu-row mb-menu-row--logout" @click="logoutVisible = true">
              <span class="mb-menu-row__left">
                <eb-icon name="signout" :size="16" />
                退出登录
              </span>
            </button>
          </div>
        </template>
      </main>

      <nav class="mb-tabbar" aria-label="底部导航">
        <button
          v-for="t in TABS"
          :key="t.key"
          type="button"
          class="mb-tab"
          :class="{ 'is-active': activeTab === t.key }"
          @click="switchTab(t.key)"
        >
          <span class="mb-tab__icon-wrap">
            <eb-icon :name="t.icon" :size="19" />
            <i v-if="t.key === 'message' && unreadCount" class="mb-tab__dot">{{ unreadCount > 99 ? '99+' : unreadCount }}</i>
          </span>
          <span>{{ t.label }}</span>
        </button>
      </nav>
    </template>

    <div v-else class="mb-signed-out">
      <div class="mb-signed-out__mark">云</div>
      <h2 class="mb-signed-out__title">云眠移动审批</h2>
      <p class="mb-signed-out__desc">你已安全退出当前账号。重新登录后可继续处理待办审批与查看通知。</p>
      <eb-button type="primary" style="width: 100%" @click="relogin">重新登录</eb-button>
    </div>

    <!-- 审批详情 -->
    <eb-dialog v-model="detailVisible" title="审批单详情" width="88%" top="32px" align-center :append-to-body="false">
      <template v-if="selectedItem">
        <eb-steps :active="selectedItem.stageIndex" align-center size="small" class="mb-steps">
          <eb-step title="提交申请" />
          <eb-step title="主管审批" />
          <eb-step title="财务复核" />
        </eb-steps>
        <eb-detail-descriptions :column="1" :border="false" :data="selectedItem" :items="detailItems" />
        <div class="mb-reason"><strong>申请事由：</strong>{{ selectedItem.reason }}</div>
        <div v-if="selectedItem.opinion" class="mb-reason"><strong>处理意见：</strong>{{ selectedItem.opinion }}</div>
      </template>
      <template #footer>
        <eb-button @click="detailVisible = false">关闭</eb-button>
        <eb-button v-if="selectedItem?.status === 'pending'" type="primary" @click="handleFromDetail">去处理</eb-button>
      </template>
    </eb-dialog>

    <!-- 审批处理 -->
    <eb-dialog v-model="handleVisible" title="处理审批" width="88%" top="32px" align-center :append-to-body="false">
      <p class="mb-dialog-lead">{{ handleItem?.title }}</p>
      <eb-form label-width="64px">
        <eb-form-item label="处理结论">
          <eb-radio-group v-model="handleForm.action">
            <eb-radio label="approved">通过</eb-radio>
            <eb-radio label="rejected">驳回</eb-radio>
          </eb-radio-group>
        </eb-form-item>
        <eb-form-item label="处理意见">
          <eb-textarea v-model="handleForm.opinion" :rows="3" placeholder="驳回时需填写具体原因" />
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="handleVisible = false">取消</eb-button>
        <eb-button type="primary" @click="confirmHandle">确认处理</eb-button>
      </template>
    </eb-dialog>

    <!-- 消息详情 -->
    <eb-dialog v-model="messageVisible" :title="activeMessage?.title || '消息详情'" width="88%" top="32px" align-center :append-to-body="false">
      <p class="mb-msg-time-full">{{ activeMessage?.time }}</p>
      <p class="mb-msg-body">{{ activeMessage?.desc }}</p>
      <template #footer>
        <eb-button @click="messageVisible = false">关闭</eb-button>
        <eb-button v-if="linkedPendingTodo" type="primary" @click="goLinkedTodo">查看关联审批</eb-button>
      </template>
    </eb-dialog>

    <!-- 编辑资料 -->
    <eb-dialog v-model="profileVisible" title="编辑个人资料" width="88%" top="32px" align-center :append-to-body="false">
      <eb-form label-width="64px">
        <eb-form-item label="姓名"><eb-input v-model="profileDraft.name" /></eb-form-item>
        <eb-form-item label="部门"><eb-input v-model="profileDraft.dept" /></eb-form-item>
        <eb-form-item label="岗位"><eb-input v-model="profileDraft.role" /></eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="profileVisible = false">取消</eb-button>
        <eb-button type="primary" @click="saveProfile">保存</eb-button>
      </template>
    </eb-dialog>

    <!-- 我的单据 -->
    <eb-dialog v-model="expenseVisible" title="我的报销单" width="90%" top="32px" align-center :append-to-body="false">
      <div class="mb-bill-list">
        <div v-for="bill in myBills" :key="bill.id" class="mb-bill">
          <div class="mb-bill__top">
            <span>{{ bill.title }}</span>
            <eb-status-tag :value="bill.status" :statuses="APPROVAL_STATUS" />
          </div>
          <div class="mb-bill__sub"><span>{{ bill.id }}</span><strong>{{ money(bill.amount) }}</strong></div>
        </div>
      </div>
    </eb-dialog>

    <!-- 消息设置 -->
    <eb-dialog v-model="settingsVisible" title="消息通知设置" width="88%" top="32px" align-center :append-to-body="false">
      <div class="mb-setting-row"><span>待我审批提醒</span><eb-switch v-model="settingsDraft.todo" size="small" /></div>
      <div class="mb-setting-row"><span>处理结果通知</span><eb-switch v-model="settingsDraft.result" size="small" /></div>
      <div class="mb-setting-row"><span>夜间免打扰（22:00-08:00）</span><eb-switch v-model="settingsDraft.quiet" size="small" /></div>
      <template #footer>
        <eb-button @click="settingsVisible = false">取消</eb-button>
        <eb-button type="primary" @click="saveSettings">保存设置</eb-button>
      </template>
    </eb-dialog>

    <!-- 账号安全 -->
    <eb-dialog v-model="securityVisible" title="账号与安全" width="88%" top="32px" align-center :append-to-body="false">
      <p class="mb-security-info">绑定手机：138****6621<br>最近登录：今天 08:56 · 上海</p>
      <eb-form label-width="64px">
        <eb-form-item label="新密码"><eb-input v-model="passwordForm.next" type="password" show-password placeholder="至少 8 位字符" /></eb-form-item>
        <eb-form-item label="确认密码"><eb-input v-model="passwordForm.confirm" type="password" show-password placeholder="再次输入新密码" /></eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="securityVisible = false">取消</eb-button>
        <eb-button type="primary" @click="savePassword">更新密码</eb-button>
      </template>
    </eb-dialog>

    <!-- 退出登录二次确认 -->
    <eb-dialog v-model="logoutVisible" title="退出登录" width="86%" top="32px" align-center :append-to-body="false">
      <p class="mb-dialog-lead">确认退出当前账号？退出后需要重新登录才能继续处理审批。</p>
      <template #footer>
        <eb-button @click="logoutVisible = false">取消</eb-button>
        <eb-button type="danger" @click="confirmLogout">确认退出</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { profile, messages, MESSAGE_TYPE } from './mock.js'

const TABS = [
  { key: 'todo', label: '待办', icon: 'audit' },
  { key: 'message', label: '消息', icon: 'message' },
  { key: 'mine', label: '我的', icon: 'user' },
]

const APPROVAL_STATUS = [
  { value: 'pending', label: '审批中', type: 'warning' },
  { value: 'approved', label: '已通过', type: 'success' },
  { value: 'rejected', label: '已驳回', type: 'danger' },
]

const approvalItems = reactive([
  { id: 'BX-202612-0148', title: '深圳渠道商差旅报销', applicant: '宋佳', type: 'expense', typeLabel: '差旅报销', amount: 5240, stageIndex: 1, stageLabel: '当前节点：主管审批（2/3）', progress: 50, time: '截止今天 10:24', overdue: true, status: 'pending', reason: '深圳华南区渠道季度复盘出差 4 天交通与住宿费用。', opinion: '' },
  { id: 'CG-202612-0091', title: '设计部显示器采购申请', applicant: '周予安', type: 'general', typeLabel: '采购申请', amount: 8600, stageIndex: 1, stageLabel: '当前节点：部门负责人审批', progress: 50, time: '今天 18:00 前', overdue: false, status: 'pending', reason: '移动组新增 4 名外包同学工位显示器采购。', opinion: '' },
  { id: 'BX-202612-0142', title: '上海客户拜访交通报销', applicant: '林晓', type: 'expense', typeLabel: '交通报销', amount: 486.5, stageIndex: 2, stageLabel: '当前节点：财务复核（3/3）', progress: 80, time: '明天 12:00 前', overdue: false, status: 'pending', reason: '拜访浦东重点客户打车与高铁票据汇总。', opinion: '' },
  { id: 'HT-202612-0064', title: '年度云服务框架合同续签', applicant: '钱多多', type: 'general', typeLabel: '合同审批', amount: 128000, stageIndex: 3, stageLabel: '已完成全部审批', progress: 100, time: '今天 09:15 办结', overdue: false, status: 'approved', reason: '对象存储与 CDN 加速年度合同续费。', opinion: '预算内续签，价格条款已核对。' },
  { id: 'BX-202612-0136', title: '杭州展会物料费用报销', applicant: '高翔', type: 'expense', typeLabel: '活动报销', amount: 3180, stageIndex: 3, stageLabel: '已完成全部审批', progress: 100, time: '昨天 16:40 办结', overdue: false, status: 'approved', reason: '行业峰会易拉宝与宣传册制作费用。', opinion: '票据齐全，同意报销。' },
])

const loggedIn = ref(true)
const activeTab = ref('todo')
const todoFilter = ref('pending')
const bodyRef = ref(null)
const shellRef = ref(null)
const scrollMemories = reactive({})

const currentTabLabel = computed(() => TABS.find((t) => t.key === activeTab.value)?.label || '')
const pendingItems = computed(() => approvalItems.filter((i) => i.status === 'pending'))
const completedCount = computed(() => 18 + approvalItems.filter((i) => i.status !== 'pending' && i.time.startsWith('刚刚')).length)
const unreadCount = computed(() => messages.filter((m) => m.unread).length)

const statCards = computed(() => [
  { label: '待我审批', value: pendingItems.value.length, note: '实时同步审批流', tone: '' },
  { label: '今日已办结', value: 14 + approvalItems.filter((i) => i.time.startsWith('刚刚')).length, note: '平均处理 1.8 小时', tone: '' },
  { label: '临期事项', value: pendingItems.value.filter((i) => i.overdue).length, note: '需优先关注', tone: pendingItems.value.some((i) => i.overdue) ? 'is-warn' : '' },
  { label: '我的单据', value: profile.expenseCount, note: '本月已提交', tone: '' },
])

const todoFilterOptions = computed(() => [
  { label: `待处理 (${pendingItems.value.length})`, value: 'pending' },
  { label: '已办结', value: 'done' },
  { label: '全部', value: 'all' },
])

const visibleItems = computed(() => approvalItems.filter((i) => {
  if (todoFilter.value === 'pending') return i.status === 'pending'
  if (todoFilter.value === 'done') return i.status !== 'pending'
  return true
}))

const currentFilterLabel = computed(() => ({
  pending: '我的待办审批',
  done: '已办结审批',
  all: '全部审批单',
}[todoFilter.value]))

function switchTab(key) {
  if (activeTab.value === key) return
  if (bodyRef.value) scrollMemories[activeTab.value] = bodyRef.value.scrollTop
  activeTab.value = key
  nextTick(() => {
    if (bodyRef.value) bodyRef.value.scrollTop = scrollMemories[key] ?? 0
  })
}

function money(v) {
  return `¥${Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/* 审批详情与处理 */
const detailVisible = ref(false)
const handleVisible = ref(false)
const selectedItem = ref(null)
const handleItem = ref(null)
const handleForm = reactive({ action: 'approved', opinion: '' })

const detailItems = [
  { prop: 'id', label: '单据编号' },
  { prop: 'applicant', label: '申请人' },
  { prop: 'amount', label: '申请金额', formatter: (v) => money(v) },
  { prop: 'stageLabel', label: '流转节点' },
]

function openDetail(item) {
  selectedItem.value = item
  detailVisible.value = true
}

function openHandle(item) {
  handleItem.value = item
  handleForm.action = 'approved'
  handleForm.opinion = ''
  handleVisible.value = true
}

function handleFromDetail() {
  if (!selectedItem.value) return
  detailVisible.value = false
  openHandle(selectedItem.value)
}

function nowText() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function confirmHandle() {
  const item = handleItem.value
  if (!item) return
  const opinion = handleForm.opinion.trim()
  if (handleForm.action === 'rejected' && !opinion) {
    EbMessage.warning('驳回时请填写处理意见')
    return
  }
  item.status = handleForm.action
  item.stageIndex = 3
  item.stageLabel = handleForm.action === 'approved' ? '主管审批已通过，流转至财务复核' : '审批已驳回并通知申请人'
  item.progress = handleForm.action === 'approved' ? 80 : 100
  item.time = `刚刚 ${nowText()} 处理`
  item.opinion = opinion || (handleForm.action === 'approved' ? '同意，按制度标准执行。' : '')
  handleVisible.value = false
  if (settings.result) {
    messages.unshift({
      id: Date.now(),
      type: 'approve',
      title: `你处理的「${item.title}」已${item.status === 'approved' ? '通过' : '驳回'}`,
      desc: `单据 ${item.id}：${item.stageLabel}`,
      time: '刚刚',
      unread: true,
    })
  }
  EbMessage.success(item.status === 'approved' ? '已通过审批并流转下一节点' : '已驳回申请并通知申请人')
}

/* 消息 */
const messageType = ref('all')
const messageVisible = ref(false)
const activeMessage = ref(null)
const filteredMessages = computed(() =>
  messages.filter((m) => messageType.value === 'all' || m.type === messageType.value),
)
const linkedPendingTodo = computed(() => {
  if (!activeMessage.value) return null
  return pendingItems.value.find((t) => activeMessage.value.title.includes(t.applicant) || activeMessage.value.desc.includes(t.id)) || pendingItems.value[0] || null
})

function openMessage(msg) {
  msg.unread = false
  activeMessage.value = msg
  messageVisible.value = true
}

function goLinkedTodo() {
  messageVisible.value = false
  activeTab.value = 'todo'
  todoFilter.value = 'pending'
  if (linkedPendingTodo.value) openDetail(linkedPendingTodo.value)
}

function clearUnread() {
  messages.forEach((m) => { m.unread = false })
  EbMessage.success('已全部标为已读')
}

/* 我的：资料、单据、设置、安全与退出 */
const mineMenus = [
  { key: 'bills', label: '我的报销单', icon: 'file-text' },
  { key: 'settings', label: '消息通知设置', icon: 'notification' },
  { key: 'security', label: '账号与安全', icon: 'lock' },
]

const expenseVisible = ref(false)
const settingsVisible = ref(false)
const securityVisible = ref(false)
const profileVisible = ref(false)
const logoutVisible = ref(false)

const myBills = reactive([
  { id: 'BX-202612-0121', title: '上海客户拜访差旅报销', amount: 2860, status: 'approved' },
  { id: 'BX-202612-0114', title: '团队季度复盘晚餐费用', amount: 1180, status: 'pending' },
  { id: 'BX-202611-0098', title: '北京行业峰会住宿费', amount: 3420, status: 'rejected' },
])

const settings = reactive({ todo: true, result: true, quiet: false })
const settingsDraft = reactive({ ...settings })
const profileDraft = reactive({ name: profile.name, dept: profile.dept, role: profile.role })
const passwordForm = reactive({ next: '', confirm: '' })

function openMineMenu(key) {
  if (key === 'bills') expenseVisible.value = true
  if (key === 'settings') {
    Object.assign(settingsDraft, settings)
    settingsVisible.value = true
  }
  if (key === 'security') {
    passwordForm.next = ''
    passwordForm.confirm = ''
    securityVisible.value = true
  }
}

function openEditProfile() {
  Object.assign(profileDraft, { name: profile.name, dept: profile.dept, role: profile.role })
  profileVisible.value = true
}

function saveProfile() {
  if (!profileDraft.name.trim()) {
    EbMessage.warning('姓名不能为空')
    return
  }
  profile.name = profileDraft.name.trim()
  profile.dept = profileDraft.dept.trim() || profile.dept
  profile.role = profileDraft.role.trim() || profile.role
  profileVisible.value = false
  EbMessage.success('个人资料已保存')
}

function saveSettings() {
  Object.assign(settings, settingsDraft)
  settingsVisible.value = false
  EbMessage.success('消息通知偏好已保存')
}

function savePassword() {
  if (passwordForm.next.length < 8) {
    EbMessage.warning('新密码至少需要 8 位字符')
    return
  }
  if (passwordForm.next !== passwordForm.confirm) {
    EbMessage.warning('两次输入的密码不一致')
    return
  }
  securityVisible.value = false
  EbMessage.success('登录密码已更新，下次登录生效')
}

function confirmLogout() {
  logoutVisible.value = false
  detailVisible.value = false
  handleVisible.value = false
  loggedIn.value = false
  activeTab.value = 'todo'
}

function relogin() {
  loggedIn.value = true
  nextTick(() => {
    if (bodyRef.value) bodyRef.value.scrollTop = 0
  })
  EbMessage.success(`欢迎回来，${profile.name}`)
}
</script>

<style scoped>
.mb-shell {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 100%;
  height: 100%;
  min-height: 0;
  margin: 0 auto;
  overflow: hidden;
  background: var(--eb-page);
}
.mb-appbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--eb-space-3) var(--eb-space-4);
  background: var(--eb-surface);
  border-bottom: 1px solid var(--eb-border);
}
.mb-appbar__hello {
  font-size: var(--eb-font-size-lg);
  font-weight: 600;
  color: var(--eb-text);
}
.mb-appbar__sub {
  margin-top: 2px;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.mb-appbar__right {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
}
.mb-icon-btn,
.mb-avatar-btn {
  display: inline-grid;
  place-items: center;
  padding: 4px;
  background: transparent;
  border: 0;
  border-radius: var(--eb-radius-control);
  cursor: pointer;
}
.mb-icon-btn:hover,
.mb-avatar-btn:hover {
  background: var(--eb-surface-hover);
}
.mb-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--eb-space-3);
  overflow-y: auto;
  overscroll-behavior: contain;
}
.mb-panel,
.mb-stat {
  background: var(--eb-surface);
  border: 1px solid var(--eb-border);
  border-radius: var(--eb-radius-panel);
}
.mb-panel {
  margin-bottom: var(--eb-space-3);
  padding: var(--eb-space-3) var(--eb-space-4);
}
.mb-filter-panel {
  padding: var(--eb-space-3);
}
.mb-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-2);
  margin-bottom: var(--eb-space-2);
}
.mb-panel__title {
  margin: 0;
  font-size: var(--eb-font-body);
  font-weight: 600;
  color: var(--eb-text);
}
.mb-panel__count {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
.mb-stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--eb-space-2);
  margin-bottom: var(--eb-space-3);
}
.mb-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--eb-space-3);
}
.mb-stat__label {
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.mb-stat__value {
  font-size: 22px;
  line-height: 1.2;
  font-weight: 650;
  color: var(--eb-text);
}
.mb-stat__note {
  font-size: var(--eb-font-micro);
  color: var(--eb-text-muted);
}
.mb-stat__note.is-warn {
  color: var(--eb-color-warning);
}
.mb-approval-list {
  display: flex;
  flex-direction: column;
}
.mb-approval {
  padding: var(--eb-space-3) 0;
  border-top: 1px solid var(--eb-border);
}
.mb-approval:first-child {
  padding-top: var(--eb-space-2);
  border-top: 0;
}
.mb-approval__top,
.mb-approval__meta,
.mb-approval__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-2);
}
.mb-approval__title {
  min-width: 0;
  padding: 0;
  overflow: hidden;
  font-size: var(--eb-font-body);
  font-weight: 600;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--eb-text);
  background: transparent;
  border: 0;
  cursor: pointer;
}
.mb-approval__title:hover {
  color: var(--eb-color-primary);
}
.mb-approval__meta {
  margin-top: 4px;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.mb-approval__meta strong {
  color: var(--eb-text);
  font-weight: 600;
}
.mb-approval__progress {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: var(--eb-space-2);
  font-size: var(--eb-font-micro);
  color: var(--eb-text-muted);
}
.mb-approval__bottom {
  margin-top: var(--eb-space-2);
}
.mb-approval__time {
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.mb-approval__time.is-overdue {
  color: var(--eb-color-danger);
}
.mb-approval__actions {
  display: inline-flex;
  gap: var(--eb-space-2);
}
.mb-empty {
  padding: var(--eb-space-4) 0;
}
.mb-msg-list {
  display: flex;
  flex-direction: column;
}
.mb-msg {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: var(--eb-space-2);
  padding: var(--eb-space-3) 0;
  text-align: left;
  background: transparent;
  border: 0;
  border-top: 1px solid var(--eb-border);
  cursor: pointer;
}
.mb-msg:first-child {
  border-top: 0;
}
.mb-msg__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: var(--eb-radius-control);
  background: var(--eb-surface-subtle);
  color: var(--eb-text-secondary);
}
.mb-msg__icon.is-primary {
  background: var(--eb-primary-soft);
  color: var(--eb-color-primary);
}
.mb-msg__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.mb-msg__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--eb-font-body);
  color: var(--eb-text);
}
.mb-msg.is-unread .mb-msg__title {
  font-weight: 600;
}
.mb-msg__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--eb-color-danger);
}
.mb-msg__desc {
  overflow: hidden;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mb-msg__time {
  flex-shrink: 0;
  font-size: var(--eb-font-micro);
  color: var(--eb-text-muted);
}
.mb-profile {
  display: flex;
  align-items: center;
  gap: var(--eb-space-3);
}
.mb-profile__meta {
  flex: 1;
  min-width: 0;
}
.mb-profile__name {
  font-size: var(--eb-font-size-lg);
  font-weight: 600;
  color: var(--eb-text);
}
.mb-profile__desc {
  margin-top: 2px;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.mb-kv-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.mb-kv-row strong {
  color: var(--eb-text);
}
.mb-quota {
  margin-top: var(--eb-space-2);
}
.mb-menu-panel {
  padding-top: 0;
  padding-bottom: 0;
}
.mb-menu-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--eb-space-3) 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text);
  text-align: left;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.mb-menu-row + .mb-menu-row {
  border-top: 1px solid var(--eb-border);
}
.mb-menu-row__left {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
}
.mb-menu-row--logout {
  justify-content: center;
  color: var(--eb-color-danger);
}
.mb-tabbar {
  flex: 0 0 auto;
  display: flex;
  background: var(--eb-surface);
  border-top: 1px solid var(--eb-border);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.mb-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 0 10px;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
  background: transparent;
  border: 0;
  cursor: pointer;
}
.mb-tab.is-active {
  color: var(--eb-color-primary);
  font-weight: 600;
}
.mb-tab__icon-wrap {
  position: relative;
  display: inline-flex;
}
.mb-tab__dot {
  position: absolute;
  top: -4px;
  right: -12px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 10px;
  font-style: normal;
  line-height: 16px;
  text-align: center;
  color: var(--eb-action-text);
  background: var(--eb-color-danger);
  border-radius: var(--eb-radius-sheet);
}
.mb-signed-out {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--eb-space-6);
  text-align: center;
}
.mb-signed-out__mark {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: var(--eb-radius-panel);
  background: var(--eb-color-primary);
  color: var(--eb-action-text);
  font-size: 22px;
  font-weight: 600;
}
.mb-signed-out__title {
  margin: var(--eb-space-4) 0 var(--eb-space-2);
  font-size: 20px;
  color: var(--eb-text);
}
.mb-signed-out__desc {
  margin: 0 0 var(--eb-space-6);
  font-size: var(--eb-font-body);
  line-height: 1.7;
  color: var(--eb-text-secondary);
}
.mb-steps {
  margin-bottom: var(--eb-space-4);
}
.mb-reason {
  margin-top: var(--eb-space-2);
  font-size: var(--eb-font-small);
  line-height: 1.7;
  color: var(--eb-text-secondary);
}
.mb-dialog-lead {
  margin: 0 0 var(--eb-space-4);
  font-size: var(--eb-font-body);
  line-height: 1.7;
  color: var(--eb-text);
}
.mb-msg-time-full {
  margin: 0 0 var(--eb-space-2);
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
.mb-msg-body {
  margin: 0;
  line-height: 1.8;
  color: var(--eb-text);
}
.mb-bill-list {
  display: flex;
  flex-direction: column;
}
.mb-bill {
  padding: var(--eb-space-2) 0;
  border-bottom: 1px solid var(--eb-border);
}
.mb-bill:last-child {
  border-bottom: 0;
}
.mb-bill__top,
.mb-bill__sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--eb-font-small);
  color: var(--eb-text);
}
.mb-bill__sub {
  margin-top: 4px;
  color: var(--eb-text-muted);
}
.mb-setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  padding: var(--eb-space-3) 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text);
}
.mb-security-info {
  margin: 0 0 var(--eb-space-4);
  font-size: var(--eb-font-small);
  line-height: 1.8;
  color: var(--eb-text-secondary);
}

@media (max-width: 560px) {
  .mb-shell {
    height: calc(100dvh - var(--live-bar-h, 0px));
    min-height: calc(100dvh - var(--live-bar-h, 0px));
  }
}
</style>
