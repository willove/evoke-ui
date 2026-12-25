<!--
  案例 · 开发者作品集主页（同时补齐案例区路线图的「作品集主页」规划）
  未套用 product-landing / case-showcase 的原因：经 recipes list --intent "作品集" 查询无对应配方；
  客户案例页配方聚焦单一客户故事与预约演示，不覆盖作品栅格、文章列表与个人经历。
  结构使用 EvSection(default/narrow) + EvProfileCard + EvCard + EvArticleCard + EvTimeline + EvModal，
  所有作品封面均为内联 SVG（引用 --ev-color-primary，随主题换肤），不依赖外部图片。
-->
<template>
  <div class="pf-page">
    <EvNavbar :items="navItems" logo-text="林见夏">
      <template #actions>
        <EvButton size="small" variant="outline" href="#writing">读文章</EvButton>
        <EvButton size="small" href="mailto:hi@linjianxia.dev">发邮件</EvButton>
      </template>
    </EvNavbar>

    <EvSection width="default">
      <div class="pf-intro">
        <div class="pf-intro__main">
          <EvTag tone="success" size="small">2027 年第一季度开放合作</EvTag>
          <h1 class="pf-intro__title">把复杂的系统，<br />做成顺手的工具。</h1>
          <p class="pf-intro__desc">我是见夏，做了 8 年前端与工具设计，主要给工程师和数据团队写他们每天真会用的界面。</p>
          <div class="pf-intro__actions">
            <EvButton size="large" href="#works">看看作品</EvButton>
            <EvButton size="large" variant="soft" href="mailto:hi@linjianxia.dev">给我写信</EvButton>
          </div>
          <p class="pf-intro__meta">常驻杭州 · 支持远程协作 · 工作日 24 小时内回复</p>
        </div>
        <EvProfileCard class="pf-intro__card" name="林见夏" role="前端工程师 · 界面设计" bio="喜欢把后台系统里绕口的概念翻译成一眼能看懂的交互。" :avatar-size="80">
          <template #stats>
            <span><strong>8 年</strong> 工程经验</span>
            <span><strong>26 个</strong> 上线项目</span>
            <span><strong>12 篇</strong> 深度长文</span>
          </template>
          <template #social>
            <a href="#works" class="pf-social-link">作品档案</a>
            <a href="#writing" class="pf-social-link">技术文章</a>
            <a href="mailto:hi@linjianxia.dev" class="pf-social-link">邮箱联系</a>
          </template>
        </EvProfileCard>
      </div>
    </EvSection>

    <EvSection
      id="works"
      eyebrow="精选作品"
      title="最近两年，自己最满意的三件事"
      description="比起像素稿，更关心上线之后帮人省了多少步。点开卡片可查看项目拆解。"
      width="default"
    >
      <div class="pf-works">
        <EvCard
          v-for="(p, idx) in projects"
          :key="p.title"
          class="pf-work"
          :class="{ 'pf-work--wide': idx === 0 }"
          :hoverable="true"
        >
          <div class="pf-work__inner" :class="{ 'is-horizontal': idx === 0 }">
            <div class="pf-work__cover" aria-hidden="true">
              <svg v-if="idx === 0" viewBox="0 0 320 180" preserveAspectRatio="none">
                <rect width="320" height="180" fill="var(--ev-bg-soft)" />
                <line x1="44" y1="24" x2="44" y2="156" stroke="var(--ev-color-primary)" stroke-width="2" />
                <circle cx="44" cy="44" r="6" fill="var(--ev-color-primary)" />
                <circle cx="44" cy="90" r="6" fill="var(--ev-color-primary)" opacity="0.55" />
                <circle cx="44" cy="136" r="6" fill="var(--ev-color-primary)" opacity="0.3" />
                <rect x="64" y="32" width="150" height="24" rx="5" fill="var(--ev-color-primary)" opacity="0.85" />
                <rect x="64" y="78" width="220" height="24" rx="5" fill="rgba(var(--ev-color-primary-rgb), 0.24)" />
                <rect x="64" y="124" width="118" height="24" rx="5" fill="rgba(var(--ev-color-primary-rgb), 0.16)" />
              </svg>
              <svg v-else-if="idx === 1" viewBox="0 0 320 180" preserveAspectRatio="none">
                <rect width="320" height="180" fill="var(--ev-bg-soft)" />
                <g fill="var(--ev-bg-container)" stroke="var(--ev-border-color-dark)" stroke-width="1">
                  <rect x="42" y="28" width="48" height="36" rx="6" /><rect x="98" y="28" width="48" height="36" rx="6" /><rect x="154" y="28" width="48" height="36" rx="6" /><rect x="210" y="28" width="68" height="36" rx="6" />
                  <rect x="42" y="72" width="48" height="36" rx="6" /><rect x="98" y="72" width="48" height="36" rx="6" /><rect x="210" y="72" width="68" height="36" rx="6" />
                  <rect x="42" y="116" width="48" height="36" rx="6" /><rect x="210" y="116" width="68" height="36" rx="6" />
                </g>
                <g fill="var(--ev-color-primary)">
                  <rect x="154" y="72" width="48" height="36" rx="6" />
                  <rect x="98" y="116" width="104" height="36" rx="6" opacity="0.45" />
                </g>
              </svg>
              <svg v-else viewBox="0 0 320 180" preserveAspectRatio="none">
                <rect width="320" height="180" fill="var(--ev-bg-soft)" />
                <rect x="36" y="30" width="112" height="120" rx="8" fill="rgba(var(--ev-color-primary-rgb), 0.14)" />
                <rect x="172" y="30" width="112" height="120" rx="8" fill="rgba(var(--ev-color-primary-rgb), 0.34)" />
                <rect x="52" y="50" width="80" height="34" rx="6" fill="var(--ev-color-primary)" />
                <rect x="188" y="50" width="80" height="34" rx="6" fill="var(--ev-color-primary)" opacity="0.65" />
                <rect x="52" y="98" width="80" height="10" rx="5" fill="var(--ev-color-primary)" opacity="0.4" />
                <rect x="188" y="98" width="56" height="10" rx="5" fill="var(--ev-color-primary)" opacity="0.8" />
              </svg>
            </div>
            <div class="pf-work__body">
              <div class="pf-work__tags">
                <EvTag v-for="t in p.tags" :key="t" size="small" tone="neutral">{{ t }}</EvTag>
              </div>
              <h3 class="pf-work__title">{{ p.title }}</h3>
              <p class="pf-work__metric">{{ p.metric }}</p>
              <p class="pf-work__desc">{{ p.desc }}</p>
              <EvButton size="small" variant="ghost" icon-right="arrow-right" @click="activeProject = p">查看项目拆解</EvButton>
            </div>
          </div>
        </EvCard>
      </div>
    </EvSection>

    <EvSection
      id="writing"
      eyebrow="写作"
      title="把踩过的坑写下来"
      width="default"
    >
      <div class="pf-articles">
        <EvArticleCard
          v-for="a in articles"
          :key="a.title"
          :title="a.title"
          :excerpt="a.excerpt"
          :date="a.date"
          :tags="a.tags"
          :icon="a.icon"
        />
      </div>
    </EvSection>

    <EvSection id="about" eyebrow="经历" title="在哪里做过什么" width="narrow">
      <EvTimeline :items="careers" highlight-latest />
    </EvSection>

    <EvCta title="有工具要打磨，欢迎聊聊" description="可接一个长期合作项目，或做两周的界面诊断顾问。">
      <template #actions>
        <EvButton size="large" href="mailto:hi@linjianxia.dev">发封邮件</EvButton>
        <EvButton size="large" variant="dark" href="#works">回看作品</EvButton>
      </template>
    </EvCta>

    <EvFooter soft logo-text="林见夏" slogan="做好用的开发者工具。" copyright="© 2026 林见夏" :columns="footerColumns" />

    <EvModal :model-value="!!activeProject" title="项目拆解" width="600px" @update:model-value="activeProject = null">
      <div v-if="activeProject" class="pf-modal">
        <EvTag tone="primary" size="small">{{ activeProject.metric }}</EvTag>
        <h4>{{ activeProject.title }}</h4>
        <p><strong>起点：</strong>{{ activeProject.detail.problem }}</p>
        <p><strong>做法：</strong>{{ activeProject.detail.approach }}</p>
        <p><strong>结果：</strong>{{ activeProject.detail.result }}</p>
      </div>
      <template #footer>
        <EvButton @click="activeProject = null">知道了</EvButton>
      </template>
    </EvModal>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const activeProject = ref(null)

