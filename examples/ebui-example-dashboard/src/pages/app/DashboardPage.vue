<template>
  <!-- recipe: workspace-board -->
  <!-- primary-audit: 顶栏新建主操作、勾选后批量发货、Inspector 履约推进与整体空态新建分属互斥上下文，同一屏最多 1–2 个 -->
  <eb-app-shell
    title="云眠数科"
    subtitle="运营中台"
    logo-text="云"
    :active-menu="activeModule"
    :active-title="activeModuleMeta.label"
    :breadcrumb-items="[{ label: '云眠数科' }, { label: '运营中台' }]"
    :collapsed="collapsed"
    :is-dark="isDark"
    search-placeholder="搜索订单号、买家或功能"
    @update:collapsed="collapsed = $event"
    @search="commandVisible = true"
  >
    <template #menu>
      <eb-menu-item-group title="核心经营">
        <eb-menu-item index="dashboard" @click="switchModule('dashboard')">
          <eb-icon name="dashboard" :size="16" /><span>运营工作台</span>
        </eb-menu-item>
        <eb-menu-item index="orders" @click="switchModule('orders')">
          <eb-icon name="bill" :size="16" /><span>订单管理</span>
          <span class="nav-count">{{ activeOrderCount }}</span>
        </eb-menu-item>
        <eb-menu-item index="goods" @click="switchModule('goods')">
          <eb-icon name="goods" :size="16" /><span>商品与库存</span>
          <span v-if="lowStockCount" class="nav-count">{{ lowStockCount }}</span>
        </eb-menu-item>
      </eb-menu-item-group>

      <eb-menu-item-group title="增长与类目">
        <eb-menu-item index="marketing" @click="switchModule('marketing')">
          <eb-icon name="marketing" :size="16" /><span>营销活动</span>
          <span class="nav-count">{{ runningCampaignCount }}</span>
        </eb-menu-item>
        <eb-menu-item index="categories" @click="switchModule('categories')">
          <eb-icon name="tags" :size="16" /><span>分类概览</span>
          <span class="nav-count">{{ categories.length }}</span>
        </eb-menu-item>
      </eb-menu-item-group>
    </template>

    <template #sidebar-utility>
      <eb-button text class="side-action" @click="guideVisible = true">
        <eb-icon name="question-circle" :size="16" /><span>操作指南</span>
      </eb-button>
      <eb-button text class="side-action" @click="refresh">
        <eb-icon name="refresh-right" :size="16" /><span>刷新数据</span>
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
      <eb-button text @click="exportOrdersCsv">
        <eb-icon name="download" :size="14" /><span>导出 CSV</span>
      </eb-button>
    </template>

    <template #topbar-primary>
      <eb-button type="primary" @click="openPrimaryAction">
        <eb-icon name="plus" :size="14" />{{ activeModuleMeta.primaryLabel }}
      </eb-button>
    </template>

    <eb-data-workspace
      ref="workspaceRef"
      v-model:inspector-open="inspectorOpen"
      :title="activeModuleMeta.label"
      :description="workspaceSummary"
      :state="workspaceState"
      :framed="isMainFramed"
      :selection-count="orderSelection.length"
      :inspector-title="inspectorHeader.title"
      :inspector-subtitle="inspectorHeader.subtitle"
      @retry="refresh"
      @clear-selection="clearSelection"
      @inspector-close="closeInspector"
    >
      <template #aside>
        <span class="updated-stamp">更新于 {{ updatedAt }}</span>
      </template>

      <!-- 4 个普通等高 KPI：一行排满，只放数值与业务口径趋势 -->
      <template v-if="activeModule === 'dashboard' && workspaceState === 'default'" #widgets>
        <eb-widget title="订单成交额" icon="income" class="kpi-card">
          <div class="kpi-value">¥{{ gmvWan }}<span class="kpi-unit">万</span></div>
          <p class="kpi-trend">较昨日同期 +12.6%</p>
        </eb-widget>
        <eb-widget title="有效订单" icon="bill" class="kpi-card">
          <div class="kpi-value">{{ validOrderCount }}<span class="kpi-unit">单</span></div>
          <p class="kpi-trend">待付款 {{ countOrderStatus('unpaid') }} · 待发货 {{ countOrderStatus('paid') }}</p>
        </eb-widget>
        <eb-widget title="客单价" icon="wallet" class="kpi-card">
          <div class="kpi-value">¥{{ avgOrderAmount }}<span class="kpi-unit">/ 单</span></div>
          <p class="kpi-trend">覆盖 {{ activeChannelCount }} 个销售渠道</p>
        </eb-widget>
        <eb-widget title="库存预警" icon="goods" class="kpi-card">
          <div class="kpi-value">{{ lowStockCount }}<span class="kpi-unit">款</span></div>
          <p class="kpi-trend">安全库存线为 10 件</p>
        </eb-widget>
      </template>

      <!-- 订单管理模块：视图切换只承担表格 / 看板分支 -->
      <template v-if="workspaceState === 'default' && activeModule === 'orders'" #views>
        <eb-segmented v-model="viewMode" :options="orderViewOptions" aria-label="切换表格与看板视图" />
      </template>

      <!-- 非总览模块的工具筛选条：一组状态筛选 + 关键词搜索 -->
      <template v-if="workspaceState === 'default' && activeModule !== 'dashboard'" #filters>
        <eb-segmented
          v-if="activeModule === 'orders'"
          v-model="orderStatusFilter"
          :options="orderStatusOptions"
          size="small"
          aria-label="按订单状态筛选"
        />
        <eb-segmented
          v-else-if="activeModule === 'goods'"
          v-model="goodsScopeFilter"
          :options="goodsScopeOptions"
          size="small"
          aria-label="按库存与上架状态筛选"
        />
        <eb-select
          v-else-if="activeModule === 'categories'"
          v-model="selectedCategoryId"
          :options="categorySelectOptions"
          size="small"
          class="filter-category"
          aria-label="选择商品类目"
        />
        <eb-input
          v-model="keyword"
          size="small"
          class="filter-keyword"
          :placeholder="activeModule === 'goods' || activeModule === 'categories' ? '商品名称或编码' : '订单号或买家'"
          prefix-icon="search"
          aria-label="关键词搜索"
        />
        <eb-button v-if="hasFilter" text size="small" @click="clearFilter">清空筛选</eb-button>
        <span class="result-count">{{ filterResultText }}</span>
      </template>

      <!-- 勾选后浮现的批量操作 -->
      <template #selection-actions>
        <eb-button size="small" type="primary" @click="batchShipOrders">批量发货</eb-button>
        <eb-button size="small" @click="clearSelection">取消选择</eb-button>
      </template>

      <!-- 1. 运营工作台总览：主区顶部 2:1 图表卡 + 订单明细 -->
      <div v-if="activeModule === 'dashboard'" class="overview-body">
        <div class="chart-grid">
          <eb-card
            title="近 7 日成交额与目标"
            description="按日汇总有效订单（万元），虚线为成交目标"
            :hoverable="false"
          >
            <eb-chart :options="gmvChartOptions" height="200px" />
          </eb-card>
          <eb-card
            title="渠道成交占比"
            description="各销售渠道有效成交额占比"
            :hoverable="false"
          >
            <eb-chart :options="channelChartOptions" height="200px" />
          </eb-card>
        </div>

        <div class="list-toolbar">
          <eb-segmented v-model="viewMode" :options="orderViewOptions" aria-label="切换订单表格与看板" />
          <div class="list-toolbar-right">
            <eb-input
              v-model="keyword"
              size="small"
              class="filter-keyword"
              placeholder="搜索订单号或买家"
              prefix-icon="search"
              aria-label="搜索订单"
            />
            <eb-select
              v-model="orderStatusFilter"
              :options="orderStatusOptions"
              size="small"
              class="filter-select"
              aria-label="按订单状态筛选"
            />
            <eb-button v-if="hasFilter" text size="small" @click="clearFilter">清空筛选</eb-button>
          </div>
        </div>

        <eb-data-table
          v-if="viewMode === 'table' && displayedOrders.length"
          ref="orderTableRef"
          :data="filteredOrders"
          :columns="orderColumns"
          :total="0"
          :show-pagination="false"
          :show-total="false"
          :selectable="true"
          :operations-width="64"
          :operations-fixed="false"
          :table-attrs="{ highlightCurrentRow: true, stripe: false }"
          @row-click="inspectOrder"
          @selection-change="orderSelection = $event"
        >
          <template #buyer="{ row }">
            <span class="buyer-cell"><span class="buyer-mark">{{ row.buyer.slice(0, 1) }}</span>{{ row.buyer }}</span>
          </template>
          <template #amount="{ row }">
            <span class="money">¥{{ row.amount.toLocaleString('zh-CN') }}</span>
          </template>
          <template #status="{ row }">
            <eb-tag :type="ORDER_STATUS_MAP[row.status]?.type || 'info'" effect="light">
              {{ ORDER_STATUS_MAP[row.status]?.label || row.status }}
            </eb-tag>
          </template>
          <template #createdAt="{ row }">
            <span class="time-text">{{ row.createdAt || stableOrderTime(row.id) }}</span>
          </template>
          <template #operations="{ row }">
            <eb-button link size="small" @click.stop="inspectOrder(row)">详情</eb-button>
          </template>
        </eb-data-table>

        <eb-board v-else-if="viewMode === 'board' && filteredOrders.length" :columns="orderBoardColumns" :column-action="false">
          <template #default="{ column }">
            <eb-board-card
              v-for="item in ordersOfStatus(column.key)"
              :key="`ord-${item.id}`"
              :id="item.orderNo"
              :title="item.buyer"
              :aside="`¥${item.amount.toLocaleString('zh-CN')}`"
              :parent="`${item.channel} · ${ORDER_STATUS_MAP[item.status]?.label || item.status}`"
              :selected="inspected?.kind === 'order' && inspected.data.id === item.id"
              @click="inspectOrder(item)"
            />
            <div v-if="!ordersOfStatus(column.key).length" class="board-empty">暂无该状态订单</div>
          </template>
        </eb-board>

        <eb-empty-state
          v-else
          class="filter-empty"
          icon="search"
          title="没有匹配的订单"
          description="调整状态筛选或更换关键词后再试。"
        >
          <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
        </eb-empty-state>
      </div>

      <!-- 2. 订单管理 -->
      <template v-else-if="activeModule === 'orders'">
        <eb-data-table
          v-if="viewMode === 'table' && displayedOrders.length"
          ref="orderTableRef"
          :data="displayedOrders"
          :columns="orderColumns"
          :total="filteredOrders.length"
          :page="orderPage"
          :page-size="orderPageSize"
          :show-pagination="true"
          :show-total="false"
          :selectable="true"
          :operations-width="64"
          :operations-fixed="false"
          :table-attrs="{ highlightCurrentRow: true, stripe: false }"
          @page-change="onOrderPageChange"
          @row-click="inspectOrder"
          @selection-change="orderSelection = $event"
        >
          <template #buyer="{ row }">
            <span class="buyer-cell"><span class="buyer-mark">{{ row.buyer.slice(0, 1) }}</span>{{ row.buyer }}</span>
          </template>
          <template #amount="{ row }">
            <span class="money">¥{{ row.amount.toLocaleString('zh-CN') }}</span>
          </template>
          <template #status="{ row }">
            <eb-tag :type="ORDER_STATUS_MAP[row.status]?.type || 'info'" effect="light">
              {{ ORDER_STATUS_MAP[row.status]?.label || row.status }}
            </eb-tag>
          </template>
          <template #createdAt="{ row }">
            <span class="time-text">{{ row.createdAt || stableOrderTime(row.id) }}</span>
          </template>
          <template #operations="{ row }">
            <eb-button link size="small" @click.stop="inspectOrder(row)">详情</eb-button>
          </template>
        </eb-data-table>

        <eb-board v-else-if="viewMode === 'board' && filteredOrders.length" :columns="orderBoardColumns" :column-action="false">
          <template #default="{ column }">
            <eb-board-card
              v-for="item in ordersOfStatus(column.key)"
              :key="`ord-${item.id}`"
              :id="item.orderNo"
              :title="item.buyer"
              :aside="`¥${item.amount.toLocaleString('zh-CN')}`"
              :parent="`${item.channel} · ${ORDER_STATUS_MAP[item.status]?.label || item.status}`"
              :selected="inspected?.kind === 'order' && inspected.data.id === item.id"
              @click="inspectOrder(item)"
            />
            <div v-if="!ordersOfStatus(column.key).length" class="board-empty">暂无该状态订单</div>
          </template>
        </eb-board>

        <eb-empty-state
          v-else
          class="filter-empty"
          icon="search"
          title="没有匹配的订单"
          description="调整状态筛选、渠道或关键词后再试。"
        >
          <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 3. 商品与库存 -->
      <template v-else-if="activeModule === 'goods'">
        <eb-data-table
          v-if="filteredGoods.length"
          :data="filteredGoods"
          :columns="goodsColumns"
          :total="0"
          :show-total="false"
          :show-pagination="false"
          :table-attrs="{ highlightCurrentRow: true, stripe: false }"
          @row-click="inspectGood"
        >
          <template #name="{ row }">
            <div class="good-cell">
              <strong>{{ row.name }}</strong>
              <small>{{ row.spec }}</small>
            </div>
          </template>
          <template #price="{ row }">
            <span class="money">¥{{ row.price.toLocaleString('zh-CN') }}</span>
          </template>
          <template #stock="{ row }">
            <eb-tag v-if="row.stock <= 10" type="warning" effect="light">{{ row.stock }} 件 · 偏低</eb-tag>
            <span v-else>{{ row.stock }} 件</span>
          </template>
          <template #listed="{ row }">
            <eb-tag v-if="!row.listed" type="info" effect="light">已下架</eb-tag>
            <span v-else>在售</span>
          </template>
          <template #operations="{ row }">
            <eb-button link size="small" @click.stop="inspectGood(row)">管理</eb-button>
          </template>
        </eb-data-table>
        <eb-empty-state v-else class="filter-empty" icon="goods" title="没有符合条件的商品" description="清空筛选或新建商品后再查看。">
          <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 4. 营销活动看板 -->
      <eb-board v-else-if="activeModule === 'marketing'" :columns="campaignBoardColumns" :column-action="false">
        <template #default="{ column }">
          <eb-board-card
            v-for="camp in campaignsOf(column.key)"
            :key="camp.id"
            :id="`ACT-${String(camp.id).padStart(3, '0')}`"
            :title="camp.name.trim()"
            :aside="`${camp.progress}%`"
            :parent="`${CAMPAIGN_TYPE[camp.type] || '活动'} · ${camp.start} 至 ${camp.end}`"
            :selected="inspected?.kind === 'campaign' && inspected.data.id === camp.id"
            @click="inspectCampaign(camp)"
          />
          <div v-if="!campaignsOf(column.key).length" class="board-empty">暂无{{ column.label }}活动</div>
        </template>
      </eb-board>

      <!-- 5. 分类概览：类目选择 + 主区单层表格 -->
      <eb-data-table
        v-else-if="activeModule === 'categories' && categoryGoods.length"
        :data="categoryGoods"
        :columns="goodsColumns"
        :total="0"
        :show-total="false"
        :show-pagination="false"
        :table-attrs="{ highlightCurrentRow: true, stripe: false }"
        @row-click="inspectGood"
      >
        <template #name="{ row }">
          <div class="good-cell">
            <strong>{{ row.name }}</strong>
            <small>{{ row.spec }}</small>
          </div>
        </template>
        <template #price="{ row }">
          <span class="money">¥{{ row.price.toLocaleString('zh-CN') }}</span>
        </template>
        <template #stock="{ row }">
          <eb-tag v-if="row.stock <= 10" type="warning" effect="light">{{ row.stock }} 件 · 偏低</eb-tag>
          <span v-else>{{ row.stock }} 件</span>
        </template>
        <template #listed="{ row }">
          <eb-tag v-if="!row.listed" type="info" effect="light">已下架</eb-tag>
          <span v-else>在售</span>
        </template>
        <template #operations="{ row }">
          <eb-button link size="small" @click.stop="inspectGood(row)">详情</eb-button>
        </template>
      </eb-data-table>

      <eb-empty-state
        v-else-if="activeModule === 'categories'"
        class="filter-empty"
        icon="goods"
        title="该类目下暂无匹配商品"
        description="切换其他类目或清空筛选条件。"
      >
        <template #actions><eb-button @click="clearFilter">清空筛选</eb-button></template>
      </eb-empty-state>

      <!-- 整体空态 -->
      <template #empty>
        <eb-empty-state icon="inbox" title="暂无经营数据" description="同步订单与商品数据后展示经营态势。">
          <template #actions><eb-button type="primary" @click="refresh">重新同步</eb-button></template>
        </eb-empty-state>
      </template>

      <!-- 右侧停靠上下文面板 -->
      <template #inspector>
        <div v-if="inspected?.kind === 'order'" class="detail">
          <div class="detail-lead">
            <eb-tag :type="ORDER_STATUS_MAP[inspected.data.status]?.type || 'info'" effect="light">
              {{ ORDER_STATUS_MAP[inspected.data.status]?.label }}
            </eb-tag>
            <span class="detail-amount">¥{{ inspected.data.amount.toLocaleString('zh-CN') }}</span>
          </div>
          <dl class="detail-meta">
            <dt>买家</dt><dd>{{ inspected.data.buyer }}</dd>
            <dt>成交渠道</dt><dd>{{ inspected.data.channel }}</dd>
            <dt>下单时间</dt><dd>{{ inspected.data.createdAt || stableOrderTime(inspected.data.id) }}</dd>
            <dt>履约仓</dt><dd>华东中心仓</dd>
          </dl>
          <section class="detail-section">
            <h3 class="detail-heading">履约进度</h3>
            <ol class="timeline">
              <li v-for="step in orderTimeline(inspected.data)" :key="step.title" :class="`is-${step.state}`">
                <strong>{{ step.title }}</strong>
                <small>{{ step.note }}</small>
              </li>
            </ol>
          </section>
        </div>

        <div v-else-if="inspected?.kind === 'good'" class="detail">
          <div class="detail-lead">
            <eb-tag :type="inspected.data.listed ? 'primary' : 'info'" effect="light">
              {{ inspected.data.listed ? '在售' : '已下架' }}
            </eb-tag>
            <span class="detail-amount">¥{{ inspected.data.price.toLocaleString('zh-CN') }}</span>
          </div>
          <dl class="detail-meta">
            <dt>规格描述</dt><dd>{{ inspected.data.spec }}</dd>
            <dt>所属类目</dt><dd>{{ inspected.data.category }}</dd>
            <dt>当前库存</dt><dd>{{ inspected.data.stock }} 件</dd>
            <dt>商品编码</dt><dd>{{ inspected.data.id }}</dd>
          </dl>
          <p v-if="inspected.data.stock <= 10" class="detail-note">库存低于安全线 10 件，建议尽快补货。</p>
        </div>

        <div v-else-if="inspected?.kind === 'campaign'" class="detail">
          <div class="detail-lead">
            <eb-tag :type="CAMPAIGN_STATUS_MAP[inspected.data.status]?.type || 'info'" effect="light">
              {{ CAMPAIGN_STATUS_MAP[inspected.data.status]?.label }}
            </eb-tag>
            <span class="detail-amount">{{ inspected.data.progress }}%</span>
          </div>
          <dl class="detail-meta">
            <dt>活动类型</dt><dd>{{ CAMPAIGN_TYPE[inspected.data.type] || inspected.data.type }}</dd>
            <dt>开始日期</dt><dd>{{ inspected.data.start }}</dd>
            <dt>结束日期</dt><dd>{{ inspected.data.end }}</dd>
            <dt>目标完成度</dt><dd>{{ inspected.data.progress }}%</dd>
          </dl>
        </div>
      </template>

      <template #inspector-footer>
        <template v-if="inspected?.kind === 'order'">
          <span v-if="['completed', 'cancelled'].includes(inspected.data.status)" class="detail-foot-note">
            {{ inspected.data.status === 'completed' ? '订单已签收完成' : '订单已取消' }}
          </span>
          <template v-else>
            <eb-popconfirm title="确认取消该订单？" confirm-button-text="取消订单" cancel-button-text="保留" @confirm="cancelInspectedOrder">
              <eb-button>取消订单</eb-button>
            </eb-popconfirm>
            <eb-button v-if="inspected.data.status === 'unpaid'" type="primary" @click="markOrderPaid">确认收款</eb-button>
            <eb-button v-else-if="inspected.data.status === 'paid'" type="primary" @click="shipInspectedOrder">标记发货</eb-button>
            <eb-button v-else-if="inspected.data.status === 'shipped'" type="primary" @click="completeInspectedOrder">确认签收</eb-button>
          </template>
        </template>

        <template v-else-if="inspected?.kind === 'good'">
          <eb-button @click="toggleGoodListing">{{ inspected.data.listed ? '下架' : '上架' }}</eb-button>
          <eb-button type="primary" @click="restockGood">补货 +20</eb-button>
        </template>

        <template v-else-if="inspected?.kind === 'campaign'">
          <span v-if="inspected.data.status === 'ended'" class="detail-foot-note">活动已结束归档</span>
          <eb-button v-else-if="inspected.data.status === 'pending'" type="primary" @click="startCampaign">上线活动</eb-button>
          <eb-popconfirm v-else title="确认提前结束该活动？" confirm-button-text="结束活动" cancel-button-text="继续运行" @confirm="endCampaign">
            <eb-button type="danger">提前结束</eb-button>
          </eb-popconfirm>
        </template>
      </template>
    </eb-data-workspace>

    <!-- 新建订单 -->
    <eb-dialog v-model="orderDialog" title="新建订单" width="460px">
      <form id="ops-order-form" class="form" @submit.prevent="submitOrder">
        <div class="field">
          <label for="ops-order-buyer">买家姓名</label>
          <eb-input id="ops-order-buyer" v-model="orderForm.buyer" required placeholder="输入买家姓名" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="ops-order-amount">订单金额（元）</label>
            <eb-input id="ops-order-amount" v-model="orderForm.amount" type="number" min="1" required placeholder="0" />
          </div>
          <div class="field">
            <label for="ops-order-channel">成交渠道</label>
            <eb-select id="ops-order-channel" v-model="orderForm.channel" :options="channelSelectOptions" />
          </div>
        </div>
      </form>
      <template #footer>
        <eb-button @click="orderDialog = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ops-order-form">创建订单</eb-button>
      </template>
    </eb-dialog>

    <!-- 新建商品 -->
    <eb-dialog v-model="goodsDialog" title="新建商品" width="460px">
      <form id="ops-goods-form" class="form" @submit.prevent="submitGood">
        <div class="field">
          <label for="ops-good-name">商品名称</label>
          <eb-input id="ops-good-name" v-model="goodsForm.name" required placeholder="云感纯棉四件套 · 雾灰" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="ops-good-price">售价（元）</label>
            <eb-input id="ops-good-price" v-model="goodsForm.price" type="number" min="1" required placeholder="699" />
          </div>
          <div class="field">
            <label for="ops-good-stock">初始库存</label>
            <eb-input id="ops-good-stock" v-model="goodsForm.stock" type="number" min="0" required placeholder="30" />
          </div>
        </div>
      </form>
      <template #footer>
        <eb-button @click="goodsDialog = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ops-goods-form">保存商品</eb-button>
      </template>
    </eb-dialog>

    <!-- 新建活动 -->
    <eb-dialog v-model="campaignDialog" title="新建活动" width="460px">
      <form id="ops-campaign-form" class="form" @submit.prevent="submitCampaign">
        <div class="field">
          <label for="ops-camp-name">活动名称</label>
          <eb-input id="ops-camp-name" v-model="campaignForm.name" required placeholder="秋冬焕新满减专场" />
        </div>
        <div class="field">
          <label for="ops-camp-type">活动类型</label>
          <eb-select id="ops-camp-type" v-model="campaignForm.type" :options="campaignTypeOptions" />
        </div>
      </form>
      <template #footer>
        <eb-button @click="campaignDialog = false">取消</eb-button>
        <eb-button type="primary" native-type="submit" form="ops-campaign-form">创建活动</eb-button>
      </template>
    </eb-dialog>

    <!-- 业务内操作指南 -->
    <eb-dialog v-model="guideVisible" title="运营中台操作指南" width="480px">
      <ul class="guide-list">
        <li><strong>订单流转：</strong>待付款订单确认收款后转为已支付，再经标记发货、确认签收完成履约。</li>
        <li><strong>库存补货：</strong>库存不高于 10 件的商品计入库存预警，在商品详情面板可一键补货。</li>
        <li><strong>活动管理：</strong>新建活动默认未开始，可在右侧详情面板上线运行或提前结束。</li>
        <li><strong>全局检索：</strong>使用顶栏搜索或快捷键 ⌘K 直接检索订单号、买家并打开对应订单详情。</li>
      </ul>
      <template #footer>
        <eb-button type="primary" @click="guideVisible = false">知道了</eb-button>
      </template>
    </eb-dialog>

    <eb-command-palette v-model="commandVisible" :commands="commands" placeholder="搜索订单号、买家或切换模块…" />
  </eb-app-shell>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { EbMessage, closeAllPoppers, useDarkMode } from '@wil-works/evoke-business-ui'
