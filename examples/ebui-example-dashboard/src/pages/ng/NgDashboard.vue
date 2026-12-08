<template>
  <!-- ng-primary-audit: 顶栏主操作 / Inspector 动作 / 表格批量处理 / 空态重建分属不同上下文，任意一屏同时可见不超过 2 个 -->
  <eb-app-shell
    title="云眠家居"
    subtitle="积云数合 · 运营中台"
    logo-text="云"
    :active-menu="activeModule"
    :active-title="activeModuleMeta.label"
    :breadcrumb-items="[{ label: '云眠家居', icon: 'store' }, { label: activeModuleMeta.label, icon: activeModuleMeta.icon }]"
    :collapsed="collapsed"
    :is-dark="isDark"
    :default-openeds="[]"
    search-placeholder="搜索订单、商品或命令"
    @update:collapsed="collapsed = $event"
    @search="commandVisible = true"
  >
    <template #menu>
      <eb-menu-item-group>
        <template #title>
          <button
            class="eb-ng-app-shell__nav-toggle"
            type="button"
            :aria-expanded="openGroups.core"
            @click="openGroups.core = !openGroups.core"
          >核心经营<eb-icon name="caret-top" :size="12" /></button>
        </template>
        <template v-if="openGroups.core">
          <eb-menu-item index="dashboard" @click="switchModule('dashboard')">
            <eb-icon name="dashboard" :size="16" /><span>运营工作台</span>
          </eb-menu-item>
          <eb-menu-item index="orders" @click="switchModule('orders')">
            <eb-icon name="bill" :size="16" /><span>订单管理</span>
            <span class="eb-ng-app-shell__nav-count">{{ activeOrderCount }}</span>
          </eb-menu-item>
          <eb-menu-item index="goods" @click="switchModule('goods')">
            <eb-icon name="goods" :size="16" /><span>商品与库存</span>
            <span
              v-if="lowStockCount"
              class="eb-ng-app-shell__nav-count eb-ng-app-shell__nav-count--dot"
            >{{ lowStockCount }}</span>
          </eb-menu-item>
        </template>
      </eb-menu-item-group>

      <eb-menu-item-group>
        <template #title>
          <button
            class="eb-ng-app-shell__nav-toggle"
            type="button"
            :aria-expanded="openGroups.growth"
            @click="openGroups.growth = !openGroups.growth"
          >增长与类目<eb-icon name="caret-top" :size="12" /></button>
        </template>
        <template v-if="openGroups.growth">
          <eb-menu-item index="marketing" @click="switchModule('marketing')">
            <eb-icon name="marketing" :size="16" /><span>营销活动</span>
            <span class="eb-ng-app-shell__nav-count">{{ runningCampaignCount }}</span>
          </eb-menu-item>
          <eb-menu-item index="categories" @click="switchModule('categories')">
            <eb-icon name="tags" :size="16" /><span>分类概览</span>
            <span class="eb-ng-app-shell__nav-count">{{ categories.length }}</span>
          </eb-menu-item>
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
      <button class="eb-ng-app-shell__utility-item" type="button" @click="commandVisible = true">
        <eb-icon name="setting" :size="16" /><span>命令面板</span>
      </button>
      <button class="eb-ng-app-shell__utility-item" type="button" @click="refresh">
        <eb-icon name="refresh-right" :size="16" /><span>刷新经营数据</span>
      </button>
    </template>

    <template #sidebar-footer>
      <eb-avatar class="ngd-account-avatar" :size="34">运</eb-avatar>
      <span class="eb-ng-app-shell__account-copy">
        <strong class="eb-ng-app-shell__account-name">林运营</strong>
        <small class="eb-ng-app-shell__account-desc">ops@yunmian.cn</small>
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
            <eb-dropdown-item command="export" icon="download" label="导出订单 CSV" divided />
          </eb-dropdown-menu>
        </template>
      </eb-dropdown>
      <button class="eb-ng-app-shell__action" type="button" @click="simulateError">
        <eb-icon name="alert" :size="16" /><span>异常态</span>
      </button>
    </template>

    <template #topbar-primary>
      <eb-button type="primary" @click="openPrimaryAction">
        <eb-icon name="plus" :size="14" />{{ activeModule === 'goods' ? '新建商品' : '新建活动' }}
      </eb-button>
    </template>

    <eb-data-workspace
      ref="workspaceRef"
      :title="activeModuleMeta.label"
      :description="workspaceSummary"
      :state="workspaceState"
      :framed="isFramedMain"
      :widgets-expanded="maximized !== ''"
      :selection-count="orderSelection.length"
      :inspector-title="inspectorHeader.title"
      :inspector-subtitle="inspectorHeader.subtitle"
      @retry="refresh"
      @clear-selection="clearSelection"
      @inspector-close="closeInspector"
    >
      <template #aside>
        <div class="ngd-aside">
          <span class="eb-avatar-group" aria-label="当班运营成员">
            <eb-avatar v-for="member in teamMembers" :key="member" class="ngd-aside__avatar" :size="28">{{ member }}</eb-avatar>
          </span>
          <span class="ngd-aside__stamp">更新于 {{ updatedAt }}</span>
        </div>
      </template>

      <!-- 经营挂件行：仅工作台主视角呈现，四块不等宽，152px 固定行高 -->
      <template v-if="activeModule === 'dashboard' && shownWidgets.length && workspaceState === 'default'" #widgets>
        <eb-widget
          v-if="isShown('gmv')"
          title="今日 GMV"
          icon="income"
          expandable
          :expanded="maximized === 'gmv'"
          :menu="widgetMenu"
          @expand="toggleMax('gmv')"
          @menu-command="hideWidget('gmv')"
        >
          <div class="ngd-tile">
            <div class="ngd-tile__text">
              <span class="eb-ng-widget__value">¥{{ gmvWan }}<span class="eb-ng-widget__unit">万</span></span>
              <span class="eb-ng-widget__trend is-good"><eb-icon name="arrow-up" :size="12" />较昨日 +12.6%</span>
            </div>
            <div class="ngd-tile__visual">
              <span class="ngd-bars" aria-hidden="true">
                <i
                  v-for="(bar, idx) in gmvBars"
                  :key="idx"
                  :class="{ 'is-hot': idx >= gmvBars.length - 2 }"
                  :style="{ height: `${bar}%` }"
                />
              </span>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('orders')"
          title="有效订单"
          icon="bill"
          expandable
          :expanded="maximized === 'orders'"
          :menu="widgetMenu"
          @expand="toggleMax('orders')"
          @menu-command="hideWidget('orders')"
        >
          <div class="ngd-tile">
            <div class="ngd-tile__text">
              <span class="eb-ng-widget__value">{{ validOrderCount.toLocaleString('zh-CN') }}<span class="eb-ng-widget__unit">单</span></span>
              <span class="eb-ng-widget__trend">支付转化 4.7% · 退款率 3.4%</span>
            </div>
            <div class="ngd-tile__visual ngd-tile__visual--split">
              <div class="ngd-legend" aria-hidden="true">
                <span v-for="(item, idx) in channelShare.pieData" :key="item.name" class="ngd-legend__item">
                  <i :class="`is-tone-${idx}`" />{{ item.name }}<b>{{ item.value }}%</b>
                </span>
              </div>
              <div class="ngd-split" role="img" :aria-label="channelSplitLabel">
                <i
                  v-for="(item, idx) in channelShare.pieData"
                  :key="item.name"
                  :class="`is-tone-${idx}`"
                  :style="{ flexGrow: item.value }"
                />
              </div>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('members')"
          title="活跃会员"
          icon="team"
          expandable
          :expanded="maximized === 'members'"
          :menu="widgetMenu"
          @expand="toggleMax('members')"
          @menu-command="hideWidget('members')"
        >
          <div class="ngd-tile">
            <div class="ngd-tile__text">
              <span class="eb-ng-widget__value">{{ activeMembers.toLocaleString('zh-CN') }}<span class="eb-ng-widget__unit">人</span></span>
              <span class="eb-ng-widget__trend is-good"><eb-icon name="arrow-up" :size="12" />近 7 日 +3.1%</span>
            </div>
            <div class="ngd-tile__visual">
              <svg class="ngd-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
                <path class="ngd-spark__area" :d="memberSparkArea" />
                <path class="ngd-spark__line" :d="memberSparkLine" />
              </svg>
            </div>
          </div>
        </eb-widget>

        <eb-widget
          v-if="isShown('trend')"
          class="is-wide"
          title="近 7 日 GMV 与退款趋势（万元）"
          icon="line-chart"
          flush
          expandable
          :expanded="maximized === 'trend'"
          :menu="widgetMenu"
          @expand="toggleMax('trend')"
          @menu-command="hideWidget('trend')"
        >
          <eb-chart class="ngd-chart" :options="gmvChartOptions" height="100%" />
        </eb-widget>
      </template>

      <!-- 视图切换条 -->
      <template v-if="workspaceState === 'default' && currentViewOptions.length" #views>
        <eb-segmented v-model="subView" :options="currentViewOptions" aria-label="切换视角" />
      </template>

      <!-- 右侧按需披露工具 -->
      <template v-if="workspaceState === 'default'" #views-actions>
        <eb-popover
          v-if="activeModule === 'dashboard'"
          trigger="click"
          placement="bottom-end"
          :width="216"
          title="显示挂件"
        >
          <button class="eb-ng-app-shell__action" type="button"><eb-icon name="layout-grid" :size="16" /><span>挂件</span></button>
          <template #content>
            <eb-checkbox-group v-model="shownWidgets" class="ngd-choice-group" aria-label="显示的挂件">
              <eb-checkbox label="gmv">今日 GMV</eb-checkbox>
              <eb-checkbox label="orders">有效订单与转化</eb-checkbox>
              <eb-checkbox label="members">活跃会员</eb-checkbox>
              <eb-checkbox label="trend">近 7 日走势图</eb-checkbox>
            </eb-checkbox-group>
          </template>
        </eb-popover>

        <eb-popover trigger="click" placement="bottom-end" :width="264" title="筛选条件">
          <button class="eb-ng-app-shell__action" type="button">
            <eb-icon name="filter" :size="16" /><span>筛选</span>
            <i v-if="hasFilter" class="ngd-action-dot" aria-hidden="true" />
          </button>
          <template #content>
            <div class="ngd-filter">
              <eb-input v-model="keyword" placeholder="搜索单号、买家或商品名" prefix-icon="search" aria-label="关键词" />
              <eb-radio-group v-model="channelFilter" class="ngd-choice-group" aria-label="渠道筛选">
                <eb-radio label="all">全部渠道</eb-radio>
                <eb-radio v-for="ch in CHANNELS" :key="ch" :label="ch">{{ ch }}</eb-radio>
              </eb-radio-group>
              <button v-if="hasFilter" class="eb-ng-app-shell__action ngd-filter__clear" type="button" @click="clearFilter">清除筛选</button>
            </div>
          </template>
        </eb-popover>
      </template>

      <!-- 状态快筛条（订单表与商品表显示） -->
      <template v-if="workspaceState === 'default' && showOrderFilters" #filters>
        <eb-segmented v-model="orderStatusFilter" :options="orderStatusOptions" size="small" aria-label="按订单状态筛选" />
        <span class="ngd-result-count">共 {{ filteredOrders.length }} 笔</span>
      </template>

      <template v-else-if="workspaceState === 'default' && activeModule === 'goods'" #filters>
        <eb-segmented v-model="goodsScopeFilter" :options="goodsScopeOptions" size="small" aria-label="按库存与状态筛选" />
        <span class="ngd-result-count">共 {{ filteredGoods.length }} 款</span>
      </template>

      <!-- 勾选后浮现的批量操作 -->
      <template #selection-actions>
        <eb-button size="small" type="primary" @click="batchShipOrders">批量发货</eb-button>
        <eb-button size="small" @click="clearSelection">取消选择</eb-button>
      </template>

      <!-- 1. 工作台 · 实时订单 / 订单管理 -->
      <template v-if="showOrderTable">
        <eb-data-table
          v-if="filteredOrders.length"
          ref="orderTableRef"
          class="ngd-table"
          :data="displayedOrders"
          :columns="orderColumns"
          :total="activeModule === 'orders' ? filteredOrders.length : 0"
          :page="orderPage"
          :page-size="orderPageSize"
          :show-pagination="activeModule === 'orders'"
          :show-total="activeModule === 'orders'"
          :selectable="true"
          :operations-width="72"
          :table-attrs="{ highlightCurrentRow: true, stripe: false }"
          @page-change="onOrderPageChange"
          @row-click="inspectOrder"
          @selection-change="orderSelection = $event"
        >
          <template #buyer="{ row }">
            <span class="ngd-buyer"><span class="ngd-buyer__mark">{{ row.buyer.slice(0, 1) }}</span>{{ row.buyer }}</span>
          </template>
          <template #amount="{ row }">
            <span class="ngd-money">¥{{ row.amount.toLocaleString('zh-CN') }}</span>
          </template>
          <template #status="{ row }">
            <eb-tag :type="ORDER_STATUS_MAP[row.status]?.type || 'info'" effect="light">
              {{ ORDER_STATUS_MAP[row.status]?.label || row.status }}
            </eb-tag>
          </template>
          <template #createdAt="{ row }">
            <span class="ngd-time">{{ stableOrderTime(row.id) }}</span>
          </template>
          <template #operations="{ row }">
            <eb-button link size="small" @click.stop="inspectOrder(row)">详情</eb-button>
          </template>
        </eb-data-table>
        <eb-empty-state
          v-else
          class="ngd-filter-empty"
          icon="search"
          title="没有匹配的订单"
          description="更换关键词、渠道或状态筛选后再试。"
        >
          <template #actions><eb-button @click="clearFilter">清除筛选</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 2. 工作台 · 待办与预警看板 -->
      <eb-board v-else-if="activeModule === 'dashboard' && subView === 'board'" :columns="opsBoardColumns">
        <template #column-header="{ column }">
          <eb-icon class="eb-ng-board__column-icon" :class="`is-${column.tone}`" :name="column.icon" :size="16" />
          <h2 class="eb-ng-board__column-title">{{ column.label }}</h2>
          <span class="eb-ng-board__column-count">{{ column.count }}</span>
        </template>
        <template #default="{ column }">
          <template v-if="column.key === 'todos'">
            <eb-board-card
              v-for="item in pendingTodos"
              :key="`todo-${item.id}`"
              :id="`TODO-${item.id}`"
              :title="item.title"
              :aside="item.tag"
              :priority="item.urgent ? 'urgent' : 'normal'"
              parent="今日运营待办"
              :selected="inspected?.kind === 'todo' && inspected.data.id === item.id"
              @click="inspectTodo(item)"
            />
            <div v-if="!pendingTodos.length" class="eb-ng-board__empty">全部待办已处理完毕</div>
          </template>
          <template v-else-if="column.key === 'stock'">
            <eb-board-card
              v-for="item in lowStockGoods"
              :key="`stock-${item.id}`"
              :id="item.id"
              :title="item.name"
              :aside="`余 ${item.stock} 件`"
              :priority="item.stock <= 5 ? 'urgent' : 'normal'"
              :parent="item.category"
              :selected="inspected?.kind === 'good' && inspected.data.id === item.id"
              @click="inspectGood(item)"
            />
            <div v-if="!lowStockGoods.length" class="eb-ng-board__empty">库存均处于安全水位</div>
          </template>
          <template v-else>
            <eb-board-card
              v-for="item in notices"
              :key="`notice-${item.id}`"
              :id="`公告 #${item.id}`"
              :title="item.title"
              :date="item.time"
              priority="low"
              parent="平台通知"
              :selected="inspected?.kind === 'notice' && inspected.data.id === item.id"
              @click="inspectNotice(item)"
            />
          </template>
        </template>
      </eb-board>

      <!-- 3. 工作台 · 渠道洞察 -->
      <div v-else-if="activeModule === 'dashboard' && subView === 'channels'" class="ngd-channels">
        <section class="ngd-panel">
          <header class="ngd-panel__head">
            <div>
              <h2 class="ngd-panel__title">销售渠道占比</h2>
              <p class="ngd-panel__sub">按今日支付 GMV 统计，四渠道合计 ¥{{ gmvWan }} 万</p>
            </div>
          </header>
          <div class="ngd-panel__chart">
            <eb-chart :options="channelChartOptions" height="100%" />
          </div>
        </section>

        <section class="ngd-panel">
          <header class="ngd-panel__head">
            <div>
              <h2 class="ngd-panel__title">渠道实时明细</h2>
              <p class="ngd-panel__sub">点击任意渠道快速切到对应订单队列</p>
            </div>
          </header>
          <ul class="ngd-channel-list">
            <li v-for="(row, idx) in channelBreakdown" :key="row.name" class="ngd-channel-row">
              <button class="ngd-channel-btn" type="button" @click="filterByChannel(row.name)">
                <span class="ngd-channel-btn__name">
                  <i class="ngd-channel-btn__dot" :class="`is-tone-${idx}`" />
                  <strong>{{ row.name }}</strong>
                  <small>{{ row.orders }} 笔订单</small>
                </span>
                <span class="ngd-channel-btn__stat">
                  <b>¥{{ row.gmv.toLocaleString('zh-CN') }}</b>
                  <small>占比 {{ row.share }}%</small>
                </span>
              </button>
            </li>
          </ul>
        </section>
      </div>

      <!-- 4. 商品与库存模块 -->
      <template v-else-if="activeModule === 'goods'">
        <eb-data-table
          v-if="filteredGoods.length"
          class="ngd-table"
          :data="filteredGoods"
          :columns="goodsColumns"
          :total="0"
          :show-total="false"
          :show-pagination="false"
          :operations-width="92"
          :table-attrs="{ highlightCurrentRow: true, stripe: false }"
          @row-click="inspectGood"
        >
          <template #name="{ row }">
            <div class="ngd-good-cell">
              <strong>{{ row.name }}</strong>
              <small>{{ row.spec }}</small>
            </div>
          </template>
          <template #price="{ row }">
            <span class="ngd-money">¥{{ row.price.toLocaleString('zh-CN') }}</span>
          </template>
          <template #stock="{ row }">
            <eb-tag :type="row.stock <= 10 ? 'danger' : 'info'" effect="light">
              {{ row.stock }} 件{{ row.stock <= 10 ? ' · 低库存' : '' }}
            </eb-tag>
          </template>
          <template #listed="{ row }">
            <eb-tag :type="row.listed ? 'success' : 'info'" effect="light">{{ row.listed ? '在售' : '已下架' }}</eb-tag>
          </template>
          <template #operations="{ row }">
            <eb-button link size="small" @click.stop="inspectGood(row)">管理</eb-button>
          </template>
        </eb-data-table>
        <eb-empty-state v-else class="ngd-filter-empty" icon="goods" title="没有符合条件的商品" description="请清空筛选或新建商品。">
          <template #actions><eb-button @click="clearFilter">清除筛选</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 5. 营销活动看板 -->
      <eb-board v-else-if="activeModule === 'marketing'" :columns="campaignBoardColumns">
        <template #column-header="{ column }">
          <eb-icon class="eb-ng-board__column-icon" :class="`is-${column.tone}`" :name="column.icon" :size="16" />
          <h2 class="eb-ng-board__column-title">{{ column.label }}</h2>
          <span class="eb-ng-board__column-count">{{ column.count }}</span>
        </template>
        <template #default="{ column }">
          <eb-board-card
            v-for="camp in campaignsOf(column.key)"
            :key="camp.id"
            :id="`ACT-${String(camp.id).padStart(3, '0')}`"
            :title="camp.name.trim()"
            :aside="`${camp.progress}%`"
            :priority="camp.status === 'running' ? 'urgent' : 'normal'"
            :parent="`${CAMPAIGN_TYPE[camp.type] || '活动'} · ${camp.start} ~ ${camp.end}`"
            :selected="inspected?.kind === 'campaign' && inspected.data.id === camp.id"
            @click="inspectCampaign(camp)"
          />
          <div v-if="!campaignsOf(column.key).length" class="eb-ng-board__empty">暂无{{ column.label }}活动</div>
        </template>
      </eb-board>

      <!-- 6. 分类概览（左类目列表 + 右聚合商品） -->
      <div v-else-if="activeModule === 'categories'" class="ngd-categories">
        <section class="ngd-panel">
          <header class="ngd-panel__head">
            <div>
              <h2 class="ngd-panel__title">商品类目</h2>
              <p class="ngd-panel__sub">点选类目查看对应商品明细</p>
            </div>
          </header>
          <ul class="ngd-cat-list">
            <li v-for="cat in flatCategories" :key="cat.id">
              <button
                type="button"
                class="ngd-cat-btn"
                :class="{ 'is-child': cat.isChild, 'is-active': selectedCategoryId === cat.id }"
                @click="selectedCategoryId = cat.id"
              >
                <span>{{ cat.name }}</span>
                <span class="ngd-cat-btn__count">{{ cat.goodsCount }}</span>
              </button>
            </li>
          </ul>
        </section>

        <section class="ngd-panel ngd-panel--flush">
          <header class="ngd-panel__head ngd-panel__head--padded">
            <div>
              <h2 class="ngd-panel__title">{{ currentCategory?.name || '全部商品' }}</h2>
              <p class="ngd-panel__sub">该类目下聚合展示 {{ categoryGoods.length }} 款样本商品</p>
            </div>
            <eb-tag :type="currentCategory?.status === 'enabled' ? 'success' : 'info'" effect="light">
              {{ currentCategory?.status === 'enabled' ? '已启用' : '已停用' }}
            </eb-tag>
          </header>
          <eb-data-table
            class="ngd-table"
            :data="categoryGoods"
            :columns="goodsColumns"
            :total="0"
            :show-total="false"
            :show-pagination="false"
            :operations-width="72"
            :table-attrs="{ highlightCurrentRow: true, stripe: false }"
            @row-click="inspectGood"
          >
            <template #name="{ row }">
              <div class="ngd-good-cell">
                <strong>{{ row.name }}</strong>
                <small>{{ row.spec }}</small>
              </div>
            </template>
            <template #price="{ row }">
              <span class="ngd-money">¥{{ row.price.toLocaleString('zh-CN') }}</span>
            </template>
            <template #stock="{ row }">
              <eb-tag :type="row.stock <= 10 ? 'danger' : 'info'" effect="light">{{ row.stock }} 件</eb-tag>
            </template>
            <template #listed="{ row }">
              <eb-tag :type="row.listed ? 'success' : 'info'" effect="light">{{ row.listed ? '在售' : '已下架' }}</eb-tag>
            </template>
            <template #operations="{ row }">
              <eb-button link size="small" @click.stop="inspectGood(row)">详情</eb-button>
            </template>
          </eb-data-table>
        </section>
      </div>

      <!-- 空态 -->
      <template #empty>
        <eb-empty-state icon="inbox" title="暂无经营数据" description="重新同步后将展示今日交易与库存态势。">
          <template #actions><eb-button type="primary" @click="refresh">立即同步</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 右侧停靠上下文面板 -->
      <template #inspector>
        <div v-if="inspected?.kind === 'order'" class="ngd-detail">
          <div class="ngd-detail__lead">
            <eb-tag :type="ORDER_STATUS_MAP[inspected.data.status]?.type || 'info'" effect="light">
              {{ ORDER_STATUS_MAP[inspected.data.status]?.label }}
            </eb-tag>
            <span class="ngd-detail__amount">¥{{ inspected.data.amount.toLocaleString('zh-CN') }}</span>
          </div>
          <dl class="ngd-detail__meta">
            <dt>买家</dt><dd>{{ inspected.data.buyer }}</dd>
            <dt>成交渠道</dt><dd>{{ inspected.data.channel }}</dd>
            <dt>下单时间</dt><dd>{{ stableOrderTime(inspected.data.id) }}</dd>
            <dt>履约仓</dt><dd>华东智能总仓</dd>
          </dl>
          <section class="ngd-detail__section">
            <h3 class="ngd-detail__heading">履约链路</h3>
            <ol class="ngd-timeline">
              <li v-for="step in orderTimeline(inspected.data)" :key="step.title" :class="`is-${step.state}`">
                <strong>{{ step.title }}</strong>
                <small>{{ step.note }}</small>
              </li>
            </ol>
          </section>
        </div>

        <div v-else-if="inspected?.kind === 'good'" class="ngd-detail">
          <div class="ngd-detail__lead">
            <eb-tag :type="inspected.data.listed ? 'success' : 'info'" effect="light">
              {{ inspected.data.listed ? '在售' : '已下架' }}
            </eb-tag>
            <span class="ngd-detail__amount">¥{{ inspected.data.price.toLocaleString('zh-CN') }}</span>
          </div>
          <dl class="ngd-detail__meta">
            <dt>规格描述</dt><dd>{{ inspected.data.spec }}</dd>
            <dt>所属类目</dt><dd>{{ inspected.data.category }}</dd>
            <dt>当前库存</dt><dd>{{ inspected.data.stock }} 件</dd>
            <dt>商品编码</dt><dd>{{ inspected.data.id }}</dd>
          </dl>
          <div v-if="inspected.data.stock <= 10" class="ngd-alert" role="alert">
            <eb-icon name="alert" :size="15" /><span>库存低于安全线（10 件），建议立即补货。</span>
          </div>
        </div>

        <div v-else-if="inspected?.kind === 'todo'" class="ngd-detail">
          <div class="ngd-detail__lead">
            <eb-tag :type="inspected.data.urgent ? 'danger' : 'info'" effect="light">
              {{ inspected.data.urgent ? '紧急处理' : '常规事项' }}
            </eb-tag>
            <eb-tag effect="light">{{ inspected.data.tag }}</eb-tag>
          </div>
          <p class="ngd-detail__copy">{{ inspected.data.title }}。处理后将自动从今日待办队列移除并计入当班日志。</p>
        </div>

        <div v-else-if="inspected?.kind === 'campaign'" class="ngd-detail">
          <div class="ngd-detail__lead">
            <eb-tag :type="CAMPAIGN_STATUS_MAP[inspected.data.status]?.type || 'info'" effect="light">
              {{ CAMPAIGN_STATUS_MAP[inspected.data.status]?.label }}
            </eb-tag>
            <span class="ngd-detail__amount">{{ inspected.data.progress }}%</span>
          </div>
          <dl class="ngd-detail__meta">
            <dt>活动类型</dt><dd>{{ CAMPAIGN_TYPE[inspected.data.type] || inspected.data.type }}</dd>
            <dt>开始日期</dt><dd>{{ inspected.data.start }}</dd>
            <dt>结束日期</dt><dd>{{ inspected.data.end }}</dd>
            <dt>目标完成度</dt><dd>{{ inspected.data.progress }}%</dd>
          </dl>
        </div>

        <div v-else-if="inspected?.kind === 'notice'" class="ngd-detail">
          <div class="ngd-detail__lead">
            <eb-tag type="info" effect="light">平台公告</eb-tag>
            <small class="ngd-detail__time">{{ inspected.data.time }}</small>
          </div>
          <p class="ngd-detail__copy">{{ inspected.data.title }}。请各门店与仓配负责人按公告节点做好准备。</p>
        </div>
      </template>

      <template #inspector-footer>
        <template v-if="inspected?.kind === 'order'">
          <span v-if="['completed', 'cancelled'].includes(inspected.data.status)" class="ngd-detail__note">
            {{ inspected.data.status === 'completed' ? '订单已签收完成。' : '订单已取消，无需后续操作。' }}
          </span>
          <template v-else>
            <eb-popconfirm title="确认取消该订单？" confirm-button-text="取消订单" cancel-button-text="保留" @confirm="cancelInspectedOrder">
              <eb-button>取消订单</eb-button>
            </eb-popconfirm>
            <eb-button v-if="inspected.data.status === 'paid'" type="primary" @click="shipInspectedOrder">标记发货</eb-button>
            <eb-button v-else-if="inspected.data.status === 'shipped'" type="primary" @click="completeInspectedOrder">确认签收</eb-button>
          </template>
        </template>

        <template v-else-if="inspected?.kind === 'good'">
          <eb-button @click="toggleGoodListing">{{ inspected.data.listed ? '下架商品' : '立即上架' }}</eb-button>
          <eb-button type="primary" @click="restockGood">快速补货 +20</eb-button>
        </template>

        <template v-else-if="inspected?.kind === 'todo'">
          <eb-button type="primary" @click="completeTodo">标记已完成</eb-button>
        </template>

        <template v-else-if="inspected?.kind === 'campaign'">
          <span v-if="inspected.data.status === 'ended'" class="ngd-detail__note">活动已结束并归档。</span>
          <eb-button v-else-if="inspected.data.status === 'pending'" type="primary" @click="startCampaign">立即上线</eb-button>
          <eb-popconfirm v-else title="确认提前结束该营销活动？" confirm-button-text="提前结束" cancel-button-text="继续运行" @confirm="endCampaign">
            <eb-button type="danger">提前结束</eb-button>
          </eb-popconfirm>
        </template>

        <template v-else-if="inspected?.kind === 'notice'">
          <eb-button @click="closeInspector">我知道了</eb-button>
        </template>
      </template>
    </eb-data-workspace>

    <!-- 新建营销活动 -->
    <eb-dialog v-model="campaignDialog" title="新建营销活动" width="460px">
      <p class="ngd-dialog-note">创建后自动出现在营销活动看板，可随时在详情面板上线或结束。</p>
      <form id="ngd-campaign-form" class="ngd-form" @submit.prevent="submitCampaign">
        <div class="ngd-field">
          <label for="ngd-camp-name">活动名称</label>
          <eb-input id="ngd-camp-name" v-model="campaignForm.name" required placeholder="例如：深秋焕新满 500 减 80" />
        </div>
        <div class="ngd-field-row">
          <div class="ngd-field">
            <label for="ngd-camp-type">活动类型</label>
            <eb-select id="ngd-camp-type" v-model="campaignForm.type" :options="campaignTypeOptions" />
          </div>
          <div class="ngd-field">
            <label for="ngd-camp-start">开始日期</label>
            <eb-input id="ngd-camp-start" v-model="campaignForm.start" required placeholder="2026-10-01" />
          </div>
        </div>
      </form>
      <template #footer>
        <eb-button @click="campaignDialog = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ngd-campaign-form">创建活动</eb-button>
      </template>
    </eb-dialog>

    <!-- 新建商品 -->
    <eb-dialog v-model="goodsDialog" title="新建商品" width="460px">
      <p class="ngd-dialog-note">新建后默认在售，库存低于 10 件将自动进入库存预警列。</p>
      <form id="ngd-goods-form" class="ngd-form" @submit.prevent="submitGood">
        <div class="ngd-field">
          <label for="ngd-good-name">商品名称</label>
          <eb-input id="ngd-good-name" v-model="goodsForm.name" required placeholder="例如：纯棉水洗四件套 · 燕麦" />
        </div>
        <div class="ngd-field-row">
          <div class="ngd-field">
            <label for="ngd-good-price">售价（元）</label>
            <eb-input id="ngd-good-price" v-model="goodsForm.price" type="number" min="1" required placeholder="699" />
          </div>
          <div class="ngd-field">
            <label for="ngd-good-stock">初始库存</label>
            <eb-input id="ngd-good-stock" v-model="goodsForm.stock" type="number" min="0" required placeholder="30" />
          </div>
        </div>
        <div class="ngd-field">
          <label for="ngd-good-spec">规格卖点</label>
          <eb-input id="ngd-good-spec" v-model="goodsForm.spec" placeholder="例如：60 支长绒棉 / 1.8m" />
        </div>
      </form>
      <template #footer>
        <eb-button @click="goodsDialog = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ngd-goods-form">确认上架</eb-button>
      </template>
    </eb-dialog>

    <eb-command-palette v-model="commandVisible" :commands="commands" placeholder="搜索订单、商品或切换经营视图…" />
  </eb-app-shell>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { EbMessage, isStacked, setDensity, setStacked, useDarkMode } from '@wil-works/evoke-business-ui'
