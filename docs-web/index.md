---
layout: false
---

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vitepress'
import { useCopy } from '../packages/evoke-ui/src/composables/useCopy'
import { EV_SHOWCASE_META } from '../packages/evoke-ui/src/components/icon/showcase-meta'
import BrowserFrame from './.vitepress/theme/home/BrowserFrame.vue'
import HeroSite from './.vitepress/theme/home/HeroSite.vue'
import ThemeDock from './.vitepress/theme/home/ThemeDock.vue'
import CapLinks from './.vitepress/theme/home/CapLinks.vue'
import CaseGallery from './.vitepress/theme/home/CaseGallery.vue'
import { UI_VERSION } from './.vitepress/theme/meta.js'
const { copy, copied } = useCopy()
const router = useRouter()

const query = ref('')
const category = ref('')
const activeFamily = ref(0)
const searchWrap = ref(null)
const modalOpen = ref(false)
const modalDone = ref(false)

// ── 数据：四族（画布内容 + 搜索索引，路径映射 switch-comp→switch，移动件去 /mobile/components）──
const families = [
  {
    value: 0, label: '控件与行动 17',
    name: '控件与行动', count: 17,
    links: ['button', 'icon', 'icon-button', 'tag', 'badge', 'keycap', 'avatar', 'input', 'textarea', 'select', 'field', 'otp-input', 'switch-comp', 'slider', 'tabs', 'search-box', 'ai-prompt-box'],
  },
  {
    value: 1, label: '面与容器 16',
    name: '面与容器', count: 16,
    links: ['container', 'section', 'card', 'bento', 'comparison-table', 'pricing-card', 'article-card', 'profile-card', 'statistic', 'hero', 'feature-grid', 'faq', 'footer', 'nav-bar', 'navbar', 'logo-cloud'],
  },
  {
    value: 2, label: '转化 11',
    name: '转化', count: 11,
    links: ['cta', 'exec-card', 'contact-form', 'newsletter', 'modal', 'alert', 'audio', 'carousel', 'marquee', 'quote', 'border-beam'],
  },
  {
    value: 3, label: '内容媒体 11',
    name: '内容媒体', count: 11,
    links: ['article', 'code-block', 'markdown', 'markdown-editor', 'image-preview', 'image-wall', 'video', 'waterfall', 'timeline', 'icon-grid', 'scroll-scene'],
  },
]
const MOBILE_RE = new Set(['nav-bar', 'action-sheet', 'tabbar', 'pull-refresh', 'load-more'])
function linkPath(name) {
  if (name === 'switch-comp') return '/components/switch'
  if (MOBILE_RE.has(name)) return '/mobile/components/' + name
  return '/components/' + name
}

const ICONS = Object.keys(EV_SHOWCASE_META)
// 等距采样散开取图（字母序前 80 个会挤成一排箭头）；步长与总数互质保证行内不重复，
// 第二行避开第一行已取的槽位
const iconRow1 = Array.from({ length: 40 }, (_, i) => ICONS[(i * 13) % ICONS.length])
const row1set = new Set(iconRow1)
const iconRow2 = Array.from({ length: 40 }, (_, i) => {
  let k = (i * 29 + 7) % ICONS.length
  while (row1set.has(ICONS[k])) k = (k + 1) % ICONS.length
  row1set.add(ICONS[k])
  return ICONS[k]
})


const PROMPT_VALUE = ref('')
const EDITOR_VALUE = ref('## 写下第一段\n\n支持 **加粗**、列表与代码块。')

