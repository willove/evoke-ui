<!--
  案例 · SaaS 产品站（参考 Nuxt UI Theme Studio 的 SaaS 视图形态：落地页 / 定价 / 文档 / 博客 四合一切换）
  未单独套用 product-landing 的原因：这是一个多子页产品站外壳，首页之外还包含定价对比表、三栏文档与博客筛选页；
  首页子页仍使用 EvHero + EvBento + EvSection 等 evoke-ui 组件，宽度档位统一走 default / narrow。
-->
<template>
  <div class="sb-page">
    <EvNavbar :items="[]" :sticky="false" logo-text="表序">
      <template #actions>
        <EvButton size="small" variant="ghost" @click="switchTab('docs')">看文档</EvButton>
        <EvButton size="small" @click="switchTab('pricing')">免费注册</EvButton>
      </template>
    </EvNavbar>
    <div class="sb-subbar">
      <div class="sb-subbar__inner ev-container" role="tablist" aria-label="产品站子页面">
        <button
          v-for="t in siteTabs"
          :key="t.value"
          type="button"
          role="tab"
          class="sb-subnav__btn"
          :class="{ 'is-active': tab === t.value }"
          :aria-selected="tab === t.value"
          @click="switchTab(t.value)"
        >{{ t.label }}</button>
      </div>
    </div>

    <!-- 子页 1：产品首页 -->
    <template v-if="tab === 'home'">
      <EvHero
        title="把散落的表格，变成自动流转的业务"
        description="不用写宏，也不用每天催进度：表序把填报、审批与汇总放进同一张在线表里。"
        align="left"
        tinted
        class="sb-hero"
      >
        <template #badge>
          <EvTag tone="primary" size="small" icon="flashlight-line">多维表格 2.0 · 自动化规则上线</EvTag>
        </template>
        <template #actions>
          <EvButton size="large" @click="switchTab('pricing')">免费开始</EvButton>
          <EvButton size="large" variant="outline" href="#home-features">看看能力</EvButton>
        </template>
        <template #aside>
          <EvCard class="sb-mini" tone="soft">
            <div class="sb-mini__head">
              <span class="sb-mini__title">本周客户跟进表</span>
              <EvTag size="small" :tone="doneCount === homeRows.length ? 'success' : 'neutral'">已完成 {{ doneCount }}/{{ homeRows.length }}</EvTag>
            </div>
            <div class="sb-mini__progress" aria-hidden="true">
              <i :style="{ width: `${(doneCount / homeRows.length) * 100}%` }" />
            </div>
            <ul class="sb-mini__list">
              <li v-for="row in homeRows" :key="row.name" class="sb-mini__row">
                <div>
                  <div class="sb-mini__name">{{ row.name }}</div>
                  <div class="sb-mini__owner">负责人：{{ row.owner }}</div>
                </div>
                <div class="sb-mini__right">
                  <EvTag size="small" :tone="row.done ? 'success' : 'warning'">{{ row.done ? '已跟进' : '待跟进' }}</EvTag>
                  <EvSwitch v-model="row.done" :aria-label="`切换 ${row.name} 跟进状态`" />
                </div>
              </li>
            </ul>
            <p class="sb-mini__tip">拨动右侧开关试试：状态变更会实时同步给负责人。</p>
          </EvCard>
        </template>
      </EvHero>

      <EvSection id="home-features" eyebrow="核心能力" title="少建三张表，少开五次会" description="把最耗时间的收集和汇总工作交给规则。" width="default">
        <EvBento :items="homeFeatures" :columns="3" bordered dense />
      </EvSection>

      <EvSection eyebrow="怎么开始" title="三步，把旧 Excel 搬上来" width="default">
        <div class="sb-steps">
          <div v-for="s in homeSteps" :key="s.num" class="sb-step">
            <span class="sb-step__num">{{ s.num }}</span>
            <h3 class="sb-step__title">{{ s.title }}</h3>
            <p class="sb-step__desc">{{ s.desc }}</p>
          </div>
        </div>
      </EvSection>

      <EvCta title="让下一张协作表自己跑起来" description="免费版包含 3 张协作表与基础自动化，团队满 5 人再升级也不迟。">
        <template #actions>
          <EvButton size="large" @click="switchTab('pricing')">免费开始</EvButton>
          <EvButton size="large" variant="dark" @click="switchTab('docs')">接入 API</EvButton>
        </template>
      </EvCta>
    </template>

    <!-- 子页 2：定价页 -->
    <template v-else-if="tab === 'pricing'">
      <EvSection eyebrow="定价方案" title="按自动化次数计费，不按人头收费" description="表格查看和评论永久免费，只有自动化执行占用额度。" width="default" align="center">
        <div class="sb-pricing">
          <EvPricingCard v-for="p in plans" :key="p.title" v-bind="p" @action="onPlanAction(p)" />
        </div>
      </EvSection>

      <EvSection eyebrow="功能对比" title="把差异摊开看" width="default">
        <EvComparisonTable :columns="planColumns" :rows="planRows" />
      </EvSection>

      <EvSection eyebrow="常见问题" title="付费前想了解的几件事" width="narrow" align="center">
        <EvFaq :items="pricingFaqs" :default-open="0" />
      </EvSection>
    </template>

    <!-- 子页 3：开发文档页 -->
    <template v-else-if="tab === 'docs'">
      <EvSection width="default">
        <div class="sb-docs">
          <nav class="sb-docs-nav" aria-label="文档章节">
            <p class="sb-docs-nav__group">开始使用</p>
            <button
              v-for="d in docsList"
              :key="d.key"
              type="button"
              class="sb-docs-nav__item"
              :class="{ 'is-active': docKey === d.key }"
              @click="docKey = d.key"
            >{{ d.label }}</button>
            <p class="sb-docs-nav__group">参考</p>
            <a class="sb-docs-nav__link" href="#doc-sec-1">请求参数</a>
            <a class="sb-docs-nav__link" href="#doc-sec-2">返回示例</a>
          </nav>

          <EvArticle
            :key="activeDoc.key"
            :title="activeDoc.title"
            :description="activeDoc.lead"
            eyebrow="开发文档"
            :date="activeDoc.updated"
            read-time="3 分钟阅读"
          >
            <h2 id="doc-sec-1">请求参数</h2>
            <p>{{ activeDoc.paramNote }}</p>
            <ul>
              <li><code>table_id</code>：目标数据表 ID，必填，字符串类型。</li>
              <li><code>records</code>：要写入或更新的记录数组，单次最多 500 条。</li>
              <li><code>dry_run</code>：可选布尔值，设为 true 时只校验不落库。</li>
            </ul>
            <h2 id="doc-sec-2">返回示例</h2>
            <p>成功时返回已写入记录的主键与版本号，方便客户端做增量同步。</p>
            <EvCodeBlock :code="activeDoc.code" :language="activeDoc.lang" title="响应示例" />
          </EvArticle>

          <nav class="sb-docs-toc" aria-label="本页目录">
            <p class="sb-docs-toc__title">本页目录</p>
            <a href="#doc-sec-1">请求参数</a>
            <a href="#doc-sec-2">返回示例</a>
          </nav>
        </div>
      </EvSection>
    </template>

    <!-- 子页 4：产品博客页 -->
    <template v-else>
      <EvSection eyebrow="产品博客" title="关于协作、表格与团队效率" description="分享我们自己的复盘，也记录客户怎么用表序改造旧流程。" width="default">
        <div class="sb-blog-filter">
          <EvTabs v-model="blogFilter" :items="blogTabs" size="small" />
        </div>
        <div class="sb-blog-grid">
          <EvArticleCard
            v-for="post in filteredPosts"
            :key="post.title"
            :title="post.title"
            :excerpt="post.excerpt"
            :date="post.date"
            :tags="post.tags"
            :icon="post.icon"
          />
        </div>
      </EvSection>
    </template>

    <EvFooter
      soft
      logo-text="表序"
      slogan="让表格替人跑流程。"
      copyright="© 2026 表序科技"
      :columns="footerColumns"
    />

    <EvModal :model-value="!!selectedPlan" title="方案咨询" width="480px" @update:model-value="selectedPlan = null">
      <p class="sb-modal-p">已为你预选「{{ selectedPlan?.title }}」。这是本地演示弹窗，真实接入时可在这里跳转注册或联系销售。</p>
      <template #footer>
        <EvButton variant="ghost" @click="selectedPlan = null">关闭</EvButton>
        <EvButton @click="selectedPlan = null">好的</EvButton>
      </template>
    </EvModal>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const tab = ref('home')
