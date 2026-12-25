<!--
  案例 · 观测平台落地页（参考 Nuxt UI Theme Studio 的 Landing 视图复刻）
  由 product-landing 配方 scaffold 起步：保留骨架 9 段结构与四态矩阵，
  首屏改为居中双行标题 + 方块矩阵渐隐底纹 + 终端/拓扑预览窗，并在能力与定价之间插入指标带。
-->
<template>
  <!-- recipe: product-landing -->
  <div
    class="pl-page obs-page"
    :data-state="state"
    :aria-busy="state === 'loading' ? 'true' : 'false'"
  >
    <!-- deviation: navbar | 保留右侧登录与主操作两按钮结构；按钮不加 pill，让圆角令牌实时生效 -->
    <EvNavbar :items="navItems" :sticky="sticky" class="obs-nav">
      <template #logo>
        <a href="#top" class="obs-logo" aria-label="观澜首页">
          <svg class="obs-logo__mark" viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2.4" opacity="0.38" />
            <circle cx="12" cy="12" r="3.5" fill="currentColor" />
            <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
          </svg>
          <span class="obs-logo__text">观澜</span>
        </a>
      </template>
      <template #actions>
        <EvButton size="small" variant="ghost">登录</EvButton>
        <EvButton size="small" href="#pricing">免费试用</EvButton>
      </template>
    </EvNavbar>

    <div id="top" class="obs-hero-bg">
      <!-- deviation: hero | 居中双行双色标题 + 品牌色方块矩阵渐隐底 + 默认插槽终端/拓扑预览窗（替代右侧 aside） -->
      <EvHero
        title="少看十块看板 快十分钟排障"
        :description="heroCopy.description"
        align="center"
        :tinted="false"
        class="obs-hero"
      >
        <template #badge>
          <span class="obs-announce">
            <span class="obs-announce__dot" aria-hidden="true" />
            {{ heroCopy.badge }}
          </span>
        </template>
        <template #title>
          <span class="obs-hero__line">{{ heroLines[0] }}</span>
          <span class="obs-hero__accent">{{ heroLines[1] }}</span>
        </template>
        <template #actions>
          <EvButton size="large" href="#pricing">{{ heroCopy.primaryAction }}</EvButton>
          <EvButton size="large" variant="soft" href="#features">{{ heroCopy.secondaryAction }}</EvButton>
        </template>
        <template #default>
          <div class="obs-window" role="img" aria-label="观澜部署终端与实时服务拓扑预览">
            <div class="obs-window__bar">
              <span class="obs-window__dots" aria-hidden="true"><i /><i /><i /></span>
              <span class="obs-window__url">app.guanlan.cn/acme-prod</span>
              <span class="obs-window__live"><i aria-hidden="true" />华东 1 · 运行中</span>
            </div>
            <div class="obs-window__body">
              <div class="obs-term">
                <div class="obs-term__title">部署终端 — zsh</div>
                <ul class="obs-term__list">
                  <li class="is-cmd">$ guanlan deploy --region hz</li>
                  <li class="is-dim">→ 正在接入 OpenTelemetry 采集器…</li>
                  <li>→ 已识别 <strong>41 个服务</strong>、6 个集群</li>
                  <li>→ 基线模型预热完成，耗时 <strong>18 秒</strong></li>
                  <li>→ 实时吞吐 1.26 万条链路/秒 <span class="is-ok">✓</span></li>
                  <li class="is-ok">✓ 已上线：app.guanlan.cn</li>
                </ul>
              </div>
              <div class="obs-topo">
                <div class="obs-topo__head">
                  <span>实时服务拓扑</span>
                  <EvTag tone="success" size="small">正常</EvTag>
                </div>
                <svg class="obs-topo__svg" viewBox="0 0 420 170" aria-hidden="true">
                  <g stroke="var(--ev-border-color-dark)" stroke-width="1.5" fill="none">
                    <path d="M88 85 H172" />
                    <path d="M234 85 C268 85 272 41 300 41" />
                    <path d="M234 85 H300" />
                    <path d="M234 85 C268 85 272 129 300 129" />
                  </g>
                  <path class="obs-topo__pulse" d="M88 85 H172 M234 85 H300" stroke="var(--ev-color-primary)" stroke-width="2" fill="none" stroke-dasharray="5 6" />
                  <g class="obs-node">
                    <rect x="14" y="67" width="74" height="36" rx="8" />
                    <text x="51" y="90" text-anchor="middle">gateway</text>
                  </g>
                  <g class="obs-node is-accent">
                    <rect x="172" y="67" width="62" height="36" rx="8" />
                    <text x="203" y="90" text-anchor="middle">auth</text>
                  </g>
                  <g class="obs-node">
                    <rect x="300" y="25" width="104" height="32" rx="8" />
                    <text x="352" y="46" text-anchor="middle">billing</text>
                  </g>
                  <g class="obs-node">
                    <rect x="300" y="69" width="104" height="32" rx="8" />
                    <text x="352" y="90" text-anchor="middle">postgres</text>
                  </g>
                  <g class="obs-node is-warn">
                    <rect x="300" y="113" width="104" height="32" rx="8" />
                    <text x="352" y="134" text-anchor="middle">redis · 告警</text>
                  </g>
                </svg>
                <div class="obs-topo__foot">
                  <span class="obs-topo__metric"><b>99.995%</b> 可用率</span>
                  <span class="obs-topo__metric"><b>52ms</b> 查询耗时</span>
                  <span class="obs-topo__alert">auth 延迟超基线 24%</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </EvHero>
    </div>

    <EvSection v-if="state === 'default' || state === 'loading'" align="center" width="default">
      <EvLogoCloud v-if="state === 'default'" title="这些团队把线上观测交给了观澜" :items="clients" />
      <div v-else class="pl-skeleton pl-skeleton--logos" aria-hidden="true">
        <span v-for="i in 6" :key="i" class="pl-skeleton__logo" />
      </div>
    </EvSection>

    <EvSection
      id="features"
      eyebrow="产品能力"
      title="从点击到 SQL，一条链路看完整"
      description="把链路、指标和日志放进同一个查询里，少开几个排查用的标签页。"
      width="default"
    >
      <EvBento v-if="state === 'default'" :items="featureCards" :columns="3" bordered dense>
        <template #item="{ item }">
          <div class="obs-bento">
            <div class="obs-bento__head">
              <EvIcon :name="item.icon" :size="20" class="obs-bento__icon" />
              <p class="ev-bento__title">{{ item.title }}</p>
            </div>
            <p class="ev-bento__desc">{{ item.desc }}</p>
            <div v-if="item.spark" class="obs-bento__spark" aria-hidden="true">
              <svg viewBox="0 0 240 44" preserveAspectRatio="none">
                <path d="M0 32 L24 30 L48 33 L72 24 L96 27 L120 18 L144 21 L168 10 L192 15 L216 6 L240 8 L240 44 L0 44 Z" fill="var(--ev-color-primary)" opacity="0.12" />
                <path d="M0 32 L24 30 L48 33 L72 24 L96 27 L120 18 L144 21 L168 10 L192 15 L216 6 L240 8" fill="none" stroke="var(--ev-color-primary)" stroke-width="2" />
              </svg>
            </div>
          </div>
        </template>
      </EvBento>
      <div v-else-if="state === 'loading'" class="pl-state__loading" role="status">
        <p class="pl-state__text">正在加载产品能力与方案…</p>
        <div class="pl-skeleton pl-skeleton--cards" aria-hidden="true">
          <span v-for="i in 6" :key="i" class="pl-skeleton__card" />
        </div>
      </div>
      <div v-else-if="state === 'empty'" class="pl-state__empty">
        <p class="pl-state__text">暂时没有可展示的方案与能力。</p>
        <EvButton variant="primary" @click="refresh">刷新内容</EvButton>
      </div>
      <div v-else class="pl-state__error" role="alert">
        <p class="pl-state__text">页面内容加载失败，请稍后重试。</p>
        <EvButton variant="primary" @click="refresh">重新加载</EvButton>
      </div>
    </EvSection>

    <!-- deviation: section | 增加 #metrics 指标带（EvStatistic 四枚），对应导航「运行指标」锚点 -->
    <EvSection
      v-if="state === 'default' || state === 'loading'"
      id="metrics"
      eyebrow="运行指标"
      title="每天处理的数据，都是真实负载跑出来的"
      description="统计自客户生产集群过去 30 天的滚动窗口。"
      align="center"
      width="default"
    >
      <div v-if="state === 'default'" class="obs-metrics">
        <div v-for="m in metrics" :key="m.label" class="obs-metric">
          <EvStatistic :value="m.value" :label="m.label" align="center" />
        </div>
      </div>
      <div v-else class="pl-skeleton pl-skeleton--cards" aria-hidden="true">
        <span v-for="i in 4" :key="i" class="pl-skeleton__row" />
      </div>
    </EvSection>

    <EvSection
      v-if="state === 'default' || state === 'loading'"
      id="pricing"
      eyebrow="定价方案"
      title="按用量付费，不限坐席数"
      description="团队每个人都能看监控，只为实际接入的链路数据买单。"
      align="center"
      width="narrow"
    >
      <div v-if="state === 'default'" class="pl-pricing">
        <EvPricingCard v-for="plan in plans" :key="plan.title" v-bind="plan" />
      </div>
      <div v-else class="pl-skeleton pl-skeleton--pricing" aria-hidden="true">
        <span v-for="i in 3" :key="i" class="pl-skeleton__card pl-skeleton__card--tall" />
      </div>
    </EvSection>

    <EvSection
      v-if="state === 'default' || state === 'loading'"
      id="faq"
      eyebrow="常见问题"
      title="接入前常问的四件事"
      align="center"
      width="narrow"
    >
      <EvFaq v-if="state === 'default'" :items="faqs" :default-open="0" />
      <div v-else class="pl-skeleton pl-skeleton--faq" aria-hidden="true">
        <span v-for="i in 3" :key="i" class="pl-skeleton__row" />
      </div>
    </EvSection>

    <EvCta v-if="state === 'default'" title="午饭前接好第一条链路" description="填入 OpenTelemetry 接入地址，五分钟内看到实时拓扑。">
      <template #actions>
        <EvButton size="large" href="#pricing">免费开始</EvButton>
        <EvButton size="large" variant="dark">预约演示</EvButton>
      </template>
    </EvCta>

    <EvFooter
      soft
      logo-text="观澜"
      slogan="少翻页面，早下判断。"
      copyright="© 2026 观澜科技"
      :columns="footerColumns"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  /** 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变 */
  initialState: { type: String, default: 'default' },
  /** 导航吸顶；嵌入舞台或 iframe 时可关闭避免遮挡 */
  sticky: { type: Boolean, default: false },
})