// ── 搜索：全量索引（61 组件全覆盖 + 指南 + 案例），remote 形态走下拉与键盘 ──
// 中文组件名（文档标题同款），供中文搜索命中
const ZH = {
  button: '按钮', icon: '图标', 'icon-button': '图标按钮', tag: '标签', badge: '徽标',
  keycap: '键帽', avatar: '头像', 'avatar-group': '头像组', input: '输入框', textarea: '多行输入',
  select: '下拉选择', field: '字段包装', 'otp-input': '验证码输入框', 'switch-comp': '开关',
  slider: '滑块', tabs: '标签页', 'search-box': '搜索框', 'ai-prompt-box': 'AI 输入台',
  container: '容器', section: '区块', card: '卡片', bento: '图文分区', 'comparison-table': '对比表',
  'pricing-card': '定价卡', 'article-card': '文章卡', 'profile-card': '个人名片', statistic: '指标',
  hero: '首屏', 'feature-grid': '特性', faq: '手风琴', footer: '页脚', 'nav-bar': '页头',
  navbar: '导航', 'logo-cloud': '品牌墙', cta: '行动召唤', 'exec-card': '高管介绍卡',
  'contact-form': '留言表单', newsletter: '订阅', modal: '弹出层', alert: '公告', audio: '音频',
  carousel: '轮播', marquee: '跑马灯', quote: '评价', 'border-beam': '边框流光', article: '文章内容',
  'code-block': '命令块', markdown: '渲染', 'markdown-editor': '编辑器', 'image-preview': '图片预览',
  'image-wall': '图片墙', video: '视频', waterfall: '瀑布流', timeline: '时间线', 'icon-grid': '图标网格',
  'scroll-scene': '滚动场景', switch: '开关', 'action-sheet': '动作面板', tabbar: '底部标签栏',
  'pull-refresh': '下拉刷新', 'load-more': '加载更多', 'config-provider': '主题配置',
  'theme-toggle': '主题切换',
}
const SEARCH_INDEX = [
  ...families.flatMap((f) => f.links.map((n) => ({ title: (ZH[n] ? ZH[n] + ' ' : '') + n, path: linkPath(n), kw: n + ' ' + (ZH[n] || '') + ' ' + (linkPath(n).split('/').pop() || '') }))),
  { title: '全部图标', path: '/components/icons', kw: '图标 icon remix 浏览 960' },
  { title: '组件总览', path: '/components/overview', kw: '组件 总览 overview 全部' },
  { title: '移动端适配总览', path: '/mobile/', kw: '移动端 mobile 适配 h5' },
  { title: '快速开始', path: '/guide/getting-started', kw: '安装 install 引入 上手 npm pnpm' },
  { title: '设计语言', path: '/guide/design', kw: '设计 令牌 原则 排版 留白' },
  { title: '主题与暗色模式', path: '/guide/theming', kw: '主题 暗色 dark 令牌 变量' },
  { title: '主题定制器', path: '/guide/customizer', kw: '定制器 换色 色系 主色 圆角 间距' },
  { title: '动效', path: '/guide/motion', kw: '动效 动画 reveal 滚动 spring' },
  { title: '企业官网案例', path: '/cases/corporate', kw: '案例 官网 企业 营销页' },
  { title: '个人博客案例', path: '/cases/blog', kw: '案例 博客 blog 文章' },
  { title: '云笔记工作台案例', path: '/cases/notes', kw: '案例 笔记 工作台 应用' },
  { title: 'AI 产品首屏案例', path: '/cases/ai-landing', kw: '案例 ai 首屏 landing' },
]
function searchSite(keyword) {
  const q = keyword.trim().toLowerCase()
  if (!q) return []
  const terms = q.split(/\s+/)
  return SEARCH_INDEX
    .map((it) => {
      const hay = (it.title + ' ' + it.kw).toLowerCase()
      return { it, score: terms.reduce((n, t) => n + (hay.includes(t) ? 1 : 0), 0) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => ({ title: x.it.title, description: x.it.path, path: x.it.path }))
}
function go(option) {
  if (option && option.path) router.go(option.path)
}
function focusSearch() {
  const el = searchWrap.value && searchWrap.value.querySelector('input')
  if (el) {
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    el.focus()
  }
}
function onGlobalKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === 'k') {
    e.preventDefault()
    focusSearch()
  }
}
onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onUnmounted(() => window.removeEventListener('keydown', onGlobalKeydown))
function onSearchEnter() {
  if (!query.value.trim()) router.go('/components/overview')
}
</script>

