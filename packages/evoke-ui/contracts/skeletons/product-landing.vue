<!--
  骨架 · 产品落地页（product-landing）
  主任务：用一句话价值主张 + 主次动作收口，把访客带到试用/预约。
  用法：由 evoke scaffold 从计划生成；只替换文案、数据数组与链接，不要重写整页区块顺序。
  不要：页面私写像素 max-width；标题与主体分属两个容器；首屏堆多个等权主按钮。
-->
<template>
  <!-- recipe: product-landing -->
  <div
    class="pl-page"
    :data-state="state"
    :aria-busy="state === 'loading' ? 'true' : 'false'"
  >
    <EvNavbar :items="navItems" logo-text="积云数合" sticky>
      <template #actions>
        <EvThemeToggle />
        <EvButton size="small" variant="soft">登录</EvButton>
        <EvButton size="small" pill icon-right="arrow-right" href="#pricing">免费试用</EvButton>
      </template>
    </EvNavbar>

    <EvHero
      title="让数据安静地工作，决策自然发生"
      description="从数据源到看板一条线打通：实时同步、自助分析、智能告警，团队每天少开一场对数会。"
      align="left"
      reveal
    >
      <template #badge>
        <EvTag tone="primary" size="small" icon="flashlight-line">全新 2.0 · 实时同步延迟 12ms</EvTag>
      </template>
      <template #actions>
        <EvButton size="large" pill icon-right="arrow-right" href="#pricing">免费开始</EvButton>
        <EvButton size="large" variant="outline" href="#features">了解产品</EvButton>
      </template>
      <template #aside>
        <EvCard class="pl-shot" tone="soft">
          <div class="pl-shot__head">
            <span class="pl-shot__title">本周经营概览</span>
            <EvTag tone="success" size="small" icon="arrow-up">12.4%</EvTag>
          </div>
          <div class="pl-shot__metrics">
            <EvStatistic value="¥1,284,000" label="本周净收入" />
            <EvStatistic value="12ms" label="平均查询" />
          </div>
          <div class="pl-shot__bars" aria-hidden="true">
            <span v-for="(h, i) in bars" :key="i" class="pl-shot__bar" :style="{ height: `${h}%` }" />
          </div>
          <div class="pl-shot__foot">
            <EvTag tone="primary" size="small" icon="check-line">同步完成 · 3 个数据源</EvTag>
          </div>
        </EvCard>
      </template>
    </EvHero>

    <EvSection v-if="state === 'default' || state === 'loading'" align="center" width="default">
      <EvLogoCloud v-if="state === 'default'" title="超过 2,000 个团队的日常数据工作跑在积云数合上" :items="clients" />
      <div v-else class="pl-skeleton pl-skeleton--logos" aria-hidden="true">
        <span v-for="i in 6" :key="i" class="pl-skeleton__logo" />
      </div>
    </EvSection>

    <EvSection
      id="features"
      eyebrow="产品能力"
      title="从数据源到决策，一条线打通"
      description="六个模块覆盖数据团队八成日常工作，剩下的两成交给开放 API。"
      width="default"
    >
      <EvBento v-if="state === 'default'" :items="featureCards" :columns="3" dense />
      <div v-else-if="state === 'loading'" class="pl-state__loading" role="status">
        <p class="pl-state__text">正在加载页面内容…</p>
        <div class="pl-skeleton pl-skeleton--cards" aria-hidden="true">
          <span v-for="i in 6" :key="i" class="pl-skeleton__card" />
        </div>
      </div>
      <div v-else-if="state === 'empty'" class="pl-state__empty">
        <p class="pl-state__text">暂时没有可展示的方案与能力，稍后刷新查看。</p>
        <EvButton variant="primary" @click="refresh">刷新内容</EvButton>
      </div>
      <div v-else class="pl-state__error" role="alert">
        <p class="pl-state__text">页面内容加载失败，请稍后重试。</p>
        <EvButton variant="primary" @click="refresh">重新加载</EvButton>
      </div>
    </EvSection>

    <EvSection
      id="pricing"
      eyebrow="定价"
      title="按团队规模选择，随时升级"
      description="所有付费方案都包含 14 天全功能试用，不需要绑定信用卡。"
      align="center"
      width="narrow"
      v-if="state === 'default' || state === 'loading'"
    >
      <div v-if="state === 'default'" class="pl-pricing">
        <EvPricingCard v-for="plan in plans" :key="plan.title" v-bind="plan" />
      </div>
      <div v-else class="pl-skeleton pl-skeleton--pricing" aria-hidden="true">
        <span v-for="i in 3" :key="i" class="pl-skeleton__card pl-skeleton__card--tall" />
      </div>
    </EvSection>

    <EvSection
      id="faq"
      eyebrow="常见问题"
      title="购买之前，你可能想知道"
      align="center"
      width="narrow"
      v-if="state === 'default' || state === 'loading'"
    >
      <EvFaq v-if="state === 'default'" :items="faqs" :default-open="0" />
      <div v-else class="pl-skeleton pl-skeleton--faq" aria-hidden="true">
        <span v-for="i in 3" :key="i" class="pl-skeleton__row" />
      </div>
    </EvSection>

    <EvCta v-if="state === 'default'" title="把下一份报表交给积云数合" description="14 天全功能试用，免费版永久可用。">
      <template #actions>
        <EvButton size="large" pill icon="download">免费开始</EvButton>
        <EvButton size="large" pill variant="dark" icon="chat-3-line">预约演示</EvButton>
      </template>
    </EvCta>

    <EvFooter
      soft
      logo-text="积云数合"
      slogan="让数据安静地工作。"
      copyright="© 2026 积云数合"
      :columns="footerColumns"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  /** 初始状态入口：仅服务状态演示与验收；默认 default 时行为不变 */
  initialState: { type: String, default: 'default' },
})

