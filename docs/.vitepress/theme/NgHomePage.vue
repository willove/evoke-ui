<template>
  <div class="ng-home">
    <!-- ═══ 首屏：极简主张 + 活体 NG 工作台陈列台 ═══ -->
    <section class="ng-hero">
      <div class="ng-hero__grid-bg" aria-hidden="true" />
      <div class="ng-home__container">
        <div class="ng-hero__top">
          <div class="ng-hero__copy">
            <a class="ng-hero__pill" :href="pageHref('/guide/changelog')" @click.prevent="go('/guide/changelog')">
              <span class="ng-hero__pill-dot" aria-hidden="true" />
              <span>v{{ version }}</span>
              <Icon name="arrow-right" :size="12" />
            </a>

            <h1 class="ng-hero__title">
              Evoke Business UI
            </h1>

            <p class="ng-hero__sub">
              Vue 3 中后台组件库，包含基础控件、业务组件与 Canvas 图表。
            </p>

            <div class="ng-hero__actions">
              <a
                class="bd-hero__btn ng-btn ng-btn--primary"
                :href="pageHref('/guide/getting-started')"
                @click.prevent="go('/guide/getting-started')"
              >
                快速开始
                <Icon name="arrow-right" :size="14" />
              </a>
              <a
                class="bd-hero__btn ng-btn ng-btn--ghost"
                :href="pageHref('/components/overview')"
                @click.prevent="go('/components/overview')"
              >
                组件总览
              </a>
              <a
                class="bd-hero__btn ng-btn ng-btn--ghost"
                :href="pageHref('/examples/live/approval')"
                @click.prevent="go('/examples/live/approval')"
              >
                在线工作台
              </a>
            </div>

            <div class="ng-hero__install">
              <code class="ng-hero__cmd">pnpm add @wil-works/evoke-business-ui</code>
              <button
                type="button"
                class="ng-hero__copy-btn"
                :aria-label="installCopied ? '已复制安装命令' : '复制安装命令'"
                @click="copyInstall"
              >
                <Icon :name="installCopied ? 'check' : 'copy'" :size="13" />
                <span>{{ installCopied ? '已复制' : '复制' }}</span>
              </button>
            </div>
          </div>

          <div class="ng-hero__metrics" aria-label="组件库规模">
            <div class="ng-metric">
              <strong>{{ COMPONENT_COUNT }}</strong>
              <span>基础与业务组件</span>
            </div>
            <div class="ng-metric">
              <strong>32</strong>
              <span>Canvas 图表类型</span>
            </div>
            <div class="ng-metric">
              <strong>441</strong>
              <span>内置图标</span>
            </div>
            <div class="ng-metric">
              <strong>9 个</strong>
              <span>场景示例</span>
            </div>
          </div>
        </div>

        <!-- 活体 NG 工作台陈列台：真实运行 evoke-business-ui NG 组件，可直接点击筛选、审批、切换密度 -->
        <div class="ng-stage" :data-eb-density="stageDensity">
          <div class="ng-stage__chrome">
            <div class="ng-stage__dots" aria-hidden="true">
              <span /><span /><span />
            </div>
            <div class="ng-stage__addr">
              <span class="ng-stage__addr-tag">交互演示</span>
              <span>订单审批</span>
            </div>
            <div class="ng-stage__controls">
              <eb-segmented
                v-model="stageDensity"
                size="small"
                :options="[
                  { label: '标准', value: 'default' },
                  { label: '紧凑', value: 'compact' },
                ]"
              />
              <a
                class="ng-stage__open"
                :href="pageHref('/examples/live/approval')"
                @click.prevent="go('/examples/live/approval')"
              >
                全屏打开
                <Icon name="external-link" :size="12" />
              </a>
            </div>
          </div>

          <div class="ng-stage__body">
            <!-- 迷你侧栏 -->
            <aside class="ng-stage__sidebar" aria-hidden="true">
              <div class="ng-stage__brand">
                <span class="ng-stage__brand-mark">E</span>
                <div>
                  <strong>Evoke</strong>
                  <small>审批中台</small>
                </div>
              </div>
              <div class="ng-stage__nav">
                <span class="ng-stage__nav-item">工作台</span>
                <span class="ng-stage__nav-item is-active">订单审批 <i>{{ pendingCount }}</i></span>
                <span class="ng-stage__nav-item">客户与合同</span>
                <span class="ng-stage__nav-item">经营报表</span>
              </div>
              <div class="ng-stage__user">
                <eb-avatar :size="24" class="ng-stage__avatar is-indigo">蒋</eb-avatar>
                <span>蒋老师</span>
              </div>
            </aside>

            <!-- 活体工作区 -->
            <div class="ng-stage__main">
              <div class="ng-stage__kpis">
                <div class="ng-stage__kpi">
                  <span class="ng-stage__kpi-label">待审批单据</span>
                  <div class="ng-stage__kpi-val">
                    <strong>{{ pendingCount }}</strong>
                    <span class="ng-stage__kpi-delta is-warn">2 笔风险核对</span>
                  </div>
                </div>
                <div class="ng-stage__kpi">
                  <span class="ng-stage__kpi-label">本月审批总额</span>
                  <div class="ng-stage__kpi-val">
                    <strong>¥124.8 万</strong>
                    <span class="ng-stage__kpi-delta is-up">+14.2%</span>
                  </div>
                </div>
                <div class="ng-stage__kpi">
                  <span class="ng-stage__kpi-label">平均流转时长</span>
                  <div class="ng-stage__kpi-val">
                    <strong>1.6 天</strong>
                    <span class="ng-stage__kpi-delta">快于上周 0.4 天</span>
                  </div>
                </div>
              </div>

              <div class="ng-stage__toolbar">
                <eb-segmented
                  v-model="stageFilter"
                  size="small"
                  :options="[
                    { label: `全部 (${orders.length})`, value: 'all' },
                    { label: '待审批', value: 'pending' },
                    { label: '风险核对', value: 'risk' },
                    { label: '已通过', value: 'approved' },
                  ]"
                />
                <div class="ng-stage__search">
                  <eb-input
                    v-model="stageKeyword"
                    size="small"
                    placeholder="过滤单号或客户"
                    clearable
                  >
                    <template #prefix>
                      <eb-icon name="search" :size="13" />
                    </template>
                  </eb-input>
                </div>
              </div>

              <div class="ng-stage__split">
                <div class="ng-stage__list" role="list">
                  <button
                    v-for="row in filteredOrders"
                    :key="row.id"
                    type="button"
                    class="ng-stage__row"
                    :class="{ 'is-selected': selectedOrder?.id === row.id }"
                    @click="selectedId = row.id"
                  >
                    <div class="ng-stage__row-left">
                      <eb-avatar :size="26" class="ng-stage__avatar" :class="`is-${row.tone}`">{{ row.owner.slice(0, 1) }}</eb-avatar>
                      <div class="ng-stage__row-info">
                        <strong>{{ row.customer }}</strong>
                        <span>{{ row.id }} · {{ row.scene }}</span>
                      </div>
                    </div>
                    <div class="ng-stage__row-right">
                      <span class="ng-stage__row-amount">¥{{ row.amount.toLocaleString() }}</span>
                      <eb-status-tag :value="row.status" :statuses="ORDER_STATUSES" />
                    </div>
                  </button>
                  <div v-if="!filteredOrders.length" class="ng-stage__empty">
                    <span>没有匹配的审批单</span>
                    <eb-button size="small" @click="clearStageFilter">重置筛选</eb-button>
                  </div>
                </div>

                <!-- 实时右侧检查面板 -->
                <div v-if="selectedOrder" class="ng-stage__inspector">
                  <div class="ng-stage__inspector-head">
                    <span class="ng-stage__inspector-id">{{ selectedOrder.id }}</span>
                    <eb-status-tag :value="selectedOrder.status" :statuses="ORDER_STATUSES" />
                  </div>
                  <h3 class="ng-stage__inspector-title">{{ selectedOrder.customer }}</h3>
                  <p class="ng-stage__inspector-meta">{{ selectedOrder.scene }} · 负责人 {{ selectedOrder.owner }}</p>

                  <div class="ng-stage__inspector-stats">
                    <div>
                      <span>申请金额</span>
                      <strong>¥{{ selectedOrder.amount.toLocaleString() }}</strong>
                    </div>
                    <div>
                      <span>合规进度</span>
                      <strong>{{ selectedOrder.progress }}%</strong>
                    </div>
                  </div>
                  <eb-progress :percentage="selectedOrder.progress" :stroke-width="6" :show-text="false" />

                  <div class="ng-stage__inspector-actions">
                    <eb-button
                      v-if="selectedOrder.status !== 'approved'"
                      type="primary"
                      size="small"
                      @click="approveSelected"
                    >
                      审批通过
                    </eb-button>
                    <eb-button
                      v-else
                      size="small"
                      @click="resetSelected"
                    >
                      撤回待审
                    </eb-button>
                    <eb-button
                      size="small"
                      @click="go('/examples/live/approval')"
                    >
                      查看完整页
                    </eb-button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ 模块概览与接入 ═══ -->
    <section class="ng-section">
      <div class="ng-home__container">
        <div class="ng-section__head">
          <h2>模块与接入</h2>
          <a class="ng-section__link" :href="pageHref('/guide/design')" @click.prevent="go('/guide/design')">
            设计规范
            <Icon name="arrow-right" :size="13" />
          </a>
        </div>

        <div class="ng-bento">
          <!-- 格 1 (7 cols)：基础控件演示 -->
          <div class="ng-bento__card ng-bento__card--wide">
            <div class="ng-bento__head">
              <div>
                <h3>基础与业务组件</h3>
                <p>统一尺寸，支持浅色与深色模式</p>
              </div>
              <a class="ng-bento__more" :href="pageHref('/components/overview')" @click.prevent="go('/components/overview')">
                全部组件
                <Icon name="arrow-right" :size="12" />
              </a>
            </div>
            <div class="ng-bento__playground">
              <div class="ng-bento__play-row">
                <eb-button type="primary" size="small">主按钮</eb-button>
                <eb-button size="small">默认按钮</eb-button>
                <eb-button plain type="primary" size="small">朴素按钮</eb-button>
                <eb-switch v-model="demoSwitch" size="small" />
                <eb-checkbox v-model="demoCheck">自动保存</eb-checkbox>
              </div>
              <div class="ng-bento__play-row">
                <eb-tag type="primary">处理中</eb-tag>
                <eb-tag type="success">已通过</eb-tag>
                <eb-tag type="warning">待核对</eb-tag>
                <eb-tag type="danger">已驳回</eb-tag>
                <eb-tag effect="plain">草稿</eb-tag>
              </div>
              <div class="ng-bento__play-row ng-bento__play-row--slider">
                <span class="ng-bento__play-label">阈值</span>
                <eb-slider v-model="demoSlider" style="flex: 1" />
                <span class="ng-bento__play-num">{{ demoSlider }}%</span>
              </div>
            </div>
          </div>

          <!-- 格 2 (5 cols)：Canvas 图表 -->
          <div class="ng-bento__card ng-bento__card--narrow">
            <div class="ng-bento__head">
              <div>
                <h3>Canvas 图表</h3>
                <p>内置 32 种图型，不依赖第三方图表库</p>
              </div>
              <a class="ng-bento__more" :href="pageHref('/chart/')" @click.prevent="go('/chart/')">
                图表文档
                <Icon name="arrow-right" :size="12" />
              </a>
            </div>
            <div class="ng-bento__chart">
              <eb-chart :options="chartOptions" :height="176" />
            </div>
          </div>

          <!-- 格 3 (5 cols)：场景示例（含 .bd-banner__btn 探针契约） -->
          <div class="ng-bento__card ng-bento__card--narrow">
            <div class="ng-bento__head">
              <div>
                <h3>场景示例</h3>
                <p>9 个独立示例工程，在线预览并查看源码</p>
              </div>
            </div>
            <div class="ng-bento__examples">
              <a
                v-for="ex in featuredExamples"
                :key="ex.path"
                class="ng-bento__ex-item"
                :href="pageHref(ex.path)"
                @click.prevent="go(ex.path)"
              >
                <div>
                  <strong>{{ ex.title }}</strong>
                  <span>{{ ex.meta }}</span>
                </div>
                <span class="ng-bento__ex-badge" :class="{ 'is-ng': ex.ng }">{{ ex.ng ? 'NG' : '经典' }}</span>
              </a>
            </div>
            <div class="ng-bento__foot">
              <a
                class="bd-banner__btn ng-btn ng-btn--primary ng-btn--sm"
                :href="pageHref('/examples/live/approval')"
                @click.prevent="go('/examples/live/approval')"
              >
                打开示例中心
                <Icon name="arrow-right" :size="13" />
              </a>
            </div>
          </div>

          <!-- 格 4 (7 cols)：安装与引入（含 .bd-quickstart__more 探针契约） -->
          <div class="ng-bento__card ng-bento__card--wide">
            <div class="ng-bento__head">
              <div>
                <h3>安装与引入</h3>
                <p>支持全量注册与按需导入</p>
              </div>
              <eb-segmented
                v-model="codeTab"
                size="small"
                :options="[
                  { label: '安装', value: 'install' },
                  { label: '引入', value: 'setup' },
                  { label: '使用', value: 'usage' },
                ]"
              />
            </div>

            <div class="ng-codebox">
              <pre><code>{{ activeSnippet }}</code></pre>
              <button type="button" class="ng-codebox__copy" @click="copySnippet">
                <Icon :name="snippetCopied ? 'check' : 'copy'" :size="12" />
                <span>{{ snippetCopied ? '已复制' : '复制' }}</span>
              </button>
            </div>

            <p class="bd-quickstart__more ng-bento__foot-note">
              <a :href="pageHref('/guide/getting-started')" @click.prevent="go('/guide/getting-started')">快速开始</a> ·
              <a :href="pageHref('/guide/theming')" @click.prevent="go('/guide/theming')">主题定制</a> ·
              <a :href="pageHref('/components/overview')" @click.prevent="go('/components/overview')">组件总览</a>
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ 精密组件分区索引（保留 .bd-cat 契约，第 5 项指向 /components/table） ═══ -->
    <section class="ng-section ng-section--compact">
      <div class="ng-home__container">
        <div class="ng-section__head">
          <h2>组件分区</h2>
          <a class="ng-section__link" :href="pageHref('/components/overview')" @click.prevent="go('/components/overview')">
            全部 {{ COMPONENT_COUNT }} 个
            <Icon name="arrow-right" :size="13" />
          </a>
        </div>

        <div class="ng-dir-grid">
          <a
            v-for="cat in directoryItems"
            :key="cat.path"
            class="bd-cat ng-dir-cell"
            :href="pageHref(cat.path)"
            @click.prevent="go(cat.path)"
          >
            <div class="ng-dir-cell__top">
              <strong>{{ cat.title }}</strong>
              <span class="ng-dir-cell__count">{{ cat.count }}</span>
            </div>
            <p class="ng-dir-cell__desc">{{ cat.desc }}</p>
            <span class="ng-dir-cell__arrow" aria-hidden="true">
              <Icon name="arrow-right" :size="13" />
            </span>
          </a>
        </div>
      </div>
    </section>

    <!-- ═══ 克制底栏与姊妹库 ═══ -->
    <footer class="ng-footer">
      <div class="ng-home__container ng-footer__inner">
        <div class="ng-footer__brand">
          <strong>Evoke Business UI</strong>
          <span>积云数合</span>
        </div>
        <div class="ng-footer__links">
          <a href="https://evoke-ui.wil-works.com" target="_blank" rel="noopener">
            Evoke UI
            <Icon name="external-link" :size="12" />
          </a>
          <a href="https://evoke-charts.wil-works.com" target="_blank" rel="noopener">
            Evoke Charts
            <Icon name="external-link" :size="12" />
          </a>
          <a href="https://www.npmjs.com/package/@wil-works/evoke-business-ui" target="_blank" rel="noopener">
            npm
            <Icon name="external-link" :size="12" />
          </a>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter, withBase } from 'vitepress'