const siteTabs = [
  { label: '产品首页', value: 'home' },
  { label: '定价', value: 'pricing' },
  { label: '文档', value: 'docs' },
  { label: '博客', value: 'blog' },
]

function switchTab(next) {
  tab.value = next
  if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
}

const homeRows = ref([
  { name: '华东区经销商季度补货', owner: '陈一', done: true },
  { name: '双十一售后工单复盘', owner: '林双', done: false },
  { name: '新店开业物料确认单', owner: '周可', done: false },
])
const doneCount = computed(() => homeRows.value.filter((r) => r.done).length)

const homeFeatures = [
  { title: '自动化规则不用写代码', desc: '「当状态变为已确认，就把这一行同步到总表并通知财务」——三步点选就能配好，支持 40 多种触发条件。', span: 2, tone: 'soft' },
  { title: '多视图同源', desc: '同一份数据按权限切看板、甘特或表单视图。' },
  { title: '字段级权限与操作留痕', desc: '谁能改单价、谁能看成本列，精确到列配置；每一次改动都有快照可回滚，审计导出直接交给财务。', span: 3 },
]

const homeSteps = [
  { num: '01', title: '拖入旧表格', desc: '支持 xlsx、csv 直接导入，自动识别字段类型与下拉选项。' },
  { num: '02', title: '配置流转规则', desc: '从模板市场挑一套现成的审批或提醒规则，改成自己的条件。' },
  { num: '03', title: '发给团队填报', desc: '外协人员无需注册也能按链接填报，后台实时汇总。' },
]

