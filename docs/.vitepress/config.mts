import { defineConfig } from 'vitepress'
import type { HeadConfig } from 'vitepress'
import { resolve } from 'node:path'
import llmstxt from 'vitepress-plugin-llms'
import { demoSourcePlugin } from './demo-source.mjs'
import { LEGACY_INTRO_PAGES, resolveExamplePath } from './example-editions.mjs'
import { withHtml } from './withHtml.mjs'
import { MAIN_ONLY_COMPONENTS } from './theme/meta.js'
import { getComponentEntries } from '../../packages/evoke-business-ui/scripts/component-entries.mjs'

const pkgRoot = resolve(__dirname, '../../packages/evoke-business-ui')
const chatRoot = resolve(__dirname, '../../packages/evoke-chat')
const chartsRoot = resolve(__dirname, '../../packages/evoke-charts')
const examplesRoot = resolve(__dirname, '../../examples')

/**
 * 双版本文档站入口（v1.0 主站 + /old/ 旧版存档）
 *
 * - 默认构建（pnpm docs:build）：v1.0 正式版（NG 默认外观、新版首页与 NG 示例），挂在根路径 `/`（dist）
 * - 旧版构建（pnpm docs:old:build，EB_DOCS_SITE=old）：0.x 旧版外观存档（html.eb-old-theme + 旧版示例），
 *   挂在 `/old/`（dist-old），站内所有链接带 `/old/` 前缀，两份产物同域部署互不干扰。
 *
 * 开发时两套各起一个服务器（pnpm docs:dev 与 pnpm docs:old:dev），顶栏切换徽标跳到对端源；构建产物同域留空即可。
 */
const OLD_SITE = process.env.EB_DOCS_SITE === 'old'
/**
 * 示例介绍页按站点分两份、路由相同：
 * 正式主站把 examples/ng/ 下的 NG 版介绍改写到 /examples/<key>，并排除原路径下的旧版介绍；
 * 旧版存档站不收 examples/ng/，直接用原路径的旧版介绍
 */
const INTRO_REWRITES = OLD_SITE ? undefined : { 'examples/ng/:page': 'examples/:page' }
const introExcludes = OLD_SITE ? ['examples/ng/**'] : LEGACY_INTRO_PAGES
/** 应用示例版本：正式主站优先消费 NG 版，旧版存档隔离保留 legacy 版 */
const EXAMPLE_EDITION = OLD_SITE ? 'legacy' : 'ng'
const DEV = process.env.NODE_ENV !== 'production'
const PEER_ORIGIN = (
  process.env.EB_DOCS_PEER_ORIGIN ??
  (DEV ? (OLD_SITE ? 'http://localhost:5173' : 'http://localhost:5174') : '')
).replace(/\/+$/, '')

/** 主站单页预览旧版外观：地址带 ?old=1 时在首屏绘制前挂上 eb-old-theme 类 */
const OLD_PREVIEW_BOOTSTRAP =
  "try{if(new URLSearchParams(location.search).get('old')==='1'){document.documentElement.classList.add('eb-old-theme')}}catch(e){}"

/** 旧版存档站的页面带着 eb-old-theme 类直接输出：构建时写进静态页，开发时写进页面壳 */
const withOldHtmlClass = (html: string) => html.replace(/<html(\s|>)/, '<html class="eb-old-theme"$1')
const oldHtmlClassPlugin = OLD_SITE
  ? {
      name: 'evoke-old-html-class',
      transformIndexHtml: {
        order: 'pre' as const,
        handler: withOldHtmlClass,
      },
    }
  : null

/**
 * 页面里写死的站内地址（HTML 块或行内 HTML 里的 `<a href="/…">`）在编译时补上 .html 与站点前缀，
 * 与主题里的 pageHref 同一写法；Markdown 写法 `[文字](/…)` 的链接由 VitePress 自己处理
 */
function siteBaseAnchors(md) {
  const base = OLD_SITE ? '/old' : ''
  md.core.ruler.after('inline', 'evoke-site-base-anchors', (state) => {
    const rewrite = (token) => {
      if (token.type === 'html_block' || token.type === 'html_inline') {
        token.content = token.content.replace(
          /(<a\b[^>]*?\shref=")(\/(?!\/)[^"]*)/g,
          (_, head, href) => head + base + withHtml(href),
        )
      }
      // 段落里的行内 HTML（`<a …>文字</a>` 整行）是 inline 令牌的子令牌
      for (const child of token.children ?? []) rewrite(child)
    }
    for (const token of state.tokens) rewrite(token)
  })
}

const head: HeadConfig[] = [['link', { rel: 'icon', type: 'image/svg+xml', href: `${OLD_SITE ? '/old' : ''}/logo.svg` }]]
if (!OLD_SITE) head.push(['script', { type: 'text/javascript' }, OLD_PREVIEW_BOOTSTRAP])

/**
 * 底座组件子路径（`@wil-works/evoke-business-ui/icon` …）→ 源码文件。
 * 对话家族的整体源码 import 的是这些子路径，若让它们落到 node_modules（= 已构建的
 * dist），文档站就会同时持有两份底座实例——ConfigProvider 的 inject key 是模块级
 * Symbol，两份互不相认，语言/主题会在聊天演示里静默失效。统一指回源码。
 */