import {
  CAMPAIGN_STATUS,
  CAMPAIGN_TYPE,
  CHANNELS,
  ORDER_STATUS,
  campaigns,
  categories,
  channelShare,
  gmvTrend,
  goods,
  notices,
  orders,
  todos,
} from '../mock.js'

const { isDark, toggleDark } = useDarkMode()
const collapsed = ref(false)
const openGroups = reactive({ core: true, growth: true })
const activeModule = ref('dashboard')
const subView = ref('orders')
const keyword = ref('')
const channelFilter = ref('all')
const orderStatusFilter = ref('all')
const goodsScopeFilter = ref('all')
const orderPage = ref(1)
const orderPageSize = ref(10)
const orderSelection = ref([])
const shownWidgets = ref(['gmv', 'orders', 'members', 'trend'])
const maximized = ref('')
const selectedCategoryId = ref(categories[0]?.id ?? 1)
const inspected = ref(null)
const workspaceRef = ref(null)
const orderTableRef = ref(null)
const commandVisible = ref(false)
const campaignDialog = ref(false)
const goodsDialog = ref(false)
const loading = ref(false)
const loadError = ref(false)
const updatedAt = ref('12:00')
const doneTodoIds = ref([])
const forcedState = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('state') : null
let timer = null

const teamMembers = ['林', '顾', '周', '沈']
const ORDER_STATUS_MAP = Object.fromEntries(ORDER_STATUS.map((s) => [s.value, s]))
const CAMPAIGN_STATUS_MAP = Object.fromEntries(CAMPAIGN_STATUS.map((s) => [s.value, s]))
const widgetMenu = [{ command: 'hide', label: '隐藏挂件', icon: 'hide' }]