const plans = [
  {
    title: '起步版',
    description: '小团队跑通第一张流程表。',
    price: '¥0',
    features: ['3 张协作表', '每月 1,000 次自动化', '7 天历史快照', '基础表单收集'],
    actionText: '免费开始',
  },
  {
    title: '团队版',
    description: '多部门一起协作的主力版本。',
    price: '¥199',
    badge: '最受欢迎',
    featured: true,
    features: ['协作表数量不限', '每月 5 万次自动化', '字段级权限', '无限历史版本回溯'],
    actionText: '试用 30 天',
  },
  {
    title: '旗舰版',
    description: '集团级权限与专属部署。',
    price: '定制',
    features: ['每月 50 万次自动化', '私有化 / 专有云部署', '企业微信与钉钉深度集成', '专属实施顾问'],
    actionText: '咨询方案',
  },
]

const selectedPlan = ref(null)
function onPlanAction(plan) {
  selectedPlan.value = plan
}

const planColumns = [
  { label: '起步版' },
  { label: '团队版', note: '推荐', featured: true },
  { label: '旗舰版' },
]
const planRows = [
  { label: '每月自动化次数', values: ['1,000 次', '50,000 次', '500,000 次起'] },
  { label: '字段级权限', values: [false, true, true] },
  { label: '历史版本保留', values: ['7 天', '不限', '不限'] },
  { label: '私有化部署', values: [false, false, true] },
  { label: '专属实施顾问', values: [false, false, true] },
]

const pricingFaqs = [
  { question: '免费版会自动到期吗？', answer: '不会。起步版永久免费，只在自动化次数用完后暂停当月自动规则，表格本身照常读写。' },
  { question: '自动化失败会扣次数吗？', answer: '不会。只有成功执行的动作才计入额度，失败的执行可以在运行日志里一键重试。' },
  { question: '能随时导出回 Excel 吗？', answer: '随时都可以。所有数据支持一键导出 xlsx，格式和附件链接完整保留。' },
]