import { widgetOptions } from '@wil-works/evoke-charts'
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
  orders,
} from '../mock.js'

const { isDark, toggleDark } = useDarkMode()
const collapsed = ref(false)
const activeModule = ref('dashboard')
const viewMode = ref('table')
const keyword = ref('')
const channelFilter = ref('all')
const orderStatusFilter = ref('all')
const goodsScopeFilter = ref('all')
const selectedCategoryId = ref(0)
const orderPage = ref(1)
const orderPageSize = ref(10)
const orderSelection = ref([])
const inspected = ref(null)
const inspectorOpen = ref(false)
const commandVisible = ref(false)
const guideVisible = ref(false)
const orderDialog = ref(false)
const goodsDialog = ref(false)
const campaignDialog = ref(false)
const loading = ref(false)
const loadError = ref(false)
const updatedAt = ref('12:00')
const themeTick = ref(0)
const workspaceRef = ref(null)
const orderTableRef = ref(null)
const forcedState = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('state') : null
let timer = null

const ORDER_STATUS_MAP = Object.fromEntries(ORDER_STATUS.map((s) => [s.value, s]))
const CAMPAIGN_STATUS_MAP = Object.fromEntries(CAMPAIGN_STATUS.map((s) => [s.value, s]))

const MODULES = {
  dashboard: { label: '运营工作台', icon: 'dashboard', primaryLabel: '新建订单' },
  orders: { label: '订单管理', icon: 'bill', primaryLabel: '新建订单' },
  goods: { label: '商品与库存', icon: 'goods', primaryLabel: '新建商品' },
  marketing: { label: '营销活动', icon: 'marketing', primaryLabel: '新建活动' },
  categories: { label: '分类概览', icon: 'tags', primaryLabel: '新建商品' },
}