const MODULES = {
  dashboard: { label: '运营工作台', icon: 'dashboard' },
  orders: { label: '订单管理', icon: 'bill' },
  goods: { label: '商品与库存', icon: 'goods' },
  marketing: { label: '营销活动', icon: 'marketing' },
  categories: { label: '分类概览', icon: 'tags' },
}

const activeModuleMeta = computed(() => MODULES[activeModule.value] || MODULES.dashboard)

const orderStatusOptions = [
  { label: '全部', value: 'all' },
  ...ORDER_STATUS.map((s) => ({ label: s.label, value: s.value })),
]
const goodsScopeOptions = [
  { label: '全部商品', value: 'all' },
  { label: '在售', value: 'listed' },
  { label: '低库存预警', value: 'low' },
  { label: '已下架', value: 'off' },
]
const campaignTypeOptions = Object.entries(CAMPAIGN_TYPE).map(([value, label]) => ({ label, value }))

const orderColumns = [
  { prop: 'orderNo', label: '订单编号', width: 176 },
  { prop: 'buyer', label: '买家', minWidth: 112, slot: 'buyer' },
  { prop: 'channel', label: '成交渠道', width: 118 },
  { prop: 'amount', label: '金额', width: 108, slot: 'amount', align: 'right' },
  { prop: 'status', label: '状态', width: 92, slot: 'status' },
  { prop: 'createdAt', label: '下单时间', width: 162, slot: 'createdAt' },
]