const baseEntries = new Map(
  getComponentEntries().map((e) => [e.name, resolve(pkgRoot, 'src', e.file)]),
)

function baseSourceAlias() {
  return {
    name: 'evoke-base-source-alias',
    enforce: 'pre' as const,
    resolveId(source: string) {
      if (source === '@wil-works/evoke-business-ui') return resolve(pkgRoot, 'src/index.js')
      if (source === '@wil-works/evoke-business-ui/styles') return resolve(pkgRoot, 'src/styles/index.css')
      if (source === '@wil-works/evoke-business-ui/locale') return resolve(pkgRoot, 'src/locale/index.js')
      const m = /^@wil-works\/evoke-business-ui\/(.+)$/.exec(source)
      if (m && baseEntries.has(m[1])) return baseEntries.get(m[1])
      return null
    },
  }
}

function exampleEditionAlias() {
  return {
    name: 'evoke-example-edition-alias',
    enforce: 'pre' as const,
    resolveId(source: string) {
      const m = /^@example-page\/([a-z0-9-]+)(\?raw)?$/.exec(source)
      if (!m) return null
      const rel = resolveExamplePath(m[1], EXAMPLE_EDITION)
      if (!rel) return null
      return resolve(examplesRoot, rel) + (m[2] || '')
    },
  }
}

/**
 * Evoke Business UI 文档站
 * 自定义布局（layout: false 于主题内控制），源码级消费组件库（改动即时生效）
 * 注意：VitePress 自带 plugin-vue，勿再手动注入第二个实例（双实例会损坏 SFC 解析）
 */
export default defineConfig({
  lang: 'zh-CN',
  title: 'Evoke Business UI',
  description: '面向中后台管理界面的 Vue3 组件库：通用组件、业务组件与 Canvas 自绘图表',
  head,

  base: OLD_SITE ? '/old/' : '/',
  outDir: OLD_SITE ? '.vitepress/dist-old' : '.vitepress/dist',
  cacheDir: OLD_SITE ? '.vitepress/cache-old' : '.vitepress/cache',

  /** 旧版存档站的每一页在输出时带上 eb-old-theme 外观类 */
  transformHtml: OLD_SITE ? withOldHtmlClass : undefined,

  /** 示例介绍页的站点分版见文件头部的 INTRO_REWRITES */
  rewrites: INTRO_REWRITES,

  /**
   * NG 的需求、设计与原型是内部工作稿，不进站点：既不生成页面，也不进 llms 汇总。
   * 其中指向 HTML 原型的链接按页面路由校验会判为死链并中断构建。
   * 1.0 新增的组合组件只在正式主站出页；旧版存档站收录的是 0.x 已有的组件，
   * 导航、搜索与总览页在主题里按同一个 mainOnly 标记过滤。
   */
  srcExclude: [
    'ng/**',
    ...introExcludes,
    ...(OLD_SITE ? MAIN_ONLY_COMPONENTS.map((comp) => `${comp.path.replace(/^\/+/, '')}.md`) : []),
  ],

  vite: {
    // llms 汇总只出正式主站那一份
    plugins: [...(OLD_SITE ? [] : [llmstxt()]), baseSourceAlias(), exampleEditionAlias(), oldHtmlClassPlugin].filter(Boolean),
    resolve: {
      alias: [
        {
          find: /^@wil-works\/evoke-business-ui$/,
          replacement: resolve(pkgRoot, 'src/index.js'),
        },
        {
          find: /^@wil-works\/evoke-business-ui\/styles$/,
          replacement: resolve(pkgRoot, 'src/styles/index.css'),
        },
        {
          find: /^@wil-works\/evoke-chat$/,
          replacement: resolve(chatRoot, 'src/index.js'),
        },
        {
          find: /^@wil-works\/evoke-chat\/styles$/,
          replacement: resolve(chatRoot, 'src/styles/index.css'),
        },
        {
          find: /^@wil-works\/evoke-chat\/locale$/,
          replacement: resolve(chatRoot, 'src/locale/index.js'),
        },
        {
          find: /^@wil-works\/evoke-charts$/,
          replacement: resolve(chartsRoot, 'src/index.js'),
        },
      ],
      dedupe: ['vue'],
    },
    server: { fs: { allow: [pkgRoot, chatRoot, chartsRoot, examplesRoot, resolve(__dirname)] } },
  },

  markdown: {
    config(md) {
      md.use(demoSourcePlugin)
      md.use(siteBaseAnchors)
    },
  },

  themeConfig: {
    // 完全自定义主题（theme/index.ts 渲染 DocLayout）
    /** 这一份是不是旧版（v0.x）外观存档站 */
    oldSite: OLD_SITE,
    /** 顶栏版本切换徽标指向的对端站点：正式主站指向 /old，旧版存档站指向 / */
    peerEntry: `${PEER_ORIGIN}${OLD_SITE ? '' : '/old'}`,
  },
})
