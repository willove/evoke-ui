<template>
  <!-- ng-primary-audit: 顶栏新建 / Inspector 通过 / 表格选择后批量通过 / 空态新建，分属四种上下文，任意一屏同时可见不超过 2 个 -->
  <eb-app-shell
    title="Evoke Business"
    subtitle="积云数合 · 订单审批"
    logo-text="E"
    active-menu="/orders"
    active-title="订单审批"
    :breadcrumb-items="[{ label: '订单', icon: 'folder' }, { label: '订单审批', icon: 'folder' }]"
    :collapsed="collapsed"
    :is-dark="isDark"
    :default-openeds="['/orders']"
    show-back
    search-placeholder="搜索订单、客户或命令"
    @update:collapsed="collapsed = $event"
    @back="goBack"
    @search="openCommand"
  >
    <template #menu>
      <eb-menu-item-group>
        <template #title>
          <button
            class="eb-ng-app-shell__nav-toggle"
            type="button"
            :aria-expanded="openGroups.overview"
            @click="openGroups.overview = !openGroups.overview"
          >概览<eb-icon name="caret-top" :size="12" /></button>
        </template>
        <template v-if="openGroups.overview">
          <eb-menu-item index="/dashboard"><eb-icon name="dashboard" :size="16" /><span>工作台</span></eb-menu-item>
          <eb-menu-item index="/calendar"><eb-icon name="calendar" :size="16" /><span>日程</span></eb-menu-item>
        </template>
      </eb-menu-item-group>

      <eb-sub-menu index="/orders" class="is-current">
        <template #title><eb-icon name="inbox" :size="16" /><span>订单</span></template>
        <eb-menu-item
          v-for="stage in STAGES"
          :key="stage.key"
          :index="`/orders/${stage.key}`"
          @click="openStage(stage.key)"
        >
          <eb-icon :name="stage.icon" :size="16" /><span>{{ stage.label }}</span>
          <span class="eb-ng-app-shell__nav-count">{{ countOf(stage.key) }}</span>
        </eb-menu-item>
      </eb-sub-menu>

      <eb-menu-item-group>
        <template #title>
          <button
            class="eb-ng-app-shell__nav-toggle"
            type="button"
            :aria-expanded="openGroups.customers"
            @click="openGroups.customers = !openGroups.customers"
          >客户与合同<eb-icon name="caret-top" :size="12" /></button>
        </template>
        <template v-if="openGroups.customers">
          <eb-menu-item index="/customers"><eb-icon name="team" :size="16" /><span>客户名单</span></eb-menu-item>
          <eb-menu-item index="/contracts"><eb-icon name="file-text" :size="16" /><span>合同</span></eb-menu-item>
          <eb-menu-item index="/invoices"><eb-icon name="bill" :size="16" /><span>发票</span></eb-menu-item>
        </template>
      </eb-menu-item-group>

      <eb-menu-item-group>
        <template #title>
          <button
            class="eb-ng-app-shell__nav-toggle"
            type="button"
            :aria-expanded="openGroups.personal"
            @click="openGroups.personal = !openGroups.personal"
          >我的<eb-icon name="caret-top" :size="12" /></button>
        </template>
        <template v-if="openGroups.personal">
          <eb-menu-item index="/notifications">
            <eb-icon name="bell" :size="16" /><span>通知</span><span class="eb-ng-app-shell__nav-count eb-ng-app-shell__nav-count--dot">{{ unread }}</span>
          </eb-menu-item>
          <eb-menu-item index="/inbox"><eb-icon name="inbox" :size="16" /><span>收件箱</span></eb-menu-item>
          <eb-menu-item index="/reports"><eb-icon name="bar-chart-h" :size="16" /><span>审批报表</span></eb-menu-item>
        </template>
      </eb-menu-item-group>
    </template>

    <template #sidebar-utility>
      <a
        class="eb-ng-app-shell__utility-item"
        href="https://evoke-business-ui.wil-works.com"
        target="_blank"
        rel="noopener noreferrer"
      ><eb-icon name="question-circle" :size="16" /><span>帮助中心</span><eb-icon name="top-right" :size="14" /></a>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="openCommand">
        <eb-icon name="setting" :size="16" /><span>设置</span>
      </button>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="inviteVisible = true">
        <eb-icon name="user-add" :size="16" /><span>邀请成员</span>
      </button>
    </template>

    <template #sidebar-footer>
      <eb-avatar class="ng-account-avatar" :size="34">蒋</eb-avatar>
      <span class="eb-ng-app-shell__account-copy">
        <strong class="eb-ng-app-shell__account-name">蒋老师</strong>
        <small class="eb-ng-app-shell__account-desc">jiang@cumubase.cn</small>
      </span>
      <button
        class="eb-ng-app-shell__icon-btn"
        type="button"
        :aria-label="isDark ? '切换浅色主题' : '切换暗色主题'"
        @click="toggleDark"
      >
        <eb-icon :name="isDark ? 'sunny' : 'moon'" :size="16" />
      </button>
    </template>

    <template #topbar-actions>
      <eb-dropdown trigger="click" @command="runViewCommand">
        <button class="eb-ng-app-shell__action" type="button"><eb-icon name="layout" :size="16" /><span>视图</span></button>
        <template #dropdown>
          <eb-dropdown-menu>
            <eb-dropdown-item command="refresh" icon="refresh-right" label="刷新数据" />
            <eb-dropdown-item command="density" icon="list-check" label="切换紧凑排版" />
            <eb-dropdown-item command="stack" icon="file-copy" label="切换堆叠卡片" />
            <eb-dropdown-item command="theme" icon="contrast" label="切换明暗主题" />
            <eb-dropdown-item command="export" icon="download" label="导出当前视图" divided />
          </eb-dropdown-menu>
        </template>
      </eb-dropdown>
      <button class="eb-ng-app-shell__action" type="button" @click="share"><eb-icon name="link" :size="16" /><span>分享</span></button>
    </template>

    <template #topbar-primary>
      <eb-button type="primary" @click="createVisible = true"><eb-icon name="plus" :size="14" />新建订单</eb-button>
    </template>

    <eb-data-workspace
      ref="workspaceRef"
      title="订单审批"
      :description="summary"
      :state="workspaceState"
      :framed="view === 'table'"
      :widgets-expanded="maximized !== ''"
      :selection-count="selection.length"
      :inspector-title="selected?.customer || ''"
      :inspector-subtitle="selected?.id || ''"
      @retry="refresh"
      @clear-selection="clearSelection"
      @inspector-close="selectedId = null"
    >
      <template #aside>
        <div class="ng-members">
          <span class="eb-avatar-group" aria-label="参与审批的成员">
            <eb-avatar v-for="member in members" :key="member" class="ng-members__avatar" :size="28">{{ member }}</eb-avatar>
          </span>
          <button class="ng-members__add" type="button" aria-label="邀请成员" @click="inviteVisible = true">
            <eb-icon name="plus" :size="14" />
          </button>
        </div>
      </template>

      <template v-if="shownWidgets.length && workspaceState === 'default'" #widgets>
        <eb-widget
          v-if="isShown('pending')"
          title="待审批"
          icon="file-list"
          expandable
          :expanded="maximized === 'pending'"
          :menu="widgetMenu"
          @expand="toggleMax('pending')"
          @menu-command="hideWidget('pending')"
        >
          <div class="ng-tile">
            <div class="ng-tile__text">
              <span class="eb-ng-widget__value">{{ pendingTotal }}<span class="eb-ng-widget__unit">笔</span></span>
              <span class="eb-ng-widget__trend" :class="riskTotal ? 'is-bad' : ''">其中 {{ riskTotal }} 笔待风险核对</span>
            </div>
            <div class="ng-tile__visual ng-tile__visual--split">
              <div class="ng-stages" aria-hidden="true">
                <span v-for="stage in STAGES" :key="stage.key" class="ng-stage">
                  <i :class="`is-${stage.tone}`" />{{ stage.label }}<b>{{ countOf(stage.key) }}</b>
                </span>
              </div>
              <div class="ng-split" role="img" :aria-label="stageSplitLabel">
                <i
                  v-for="stage in STAGES"
                  :key="stage.key"
                  :class="`is-${stage.tone}`"
                  :style="{ flexGrow: countOf(stage.key) }"
                />
              </div>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('amount')"
          title="待审金额"
          icon="wallet"
          expandable
          :expanded="maximized === 'amount'"
          :menu="widgetMenu"
          @expand="toggleMax('amount')"
          @menu-command="hideWidget('amount')"
        >
          <div class="ng-tile">
            <div class="ng-tile__text">
              <span class="eb-ng-widget__value">{{ amountPending }}</span>
              <span class="eb-ng-widget__trend"><eb-icon name="arrow-up" :size="12" />较昨日 {{ amountDelta }}</span>
            </div>
            <div class="ng-tile__visual">
              <span class="ng-bars" aria-hidden="true">
                <i
                  v-for="(height, index) in amountBars"
                  :key="index"
                  :class="{ 'is-hot': index >= amountBars.length - 2 }"
                  :style="{ height: height + '%' }"
                />
              </span>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('sla')"
          title="平均用时"
          icon="history"
          expandable
          :expanded="maximized === 'sla'"
          :menu="widgetMenu"
          @expand="toggleMax('sla')"
          @menu-command="hideWidget('sla')"
        >
          <div class="ng-tile">
            <div class="ng-tile__text">
              <span class="eb-ng-widget__value">{{ avgDays }}<span class="eb-ng-widget__unit">天</span></span>
              <span class="eb-ng-widget__trend is-good"><eb-icon name="arrow-down" :size="12" />较上周快 0.4 天</span>
            </div>
            <div class="ng-tile__visual">
              <svg class="ng-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
                <path class="ng-spark__area" :d="sparkArea" />
                <path class="ng-spark__line" :d="sparkLine" />
              </svg>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('trend')"
          class="is-wide"
          title="近两周每日提交与通过"
          icon="line-chart"
          flush
          expandable
          :expanded="maximized === 'trend'"
          :menu="widgetMenu"
          @expand="toggleMax('trend')"
          @menu-command="hideWidget('trend')"
        >
          <eb-chart class="ng-trend-chart" :options="trendOptions" height="100%" />
        </eb-widget>
      </template>

      <template v-if="workspaceState === 'default'" #views>
        <eb-segmented v-model="view" :options="viewOptions" aria-label="切换视图" />
      </template>

      <template v-if="workspaceState === 'default'" #views-actions>
        <eb-popover trigger="click" placement="bottom-end" :width="216" title="显示挂件">
          <button class="eb-ng-app-shell__action" type="button"><eb-icon name="layout-grid" :size="16" /><span>挂件</span></button>
          <template #content>
            <eb-checkbox-group v-model="shownWidgets" class="ng-choice-group" aria-label="显示的挂件">
              <eb-checkbox label="pending">待审批</eb-checkbox>
              <eb-checkbox label="amount">待审金额</eb-checkbox>
              <eb-checkbox label="sla">平均用时</eb-checkbox>
              <eb-checkbox label="trend">近两周走势</eb-checkbox>
            </eb-checkbox-group>
          </template>
        </eb-popover>
        <eb-popover trigger="click" placement="bottom-end" :width="264" title="筛选订单">
          <button class="eb-ng-app-shell__action" type="button">
            <eb-icon name="filter" :size="16" /><span>筛选</span>
            <i v-if="hasFilter" class="ng-action-dot" aria-hidden="true" />
          </button>
          <template #content>
            <div class="ng-filter">
              <eb-input v-model="keyword" placeholder="订单号、客户或联系人" prefix-icon="search" aria-label="关键词" />
              <eb-radio-group v-model="priorityFilter" class="ng-choice-group" aria-label="优先级">
                <eb-radio label="all">全部优先级</eb-radio>
                <eb-radio v-for="(meta, key) in PRIORITIES" :key="key" :label="key">{{ meta.label }}</eb-radio>
              </eb-radio-group>
              <button v-if="hasFilter" class="eb-ng-app-shell__action ng-filter__clear" type="button" @click="clearFilter">清除筛选</button>
            </div>
          </template>
        </eb-popover>
      </template>

      <template v-if="view === 'table' && workspaceState === 'default'" #filters>
        <eb-segmented v-model="activeFilter" :options="statusOptions" size="small" aria-label="按状态筛选" />
        <span class="ng-result-count">共 {{ tableRows.length }} 笔</span>
      </template>

      <template #selection-actions>
        <eb-button size="small" type="primary" @click="approveBatch">批量通过</eb-button>
        <eb-button size="small" @click="clearSelection">取消选择</eb-button>
      </template>

      <eb-data-table
        v-if="view === 'table'"
        ref="tableRef"
        class="ng-table"
        :data="tableRows"
        :columns="columns"
        :total="0"
        :show-total="false"
        :selectable="true"
        :show-pagination="false"
        :operations-width="64"
        :table-attrs="{ highlightCurrentRow: true, stripe: false }"
        @row-click="openOrder"
        @selection-change="selection = $event"
      >
        <template #customer="{ row }">
          <span class="ng-customer"><span class="ng-customer__mark">{{ row.customer.slice(0, 1) }}</span>{{ row.customer }}</span>
        </template>
        <template #amount="{ row }"><span class="ng-money">{{ formatMoney(row.amount) }}</span></template>
        <template #priority="{ row }">
          <eb-tag :type="PRIORITIES[row.priority].tag" effect="light">{{ PRIORITIES[row.priority].label }}</eb-tag>
        </template>
        <template #status="{ row }">
          <eb-tag :type="STAGE_MAP[row.status].tag" effect="light">{{ STAGE_MAP[row.status].label }}</eb-tag>
        </template>
        <template #operations="{ row }">
          <eb-button link size="small" @click.stop="openOrder(row)">查看</eb-button>
        </template>
      </eb-data-table>

      <eb-board v-else-if="scopedOrders.length" ref="boardRef" :columns="boardColumns">
        <template #column-header="{ column }">
          <eb-icon
            class="eb-ng-board__column-icon"
            :class="`is-${column.tone}`"
            :name="column.icon"
            :size="16"
          />
          <h2 class="eb-ng-board__column-title">{{ column.label }}</h2>
          <span class="eb-ng-board__column-count">{{ column.count }}</span>
          <eb-dropdown trigger="click" @command="(command) => runColumnCommand(command, column)">
            <button class="eb-ng-board__column-more" type="button" :aria-label="`${column.label}列更多操作`">
              <eb-icon name="more" :size="16" />
            </button>
            <template #dropdown>
              <eb-dropdown-menu>
                <eb-dropdown-item command="table" icon="list" label="在表格中查看" />
                <eb-dropdown-item command="urgent" icon="flag" label="只看紧急订单" divided />
              </eb-dropdown-menu>
            </template>
          </eb-dropdown>
        </template>
        <template #default="{ column }">
          <eb-board-card
            v-for="order in ordersOf(column.key)"
            :key="order.id"
            :id="order.id"
            :title="order.customer"
            :aside="cardAmount(order.amount)"
            :priority="order.priority"
            :parent="order.project"
            due-label="截止"
            :due="order.due"
            :assignees="order.assignees"
            :comments="order.comments"
            :date="order.updated"
            :selected="order.id === selectedId"
            @click="openOrder(order)"
          />
          <div v-if="!ordersOf(column.key).length" class="eb-ng-board__empty">暂无{{ column.label }}订单</div>
        </template>
      </eb-board>

      <eb-empty-state
        v-else
        class="ng-filter-empty"
        icon="search"
        title="没有符合条件的订单"
        description="换一个关键词或优先级再试。"
      >
        <template #actions><eb-button @click="clearFilter">清除筛选</eb-button></template>
      </eb-empty-state>

      <template #empty>
        <eb-empty-state
          icon="inbox"
          title="还没有订单"
          description="创建第一笔订单，提交后进入审批流程。"
        >
          <template #actions><eb-button type="primary" @click="createVisible = true">新建订单</eb-button></template>
        </eb-empty-state>
      </template>

      <template #inspector>
        <div v-if="selected" class="ng-detail">
          <div class="ng-detail__lead">
            <eb-tag :type="STAGE_MAP[selected.status].tag" effect="light">{{ STAGE_MAP[selected.status].label }}</eb-tag>
            <span class="ng-detail__amount">{{ formatMoney(selected.amount) }}</span>
          </div>
          <dl class="ng-detail__meta">
            <dt>联系人</dt><dd>{{ selected.contact }}</dd>
            <dt>优先级</dt><dd>{{ PRIORITIES[selected.priority].label }}</dd>
            <dt>来源渠道</dt><dd>{{ selected.channel }}</dd>
            <dt>负责人</dt><dd>{{ selected.owner }}</dd>
            <dt>所属项目</dt><dd>{{ selected.project }}</dd>
            <dt>提交时间</dt><dd>{{ selected.submittedAt }}</dd>
          </dl>
          <div v-if="selected.risk" class="ng-risk" role="alert">
            <eb-icon name="alert" :size="15" /><span>{{ selected.risk }}</span>
          </div>
          <section class="ng-detail__section">
            <h3 class="ng-detail__heading">审批进度 <span>{{ progressOf(selected) }} / 3</span></h3>
            <ol class="ng-timeline">
              <li v-for="step in timelineOf(selected)" :key="step.title" :class="`is-${step.state}`">
                <strong>{{ step.title }}</strong>
                <small>{{ step.note }}</small>
              </li>
            </ol>
          </section>
        </div>
      </template>

      <template #inspector-footer>
        <!-- 还不能办、或已经办完的阶段不出灰按钮，直接写明原因 -->
        <span v-if="actHint" class="ng-detail__note">{{ actHint }}</span>
        <template v-else>
          <eb-button @click="rejectVisible = true">退回</eb-button>
          <eb-popconfirm
            :title="`确认通过 ${selected?.id || ''}？通过后将通知财务归档。`"
            confirm-button-text="通过"
            cancel-button-text="再想想"
            @confirm="approveSelected"
          >
            <eb-button type="primary">{{ selected?.status === 'risk' ? '核对并通过' : '通过审批' }}</eb-button>
          </eb-popconfirm>
        </template>
      </template>
    </eb-data-workspace>

    <eb-dialog v-model="createVisible" title="新建订单" width="480px">
      <p class="ng-dialog-note">创建后进入审批流程，可稍后补充合同附件。</p>
      <form id="ng-create-form" class="ng-form" @submit.prevent="submitCreate">
        <div class="ng-field">
          <label for="ng-customer">客户名称</label>
          <eb-input id="ng-customer" v-model="createForm.customer" required placeholder="例如：云杉科技" />
        </div>
        <div class="ng-field-row">
          <div class="ng-field">
            <label for="ng-amount">订单金额</label>
            <eb-input id="ng-amount" v-model="createForm.amount" type="number" min="1" required placeholder="0.00" />
          </div>
          <div class="ng-field">
            <label for="ng-priority">优先级</label>
            <eb-select id="ng-priority" v-model="createForm.priority" :options="priorityOptions" />
          </div>
        </div>
        <div class="ng-field-row">
          <div class="ng-field">
            <label for="ng-channel">来源渠道</label>
            <eb-select id="ng-channel" v-model="createForm.channel" :options="channelOptions" />
          </div>
          <div class="ng-field">
            <label for="ng-owner">负责人</label>
            <eb-input id="ng-owner" v-model="createForm.owner" required />
          </div>
        </div>
      </form>
      <template #footer>
        <eb-button @click="createVisible = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ng-create-form">创建订单</eb-button>
      </template>
    </eb-dialog>

    <eb-dialog v-model="rejectVisible" title="退回订单" width="440px">
      <p class="ng-dialog-note">请说明需要补充或修正的内容，负责人会收到通知。</p>
      <div class="ng-field">
        <label for="ng-reject-reason">退回原因</label>
        <eb-textarea
          id="ng-reject-reason"
          v-model="rejectReason"
          :rows="3"
          maxlength="100"
          show-word-limit
          placeholder="请填写退回原因"
        />
      </div>
      <template #footer>
        <eb-button @click="rejectVisible = false">取消</eb-button>
        <eb-button type="danger" :disabled="!rejectReason.trim()" @click="submitReject">确认退回</eb-button>
      </template>
    </eb-dialog>

    <eb-dialog v-model="inviteVisible" title="邀请成员" width="420px">
      <p class="ng-dialog-note">受邀成员可以查看订单并参与审批。</p>
      <form id="ng-invite-form" class="ng-field" @submit.prevent="submitInvite">
        <label for="ng-invite-email">邮箱</label>
        <eb-input id="ng-invite-email" v-model="inviteEmail" type="email" required placeholder="name@cumubase.cn" />
      </form>
      <template #footer>
        <eb-button @click="inviteVisible = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ng-invite-form">发送邀请</eb-button>
      </template>
    </eb-dialog>

    <eb-command-palette v-model="commandVisible" :commands="commands" placeholder="搜索页面、操作或订单…" />
  </eb-app-shell>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref } from 'vue'
