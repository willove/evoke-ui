<template>
  <!-- ng-primary-audit: 顶栏新建 / 勾选批量启用 / Inspector 编辑 / 空态新建分属不同上下文，任意一屏同时可见不超过 2 个 -->
  <eb-app-shell
    title="云眠会员"
    subtitle="积云数合 · 会员资产台账"
    logo-text="会"
    :active-menu="activeNav"
    :active-title="activeNavLabel"
    :breadcrumb-items="[{ label: '会员中心', icon: 'team' }, { label: activeNavLabel, icon: 'user' }]"
    :collapsed="collapsed"
    :is-dark="isDark"
    :default-openeds="[]"
    search-placeholder="搜索姓名、手机号或邮箱"
    @update:collapsed="collapsed = $event"
    @search="commandVisible = true"
  >
    <template #menu>
      <eb-menu-item-group>
        <template #title>
          <button
            class="eb-ng-app-shell__nav-toggle"
            type="button"
            :aria-expanded="openGroups.tier"
            @click="openGroups.tier = !openGroups.tier"
          >会员等级<eb-icon name="caret-top" :size="12" /></button>
        </template>
        <template v-if="openGroups.tier">
          <eb-menu-item index="all" @click="selectNav('all')">
            <eb-icon name="team" :size="16" /><span>全部会员</span>
            <span class="eb-ng-app-shell__nav-count">{{ allMembers.length }}</span>
          </eb-menu-item>
          <eb-menu-item index="level:platinum" @click="selectNav('level:platinum')">
            <eb-icon name="award" :size="16" /><span>铂金会员</span>
            <span class="eb-ng-app-shell__nav-count">{{ countByLevel('platinum') }}</span>
          </eb-menu-item>
          <eb-menu-item index="level:gold" @click="selectNav('level:gold')">
            <eb-icon name="star" :size="16" /><span>黄金会员</span>
            <span class="eb-ng-app-shell__nav-count">{{ countByLevel('gold') }}</span>
          </eb-menu-item>
          <eb-menu-item index="level:basic" @click="selectNav('level:basic')">
            <eb-icon name="user" :size="16" /><span>普通会员</span>
            <span class="eb-ng-app-shell__nav-count">{{ countByLevel('basic') }}</span>
          </eb-menu-item>
        </template>
      </eb-menu-item-group>

      <eb-menu-item-group>
        <template #title>
          <button
            class="eb-ng-app-shell__nav-toggle"
            type="button"
            :aria-expanded="openGroups.status"
            @click="openGroups.status = !openGroups.status"
          >账户状态<eb-icon name="caret-top" :size="12" /></button>
        </template>
        <template v-if="openGroups.status">
          <eb-menu-item index="status:active" @click="selectNav('status:active')">
            <eb-icon name="check" :size="16" /><span>已启用</span>
            <span class="eb-ng-app-shell__nav-count">{{ countByStatus('active') }}</span>
          </eb-menu-item>
          <eb-menu-item index="status:pending" @click="selectNav('status:pending')">
            <eb-icon name="clock" :size="16" /><span>待审核</span>
            <span
              v-if="countByStatus('pending')"
              class="eb-ng-app-shell__nav-count eb-ng-app-shell__nav-count--dot"
            >{{ countByStatus('pending') }}</span>
          </eb-menu-item>
          <eb-menu-item index="status:disabled" @click="selectNav('status:disabled')">
            <eb-icon name="hide" :size="16" /><span>已禁用</span>
            <span class="eb-ng-app-shell__nav-count">{{ countByStatus('disabled') }}</span>
          </eb-menu-item>
        </template>
      </eb-menu-item-group>
    </template>

    <template #sidebar-utility>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="ioVisible = true">
        <eb-icon name="swap" :size="16" /><span>导入 / 导出</span>
      </button>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="commandVisible = true">
        <eb-icon name="setting" :size="16" /><span>命令面板</span>
      </button>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="reloadAll">
        <eb-icon name="refresh-right" :size="16" /><span>同步台账</span>
      </button>
    </template>

    <template #sidebar-footer>
      <eb-avatar class="ngc-account-avatar" :size="34">林</eb-avatar>
      <span class="eb-ng-app-shell__account-copy">
        <strong class="eb-ng-app-shell__account-name">林晓</strong>
        <small class="eb-ng-app-shell__account-desc">crm@yunmian.cn</small>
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
            <eb-dropdown-item command="refresh" icon="refresh-right" label="刷新列表" />
            <eb-dropdown-item command="density" icon="list-check" label="切换紧凑排版" />
            <eb-dropdown-item command="stack" icon="file-copy" label="切换堆叠卡片" />
            <eb-dropdown-item command="theme" icon="contrast" label="切换明暗主题" />
            <eb-dropdown-item command="io" icon="swap" label="导入 / 导出会员" divided />
          </eb-dropdown-menu>
        </template>
      </eb-dropdown>
      <button class="eb-ng-app-shell__action" type="button" @click="ioVisible = true">
        <eb-icon name="download" :size="16" /><span>导出</span>
      </button>
    </template>

    <template #topbar-primary>
      <eb-button type="primary" @click="openCreate"><eb-icon name="plus" :size="14" />新建会员</eb-button>
    </template>

    <eb-data-workspace
      ref="workspaceRef"
      :title="activeNavLabel"
      :description="summaryText"
      :state="workspaceState"
      :framed="view === 'table'"
      :widgets-expanded="maximized !== ''"
      :selection-count="selection.length"
      :inspector-title="selected?.name || ''"
      :inspector-subtitle="selected ? `会员 #${selected.id} · ${LEVEL_LABEL[selected.level]}` : ''"
      @retry="reloadAll"
      @clear-selection="clearSelection"
      @inspector-close="selectedId = null"
    >
      <template #aside>
        <div class="ngc-aside">
          <span class="eb-avatar-group" aria-label="会员运营团队">
            <eb-avatar v-for="owner in owners" :key="owner" class="ngc-aside__avatar" :size="28">{{ owner.slice(0, 1) }}</eb-avatar>
          </span>
        </div>
      </template>

      <!-- 资产挂件行 -->
      <template v-if="shownWidgets.length && workspaceState === 'default'" #widgets>
        <eb-widget
          v-if="isShown('total')"
          title="会员总数"
          icon="team"
          expandable
          :expanded="maximized === 'total'"
          :menu="widgetMenu"
          @expand="toggleMax('total')"
          @menu-command="hideWidget('total')"
        >
          <div class="ngc-tile">
            <div class="ngc-tile__text">
              <span class="eb-ng-widget__value">{{ allMembers.length }}<span class="eb-ng-widget__unit">人</span></span>
              <span class="eb-ng-widget__trend">已启用 {{ activeRate }}% · 待审核 {{ countByStatus('pending') }} 人</span>
            </div>
            <div class="ngc-tile__visual ngc-tile__visual--split">
              <div class="ngc-legend" aria-hidden="true">
                <span class="ngc-legend__item"><i class="is-ok" />已启用<b>{{ countByStatus('active') }}</b></span>
                <span class="ngc-legend__item"><i class="is-warn" />待审核<b>{{ countByStatus('pending') }}</b></span>
                <span class="ngc-legend__item"><i class="is-muted" />已禁用<b>{{ countByStatus('disabled') }}</b></span>
              </div>
              <div class="ngc-split" role="img" :aria-label="statusSplitLabel">
                <i class="is-ok" :style="{ flexGrow: countByStatus('active') || 1 }" />
                <i class="is-warn" :style="{ flexGrow: countByStatus('pending') }" />
                <i class="is-muted" :style="{ flexGrow: countByStatus('disabled') }" />
              </div>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('vip')"
          title="VIP 会员"
          icon="award"
          expandable
          :expanded="maximized === 'vip'"
          :menu="widgetMenu"
          @expand="toggleMax('vip')"
          @menu-command="hideWidget('vip')"
        >
          <div class="ngc-tile">
            <div class="ngc-tile__text">
              <span class="eb-ng-widget__value">{{ vipCount }}<span class="eb-ng-widget__unit">人</span></span>
              <span class="eb-ng-widget__trend is-good">铂金 {{ countByLevel('platinum') }} · 黄金 {{ countByLevel('gold') }}</span>
            </div>
            <div class="ngc-tile__visual">
              <span class="ngc-bars" aria-hidden="true">
                <i
                  v-for="(bar, idx) in tierBars"
                  :key="idx"
                  :class="{ 'is-hot': idx >= tierBars.length - 2 }"
                  :style="{ height: `${bar}%` }"
                />
              </span>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('balance')"
          title="储值余额合计"
          icon="wallet"
          expandable
          :expanded="maximized === 'balance'"
          :menu="widgetMenu"
          @expand="toggleMax('balance')"
          @menu-command="hideWidget('balance')"
        >
          <div class="ngc-tile">
            <div class="ngc-tile__text">
              <span class="eb-ng-widget__value">¥{{ totalBalanceWan }}<span class="eb-ng-widget__unit">万</span></span>
              <span class="eb-ng-widget__trend">人均 ¥{{ avgBalance.toLocaleString('zh-CN') }}</span>
            </div>
            <div class="ngc-tile__visual">
              <svg class="ngc-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
                <path class="ngc-spark__area" :d="balanceSparkArea" />
                <path class="ngc-spark__line" :d="balanceSparkLine" />
              </svg>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('dept')"
          class="is-wide"
          title="各部门负责会员分布"
          icon="bar-chart-h"
          flush
          expandable
          :expanded="maximized === 'dept'"
          :menu="widgetMenu"
          @expand="toggleMax('dept')"
          @menu-command="hideWidget('dept')"
        >
          <eb-chart class="ngc-chart" :options="deptChartOptions" height="100%" />
        </eb-widget>
      </template>

      <!-- 视图切换 -->
      <template v-if="workspaceState === 'default'" #views>
        <eb-segmented v-model="view" :options="viewOptions" aria-label="切换列表与看板视图" />
      </template>

      <!-- 渐进披露：挂件显隐 / 可见列 / 高级筛选 -->
      <template v-if="workspaceState === 'default'" #views-actions>
        <eb-popover trigger="click" placement="bottom-end" :width="216" title="显示挂件">
          <button class="eb-ng-app-shell__action" type="button"><eb-icon name="layout-grid" :size="16" /><span>挂件</span></button>
          <template #content>
            <eb-checkbox-group v-model="shownWidgets" class="ngc-choice-group" aria-label="显示的挂件">
              <eb-checkbox label="total">会员总数</eb-checkbox>
              <eb-checkbox label="vip">高价值会员</eb-checkbox>
              <eb-checkbox label="balance">储值余额合计</eb-checkbox>
              <eb-checkbox label="dept">部门会员分布</eb-checkbox>
            </eb-checkbox-group>
          </template>
        </eb-popover>

        <eb-popover v-if="view === 'table'" trigger="click" placement="bottom-end" :width="220" title="显示列">
          <button class="eb-ng-app-shell__action" type="button"><eb-icon name="table" :size="16" /><span>列</span></button>
          <template #content>
            <eb-checkbox-group v-model="visibleCols" class="ngc-choice-group" aria-label="显示的表格列">
              <eb-checkbox v-for="col in allColumns" :key="col.prop" :label="col.prop">{{ col.label }}</eb-checkbox>
            </eb-checkbox-group>
          </template>
        </eb-popover>

        <eb-popover trigger="click" placement="bottom-end" :width="272" title="筛选会员">
          <button class="eb-ng-app-shell__action" type="button">
            <eb-icon name="filter" :size="16" /><span>筛选</span>
            <i v-if="hasFilter" class="ngc-action-dot" aria-hidden="true" />
          </button>
          <template #content>
            <div class="ngc-filter">
              <eb-input v-model="keyword" placeholder="姓名、手机号或邮箱" prefix-icon="search" aria-label="关键词" />
              <eb-radio-group v-model="deptFilter" class="ngc-choice-group" aria-label="所属部门">
                <eb-radio label="all">全部部门</eb-radio>
                <eb-radio v-for="dept in DEPTS" :key="dept" :label="dept">{{ dept }}</eb-radio>
              </eb-radio-group>
              <button v-if="hasFilter" class="eb-ng-app-shell__action ngc-filter__clear" type="button" @click="clearFilter">清除筛选</button>
            </div>
          </template>
        </eb-popover>
      </template>

      <!-- 表格态状态快切 -->
      <template v-if="view === 'table' && workspaceState === 'default'" #filters>
        <eb-segmented v-model="statusFilter" :options="statusFilterOptions" size="small" aria-label="按账户状态筛选" />
        <span class="ngc-result-count">共 {{ filteredTotal }} 位会员</span>
      </template>

      <!-- 勾选后浮现的批量操作条 -->
      <template #selection-actions>
        <eb-button size="small" type="primary" @click="batchEnable">批量启用</eb-button>
        <eb-popconfirm
          :title="`确认删除已选的 ${selection.length} 位会员？删除后不可恢复。`"
          confirm-button-text="确认删除"
          cancel-button-text="取消"
          @confirm="batchDelete"
        >
          <eb-button size="small" type="danger">批量删除</eb-button>
        </eb-popconfirm>
        <eb-button size="small" @click="clearSelection">取消选择</eb-button>
      </template>

      <!-- 表格视图 -->
      <template v-if="view === 'table'">
        <eb-data-table
          v-if="pagedRows.length"
          ref="tableRef"
          class="ngc-table"
          :data="pagedRows"
          :columns="displayedColumns"
          :loading="tableLoading"
          :selectable="true"
          :total="filteredTotal"
          :page="page"
          :page-size="pageSize"
          :show-pagination="true"
          :show-total="false"
          :operations-width="68"
          :table-attrs="{ highlightCurrentRow: true, stripe: false }"
          @page-change="onPageChange"
          @row-click="openMember"
          @selection-change="selection = $event"
        >
          <template #name="{ row }">
            <span class="ngc-member">
              <span class="ngc-member__mark">{{ row.name.slice(0, 1) }}</span>
              <span class="ngc-member__copy">
                <strong>{{ row.name }}</strong>
                <small>{{ row.email }}</small>
              </span>
            </span>
          </template>
          <template #level="{ row }">
            <eb-tag :type="LEVEL_TAG[row.level]" effect="light">{{ LEVEL_LABEL[row.level] }}</eb-tag>
          </template>
          <template #owner="{ row }">
            <span class="ngc-owner">{{ row.owner }} · {{ row.dept }}</span>
          </template>
          <template #balance="{ row }">
            <span class="ngc-money">¥{{ row.balance.toLocaleString('zh-CN') }}</span>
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

        <eb-empty-state
          v-else
          class="ngc-filter-empty"
          icon="search"
          title="没有匹配的会员"
          description="尝试清空关键词、等级或部门筛选条件。"
        >
          <template #actions><eb-button @click="clearFilter">清除筛选</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 等级看板视图 -->
      <eb-board v-else-if="filteredMembers.length" :columns="levelBoardColumns">
        <template #column-header="{ column }">
          <eb-icon class="eb-ng-board__column-icon" :class="`is-${column.tone}`" :name="column.icon" :size="16" />
          <h2 class="eb-ng-board__column-title">{{ column.label }}</h2>
          <span class="eb-ng-board__column-count">{{ column.count }}</span>
        </template>
        <template #default="{ column }">
          <eb-board-card
            v-for="member in membersOfLevel(column.key)"
            :key="member.id"
            :id="`#${member.id}`"
            :title="member.name"
            :aside="`¥${member.balance.toLocaleString('zh-CN')}`"
            :priority="member.status === 'pending' ? 'urgent' : member.status === 'disabled' ? 'low' : 'normal'"
            :parent="`${member.dept} · ${member.owner}`"
            :date="member.phone"
            :selected="member.id === selectedId"
            @click="openMember(member)"
          />
          <div v-if="!membersOfLevel(column.key).length" class="eb-ng-board__empty">暂无{{ column.label }}</div>
        </template>
      </eb-board>

      <eb-empty-state
        v-else
        class="ngc-filter-empty"
        icon="search"
        title="没有符合条件的会员"
        description="调整筛选条件或直接新建一位会员。"
      >
        <template #actions><eb-button @click="clearFilter">清除筛选</eb-button></template>
      </eb-empty-state>

      <!-- 彻底空态 -->
      <template #empty>
        <eb-empty-state icon="team" title="还没有会员记录" description="创建首位会员或批量导入已有客户台账。">
          <template #actions><eb-button type="primary" @click="openCreate">新建会员</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 右侧停靠会员档案面板 -->
      <template #inspector>
        <div v-if="selected" class="ngc-detail">
          <div class="ngc-detail__lead">
            <eb-tag :type="STATUS_MAP[selected.status]?.type || 'info'" effect="light">
              {{ STATUS_MAP[selected.status]?.label }}
            </eb-tag>
            <span class="ngc-detail__balance">¥{{ selected.balance.toLocaleString('zh-CN') }}</span>
          </div>
          <dl class="ngc-detail__meta">
            <dt>手机号</dt><dd>{{ selected.phone }}</dd>
            <dt>邮箱</dt><dd>{{ selected.email || '未填写' }}</dd>
            <dt>会员等级</dt><dd>{{ LEVEL_LABEL[selected.level] }}</dd>
            <dt>归属部门</dt><dd>{{ selected.dept }}</dd>
            <dt>负责人</dt><dd>{{ selected.owner }}</dd>
            <dt>创建时间</dt><dd>{{ selected.createdAt }}</dd>
            <dt>最近登录</dt><dd>{{ selected.lastLoginAt }}</dd>
          </dl>
          <div v-if="selected.status === 'pending'" class="ngc-notice" role="status">
            <eb-icon name="clock" :size="15" /><span>该会员处于待审核状态，审核通过后可立即享受对应等级权益。</span>
          </div>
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
            <eb-button type="danger">删除</eb-button>
          </eb-popconfirm>
          <eb-button @click="toggleSelectedStatus">
            {{ selected.status === 'active' ? '禁用账户' : '审核启用' }}
          </eb-button>
          <eb-button type="primary" @click="openEdit(selected)">编辑档案</eb-button>
        </template>
      </template>
    </eb-data-workspace>

    <!-- 新建 / 编辑会员弹窗（≤ 6 个输入项） -->
    <eb-dialog v-model="formVisible" :title="editing ? `编辑会员 · ${editing.name}` : '新建会员'" width="480px">
      <p class="ngc-dialog-note">保存后实时更新台账与汇总挂件，手机号需为 11 位大陆号段。</p>
      <form id="ngc-member-form" class="ngc-form" @submit.prevent="submitMember">
        <div class="ngc-field-row">
          <div class="ngc-field">
            <label for="ngc-name">会员姓名</label>
            <eb-input id="ngc-name" v-model="form.name" required placeholder="请输入姓名" />
          </div>
          <div class="ngc-field">
            <label for="ngc-phone">手机号</label>
            <eb-input id="ngc-phone" v-model="form.phone" required placeholder="11 位手机号" />
          </div>
        </div>
        <div class="ngc-field-row">
          <div class="ngc-field">
            <label for="ngc-email">邮箱</label>
            <eb-input id="ngc-email" v-model="form.email" placeholder="选填" />
          </div>
          <div class="ngc-field">
            <label for="ngc-balance">账户余额（元）</label>
            <eb-input id="ngc-balance" v-model="form.balance" type="number" min="0" placeholder="0" />
          </div>
        </div>
        <div class="ngc-field-row">
          <div class="ngc-field">
            <label for="ngc-level">会员等级</label>
            <eb-select id="ngc-level" v-model="form.level" :options="levelSelectOptions" />
          </div>
          <div class="ngc-field">
            <label for="ngc-dept">所属部门</label>
            <eb-select id="ngc-dept" v-model="form.dept" :options="deptSelectOptions" />
          </div>
        </div>
        <div class="ngc-field">
          <label>账户状态</label>
          <eb-radio-group v-model="form.status">
            <eb-radio v-for="s in MEMBER_STATUS" :key="s.value" :label="s.value">{{ s.label }}</eb-radio>
          </eb-radio-group>
        </div>
      </form>
      <template #footer>
        <eb-button @click="formVisible = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ngc-member-form">保存会员</eb-button>
      </template>
    </eb-dialog>

    <!-- 导入 / 导出弹窗 -->
    <eb-dialog v-model="ioVisible" title="导入 / 导出会员台账" width="520px">
      <div class="ngc-io">
        <section class="ngc-io__card">
          <h3>批量导入（模拟）</h3>
          <p>一键导入 3 位测试会员至当前台账并刷新统计挂件。</p>
          <eb-button type="primary" @click="runImport"><eb-icon name="upload" :size="14" />模拟导入 3 位会员</eb-button>
        </section>
        <section class="ngc-io__card">
          <h3>导出当前筛选结果</h3>
          <p>按当前筛选条件导出 {{ filteredMembers.length }} 位会员的 CSV 明细表。</p>
          <eb-button @click="exportCsv"><eb-icon name="download" :size="14" />导出 CSV</eb-button>
        </section>
      </div>
      <template #footer>
        <eb-button @click="ioVisible = false">关闭</eb-button>
      </template>
    </eb-dialog>

    <eb-command-palette v-model="commandVisible" :commands="commands" placeholder="搜索会员、切换等级或执行操作…" />
  </eb-app-shell>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { EbMessage, isStacked, setDensity, setStacked, useDarkMode } from '@wil-works/evoke-business-ui'