const activeModuleMeta = computed(() => MODULES[activeModule.value] || MODULES.dashboard)

const orderViewOptions = [
  { label: '表格', value: 'table' },
  { label: '看板', value: 'board' },
]
const orderStatusOptions = [
  { label: '全部', value: 'all' },
  ...ORDER_STATUS.map((s) => ({ label: s.label, value: s.value })),
]
const goodsScopeOptions = [
  { label: '全部商品', value: 'all' },
  { label: '在售', value: 'listed' },
  { label: '库存预警', value: 'low' },
  { label: '已下架', value: 'off' },
]
const channelSelectOptions = CHANNELS.map((ch) => ({ label: ch, value: ch }))
const campaignTypeOptions = Object.entries(CAMPAIGN_TYPE).map(([value, label]) => ({ label, value }))

const orderColumns = [
  { prop: 'orderNo', label: '订单编号', minWidth: 172 },
  { prop: 'buyer', label: '买家', minWidth: 100, slot: 'buyer' },
  { prop: 'channel', label: '成交渠道', width: 104 },
  { prop: 'amount', label: '金额', width: 96, slot: 'amount', align: 'right' },
  { prop: 'status', label: '状态', width: 88, slot: 'status' },
  { prop: 'createdAt', label: '下单时间', width: 138, slot: 'createdAt' },
]