<EvNavbar class="home-navbar" logo-text="Evoke UI" :items="[
  { label: '首页', href: '/' },
  { label: '快速开始', href: '/guide/getting-started' },
  { label: '组件', href: '/components/overview' },
  { label: '案例', href: '/cases/' },
]">
  <template #logo>
    <a href="/" class="home-brand">
      <span class="home-brand__name">Evoke UI</span>
      <EvTag size="small">v{{ UI_VERSION }}</EvTag>
    </a>
  </template>
  <template #actions>
    <div class="home-family">
      <button type="button" class="ev-navbar__link home-family__trigger">
        官方库
        <EvIcon name="chevron-down" :size="14" class="home-family__caret" />
      </button>
      <div class="home-family__panel">
        <a class="home-family__item" href="https://evoke-business-ui.wil-works.com" target="_blank" rel="noopener">
          <span>中后台 UI 框架 · Business UI</span>
          <EvIcon name="external-link" :size="13" />
        </a>
        <a class="home-family__item" href="https://evoke-charts.wil-works.com" target="_blank" rel="noopener">
          <span>图表库 · Evoke Charts</span>
          <EvIcon name="external-link" :size="13" />
        </a>
      </div>
    </div>
    <EvThemeToggle />
    <a class="home-gh" href="https://github.com/willove/evoke-ui" target="_blank" rel="noopener" aria-label="GitHub">
      <EvIcon name="github" :size="18" />
    </a>
    <EvButton
      size="small"
      variant="soft"
      icon="download"
      href="https://www.npmjs.com/package/@wil-works/evoke-ui"
      target="_blank"
      rel="noopener"
    >下载</EvButton>
  </template>
  <template #default>
    <a class="ev-navbar__mobile-link" href="https://evoke-business-ui.wil-works.com" target="_blank" rel="noopener">中后台 UI 框架 · Business UI</a>
    <a class="ev-navbar__mobile-link" href="https://evoke-charts.wil-works.com" target="_blank" rel="noopener">图表库 · Evoke Charts</a>
  </template>
</EvNavbar>

<div class="home-hero">
  <div class="home-hero__guides" aria-hidden="true"><i v-for="n in 12" :key="n"></i></div>
  <EvHero reveal>
    <template #badge>
      <EvTag tone="primary" size="small">v{{ UI_VERSION }}</EvTag>
      <span class="home-hero__facts">61 个组件 · 960+ 图标 · MIT 开源</span>
    </template>
    <template #title>官网的<span class="home-hero__accent">气质</span>，从首屏开始</template>
    <template #description>为官网而生的 Vue3 组件库</template>
    <template #actions>
      <EvButton size="large" pill variant="dark" icon-right="arrow-right" href="/guide/getting-started">快速开始</EvButton>
      <div class="home-install">
        <span class="home-install__prompt">$</span>
        <code class="home-install__cmd">pnpm add @wil-works/evoke-ui</code>
        <EvIconButton
          :icon="copied ? 'check' : 'copy'"
          :aria-label="copied ? '已复制' : '复制安装命令'"
          @click="copy('pnpm add @wil-works/evoke-ui')"
        />
      </div>
    </template>
    <BrowserFrame class="home-stage" url="lumen.site" note="8 个组件拼成" :height="620">
      <template #tools><ThemeDock /></template>
      <HeroSite />
    </BrowserFrame>
  </EvHero>
</div>