const docKey = ref('quickstart')
const docsList = [
  {
    key: 'quickstart',
    label: '5 分钟写入第一条数据',
    title: '用 REST API 写入第一条记录',
    lead: '不需要装 SDK，用一行 curl 就能把业务数据写进表序，并在网页里实时看到新行出现。',
    updated: '2026-12-20',
    paramNote: '把接口地址中的域名替换为你的专属空间域名，并在请求头里带上 Bearer Token。示例命令可以直接在终端运行：',
    lang: 'shell',
    code: `curl -X POST https://api.biaoxu.cn/v2/tables/tbl_8x2/records \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"records":[{"name":"新客户A","status":"待跟进"}]}'`,
  },
  {
    key: 'auth',
    label: 'Token 与权限范围',
    title: 'API 鉴权与最小权限原则',
    lead: '表序支持空间级和个人级两种访问令牌，建议给自动化脚本单独签发只读或单表写权限的 Token。',
    updated: '2026-12-16',
    paramNote: '鉴权请求头使用标准 Authorization Bearer 格式，推荐把 Token 存放在环境变量而不是写死在脚本里：',
    lang: 'shell',
    code: `export BIAOXU_TOKEN="bx_live_9f2c..."
curl https://api.biaoxu.cn/v2/tables/tbl_8x2/schema \\
  -H "Authorization: Bearer $BIAOXU_TOKEN"`,
  },
  {
    key: 'webhook',
    label: 'Webhook 事件回调',
    title: '监听记录变更事件',
    lead: '当表格里的行被修改或新增时，表序会在 3 秒内把变更推送到你的回调地址，适合对接内部审批系统。',
    updated: '2026-12-12',
    paramNote: '回调请求体会附带事件类型、表 ID 和变更后的字段快照，建议使用签名头校验来源：',
    lang: 'json',
    code: `{
  "event": "record.updated",
  "table_id": "tbl_8x2",
  "record_id": "rec_1024",
  "changes": { "status": "已确认" }
}`,
  },
]
const activeDoc = computed(() => docsList.find((d) => d.key === docKey.value) || docsList[0])

const blogFilter = ref('all')
const blogTabs = [
  { label: '全部', value: 'all' },
  { label: '客户实践', value: 'case' },
  { label: '产品笔记', value: 'note' },
]
const blogPosts = [
  { cat: 'case', title: '一家连锁零售企业如何把 37 张周报合成 1 张看板', excerpt: '从 12 个区域经理每周收表，到门店扫码自动填报，复盘这次流程瘦身的前后对比。', date: '2026-12-18', tags: ['零售', '客户实践'], icon: 'line-chart' },
  { cat: 'note', title: '为什么我们坚持自动化不按人头收费', excerpt: '按坐席收费会让团队不敢把工具分享给一线同事，聊聊我们看到的计费错位问题。', date: '2026-12-09', tags: ['定价思考'], icon: 'wallet' },
  { cat: 'case', title: '工程团队的设备巡检表：离线填报是怎么做到的', excerpt: '地下机房没有信号也能先填表，网络恢复后自动合并冲突，介绍背后的版本向量设计。', date: '2026-11-28', tags: ['离线协作', '工程'], icon: 'settings' },
  { cat: 'note', title: '表序 2.0 自动化引擎升级说明', excerpt: '把定时轮询改为事件驱动之后，规则触发延迟中位数从 20 秒降到了 1.4 秒。', date: '2026-11-15', tags: ['产品更新'], icon: 'code' },
]
const filteredPosts = computed(() => blogPosts.filter((p) => blogFilter.value === 'all' || p.cat === blogFilter.value))

const footerColumns = [
  { title: '产品', links: [{ label: '核心能力', href: '#home-features' }, { label: '定价', href: '#' }] },
  { title: '资源', links: [{ label: '开发文档', href: '#doc-sec-1' }, { label: '常见问题', href: '#' }] },
]
</script>

<style scoped>
.sb-page {
  min-height: 100%;
  background: var(--ev-bg-page);
  color: var(--ev-text-primary);
}

.sb-subbar {
  border-bottom: 1px solid var(--ev-border-color-light);
  background: var(--ev-bg-container);
}
.sb-subbar__inner {
  display: flex;
  align-items: center;
  gap: var(--ev-space-2);
  padding-top: var(--ev-space-2);
  padding-bottom: var(--ev-space-2);
}
.sb-subnav__btn {
  height: 32px;
  padding: 0 var(--ev-space-3);
  border: 0;
  border-radius: var(--ev-radius-md);
  background: transparent;
  color: var(--ev-text-secondary);
  font-size: var(--ev-font-size-sm);
  cursor: pointer;
}
.sb-subnav__btn:hover {
  color: var(--ev-text-primary);
  background: var(--ev-fill-1);
}
.sb-subnav__btn.is-active {
  color: var(--ev-color-primary);
  background: rgba(var(--ev-color-primary-rgb), 0.1);
  font-weight: 600;
}