const emit = defineEmits(['retry'])
const state = ref(props.initialState)

/** 四态切换：真实接入时按请求生命周期驱动 loading / default / empty / error */
async function load() {
  state.value = 'loading'
  state.value = 'default'
}

function refresh() {
  emit('retry')
  load()
}

const heroCopy = {
  badge: '2.4 版上线：根因定位到具体接口',
  description: '实时追踪每条请求的去向，在客户察觉之前找到拖慢它的那一跳。',
  primaryAction: '免费开始',
  secondaryAction: '在线演示',
}
const heroLines = ['少看十块看板', '快十分钟排障']

const navItems = ref([
  { label: '产品能力', href: '#features' },
  { label: '运行指标', href: '#metrics' },
  { label: '定价方案', href: '#pricing' },
])

const clients = ref(['云舟智造', '白鹭出行', '拓维数据', '北辰零售', '青松游戏', '远川科技'])

const featureCards = ref([
  { title: '异常雷达', desc: '对照你自己的每周同期节奏找异常，平均比阈值告警早 3–5 分钟提醒。', icon: 'alarm-line', tone: 'soft', span: 2, spark: true },
  { title: '服务拓扑图', desc: '根据真实请求自动连线，每次发版自动重绘。', icon: 'layers' },
  { title: '白话查链路', desc: '输入「结算为什么慢」，直接返回慢请求瀑布图。', icon: 'database-2-line' },
  { title: '版本对比', desc: '把两次发版的延迟曲线叠在一起，慢了多少直接定位到具体提交。', icon: 'git-branch-line', span: 2 },
  { title: '智能采样', desc: '报错链路 100% 保留，常规心跳请求自动抽稀，平均省下 60% 存储费。', icon: 'line-chart', span: 2 },
  { title: '复盘草稿', desc: '排查时点开过的图表，自动汇成一条时间线。', icon: 'book-open-line' },
])