<div class="home-main">
  <EvSection>
    <template #eyebrow><span class="home-eyebrow"><i>01</i>组件</span></template>
    <template #title>
      <span class="home-head">
        <span class="home-head__text">从按钮到整页，61 个组件</span>
        <span class="home-head__side" ref="searchWrap">
          <EvSearchBox
            v-model="query"
            v-model:category="category"
            :categories="['全部', '组件', '文档', '案例']"
            placeholder="搜索组件、文档、案例"
            :remote="searchSite"
            :debounce="120"
            @select="go"
            @keydown.enter="onSearchEnter"
          >
            <template #suffix><span class="home-kbd">⌘K</span></template>
          </EvSearchBox>
        </span>
      </span>
    </template>
    <div class="home-tabs"><EvTabs capsule :items="families" v-model="activeFamily" /></div>
    <div class="home-wall">
      <template v-if="activeFamily === 0">
        <div class="home-cell is-5">
          <EvField label="项目名称"><EvInput placeholder="给项目起个名字" /></EvField>
          <EvField label="所属分组"><EvSelect :options="[{ label: '官网', value: 'site' }, { label: '落地页', value: 'landing' }, { label: '内部工具', value: 'tool' }]" /></EvField>
          <EvField label="优先级"><EvSlider :model-value="40" /></EvField>
          <div class="home-switchrow"><span>自动保存</span><EvSwitch :model-value="true" /></div>
          <CapLinks :names="['input', 'select', 'slider', 'switch-comp', 'field']" />
        </div>
        <div class="home-cell is-7">
          <div class="home-row">
            <EvButton size="small">主要按钮</EvButton>
            <EvButton size="small" variant="dark">石墨按钮</EvButton>
            <EvButton size="small" variant="outline">描边按钮</EvButton>
            <EvButton size="small" variant="soft">浅底按钮</EvButton>
            <EvButton size="small" variant="ghost">幽灵按钮</EvButton>
            <EvButton size="small" pill>胶囊按钮</EvButton>
          </div>
          <div class="home-row">
            <EvTag tone="primary">进行中</EvTag>
            <EvTag tone="success">已上线</EvTag>
            <EvTag>草稿</EvTag>
            <EvBadge :value="8" :max="9" />
          </div>
          <div class="home-row">
            <EvKeycap :keys="['⌘', 'K']" />
            <EvAvatarGroup :items="[{ name: '林一舟' }, { name: 'Ada Lovelace' }, { name: 'Wen' }, { name: 'K' }]" :max="3" />
          </div>
          <div class="home-row">
            <EvOtpInput />
          </div>
          <CapLinks :names="['button', 'tag', 'badge', 'keycap', 'avatar-group', 'otp-input']" />
        </div>
        <div class="home-cell is-8">
          <EvAiPromptBox
            v-model="PROMPT_VALUE"
            :scenes="[{ key: 'page', label: '落地页' }, { key: 'brand', label: '品牌文案' }, { key: 'seo', label: 'SEO 建议' }]"
            :capabilities="[{ key: 'think', label: '深度思考' }, { key: 'web', label: '联网搜索' }]"
            :models="[{ key: 'glm', label: 'GLM-5' }, { key: 'qwen', label: 'Qwen3.8-Max' }]"
            quota="剩余免费额度：100%"
          />
          <CapLinks :names="['ai-prompt-box', 'textarea']" />
        </div>
        <div class="home-cell is-4">
          <EvField label="邮箱"><EvInput placeholder="you@site.com" /></EvField>
          <EvSearchBox placeholder="搜索文档" />
          <EvTextarea :rows="2" placeholder="多行输入" />
          <CapLinks :names="['input', 'search-box', 'textarea']" />
        </div>
      </template>
      <template v-else-if="activeFamily === 1">
        <div class="home-cell is-4">
          <EvCard sticker><EvStatistic value="42" label="本月交付" animated /></EvCard>
          <EvCard tone="blue" sticker><EvStatistic value="99.9%" label="可用性" animated /></EvCard>
          <CapLinks :names="['card', 'statistic']" />
        </div>
        <div class="home-cell is-8">
          <EvBento :columns="3" dense :items="[
            { title: '图文分区', desc: '一大四小，色调穿插，比等宽栅格更有节奏。', tone: 'primary', span: 2 },
            { title: '区块定宽', desc: '标题与主体同一条边。' },
            { title: '特性网格', desc: '三列起步。' },
            { title: '通栏出血', desc: '跑马灯、整宽图表这类出血大件才用通栏。', tone: 'soft', span: 2 },
          ]" />
          <CapLinks :names="['bento', 'feature-grid', 'section']" />
        </div>
        <div class="home-cell is-5 is-flush">
          <EvProfileCard
            name="林一舟"
            role="创始人 / CEO"
            description="连续创业者，负责产品方向与设计语言。"
          />
          <CapLinks :names="['profile-card', 'avatar']" />
        </div>
        <div class="home-cell is-7">
          <EvComparisonTable
            :columns="[{ label: '免费版' }, { label: '团队版', note: '推荐', featured: true }, { label: '企业版' }]"
            :rows="[
              { label: '组件数量', values: ['全部', '全部', '全部'] },
              { label: '整页换装', values: [true, true, true] },
              { label: '主题定制器', values: [true, true, true] },
              { label: '商用授权', values: [true, true, true] },
            ]"
          />
          <CapLinks :names="['comparison-table']" />
        </div>
        <div class="home-cell is-7">
          <EvFaq :items="[
            { question: '商用要付费吗？', answer: 'MIT 开源协议，商用免费。' },
            { question: '支持按需引入吗？', answer: '子路径引入自带类型声明，与主入口共享同一实例。' },
            { question: '能换主题吗？', answer: '运行时改主色、圆角与间距，全库组件即时生效。' },
            { question: '支持暗色模式吗？', answer: '明暗两套令牌自动切换，也可以只跟随系统。' },
          ]" />
          <CapLinks :names="['faq']" />
        </div>
        <div class="home-cell is-5 is-flush">
          <EvPricingCard
            featured
            title="开源版"
            description="MIT 协议 · 商用免费"
            price="¥0"
            :features="['61 个组件', '960+ 图标', '整页案例源码']"
            action-text="开始使用"
          />
          <CapLinks :names="['pricing-card']" />
        </div>
      </template>
      <template v-else-if="activeFamily === 2">
        <div class="home-cell is-4">
          <EvQuote sticker quote="组件装进项目就能用，官网一天搭完。" author="某团队" role="独立开发者" />
          <EvNewsletter placeholder="you@site.com" button-text="订阅" />
          <CapLinks :names="['quote', 'newsletter']" />
        </div>
        <div class="home-cell is-8">
          <EvContactForm button-text="发送留言" sent-text="已收到你的留言" />
          <CapLinks :names="['contact-form']" />
        </div>
        <div class="home-cell is-5">
          <EvAlert title="新版本可用" tone="info">1.0 带来整页换装，1.1 起旧观感回退开关下线。</EvAlert>
          <EvAlert title="部署成功" tone="success" closable>官网已发布到生产环境。</EvAlert>
          <EvAudio title="Vol.12 聊聊官网搭建设计">
            <span class="home-cell__hint">播放控件占位（演示环境无音频源）</span>
          </EvAudio>
          <div class="home-row"><EvButton variant="outline" @click="modalOpen = true">打开弹出层</EvButton></div>
          <CapLinks :names="['alert', 'audio', 'modal']" />
        </div>
        <div class="home-cell is-7 is-flush">
          <EvCarousel variant="image" :items="[
            { src: '/images/glass-forest.jpg', alt: '雾中森林' },
            { src: '/images/glass-ridge.jpg', alt: '山脊线' },
          ]" />
          <CapLinks :names="['carousel']" />
        </div>
      </template>
      <template v-else>
        <div class="home-cell is-7 is-flush">
          <EvImageWall :images="[
            { src: '/images/glass-ridge.jpg', alt: '山脊线' },
            { src: '/images/glass-forest.jpg', alt: '雾中森林' },
          ]" :columns="2" />
          <CapLinks :names="['image-wall', 'image-preview']" />
        </div>
        <div class="home-cell is-5">
          <EvCodeBlock prefix="$" code="pnpm add @wil-works/evoke-ui" />
          <EvTimeline :items="[
            { date: '2026-12-11', title: '默认外观上线', description: '1.0 默认外观。' },
            { date: '2026-09-26', title: '区块定宽', description: 'EvSection 默认定宽居中。' },
          ]" />
          <CapLinks :names="['code-block', 'timeline']" />
        </div>
        <div class="home-cell is-5 is-flush">
          <EvArticleCard
            title="从 0 到 1 搭建团队知识库"
            excerpt="工具选型、目录设计与冷启动策略，一次讲清知识库落地。"
            date="2026-09-01"
            :tags="['最佳实践']"
            cover="/images/glass-forest.jpg"
          />
          <CapLinks :names="['article-card']" />
        </div>
        <div class="home-cell is-7">
          <EvMarkdownEditor v-model="EDITOR_VALUE" height="380px" />
          <CapLinks :names="['markdown-editor', 'markdown']" />
        </div>
      </template>
    </div>
  </EvSection>

  <EvSection :gap="24">
    <template #eyebrow><span class="home-eyebrow"><i>02</i>图标</span></template>
    <template #title>
      <span class="home-head">
        <span class="home-head__text">960+ 枚图标，一套笔触</span>
        <a class="home-head__link" href="/components/icons">全部图标<EvIcon name="arrow-right" :size="15" /></a>
      </span>
    </template>
  </EvSection>
  <div class="home-icons-band" aria-hidden="true">
    <EvMarquee :duration="56000">
      <span v-for="n in iconRow1" :key="n" class="home-icons-cell"><EvIcon :name="n" :size="26" /></span>
    </EvMarquee>
    <EvMarquee :duration="56000" reverse>
      <span v-for="n in iconRow2" :key="n" class="home-icons-cell"><EvIcon :name="n" :size="26" /></span>
    </EvMarquee>
  </div>

  <EvSection class="home-sec-cases">
    <template #eyebrow><span class="home-eyebrow"><i>03</i>案例</span></template>
    <template #title>
      <span class="home-head">
        <span class="home-head__text">四套整页，全部由组件拼成</span>
        <a class="home-head__link" href="/cases/">全部案例<EvIcon name="arrow-right" :size="15" /></a>
      </span>
    </template>
    <CaseGallery />
  </EvSection>