function stableOrderTime(id) {
  const idx = Math.max(0, (Number(id) || 1) - 1)
  const day = Math.max(1, 6 - Math.floor(idx / 6))
  const hour = String(9 + (idx % 12)).padStart(2, '0')
  const min = String((idx * 17) % 60).padStart(2, '0')
  return `2026-09-0${day} ${hour}:${min}`
}

const goodsColumns = [
  { prop: 'id', label: '编码', width: 84 },
  { prop: 'name', label: '商品名称', minWidth: 210, slot: 'name' },
  { prop: 'category', label: '类目', width: 104 },
  { prop: 'price', label: '售价', width: 98, slot: 'price', align: 'right' },
  { prop: 'stock', label: '库存', width: 120, slot: 'stock' },
  { prop: 'listed', label: '状态', width: 84, slot: 'listed' },
]

const campaignForm = reactive({ name: '', type: 'full', start: '2026-10-01' })
const goodsForm = reactive({ name: '', price: '', stock: '30', spec: '' })

/* ── 派生指标与筛选 ── */
const hasFilter = computed(() => keyword.value.trim() !== '' || channelFilter.value !== 'all')
const pendingTodos = computed(() => todos.filter((t) => !doneTodoIds.value.includes(t.id)))
const lowStockGoods = computed(() => goods.filter((g) => g.stock <= 10))
const lowStockCount = computed(() => lowStockGoods.value.length)
const activeOrderCount = computed(() => orders.filter((o) => ['unpaid', 'paid'].includes(o.status)).length)
const runningCampaignCount = computed(() => campaigns.filter((c) => c.status === 'running').length)