const metrics = [
  { value: '31亿', label: '日均链路接入量' },
  { value: '52ms', label: '查询响应中位数' },
  { value: '99.995%', label: '接入可用性' },
  { value: '60%', label: '平均节省存储费' },
]

const plans = ref([
  {
    title: '体验版',
    description: '个人项目与小规模验证。',
    price: '¥0',
    features: ['每月 200 万条链路', '保留 7 天明细', '不限协作人数', '社区答疑群'],
    actionText: '免费开始',
  },
  {
    title: '团队版',
    description: '给跑在真实流量上的团队。',
    price: '¥599',
    badge: '团队首选',
    featured: true,
    features: ['每月 2.5 亿条链路', '保留 30 天明细', '包含异常雷达', '支持企业单点登录'],
    actionText: '试用 14 天',
  },
  {
    title: '企业版',
    description: '独立隔离与合规审计。',
    price: '定制',
    features: ['链路接入量不限', '支持私有云与 VPC 部署', '自定义保留周期与审计日志', '99.99% 可用性承诺'],
    actionText: '预约沟通',
  },
])

const faqs = ref([
  { question: '已有埋点需要重写吗？', answer: '不用。观澜直接兼容 OpenTelemetry 协议，把现有导出器地址改过来就能接入。' },
  { question: '业务流量暴涨时怎么计费？', answer: '超出套餐的链路按固定单价阶梯计费，不设惩罚性倍率，也可以提前设置每月费用上限。' },
  { question: '告警会不会刷爆群消息？', answer: '同一起故障引发的关联告警会合并成一条事件。一个数据库节点异常，只推一条通知。' },
  { question: '链路数据能留在自己机房吗？', answer: '可以。企业版支持部署在你们自己的 VPC 或私有云里，数据不出内网。' },
])