</div>

<EvModal v-model="modalOpen" title="订阅更新" @close="modalDone = false">
  <p class="home-modal-text">新版本发布时收到邮件，一年不过十几封。</p>
  <template #footer>
    <EvButton variant="outline" size="small" @click="modalOpen = false">取消</EvButton>
    <EvButton size="small" @click="modalDone = true">{{ modalDone ? '已订阅' : '订阅' }}</EvButton>
  </template>
</EvModal>

<EvCta title="用 Evoke UI 搭你的下一个官网" container="default">
  <template #actions>
    <EvButton size="large" pill variant="dark" icon-right="arrow-right" href="/guide/getting-started">快速开始</EvButton>
    <EvButton size="large" pill variant="outline" icon="github" href="https://github.com/willove/evoke-ui" target="_blank" rel="noopener">GitHub</EvButton>
  </template>
  <div class="home-sisters">
    <EvCard tag="a" href="https://evoke-business-ui.wil-works.com" target="_blank" rel="noopener">
      <b>Evoke Business UI</b><span>中后台组件库 · 120+ 组件</span><EvIcon name="arrow-right" :size="14" />
    </EvCard>
    <EvCard tag="a" href="https://evoke-charts.wil-works.com" target="_blank" rel="noopener">
      <b>Evoke Charts</b><span>Canvas 图表库 · 32 种图型</span><EvIcon name="arrow-right" :size="14" />
    </EvCard>
  </div>