import {
  DEPTS,
  LEVEL_LABEL,
  MEMBER_LEVEL,
  MEMBER_STATUS,
  createMember,
  fetchMembers,
  importMembers,
  removeMembers,
  updateMember,
} from '../mock.js'

const { isDark, toggleDark } = useDarkMode()
const collapsed = ref(false)
const openGroups = reactive({ tier: true, status: true })
const view = ref('table')
const activeNav = ref('all')
const keyword = ref('')
const levelFilter = ref('all')
const statusFilter = ref('all')
const deptFilter = ref('all')
const page = ref(1)
const pageSize = ref(10)
const allMembers = ref([])
const selection = ref([])
const selectedId = ref(null)
const shownWidgets = ref(['total', 'vip', 'balance', 'dept'])
const maximized = ref('')
const workspaceRef = ref(null)
const tableRef = ref(null)
const formVisible = ref(false)
const ioVisible = ref(false)
const commandVisible = ref(false)
const editing = ref(null)
// 首帧两端同为 loading，避免 mock.js 内 Date.now() 引发水合差异
const initialLoading = ref(true)
const tableLoading = ref(false)
const loadError = ref(false)
const forcedState = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('state') : null

const owners = ['林晓', '沈从文', '高翔', '宋佳']
const STATUS_MAP = Object.fromEntries(MEMBER_STATUS.map((s) => [s.value, s]))
const LEVEL_TAG = { platinum: 'primary', gold: 'warning', basic: 'info' }
const widgetMenu = [{ command: 'hide', label: '隐藏挂件', icon: 'hide' }]
const viewOptions = [{ label: '表格视图', value: 'table' }, { label: '等级看板', value: 'board' }]
const statusFilterOptions = [{ label: '全部', value: 'all' }, ...MEMBER_STATUS.map((s) => ({ label: s.label, value: s.value }))]
const levelSelectOptions = MEMBER_LEVEL.map((l) => ({ label: l.label, value: l.value }))
const deptSelectOptions = DEPTS.map((d) => ({ label: d, value: d }))