import { EbMessage, isStacked, setDensity, setStacked, useDarkMode } from '@wil-works/evoke-business-ui'
import { CHANNELS, createOrder, orders, PRIORITIES, STAGES, STAGE_MAP } from './orders.js'

const { isDark, toggleDark } = useDarkMode()
const collapsed = ref(false)
const openGroups = reactive({ overview: true, customers: false, personal: true })
const view = ref('board')
const activeFilter = ref('all')
const priorityFilter = ref('all')
const keyword = ref('')
const selection = ref([])
const selectedId = ref(null)
const maximized = ref('')
const shownWidgets = ref(['pending', 'amount', 'sla', 'trend'])
const workspaceRef = ref(null)
const tableRef = ref(null)
const boardRef = ref(null)
const createVisible = ref(false)
const rejectVisible = ref(false)
const rejectReason = ref('')
const inviteVisible = ref(false)
const inviteEmail = ref('')
const commandVisible = ref(false)
const loading = ref(false)
const loadError = ref(false)
const forcedState = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('state') : null
const updatedAt = '11:20'
const unread = 7
const members = ['蒋', '周', '林', '陈']
let refreshTimer = null

const viewOptions = [{ label: '表格', value: 'table' }, { label: '看板', value: 'board' }]
const statusOptions = [{ label: '全部', value: 'all' }, ...STAGES.map((stage) => ({ label: stage.label, value: stage.key }))]
const channelOptions = CHANNELS.map((channel) => ({ label: channel, value: channel }))
const priorityOptions = Object.entries(PRIORITIES).map(([value, meta]) => ({ label: meta.label, value }))
const widgetMenu = [{ command: 'hide', label: '隐藏挂件', icon: 'hide' }]
const columns = [
  { prop: 'id', label: '订单', width: 132 },
  { prop: 'customer', label: '客户', minWidth: 140, slot: 'customer' },
  { prop: 'amount', label: '金额', width: 118, slot: 'amount', align: 'right' },
  { prop: 'priority', label: '优先级', width: 84, slot: 'priority' },
  { prop: 'status', label: '状态', width: 96, slot: 'status' },
  { prop: 'submittedAt', label: '提交时间', width: 108 },
]