const goodsColumns = [
  { prop: 'id', label: '编码', width: 84 },
  { prop: 'name', label: '商品名称', minWidth: 210, slot: 'name' },
  { prop: 'category', label: '类目', width: 104 },
  { prop: 'price', label: '售价', width: 98, slot: 'price', align: 'right' },
  { prop: 'stock', label: '库存', width: 124, slot: 'stock' },
  { prop: 'listed', label: '状态', width: 96, slot: 'listed' },
]

const orderForm = reactive({ buyer: '', amount: '', channel: CHANNELS[0] })
const goodsForm = reactive({ name: '', price: '', stock: '30' })
const campaignForm = reactive({ name: '', type: 'full', start: '2026-10-01' })

/* ── 派生指标与筛选 ── */
const hasFilter = computed(() =>
  keyword.value.trim() !== '' ||
  channelFilter.value !== 'all' ||
  orderStatusFilter.value !== 'all' ||
  goodsScopeFilter.value !== 'all' ||
  selectedCategoryId.value !== 0,
)

const validOrders = computed(() => orders.filter((o) => o.status !== 'cancelled'))
const lowStockGoods = computed(() => goods.filter((g) => g.stock <= 10))
const lowStockCount = computed(() => lowStockGoods.value.length)
const activeOrderCount = computed(() => orders.filter((o) => ['unpaid', 'paid'].includes(o.status)).length)
const runningCampaignCount = computed(() => campaigns.filter((c) => c.status === 'running').length)
const activeChannelCount = computed(() => new Set(validOrders.value.map((o) => o.channel)).size)
const avgOrderAmount = computed(() =>
  validOrders.value.length
    ? Math.round(validOrders.value.reduce((s, o) => s + o.amount, 0) / validOrders.value.length).toLocaleString('zh-CN')
    : 0,
)