const filteredOrders = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return orders.filter((row) => {
    const hitChannel = channelFilter.value === 'all' || row.channel === channelFilter.value
    const hitStatus = orderStatusFilter.value === 'all' || row.status === orderStatusFilter.value
    const hitQuery = !q || `${row.orderNo} ${row.buyer} ${row.channel}`.toLowerCase().includes(q)
    return hitChannel && hitStatus && hitQuery
  })
})

const displayedOrders = computed(() => {
  if (activeModule.value === 'dashboard') return filteredOrders.value.slice(0, 8)
  const start = (orderPage.value - 1) * orderPageSize.value
  return filteredOrders.value.slice(start, start + orderPageSize.value)
})

const filteredGoods = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return goods.filter((g) => {
    const hitQ = !q || `${g.id} ${g.name} ${g.spec} ${g.category}`.toLowerCase().includes(q)
    if (!hitQ) return false
    if (goodsScopeFilter.value === 'listed') return g.listed
    if (goodsScopeFilter.value === 'low') return g.stock <= 10
    if (goodsScopeFilter.value === 'off') return !g.listed
    return true
  })
})

const gmvWan = computed(() => {
  const extra = orders.filter((o) => o.status === 'shipped' || o.status === 'completed').reduce((s, o) => s + o.amount, 0)
  return ((1260000 + extra) / 10000).toFixed(1)
})
const validOrderCount = computed(() => 3213 + orders.filter((o) => o.status !== 'cancelled').length)
const activeMembers = 28617
const gmvBars = gmvTrend.series[0].data.map((v) => Math.round((v / 130) * 100))
const MEMBER_SPARK = [26400, 26820, 27100, 27480, 27920, 28260, 28617]
const memberSparkLine = MEMBER_SPARK.map(
  (v, i) => `${i ? 'L' : 'M'}${((i / (MEMBER_SPARK.length - 1)) * 100).toFixed(1)} ${(30 - ((v - 26000) / 2800) * 26).toFixed(1)}`,
).join(' ')
const memberSparkArea = `${memberSparkLine} L100 32 L0 32 Z`

const channelSplitLabel = computed(
  () => `渠道占比：${channelShare.pieData.map((d) => `${d.name} ${d.value}%`).join('，')}`,
)

const channelBreakdown = computed(() =>
  channelShare.pieData.map((item) => {
    const list = orders.filter((o) => o.channel === item.name && o.status !== 'cancelled')
    return {
      name: item.name,
      share: item.value,
      orders: list.length,
      gmv: list.reduce((sum, o) => sum + o.amount, 0),
    }
  }),
)

const flatCategories = computed(() => {
  const list = []
  for (const cat of categories) {
    list.push({ ...cat, isChild: false })
    for (const child of cat.children || []) {
      list.push({ ...child, isChild: true })
    }
  }
  return list
})

const currentCategory = computed(() => flatCategories.value.find((c) => c.id === selectedCategoryId.value) || flatCategories.value[0])