const navItems = [
  { label: '精选作品', href: '#works' },
  { label: '写作', href: '#writing' },
  { label: '经历', href: '#about' },
]

const projects = [
  {
    title: '工单排障工作台重设计',
    metric: '平均处理时长 18 分钟 → 6 分钟',
    desc: '把原来分散在 5 个页面的上下文收进一屏，值班同学不用再反复切换。',
    tags: ['B 端工具', '交互重构'],
    detail: {
      problem: '值班同学排查一个工单平均要在日志、监控、发布系统之间来回跳 11 次。',
      approach: '把告警、最近发布和相关拓扑放到同一个时间轴上，左侧列表切单不打断阅读位置。',
      result: '灰度两周后平均处理时长降到 6 分钟，一线满意度提升 38%。',
    },
  },
  {
    title: '开源表格快捷键引擎',
    metric: 'GitHub 3.4k Star，零依赖',
    desc: '用 6KB 代码实现类 Excel 的区域选择与公式键盘流，被 3 个开源低代码项目采用。',
    tags: ['开源', '键盘交互'],
    detail: {
      problem: '数据密集录入场景下，鼠标点选单元格是最大效率瓶颈。',
      approach: '抽象出选区状态机，所有操作只通过键盘事件与命令映射驱动。',
      result: '录入速度在可用性测试中提升 2.1 倍，包体控制在 6KB 以内。',
    },
  },
  {
    title: '设计师与工程师的颜色对表工具',
    metric: '团队设计走查返工减少 45%',
    desc: '直接在浏览器里比对设计稿令牌与线上 CSS 变量差异，自动标出色阶错位。',
    tags: ['设计系统', '浏览器插件'],
    detail: {
      problem: '设计稿换色后，代码里残留的硬编码色值常常到验收才发现。',
      approach: '插件扫描页面计算样式并映射回最近的语义令牌，差异一键导出为 Issue 清单。',
      result: '团队每月设计走查问题单从 60+ 条降到 30 条左右。',
    },
  },
]