const createForm = reactive({ customer: '', amount: '', priority: 'normal', channel: CHANNELS[0], owner: '蒋老师' })

/* ── 派生数据 ── */
const matchesFilter = (order) => {
  const query = keyword.value.trim().toLowerCase()
  const byPriority = priorityFilter.value === 'all' || order.priority === priorityFilter.value
  const byKeyword = !query || `${order.id} ${order.customer} ${order.contact} ${order.project}`.toLowerCase().includes(query)
  return byPriority && byKeyword
}
/* 强制的空态预览里没有订单：各处计数一并归零，页面才自洽 */
const scopedOrders = computed(() => (forcedState === 'empty' ? [] : orders.filter(matchesFilter)))
const countOf = (key) => scopedOrders.value.filter((order) => order.status === key).length
const ordersOf = (key) => scopedOrders.value.filter((order) => order.status === key)
const boardColumns = computed(() => STAGES.map((stage) => ({ ...stage, count: countOf(stage.key) })))
const tableRows = computed(() => scopedOrders.value.filter((order) => activeFilter.value === 'all' || order.status === activeFilter.value))
const hasFilter = computed(() => priorityFilter.value !== 'all' || keyword.value.trim() !== '')
/* 挂件里的数字与看板同口径：都跟着筛选走 */
const pendingTotal = computed(() => countOf('pending') + countOf('risk'))
const riskTotal = computed(() => countOf('risk'))
const stageSplitLabel = computed(
  () => `各阶段订单：${STAGES.map((stage) => `${stage.label} ${countOf(stage.key)} 笔`).join('，')}`,
)
const amountPendingValue = computed(() =>
  scopedOrders.value
    .filter((order) => ['pending', 'risk'].includes(order.status))
    .reduce((sum, order) => sum + order.amount, 0),
)
const amountPending = computed(() => `¥${(amountPendingValue.value / 10000).toFixed(1)} 万`)
const selected = computed(() => orders.find((order) => order.id === selectedId.value) || null)
const canAct = computed(() => Boolean(selected.value) && ['pending', 'risk'].includes(selected.value.status))
const actHint = computed(() => {
  if (!selected.value || canAct.value) return ''
  return selected.value.status === 'approved' ? '这笔订单已通过审批，财务归档中。' : '订单还未提交，提交后才能审批。'
})
const workspaceState = computed(() => {
  if (forcedState) return forcedState
  if (loading.value) return 'loading'
  if (loadError.value) return 'error'
  /* 筛选筛空不算空态：工具栏与筛选入口要留着，主区另给引导 */
  return orders.length ? 'default' : 'empty'
})
/* 页头只报数；空态与异常态的引导由状态区自己承担，这里不再重复实时数字 */
const summary = computed(() => (workspaceState.value === 'default'
  ? `今天 ${updatedAt} 更新，待审批 ${countOf('pending')} 笔，其中 ${countOf('risk')} 笔需要风险核对。`
  : '按阶段跟踪每一笔订单的审批进度。'))

