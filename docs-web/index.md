---
layout: false
---

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, defineAsyncComponent } from 'vue'
import { useRouter } from 'vitepress'
import { useThemeConfig } from '../packages/evoke-ui/src/composables/useThemeConfig'
import { useTheme } from '../packages/evoke-ui/src/composables/useTheme'
import { useCopy } from '../packages/evoke-ui/src/composables/useCopy'
import { EV_MOOD_PRESETS } from '../packages/evoke-ui/src/presets'
import { EV_SHOWCASE_META } from '../packages/evoke-ui/src/components/icon/showcase-meta'
// 案例站点异步引入：首页只挂载当前选中的那一个
const CaseSites = {
  corporate: defineAsyncComponent(() => import('./.vitepress/theme/case-sites/CorporateSite.vue')),
  blog: defineAsyncComponent(() => import('./.vitepress/theme/case-sites/BlogSite.vue')),
  notes: defineAsyncComponent(() => import('./.vitepress/theme/case-sites/NotesSite.vue')),
  ai: defineAsyncComponent(() => import('./.vitepress/theme/case-sites/AiFirstScreen.vue')),
}

const { config, setPrimary, setSemantic, reset, setMood } = useThemeConfig()
const { isDark, toggleTheme } = useTheme()
const { copy, copied } = useCopy()
const router = useRouter()

const query = ref('')
const category = ref('')
const activeFamily = ref(0)
const activeCase = ref(0)
const brand = ref('')
const brandHint = ref('')
const searchWrap = ref(null)
const activeMood = ref('')

// ── 数据：四族（画布内容 + 链接云，路径映射 switch-comp→switch，移动件去 /mobile/components）──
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

const moodTabs = [{ value: '', label: '默认' }, ...Object.entries(EV_MOOD_PRESETS).map(([k, m]) => ({ value: k, label: m.label }))]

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
const MINI_ICON_NAMES = ['search-line', 'compass-3-line', 'device-line', 'flashlight-line', 'brush-line', 'star-fill', 'heart', 'github']

