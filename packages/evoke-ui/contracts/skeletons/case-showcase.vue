<!--
  骨架 · 客户案例页（case-showcase）
  主任务：用客户故事与量化结果建立信任，并引导访客看案例或预约演示。
  用法：由 evoke scaffold 从计划生成；只替换案例数据、引言与链接，不要重写区块顺序。
  不要：页面私写像素 max-width；标题与主体分属两个容器；案例卡片堆成等大同构网格没有主次。
-->
<template>
  <!-- recipe: case-showcase -->
  <div class="cs-page">
    <EvNavbar :items="navItems" logo-text="积云数合">
      <template #actions>
        <EvThemeToggle />
        <EvButton size="small" pill variant="soft" href="#cases">查看案例</EvButton>
      </template>
    </EvNavbar>

    <EvHero
      title="他们如何把数据变成日常决策"
      description="来自制造、零售、资本与出行团队的 12 个真实故事：从第一张看板到全员使用，中间踩过哪些坑、省下了多少时间。"
      align="center"
      reveal
    >
      <template #badge>
        <EvTag tone="primary" size="small" icon="award-line">客户案例 · 2026 精选</EvTag>
      </template>
      <template #actions>
        <EvButton size="large" pill icon-right="arrow-right" href="#cases">浏览全部案例</EvButton>
        <EvButton size="large" variant="outline" href="#contact">预约演示</EvButton>
      </template>
    </EvHero>

    <EvSection align="center" width="default">
      <EvLogoCloud title="超过 2,000 个团队的共同选择" :items="clients" />
    </EvSection>

    <EvSection
      id="cases"
      eyebrow="精选案例"
      title="不同规模团队，同一套数据工作方式"
      description="每个案例都来自真实交付现场，数字按客户口径统计，可点击进入完整访谈。"
      width="default"
    >
      <div class="cs-cases">
        <EvCard
          v-for="(item, index) in cases"
          :key="item.title"
          :tone="item.tone"
          :featured="index === 0"
          hoverable
          tag="a"
          class="cs-case"
        >
          <span class="cs-case__eyebrow">{{ item.industry }}</span>
          <h3 class="cs-case__title">{{ item.title }}</h3>
          <p class="cs-case__desc">{{ item.desc }}</p>
          <div class="cs-case__metrics">
            <EvStatistic
              v-for="metric in item.metrics"
              :key="metric.label"
              :value="metric.value"
              :label="metric.label"
            />
          </div>
          <span class="cs-case__link">查看完整案例<EvIcon name="arrow-right" :size="14" /></span>
        </EvCard>
      </div>
    </EvSection>

    <EvSection
      eyebrow="交付路径"
      title="从接入到全员使用，只需三步"
      description="不卖一套没人用的看板：每一步都和你的业务流程一起落地。"
      align="center"
      width="default"
    >
      <EvBento :items="deliverySteps" :columns="3" dense />
    </EvSection>

    <EvSection
      eyebrow="客户评价"
      title="他们已经在用积云数合开会了"
      align="center"
      width="narrow"
    >
      <EvQuote
        quote="把三张内部报表搬上积云数合只花了一个下午，第二天早会大家第一次看到同一份实时数据——争论数字的会议少了一半。"
        author="沈知远"
        role="南杉资本 · 数据负责人"
        sticker
      />
    </EvSection>

    <EvCta id="contact" title="把下一份报表交给积云数合" description="14 天全功能试用，看看你们团队的早会能省下多少时间。">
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

// @fill 换成你的客户案例、交付步骤、客户引言与页脚链接
const navItems = ref([
  { label: '产品', href: '#' },
  { label: '客户案例', href: '#cases' },
  { label: '定价', href: '#' },
])

const clients = ref(['栖云智造', '白泽数据', '拾贝科技', '南杉资本', '临港工场', '远山出行', '青梧网络', 'DeepRoot'])

const cases = ref([
  {
    industry: '智能制造',
    title: '栖云智造：产线数据从隔夜报表到分钟级预警',
    desc: '把 6 个车间的设备数据统一接入，停线异常平均响应时间从 4 小时降到 18 分钟。',
    tone: 'soft',
    metrics: [
      { value: '18min', label: '异常响应' },
      { value: '4h→18min', label: '停线处置提速' },
    ],
  },
  {
    industry: '连锁零售',
    title: '拾贝科技：1,200 家门店的日报不再靠人催',
    desc: '店长每天打开手机看到同一份指标口径，区域经理把复盘时间集中到真正异常的门店。',
    tone: 'plain',
    metrics: [
      { value: '1,200+', label: '接入门店' },
      { value: '-2.5h', label: '每日对账耗时' },
    ],
  },
  {
    industry: '资本投资',
    title: '南杉资本：投后数据周报从 2 天缩到 20 分钟',
    desc: '被投企业授权数据自动同步，投资经理在同一个工作台查看经营与风险信号。',
    tone: 'cream',
    metrics: [
      { value: '20min', label: '投后周报' },
      { value: '98%', label: '数据自动入库' },
    ],
  },
])

const deliverySteps = ref([
  { eyebrow: '第一步', title: '连接数据源', desc: '使用现成连接器接入数据库与 SaaS 应用，无需搬迁原始数据。', icon: 'database-2-line', tone: 'primary', span: 1 },
  { eyebrow: '第二步', title: '搭建首个看板', desc: '按团队现有的指标口径拼出第一张日报，当天就能发给同事看。', icon: 'bar-chart-box-line', span: 1 },
  { eyebrow: '第三步', title: '推广到日常会议', desc: '把看板嵌入周会与复盘流程，让讨论只围绕异常与行动项展开。', icon: 'contacts-book-line', tone: 'soft', span: 1 },
])

const footerColumns = ref([
  { title: '产品', links: [{ label: '产品能力', href: '#' }, { label: '定价', href: '#' }, { label: '客户案例', href: '#cases' }] },
  { title: '资源', links: [{ label: '帮助中心', href: '#' }, { label: '开发者 API', href: '#' }, { label: '博客', href: '#' }] },
  { title: '公司', links: [{ label: '关于我们', href: '#' }, { label: '加入我们', href: '#' }, { label: '联系我们', href: '#contact' }] },
])
</script>

<style scoped>
.cs-cases {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--ev-space-4);
  align-items: stretch;
}
.cs-case {
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-3);
  height: 100%;
  text-decoration: none;
}
.cs-case__eyebrow {
  font-size: var(--ev-font-size-xs);
  font-weight: var(--ev-font-weight-medium);
  letter-spacing: 0.06em;
  color: var(--ev-text-secondary);
}
.cs-case__title {
  margin: 0;
  font-size: var(--ev-font-size-lg);
  font-weight: var(--ev-font-weight-medium);
  line-height: 1.35;
  color: var(--ev-text-primary);
}
.cs-case__desc {
  margin: 0;
  font-size: var(--ev-font-size-sm);
  line-height: 1.6;
  color: var(--ev-text-secondary);
}
.cs-case__metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-3);
  margin-top: auto;
}
.cs-case__link {
  display: inline-flex;
  align-items: center;
  gap: var(--ev-space-1);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-primary);
}
</style>