import Icon from './Icon.vue'
import { pageHref } from './pageHref.js'
import { BRAND, CATEGORIES, COMPONENT_COUNT, countCategoryComponents } from './meta.js'

const router = useRouter()
const version = BRAND.version

function go(path) {
  router.go(withBase(path))
}

/* ── 安装命令复制 ── */
const installCopied = ref(false)
async function copyInstall() {
  try {
    await navigator.clipboard.writeText('pnpm add @wil-works/evoke-business-ui')
    installCopied.value = true
    setTimeout(() => (installCopied.value = false), 1500)
  } catch {
    /* 静默 */
  }
}

/* ── 活体 NG 工作台陈列台状态 ── */
const stageDensity = ref('default')
const stageFilter = ref('all')
const stageKeyword = ref('')
const selectedId = ref('EB-1206')

const ORDER_STATUSES = [
  { value: 'pending', label: '待审批', type: 'warning' },
  { value: 'risk', label: '风险核对', type: 'danger' },
  { value: 'approved', label: '已通过', type: 'success' },
]

const orders = reactive([
  { id: 'EB-1206', customer: '云杉科技', scene: 'Q4 续约审批', owner: '蒋老师', tone: 'indigo', amount: 130000, status: 'pending', progress: 68 },
  { id: 'EB-1205', customer: '山海智能', scene: '企业版增购', owner: '周予安', tone: 'amber', amount: 86500, status: 'risk', progress: 42 },
  { id: 'EB-1209', customer: '极光智造', scene: '私有化部署', owner: '林一诺', tone: 'green', amount: 190000, status: 'risk', progress: 55 },
  { id: 'EB-1203', customer: '北辰物流', scene: '年度框架合同', owner: '陈默', tone: 'slate', amount: 240000, status: 'approved', progress: 100 },
])