function countOrderStatus(status) {
  return orders.filter((o) => o.status === status).length
}

function ordersOfStatus(status) {
  return filteredOrders.value.filter((o) => o.status === status)
}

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

const gmvWan = computed(() => (validOrders.value.reduce((s, o) => s + o.amount, 0) / 10000).toFixed(1))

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

const categorySelectOptions = computed(() => [
  { label: '全部类目', value: 0 },
  ...flatCategories.value.map((c) => ({ label: c.isChild ? `　${c.name}` : c.name, value: c.id })),
])

const categoryGoods = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  let list = goods
  if (selectedCategoryId.value !== 0) {
    const target = categories.find((c) => c.id === selectedCategoryId.value)
    if (target) {
      const ids = new Set([target.id, ...(target.children || []).map((c) => c.id)])
      list = goods.filter((g) => ids.has(g.categoryId))
    } else {
      list = goods.filter((g) => g.categoryId === selectedCategoryId.value)
    }
  }
  return q ? list.filter((g) => `${g.id} ${g.name} ${g.spec}`.toLowerCase().includes(q)) : list
})

const orderBoardColumns = computed(() =>
  ORDER_STATUS.map((s) => ({
    key: s.value,
    label: s.label,
    icon: 'bill',
    tone: 'neutral',
    count: ordersOfStatus(s.value).length,
  })),
)