/* ── 挂件数据 ── */
const amountDelta = '¥1.2 万'
const avgDays = '1.8'
/** 近十天每日通过金额的相对高低，最近两天着色 */
const amountBars = [34, 48, 30, 56, 42, 64, 38, 72, 88, 100]
/** 近七天平均用时（天）。用时越少画得越低，所以纵坐标按 3 天封顶折算 */
const SPARK = [2.6, 2.5, 2.6, 2.2, 2.1, 1.9, 1.8]
const sparkLine = SPARK.map(
  (value, index) => `${index ? 'L' : 'M'}${((index / (SPARK.length - 1)) * 100).toFixed(1)} ${(((3 - value) / 1.2) * 32).toFixed(1)}`,
).join(' ')
const sparkArea = `${sparkLine} L100 32 L0 32 Z`

function readToken(name) {
  if (typeof window === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

const trendOptions = computed(() => {
  void isDark.value
  return {
    type: 'line',
    smooth: true,
    labels: ['12-01', '12-02', '12-03', '12-04', '12-05', '12-06', '12-07', '12-08', '12-09', '12-10', '12-11', '12-12', '12-13', '12-14'],
    series: [
      { name: '提交', data: [6, 9, 7, 11, 8, 5, 4, 10, 12, 9, 7, 13, 11, 8], color: readToken('--eb-ng-chart-1'), lineWidth: 1.5, showSymbol: false },
      { name: '通过', data: [5, 7, 8, 9, 10, 6, 4, 8, 11, 10, 8, 12, 12, 9], color: readToken('--eb-ng-chart-2'), lineWidth: 1.5, showSymbol: false, area: true },
    ],
    legend: { show: false },
    animation: { enabled: false },
    // 类目轴的标签密度由图表按可用宽度自动抽稀，不指定步长
    xAxis: { show: true, grid: { show: false } },
    yAxis: { min: 0, max: 14, ticks: 3, axisLine: { show: false }, grid: { show: true, style: 'dashed' } },
    // 底部要装下 10px 刻度间距 + 12px 标签，否则标签会压到挂件底边
    padding: { top: 8, right: 26, bottom: 24, left: 28 },
    theme: {
      backgroundColor: 'transparent',
      textColor: readToken('--eb-ng-text-muted'),
      textColorSecondary: readToken('--eb-ng-text-muted'),
      gridColor: readToken('--eb-ng-chart-grid'),
    },
    ariaLabel: '近两周每日提交与通过的订单数',
  }
})

/* ── 审批进度 ── */
function timelineOf(order) {
  const submitted = { title: '订单已提交', note: `${order.submittedAt} · ${order.owner}`, state: 'done' }
  if (order.status === 'draft') {
    return [
      { title: '填写订单信息', note: '草稿已保存', state: 'done' },
      { title: '提交审批', note: '等待负责人提交', state: 'current' },
      { title: '运营初审与财务复核', note: '提交后依次进行', state: 'wait' },
    ]
  }
  if (order.status === 'pending') {
    return [submitted, { title: '运营初审', note: '等待处理', state: 'current' }, { title: '财务复核', note: '预计 2 小时内完成', state: 'wait' }]
  }
  if (order.status === 'risk') {
    return [
      submitted,
      { title: '运营初审发现风险', note: '核对无误后即可通过', state: 'alert' },
      { title: '财务复核', note: '风险解除后进入', state: 'wait' },
    ]
  }
  return [submitted, { title: '运营初审通过', note: '系统记录', state: 'done' }, { title: '财务复核通过', note: '已归档', state: 'done' }]
}

function progressOf(order) {
  return { draft: 1, pending: 1, risk: 1, approved: 3 }[order.status] ?? 0
}

/* ── 基础动作 ── */
function formatMoney(value) {
  return '¥' + Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function isShown(key) {
  return shownWidgets.value.includes(key) && (maximized.value === '' || maximized.value === key)
}

function toggleMax(key) {
  maximized.value = maximized.value === key ? '' : key
}

function hideWidget(key) {
  shownWidgets.value = shownWidgets.value.filter((item) => item !== key)
  if (maximized.value === key) maximized.value = ''
}

function openCommand() {
  commandVisible.value = true
}

function openStage(key) {
  activeFilter.value = key
  view.value = 'table'
}

function clearFilter() {
  keyword.value = ''
  priorityFilter.value = 'all'
}

/** 看板卡片上的金额：万元以内写全，万元以上只留一位小数 */
function cardAmount(value) {
  return value >= 10000 ? `¥${(value / 10000).toFixed(1)} 万` : `¥${value.toLocaleString('zh-CN')}`
}

function openOrder(order) {
  selectedId.value = order.id
  workspaceRef.value?.openInspector()
  /* 面板停靠后看板变窄、按整列排布。选中的那一列若没完整落在视野里，就整列翻到它：
     让它靠右对齐，左边正好是完整的邻列，任何宽度下都不出半截列。
     先归位再判断——面板关掉再打开时，浏览器会沿用轨道上一次的滚动位置 */
  nextTick(() => {
    const track = boardRef.value?.$el?.querySelector('.eb-ng-board__track')
    const column = track?.querySelector('.eb-ng-board-card.is-selected')?.closest('.eb-ng-board__column')
    if (!track || !column) return
    track.scrollLeft = 0
    const trackRect = track.getBoundingClientRect()
    const start = column.getBoundingClientRect().left - trackRect.left
    const end = start + column.getBoundingClientRect().width
    if (start >= 0 && end <= track.clientWidth) return
    track.scrollLeft = Math.max(0, Math.min(end - track.clientWidth, track.scrollWidth - track.clientWidth))
  })
}

function clearSelection() {
  tableRef.value?.clearSelection()
  selection.value = []
}

function goBack() {
  if (window.history.length > 1) window.history.back()
  else EbMessage.info('当前已是第一页')
}

async function share() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    EbMessage.success('链接已复制')
  } catch (error) {
    EbMessage.info('复制失败，请从地址栏复制链接')
  }
}

function toggleDensity() {
  const compact = document.documentElement.dataset.ebDensity !== 'compact'
  setDensity(compact ? 'compact' : 'default')
}

function toggleStacked() {
  setStacked(!isStacked())
}

function exportView() {
  const header = ['订单', '客户', '金额', '阶段', '优先级', '提交时间']
  const rows = scopedOrders.value.map((order) => [order.id, order.customer, order.amount, STAGE_MAP[order.status].label, PRIORITIES[order.priority].label, order.submittedAt])
  const csv = [header, ...rows].map((row) => row.join(',')).join('\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '订单审批.csv'
  link.click()
  URL.revokeObjectURL(url)
  EbMessage.success(`已导出 ${rows.length} 笔订单`)
}

function runViewCommand(command) {
  if (command === 'refresh') refresh()
  else if (command === 'density') toggleDensity()
  else if (command === 'stack') toggleStacked()
  else if (command === 'theme') toggleDark()
  else if (command === 'export') exportView()
}

function runColumnCommand(command, column) {
  if (command === 'table') openStage(column.key)
  else if (command === 'urgent') priorityFilter.value = 'urgent'
}

/* ── 审批 ── */
function approveSelected() {
  if (!selected.value || !canAct.value) return
  selected.value.status = 'approved'
  selected.value.risk = ''
  selected.value.updated = '刚刚'
  EbMessage.success(`${selected.value.id} 已通过审批`)
}

function approveBatch() {
  const targets = orders.filter((order) => selection.value.includes(order) && ['pending', 'risk'].includes(order.status))
  targets.forEach((order) => {
    order.status = 'approved'
    order.risk = ''
    order.updated = '刚刚'
  })
  EbMessage.success(`已通过 ${targets.length} 笔订单`)
  clearSelection()
}

function submitReject() {
  const reason = rejectReason.value.trim()
  if (!reason || !selected.value) return
  selected.value.status = 'draft'
  selected.value.risk = `已退回：${reason}`
  selected.value.updated = '刚刚'
  EbMessage.warning(`${selected.value.id} 已退回`)
  rejectReason.value = ''
  rejectVisible.value = false
}

function submitCreate() {
  if (!createForm.customer.trim() || Number(createForm.amount) <= 0) return
  const order = createOrder(createForm)
  activeFilter.value = 'all'
  clearFilter()
  createVisible.value = false
  createForm.customer = ''
  createForm.amount = ''
  openOrder(order)
  EbMessage.success(`${order.id} 已创建，等待审批`)
}

function submitInvite() {
  const email = inviteEmail.value.trim()
  if (!email) return
  EbMessage.success(`邀请已发送到 ${email}`)
  inviteEmail.value = ''
  inviteVisible.value = false
}

function refresh() {
  loading.value = true
  loadError.value = false
  clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => {
    loading.value = false
    EbMessage.success('订单已是最新')
  }, 450)
}

const commands = [
  { id: 'create', label: '新建订单', group: '常用操作', icon: 'plus', hotkey: 'N', action: () => { createVisible.value = true } },
  { id: 'approve', label: '查看待审批订单', group: '常用操作', icon: 'zap', action: () => openStage('pending') },
  { id: 'risk', label: '查看风险核对订单', group: '常用操作', icon: 'magic', action: () => openStage('risk') },
  { id: 'board', label: '切到看板视图', group: '视图', icon: 'layout-grid', action: () => { view.value = 'board' } },
  { id: 'table', label: '切到表格视图', group: '视图', icon: 'list', action: () => { view.value = 'table' } },
  { id: 'refresh', label: '刷新数据', group: '视图', icon: 'refresh-right', action: refresh },
  { id: 'export', label: '导出当前视图', group: '视图', icon: 'download', action: exportView },
  { id: 'theme', label: '切换明暗主题', group: '偏好设置', icon: 'contrast', action: toggleDark },
  { id: 'density', label: '切换紧凑排版', group: '偏好设置', icon: 'list-check', action: toggleDensity },
  { id: 'stack', label: '切换堆叠卡片', group: '偏好设置', icon: 'file-copy', action: toggleStacked },
]

onBeforeUnmount(() => clearTimeout(refreshTimer))
</script>

<style scoped>
/* ── 页头右侧：成员 ── */
.ng-members {
  display: inline-flex;
  align-items: center;
}

/* 成员头像：低饱和底色 + 同色系深字，白字压浅灰底读不出来 */
.ng-members .eb-avatar.eb-avatar.ng-members__avatar {
  color: color-mix(in srgb, var(--eb-ng-primary) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-primary) 20%, var(--eb-ng-surface));
  font-weight: 600;
}