const pendingCount = computed(() => orders.filter((o) => o.status !== 'approved').length)

const filteredOrders = computed(() => {
  const kw = stageKeyword.value.trim().toLowerCase()
  return orders.filter((o) => {
    if (stageFilter.value !== 'all' && o.status !== stageFilter.value) return false
    if (!kw) return true
    return o.id.toLowerCase().includes(kw) || o.customer.toLowerCase().includes(kw) || o.scene.toLowerCase().includes(kw)
  })
})

const selectedOrder = computed(() => {
  const list = filteredOrders.value
  return list.find((o) => o.id === selectedId.value) || list[0] || orders[0]
})

function approveSelected() {
  if (!selectedOrder.value) return
  selectedOrder.value.status = 'approved'
  selectedOrder.value.progress = 100
}

function resetSelected() {
  if (!selectedOrder.value) return
  selectedOrder.value.status = 'pending'
  selectedOrder.value.progress = 68
}

function clearStageFilter() {
  stageFilter.value = 'all'
  stageKeyword.value = ''
}

/* ── Bento 交互控件演示状态 ── */
const demoSwitch = ref(true)
const demoCheck = ref(true)
const demoSlider = ref(72)

/* 不指定内置色系：系列色读取 --ev-color-* 令牌，与站点的 NG 外观保持同源。
   配置是一次性快照（静态展示数据），写成普通对象而非 computed：
   图表对 options 做永久缓存，响应式代理只会让依赖追踪空转 */