const categoryGoods = computed(() => {
  const target = categories.find((c) => c.id === selectedCategoryId.value)
  if (target) {
    const ids = new Set([target.id, ...(target.children || []).map((c) => c.id)])
    return goods.filter((g) => ids.has(g.categoryId))
  }
  return goods.filter((g) => g.categoryId === selectedCategoryId.value)
})

const currentViewOptions = computed(() => {
  if (activeModule.value === 'dashboard') {
    return [
      { label: '实时订单', value: 'orders' },
      { label: '待办与预警', value: 'board' },
      { label: '渠道洞察', value: 'channels' },
    ]
  }
  return []
})

const showOrderTable = computed(() => activeModule.value === 'orders' || (activeModule.value === 'dashboard' && subView.value === 'orders'))
const showOrderFilters = computed(() => showOrderTable.value)
const isFramedMain = computed(() => showOrderTable.value || activeModule.value === 'goods')

const opsBoardColumns = computed(() => [
  { key: 'todos', label: '紧急待办', icon: 'flag', tone: 'warning', count: pendingTodos.value.length },
  { key: 'stock', label: '库存预警', icon: 'alert', tone: 'danger', count: lowStockGoods.value.length },
  { key: 'notices', label: '平台公告', icon: 'bell', tone: 'neutral', count: notices.length },
])

const campaignBoardColumns = computed(() => [
  { key: 'running', label: '进行中', icon: 'marketing', tone: 'success', count: campaignsOf('running').length },
  { key: 'pending', label: '未开始', icon: 'clock', tone: 'warning', count: campaignsOf('pending').length },
  { key: 'ended', label: '已结束', icon: 'check', tone: 'neutral', count: campaignsOf('ended').length },
])

function campaignsOf(status) {
  const q = keyword.value.trim().toLowerCase()
  return campaigns.filter((c) => c.status === status && (!q || c.name.toLowerCase().includes(q)))
}

const workspaceState = computed(() => {
  if (forcedState) return forcedState
  if (loading.value) return 'loading'
  if (loadError.value) return 'error'
  return orders.length ? 'default' : 'empty'
})

const workspaceSummary = computed(() => {
  if (workspaceState.value !== 'default') return '汇总今日 GMV、订单履约与库存预警，一站式处理运营异常。'
  if (activeModule.value === 'orders') return `当前共有 ${orders.length} 笔样本订单，其中 ${activeOrderCount.value} 笔待支付或待发货。`
  if (activeModule.value === 'goods') return `在售商品 ${goods.filter((g) => g.listed).length} 款，${lowStockCount.value} 款低于安全库存线。`
  if (activeModule.value === 'marketing') return `${runningCampaignCount.value} 场活动进行中，点击卡片可在右侧快速调整状态。`
  if (activeModule.value === 'categories') return `共 ${categories.length} 个一级类目，右侧按子树实时聚合对应商品。`
  return `今日截至 ${updatedAt.value}，待处理订单 ${activeOrderCount.value} 笔，低库存预警 ${lowStockCount.value} 款，紧急待办 ${pendingTodos.value.length} 项。`
})

const inspectorHeader = computed(() => {
  if (!inspected.value) return { title: '', subtitle: '' }
  const { kind, data } = inspected.value
  if (kind === 'order') return { title: data.buyer, subtitle: data.orderNo }
  if (kind === 'good') return { title: data.name, subtitle: `${data.id} · ${data.category}` }
  if (kind === 'todo') return { title: '运营待办', subtitle: `${data.tag} · #${data.id}` }
  if (kind === 'campaign') return { title: data.name.trim(), subtitle: `ACT-${String(data.id).padStart(3, '0')}` }
  return { title: '平台公告', subtitle: data.time }
})