.ng-members .eb-avatar.eb-avatar.ng-members__avatar:nth-child(4n + 2) {
  color: color-mix(in srgb, var(--eb-ng-warning) 72%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-warning) 22%, var(--eb-ng-surface));
}

.ng-members .eb-avatar.eb-avatar.ng-members__avatar:nth-child(4n + 3) {
  color: color-mix(in srgb, var(--eb-ng-success) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-success) 20%, var(--eb-ng-surface));
}

.ng-members .eb-avatar.eb-avatar.ng-members__avatar:nth-child(4n) {
  color: var(--eb-ng-text-secondary);
  background: var(--eb-ng-surface-active);
}

/* 单字头像叠得太深会盖住字：只叠 4px，再用页面底色的描边把人分开 */
.ng-members
  .eb-avatar-group.eb-avatar-group
  .eb-avatar.eb-avatar.ng-members__avatar
  + .eb-avatar.eb-avatar.ng-members__avatar {
  margin-left: -4px;
  box-shadow: 0 0 0 2px var(--eb-ng-page);
}

.eb-avatar.eb-avatar.ng-account-avatar {
  color: color-mix(in srgb, var(--eb-ng-primary) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-primary) 20%, var(--eb-ng-surface));
  font-weight: 600;
}

/* “邀请”是一个动作而不是一个人：不填充，只留一圈描边，和实底头像区分开 */
.ng-members__add {
  width: 28px;
  height: 28px;
  display: inline-grid;
  place-items: center;
  margin-left: 4px;
  padding: 0;
  color: var(--eb-ng-text-secondary);
  background: transparent;
  border: 0;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px var(--eb-ng-border-strong);
  cursor: pointer;
  transition:
    color var(--eb-ng-duration-fast) var(--eb-ng-ease),
    background-color var(--eb-ng-duration-fast) var(--eb-ng-ease);
}