const allColumns = [
  { prop: 'name', label: '会员', minWidth: 196, slot: 'name' },
  { prop: 'phone', label: '手机号', width: 126 },
  { prop: 'level', label: '等级', width: 98, slot: 'level' },
  { prop: 'owner', label: '负责团队', width: 158, slot: 'owner' },
  { prop: 'balance', label: '账户余额', width: 108, slot: 'balance', align: 'right' },
  { prop: 'status', label: '状态', width: 88, slot: 'status' },
  { prop: 'lastLoginAt', label: '最近登录', width: 162 },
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

/* ── 数据加载与筛选 ── */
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

watch(view, () => {
  clearSelection()
})

const hasFilter = computed(() => keyword.value.trim() !== '' || deptFilter.value !== 'all' || levelFilter.value !== 'all')
const selected = computed(() => allMembers.value.find((m) => m.id === selectedId.value) || null)

const activeNavLabel = computed(() => {
  if (activeNav.value === 'all') return '全部会员'
  if (activeNav.value.startsWith('level:')) return LEVEL_LABEL[activeNav.value.slice(6)] || '会员列表'
  if (activeNav.value.startsWith('status:')) return `${STATUS_MAP[activeNav.value.slice(7)]?.label || ''}会员`
  return '全部会员'
})

const workspaceState = computed(() => {
  if (forcedState) return forcedState
  if (initialLoading.value) return 'loading'
  if (loadError.value) return 'error'
  return allMembers.value.length ? 'default' : 'empty'
})

const summaryText = computed(() => (workspaceState.value === 'default'
  ? `共管理 ${allMembers.value.length} 位会员，当前筛选命中 ${filteredTotal.value} 位；点击任意行可在右侧实时审阅与编辑。`
  : '集中维护会员档案、等级权益与储值余额。'))

/* ── 统计与挂件数据 ── */
const countByLevel = (lv) => allMembers.value.filter((m) => m.level === lv).length
const countByStatus = (st) => allMembers.value.filter((m) => m.status === st).length
const activeRate = computed(() => (allMembers.value.length ? Math.round((countByStatus('active') / allMembers.value.length) * 100) : 0))
const vipCount = computed(() => countByLevel('platinum') + countByLevel('gold'))
const totalBalance = computed(() => allMembers.value.reduce((s, m) => s + Number(m.balance || 0), 0))
const totalBalanceWan = computed(() => (totalBalance.value / 10000).toFixed(1))
const avgBalance = computed(() => (allMembers.value.length ? Math.round(totalBalance.value / allMembers.value.length) : 0))
const statusSplitLabel = computed(() => `状态占比：已启用 ${countByStatus('active')}，待审核 ${countByStatus('pending')}，已禁用 ${countByStatus('disabled')}`)
const tierBars = [36, 48, 55, 62, 78, 92]
const BAL_SPARK = [14.2, 15.1, 16.0, 15.8, 17.2, 18.4, 19.6]
const balanceSparkLine = BAL_SPARK.map(
  (v, i) => `${i ? 'L' : 'M'}${((i / (BAL_SPARK.length - 1)) * 100).toFixed(1)} ${(30 - ((v - 13) / 7) * 26).toFixed(1)}`,
).join(' ')
const balanceSparkArea = `${balanceSparkLine} L100 32 L0 32 Z`

const levelBoardColumns = computed(() => [
  { key: 'platinum', label: '铂金会员', icon: 'award', tone: 'danger', count: membersOfLevel('platinum').length },
  { key: 'gold', label: '黄金会员', icon: 'star', tone: 'warning', count: membersOfLevel('gold').length },
  { key: 'basic', label: '普通会员', icon: 'user', tone: 'neutral', count: membersOfLevel('basic').length },
])

function membersOfLevel(level) {
  return filteredMembers.value.filter((m) => m.level === level)
}

function readToken(name) {
  if (typeof window === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

const deptChartOptions = computed(() => {
  void isDark.value
  const counts = DEPTS.map((d) => allMembers.value.filter((m) => m.dept === d).length)
  return {
    type: 'bar',
    labels: DEPTS,
    series: [{ name: '会员数', data: counts, color: readToken('--eb-ng-chart-1') || '#6d62e4' }],
    legend: { show: false },
    animation: { enabled: false },
    xAxis: { show: true, grid: { show: false } },
    yAxis: { min: 0, ticks: 3, axisLine: { show: false }, grid: { show: true, style: 'dashed' } },
    padding: { top: 8, right: 16, bottom: 24, left: 28 },
    theme: {
      backgroundColor: 'transparent',
      textColor: readToken('--eb-ng-text-muted'),
      textColorSecondary: readToken('--eb-ng-text-muted'),
      gridColor: readToken('--eb-ng-chart-grid'),
    },
    ariaLabel: '各部门负责会员分布柱状图',
  }
})

/* ── 交互动作 ── */
function selectNav(nav) {
  activeNav.value = nav
  levelFilter.value = nav.startsWith('level:') ? nav.slice(6) : 'all'
  statusFilter.value = nav.startsWith('status:') ? nav.slice(7) : 'all'
  page.value = 1
}

function isShown(key) {
  return shownWidgets.value.includes(key) && (maximized.value === '' || maximized.value === key)
}

function toggleMax(key) {
  maximized.value = maximized.value === key ? '' : key
}

function hideWidget(key) {
  shownWidgets.value = shownWidgets.value.filter((k) => k !== key)
  if (maximized.value === key) maximized.value = ''
}

function clearFilter() {
  keyword.value = ''
  deptFilter.value = 'all'
  levelFilter.value = 'all'
  statusFilter.value = 'all'
  activeNav.value = 'all'
}

function onPageChange({ page: p, pageSize: ps }) {
  if (p !== undefined) page.value = p
  if (ps !== undefined) pageSize.value = ps
}

function openMember(member) {
  selectedId.value = member.id
  workspaceRef.value?.openInspector()
}

function clearSelection() {
  tableRef.value?.clearSelection()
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
  if (!form.name.trim()) return
  if (!/^1[3-9]\d{9}$/.test(form.phone.trim())) {
    EbMessage.warning('请输入合法的 11 位手机号')
    return
  }
  const payload = {
    name: form.name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim() || `member@yunmian.cn`,
    level: form.level,
    dept: form.dept,
    status: form.status,
    balance: Math.max(0, Number(form.balance || 0)),
  }
  if (editing.value) {
    updateMember(editing.value.id, payload)
    EbMessage.success(`已更新「${payload.name}」`)
  } else {
    const created = createMember(payload)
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
  selectedId.value = null
  await reloadAll(true)
  EbMessage.success(`已删除「${name}」`)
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
  if (ids.includes(selectedId.value)) selectedId.value = null
  clearSelection()
  await reloadAll(true)
  if (pagedRows.value.length === 0 && page.value > 1) page.value -= 1
  EbMessage.success(`已删除 ${removed} 位会员`)
}

async function runImport() {
  const n = importMembers(3)
  ioVisible.value = false
  page.value = 1
  await reloadAll(true)
  EbMessage.success(`已导入 ${n} 位新会员`)
}

function exportCsv() {
  if (typeof document === 'undefined') return
  const header = '编号,姓名,手机号,邮箱,等级,部门,负责人,余额,状态'
  const lines = filteredMembers.value.map((m) => [m.id, m.name, m.phone, m.email, LEVEL_LABEL[m.level], m.dept, m.owner, m.balance, STATUS_MAP[m.status]?.label].join(','))
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'yunmian-members.csv'
  link.click()
  URL.revokeObjectURL(url)
  EbMessage.success(`已导出 ${filteredMembers.value.length} 位会员`)
}

function runViewCommand(cmd) {
  if (cmd === 'refresh') reloadAll()
  else if (cmd === 'density') {
    const compact = document.documentElement.dataset.ebDensity !== 'compact'
    setDensity(compact ? 'compact' : 'default')
  } else if (cmd === 'stack') {
    setStacked(!isStacked())
  } else if (cmd === 'theme') {
    toggleDark()
  } else if (cmd === 'io') {
    ioVisible.value = true
  }
}

const commands = computed(() => [
  { id: 'new-member', label: '新建会员档案', group: '常用操作', icon: 'plus', action: openCreate },
  { id: 'io-open', label: '导入 / 导出会员台账', group: '常用操作', icon: 'swap', action: () => { ioVisible.value = true } },
  { id: 'view-table', label: '切换到表格视图', group: '视图切换', icon: 'table', action: () => { view.value = 'table' } },
  { id: 'view-board', label: '切换到等级看板', group: '视图切换', icon: 'layout', action: () => { view.value = 'board' } },
  { id: 'nav-platinum', label: '只看铂金会员', group: '会员分群', icon: 'award', action: () => selectNav('level:platinum') },
  { id: 'nav-pending', label: '只看待审核会员', group: '会员分群', icon: 'clock', action: () => selectNav('status:pending') },
  ...allMembers.value.slice(0, 6).map((m) => ({
    id: `mem-${m.id}`,
    label: `${m.name} · ${LEVEL_LABEL[m.level]}（¥${m.balance.toLocaleString('zh-CN')}）`,
    group: '快速打开档案',
    icon: 'user',
    action: () => openMember(m),
  })),
])
</script>

<style scoped>
.ngc-aside {
  display: inline-flex;
  align-items: center;
}

.ngc-aside .eb-avatar.eb-avatar.ngc-aside__avatar {
  color: color-mix(in srgb, var(--eb-ng-primary) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-primary) 20%, var(--eb-ng-surface));
  font-weight: 600;
}

.ngc-aside .eb-avatar.eb-avatar.ngc-aside__avatar:nth-child(4n + 2) {
  color: color-mix(in srgb, var(--eb-ng-warning) 72%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-warning) 22%, var(--eb-ng-surface));
}

.ngc-aside .eb-avatar.eb-avatar.ngc-aside__avatar:nth-child(4n + 3) {
  color: color-mix(in srgb, var(--eb-ng-success) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-success) 20%, var(--eb-ng-surface));
}

.ngc-aside .eb-avatar.eb-avatar.ngc-aside__avatar:nth-child(4n) {
  color: var(--eb-ng-text-secondary);
  background: var(--eb-ng-surface-active);
}

.ngc-aside
  .eb-avatar-group.eb-avatar-group
  .eb-avatar.eb-avatar.ngc-aside__avatar
  + .eb-avatar.eb-avatar.ngc-aside__avatar {
  margin-left: -4px;
  box-shadow: 0 0 0 2px var(--eb-ng-page);
}

.eb-avatar.eb-avatar.ngc-account-avatar {
  color: color-mix(in srgb, var(--eb-ng-primary) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-primary) 20%, var(--eb-ng-surface));
  font-weight: 600;
}