/* ── 图表配置 ── */
function readToken(name) {
  if (typeof window === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

const gmvChartOptions = computed(() => {
  void isDark.value
  return {
    type: 'line',
    smooth: true,
    labels: gmvTrend.labels,
    series: [
      { name: 'GMV（万元）', data: gmvTrend.series[0].data, color: readToken('--eb-ng-chart-1'), lineWidth: 1.75, showSymbol: false, area: true },
      { name: '退款额（万元）', data: gmvTrend.series[1].data, color: readToken('--eb-ng-chart-2'), lineWidth: 1.5, showSymbol: false },
    ],
    legend: { show: false },
    animation: { enabled: false },
    xAxis: { show: true, grid: { show: false } },
    yAxis: { min: 0, max: 140, ticks: 3, axisLine: { show: false }, grid: { show: true, style: 'dashed' } },
    padding: { top: 8, right: 20, bottom: 24, left: 32 },
    theme: {
      backgroundColor: 'transparent',
      textColor: readToken('--eb-ng-text-muted'),
      textColorSecondary: readToken('--eb-ng-text-muted'),
      gridColor: readToken('--eb-ng-chart-grid'),
    },
    ariaLabel: '近 7 日 GMV 与退款额走势',
  }
})

const channelChartOptions = computed(() => {
  void isDark.value
  return {
    type: 'doughnut',
    innerRadius: 0.58,
    pieData: channelShare.pieData,
    animation: { enabled: false },
    legend: { show: true, position: 'bottom' },
    theme: {
      backgroundColor: 'transparent',
      textColor: readToken('--eb-ng-text-secondary'),
      colors: [
        readToken('--eb-ng-chart-1') || '#6d62e4',
        readToken('--eb-ng-success') || '#179c64',
        readToken('--eb-ng-chart-2') || '#e58a3c',
        readToken('--eb-ng-border-strong') || '#9ca3af',
      ],
    },
    ariaLabel: '销售渠道占比环形图',
  }
})

/* ── 交互动作 ── */
function switchModule(mod) {
  activeModule.value = mod
  if (mod === 'dashboard') subView.value = 'orders'
  orderPage.value = 1
  clearSelection()
  closeInspector()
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
  channelFilter.value = 'all'
  orderStatusFilter.value = 'all'
  goodsScopeFilter.value = 'all'
}

function filterByChannel(name) {
  channelFilter.value = name
  subView.value = 'orders'
  EbMessage.info(`已筛选「${name}」订单`)
}

function onOrderPageChange({ page, pageSize }) {
  if (page !== undefined) orderPage.value = page
  if (pageSize !== undefined) orderPageSize.value = pageSize
}

function clearSelection() {
  orderTableRef.value?.clearSelection()
  orderSelection.value = []
}

function openInspector(payload) {
  inspected.value = payload
  workspaceRef.value?.openInspector()
}

function closeInspector() {
  inspected.value = null
}

function inspectOrder(row) {
  openInspector({ kind: 'order', data: row })
}

function inspectGood(row) {
  openInspector({ kind: 'good', data: row })
}

function inspectTodo(item) {
  openInspector({ kind: 'todo', data: item })
}

function inspectCampaign(item) {
  openInspector({ kind: 'campaign', data: item })
}

function inspectNotice(item) {
  openInspector({ kind: 'notice', data: item })
}

function orderTimeline(order) {
  const placed = { title: '买家下单并生成单据', note: `${stableOrderTime(order.id)} · ${order.channel}`, state: 'done' }
  if (order.status === 'cancelled') {
    return [placed, { title: '订单已取消', note: '系统释放预占库存', state: 'alert' }]
  }
  if (order.status === 'unpaid') {
    return [placed, { title: '等待买家支付', note: '30 分钟未支付自动关闭', state: 'current' }, { title: '仓库拣货发货', note: '支付后触发', state: 'wait' }]
  }
  if (order.status === 'paid') {
    return [placed, { title: '买家已完成支付', note: '待仓库打单发货', state: 'current' }, { title: '确认签收', note: '发货后流转', state: 'wait' }]
  }
  if (order.status === 'shipped') {
    return [placed, { title: '华东仓已发出', note: '干线运输中', state: 'current' }, { title: '确认签收', note: '预计明日送达', state: 'wait' }]
  }
  return [placed, { title: '仓库已发出', note: '物流已签收', state: 'done' }, { title: '订单已完成', note: '资金已结算', state: 'done' }]
}

function shipInspectedOrder() {
  if (inspected.value?.kind !== 'order') return
  inspected.value.data.status = 'shipped'
  EbMessage.success(`订单 ${inspected.value.data.orderNo} 已标记发货`)
}

function completeInspectedOrder() {
  if (inspected.value?.kind !== 'order') return
  inspected.value.data.status = 'completed'
  EbMessage.success(`订单 ${inspected.value.data.orderNo} 已确认签收`)
}

function cancelInspectedOrder() {
  if (inspected.value?.kind !== 'order') return
  inspected.value.data.status = 'cancelled'
  EbMessage.warning(`订单 ${inspected.value.data.orderNo} 已取消`)
}

function batchShipOrders() {
  const targets = orderSelection.value.filter((row) => row.status === 'paid')
  if (!targets.length) {
    EbMessage.info('选中订单中没有「已支付待发货」记录')
    return
  }
  targets.forEach((row) => { row.status = 'shipped' })
  EbMessage.success(`已为 ${targets.length} 笔订单批量发货`)
  clearSelection()
}

function toggleGoodListing() {
  if (inspected.value?.kind !== 'good') return
  inspected.value.data.listed = !inspected.value.data.listed
  EbMessage.success(inspected.value.data.listed ? '商品已上架' : '商品已下架')
}

function restockGood() {
  if (inspected.value?.kind !== 'good') return
  inspected.value.data.stock += 20
  EbMessage.success(`${inspected.value.data.name} 已补货 20 件`)
}

function completeTodo() {
  if (inspected.value?.kind !== 'todo') return
  doneTodoIds.value = [...doneTodoIds.value, inspected.value.data.id]
  EbMessage.success('待办已标记完成')
  closeInspector()
}

function startCampaign() {
  if (inspected.value?.kind !== 'campaign') return
  inspected.value.data.status = 'running'
  inspected.value.data.progress = 12
  EbMessage.success('活动已上线运行')
}

function endCampaign() {
  if (inspected.value?.kind !== 'campaign') return
  inspected.value.data.status = 'ended'
  inspected.value.data.progress = 100
  EbMessage.warning('活动已提前结束')
}

function openPrimaryAction() {
  if (activeModule.value === 'goods') goodsDialog.value = true
  else campaignDialog.value = true
}

function submitCampaign() {
  if (!campaignForm.name.trim()) return
  const nextId = Math.max(0, ...campaigns.map((c) => c.id)) + 1
  campaigns.unshift({
    id: nextId,
    name: campaignForm.name.trim(),
    type: campaignForm.type,
    start: campaignForm.start || '2026-10-01',
    end: '2026-10-15',
    progress: 0,
    status: 'pending',
  })
  campaignDialog.value = false
  campaignForm.name = ''
  activeModule.value = 'marketing'
  EbMessage.success('营销活动已创建')
}

function submitGood() {
  if (!goodsForm.name.trim() || !Number(goodsForm.price)) return
  const nextNo = 101 + goods.length
  goods.unshift({
    id: `G-${nextNo}`,
    name: goodsForm.name.trim(),
    spec: goodsForm.spec.trim() || '标准规格',
    categoryId: 11,
    category: '四件套',
    price: Number(goodsForm.price),
    stock: Number(goodsForm.stock || 0),
    listed: true,
  })
  goodsDialog.value = false
  goodsForm.name = ''
  goodsForm.price = ''
  goodsForm.spec = ''
  EbMessage.success('新商品已上架')
}

function exportOrdersCsv() {
  if (typeof document === 'undefined') return
  const header = '订单编号,买家,渠道,金额,状态,下单时间'
  const lines = filteredOrders.value.map((r) => [r.orderNo, r.buyer, r.channel, r.amount, ORDER_STATUS_MAP[r.status]?.label || r.status, r.createdAt].join(','))
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'yunmian-orders.csv'
  link.click()
  URL.revokeObjectURL(url)
  EbMessage.success(`已导出 ${filteredOrders.value.length} 笔订单`)
}

function refresh() {
  loadError.value = false
  loading.value = true
  clearTimeout(timer)
  timer = setTimeout(() => {
    loading.value = false
    const now = new Date()
    updatedAt.value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    EbMessage.success('经营数据已同步')
  }, 260)
}

function simulateError() {
  loadError.value = !loadError.value
  if (loadError.value) closeInspector()
}

function runViewCommand(cmd) {
  if (cmd === 'refresh') refresh()
  else if (cmd === 'density') {
    const compact = document.documentElement.dataset.ebDensity !== 'compact'
    setDensity(compact ? 'compact' : 'default')
  } else if (cmd === 'stack') {
    setStacked(!isStacked())
  } else if (cmd === 'theme') {
    toggleDark()
  } else if (cmd === 'export') {
    exportOrdersCsv()
  }
}

const commands = computed(() => [
  { id: 'mod-dashboard', label: '切换到运营工作台', group: '视图切换', icon: 'dashboard', action: () => switchModule('dashboard') },
  { id: 'mod-orders', label: '切换到订单管理', group: '视图切换', icon: 'bill', action: () => switchModule('orders') },
  { id: 'mod-goods', label: '切换到商品与库存', group: '视图切换', icon: 'goods', action: () => switchModule('goods') },
  { id: 'mod-marketing', label: '切换到营销活动', group: '视图切换', icon: 'marketing', action: () => switchModule('marketing') },
  { id: 'mod-categories', label: '切换到分类概览', group: '视图切换', icon: 'tags', action: () => switchModule('categories') },
  { id: 'act-camp', label: '新建营销活动', group: '快捷操作', icon: 'plus', action: () => { campaignDialog.value = true } },
  { id: 'act-good', label: '新建商品', group: '快捷操作', icon: 'goods', action: () => { goodsDialog.value = true } },
  { id: 'act-export', label: '导出当前订单 CSV', group: '快捷操作', icon: 'download', action: exportOrdersCsv },
  ...orders.slice(0, 6).map((o) => ({
    id: `ord-${o.orderNo}`,
    label: `${o.orderNo} · ${o.buyer}（¥${o.amount}）`,
    group: '最近订单',
    icon: 'bill',
    action: () => {
      activeModule.value = 'dashboard'
      subView.value = 'orders'
      inspectOrder(o)
    },
  })),
])

onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.ngd-aside {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.ngd-aside .eb-avatar.eb-avatar.ngd-aside__avatar {
  color: color-mix(in srgb, var(--eb-ng-primary) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-primary) 20%, var(--eb-ng-surface));
  font-weight: 600;
}

.ngd-aside .eb-avatar.eb-avatar.ngd-aside__avatar:nth-child(4n + 2) {
  color: color-mix(in srgb, var(--eb-ng-warning) 72%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-warning) 22%, var(--eb-ng-surface));
}

.ngd-aside .eb-avatar.eb-avatar.ngd-aside__avatar:nth-child(4n + 3) {
  color: color-mix(in srgb, var(--eb-ng-success) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-success) 20%, var(--eb-ng-surface));
}

.ngd-aside .eb-avatar.eb-avatar.ngd-aside__avatar:nth-child(4n) {
  color: var(--eb-ng-text-secondary);
  background: var(--eb-ng-surface-active);
}

.ngd-aside
  .eb-avatar-group.eb-avatar-group
  .eb-avatar.eb-avatar.ngd-aside__avatar
  + .eb-avatar.eb-avatar.ngd-aside__avatar {
  margin-left: -4px;
  box-shadow: 0 0 0 2px var(--eb-ng-page);
}

.ngd-aside__stamp {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
  font-variant-numeric: tabular-nums;
}

.eb-avatar.eb-avatar.ngd-account-avatar {
  color: color-mix(in srgb, var(--eb-ng-primary) 70%, var(--eb-ng-text));
  background: color-mix(in srgb, var(--eb-ng-primary) 20%, var(--eb-ng-surface));
  font-weight: 600;
}