const campaignBoardColumns = computed(() => [
  { key: 'running', label: '进行中', icon: 'marketing', tone: 'neutral', count: campaignsOf('running').length },
  { key: 'pending', label: '未开始', icon: 'clock', tone: 'neutral', count: campaignsOf('pending').length },
  { key: 'ended', label: '已结束', icon: 'check-circle', tone: 'neutral', count: campaignsOf('ended').length },
])

const isMainFramed = computed(() => {
  if (activeModule.value === 'goods' || activeModule.value === 'categories') return true
  return activeModule.value === 'orders' && viewMode.value === 'table'
})

const filterResultText = computed(() => {
  if (activeModule.value === 'goods') return `共 ${filteredGoods.value.length} 款`
  if (activeModule.value === 'categories') return `共 ${categoryGoods.value.length} 款`
  if (activeModule.value === 'marketing') return `${runningCampaignCount.value} 场活动进行中`
  return `共 ${filteredOrders.value.length} 笔`
})

const workspaceState = computed(() => {
  if (forcedState) return forcedState
  if (loading.value) return 'loading'
  if (loadError.value) return 'error'
  return orders.length ? 'default' : 'empty'
})

const workspaceSummary = computed(() => {
  if (workspaceState.value !== 'default') return '汇总成交、履约与库存动态，集中处理日常运营事项。'
  if (activeModule.value === 'orders') return `共 ${orders.length} 笔订单，${activeOrderCount.value} 笔待支付或待发货。`
  if (activeModule.value === 'goods') return `在售 ${goods.filter((g) => g.listed).length} 款，${lowStockCount.value} 款库存低于安全线。`
  if (activeModule.value === 'marketing') return `${runningCampaignCount.value} 场活动进行中，${campaigns.length} 场活动纳入年度排期。`
  if (activeModule.value === 'categories') return `共 ${categories.length} 个一级类目，按类目查看在售商品与库存水位。`
  return `有效订单 ${validOrderCount.value} 笔，待履约 ${activeOrderCount.value} 笔，库存预警 ${lowStockCount.value} 款。`
})
const validOrderCount = computed(() => validOrders.value.length)

const inspectorHeader = computed(() => {
  if (!inspected.value) return { title: '', subtitle: '' }
  const { kind, data } = inspected.value
  if (kind === 'order') return { title: data.buyer, subtitle: data.orderNo }
  if (kind === 'good') return { title: data.name, subtitle: `${data.id} · ${data.category}` }
  return { title: data.name?.trim() || '活动详情', subtitle: `ACT-${String(data.id).padStart(3, '0')}` }
})