.sb-mini {
  width: 100%;
  text-align: left;
}
.sb-mini__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ev-space-2);
  margin-bottom: var(--ev-space-3);
}
.sb-mini__title {
  font-weight: 600;
  font-size: var(--ev-font-size-sm);
}
.sb-mini__progress {
  height: 6px;
  border-radius: 999px;
  background: var(--ev-fill-2);
  overflow: hidden;
  margin-bottom: var(--ev-space-4);
}
.sb-mini__progress i {
  display: block;
  height: 100%;
  background: var(--ev-color-primary);
  transition: width 0.2s ease;
}
.sb-mini__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-2);
}
.sb-mini__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ev-space-2);
  padding: var(--ev-space-3);
  border-radius: var(--ev-radius-md);
  background: var(--ev-bg-container);
  border: 1px solid var(--ev-border-color-light);
}
.sb-mini__name {
  font-size: var(--ev-font-size-sm);
  font-weight: 500;
}
.sb-mini__owner {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
  margin-top: 2px;
}
.sb-mini__right {
  display: inline-flex;
  align-items: center;
  gap: var(--ev-space-2);
  flex-shrink: 0;
}
.sb-mini__tip {
  margin: var(--ev-space-3) 0 0;
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}

.sb-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ev-space-5);
}
.sb-step {
  border-top: 2px solid var(--ev-color-primary);
  padding-top: var(--ev-space-4);
}
.sb-step__num {
  font-size: var(--ev-font-size-sm);
  font-weight: 700;
  color: var(--ev-color-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.sb-step__title {
  margin: var(--ev-space-2) 0;
  font-size: var(--ev-font-size-lg);
}
.sb-step__desc {
  margin: 0;
  font-size: var(--ev-font-size-sm);
  line-height: 1.7;
  color: var(--ev-text-secondary);
}

.sb-pricing {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: var(--ev-space-4);
  align-items: stretch;
}

.sb-docs {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr) 140px;
  gap: var(--ev-space-6);
  align-items: start;
}
.sb-docs-nav,
.sb-docs-toc {
  position: sticky;
  top: var(--ev-space-4);
}
.sb-docs-nav {
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-1);
  padding: var(--ev-space-3);
  border-radius: var(--ev-radius-lg);
  background: var(--ev-bg-soft);
}
.sb-docs-nav__group {
  margin: var(--ev-space-2) var(--ev-space-2) var(--ev-space-1);
  font-size: var(--ev-font-size-xs);
  font-weight: 600;
  color: var(--ev-text-secondary);
}
.sb-docs-nav__item {
  text-align: left;
  padding: var(--ev-space-2) var(--ev-space-3);
  border: 0;
  border-radius: var(--ev-radius-sm);
  background: transparent;
  color: var(--ev-text-regular);
  font-size: var(--ev-font-size-sm);
  cursor: pointer;
}
.sb-docs-nav__item.is-active {
  background: var(--ev-bg-container);
  color: var(--ev-color-primary);
  font-weight: 600;
  box-shadow: var(--ev-shadow-1);
}
.sb-docs-nav__link,
.sb-docs-toc a {
  display: block;
  padding: var(--ev-space-2) var(--ev-space-3);
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
  text-decoration: none;
}
.sb-docs-nav__link:hover,
.sb-docs-toc a:hover {
  color: var(--ev-color-primary);
}
.sb-docs-toc__title {
  margin: 0 0 var(--ev-space-2) var(--ev-space-3);
  font-size: var(--ev-font-size-xs);
  font-weight: 600;
}

.sb-blog-filter {
  margin-bottom: var(--ev-space-5);
}
.sb-blog-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-4);
}
.sb-modal-p {
  margin: 0;
  line-height: 1.75;
  color: var(--ev-text-regular);
}

@media (max-width: 1100px) {
  .sb-docs {
    grid-template-columns: 180px minmax(0, 1fr);
  }
  .sb-docs-toc {
    display: none;
  }
}
@media (max-width: 860px) {
  .sb-steps,
  .sb-blog-grid,
  .sb-docs {
    grid-template-columns: 1fr;
  }
  .sb-docs-nav {
    position: static;
  }
}
</style>