/* ── 挂件内部瓷片 ── */
.ngd-tile {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.ngd-tile__text {
  display: flex;
  flex-direction: column;
}

.ngd-tile__visual {
  flex: 1;
  min-height: 24px;
  display: flex;
  align-items: flex-end;
  margin-top: 6px;
}

.ngd-tile__visual--split {
  flex-direction: column;
  justify-content: center;
  gap: 10px;
}

.ngd-legend {
  display: none;
}

.ngd-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
}

.ngd-legend__item b {
  color: var(--eb-ng-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ngd-legend__item i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.ngd-split {
  width: 100%;
  height: 12px;
  display: flex;
  gap: 2px;
  overflow: hidden;
  border-radius: var(--eb-ng-radius-small);
}

.ngd-split i {
  flex: 0 1 0;
  min-width: 0;
  border-radius: 2px;
}

.is-tone-0 {
  background: var(--eb-ng-chart-1);
}

.is-tone-1 {
  background: var(--eb-ng-success);
}

.is-tone-2 {
  background: var(--eb-ng-chart-2);
}

.is-tone-3 {
  background: var(--eb-ng-border-strong);
}

.ngd-bars {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  gap: 4px;
  padding-bottom: 1px;
  border-bottom: 1px solid var(--eb-ng-chart-track);
}

.ngd-bars i {
  flex: 1;
  min-width: 0;
  min-height: 4px;
  background: var(--eb-ng-chart-track);
  border-radius: 2px 2px 0 0;
}

.ngd-bars i.is-hot {
  background: var(--eb-ng-chart-1);
}

.ngd-spark {
  width: 100%;
  height: 100%;
}

.ngd-spark__line {
  fill: none;
  stroke: var(--eb-ng-chart-2);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}

.ngd-spark__area {
  fill: color-mix(in srgb, var(--eb-ng-chart-2) 14%, transparent);
}

.ngd-chart {
  flex: 1;
  min-height: 0;
}

.eb-ng-workspace__widgets.is-expanded .ngd-tile {
  flex-direction: row;
  align-items: center;
  gap: 8%;
}

.eb-ng-workspace__widgets.is-expanded .ngd-tile__text {
  flex: 0 0 auto;
}

.eb-ng-workspace__widgets.is-expanded .ngd-tile__visual {
  height: 150px;
  margin-top: 0;
}

.eb-ng-workspace__widgets.is-expanded .ngd-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
}

/* ── 筛选、表格与渠道面板 ── */
.ngd-choice-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ngd-filter {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ngd-filter__clear {
  align-self: flex-start;
  color: var(--eb-ng-text-secondary);
}

.ngd-action-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--eb-ng-primary);
}

.ngd-result-count {
  margin-left: auto;
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
  font-variant-numeric: tabular-nums;
}

.ngd-table {
  width: 100%;
}

.ngd-buyer {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.ngd-buyer__mark {
  width: 24px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  border-radius: 6px;
  background: var(--eb-ng-surface-subtle);
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
  font-weight: 600;
}

.ngd-money {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ngd-good-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ngd-good-cell strong {
  color: var(--eb-ng-text);
  font-weight: 550;
}

.ngd-good-cell small {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-micro);
}

.ngd-filter-empty {
  padding: 56px 24px;
}

.ngd-channels,
.ngd-categories {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 16px;
}

.ngd-categories {
  grid-template-columns: 248px minmax(0, 1fr);
}

.ngd-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 18px;
  background: var(--eb-ng-surface);
  border: 1px solid var(--eb-ng-border);
  border-radius: var(--eb-ng-radius-panel);
  box-shadow: var(--eb-ng-shadow-card);
}

.ngd-panel--flush {
  padding: 0;
  overflow: hidden;
}

.ngd-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.ngd-panel__head--padded {
  margin-bottom: 0;
  padding: 16px 18px 12px;
}

.ngd-panel__title {
  margin: 0;
  color: var(--eb-ng-text);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}

.ngd-panel__sub {
  margin: 3px 0 0;
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
}

.ngd-panel__chart {
  height: 276px;
}

.ngd-channel-list,
.ngd-cat-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ngd-channel-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
  background: var(--eb-ng-surface-subtle);
  border: 0;
  border-radius: var(--eb-ng-radius-control);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: background-color var(--eb-ng-duration-fast) var(--eb-ng-ease);
}

.ngd-channel-btn:hover {
  background: var(--eb-ng-surface-hover);
}

.ngd-channel-btn__name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--eb-ng-text);
  font-size: var(--eb-ng-font-body);
}

.ngd-channel-btn__name small {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
}

.ngd-channel-btn__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.ngd-channel-btn__stat {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  font-variant-numeric: tabular-nums;
}

.ngd-channel-btn__stat b {
  color: var(--eb-ng-text);
  font-size: var(--eb-ng-font-body);
  font-weight: 600;
}

.ngd-channel-btn__stat small {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-micro);
}

.ngd-cat-btn {
  width: 100%;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  color: var(--eb-ng-text-secondary);
  background: transparent;
  border: 0;
  border-radius: var(--eb-ng-radius-control);
  cursor: pointer;
  font-family: inherit;
  font-size: var(--eb-ng-font-body);
  font-weight: 500;
  transition:
    background-color var(--eb-ng-duration-fast) var(--eb-ng-ease),
    color var(--eb-ng-duration-fast) var(--eb-ng-ease);
}

.ngd-cat-btn.is-child {
  padding-left: 24px;
  font-weight: 450;
}

.ngd-cat-btn:hover {
  color: var(--eb-ng-text);
  background: var(--eb-ng-surface-hover);
}

.ngd-cat-btn.is-active {
  color: var(--eb-ng-text);
  background: var(--eb-ng-surface-active);
  font-weight: 600;
}

.ngd-cat-btn__count {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-micro);
  font-variant-numeric: tabular-nums;
}

/* ── Inspector 详情 ── */
.ngd-detail {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.ngd-detail__lead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ngd-detail__amount {
  color: var(--eb-ng-text);
  font-size: 20px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.ngd-detail__time,
.ngd-detail__note {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
}

.ngd-detail__copy {
  margin: 0;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-body);
  line-height: 1.65;
}

.ngd-detail__meta {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 10px 12px;
  margin: 0;
  font-size: var(--eb-ng-font-body);
}

.ngd-detail__meta dt {
  color: var(--eb-ng-text-muted);
}

.ngd-detail__meta dd {
  margin: 0;
  color: var(--eb-ng-text);
  font-weight: 500;
}

.ngd-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  color: var(--eb-ng-danger);
  background: color-mix(in srgb, var(--eb-ng-danger) 10%, var(--eb-ng-surface));
  border-radius: var(--eb-ng-radius-control);
  font-size: var(--eb-ng-font-small);
  line-height: 1.5;
}

.ngd-detail__section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ngd-detail__heading {
  margin: 0;
  color: var(--eb-ng-text);
  font-size: var(--eb-ng-font-body);
  font-weight: 600;
}

.ngd-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0 0 0 16px;
  list-style: none;
  border-left: 1px solid var(--eb-ng-border);
}

.ngd-timeline li {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ngd-timeline li::before {
  content: '';
  position: absolute;
  left: -20px;
  top: 6px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--eb-ng-border-strong);
}

.ngd-timeline li.is-done::before {
  background: var(--eb-ng-success);
}

.ngd-timeline li.is-current::before {
  background: var(--eb-ng-primary);
}

.ngd-timeline li.is-alert::before {
  background: var(--eb-ng-danger);
}

.ngd-timeline strong {
  color: var(--eb-ng-text);
  font-size: var(--eb-ng-font-body);
  font-weight: 550;
}

.ngd-timeline small {
  color: var(--eb-ng-text-muted);
  font-size: var(--eb-ng-font-small);
}

/* ── 弹窗表单 ── */
.ngd-dialog-note {
  margin: 0 0 16px;
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-body);
}

.ngd-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ngd-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ngd-field label {
  color: var(--eb-ng-text-secondary);
  font-size: var(--eb-ng-font-small);
  font-weight: 500;
}

.ngd-field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 900px) {
  .ngd-channels,
  .ngd-categories {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