</EvCta>

<EvFooter
  soft
  logo-text="Evoke UI"
  slogan="Vue3 官网组件库，MIT 开源"
  copyright="© 2026 willove · MIT"
  :columns="[
    { title: '文档', links: [{ label: '快速开始', href: '/guide/getting-started' }, { label: '设计语言', href: '/guide/design' }, { label: '主题定制器', href: '/guide/customizer' }, { label: '更新记录', href: '/guide/changelog' }] },
    { title: '组件', links: [{ label: '组件总览', href: '/components/overview' }, { label: '全部图标', href: '/components/icons' }, { label: '移动端', href: '/mobile/' }] },
    { title: '案例', links: [{ label: '企业官网', href: '/cases/corporate' }, { label: '个人博客', href: '/cases/blog' }, { label: '云笔记工作台', href: '/cases/notes' }, { label: 'AI 产品首屏', href: '/cases/ai-landing' }] },
    { title: '更多', links: [{ label: 'GitHub', href: 'https://github.com/willove/evoke-ui' }, { label: 'npm', href: 'https://www.npmjs.com/package/@wil-works/evoke-ui' }, { label: 'Evoke Business UI', href: 'https://evoke-business-ui.wil-works.com' }, { label: 'Evoke Charts', href: 'https://evoke-charts.wil-works.com' }] },
  ]"
/>

<style>
/* ══ 首屏：实色色带 + 栅格参考线 + 浏览器舞台 ══
   色带画在外层（EvHero 关闭自带渐变），窗口向下压过色带硬边 */
.home-hero,
.home-main {
  --home-overlap: 400px;
}

.home-hero {
  position: relative;
  background-color: var(--ev-bg-soft);
}

.home-hero .ev-hero {
  position: relative;
  padding-top: var(--ev-space-20);
  padding-bottom: 0;
}

/* 栅格参考线：与内容容器同宽的 12 列，极淡，只提示「这页排在这套栅格上」 */
.home-hero__guides {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--ev-space-6);
  width: 100%;
  max-width: var(--ev-container-width);
  margin-inline: auto;
  padding-inline: var(--ev-space-6);
  pointer-events: none;
  -webkit-mask-image: linear-gradient(180deg, transparent 4%, #000 34%, #000 78%, transparent);
  mask-image: linear-gradient(180deg, transparent 4%, #000 34%, #000 78%, transparent);
}

.home-hero__guides i {
  background: color-mix(in srgb, var(--ev-text-primary) 4%, transparent);
}

.home-hero__facts {
  margin-left: var(--ev-space-3);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}

.home-hero .ev-hero__title {
  font-size: clamp(38px, 5vw, var(--ev-font-size-5xl));
}

.home-hero__accent {
  color: var(--ev-color-primary);
}

/* 舞台窗口：下沿压出色带，色带在窗口约三分之一处收边 */
.home-stage {
  display: block;
  margin-top: var(--ev-space-10);
  margin-bottom: calc(var(--home-overlap) * -1);
}

.home-main {
  padding-top: calc(var(--home-overlap) + var(--ev-space-16));
}

/* ── 安装条 ── */
.home-install {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 6px 0 16px;
  border: 1px solid var(--ev-border-color);
  background: var(--ev-bg-container);
  border-radius: var(--ev-radius-full);
}
.home-install__prompt {
  color: var(--ev-text-secondary);
  font-family: var(--ev-font-mono, ui-monospace, monospace);
  font-size: var(--ev-font-size-sm);
}
.home-install__cmd {
  font-family: var(--ev-font-mono, ui-monospace, monospace);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-primary);
}