const chartOptions = {
  type: 'line',
  labels: ['12-01', '12-03', '12-05', '12-07', '12-09', '12-11', '12-13'],
  legend: { show: false },
  tooltip: { trigger: 'axis' },
  animation: { enabled: false },
  series: [
    { name: '提交量', data: [42, 58, 51, 74, 69, 88, 96], smooth: true, area: true },
    { name: '通过量', data: [36, 49, 46, 62, 61, 79, 89], smooth: true },
  ],
}

/* ── Bento 示例清单 ── */
const featuredExamples = [
  { title: '订单审批', meta: '工作区、看板与侧边详情', path: '/examples/live/approval', ng: true },
  { title: '运营中台', meta: '指标挂件、图表与多模块菜单', path: '/examples/live/dashboard', ng: true },
  { title: '会员资产台账', meta: '筛选、表格批量操作与导入导出', path: '/examples/live/crud-list', ng: true },
]

/* ── 30 秒接入代码台 ── */
const codeTab = ref('install')
const SNIPPETS = {
  install: `pnpm add @wil-works/evoke-business-ui\n# 或\nnpm install @wil-works/evoke-business-ui`,
  setup: `import { createApp } from 'vue'\nimport EvokeBusinessUI from '@wil-works/evoke-business-ui'\nimport '@wil-works/evoke-business-ui/styles'\nimport App from './App.vue'\n\ncreateApp(App).use(EvokeBusinessUI).mount('#app')`,
  usage: `<eb-app-shell title="积云数合" active-menu="/orders">\n  <eb-data-workspace title="订单审批">\n    <eb-data-table :columns="columns" :data="rows" />\n  </eb-data-workspace>\n</eb-app-shell>`,
}
const activeSnippet = computed(() => SNIPPETS[codeTab.value])
const snippetCopied = ref(false)
async function copySnippet() {
  try {
    await navigator.clipboard.writeText(activeSnippet.value)
    snippetCopied.value = true
    setTimeout(() => (snippetCopied.value = false), 1500)
  } catch {
    /* 静默 */
  }
}

/* ── 分区目录（计数直接取自 meta.js，口径与组件总览页一致；索引 4 保持 /components/table 以兼容跨站探针） ── */
const countOf = (...keys) =>
  CATEGORIES.filter((cat) => keys.includes(cat.key)).reduce((n, cat) => n + countCategoryComponents(cat), 0)

const directoryItems = [
  { title: '组件总览', count: `${COMPONENT_COUNT} 个`, desc: '按名称筛选、分类目录与平台兼容说明', path: '/components/overview' },
  { title: '业务与组合', count: `${countOf('business', 'composition')} 个`, desc: '筛选表单、数据表格、应用壳、分列看板', path: '/components/search-filter' },
  { title: '通用与布局', count: `${countOf('general', 'layout')} 个`, desc: '按钮、卡片、应用框架、分隔面板', path: '/components/button' },
  { title: '数据录入', count: `${countOf('input')} 个`, desc: '表单、选择器、日期时间、上传', path: '/components/form' },
  { title: '数据展示', count: `${countOf('display')} 个`, desc: '表格、描述列表、树形、指标卡', path: '/components/table' },
  { title: 'Canvas 图表', count: '32 种', desc: '折线、柱状、环形、热力、K 线', path: '/chart/' },
]
</script>