const footerColumns = ref([
  { title: '产品', links: [{ label: '产品能力', href: '#features' }, { label: '运行指标', href: '#metrics' }, { label: '定价方案', href: '#pricing' }] },
  { title: '开发者', links: [{ label: 'OTLP 接入', href: '#faq' }, { label: '命令行工具', href: '#top' }, { label: '服务状态', href: '#metrics' }] },
  { title: '公司', links: [{ label: '关于观澜', href: '#top' }, { label: '安全合规', href: '#faq' }, { label: '联系我们', href: '#pricing' }] },
])
</script>

<style scoped>
.obs-page {
  background: var(--ev-bg-page);
  color: var(--ev-text-primary);
}

.obs-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--ev-space-2);
  color: var(--ev-text-primary);
  text-decoration: none;
}
.obs-logo__mark {
  color: var(--ev-color-primary);
  flex-shrink: 0;
}
.obs-logo__text {
  font-size: var(--ev-font-size-lg);
  font-weight: var(--ev-font-weight-semibold);
  letter-spacing: -0.02em;
}

/* 品牌色方块矩阵 + 径向渐隐（取自 --ev-color-primary-rgb，随主题色联动） */
.obs-hero-bg {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
.obs-hero-bg::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image:
    linear-gradient(to right, rgba(var(--ev-color-primary-rgb), 0.11) 1.5px, transparent 1.5px),
    linear-gradient(to bottom, rgba(var(--ev-color-primary-rgb), 0.11) 1.5px, transparent 1.5px);
  background-size: 18px 18px;
  mask-image: radial-gradient(ellipse 70% 64% at 50% 32%, #000 22%, transparent 88%);
  -webkit-mask-image: radial-gradient(ellipse 70% 64% at 50% 32%, #000 22%, transparent 88%);
}

.obs-hero {
  padding-top: var(--ev-space-12);
  padding-bottom: var(--ev-space-10, 40px);
}
.obs-hero :deep(.ev-hero__title) {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: clamp(34px, 5.4vw, 76px);
  font-weight: 750;
  line-height: 1.16;
  letter-spacing: -0.02em;
  gap: var(--ev-space-1);
}
.obs-hero__accent {
  color: var(--ev-color-primary);
}
.obs-hero :deep(.ev-hero__description) {
  max-width: 44rem;
  margin-inline: auto;
  color: var(--ev-text-regular);
}

.obs-announce {
  display: inline-flex;
  align-items: center;
  gap: var(--ev-space-2);
  padding: var(--ev-space-1) var(--ev-space-3);
  border-radius: 999px;
  background: var(--ev-bg-soft);
  border: 1px solid var(--ev-border-color-light);
  color: var(--ev-text-primary);
  font-size: var(--ev-font-size-sm);
  font-weight: 500;
}
.obs-announce__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ev-color-primary);
  box-shadow: 0 0 0 4px rgba(var(--ev-color-primary-rgb), 0.16);
}