.ng-members__add:hover {
  color: var(--eb-ng-text);
  background: var(--eb-ng-surface-active);
}

.ng-members__add:focus-visible {
  outline: none;
  box-shadow: var(--eb-ng-focus-ring);
}

/* ── 挂件瓷片：数值与趋势在上，图形在下方吃掉余下的高度 ── */
.ng-tile {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.ng-tile__text {
  display: flex;
  flex-direction: column;
}

.ng-tile__visual {
  flex: 1;
  min-height: 24px;
  display: flex;
  align-items: flex-end;
  margin-top: 6px;
}

/* 各阶段占比：一条按阶段着色的分段条，在图形区里垂直居中；
   各阶段明细只在放大态出现，常驻态由读屏标签承担 */
.ng-tile__visual--split {
  flex-direction: column;
  justify-content: center;
  gap: 12px;
}

.ng-stages {
  display: none;
}

.ng-stage {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
  white-space: nowrap;
}

.ng-stage b {
  color: var(--eb-ng-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ng-stage i,
.ng-split i {
  flex: 0 1 0;
  min-width: 0;
  border-radius: 2px;
}

.ng-stage i {
  flex: 0 0 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.ng-split {
  width: 100%;
  height: 12px;
  display: flex;
  gap: 2px;
  overflow: hidden;
  border-radius: var(--eb-ng-radius-small);
}

.ng-stage i.is-neutral,
.ng-split i.is-neutral {
  background: var(--eb-ng-border-strong);
}

.ng-stage i.is-warning,
.ng-split i.is-warning {
  background: var(--eb-ng-warning);
}

.ng-stage i.is-danger,
.ng-split i.is-danger {
  background: var(--eb-ng-danger);
}

.ng-stage i.is-success,
.ng-split i.is-success {
  background: var(--eb-ng-success);
}

.ng-bars {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  gap: 3px;
  padding-bottom: 1px;
  border-bottom: 1px solid var(--eb-ng-chart-track);
}

.ng-bars i {
  flex: 1;
  min-width: 0;
  min-height: 3px;
  background: var(--eb-ng-chart-track);
  border-radius: 2px 2px 0 0;
}

.ng-bars i.is-hot {
  background: var(--eb-ng-chart-2);
}

.ng-spark {
  width: 100%;
  height: 100%;
}

.ng-spark__line {
  fill: none;
  stroke: var(--eb-ng-chart-1);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}

.ng-spark__area {
  fill: color-mix(in srgb, var(--eb-ng-chart-1) 12%, transparent);
}

.ng-trend-chart {
  flex: 1;
  min-height: 0;
}

/* 放大态：数字留在左侧放大，图形吃掉余下的整行 */
.eb-ng-workspace__widgets.is-expanded .ng-tile {
  flex-direction: row;
  align-items: center;
  gap: 8%;
}

.eb-ng-workspace__widgets.is-expanded .ng-tile__text {
  flex: 0 0 auto;
}

.eb-ng-workspace__widgets.is-expanded .ng-tile__visual {
  flex: 1;
  align-self: stretch;
  height: auto;
  margin-top: 0;
}

.eb-ng-workspace__widgets.is-expanded .ng-tile .eb-ng-widget__value {
  font-size: 40px;
}

.eb-ng-workspace__widgets.is-expanded .ng-stages {
  display: flex;
  justify-content: space-between;
}

.eb-ng-workspace__widgets.is-expanded .ng-split {
  height: 16px;
}

.eb-ng-workspace__widgets.is-expanded .ng-bars {
  gap: 6px;
}

/* ── 视图行 ── */
.ng-action-dot {
  width: 6px;
  height: 6px;
  margin-left: 2px;
  background: var(--eb-ng-primary);
  border-radius: 50%;
}

.ng-result-count {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
  font-variant-numeric: tabular-nums;
}

.ng-filter {
  display: flex;
  flex-direction: column;
  gap: var(--eb-ng-space-3);
}

.ng-choice-group,
.ng-filter .ng-choice-group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--eb-ng-space-2);
}

.ng-filter__clear {
  align-self: flex-start;
  margin: 0 -8px;
}

/* ── 表格 ── */
/* 筛选筛空时的引导：占位高度与工作区状态区一致，工具栏留在上方 */
.ng-filter-empty {
  min-height: 320px;
  padding: var(--eb-ng-space-8) var(--eb-ng-space-4);
}

.ng-table {
  --eb-table-header-bg-color: var(--eb-ng-surface-subtle);
  --eb-table-row-hover-bg-color: var(--eb-ng-surface-hover);
  --eb-table-cell-padding-y: 9px;
  --eb-table-font-size: var(--eb-ng-font-body);
}

.ng-customer {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-ng-space-2);
  color: var(--eb-ng-text);
}

.ng-customer__mark {
  width: 22px;
  height: 22px;
  display: inline-grid;
  place-items: center;
  color: var(--eb-ng-text-secondary);
  background: var(--eb-ng-surface-hover);
  border-radius: var(--eb-ng-radius-small);
  font-size: var(--eb-ng-font-micro);
  font-weight: 600;
}

.ng-money {
  color: var(--eb-ng-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

/* ── 详情 ── */
.ng-detail {
  display: flex;
  flex-direction: column;
  gap: var(--eb-ng-space-4);
}

.ng-detail__lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-ng-space-3);
}

.ng-detail__amount {
  color: var(--eb-ng-text);
  font-size: var(--eb-ng-font-title);
  font-weight: 650;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

/* 订单信息是一块淡底，不靠上下两条线围出来 */
.ng-detail__meta {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  gap: 10px var(--eb-ng-space-3);
  margin: 0;
  padding: 14px;
  background: var(--eb-ng-surface-subtle);
  border-radius: var(--eb-ng-radius-control);
  font-size: var(--eb-ng-font-small);
}

.ng-detail__meta dt {
  color: var(--eb-ng-text-muted);
}

.ng-detail__meta dd {
  margin: 0;
  color: var(--eb-ng-text);
  text-align: right;
  overflow-wrap: anywhere;
}

.ng-detail__note {
  margin-right: auto;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
  line-height: 1.5;
}

.ng-risk {
  display: flex;
  align-items: flex-start;
  gap: var(--eb-ng-space-2);
  padding: 10px 12px;
  color: var(--eb-ng-danger);
  background: var(--eb-ng-danger-soft);
  border-radius: var(--eb-ng-radius-control);
  font-size: var(--eb-ng-font-small);
  line-height: 1.5;
}

.ng-detail__heading {
  display: flex;
  justify-content: space-between;
  margin: 0 0 var(--eb-ng-space-3);
  color: var(--eb-ng-text);
  font-size: var(--eb-ng-font-small);
  font-weight: 600;
}

.ng-detail__heading span {
  color: var(--eb-ng-text-muted);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}

.ng-timeline {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ng-timeline li {
  position: relative;
  padding: 0 0 14px 20px;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
}

.ng-timeline li:last-child {
  padding-bottom: 0;
}

.ng-timeline li::before {
  content: '';
  position: absolute;
  top: 4px;
  left: 0;
  width: 8px;
  height: 8px;
  box-sizing: border-box;
  background: var(--eb-ng-surface);
  border: 2px solid var(--eb-ng-border-strong);
  border-radius: 50%;
}

.ng-timeline li::after {
  content: '';
  position: absolute;
  top: 14px;
  bottom: -2px;
  left: 3.5px;
  width: 1px;
  background: var(--eb-ng-border);
}

.ng-timeline li:last-child::after {
  display: none;
}

.ng-timeline li.is-done::before {
  background: var(--eb-ng-primary);
  border-color: var(--eb-ng-primary);
}

.ng-timeline li.is-current::before {
  border-color: var(--eb-ng-primary);
  box-shadow: 0 0 0 3px var(--eb-ng-primary-soft);
}

.ng-timeline li.is-alert::before {
  border-color: var(--eb-ng-danger);
  box-shadow: 0 0 0 3px var(--eb-ng-danger-soft);
}

.ng-timeline strong {
  display: block;
  color: var(--eb-ng-text);
  font-weight: 600;
}

.ng-timeline li.is-wait strong {
  color: var(--eb-ng-text-secondary);
  font-weight: 500;
}

.ng-timeline small {
  display: block;
  margin-top: 2px;
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-micro);
}

/* ── 对话框表单 ── */
.ng-dialog-note {
  margin: 0 0 var(--eb-ng-space-4);
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-body);
  line-height: 1.5;
}

.ng-form {
  display: grid;
  gap: 14px;
}

.ng-field {
  display: grid;
  gap: 6px;
}

.ng-field > label {
  color: var(--eb-ng-text);
  font-size: var(--eb-ng-font-body);
  font-weight: 500;
}

.ng-field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--eb-ng-space-3);
}

@media (max-width: 768px) {
  .ng-field-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