/* ── 挂件内部 ── */
.ngc-tile {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.ngc-tile__text {
  display: flex;
  flex-direction: column;
}

.ngc-tile__visual {
  flex: 1;
  min-height: 24px;
  display: flex;
  align-items: flex-end;
  margin-top: 6px;
}

.ngc-tile__visual--split {
  flex-direction: column;
  justify-content: center;
  gap: 10px;
}

.ngc-legend {
  display: none;
}

.ngc-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
}

.ngc-legend__item b {
  color: var(--eb-ng-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ngc-legend__item i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.ngc-split {
  width: 100%;
  height: 12px;
  display: flex;
  gap: 2px;
  overflow: hidden;
  border-radius: var(--eb-ng-radius-small);
}

.ngc-split i {
  flex: 0 1 0;
  min-width: 0;
  border-radius: 2px;
}

.is-ok {
  background: var(--eb-ng-success);
}

.is-warn {
  background: var(--eb-ng-warning);
}

.is-muted {
  background: var(--eb-ng-border-strong);
}

.ngc-bars {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  gap: 4px;
  padding-bottom: 1px;
  border-bottom: 1px solid var(--eb-ng-chart-track);
}

.ngc-bars i {
  flex: 1;
  min-width: 0;
  min-height: 4px;
  background: var(--eb-ng-chart-track);
  border-radius: 2px 2px 0 0;
}

.ngc-bars i.is-hot {
  background: var(--eb-ng-chart-1);
}

.ngc-spark {
  width: 100%;
  height: 100%;
}

.ngc-spark__line {
  fill: none;
  stroke: var(--eb-ng-chart-1);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}

.ngc-spark__area {
  fill: color-mix(in srgb, var(--eb-ng-chart-1) 14%, transparent);
}

.ngc-chart {
  flex: 1;
  min-height: 0;
}

.eb-ng-workspace__widgets.is-expanded .ngc-tile {
  flex-direction: row;
  align-items: center;
  gap: 8%;
}

.eb-ng-workspace__widgets.is-expanded .ngc-tile__text {
  flex: 0 0 auto;
}

.eb-ng-workspace__widgets.is-expanded .ngc-tile__visual {
  height: 150px;
  margin-top: 0;
}

.eb-ng-workspace__widgets.is-expanded .ngc-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
}

/* ── 筛选与表格 ── */
.ngc-choice-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ngc-filter {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ngc-filter__clear {
  align-self: flex-start;
  color: var(--eb-ng-text-secondary);
}

.ngc-action-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--eb-ng-primary);
}