/* Hero 下方终端 + 拓扑窗口 */
.obs-window {
  width: min(100%, 58rem);
  margin: var(--ev-space-8) auto 0;
  text-align: left;
  background: var(--ev-bg-container);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-xl);
  box-shadow: 0 24px 60px -32px rgba(var(--ev-color-primary-rgb), 0.28), 0 8px 24px -16px rgba(15, 23, 42, 0.12);
  overflow: hidden;
}
.obs-window__bar {
  display: flex;
  align-items: center;
  gap: var(--ev-space-3);
  padding: var(--ev-space-3) var(--ev-space-4);
  border-bottom: 1px solid var(--ev-border-color-light);
  background: var(--ev-bg-soft);
}
.obs-window__dots {
  display: inline-flex;
  gap: 6px;
}
.obs-window__dots i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ev-border-color-dark);
  opacity: 0.55;
}
.obs-window__url {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}
.obs-window__live {
  display: inline-flex;
  align-items: center;
  gap: var(--ev-space-1);
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}
.obs-window__live i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ev-color-primary);
}
.obs-window__body {
  display: grid;
  grid-template-columns: 5fr 7fr;
  gap: var(--ev-space-4);
  padding: var(--ev-space-4);
}

.obs-term {
  border-radius: var(--ev-radius-lg);
  background: var(--ev-bg-soft);
  border: 1px solid var(--ev-border-color-light);
  padding: var(--ev-space-4);
}
.obs-term__title {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
  margin-bottom: var(--ev-space-3);
}
.obs-term__list {
  list-style: none;
  margin: 0;
  padding: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--ev-font-size-xs);
  line-height: 2;
  color: var(--ev-text-primary);
}
.obs-term__list .is-cmd {
  color: var(--ev-color-primary);
  font-weight: 700;
  margin-bottom: var(--ev-space-2);
}
.obs-term__list .is-dim {
  color: var(--ev-text-secondary);
}
.obs-term__list .is-ok {
  color: var(--ev-color-primary);
  font-weight: 600;
}
.obs-term__list strong {
  font-weight: 600;
}