const CASES = [
  { value: 0, label: '企业官网 · 14 个组件', key: 'corporate', url: 'www.cumubase.cn', live: '/cases/live/corporate',
    uses: ['hero', 'logo-cloud', 'pricing-card', 'comparison-table', 'faq', 'cta', 'newsletter', 'statistic', 'timeline', 'footer', 'navbar', 'section', 'card', 'button'] },
  { value: 1, label: '个人博客 · 10 个组件', key: 'blog', url: 'shanyue.blog', live: '/cases/live/blog',
    uses: ['article-card', 'carousel', 'tag', 'newsletter', 'quote', 'search-box', 'section', 'card', 'footer', 'navbar'] },
  { value: 2, label: '云笔记工作台 · 12 个组件', key: 'notes', url: 'notes.cumubase.cn', live: '/cases/live/notes',
    uses: ['input', 'select', 'tabs', 'switch', 'modal', 'action-sheet', 'pull-refresh', 'load-more', 'card', 'button', 'navbar', 'section'] },
  { value: 3, label: 'AI 产品首屏 · 3 个组件', key: 'ai', url: 'ai.cumubase.cn', live: '/cases/live/ai-landing',
    uses: ['ai-prompt-box', 'exec-card', 'button'] },
]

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
function onSearchEnter() {
  if (!query.value.trim()) router.go('/components/overview')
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

// ── 换装台：氛围与品牌色两条轴（点氛围清品牌色；品牌色 6 位 hex + 3:1 对比度校验）──
function applyMood(key) {
  setPrimary('')
  brand.value = ''
  brandHint.value = ''
  setMood(key)
}
function parseHex(s) {
  const v = s.trim()
  const m = v.match(/^#?([0-9a-fA-F]{6})$/)
  return m ? '#' + m[1] : null
}
function hexLum(hex) {
  const n = parseInt(hex.slice(1), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((x) => {
    const v = x / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
function contrastRatio(a, b) {
  const l1 = hexLum(a)
  const l2 = hexLum(b)
  const hi = Math.max(l1, l2)
  const lo = Math.min(l1, l2)
  return (hi + 0.05) / (lo + 0.05)
}
function canvasHex() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--ev-bg-page').trim()
  return parseHex(raw) || '#ffffff'
}
function checkBrand() {
  const hex = parseHex(brand.value)
  if (brand.value.trim() && !hex) {
    brandHint.value = '填 6 位色值，如 #5a5bdc'
    return null
  }
  if (!hex) {
    brandHint.value = ''
    return null
  }
  const c = contrastRatio(hex, canvasHex())
  if (c < 3) {
    brandHint.value = isDark.value ? '颜色太深，换浅一点的' : '颜色太浅，换深一点的'
    return null
  }
  brandHint.value = ''
  return hex
}
function onBrandInput() {
  if (!brand.value.trim()) {
    brandHint.value = ''
    setPrimary('')
    return
  }
  const hex = parseHex(brand.value)
  if (!hex) {
    if (brand.value.trim().length >= 7) checkBrand()
    return
  }
  const ok = checkBrand()
  if (ok) setPrimary(ok)
}
function onBrandBlur() {
  const hex = checkBrand()
  if (hex) setPrimary(hex)
}
function onDarkToggle() {
  toggleTheme()
  // 明暗切换后复检品牌色对比度，不达标清掉
  nextTick(() => {
    if (brand.value.trim() && !checkBrand()) {
      setPrimary('')
      brand.value = ''
    }
  })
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
      <EvTag size="small">v1.0.0</EvTag>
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
    <EvIconButton icon="github" aria-label="GitHub" />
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


<EvHero
  title="官网的气质，从首屏开始"
  description="为官网而生的 Vue3 组件库"
>
  <template #actions>
    <div class="home-install-row">
      <EvButton size="large" pill variant="dark" icon-right="arrow-right" href="/guide/getting-started">快速开始</EvButton>
      <div class="home-install">
        <span class="home-install__prompt">$</span>
        <code class="home-install__cmd">pnpm add @wil-works/evoke-ui</code>
        <EvIconButton
          :icon="copied ? 'check' : 'file-copy-line'"
          :aria-label="copied ? '已复制' : '复制安装命令'"
          @click="copy('pnpm add @wil-works/evoke-ui')"
        />
      </div>
    </div>
  </template>

  <div class="home-board" data-specimen>
    <div class="home-board__tile is-stats" data-specimen>
      <a class="home-board__label" href="/components/statistic">EvStatistic</a>
      <div class="home-board__stats">
        <EvStatistic value="61" label="组件" animated :duration="1200" />
        <EvStatistic value="960+" label="图标" animated :duration="1200" />
        <EvStatistic value="4" label="氛围预设" animated :duration="1200" />
      </div>
    </div>
    <div class="home-board__tile is-theme">
      <div class="home-board__themehead">
        <span class="home-board__label is-plain">整页换装</span>
        <a class="home-board__label is-link" href="/guide/customizer">主题定制 →</a>
      </div>
      <div class="home-theme">
        <div class="home-theme__mood">
          <EvTabs
            capsule
            :items="moodTabs"
            v-model="activeMood"
            @change="applyMood(activeMood)"
          />
        </div>
        <div class="home-theme__brand">
          <span class="home-theme__key">品牌色</span>
          <EvInput
            v-model="brand"
            placeholder="#5a5bdc"
            clearable
            @input="onBrandInput"
            @blur="onBrandBlur"
          >
            <template #icon>
              <span class="home-theme__dot" :style="{ background: 'var(--ev-color-primary)' }"></span>
            </template>
          </EvInput>
          <span class="home-theme__darkkey">明暗</span>
          <EvSwitch :model-value="isDark" @update:model-value="onDarkToggle" />
        </div>
        <p v-if="brandHint" class="home-theme__hint">{{ brandHint }}</p>
      </div>
    </div>
    <div class="home-board__tile is-stickers" data-specimen>
      <a class="home-board__label" href="/components/card">EvCard</a>
      <div class="home-board__stickers">
        <EvCard tone="cream" sticker>明暗双主题</EvCard>
        <EvCard tone="blue" sticker>运行时换色</EvCard>
        <EvCard tone="mint" sticker>整页案例</EvCard>
      </div>
    </div>
    <div class="home-board__tile is-controls" data-specimen>
      <span class="home-board__label is-plain">EvButton · EvTag · EvSwitch · EvSlider · EvKeycap</span>
      <div class="home-board__btnrow">
        <EvButton size="small">主要按钮</EvButton>
        <EvButton size="small" variant="dark">石墨按钮</EvButton>
        <EvButton size="small" variant="outline">描边按钮</EvButton>
        <EvButton size="small" variant="soft">浅底按钮</EvButton>
        <EvButton size="small" variant="ghost">幽灵按钮</EvButton>
        <EvButton size="small" pill>胶囊按钮</EvButton>
      </div>
      <div class="home-board__ctrlrow">
        <EvTag tone="primary" size="small">Vue 3</EvTag>
        <EvTag size="small">MIT</EvTag>
        <EvSwitch :model-value="true" />
        <EvSlider :model-value="40" style="width: 120px" />
        <EvKeycap :keys="['⌘', 'K']" />
      </div>
    </div>
    <div class="home-board__tile is-pricing" data-specimen>
      <span class="home-board__label is-light">EvPricingCard</span>
      <EvPricingCard
        featured
        title="开源版"
        description="MIT 协议 · 商用免费"
        price="¥0"
        style="border-radius: 0; box-shadow: none"
      >
        <template #action><span></span></template>
      </EvPricingCard>
    </div>
  </div>
</EvHero>

<section class="home-sec">
  <div class="home-hrow">
    <h2 class="home-hrow__title"><i>01</i>组件 · 61 个</h2>
    <div class="home-hrow__side" ref="searchWrap">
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
        <template #suffix>
          <span class="home-kbd">⌘K</span>
        </template>
      </EvSearchBox>
    </div>
  </div>
  <EvTabs
    capsule
    :items="families"
    v-model="activeFamily"
  />
  <div class="home-canvas" data-specimen>
    <template v-if="activeFamily === 0">
      <div class="home-canvas__col is-wide">
        <EvField label="项目名称"><EvInput placeholder="给项目起个名字…" /></EvField>
        <EvField label="所属分组"><EvInput placeholder="选择分组…" /></EvField>
        <EvField label="优先级"><EvSlider :model-value="40" /></EvField>
      </div>
      <div class="home-canvas__col is-wide">
        <div class="home-canvas__btns">
          <EvButton size="small">主要按钮</EvButton>
          <EvButton size="small" variant="dark">石墨按钮</EvButton>
          <EvButton size="small" variant="outline">描边按钮</EvButton>
          <EvButton size="small" variant="soft">浅底按钮</EvButton>
          <EvButton size="small" variant="ghost">幽灵按钮</EvButton>
          <EvButton size="small" pill>胶囊按钮</EvButton>
        </div>
        <div class="home-canvas__btns">
          <EvTag tone="primary">运行时换色</EvTag>
          <EvTag>静态展示</EvTag>
          <EvSwitch :model-value="true" />
          <EvKeycap :keys="['⌘', 'K']" />
        </div>
      </div>
    </template>
    <template v-else-if="activeFamily === 1">
      <div class="home-canvas__col">
        <div class="home-canvas__pair">
          <EvCard sticker><EvStatistic value="42" label="本月交付" animated /></EvCard>
          <EvCard tone="blue" sticker><EvStatistic value="99.9%" label="可用性" animated /></EvCard>
        </div>
      </div>
      <div class="home-canvas__col">
        <EvProfileCard
          name="林一舟"
          role="创始人 / CEO"
          description="连续创业者，负责产品方向与设计语言。"
        />
      </div>
      <div class="home-canvas__col is-wide">
        <EvFaq :items="[{ question: '商用要付费吗？', answer: 'MIT 开源协议，商用免费。' }, { question: '支持按需引入吗？', answer: '子路径引入自带类型声明，与主入口共享同一实例。' }]" />
      </div>
    </template>
    <template v-else-if="activeFamily === 2">
      <div class="home-canvas__row">
        <EvNewsletter style="grid-column: span 5" />
        <EvQuote author="某团队" quote="组件装进项目就能用，官网一天搭完。" :style="{ gridColumn: 'span 4' }" />
        <div class="home-canvas__mini" style="grid-column: span 3">
          <EvCarousel variant="image" :items="['https://picsum.photos/seed/evc1/640/400', 'https://picsum.photos/seed/evc2/640/400', 'https://picsum.photos/seed/evc3/640/400']" style="max-width: 100%" />
        </div>
      </div>
    </template>
    <template v-else>
      <div class="home-canvas__col is-wide">
        <EvImageWall :images="['https://picsum.photos/seed/ev1/600/360', 'https://picsum.photos/seed/ev2/600/360']" />
      </div>
      <div class="home-canvas__col">
        <EvTimeline :items="[
          { date: '2026-12-11', title: 'NG 上线', description: '1.0 默认外观。' },
          { date: '2026-12-01', title: '交互契约', description: '激活项不响应 hover。' },
          { date: '2026-09-26', title: '区块定宽', description: 'EvSection 默认定宽居中。' },
        ]" />
      </div>
      <div class="home-canvas__col">
        <div class="home-minigrid">
          <button v-for="n in MINI_ICON_NAMES" :key="n" class="home-minigrid__cell" :aria-label="'复制图标名 ' + n" @click="copy(n)">
            <EvIcon :name="n" :size="22" />
            <span>{{ n.replace('-fill', '').replace('-line', '') }}</span>
          </button>
        </div>
      </div>
    </template>
  </div>
  <p class="home-linkcloud">
    <template v-for="f in [families[activeFamily]]" :key="f.name">
      <a v-for="n in f.links" :key="n" class="home-linkcloud__item" :href="linkPath(n)">{{ n }}</a>
      <a class="home-linkcloud__item is-extra" href="/mobile/components">移动与主题件 6 个 →</a>
    </template>
  </p>
</section>

<section class="home-sec">
  <div class="home-hrow">
    <h2 class="home-hrow__title"><i>02</i>图标 · 960+</h2>
    <div class="home-hrow__side">
      <a class="home-hrow__link" href="/components/icons">全部图标 →</a>
    </div>
  </div>
  <div class="home-icons-band">
    <EvMarquee :duration="48000">
      <span v-for="n in iconRow1" :key="n" class="home-icons-cell"><EvIcon :name="n" :size="24" /></span>
    </EvMarquee>
    <EvMarquee :duration="48000" reverse>
      <span v-for="n in iconRow2" :key="n" class="home-icons-cell"><EvIcon :name="n" :size="24" /></span>
    </EvMarquee>
  </div>
</section>

<section class="home-sec">
  <div class="home-hrow">
    <h2 class="home-hrow__title"><i>03</i>案例 · 4 套</h2>
    <div class="home-hrow__side">
      <a class="home-hrow__link" href="/cases/">全部案例 →</a>
    </div>
  </div>
  <EvTabs
    variant="underline"
    :items="CASES"
    v-model="activeCase"
  />
  <div class="home-case-stage" data-specimen>
    <component :is="CaseSites[CASES[activeCase].key]" />
  </div>
  <div class="home-case-stage__fade"></div>
  <p class="home-linkcloud">
    <span class="home-linkcloud__lead">用到：</span>
    <a v-for="n in CASES[activeCase].uses" :key="n" class="home-linkcloud__item" :href="linkPath(n)">{{ n }}</a>
  </p>
</section>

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
      <b>Evoke Charts</b><span>Canvas 图表库 · 32 种图型</span><EvIcon name="arrow-right" :size="14" /></EvCard>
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

/* ── 安装条 ── */
.home-install-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.home-install {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 6px 0 16px;
  border: 1px solid var(--ev-border-color);
  background: var(--ev-bg-container);
  border-radius: 999px;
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
/* ── 样张台 ── */
.home-board {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows: auto auto;
  margin-top: var(--ev-space-7);
  background: var(--ev-bg-container);
  border: 1px solid var(--ev-border-color);
  border-radius: var(--ev-radius-xl);
  box-shadow: var(--ev-shadow-2);
  overflow: hidden;
}
.home-board__tile {
  position: relative;
  padding: var(--ev-space-5);
  min-width: 0;
}
.home-board__tile.is-stats { grid-column: span 4; }
.home-board__tile.is-theme { grid-column: span 8; border-left: 1px solid var(--ev-border-color-light); }
.home-board__tile.is-stickers { grid-column: span 3; border-top: 1px solid var(--ev-border-color-light); }
.home-board__tile.is-controls { grid-column: span 5; border-top: 1px solid var(--ev-border-color-light); border-left: 1px solid var(--ev-border-color-light); }
.home-board__tile.is-pricing { grid-column: span 4; border-top: 1px solid var(--ev-border-color-light); }
.home-board__label {
  display: inline-block;
  font-family: var(--ev-font-mono, ui-monospace, monospace);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
  margin-bottom: 10px;
}
.home-board__label.is-plain { display: inline-block; }
a.home-board__label:hover { color: var(--ev-color-primary); }
.home-board__label.is-light { position: absolute; top: 14px; right: 16px; color: rgba(255, 255, 255, 0.5); }
.home-board__stats {
  display: flex;
  gap: var(--ev-space-6);
}
.home-board__themehead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.home-theme {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.home-theme__mood :deep(.ev-tabs) {
  background: transparent;
}
.home-theme__brand {
  display: flex;
  align-items: center;
  gap: 10px;
}
.home-theme__key,
.home-theme__darkkey {
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
  white-space: nowrap;
}
.home-theme__brand :deep(.ev-input) {
  width: 132px;
}
.home-theme__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}
.home-theme__hint {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-color-warning);
  margin: 0;
}
.home-board__stickers :deep(.ev-card) {
  padding: var(--ev-space-2) var(--ev-space-3);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-primary);
}
.home-board__btnrow,
.home-board__ctrlrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.home-board__ctrlrow { margin-top: 12px; }
.home-board__tile.is-pricing :deep(.ev-pricing-card) {
  height: 100%;
}
/* ── 区块头行 ── */
.home-sec {
  padding-top: calc(var(--ev-space-20) + var(--ev-space-8));
}
.home-hrow {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--ev-space-6);
  align-items: center;
  margin-bottom: var(--ev-space-6);
}
.home-hrow__title {
  font-size: var(--ev-font-size-2xl);
  font-weight: var(--ev-display-weight-strong);
  letter-spacing: var(--ev-display-letter-spacing);
  color: var(--ev-text-primary);
  margin: 0;
}
.home-hrow__title i {
  font-family: var(--ev-font-mono, ui-monospace, monospace);
  font-size: var(--ev-font-size-sm);
  font-weight: 400;
  color: var(--ev-text-secondary);
  font-style: normal;
  margin-right: 10px;
}
.home-hrow__side {
  display: flex;
  justify-content: flex-end;
}
.home-hrow__link {
  font-size: var(--ev-font-size-base);
  color: var(--ev-color-primary);
}
.home-kbd {
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}
/* ── 画布 ── */
.home-canvas {
  background: var(--ev-bg-soft);
  border-radius: var(--ev-radius-xl);
  padding: var(--ev-space-6);
  min-height: 280px;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: var(--ev-space-5);
}
.home-canvas__col {
  grid-column: span 4;
  min-width: 0;
}
.home-canvas__col.is-wide {
  grid-column: span 5;
}
.home-canvas__btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.home-canvas__pair :deep(.ev-card) {
  margin-bottom: 12px;
}
.home-canvas__row {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: var(--ev-space-5);
}
/* ── 链接云 ── */
.home-linkcloud {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin: 14px 0 0;
}
.home-linkcloud__item {
  font-family: var(--ev-font-mono, ui-monospace, monospace);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}
.home-linkcloud__item:hover { color: var(--ev-color-primary); }
.home-linkcloud__item.is-extra { color: var(--ev-color-primary); }
.home-linkcloud__lead { font-size: var(--ev-font-size-sm); color: var(--ev-text-secondary); }
/* ── 图标带（全页唯一出血件） ── */
.home-icons-band {
  width: 100vw;
  margin-left: calc(50% - 50vw);
  background: var(--ev-bg-soft);
  border-top: 1px solid var(--ev-border-color-light);
  border-bottom: 1px solid var(--ev-border-color-light);
  padding: var(--ev-space-6) 0;
  margin-bottom: calc(var(--ev-space-16) + var(--ev-space-8));
}
.home-icons-cell {
  width: 56px;
  height: 56px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ev-text-regular);
}
/* ── 案例舞台 ── */
.home-case-stage {
  height: 520px;
  overflow: hidden;
  border: 1px solid var(--ev-border-color);
  border-radius: var(--ev-radius-xl);
  background: var(--ev-bg-page);
}
.home-case-stage :deep(.case-stage-frame) {
  margin: 0;
}
.home-case-stage :deep(.case-stage__dot) {
  display: none;
}
.home-case-stage__fade {
  height: 96px;
  margin-top: -96px;
  background: linear-gradient(180deg, transparent, var(--ev-bg-page));
  position: relative;
  pointer-events: none;
}
.home-minigrid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.home-minigrid__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 4px;
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-md);
  background: var(--ev-bg-page);
  cursor: pointer;
  color: var(--ev-text-regular);
  font-size: var(--ev-font-size-xs);
}
.home-minigrid__cell:hover { border-color: var(--ev-border-color-dark); }
.home-sisters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-4);
  margin-top: var(--ev-space-6);
}
.home-sisters :deep(.ev-card) {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: var(--ev-space-4) var(--ev-space-5);
}
.home-sisters :deep(.ev-card b) {
  font-size: var(--ev-font-size-base);
  color: var(--ev-text-primary);
}
.home-sisters :deep(.ev-card span) {
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
  flex: 1;
}
@media (max-width: 1199px) {
  .home-board__tile.is-stats { grid-column: span 12; }
  .home-board__tile.is-theme { grid-column: span 12; border-left: 0; border-top: 1px solid var(--ev-border-color-light); }
  .home-board__tile.is-stickers { grid-column: span 6; }
  .home-board__tile.is-controls { grid-column: span 6; border-left: 0; }
  .home-board__tile.is-pricing { grid-column: span 12; }
  .home-canvas__col, .home-canvas__col.is-wide { grid-column: span 6; }
  .home-canvas__row { grid-template-columns: repeat(6, 1fr); }
}
@media (max-width: 767px) {
  .home-family, .home-navbar .ev-navbar__actions > .ev-icon-button:not(.ev-navbar__burger) { display: none; }
  .home-board__tile { grid-column: span 12 !important; border-left: 0 !important; }
  .home-board__tile.is-theme { border-top: 1px solid var(--ev-border-color-light); }
  .home-hrow { grid-template-columns: 1fr; gap: 12px; }
  .home-hrow__side { justify-content: flex-start; }
  .home-canvas { grid-template-columns: 1fr; }
  .home-canvas__col, .home-canvas__col.is-wide { grid-column: span 1; }
  .home-case-stage { height: 200px; pointer-events: none; }
  .home-sisters { grid-template-columns: 1fr; }
  .home-sec .ev-tabs { overflow-x: auto; }
  .home-sec .ev-tabs::-webkit-scrollbar { display: none; }
}
</style>