const emit = defineEmits(['retry'])
const state = ref(props.initialState)

/**
 * @fill 换成真实请求；三态由请求结果决定：
 * 请求中 → 'loading'；成功且有方案/能力数据 → 'default'；无数据 → 'empty'；catch → 'error'
 */
async function load() {
  state.value = 'loading'
  state.value = 'default'
}

/** 空态刷新与错误态重试共用：通知宿主后重新加载 */
function refresh() {
  emit('retry')
  load()
}

// @fill 换成你的导航、能力、方案、常见问题与页脚链接
const navItems = ref([
  { label: '产品', href: '#features' },
  { label: '定价', href: '#pricing' },
  { label: '常见问题', href: '#faq' },
])

const clients = ref(['栖云智造', '白泽数据', '拾贝科技', '南杉资本', '临港工场', '远山出行', '青梧网络', 'DeepRoot'])

const featureCards = ref([
  { title: '实时数据同步', desc: '主流数据库与 SaaS 应用即插即用，增量同步延迟低至毫秒级。', tone: 'primary', span: 2, icon: 'database-2-line' },
  { title: '自助式分析', desc: '拖拽完成透视与归因，常用看板保存成模板，一键共享给团队。', icon: 'bar-chart-box-line' },
  { title: '可视化大屏', desc: '为展厅与值班场景设计的投屏模板，远距离阅读依然清晰。', tone: 'dark', icon: 'brush-line' },
  { title: '智能告警', desc: '阈值、同环比与异常波动三套规则，告警只发一次，噪声自动静默。', tone: 'soft', icon: 'alarm-line' },
  { title: '开放 API', desc: '同步、查询、告警全部提供 REST 与 SDK，一个下午即可嵌入自己的系统。', span: 2, icon: 'code-line' },
  { title: '多地域部署', desc: '数据驻留与合规策略按地域配置，跨境团队共享同一份指标口径。', icon: 'earth-line' },
])

const plans = ref([
  {
    title: '免费版',
    description: '个人与小型试点，够用再升级。',
    price: '¥0',
    features: ['3 个数据源', '每月 10 万行同步', '社区支持'],
    actionText: '免费开始',
  },
  {
    title: '团队版',
    description: '为增长期团队准备的完整能力。',
    price: '¥299',
    badge: '最受欢迎',
    featured: true,
    features: ['数据源不限', '每月 5,000 万行同步', '实时协同与细粒度权限', '工单支持 24 小时响应'],
    actionText: '开始 14 天试用',
  },
  {
    title: '企业版',
    description: '私有化部署与专属服务。',
    price: '定制',
    features: ['私有化部署', 'SSO 与操作审计', 'SLA 99.99%', '专属客户成功经理'],
    actionText: '联系销售',
  },
])

const faqs = ref([
  { question: '接入需要多长时间？', answer: '常见数据库与 SaaS 应用提供现成连接器，通常半小时内可以完成第一个数据源同步。' },
  { question: '免费版有什么限制？', answer: '免费版包含 3 个数据源与每月 10 万行同步额度，适合个人与小型试点，随时可以升级。' },
  { question: '支持私有化部署吗？', answer: '企业版支持私有化与混合部署，可按地域配置数据驻留、SSO 与操作审计。' },
])

const footerColumns = ref([
  { title: '产品', links: [{ label: '产品能力', href: '#features' }, { label: '定价', href: '#pricing' }, { label: '常见问题', href: '#faq' }] },
  { title: '资源', links: [{ label: '帮助中心', href: '#' }, { label: '开发者 API', href: '#' }, { label: '博客', href: '#' }] },
  { title: '公司', links: [{ label: '关于我们', href: '#' }, { label: '加入我们', href: '#' }, { label: '联系我们', href: '#' }] },
])

const bars = ref([42, 66, 51, 78, 60, 92, 74, 84])
</script>

<style scoped>
.pl-shot {
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-4);
}
.pl-shot__head,
.pl-shot__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ev-space-3);
}
.pl-shot__title {
  font-size: var(--ev-font-size-sm);
  font-weight: var(--ev-font-weight-medium);
  color: var(--ev-text-secondary);
}
.pl-shot__metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-4);
}
.pl-shot__bars {
  display: flex;
  align-items: flex-end;
  gap: var(--ev-space-2);
  height: 96px;
}
.pl-shot__bar {
  flex: 1;
  border-radius: var(--ev-radius-sm) var(--ev-radius-sm) 2px 2px;
  background: var(--ev-color-primary);
  opacity: 0.82;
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
  background: var(--ev-bg-container);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-lg);
}
.pl-skeleton__card--tall {
  height: 240px;
}
.pl-skeleton__row {
  height: 52px;
  background: var(--ev-bg-container);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-md);
}
</style>