.obs-topo {
  display: flex;
  flex-direction: column;
  border-radius: var(--ev-radius-lg);
  border: 1px solid var(--ev-border-color-light);
  padding: var(--ev-space-4);
  background: var(--ev-bg-page);
}
.obs-topo__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--ev-font-size-sm);
  font-weight: 600;
}
.obs-topo__svg {
  width: 100%;
  height: auto;
  margin: var(--ev-space-2) 0;
}
.obs-node rect {
  fill: var(--ev-bg-soft);
  stroke: var(--ev-border-color-dark);
  stroke-width: 1.2;
}
.obs-node text {
  fill: var(--ev-text-primary);
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.obs-node.is-accent rect {
  stroke: var(--ev-color-primary);
  stroke-width: 2;
  fill: rgba(var(--ev-color-primary-rgb), 0.1);
}
.obs-node.is-warn rect {
  stroke: var(--ev-color-primary);
  stroke-dasharray: 3 3;
}
.obs-topo__pulse {
  animation: obs-dash 2.4s linear infinite;
}
@keyframes obs-dash {
  to { stroke-dashoffset: -22; }
}
.obs-topo__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ev-space-2);
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
  border-top: 1px dashed var(--ev-border-color-light);
  padding-top: var(--ev-space-3);
}
.obs-topo__metric b {
  color: var(--ev-text-primary);
}
.obs-topo__alert {
  color: var(--ev-color-primary);
  font-weight: 600;
}

.obs-bento {
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-2);
  height: 100%;
}
.obs-bento__head {
  display: flex;
  align-items: center;
  gap: var(--ev-space-2);
}
.obs-bento__icon {
  color: var(--ev-color-primary);
  flex-shrink: 0;
}
.obs-bento .ev-bento__title {
  margin: 0;
}
.obs-bento .ev-bento__desc {
  margin: 0;
}
.obs-bento__spark {
  margin-top: auto;
  padding-top: var(--ev-space-3);
}
.obs-bento__spark svg {
  display: block;
  width: 100%;
  height: 44px;
}

.obs-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--ev-space-4);
  padding: var(--ev-space-6);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-xl);
  background: var(--ev-bg-soft);
}
.obs-metric {
  display: flex;
  justify-content: center;
}

.pl-pricing {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: var(--ev-space-4);
  align-items: stretch;
}
.pl-state__loading,
.pl-state__empty,
.pl-state__error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--ev-space-4);
  text-align: center;
}
.pl-state__empty,
.pl-state__error {
  padding: var(--ev-space-6);
  background: var(--ev-bg-container);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-lg);
}
.pl-state__text {
  margin: 0;
  font-size: var(--ev-font-size-md);
  color: var(--ev-text-secondary);
}
.pl-skeleton {
  display: grid;
  gap: var(--ev-space-4);
  width: 100%;
}
.pl-skeleton--logos {
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
}
.pl-skeleton--cards {
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
}
.pl-skeleton--pricing {
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
}
.pl-skeleton--faq {
  gap: var(--ev-space-3);
}
.pl-skeleton__logo {
  height: 20px;
  background: var(--ev-border-color-light);
  border-radius: var(--ev-radius-sm);
}
.pl-skeleton__card {
  height: 120px;
  background: var(--ev-bg-soft);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-lg);
}
.pl-skeleton__card--tall {
  height: 240px;
}
.pl-skeleton__row {
  height: 52px;
  background: var(--ev-bg-soft);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-md);
}

@media (max-width: 900px) {
  .obs-window__body {
    grid-template-columns: 1fr;
  }
  .obs-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: var(--ev-space-4);
  }
}
@media (prefers-reduced-motion: reduce) {
  .obs-topo__pulse {
    animation: none;
  }
}
</style>