/* ══ 区块头：眉题序号 + 标题行（标题与主体同在 EvSection 档位容器内） ══ */
.home-eyebrow i {
  margin-right: 10px;
  font-family: var(--ev-font-mono, ui-monospace, monospace);
  font-style: normal;
  letter-spacing: 0.04em;
}

.home-head {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  align-items: end;
  gap: var(--ev-space-4) var(--ev-space-8);
  /* 这一行挂在 h2（.ev-section__title）里：行内非标题部分回到正文字号 */
  font-size: var(--ev-font-size-base);
  font-weight: var(--ev-font-weight-regular);
  letter-spacing: 0;
  line-height: var(--ev-line-height-base);
}

.home-head__text {
  font-size: clamp(26px, 3vw, 34px);
  font-weight: var(--ev-display-weight);
  letter-spacing: var(--ev-display-letter-spacing);
  line-height: var(--ev-display-line-height);
}

.home-head__side {
  display: block;
  min-width: 0;
  padding-bottom: 2px;
}

.home-head > .home-head__link {
  justify-self: end;
}

.home-head__side .ev-search-box {
  width: 100%;
  min-width: 0;
}

.home-head__link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 6px;
  font-size: var(--ev-font-size-base);
  font-weight: var(--ev-font-weight-medium);
  letter-spacing: 0;
  color: var(--ev-color-primary);
}

.home-kbd {
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}

.home-tabs {
  margin-top: var(--ev-space-8);
}

/* ══ 样张墙：软底面板 + 白色样张格，格内是真实组件，格底一行组件名即文档入口 ══ */
.home-wall {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--ev-space-4);
  margin-top: var(--ev-space-4);
  padding: var(--ev-space-4);
  border-radius: var(--ev-radius-xl);
  background: var(--ev-bg-soft);
}

.home-cell {
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-4);
  min-width: 0;
  padding: var(--ev-space-5);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-lg);
  background: var(--ev-bg-container);
}

/* 图像类样张：贴边铺满，不留在格内留白 */
.home-cell.is-flush {
  padding: 0;
  overflow: hidden;
}

.home-cell.is-4 { grid-column: span 4; }
.home-cell.is-5 { grid-column: span 5; }
.home-cell.is-7 { grid-column: span 7; }
.home-cell.is-8 { grid-column: span 8; }

.home-cell__hint {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}

.home-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ev-space-2);
}

.home-row + .home-row {
  margin-top: var(--ev-space-4);
}

.home-row--end {
  align-items: flex-end;
  margin-top: var(--ev-space-4);
}

.home-row--end .ev-newsletter {
  flex: 1 1 200px;
  min-width: 0;
}

.home-switchrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--ev-font-size-base);
  color: var(--ev-text-regular);
}

.home-cap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-top: auto;
  padding-top: var(--ev-space-4);
  border-top: 1px solid var(--ev-border-color-light);
  font-family: var(--ev-font-mono, ui-monospace, monospace);
  font-size: var(--ev-font-size-xs);
}

.home-cap a {
  color: var(--ev-text-secondary);
  transition: color var(--ev-duration-fast) var(--ev-ease-in-out);
}

.home-cap a:hover {
  color: var(--ev-color-primary);
}

.home-modal-text {
  margin: 0;
  font-size: var(--ev-font-size-base);
  line-height: 1.75;
  color: var(--ev-text-secondary);
}

/* ══ 图标带：全页唯一出血件（跑马灯） ══ */
.home-icons-band {
  width: 100vw;
  margin-left: calc(50% - 50vw);
  padding: var(--ev-space-6) 0;
  border-top: 1px solid var(--ev-border-color-light);
  border-bottom: 1px solid var(--ev-border-color-light);
  background: var(--ev-bg-soft);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
}