.ngc-result-count {
  margin-left: auto;
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
  font-variant-numeric: tabular-nums;
}

.ngc-table {
  width: 100%;
}

.ngc-member {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.ngc-member__mark {
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  display: inline-grid;
  place-items: center;
  border-radius: 8px;
  background: var(--eb-ng-surface-subtle);
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
  font-weight: 600;
}

.ngc-member__copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: 1.3;
}

.ngc-member__copy strong {
  color: var(--eb-ng-text);
  font-weight: 550;
}

.ngc-member__copy small {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-micro);
}

.ngc-owner {
  color: var(--eb-ng-text-secondary);
}

.ngc-money {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ngc-filter-empty {
  padding: 56px 24px;
}

/* ── Inspector ── */
.ngc-detail {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.ngc-detail__lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ngc-detail__balance {
  color: var(--eb-ng-text);
  font-size: 20px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.ngc-detail__meta {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 10px 12px;
  margin: 0;
  font-size: var(--eb-ng-font-body);
}

.ngc-detail__meta dt {
  color: var(--eb-ng-text-muted);
}

.ngc-detail__meta dd {
  margin: 0;
  color: var(--eb-ng-text);
  font-weight: 500;
  word-break: break-all;
}

.ngc-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  color: var(--eb-ng-warning);
  background: color-mix(in srgb, var(--eb-ng-warning) 10%, var(--eb-ng-surface));
  border-radius: var(--eb-ng-radius-control);
  font-size: var(--eb-ng-font-small);
  line-height: 1.5;
}

/* ── 弹窗 ── */
.ngc-dialog-note {
  margin: 0 0 16px;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-body);
}

.ngc-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ngc-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ngc-field label {
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
  font-weight: 500;
}

.ngc-field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.ngc-io {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.ngc-io__card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  background: var(--eb-ng-surface-subtle);
  border-radius: var(--eb-ng-radius-panel);
}

.ngc-io__card h3 {
  margin: 0;
  color: var(--eb-ng-text);
  font-size: 14px;
  font-weight: 600;
}

.ngc-io__card p {
  margin: 0;
  flex: 1;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
  line-height: 1.55;
}

@media (max-width: 640px) {
  .ngc-io,
  .ngc-field-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