const articles = [
  {
    title: '为什么复杂后台不需要更多卡片？',
    excerpt: '很多时候信息不清不是因为卡片太少，而是容器嵌套太深。聊聊减框的三个信号。',
    date: '2026-11-18',
    tags: ['界面设计'],
    icon: 'layers',
  },
  {
    title: '键盘可达不是无障碍加分项，是底线',
    excerpt: '从一次真实的 Tab 键测试复盘，整理出组件库最容易漏掉的 6 个焦点陷阱。',
    date: '2026-10-09',
    tags: ['可访问性'],
    icon: 'code',
  },
  {
    title: '读得懂的指标看板应该长什么样',
    excerpt: '用一次真实的发布复盘做例子，比较「数字罗列」和「因果串联」的读图效率。',
    date: '2026-08-27',
    tags: ['数据可视化'],
    icon: 'line-chart',
  },
]

const careers = [
  { date: '2024 — 至今', title: '独立开发者与产品顾问', description: '为三家成长期团队设计并落地内部工具，同时维护两个开源项目。' },
  { date: '2021 — 2024', title: '云舟智造 · 前端技术负责人', description: '从 0 到 1 搭建研发效能平台，负责 6 人前端小组的设计系统与工程化。' },
  { date: '2018 — 2021', title: '白鹭出行 · 高级前端工程师', description: '负责调度后台与数据看板前端，主导了组件库首次统一升级。' },
]

const footerColumns = [
  { title: '导航', links: [{ label: '精选作品', href: '#works' }, { label: '写作', href: '#writing' }] },
  { title: '联系', links: [{ label: '发邮件', href: 'mailto:hi@linjianxia.dev' }, { label: '经历', href: '#about' }] },
]
</script>

<style scoped>
.pf-page {
  min-height: 100%;
  background: var(--ev-bg-page);
  color: var(--ev-text-primary);
}

.pf-intro {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--ev-space-10, 40px);
  align-items: center;
}
.pf-intro__main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--ev-space-4);
}
.pf-intro__title {
  margin: var(--ev-space-2) 0 0;
  font-size: clamp(34px, 4.4vw, 58px);
  font-weight: 750;
  line-height: 1.2;
  letter-spacing: -0.02em;
}
.pf-intro__desc {
  margin: 0;
  max-width: 34rem;
  font-size: var(--ev-font-size-lg);
  line-height: 1.7;
  color: var(--ev-text-regular);
}
.pf-intro__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ev-space-3);
  margin-top: var(--ev-space-2);
}
.pf-intro__meta {
  margin: 0;
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}
.pf-social-link {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-color-primary);
  text-decoration: none;
  margin: 0 var(--ev-space-2);
}

.pf-works {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-4);
}
.pf-work--wide {
  grid-column: span 2;
}
.pf-work__inner.is-horizontal {
  display: grid;
  grid-template-columns: minmax(0, 6fr) minmax(0, 6fr);
  gap: var(--ev-space-5);
  align-items: center;
}
.pf-work__cover {
  border-radius: var(--ev-radius-md);
  overflow: hidden;
  border: 1px solid var(--ev-border-color-light);
  margin-bottom: var(--ev-space-4);
}
.pf-work__inner.is-horizontal .pf-work__cover {
  margin-bottom: 0;
}
.pf-work__cover svg {
  display: block;
  width: 100%;
  height: 180px;
}
.pf-work__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ev-space-2);
  margin-bottom: var(--ev-space-3);
}
.pf-work__title {
  margin: 0 0 var(--ev-space-2);
  font-size: var(--ev-font-size-xl, 20px);
  font-weight: 600;
}
.pf-work__metric {
  margin: 0 0 var(--ev-space-2);
  font-size: var(--ev-font-size-sm);
  font-weight: 600;
  color: var(--ev-color-primary);
}
.pf-work__desc {
  margin: 0 0 var(--ev-space-3);
  font-size: var(--ev-font-size-sm);
  line-height: 1.7;
  color: var(--ev-text-secondary);
}

.pf-articles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ev-space-4);
}

.pf-modal h4 {
  margin: var(--ev-space-3) 0;
  font-size: var(--ev-font-size-lg);
}
.pf-modal p {
  margin: 0 0 var(--ev-space-3);
  line-height: 1.75;
  color: var(--ev-text-regular);
}

@media (max-width: 960px) {
  .pf-intro {
    grid-template-columns: 1fr;
  }
  .pf-articles {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 720px) {
  .pf-works {
    grid-template-columns: 1fr;
  }
  .pf-work--wide {
    grid-column: span 1;
  }
  .pf-work__inner.is-horizontal {
    grid-template-columns: 1fr;
  }
}
</style>