.home-icons-cell {
  width: 64px;
  height: 64px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ev-text-regular);
}

/* 卡片类样张本身自带描边：贴边铺满时去掉描边，由样张格外框承担 */
.home-cell.is-flush .ev-card,
.home-cell.is-flush .ev-profile-card,
.home-cell.is-flush .ev-pricing-card,
.home-cell.is-flush .ev-article-card {
  flex: 1;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.home-cell.is-flush .ev-profile-card,
.home-cell.is-flush .ev-pricing-card {
  justify-content: center;
}

.home-cell.is-flush .home-cap {
  margin: auto 0 0;
  padding: var(--ev-space-4) var(--ev-space-5) var(--ev-space-5);
}

/* ── 姊妹库 ── */
.home-sisters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-4);
  margin-top: var(--ev-space-6);
}
.home-sisters .ev-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: var(--ev-space-4) var(--ev-space-5);
}
.home-sisters .ev-card b {
  font-size: var(--ev-font-size-base);
  color: var(--ev-text-primary);
}
.home-sisters .ev-card span {
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
  flex: 1;
}

/* ── 导航（品牌区与官方库下拉，页私样式） ── */
.home-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--ev-text-primary);
}
.home-brand__name {
  font-size: var(--ev-font-size-lg);
  font-weight: var(--ev-display-weight-strong);
  letter-spacing: var(--ev-display-letter-spacing);
}
.home-gh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--ev-radius-md);
  color: var(--ev-text-regular);
  transition: color var(--ev-duration-base) var(--ev-ease-in-out), background-color var(--ev-duration-base) var(--ev-ease-in-out);
}
.home-gh:hover {
  color: var(--ev-text-primary);
  background: var(--ev-bg-hover);
}

.home-family {
  position: relative;
  display: flex;
  align-items: center;
}
.home-family__trigger {
  background: none;
  border: none;
  cursor: pointer;
  font-family: inherit;
}
.home-family__caret {
  transition: transform var(--ev-duration-base) var(--ev-ease-in-out);
}
.home-family:focus-within .home-family__caret {
  transform: rotate(180deg);
}
.home-family__panel {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 60;
  min-width: 250px;
  padding: 5px;
  background: var(--ev-bg-container);
  border: 1px solid var(--ev-border-color);
  border-radius: var(--ev-radius-md);
  box-shadow: var(--ev-shadow-2);
  opacity: 0;
  visibility: hidden;
  transform: translateY(6px);
  transition: opacity 0.18s var(--ev-ease-in-out), transform 0.18s var(--ev-ease-in-out), visibility 0.18s;
}
.home-family__panel::before {
  content: '';
  position: absolute;
  top: -16px;
  right: 0;
  left: 0;
  height: 16px;
}
.home-family:focus-within .home-family__panel {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}
.home-family__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--ev-radius-sm);
  font-size: var(--ev-font-size-base);
  color: var(--ev-text-regular);
  white-space: nowrap;
}
.home-family__item:hover {
  background: var(--ev-bg-hover);
  color: var(--ev-text-primary);
}

@media (max-width: 1199px) {
  .home-hero,
  .home-main {
    --home-overlap: 380px;
  }
  .home-cell.is-4,
  .home-cell.is-5,
  .home-cell.is-7,
  .home-cell.is-8 {
    grid-column: span 6;
  }
}

@media (max-width: 767px) {
  .home-hero,
  .home-main {
    --home-overlap: 260px;
  }
  .home-hero .ev-hero {
    padding-top: var(--ev-space-12);
  }
  .home-hero__guides {
    display: none;
  }
  .home-hero__facts {
    display: none;
  }
  .home-cell.is-4,
  .home-cell.is-5,
  .home-cell.is-7,
  .home-cell.is-8 {
    grid-column: span 12;
  }
  .home-wall {
    padding: var(--ev-space-3);
  }
  .home-family,
  .home-navbar .ev-navbar__actions > .ev-icon-button:not(.ev-navbar__burger),
  .home-navbar .home-gh,
  .home-navbar .home-family {
    display: none;
  }
  .home-head {
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--ev-space-4);
  }
  .home-head__side {
    width: 100%;
    padding-bottom: 0;
  }
  .home-tabs {
    overflow-x: auto;
  }
  .home-tabs::-webkit-scrollbar {
    display: none;
  }
  .home-sisters {
    grid-template-columns: 1fr;
  }
}
</style>