/* ── 图表配置：单主色 + 中性灰对比，饼环用主色明度阶 ── */
function readCssToken(name) {
  if (typeof window === 'undefined') return ''
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

const gmvChartOptions = computed(() => {
  void isDark.value
  void themeTick.value
  const primary = readCssToken('--eb-color-primary') || readCssToken('--eb-primary')
  const muted = readCssToken('--eb-text-muted')
  const target = gmvTrend.series[0].data.map((v) => Math.round(v * 0.92 * 10) / 10)
  return widgetOptions({
    type: 'line',
    title: '',
    smooth: true,
    labels: gmvTrend.labels,
    legend: { show: true, position: 'bottom' },
    series: [
      { name: '成交额', data: gmvTrend.series[0].data, color: primary, lineWidth: 2, showSymbol: false, area: true },
      { name: '目标', data: target, color: muted, lineWidth: 1.5, showSymbol: false, lineStyle: { type: 'dashed' } },
    ],
    yAxis: { min: 0 },
    padding: { left: 36 },
    ariaLabel: '近 7 日成交额与成交目标走势',
  })
})

const channelChartOptions = computed(() => {
  void isDark.value
  void themeTick.value
  const colors = [
    readCssToken('--eb-color-primary'),
    readCssToken('--eb-color-primary-light-5'),
    readCssToken('--eb-color-primary-light-7'),
    readCssToken('--eb-text-muted'),
  ]
  const pieData = channelShare.pieData.map((item, idx) => ({ ...item, color: colors[idx % colors.length] }))
  return {
    type: 'doughnut',
    title: '',
    piePercentMode: true,
    innerRadius: 0.6,
    pieData,
    animation: { enabled: false },
    legend: { show: true, position: 'bottom' },
    theme: { backgroundColor: 'transparent' },
    ariaLabel: '销售渠道成交占比环形图',
  }
})

watch(isDark, () => {
  nextTick(() => {
    themeTick.value += 1
  })
})

onMounted(() => {
  themeTick.value += 1
  const now = new Date()
  updatedAt.value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
})

watch([keyword, orderStatusFilter, channelFilter], () => {
  orderPage.value = 1
})

/* ── 交互动作 ── */
function switchModule(mod) {
  closeAllPoppers()
  activeModule.value = mod
  clearFilter()
  clearSelection()
  closeInspector()
}

function clearFilter() {
  keyword.value = ''
  channelFilter.value = 'all'
  orderStatusFilter.value = 'all'
  goodsScopeFilter.value = 'all'
  selectedCategoryId.value = 0
  orderPage.value = 1
}

function onOrderPageChange({ page, pageSize }) {
  if (page !== undefined) orderPage.value = page
  if (pageSize !== undefined) orderPageSize.value = pageSize
}

function clearSelection() {
  orderTableRef.value?.clearSelection?.()
  orderSelection.value = []
}

function openInspector(payload) {
  inspected.value = payload
  inspectorOpen.value = true
}

function closeInspector() {
  inspectorOpen.value = false
  inspected.value = null
}

function inspectOrder(row) {
  openInspector({ kind: 'order', data: row })
}

function inspectGood(row) {
  openInspector({ kind: 'good', data: row })
}

function inspectCampaign(item) {
  openInspector({ kind: 'campaign', data: item })
}

function campaignsOf(status) {
  const q = keyword.value.trim().toLowerCase()
  return campaigns.filter((c) => c.status === status && (!q || c.name.toLowerCase().includes(q)))
}

function stableOrderTime(id) {
  const idx = Math.max(0, (Number(id) || 1) - 1)
  const day = Math.max(1, 6 - Math.floor(idx / 6))
  const hour = String(9 + (idx % 12)).padStart(2, '0')
  const min = String((idx * 17) % 60).padStart(2, '0')
  return `2026-09-0${day} ${hour}:${min}`
}

function orderTimeline(order) {
  const placed = { title: '买家下单并生成单据', note: `${order.createdAt || stableOrderTime(order.id)} · ${order.channel}`, state: 'done' }
  if (order.status === 'cancelled') {
    return [placed, { title: '订单已取消', note: '系统已释放预占库存', state: 'alert' }]
  }
  if (order.status === 'unpaid') {
    return [placed, { title: '等待买家支付', note: '确认收款后进入发货流程', state: 'current' }, { title: '仓库拣货发货', note: '支付后触发', state: 'wait' }]
  }
  if (order.status === 'paid') {
    return [placed, { title: '买家已完成支付', note: '待仓库打单发货', state: 'current' }, { title: '确认签收', note: '发货后流转', state: 'wait' }]
  }
  if (order.status === 'shipped') {
    return [placed, { title: '仓库已发出', note: '干线运输中', state: 'current' }, { title: '确认签收', note: '物流送达后确认', state: 'wait' }]
  }
  return [placed, { title: '仓库已发出', note: '物流已送达', state: 'done' }, { title: '订单已完成', note: '资金已结算', state: 'done' }]
}

function markOrderPaid() {
  if (inspected.value?.kind !== 'order') return
  inspected.value.data.status = 'paid'
  EbMessage.success(`订单 ${inspected.value.data.orderNo} 已确认收款`)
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
    EbMessage.warning('所选订单中没有待发货的已支付订单')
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

function startCampaign() {
  if (inspected.value?.kind !== 'campaign') return
  inspected.value.data.status = 'running'
  inspected.value.data.progress = 10
  EbMessage.success('活动已上线运行')
}

function endCampaign() {
  if (inspected.value?.kind !== 'campaign') return
  inspected.value.data.status = 'ended'
  inspected.value.data.progress = 100
  EbMessage.success('活动已提前结束并归档')
}

function openPrimaryAction() {
  if (activeModule.value === 'goods' || activeModule.value === 'categories') goodsDialog.value = true
  else if (activeModule.value === 'marketing') campaignDialog.value = true
  else openOrderDialog()
}

function openOrderDialog() {
  orderForm.buyer = ''
  orderForm.amount = ''
  orderForm.channel = CHANNELS[0]
  orderDialog.value = true
}

function submitOrder() {
  const buyer = orderForm.buyer.trim()
  const amount = Number(orderForm.amount)
  if (!buyer || !(amount > 0)) {
    EbMessage.warning('请填写买家姓名与有效金额')
    return
  }
  const nextId = Math.max(0, ...orders.map((o) => Number(o.id) || 0)) + 1
  const now = new Date()
  const createdAt = `2026-09-06 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  orders.unshift({
    id: nextId,
    orderNo: `SO-2026-0906-${String(880 + nextId).slice(-5)}`,
    buyer,
    channel: orderForm.channel,
    amount,
    status: 'paid',
    createdAt,
  })
  clearFilter()
  orderPage.value = 1
  viewMode.value = 'table'
  orderDialog.value = false
  EbMessage.success(`订单 ${buyer} 已创建`)
}

function submitCampaign() {
  if (!campaignForm.name.trim()) {
    EbMessage.warning('请填写活动名称')
    return
  }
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
  keyword.value = ''
  EbMessage.success('营销活动已创建')
}

function submitGood() {
  if (!goodsForm.name.trim() || !(Number(goodsForm.price) > 0)) {
    EbMessage.warning('请填写商品名称与有效售价')
    return
  }
  const nextNo = 101 + goods.length
  goods.unshift({
    id: `G-${nextNo}`,
    name: goodsForm.name.trim(),
    spec: '标准规格 · 新品入库',
    categoryId: 11,
    category: '四件套',
    price: Number(goodsForm.price),
    stock: Number(goodsForm.stock || 0),
    listed: true,
  })
  goodsDialog.value = false
  goodsForm.name = ''
  goodsForm.price = ''
  activeModule.value = 'goods'
  goodsScopeFilter.value = 'all'
  keyword.value = ''
  EbMessage.success('新商品已上架')
}

function exportOrdersCsv() {
  if (typeof document === 'undefined') return
  const header = '订单编号,买家,渠道,金额,状态,下单时间'
  const lines = filteredOrders.value.map((r) => [
    r.orderNo,
    r.buyer,
    r.channel,
    r.amount,
    ORDER_STATUS_MAP[r.status]?.label || r.status,
    r.createdAt || stableOrderTime(r.id),
  ].join(','))
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'yunmian-orders.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  EbMessage.success(`已导出 ${filteredOrders.value.length} 笔订单`)
}

function refresh() {
  loadError.value = false
  loading.value = true
  closeInspector()
  clearTimeout(timer)
  timer = setTimeout(() => {
    loading.value = false
    const now = new Date()
    updatedAt.value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    EbMessage.success('经营数据已同步')
  }, 320)
}

const commands = computed(() => [
  { id: 'mod-dashboard', label: '切换到运营工作台', group: '模块导航', icon: 'dashboard', action: () => switchModule('dashboard') },
  { id: 'mod-orders', label: '切换到订单管理', group: '模块导航', icon: 'bill', action: () => switchModule('orders') },
  { id: 'mod-goods', label: '切换到商品与库存', group: '模块导航', icon: 'goods', action: () => switchModule('goods') },
  { id: 'mod-marketing', label: '切换到营销活动', group: '模块导航', icon: 'marketing', action: () => switchModule('marketing') },
  { id: 'mod-categories', label: '切换到分类概览', group: '模块导航', icon: 'tags', action: () => switchModule('categories') },
  { id: 'act-order', label: '新建订单', group: '快捷操作', icon: 'plus', action: openOrderDialog },
  { id: 'act-good', label: '新建商品', group: '快捷操作', icon: 'goods', action: () => { goodsDialog.value = true } },
  { id: 'act-camp', label: '新建活动', group: '快捷操作', icon: 'marketing', action: () => { campaignDialog.value = true } },
  { id: 'act-export', label: '导出当前订单 CSV', group: '快捷操作', icon: 'download', action: exportOrdersCsv },
  ...orders.map((o) => ({
    id: `ord-${o.id}-${o.orderNo}`,
    label: `${o.orderNo} · ${o.buyer}（¥${o.amount}）`,
    group: '订单直达',
    icon: 'bill',
    action: () => {
      activeModule.value = 'orders'
      clearFilter()
      viewMode.value = 'table'
      inspectOrder(o)
    },
  })),
])

onBeforeUnmount(() => clearTimeout(timer))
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

.updated-stamp,
.result-count {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.result-count {
  margin-left: auto;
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

.chart-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--eb-space-4);
  margin-bottom: var(--eb-space-5);
}

.list-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
  margin-bottom: var(--eb-space-3);
}

.list-toolbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--eb-space-2);
}

.filter-keyword {
  width: 200px;
}

.filter-select {
  width: 116px;
}

.filter-category {
  width: 152px;
}

.buyer-cell {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  font-weight: 500;
}

.buyer-mark {
  width: var(--eb-space-6);
  height: var(--eb-space-6);
  display: inline-grid;
  place-items: center;
  border-radius: var(--eb-radius-small);
  background: var(--eb-surface-subtle);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  font-weight: 600;
}

.money {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.time-text {
  color: var(--eb-text-secondary);
  font-variant-numeric: tabular-nums;
}

.good-cell {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}

.good-cell strong {
  color: var(--eb-text);
  font-weight: 500;
}

.good-cell small {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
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

/* ── Inspector 详情 ── */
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

.detail-amount {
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
}

.detail-note,
.detail-foot-note {
  margin: 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  line-height: 1.5;
}

.detail-foot-note {
  margin-right: auto;
}

.detail-section {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}

.detail-heading {
  margin: 0;
  color: var(--eb-text);
  font-size: var(--eb-font-body);
  font-weight: 600;
}

.timeline {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
  margin: 0;
  padding-left: var(--eb-space-4);
  list-style: none;
  border-left: 1px solid var(--eb-border);
}

.timeline li {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
}

.timeline li::before {
  content: '';
  position: absolute;
  left: calc(-1 * var(--eb-space-4) - var(--eb-space-1));
  top: var(--eb-space-1);
  width: var(--eb-space-2);
  height: var(--eb-space-2);
  border-radius: 50%;
  background: var(--eb-border-strong);
}

.timeline li.is-done::before,
.timeline li.is-current::before {
  background: var(--eb-color-primary);
}

.timeline li.is-alert::before {
  background: var(--eb-warning);
}

.timeline strong {
  color: var(--eb-text);
  font-size: var(--eb-font-body);
  font-weight: 500;
}

.timeline small {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}

/* ── 表单与指南 ── */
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

.guide-list {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
  margin: 0;
  padding-left: var(--eb-space-5);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
  line-height: 1.6;
}

.guide-list strong {
  color: var(--eb-text);
}

@media (max-width: 640px) {
  .chart-grid,
  .field-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .filter-keyword {
    width: 100%;
  }
}
</style>
